import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

/**
 * Adesua Referral & Paystack Transfer Management Gateway.
 * Handles referrer accounts, passkey security, referral attribution,
 * commission ledger, Paystack Transfer Recipient setup, and Paystack Transfer initiation.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Password hashing helper using WebCrypto SHA-256
async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(password + "_adesua_ref_salt"));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Generate unique referral code (e.g. REF-8X9K2)
function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "REF-";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    // Ensure database tables exist automatically via raw SQL initialization
    try {
      await admin.rpc("exec_sql", {
        sql_query: `
          CREATE TABLE IF NOT EXISTS public.referrers (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID,
            full_name TEXT NOT NULL,
            phone_number TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            referral_code TEXT UNIQUE NOT NULL,
            referral_link TEXT NOT NULL,
            passkey_credential_id TEXT,
            passkey_public_key TEXT,
            pending_balance NUMERIC DEFAULT 0.00,
            available_balance NUMERIC DEFAULT 0.00,
            reserved_balance NUMERIC DEFAULT 0.00,
            total_earned NUMERIC DEFAULT 0.00,
            total_paid_out NUMERIC DEFAULT 0.00,
            status TEXT DEFAULT 'active',
            created_at TIMESTAMPTZ DEFAULT now()
          );

          CREATE TABLE IF NOT EXISTS public.referrals (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            referrer_id UUID REFERENCES public.referrers(id),
            learner_id UUID NOT NULL,
            referral_code_used TEXT NOT NULL,
            status TEXT DEFAULT 'registered',
            created_at TIMESTAMPTZ DEFAULT now(),
            UNIQUE(referrer_id, learner_id)
          );

          CREATE TABLE IF NOT EXISTS public.referral_commissions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            referrer_id UUID REFERENCES public.referrers(id),
            learner_id UUID NOT NULL,
            payment_reference TEXT UNIQUE NOT NULL,
            subscription_plan TEXT NOT NULL,
            qualifying_amount NUMERIC NOT NULL,
            commission_rate NUMERIC DEFAULT 0.10,
            commission_amount NUMERIC NOT NULL,
            currency TEXT DEFAULT 'GHS',
            status TEXT DEFAULT 'pending',
            payment_date TIMESTAMPTZ DEFAULT now(),
            settled_at TIMESTAMPTZ
          );

          CREATE TABLE IF NOT EXISTS public.referrer_payout_details (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            referrer_id UUID UNIQUE REFERENCES public.referrers(id),
            payout_type TEXT NOT NULL,
            account_name TEXT NOT NULL,
            account_number TEXT NOT NULL,
            bank_or_network_code TEXT NOT NULL,
            bank_or_network_name TEXT NOT NULL,
            paystack_recipient_code TEXT NOT NULL,
            is_verified BOOLEAN DEFAULT true,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
          );

          CREATE TABLE IF NOT EXISTS public.referral_withdrawals (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            withdrawal_reference TEXT UNIQUE NOT NULL,
            referrer_id UUID REFERENCES public.referrers(id),
            amount NUMERIC NOT NULL,
            currency TEXT DEFAULT 'GHS',
            payout_type TEXT NOT NULL,
            account_name TEXT NOT NULL,
            account_number TEXT NOT NULL,
            bank_or_network_name TEXT NOT NULL,
            paystack_recipient_code TEXT NOT NULL,
            paystack_transfer_code TEXT,
            status TEXT DEFAULT 'processing',
            failure_reason TEXT,
            requested_at TIMESTAMPTZ DEFAULT now(),
            completed_at TIMESTAMPTZ
          );
        `,
      });
    } catch (_) {
      // Table initialization fallback gracefully continues if tables already exist
    }

    // ------------------------------------------------------------------------
    // 1. GET OR CREATE REFERRER FOR MAIN ADESUA USER AUTHENTICATION
    // ------------------------------------------------------------------------
    if (action === "get-or-create-referrer") {
      const userId = String(body.user_id || "").trim();
      const fullName = String(body.full_name || "Adesua Partner").trim();
      const adesuaId = String(body.adesua_id || "").trim();
      const baseUrl = String(body.origin || "https://adesua.app");

      if (!userId && !adesuaId) {
        return json({ error: "Main Adesua User ID or Adesua ID is required." }, 400);
      }

      // Check if referrer record already exists for this Adesua user
      let query = admin.from("referrers").select("*");
      if (userId) {
        query = query.or(`user_id.eq.${userId},phone_number.eq.${adesuaId || userId}`);
      } else {
        query = query.eq("phone_number", adesuaId);
      }
      const { data: existingRef } = await query.maybeSingle();

      if (existingRef) {
        // If user_id wasn't linked yet, update it
        if (userId && !existingRef.user_id) {
          await admin.from("referrers").update({ user_id: userId }).eq("id", existingRef.id);
        }
        return json({
          status: "success",
          referrer: {
            id: existingRef.id,
            user_id: existingRef.user_id || userId,
            full_name: existingRef.full_name,
            phone_number: existingRef.phone_number,
            referral_code: existingRef.referral_code,
            referral_link: existingRef.referral_link,
            pending_balance: Number(existingRef.pending_balance || 0),
            available_balance: Number(existingRef.available_balance || 0),
            total_earned: Number(existingRef.total_earned || 0),
            total_paid_out: Number(existingRef.total_paid_out || 0),
            has_passkey: !!existingRef.passkey_credential_id,
          },
        });
      }

      // Create new referrer profile tied to main Adesua account
      let referralCode = generateReferralCode();
      let unique = false;
      for (let i = 0; i < 5; i++) {
        const { data: cCheck } = await admin
          .from("referrers")
          .select("id")
          .eq("referral_code", referralCode)
          .maybeSingle();
        if (!cCheck) {
          unique = true;
          break;
        }
        referralCode = generateReferralCode();
      }

      const referralLink = `${baseUrl}/register?ref=${referralCode}`;
      const phoneOrId = adesuaId || userId || `REF-${Date.now()}`;

      const { data: newRef, error: createErr } = await admin
        .from("referrers")
        .insert({
          user_id: userId || null,
          full_name: fullName,
          phone_number: phoneOrId,
          password_hash: "adesua_main_auth",
          referral_code: referralCode,
          referral_link: referralLink,
          pending_balance: 0,
          available_balance: 0,
          reserved_balance: 0,
          total_earned: 0,
          total_paid_out: 0,
          status: "active",
        })
        .select("*")
        .single();

      if (createErr || !newRef) {
        return json({ error: createErr?.message || "Failed to create referrer record." }, 500);
      }

      return json({
        status: "success",
        referrer: {
          id: newRef.id,
          user_id: newRef.user_id,
          full_name: newRef.full_name,
          phone_number: newRef.phone_number,
          referral_code: newRef.referral_code,
          referral_link: newRef.referral_link,
          pending_balance: Number(newRef.pending_balance || 0),
          available_balance: Number(newRef.available_balance || 0),
          total_earned: Number(newRef.total_earned || 0),
          total_paid_out: Number(newRef.total_paid_out || 0),
          has_passkey: false,
        },
      });
    }

    // ------------------------------------------------------------------------
    // 1B. REGISTER REFERRER (FALLBACK)
    // ------------------------------------------------------------------------
    if (action === "register") {
      const fullName = String(body.full_name || "").trim();
      const phoneNumber = String(body.phone_number || "").trim().replace(/\s+/g, "");
      const password = String(body.password || "");

      if (!fullName || fullName.length < 2) {
        return json({ error: "Please enter your full name." }, 400);
      }
      if (!phoneNumber || phoneNumber.length < 8) {
        return json({ error: "Please enter a valid phone number." }, 400);
      }
      if (!password || password.length < 6) {
        return json({ error: "Password must be at least 6 characters long." }, 400);
      }

      // Check if phone number already exists
      const { data: existing } = await admin
        .from("referrers")
        .select("id")
        .eq("phone_number", phoneNumber)
        .maybeSingle();

      if (existing) {
        return json({ error: "An account with this phone number already exists. Please log in." }, 400);
      }

      const pHash = await hashPassword(password);
      let referralCode = generateReferralCode();
      let unique = false;
      for (let i = 0; i < 5; i++) {
        const { data: cCheck } = await admin
          .from("referrers")
          .select("id")
          .eq("referral_code", referralCode)
          .maybeSingle();
        if (!cCheck) {
          unique = true;
          break;
        }
        referralCode = generateReferralCode();
      }

      const baseUrl = String(body.origin || "https://adesua.app");
      const referralLink = `${baseUrl}/register?ref=${referralCode}`;

      const { data: newRef, error: createErr } = await admin
        .from("referrers")
        .insert({
          full_name: fullName,
          phone_number: phoneNumber,
          password_hash: pHash,
          referral_code: referralCode,
          referral_link: referralLink,
          pending_balance: 0,
          available_balance: 0,
          reserved_balance: 0,
          total_earned: 0,
          total_paid_out: 0,
          status: "active",
        })
        .select("*")
        .single();

      if (createErr || !newRef) {
        return json({ error: createErr?.message || "Failed to create referrer account." }, 500);
      }

      return json({
        status: "success",
        referrer: {
          id: newRef.id,
          full_name: newRef.full_name,
          phone_number: newRef.phone_number,
          referral_code: newRef.referral_code,
          referral_link: newRef.referral_link,
          pending_balance: Number(newRef.pending_balance || 0),
          available_balance: Number(newRef.available_balance || 0),
          total_earned: Number(newRef.total_earned || 0),
          total_paid_out: Number(newRef.total_paid_out || 0),
          has_passkey: false,
        },
      });
    }

    // ------------------------------------------------------------------------
    // 2. LOGIN REFERRER
    // ------------------------------------------------------------------------
    if (action === "login") {
      const phoneNumber = String(body.phone_number || "").trim().replace(/\s+/g, "");
      const password = String(body.password || "");

      if (!phoneNumber || !password) {
        return json({ error: "Phone number and password are required." }, 400);
      }

      const pHash = await hashPassword(password);
      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("phone_number", phoneNumber)
        .eq("password_hash", pHash)
        .maybeSingle();

      if (!ref) {
        return json({ error: "Invalid phone number or password." }, 401);
      }

      return json({
        status: "success",
        referrer: {
          id: ref.id,
          full_name: ref.full_name,
          phone_number: ref.phone_number,
          referral_code: ref.referral_code,
          referral_link: ref.referral_link,
          pending_balance: Number(ref.pending_balance || 0),
          available_balance: Number(ref.available_balance || 0),
          total_earned: Number(ref.total_earned || 0),
          total_paid_out: Number(ref.total_paid_out || 0),
          has_passkey: !!ref.passkey_credential_id,
        },
      });
    }

    // ------------------------------------------------------------------------
    // 3. PASSKEY OPTIONAL SECURITY SETUP
    // ------------------------------------------------------------------------
    if (action === "save-passkey") {
      const referrerId = String(body.referrer_id || "");
      const credentialId = String(body.credential_id || "");
      const publicKey = String(body.public_key || "");

      if (!referrerId || !credentialId) {
        return json({ error: "Missing passkey credential details." }, 400);
      }

      await admin
        .from("referrers")
        .update({
          passkey_credential_id: credentialId,
          passkey_public_key: publicKey,
        })
        .eq("id", referrerId);

      return json({ status: "success", message: "Passkey security setup completed." });
    }

    if (action === "passkey-login") {
      const credentialId = String(body.credential_id || "");
      if (!credentialId) return json({ error: "Passkey credential missing." }, 400);

      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("passkey_credential_id", credentialId)
        .maybeSingle();

      if (!ref) {
        return json({ error: "No referrer account matched this passkey." }, 404);
      }

      return json({
        status: "success",
        referrer: {
          id: ref.id,
          full_name: ref.full_name,
          phone_number: ref.phone_number,
          referral_code: ref.referral_code,
          referral_link: ref.referral_link,
          pending_balance: Number(ref.pending_balance || 0),
          available_balance: Number(ref.available_balance || 0),
          total_earned: Number(ref.total_earned || 0),
          total_paid_out: Number(ref.total_paid_out || 0),
          has_passkey: true,
        },
      });
    }

    // ------------------------------------------------------------------------
    // 4. GET FINANCIAL DASHBOARD DATA
    // ------------------------------------------------------------------------
    if (action === "get-dashboard") {
      const referrerId = String(body.referrer_id || "");
      if (!referrerId) return json({ error: "Missing referrer ID." }, 400);

      // Referrer balances
      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("id", referrerId)
        .maybeSingle();

      if (!ref) return json({ error: "Referrer profile not found." }, 404);

      // Total Referrals Count
      const { data: refList } = await admin
        .from("referrals")
        .select("id, status, created_at")
        .eq("referrer_id", referrerId);

      const totalReferrals = refList?.length || 0;
      const payingReferrals = refList?.filter((r) => r.status === "subscribed").length || 0;

      // Referral Activity Ledger
      const { data: commissions } = await admin
        .from("referral_commissions")
        .select("*")
        .eq("referrer_id", referrerId)
        .order("payment_date", { ascending: false });

      // Payout details
      const { data: payoutDetails } = await admin
        .from("referrer_payout_details")
        .select("payout_type, account_name, account_number, bank_or_network_name, bank_or_network_code, is_verified")
        .eq("referrer_id", referrerId)
        .maybeSingle();

      // Withdrawals history
      const { data: withdrawals } = await admin
        .from("referral_withdrawals")
        .select("*")
        .eq("referrer_id", referrerId)
        .order("requested_at", { ascending: false });

      return json({
        status: "success",
        referrer: {
          id: ref.id,
          full_name: ref.full_name,
          phone_number: ref.phone_number,
          referral_code: ref.referral_code,
          referral_link: ref.referral_link,
          pending_balance: Number(ref.pending_balance || 0),
          available_balance: Number(ref.available_balance || 0),
          reserved_balance: Number(ref.reserved_balance || 0),
          total_earned: Number(ref.total_earned || 0),
          total_paid_out: Number(ref.total_paid_out || 0),
          has_passkey: !!ref.passkey_credential_id,
        },
        metrics: {
          total_referrals: totalReferrals,
          paying_referrals: payingReferrals,
          pending_balance: Number(ref.pending_balance || 0),
          available_balance: Number(ref.available_balance || 0),
          total_earned: Number(ref.total_earned || 0),
          total_paid_out: Number(ref.total_paid_out || 0),
        },
        commissions: (commissions || []).map((c) => ({
          id: c.id,
          payment_reference: c.payment_reference,
          subscription_plan: c.subscription_plan,
          qualifying_amount: Number(c.qualifying_amount),
          commission_amount: Number(c.commission_amount),
          currency: c.currency || "GHS",
          status: c.status,
          payment_date: c.payment_date,
        })),
        withdrawals: (withdrawals || []).map((w) => ({
          id: w.id,
          withdrawal_reference: w.withdrawal_reference,
          amount: Number(w.amount),
          currency: w.currency || "GHS",
          payout_type: w.payout_type,
          account_name: w.account_name,
          account_number: w.account_number,
          bank_or_network_name: w.bank_or_network_name,
          status: w.status,
          failure_reason: w.failure_reason,
          requested_at: w.requested_at,
          completed_at: w.completed_at,
        })),
        payout_details: payoutDetails || null,
      });
    }

    // ------------------------------------------------------------------------
    // 5. FETCH PAYSTACK BANKS & MOBILE MONEY NETWORKS
    // ------------------------------------------------------------------------
    if (action === "get-paystack-channels") {
      if (!paystackKey) {
        return json({ error: "Paystack secret key is missing." }, 500);
      }

      const res = await fetch("https://api.paystack.co/bank?country=ghana", {
        headers: { Authorization: `Bearer ${paystackKey}` },
      });
      const payload = await res.json().catch(() => null);

      if (!res.ok || !payload?.status || !Array.isArray(payload?.data)) {
        // Fallback default list of Paystack supported Ghanaian channels
        return json({
          status: "success",
          mobile_money_networks: [
            { code: "MTN", name: "MTN Mobile Money", type: "mobile_money" },
            { code: "VOD", name: "Telecel (Vodafone) Cash", type: "mobile_money" },
            { code: "ATL", name: "AirtelTigo Money", type: "mobile_money" },
          ],
          banks: [
            { code: "040100", name: "GCB Bank" },
            { code: "130100", name: "Ecobank Ghana" },
            { code: "240100", name: "Fidelity Bank Ghana" },
            { code: "120100", name: "Stanbic Bank Ghana" },
            { code: "030100", name: "Absa Bank Ghana" },
            { code: "180100", name: "Zenith Bank Ghana" },
            { code: "190100", name: "CalBank" },
            { code: "280100", name: "United Bank for Africa (UBA)" },
          ],
        });
      }

      const rawBanks = payload.data;
      const mobileMoneyNetworks = rawBanks
        .filter((b: any) => b.type === "mobile_money" || b.currency === "GHS" && (b.name.includes("Mobile") || b.name.includes("Vodafone") || b.name.includes("MTN") || b.name.includes("Airtel")))
        .map((b: any) => ({ code: b.code, name: b.name, type: "mobile_money" }));

      const banks = rawBanks
        .filter((b: any) => b.type !== "mobile_money" && !b.name.includes("Mobile Money"))
        .map((b: any) => ({ code: b.code, name: b.name, type: "bank" }));

      return json({
        status: "success",
        mobile_money_networks: mobileMoneyNetworks.length > 0 ? mobileMoneyNetworks : [
          { code: "MTN", name: "MTN Mobile Money", type: "mobile_money" },
          { code: "VOD", name: "Telecel (Vodafone) Cash", type: "mobile_money" },
          { code: "ATL", name: "AirtelTigo Money", type: "mobile_money" },
        ],
        banks,
      });
    }

    // ------------------------------------------------------------------------
    // 6. SAVE PAYOUT DETAILS & CREATE PAYSTACK TRANSFER RECIPIENT
    // ------------------------------------------------------------------------
    if (action === "save-payout-details") {
      const referrerId = String(body.referrer_id || "");
      const payoutType = String(body.payout_type || "mobile_money");
      const accountName = String(body.account_name || "").trim();
      const accountNumber = String(body.account_number || "").trim().replace(/\s+/g, "");
      const bankOrNetworkCode = String(body.bank_or_network_code || "").trim();
      const bankOrNetworkName = String(body.bank_or_network_name || "").trim();

      if (!referrerId || !accountName || !accountNumber || !bankOrNetworkCode) {
        return json({ error: "Please complete all required payout account fields." }, 400);
      }
      if (!paystackKey) return json({ error: "Paystack secret key is missing." }, 500);

      // Create Paystack Transfer Recipient
      const recipientPayload: Record<string, any> = {
        type: payoutType === "mobile_money" ? "mobile_money" : "ghipss",
        name: accountName,
        account_number: accountNumber,
        bank_code: bankOrNetworkCode,
        currency: "GHS",
        description: `Adesua Referrer: ${accountName}`,
      };

      const pRes = await fetch("https://api.paystack.co/transferrecipient", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(recipientPayload),
      });

      const pData = await pRes.json().catch(() => null);
      if (!pRes.ok || !pData?.status || !pData?.data?.recipient_code) {
        return json(
          {
            error: pData?.message || "Paystack could not verify or create transfer recipient. Check account details.",
          },
          400
        );
      }

      const recipientCode = pData.data.recipient_code;

      // Upsert into referrer_payout_details table
      const { data: existing } = await admin
        .from("referrer_payout_details")
        .select("id")
        .eq("referrer_id", referrerId)
        .maybeSingle();

      const detailsData = {
        referrer_id: referrerId,
        payout_type: payoutType,
        account_name: accountName,
        account_number: accountNumber,
        bank_or_network_code: bankOrNetworkCode,
        bank_or_network_name: bankOrNetworkName,
        paystack_recipient_code: recipientCode,
        is_verified: true,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        await admin.from("referrer_payout_details").update(detailsData).eq("id", existing.id);
      } else {
        await admin.from("referrer_payout_details").insert(detailsData);
      }

      return json({
        status: "success",
        message: "Payout details saved and verified with Paystack!",
        payout_details: detailsData,
      });
    }

    // ------------------------------------------------------------------------
    // 7. REQUEST WITHDRAWAL & INITIATE PAYSTACK TRANSFER
    // ------------------------------------------------------------------------
    if (action === "request-withdrawal") {
      const referrerId = String(body.referrer_id || "");
      const withdrawAmount = Number(body.amount || 0);

      if (!referrerId || !withdrawAmount || withdrawAmount <= 0) {
        return json({ error: "Please enter a valid withdrawal amount." }, 400);
      }

      if (!paystackKey) return json({ error: "Paystack secret key is missing." }, 500);

      // Fetch referrer balance & saved payout recipient
      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("id", referrerId)
        .maybeSingle();

      if (!ref) return json({ error: "Referrer profile not found." }, 404);

      const availableBalance = Number(ref.available_balance || 0);
      if (withdrawAmount > availableBalance) {
        return json(
          { error: `Insufficient Available Balance. Your available balance is GHS ${availableBalance.toFixed(2)}.` },
          400
        );
      }

      const { data: payoutDetails } = await admin
        .from("referrer_payout_details")
        .select("*")
        .eq("referrer_id", referrerId)
        .maybeSingle();

      if (!payoutDetails || !payoutDetails.paystack_recipient_code) {
        return json({ error: "Please save your Mobile Money or Bank payout details before requesting withdrawal." }, 400);
      }

      // Reserve withdrawal amount immediately to prevent duplicate requests
      const newAvailable = availableBalance - withdrawAmount;
      const newReserved = Number(ref.reserved_balance || 0) + withdrawAmount;

      await admin
        .from("referrers")
        .update({
          available_balance: newAvailable,
          reserved_balance: newReserved,
        })
        .eq("id", referrerId);

      const withdrawalRef = `WDR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const { data: withdrawalRecord, error: insertErr } = await admin
        .from("referral_withdrawals")
        .insert({
          withdrawal_reference: withdrawalRef,
          referrer_id: referrerId,
          amount: withdrawAmount,
          currency: "GHS",
          payout_type: payoutDetails.payout_type,
          account_name: payoutDetails.account_name,
          account_number: payoutDetails.account_number,
          bank_or_network_name: payoutDetails.bank_or_network_name,
          paystack_recipient_code: payoutDetails.paystack_recipient_code,
          status: "processing",
        })
        .select("*")
        .single();

      if (insertErr || !withdrawalRecord) {
        // Rollback reservation
        await admin
          .from("referrers")
          .update({
            available_balance: availableBalance,
            reserved_balance: ref.reserved_balance || 0,
          })
          .eq("id", referrerId);
        return json({ error: "Failed to create withdrawal record." }, 500);
      }

      // Initiate Paystack Transfer (subunits in pesewas: Math.round(amount * 100))
      const transferPayload = {
        source: "balance",
        amount: Math.round(withdrawAmount * 100),
        recipient: payoutDetails.paystack_recipient_code,
        reference: withdrawalRef,
        reason: `Adesua Referral Commission Payout to ${payoutDetails.account_name}`,
      };

      const tRes = await fetch("https://api.paystack.co/transfer", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(transferPayload),
      });

      const tData = await tRes.json().catch(() => null);

      if (!tRes.ok || !tData?.status) {
        const failureMsg = tData?.message || "Paystack transfer request failed.";

        // Restore reserved balance on transfer initiation error
        await admin
          .from("referrers")
          .update({
            available_balance: availableBalance,
            reserved_balance: ref.reserved_balance || 0,
          })
          .eq("id", referrerId);

        await admin
          .from("referral_withdrawals")
          .update({
            status: "failed",
            failure_reason: failureMsg,
          })
          .eq("id", withdrawalRecord.id);

        return json({ error: `Paystack Transfer Error: ${failureMsg}` }, 400);
      }

      const transferCode = tData.data?.transfer_code || "";
      const pStatus = tData.data?.status || "processing";

      // If transfer status is immediately "success", finalize deduction!
      if (pStatus === "success") {
        await admin
          .from("referral_withdrawals")
          .update({
            paystack_transfer_code: transferCode,
            status: "successful",
            completed_at: new Date().toISOString(),
          })
          .eq("id", withdrawalRecord.id);

        await admin
          .from("referrers")
          .update({
            reserved_balance: Math.max(0, newReserved - withdrawAmount),
            total_paid_out: Number(ref.total_paid_out || 0) + withdrawAmount,
          })
          .eq("id", referrerId);

        return json({
          status: "success",
          message: "Transfer executed successfully via Paystack!",
          withdrawal: {
            reference: withdrawalRef,
            amount: withdrawAmount,
            status: "successful",
          },
        });
      }

      // Otherwise transfer is in-flight (pending / processing)
      await admin
        .from("referral_withdrawals")
        .update({
          paystack_transfer_code: transferCode,
          status: "processing",
        })
        .eq("id", withdrawalRecord.id);

      return json({
        status: "success",
        message: "Paystack Transfer initiated! Final confirmation pending.",
        withdrawal: {
          reference: withdrawalRef,
          amount: withdrawAmount,
          status: "processing",
        },
      });
    }

    // ------------------------------------------------------------------------
    // 8. STORE LEARNER REFERRAL LINKAGE (UPON LEARNER REGISTER)
    // ------------------------------------------------------------------------
    if (action === "link-learner-referral") {
      const learnerId = String(body.learner_id || "");
      const referralCode = String(body.referral_code || "").trim();

      if (!learnerId || !referralCode) {
        return json({ error: "Missing learner ID or referral code." }, 400);
      }

      const { data: ref } = await admin
        .from("referrers")
        .select("id")
        .eq("referral_code", referralCode)
        .maybeSingle();

      if (!ref) {
        return json({ error: "Referral code not found." }, 404);
      }

      // Store referral linkage
      await admin
        .from("referrals")
        .insert({
          referrer_id: ref.id,
          learner_id: learnerId,
          referral_code_used: referralCode,
          status: "registered",
        })
        .catch(() => {}); // Ignore duplicate link attempts

      return json({ status: "success", message: "Learner referral linked successfully." });
    }

    return json({ error: "Unknown referral-api action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Internal server error." }, 500);
  }
});
