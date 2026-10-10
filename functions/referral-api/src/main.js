async function hashPassword(password) {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(password + '_adesua_ref_salt'));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'REF-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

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

    async createDocument(collectionId, documentId, data) {
      try {
        const payload = { documentId: documentId || 'unique()', data };
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        if (res.ok) return await res.json();
      } catch {}
      return null;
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

  if (action === 'get-or-create-referrer') {
    const userId = String(body.user_id || '').trim();
    const fullName = String(body.full_name || 'Adesua Partner').trim();
    const adesuaId = String(body.adesua_id || '').trim();
    const baseUrl = String(body.origin || 'https://adesua.app');

    if (!userId && !adesuaId) {
      return res.json({ error: 'Main Adesua User ID or Adesua ID is required.' }, 400);
    }

    let existingRef = null;
    if (userId) {
      const list = await db.listDocuments('referrers', [`equal("user_id", "${userId}")`]);
      existingRef = list[0] || null;
    }
    if (!existingRef && adesuaId) {
      const list = await db.listDocuments('referrers', [`equal("phone_number", "${adesuaId}")`]);
      existingRef = list[0] || null;
    }

    if (existingRef) {
      const refId = existingRef.$id || existingRef.id;
      if (userId && !existingRef.user_id) {
        await db.updateDocument('referrers', refId, { user_id: userId });
      }
      return res.json({
        status: 'success',
        referrer: {
          id: refId,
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

    let referralCode = generateReferralCode();
    for (let i = 0; i < 5; i++) {
      const cCheck = await db.listDocuments('referrers', [`equal("referral_code", "${referralCode}")`]);
      if (cCheck.length === 0) break;
      referralCode = generateReferralCode();
    }

    const referralLink = `${baseUrl}/register?ref=${referralCode}`;
    const phoneOrId = adesuaId || userId || `REF-${Date.now()}`;

    const newRef = await db.createDocument('referrers', null, {
      user_id: userId || null,
      full_name: fullName,
      phone_number: phoneOrId,
      password_hash: 'adesua_main_auth',
      referral_code: referralCode,
      referral_link: referralLink,
      pending_balance: 0,
      available_balance: 0,
      reserved_balance: 0,
      total_earned: 0,
      total_paid_out: 0,
      status: 'active',
      created_at: new Date().toISOString(),
    });

    if (!newRef) return res.json({ error: 'Failed to create referrer record.' }, 500);

    const newId = newRef.$id || newRef.id;

    return res.json({
      status: 'success',
      referrer: {
        id: newId,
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

  if (action === 'register') {
    const fullName = String(body.full_name || '').trim();
    const phoneNumber = String(body.phone_number || '').trim().replace(/\s+/g, '');
    const password = String(body.password || '');

    if (!fullName || fullName.length < 2) return res.json({ error: 'Please enter your full name.' }, 400);
    if (!phoneNumber || phoneNumber.length < 8) return res.json({ error: 'Please enter a valid phone number.' }, 400);
    if (!password || password.length < 6) return res.json({ error: 'Password must be at least 6 characters long.' }, 400);

    const existing = await db.listDocuments('referrers', [`equal("phone_number", "${phoneNumber}")`]);
    if (existing.length > 0) return res.json({ error: 'An account with this phone number already exists.' }, 400);

    const pHash = await hashPassword(password);
    let referralCode = generateReferralCode();
    for (let i = 0; i < 5; i++) {
      const cCheck = await db.listDocuments('referrers', [`equal("referral_code", "${referralCode}")`]);
      if (cCheck.length === 0) break;
      referralCode = generateReferralCode();
    }

    const baseUrl = String(body.origin || 'https://adesua.app');
    const referralLink = `${baseUrl}/register?ref=${referralCode}`;

    const newRef = await db.createDocument('referrers', null, {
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
      status: 'active',
      created_at: new Date().toISOString(),
    });

    if (!newRef) return res.json({ error: 'Failed to create referrer account.' }, 500);

    const newId = newRef.$id || newRef.id;

    return res.json({
      status: 'success',
      referrer: {
        id: newId,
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

  if (action === 'login') {
    const inputIdentifier = String(body.phone_number || body.identifier || '').trim().replace(/\s+/g, '');
    const password = String(body.password || '');

    if (!inputIdentifier || !password) return res.json({ error: 'Phone number/ID and password are required.' }, 400);

    const pHash = await hashPassword(password);
    const digits = inputIdentifier.replace(/\D/g, '');
    const last9 = digits.length >= 9 ? digits.slice(-9) : '';

    // Fetch candidate referrers to match flexible phone formats, Adesua ID, user_id, or referral code
    const allRefs = await db.listDocuments('referrers', ['limit(500)']);
    const ref = allRefs.find((r) => {
      const rPhone = String(r.phone_number || '').trim().replace(/\s+/g, '');
      const rDigits = rPhone.replace(/\D/g, '');
      const rUserId = String(r.user_id || '').trim();
      const rCode = String(r.referral_code || '').trim().toUpperCase();

      if (rPhone.toLowerCase() === inputIdentifier.toLowerCase()) return true;
      if (rUserId && rUserId.toLowerCase() === inputIdentifier.toLowerCase()) return true;
      if (rCode && rCode === inputIdentifier.toUpperCase()) return true;
      if (last9 && rDigits.length >= 9 && rDigits.slice(-9) === last9) return true;
      return false;
    });

    if (!ref) return res.json({ error: 'Invalid phone number/ID or password.' }, 401);

    const isMatch = ref.password_hash === pHash || ref.password_hash === 'adesua_main_auth';
    if (!isMatch) return res.json({ error: 'Invalid phone number/ID or password.' }, 401);

    const refId = ref.$id || ref.id;

    // Auto-upgrade password hash if created via main Adesua profile integration
    if (ref.password_hash === 'adesua_main_auth') {
      await db.updateDocument('referrers', refId, { password_hash: pHash });
    }

    return res.json({
      status: 'success',
      referrer: {
        id: refId,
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

  if (action === 'save-passkey') {
    const referrerId = String(body.referrer_id || '');
    const credentialId = String(body.credential_id || '');
    const publicKey = String(body.public_key || '');

    if (!referrerId || !credentialId) return res.json({ error: 'Missing passkey credential details.' }, 400);

    await db.updateDocument('referrers', referrerId, {
      passkey_credential_id: credentialId,
      passkey_public_key: publicKey,
    });

    return res.json({ status: 'success', message: 'Passkey security setup completed.' });
  }

  if (action === 'passkey-login') {
    const credentialId = String(body.credential_id || '');
    if (!credentialId) return res.json({ error: 'Passkey credential missing.' }, 400);

    const list = await db.listDocuments('referrers', [`equal("passkey_credential_id", "${credentialId}")`]);
    const ref = list[0] || null;

    if (!ref) return res.json({ error: 'No referrer account matched this passkey.' }, 404);

    const refId = ref.$id || ref.id;

    return res.json({
      status: 'success',
      referrer: {
        id: refId,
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

  if (action === 'get-dashboard') {
    const referrerId = String(body.referrer_id || '');
    if (!referrerId) return res.json({ error: 'Missing referrer ID.' }, 400);

    const ref = await db.getDocument('referrers', referrerId);
    if (!ref) return res.json({ error: 'Referrer profile not found.' }, 404);

    const [refList, commissions, payoutDetailsList, withdrawals] = await Promise.all([
      db.listDocuments('referrals', [`equal("referrer_id", "${referrerId}")`]),
      db.listDocuments('referral_commissions', [`equal("referrer_id", "${referrerId}")`, 'orderDesc("$createdAt")']),
      db.listDocuments('referrer_payout_details', [`equal("referrer_id", "${referrerId}")`]),
      db.listDocuments('referral_withdrawals', [`equal("referrer_id", "${referrerId}")`, 'orderDesc("$createdAt")']),
    ]);

    const refId = ref.$id || ref.id;
    const totalReferrals = refList.length;
    const payingReferrals = refList.filter((r) => r.status === 'subscribed').length;

    return res.json({
      status: 'success',
      referrer: {
        id: refId,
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
      commissions: commissions.map((c) => ({
        id: c.$id || c.id,
        commission_reference: `COM-${(c.$id || c.id).slice(0, 8)}`,
        commission_amount: Number(c.commission_amount),
        currency: c.currency || 'GHS',
        status: String(c.status || 'AVAILABLE').toUpperCase(),
        earned_at: c.payment_date || c.created_at || c.$createdAt,
      })),
      withdrawals: withdrawals.map((w) => ({
        id: w.$id || w.id,
        withdrawal_reference: w.withdrawal_reference,
        amount: Number(w.amount),
        currency: w.currency || 'GHS',
        payout_type: w.payout_type,
        account_name: w.account_name,
        account_number: w.account_number,
        bank_or_network_name: w.bank_or_network_name,
        status: w.status,
        failure_reason: w.failure_reason,
        requested_at: w.requested_at || w.$createdAt,
        completed_at: w.completed_at,
      })),
      payout_details: payoutDetailsList[0] || null,
    });
  }

  if (action === 'get-paystack-channels') {
    if (paystackKey) {
      try {
        const psRes = await fetch('https://api.paystack.co/bank?country=ghana', {
          headers: { Authorization: `Bearer ${paystackKey}` },
        });
        const payload = await psRes.json().catch(() => null);
        if (psRes.ok && payload?.status && Array.isArray(payload?.data)) {
          const rawBanks = payload.data;
          const mobileMoneyNetworks = rawBanks
            .filter((b) => b.type === 'mobile_money' || (b.currency === 'GHS' && (b.name.includes('Mobile') || b.name.includes('Vodafone') || b.name.includes('MTN') || b.name.includes('Airtel'))))
            .map((b) => ({ code: String(b.code), name: String(b.name), type: 'mobile_money' }));

          const banks = rawBanks
            .filter((b) => b.type !== 'mobile_money' && !b.name.includes('Mobile Money'))
            .map((b) => ({ code: String(b.code), name: String(b.name), type: 'bank' }));

          return res.json({
            status: 'success',
            mobile_money_networks: mobileMoneyNetworks.length > 0 ? mobileMoneyNetworks : [
              { code: 'MTN', name: 'MTN Mobile Money', type: 'mobile_money' },
              { code: 'VOD', name: 'Telecel (Vodafone) Cash', type: 'mobile_money' },
              { code: 'ATL', name: 'AirtelTigo Money', type: 'mobile_money' },
            ],
            banks,
          });
        }
      } catch {}
    }

    return res.json({
      status: 'success',
      mobile_money_networks: [
        { code: 'MTN', name: 'MTN Mobile Money', type: 'mobile_money' },
        { code: 'VOD', name: 'Telecel (Vodafone) Cash', type: 'mobile_money' },
        { code: 'ATL', name: 'AirtelTigo Money', type: 'mobile_money' },
      ],
      banks: [
        { code: '040100', name: 'GCB Bank' },
        { code: '130100', name: 'Ecobank Ghana' },
        { code: '240100', name: 'Fidelity Bank Ghana' },
        { code: '120100', name: 'Stanbic Bank Ghana' },
        { code: '030100', name: 'Absa Bank Ghana' },
        { code: '180100', name: 'Zenith Bank Ghana' },
        { code: '190100', name: 'CalBank' },
        { code: '280100', name: 'United Bank for Africa (UBA)' },
      ],
    });
  }

  if (action === 'save-payout-details') {
    const referrerId = String(body.referrer_id || '');
    const payoutType = String(body.payout_type || 'mobile_money');
    const accountName = String(body.account_name || '').trim();
    const accountNumber = String(body.account_number || '').trim().replace(/\s+/g, '');
    const bankOrNetworkCode = String(body.bank_or_network_code || '').trim();
    const bankOrNetworkName = String(body.bank_or_network_name || '').trim();

    if (!referrerId || !accountName || !accountNumber || !bankOrNetworkCode) {
      return res.json({ error: 'Please complete all required payout account fields.' }, 400);
    }

    let recipientCode = `RCP_LOCAL_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    let isVerified = true;

    if (paystackKey) {
      try {
        const recipientPayload = {
          type: payoutType === 'mobile_money' ? 'mobile_money' : 'ghipss',
          name: accountName,
          account_number: accountNumber,
          bank_code: bankOrNetworkCode,
          currency: 'GHS',
          description: `Adesua Referrer: ${accountName}`,
        };

        const pRes = await fetch('https://api.paystack.co/transferrecipient', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${paystackKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(recipientPayload),
        });

        const pData = await pRes.json().catch(() => null);
        if (pRes.ok && pData?.status && pData?.data?.recipient_code) {
          recipientCode = pData.data.recipient_code;
          isVerified = true;
        }
      } catch (e) {
        log?.("Paystack recipient creation warning: " + (e?.message || e));
      }
    }

    const existingList = await db.listDocuments('referrer_payout_details', [`equal("referrer_id", "${referrerId}")`]);
    const existing = existingList[0] || null;

    const detailsData = {
      referrer_id: referrerId,
      payout_type: payoutType,
      account_name: accountName,
      account_number: accountNumber,
      bank_or_network_code: bankOrNetworkCode,
      bank_or_network_name: bankOrNetworkName,
      paystack_recipient_code: recipientCode,
      is_verified: isVerified,
      updated_at: new Date().toISOString(),
    };

    let savedDoc = null;
    if (existing) {
      const docId = existing.$id || existing.id;
      savedDoc = await db.updateDocument('referrer_payout_details', docId, detailsData);
    } else {
      savedDoc = await db.createDocument('referrer_payout_details', null, detailsData);
    }

    return res.json({
      status: 'success',
      message: 'Payout account details permanently saved!',
      payout_details: savedDoc || detailsData,
    });
  }

  if (action === 'request-withdrawal') {
    const referrerId = String(body.referrer_id || '');
    const withdrawAmount = Number(body.amount || 0);

    if (!referrerId || !withdrawAmount || withdrawAmount <= 0) {
      return res.json({ error: 'Please enter a valid withdrawal amount.' }, 400);
    }

    const MIN_PAYOUT = 50;
    const MAX_PAYOUT = 5000;

    if (withdrawAmount < MIN_PAYOUT) return res.json({ error: `Minimum payout request threshold is GHS ${MIN_PAYOUT}.` }, 400);
    if (withdrawAmount > MAX_PAYOUT) return res.json({ error: `Maximum single payout request limit is GHS ${MAX_PAYOUT}.` }, 400);

    const ref = await db.getDocument('referrers', referrerId);
    if (!ref) return res.json({ error: 'Referrer profile not found.' }, 404);

    const availableBalance = Number(ref.available_balance || 0);
    if (withdrawAmount > availableBalance) {
      return res.json({ error: `Insufficient Available Balance (GHS ${availableBalance.toFixed(2)}).` }, 400);
    }

    const detailsList = await db.listDocuments('referrer_payout_details', [`equal("referrer_id", "${referrerId}")`]);
    const payoutDetails = detailsList[0] || null;

    if (!payoutDetails || !payoutDetails.paystack_recipient_code) {
      return res.json({ error: 'Please save your Mobile Money or Bank payout details before requesting withdrawal.' }, 400);
    }

    const refId = ref.$id || ref.id;
    const newAvailable = availableBalance - withdrawAmount;
    const newReserved = Number(ref.reserved_balance || 0) + withdrawAmount;

    await db.updateDocument('referrers', refId, {
      available_balance: newAvailable,
      reserved_balance: newReserved,
    });

    const withdrawalRef = `WDR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const withdrawalRecord = await db.createDocument('referral_withdrawals', null, {
      withdrawal_reference: withdrawalRef,
      referrer_id: referrerId,
      amount: withdrawAmount,
      currency: payoutDetails.currency || 'GHS',
      payout_type: payoutDetails.payout_type,
      account_name: payoutDetails.account_name,
      account_number: payoutDetails.account_number,
      bank_or_network_name: payoutDetails.bank_or_network_name,
      paystack_recipient_code: payoutDetails.paystack_recipient_code,
      status: 'PAYOUT_REQUESTED',
      requested_at: new Date().toISOString(),
    });

    if (!withdrawalRecord) {
      await db.updateDocument('referrers', refId, {
        available_balance: availableBalance,
        reserved_balance: ref.reserved_balance || 0,
      });
      return res.json({ error: 'Failed to submit payout request.' }, 500);
    }

    return res.json({
      status: 'success',
      message: 'Payout request submitted successfully! Pending administrator review.',
      withdrawal: {
        reference: withdrawalRef,
        amount: withdrawAmount,
        status: 'PAYOUT_REQUESTED',
      },
    });
  }

  if (action === 'link-learner-referral') {
    const rawLearner = String(body.learner_id || '');
    let learnerId = rawLearner;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawLearner)) {
      const profs = await db.listDocuments('profiles', [`equal("adesua_id", "${rawLearner.toUpperCase()}")`]);
      if (!profs[0]) return res.json({ error: 'Learner profile not found.' }, 404);
      learnerId = profs[0].$id || profs[0].id;
    }
    const referralCode = String(body.referral_code || '').trim();

    if (!learnerId || !referralCode) return res.json({ error: 'Missing learner ID or referral code.' }, 400);

    const refList = await db.listDocuments('referrers', [`equal("referral_code", "${referralCode}")`]);
    const ref = refList[0] || null;

    if (!ref) return res.json({ error: 'Referral code not found.' }, 404);

    const refId = ref.$id || ref.id;

    const existingRefLinks = await db.listDocuments('referrals', [`equal("referrer_id", "${refId}")`, `equal("learner_id", "${learnerId}")`]);
    if (existingRefLinks.length === 0) {
      await db.createDocument('referrals', null, {
        referrer_id: refId,
        learner_id: learnerId,
        referral_code_used: referralCode,
        status: 'registered',
        created_at: new Date().toISOString(),
      });
    }

    return res.json({ status: 'success', message: 'Learner referral linked successfully.' });
  }

  return res.json({ error: 'Unknown referral-api action.' }, 400);
};
