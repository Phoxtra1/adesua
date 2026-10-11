function createDbClient(endpoint, project, apiKey, dbId) {
  const headers = {
    'X-Appwrite-Project': project,
    'Content-Type': 'application/json',
  };
  if (apiKey) headers['X-Appwrite-Key'] = apiKey;

  return {
    async getDocument(collectionId, documentId) {
      try {
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, { headers });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    },

    async listDocuments(collectionId, queries = []) {
      try {
        const params = new URLSearchParams();
        queries.forEach((q, idx) => params.append(`queries[${idx}]`, q));
        const qStr = params.toString();
        const url = `${endpoint}/databases/${dbId}/collections/${collectionId}/documents${qStr ? `?${qStr}` : ''}`;
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          return data.documents || [];
        }
      } catch {}
      return [];
    },

    async updateDocument(collectionId, documentId, data) {
      try {
        const payload = { data };
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(payload),
        });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    }
  };
}

export default async ({ req, res, log, error }) => {
  let body = {};
  if (req.bodyJson && typeof req.bodyJson === 'object') {
    body = req.bodyJson;
  } else if (typeof req.body === 'object' && req.body !== null) {
    body = req.body;
  } else if (typeof req.body === 'string' && req.body.trim()) {
    try { body = JSON.parse(req.body); } catch {}
  } else if (typeof req.bodyRaw === 'string' && req.bodyRaw.trim()) {
    try { body = JSON.parse(req.bodyRaw); } catch {}
  }

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';
  const paystackKey = process.env.PAYSTACK_SECRET_KEY || '';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const action = String(body.action || '');

  if (action === 'get-admin-referral-data') {
    const [referrers, commissions, withdrawals] = await Promise.all([
      db.listDocuments('referrers', ['limit(1000)']),
      db.listDocuments('referral_commissions', ['orderDesc("$createdAt")', 'limit(200)']),
      db.listDocuments('referral_withdrawals', ['orderDesc("$createdAt")', 'limit(200)']),
    ]);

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

    return res.json({
      status: 'success',
      metrics: {
        total_referrers: referrers.length,
        total_pending: Math.round(totalPending * 100) / 100,
        total_available: Math.round(totalAvailable * 100) / 100,
        total_reserved: Math.round(totalReserved * 100) / 100,
        total_paid_out: Math.round(totalPaidOut * 100) / 100,
        total_liabilities: Math.round((totalPending + totalAvailable + totalReserved) * 100) / 100,
        pending_payout_requests: withdrawals.filter(
          (w) => String(w.status).toUpperCase() === 'PAYOUT_REQUESTED' || String(w.status).toUpperCase() === 'PROCESSING'
        ).length,
      },
      referrers: referrers.map((r) => ({
        id: r.$id || r.id,
        full_name: r.full_name,
        phone_number: r.phone_number,
        referral_code: r.referral_code,
        pending_balance: Number(r.pending_balance || 0),
        available_balance: Number(r.available_balance || 0),
        reserved_balance: Number(r.reserved_balance || 0),
        total_earned: Number(r.total_earned || 0),
        total_paid_out: Number(r.total_paid_out || 0),
        status: r.status,
        created_at: r.created_at || r.$createdAt,
      })),
      commissions: commissions.map((c) => ({
        id: c.$id || c.id,
        referrer_id: c.referrer_id,
        payment_reference: c.payment_reference,
        qualifying_amount: Number(c.qualifying_amount || 0),
        commission_amount: Number(c.commission_amount || 0),
        currency: c.currency || 'USD',
        status: String(c.status || 'AVAILABLE').toUpperCase(),
        payment_date: c.payment_date || c.created_at || c.$createdAt,
      })),
      withdrawals: withdrawals.map((w) => {
        const ref = referrers.find((r) => (r.$id || r.id) === w.referrer_id);
        const refCommissions = commissions.filter((c) => c.referrer_id === w.referrer_id);
        return {
          id: w.$id || w.id,
          withdrawal_reference: w.withdrawal_reference,
          referrer_id: w.referrer_id,
          referrer_name: ref?.full_name || 'Unknown Referrer',
          referrer_phone: ref?.phone_number || '',
          available_balance: Number(ref?.available_balance || 0),
          reserved_balance: Number(ref?.reserved_balance || 0),
          amount: Number(w.amount || 0),
          currency: w.currency || 'USD',
          payout_type: w.payout_type,
          account_name: w.account_name,
          account_number: w.account_number,
          bank_or_network_name: w.bank_or_network_name,
          paystack_recipient_code: w.paystack_recipient_code,
          status: String(w.status || 'PAYOUT_REQUESTED').toUpperCase(),
          failure_reason: w.failure_reason,
          requested_at: w.requested_at || w.$createdAt,
          completed_at: w.completed_at,
          contributing_commissions: refCommissions.map((c) => ({
            id: c.$id || c.id,
            payment_reference: c.payment_reference,
            qualifying_amount: Number(c.qualifying_amount || 0),
            commission_amount: Number(c.commission_amount || 0),
            currency: c.currency || 'USD',
            status: String(c.status || 'AVAILABLE').toUpperCase(),
            payment_date: c.payment_date || c.created_at || c.$createdAt,
          })),
        };
      }),
    });
  }

  if (action === 'approve-payout') {
    const withdrawalId = String(body.withdrawal_id || '');
    if (!withdrawalId) return res.json({ error: 'withdrawal_id is required.' }, 400);

    const wRecord = await db.getDocument('referral_withdrawals', withdrawalId);
    if (!wRecord) return res.json({ error: 'Payout request record not found.' }, 404);

    const currentStatus = String(wRecord.status || '').toUpperCase();
    if (currentStatus === 'PAID' || currentStatus === 'SUCCESSFUL') {
      return res.json({ error: 'Payout request has already been paid out.' }, 400);
    }

    if (!paystackKey) return res.json({ error: 'Paystack secret key is missing.' }, 500);

    const withdrawAmount = Number(wRecord.amount || 0);
    const recipientCode = String(wRecord.paystack_recipient_code || '');
    if (!recipientCode) return res.json({ error: 'Recipient Paystack code is missing.' }, 400);

    const transferPayload = {
      source: 'balance',
      amount: Math.round(withdrawAmount * 100),
      recipient: recipientCode,
      reference: wRecord.withdrawal_reference || `WDR-${Date.now()}`,
      reason: `Adesua Admin Approved Referral Payout to ${wRecord.account_name}`,
    };

    const tRes = await fetch('https://api.paystack.co/transfer', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${paystackKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(transferPayload),
    });

    const tData = await tRes.json().catch(() => null);
    if (!tRes.ok || !tData?.status) {
      const failureMsg = tData?.message || 'Paystack transfer initiation failed.';
      await db.updateDocument('referral_withdrawals', withdrawalId, { failure_reason: failureMsg });
      return res.json({ error: `Paystack Transfer Error: ${failureMsg}` }, 400);
    }

    const transferCode = tData.data?.transfer_code || '';
    const pStatus = String(tData.data?.status || 'processing').toUpperCase();

    const ref = await db.getDocument('referrers', wRecord.referrer_id);
    if (ref) {
      const currentReserved = Number(ref.reserved_balance || 0);
      const currentPaid = Number(ref.total_paid_out || 0);
      await db.updateDocument('referrers', wRecord.referrer_id, {
        reserved_balance: Math.max(0, currentReserved - withdrawAmount),
        total_paid_out: currentPaid + withdrawAmount,
      });
    }

    await db.updateDocument('referral_withdrawals', withdrawalId, {
      paystack_transfer_code: transferCode,
      status: pStatus === 'SUCCESS' ? 'PAID' : 'PROCESSING',
      completed_at: new Date().toISOString(),
    });

    return res.json({
      status: 'success',
      message: `Payout of ${wRecord.currency || 'USD'} ${withdrawAmount.toFixed(2)} approved & transfer initiated via Paystack!`,
    });
  }

  if (action === 'reject-payout') {
    const withdrawalId = String(body.withdrawal_id || '');
    const reason = String(body.reason || 'Rejected by administrator.').trim();
    if (!withdrawalId) return res.json({ error: 'withdrawal_id is required.' }, 400);

    const wRecord = await db.getDocument('referral_withdrawals', withdrawalId);
    if (!wRecord) return res.json({ error: 'Payout request record not found.' }, 404);

    const currentStatus = String(wRecord.status || '').toUpperCase();
    if (currentStatus === 'PAID' || currentStatus === 'SUCCESSFUL') {
      return res.json({ error: 'Cannot reject a payout that has already been paid out.' }, 400);
    }

    const withdrawAmount = Number(wRecord.amount || 0);
    const ref = await db.getDocument('referrers', wRecord.referrer_id);
    if (ref) {
      const currentAvailable = Number(ref.available_balance || 0);
      const currentReserved = Number(ref.reserved_balance || 0);
      await db.updateDocument('referrers', wRecord.referrer_id, {
        available_balance: currentAvailable + withdrawAmount,
        reserved_balance: Math.max(0, currentReserved - withdrawAmount),
      });
    }

    await db.updateDocument('referral_withdrawals', withdrawalId, {
      status: 'REJECTED',
      failure_reason: reason,
    });

    return res.json({
      status: 'success',
      message: `Payout request rejected. Funds (${wRecord.currency || 'USD'} ${withdrawAmount.toFixed(2)}) returned to referrer available balance.`,
    });
  }

  if (action === 'reverse-commission') {
    const commissionId = String(body.commission_id || '');
    if (!commissionId) return res.json({ error: 'commission_id is required.' }, 400);

    const comm = await db.getDocument('referral_commissions', commissionId);
    if (!comm) return res.json({ error: 'Commission record not found.' }, 404);

    if (String(comm.status).toUpperCase() === 'REVERSED') {
      return res.json({ error: 'Commission is already reversed.' }, 400);
    }

    const commAmount = Number(comm.commission_amount || 0);
    const ref = await db.getDocument('referrers', comm.referrer_id);
    if (ref) {
      const currentAvailable = Number(ref.available_balance || 0);
      const currentTotal = Number(ref.total_earned || 0);
      await db.updateDocument('referrers', comm.referrer_id, {
        available_balance: Math.max(0, currentAvailable - commAmount),
        total_earned: Math.max(0, currentTotal - commAmount),
      });
    }

    await db.updateDocument('referral_commissions', commissionId, { status: 'REVERSED' });

    return res.json({
      status: 'success',
      message: `Commission reversed successfully. ${comm.currency || 'USD'} ${commAmount.toFixed(2)} deducted.`,
    });
  }

  return res.json({ error: 'Unknown referral-admin action.' }, 400);
};
