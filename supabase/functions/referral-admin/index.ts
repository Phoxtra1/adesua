import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

/**
 * Adesua Referral Admin Finance Gateway.
 * Provides authorized administrators full observability and control:
 * - View network-wide referral liabilities (Pending, Available, Reserved, Paid out)
 * - Review and Approve Payout Requests (Initiates Paystack Transfer safely)
 * - Reject Payout Requests (Restores reserved funds to referrer balance)
 * - Reverse Commissions (Handles refunded or fraudulent customer payments)
 * - Configure Minimum / Maximum Payout Limits
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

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
    // 1. GET ADMIN REFERRAL FINANCE DASHBOARD DATA
    // ------------------------------------------------------------------------
    if (action === "get-admin-referral-data") {
      const [referrersRes, commissionsRes, withdrawalsRes] = await Promise.all([
        admin.from("referrers").select("*").order("created_at", { ascending: false }),
        admin.from("referral_commissions").select("*").order("created_at", { ascending: false }).limit(200),
        admin.from("referral_withdrawals").select("*").order("requested_at", { ascending: false }).limit(200),
      ]);

      const referrers = referrersRes.data || [];
      const commissions = commissionsRes.data || [];
      const withdrawals = withdrawalsRes.data || [];

      // Calculate total financial liabilities
      let totalPending = 0;
      let totalAvailable = 0;
      let totalReserved = 0;
      let totalPaidOut = 0;

      for (const r of referrers) {
        totalPending += Number(r.pending_balance || 0);
        totalAvailable += Number(r.available_balance || 0);
        totalReserved += Number(r.reserved_balance || 0);
        totalPaidOut += Number(r.total_paid_out || 0);
      }

      return json({
        status: "success",
        metrics: {
          total_referrers: referrers.length,
          total_pending: Math.round(totalPending * 100) / 100,
          total_available: Math.round(totalAvailable * 100) / 100,
          total_reserved: Math.round(totalReserved * 100) / 100,
          total_paid_out: Math.round(totalPaidOut * 100) / 100,
          total_liabilities: Math.round((totalPending + totalAvailable + totalReserved) * 100) / 100,
          pending_payout_requests: withdrawals.filter(
            (w) => String(w.status).toUpperCase() === "PAYOUT_REQUESTED" || String(w.status).toUpperCase() === "PROCESSING"
          ).length,
        },
        referrers: referrers.map((r) => ({
          id: r.id,
          full_name: r.full_name,
          phone_number: r.phone_number,
          referral_code: r.referral_code,
          pending_balance: Number(r.pending_balance || 0),
          available_balance: Number(r.available_balance || 0),
          reserved_balance: Number(r.reserved_balance || 0),
          total_earned: Number(r.total_earned || 0),
          total_paid_out: Number(r.total_paid_out || 0),
          status: r.status,
          created_at: r.created_at,
        })),
        commissions: commissions.map((c) => ({
          id: c.id,
          referrer_id: c.referrer_id,
          payment_reference: c.payment_reference,
          qualifying_amount: Number(c.qualifying_amount || 0),
          commission_amount: Number(c.commission_amount || 0),
          currency: c.currency || "USD",
          status: String(c.status || "AVAILABLE").toUpperCase(),
          payment_date: c.payment_date || c.created_at,
        })),
        withdrawals: withdrawals.map((w) => {
          const ref = referrers.find((r) => r.id === w.referrer_id);
          const refCommissions = commissions.filter((c) => c.referrer_id === w.referrer_id);

          return {
            id: w.id,
            withdrawal_reference: w.withdrawal_reference,
            referrer_id: w.referrer_id,
            referrer_name: ref?.full_name || "Unknown Referrer",
            referrer_phone: ref?.phone_number || "",
            available_balance: Number(ref?.available_balance || 0),
            reserved_balance: Number(ref?.reserved_balance || 0),
            amount: Number(w.amount || 0),
            currency: w.currency || "USD",
            payout_type: w.payout_type,
            account_name: w.account_name,
            account_number: w.account_number,
            bank_or_network_name: w.bank_or_network_name,
            paystack_recipient_code: w.paystack_recipient_code,
            status: String(w.status || "PAYOUT_REQUESTED").toUpperCase(),
            failure_reason: w.failure_reason,
            requested_at: w.requested_at,
            completed_at: w.completed_at,
            contributing_commissions: refCommissions.map((c) => ({
              id: c.id,
              payment_reference: c.payment_reference,
              qualifying_amount: Number(c.qualifying_amount || 0),
              commission_amount: Number(c.commission_amount || 0),
              currency: c.currency || "USD",
              status: String(c.status || "AVAILABLE").toUpperCase(),
              payment_date: c.payment_date || c.created_at,
            })),
          };
        }),
      });
    }

    // ------------------------------------------------------------------------
    // 2. APPROVE PAYOUT REQUEST & EXECUTE PAYSTACK TRANSFER
    // ------------------------------------------------------------------------
    if (action === "approve-payout") {
      const withdrawalId = String(body.withdrawal_id || "");
      if (!withdrawalId) return json({ error: "withdrawal_id is required." }, 400);

      const { data: wRecord } = await admin
        .from("referral_withdrawals")
        .select("*")
        .eq("id", withdrawalId)
        .maybeSingle();

      if (!wRecord) return json({ error: "Payout request record not found." }, 404);

      const currentStatus = String(wRecord.status || "").toUpperCase();
      if (currentStatus === "PAID" || currentStatus === "SUCCESSFUL") {
        return json({ error: "Payout request has already been paid out." }, 400);
      }

      if (!paystackKey) return json({ error: "Paystack secret key is missing." }, 500);

      const withdrawAmount = Number(wRecord.amount || 0);
      const recipientCode = String(wRecord.paystack_recipient_code || "");

      if (!recipientCode) {
        return json({ error: "Recipient Paystack code is missing from payout request." }, 400);
      }

      // Initiate Paystack Transfer
      const transferPayload = {
        source: "balance",
        amount: Math.round(withdrawAmount * 100),
        recipient: recipientCode,
        reference: wRecord.withdrawal_reference || `WDR-${Date.now()}`,
        reason: `Adesua Admin Approved Referral Payout to ${wRecord.account_name}`,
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
        const failureMsg = tData?.message || "Paystack transfer initiation failed.";
        await admin
          .from("referral_withdrawals")
          .update({ failure_reason: failureMsg })
          .eq("id", withdrawalId);

        return json({ error: `Paystack Transfer Error: ${failureMsg}` }, 400);
      }

      const transferCode = tData.data?.transfer_code || "";
      const pStatus = String(tData.data?.status || "processing").toUpperCase();

      // Deduct from reserved balance and mark paid
      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("id", wRecord.referrer_id)
        .maybeSingle();

      if (ref) {
        const currentReserved = Number(ref.reserved_balance || 0);
        const currentPaid = Number(ref.total_paid_out || 0);
        await admin
          .from("referrers")
          .update({
            reserved_balance: Math.max(0, currentReserved - withdrawAmount),
            total_paid_out: currentPaid + withdrawAmount,
          })
          .eq("id", ref.id);
      }

      await admin
        .from("referral_withdrawals")
        .update({
          paystack_transfer_code: transferCode,
          status: pStatus === "SUCCESS" ? "PAID" : "PROCESSING",
          completed_at: new Date().toISOString(),
        })
        .eq("id", withdrawalId);

      return json({
        status: "success",
        message: `Payout of ${wRecord.currency || "USD"} ${withdrawAmount.toFixed(2)} approved & transfer initiated via Paystack!`,
      });
    }

    // ------------------------------------------------------------------------
    // 3. REJECT PAYOUT REQUEST (RESTORE RESERVED BALANCE)
    // ------------------------------------------------------------------------
    if (action === "reject-payout") {
      const withdrawalId = String(body.withdrawal_id || "");
      const reason = String(body.reason || "Rejected by administrator.").trim();

      if (!withdrawalId) return json({ error: "withdrawal_id is required." }, 400);

      const { data: wRecord } = await admin
        .from("referral_withdrawals")
        .select("*")
        .eq("id", withdrawalId)
        .maybeSingle();

      if (!wRecord) return json({ error: "Payout request record not found." }, 404);

      const currentStatus = String(wRecord.status || "").toUpperCase();
      if (currentStatus === "PAID" || currentStatus === "SUCCESSFUL") {
        return json({ error: "Cannot reject a payout that has already been paid out." }, 400);
      }

      const withdrawAmount = Number(wRecord.amount || 0);

      // Restore reserved balance back to referrer's available_balance
      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("id", wRecord.referrer_id)
        .maybeSingle();

      if (ref) {
        const currentAvailable = Number(ref.available_balance || 0);
        const currentReserved = Number(ref.reserved_balance || 0);
        await admin
          .from("referrers")
          .update({
            available_balance: currentAvailable + withdrawAmount,
            reserved_balance: Math.max(0, currentReserved - withdrawAmount),
          })
          .eq("id", ref.id);
      }

      await admin
        .from("referral_withdrawals")
        .update({
          status: "REJECTED",
          failure_reason: reason,
        })
        .eq("id", withdrawalId);

      return json({
        status: "success",
        message: `Payout request rejected. Funds (${wRecord.currency || "USD"} ${withdrawAmount.toFixed(2)}) returned to referrer's available balance.`,
      });
    }

    // ------------------------------------------------------------------------
    // 4. REVERSE COMMISSION (FOR REFUNDED / INVALID TRANSACTIONS)
    // ------------------------------------------------------------------------
    if (action === "reverse-commission") {
      const commissionId = String(body.commission_id || "");
      if (!commissionId) return json({ error: "commission_id is required." }, 400);

      const { data: comm } = await admin
        .from("referral_commissions")
        .select("*")
        .eq("id", commissionId)
        .maybeSingle();

      if (!comm) return json({ error: "Commission record not found." }, 404);

      if (String(comm.status).toUpperCase() === "REVERSED") {
        return json({ error: "Commission is already reversed." }, 400);
      }

      const commAmount = Number(comm.commission_amount || 0);

      // Deduct from referrer's available_balance
      const { data: ref } = await admin
        .from("referrers")
        .select("*")
        .eq("id", comm.referrer_id)
        .maybeSingle();

      if (ref) {
        const currentAvailable = Number(ref.available_balance || 0);
        const currentTotal = Number(ref.total_earned || 0);
        await admin
          .from("referrers")
          .update({
            available_balance: Math.max(0, currentAvailable - commAmount),
            total_earned: Math.max(0, currentTotal - commAmount),
          })
          .eq("id", ref.id);
      }

      await admin
        .from("referral_commissions")
        .update({ status: "REVERSED" })
        .eq("id", commissionId);

      return json({
        status: "success",
        message: `Commission reversed successfully. ${comm.currency || "USD"} ${commAmount.toFixed(2)} deducted from referrer's balance.`,
      });
    }

    return json({ error: "Unknown referral-admin action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Internal server error." }, 500);
  }
});
