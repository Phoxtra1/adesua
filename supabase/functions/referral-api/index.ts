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

const PAYSTACK_COUNTRY_CURRENCY: Record<string, { currency: string; name: string }> = {
  GH: { currency: "GHS", name: "ghana" },
  NG: { currency: "NGN", name: "nigeria" },
  KE: { currency: "KES", name: "kenya" },
  ZA: { currency: "ZAR", name: "south africa" },
  EG: { currency: "EGP", name: "egypt" },
  US: { currency: "USD", name: "united states" },
};

function resolveCountryCurrency(inputCountry?: string, inputCurrency?: string): { country: string; currency: string; paystackCountryName: string } {
  const cClean = (inputCountry || "").trim().toUpperCase();
  const currClean = (inputCurrency || "").trim().toUpperCase();

  if (cClean && PAYSTACK_COUNTRY_CURRENCY[cClean]) {
    return {
      country: cClean,
      currency: PAYSTACK_COUNTRY_CURRENCY[cClean].currency,
      paystackCountryName: PAYSTACK_COUNTRY_CURRENCY[cClean].name,
    };
  }

  for (const [code, info] of Object.entries(PAYSTACK_COUNTRY_CURRENCY)) {
    if (info.currency === currClean) {
      return { country: code, currency: currClean, paystackCountryName: info.name };
    }
  }

  return { country: cClean || "US", currency: "USD", paystackCountryName: "united states" };
}

function getCurrencyThresholds(currency: string): { min: number; max: number } {
  switch (currency) {
    case "GHS": return { min: 50, max: 50000 };
    case "NGN": return { min: 5000, max: 50000000 };
    case "KES": return { min: 500, max: 5000000 };
    case "ZAR": return { min: 100, max: 1000000 };
    case "EGP": return { min: 250, max: 2500000 };
    case "USD":
    default: return { min: 5, max: 50000 };
  }
}

function getFallbackChannels(currency: string) {
  switch (currency) {
    case "NGN":
      return {
        mobile_money_networks: [
          { code: "kuda", name: "Kuda Microfinance Bank", type: "mobile_money" },
          { code: "opay", name: "OPay Digital Services", type: "mobile_money" },
          { code: "palmpay", name: "PalmPay Nigeria", type: "mobile_money" },
          { code: "paga", name: "Paga Mobile Money", type: "mobile_money" },
        ],
        banks: [
          { code: "058", name: "Guaranty Trust Bank (GTBank)" },
          { code: "044", name: "Access Bank Nigeria" },
          { code: "057", name: "Zenith Bank Nigeria" },
          { code: "011", name: "First Bank of Nigeria" },
          { code: "033", name: "United Bank for Africa (UBA)" },
        ],
      };
    case "KES":
      return {
        mobile_money_networks: [
          { code: "mpesa", name: "M-Pesa Mobile Money", type: "mobile_money" },
          { code: "airtel", name: "Airtel Money Kenya", type: "mobile_money" },
        ],
        banks: [
          { code: "068", name: "Equity Bank Kenya" },
          { code: "001", name: "KCB Bank Kenya" },
          { code: "011", name: "Co-operative Bank of Kenya" },
          { code: "007", name: "NCBA Bank Kenya" },
        ],
      };
    case "ZAR":
      return {
        mobile_money_networks: [
          { code: "capitec_pay", name: "Capitec Pay", type: "mobile_money" },
        ],
        banks: [
          { code: "470010", name: "Capitec Bank South Africa" },
          { code: "632005", name: "Absa Bank South Africa" },
          { code: "250655", name: "First National Bank (FNB)" },
          { code: "198765", name: "Nedbank South Africa" },
          { code: "051001", name: "Standard Bank South Africa" },
        ],
      };
    case "EGP":
      return {
        mobile_money_networks: [
          { code: "vodafone_cash", name: "Vodafone Cash Egypt", type: "mobile_money" },
          { code: "orange_cash", name: "Orange Cash Egypt", type: "mobile_money" },
          { code: "etisalat_cash", name: "Etisalat Cash Egypt", type: "mobile_money" },
        ],
        banks: [
          { code: "NBE", name: "National Bank of Egypt" },
          { code: "CIB", name: "Commercial International Bank (CIB)" },
          { code: "BM", name: "Banque Misr" },
        ],
      };
    case "USD":
      return {
        mobile_money_networks: [
          { code: "wise", name: "Wise USD Direct Account", type: "mobile_money" },
          { code: "payoneer", name: "Payoneer USD Account", type: "mobile_money" },
          { code: "paypal", name: "PayPal USD Account", type: "mobile_money" },
        ],
        banks: [
          { code: "USD_ACH", name: "US Bank Account (ACH / Routing & Account No)" },
          { code: "USD_WIRE", name: "International USD Bank Direct Wire / SWIFT" },
        ],
      };
    case "GHS":
    default:
      return {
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
      };
  }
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
      const inputIdentifier = String(body.phone_number || body.identifier || "").trim().replace(/\s+/g, "");
      const password = String(body.password || "");

      if (!inputIdentifier || !password) {
        return json({ error: "Phone number/ID and password are required." }, 400);
      }

      const pHash = await hashPassword(password);
      const digits = inputIdentifier.replace(/\D/g, "");
      const last9 = digits.length >= 9 ? digits.slice(-9) : "";

      const { data: allRefs } = await admin.from("referrers").select("*").limit(500);

      const ref = (allRefs || []).find((r: any) => {
        const rPhone = String(r.phone_number || "").trim().replace(/\s+/g, "");
        const rDigits = rPhone.replace(/\D/g, "");
        const rUserId = String(r.user_id || "").trim();
        const rCode = String(r.referral_code || "").trim().toUpperCase();

        if (rPhone.toLowerCase() === inputIdentifier.toLowerCase()) return true;
        if (rUserId && rUserId.toLowerCase() === inputIdentifier.toLowerCase()) return true;
        if (rCode && rCode === inputIdentifier.toUpperCase()) return true;
        if (last9 && rDigits.length >= 9 && rDigits.slice(-9) === last9) return true;
        return false;
      });

      if (!ref) {
        return json({ error: "Invalid phone number/ID or password." }, 401);
      }

      const isMatch = ref.password_hash === pHash || ref.password_hash === "adesua_main_auth";
      if (!isMatch) {
        return json({ error: "Invalid phone number/ID or password." }, 401);
      }

      // Auto-upgrade password hash if created via main Adesua profile integration
      if (ref.password_hash === "adesua_main_auth") {
        await admin.from("referrers").update({ password_hash: pHash }).eq("id", ref.id);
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
        .select("payout_type, account_name, account_number, bank_or_network_name, bank_or_network_code, currency, is_verified")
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
          commission_reference: `COM-${c.id.slice(0, 8)}`,
          commission_amount: Number(c.commission_amount),
          currency: c.currency || "USD",
          status: String(c.status || "AVAILABLE").toUpperCase(),
          earned_at: c.payment_date || c.created_at,
        })),
        withdrawals: (withdrawals || []).map((w) => ({
          id: w.id,
          withdrawal_reference: w.withdrawal_reference,
          amount: Number(w.amount),
          currency: w.currency || "USD",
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
      const { country, currency, paystackCountryName } = resolveCountryCurrency(body.country, body.currency);
      const fallbacks = getFallbackChannels(currency);

      if (paystackKey) {
        try {
          const res = await fetch(`https://api.paystack.co/bank?country=${encodeURIComponent(paystackCountryName)}`, {
            headers: { Authorization: `Bearer ${paystackKey}` },
          });
          const payload = await res.json().catch(() => null);

          if (res.ok && payload?.status && Array.isArray(payload?.data) && payload.data.length > 0) {
            const rawBanks = payload.data;
            const mobileMoneyNetworks = rawBanks
              .filter((b: any) => b.type === "mobile_money" || (b.currency === currency && (b.name.includes("Mobile") || b.name.includes("Vodafone") || b.name.includes("MTN") || b.name.includes("Airtel") || b.name.includes("M-Pesa") || b.name.includes("Cash"))))
              .map((b: any) => ({ code: String(b.code), name: String(b.name), type: "mobile_money" }));

            const banks = rawBanks
              .filter((b: any) => b.type !== "mobile_money" && !b.name.includes("Mobile Money"))
              .map((b: any) => ({ code: String(b.code), name: String(b.name), type: "bank" }));

            return json({
              status: "success",
              country,
              currency,
              mobile_money_networks: mobileMoneyNetworks.length > 0 ? mobileMoneyNetworks : fallbacks.mobile_money_networks,
              banks: banks.length > 0 ? banks : fallbacks.banks,
            });
          }
        } catch (_) {}
      }

      return json({
        status: "success",
        country,
        currency,
        ...fallbacks,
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

      const { country, currency } = resolveCountryCurrency(body.country, body.currency);

      if (!referrerId || !accountName || !accountNumber || !bankOrNetworkCode) {
        return json({ error: "Please complete all required payout account fields." }, 400);
      }

      let recipientCode = `RCP_LOCAL_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      let isVerified = true;

      if (paystackKey) {
        try {
          let recipientType = "bank_account";
          if (payoutType === "mobile_money") {
            recipientType = "mobile_money";
          } else if (currency === "NGN") {
            recipientType = "nuban";
          } else if (currency === "GHS") {
            recipientType = "ghipss";
          }

          const recipientPayload: Record<string, any> = {
            type: recipientType,
            name: accountName,
            account_number: accountNumber,
            bank_code: bankOrNetworkCode,
            currency,
            description: `Adesua Referrer (${currency}): ${accountName}`,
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
          if (pRes.ok && pData?.status && pData?.data?.recipient_code) {
            recipientCode = pData.data.recipient_code;
            isVerified = true;
          }
        } catch (e) {
          console.warn("Paystack recipient creation warning:", e);
        }
      }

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
        currency,
        is_verified: isVerified,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        await admin.from("referrer_payout_details").update(detailsData).eq("id", existing.id);
      } else {
        await admin.from("referrer_payout_details").insert(detailsData);
      }

      return json({
        status: "success",
        message: "Payout account details permanently saved!",
        payout_details: detailsData,
      });
    }

    // ------------------------------------------------------------------------
    // 7. REQUEST WITHDRAWAL (SUBMIT FOR ADMIN APPROVAL & RESERVE BALANCE)
    // ------------------------------------------------------------------------
    if (action === "request-withdrawal") {
      const referrerId = String(body.referrer_id || "");
      const withdrawAmount = Number(body.amount || 0);

      if (!referrerId || !withdrawAmount || withdrawAmount <= 0) {
        return json({ error: "Please enter a valid withdrawal amount." }, 400);
      }

      const { data: payoutDetails } = await admin
        .from("referrer_payout_details")
        .select("*")
        .eq("referrer_id", referrerId)
        .maybeSingle();

      if (!payoutDetails || !payoutDetails.paystack_recipient_code) {
        return json({ error: "Please save your Mobile Money or Bank payout details before requesting withdrawal." }, 400);
      }

      const currency = String(payoutDetails.currency || body.currency || "USD").toUpperCase();
      const thresholds = getCurrencyThresholds(currency);

      if (withdrawAmount < thresholds.min) {
        return json({ error: `Minimum payout request threshold is ${currency} ${thresholds.min}.` }, 400);
      }

      if (withdrawAmount > thresholds.max) {
        return json({ error: `Maximum single payout request limit is ${currency} ${thresholds.max}.` }, 400);
      }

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
          { error: `Insufficient Available Balance. Your available balance is ${currency} ${availableBalance.toFixed(2)}.` },
          400
        );
      }

      // Move funds from available_balance to reserved_balance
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
          currency,
          payout_type: payoutDetails.payout_type,
          account_name: payoutDetails.account_name,
          account_number: payoutDetails.account_number,
          bank_or_network_name: payoutDetails.bank_or_network_name,
          paystack_recipient_code: payoutDetails.paystack_recipient_code,
          status: "PAYOUT_REQUESTED",
        })
        .select("*")
        .single();

      if (insertErr || !withdrawalRecord) {
        // Rollback reservation if insert fails
        await admin
          .from("referrers")
          .update({
            available_balance: availableBalance,
            reserved_balance: ref.reserved_balance || 0,
          })
          .eq("id", referrerId);
        return json({ error: "Failed to submit payout request." }, 500);
      }

      return json({
        status: "success",
        message: "Payout request submitted successfully! Pending Adesua administrator review & approval.",
        withdrawal: {
          reference: withdrawalRef,
          amount: withdrawAmount,
          currency,
          status: "PAYOUT_REQUESTED",
        },
      });
    }

    // ------------------------------------------------------------------------
    // 8. STORE LEARNER REFERRAL LINKAGE (UPON LEARNER REGISTER)
    // ------------------------------------------------------------------------
    if (action === "link-learner-referral") {
      const rawLearner = String(body.learner_id || "");
      let learnerId = rawLearner;
      // The client may send an Adesua ID (ADS-123456) instead of the auth UUID.
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawLearner)) {
        const { data: prof } = await admin
          .from("profiles")
          .select("id")
          .eq("adesua_id", rawLearner.toUpperCase())
          .maybeSingle();
        if (!prof) return json({ error: "Learner profile not found." }, 404);
        learnerId = prof.id;
      }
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
      // Ignore duplicate link attempts
      await admin.from("referrals").upsert(
        {
          referrer_id: ref.id,
          learner_id: learnerId,
          referral_code_used: referralCode,
          status: "registered",
        },
        { onConflict: "referrer_id,learner_id", ignoreDuplicates: true },
      );

      return json({ status: "success", message: "Learner referral linked successfully." });
    }

    return json({ error: "Unknown referral-api action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Internal server error." }, 500);
  }
});
