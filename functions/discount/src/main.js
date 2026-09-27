/**
 * Appwrite Backend Discount Function
 * Self-hosted Appwrite function for Adesua project (Project ID: adesua, DB ID: adesua-db).
 *
 * Actions:
 * - "evaluate_discount": Authoritative server-side discount evaluation
 * - "record_redemption": Increments redemption count on completed payment
 */

function createDbClient(endpoint, project, apiKey, dbId) {
  const headers = {
    'X-Appwrite-Project': project,
    'Content-Type': 'application/json',
  };
  if (apiKey) headers['X-Appwrite-Key'] = apiKey;

  return {
    async listPromotions() {
      try {
        const url = `${endpoint}/databases/${dbId}/collections/promotions/documents?queries[0]=${encodeURIComponent(JSON.stringify({ method: 'limit', values: [200] }))}`;
        const res = await fetch(url, { headers });
        if (!res.ok) return [];
        const data = await res.json();
        return (data.documents || []).map((d) => {
          let parsed = {};
          try { parsed = JSON.parse(d.data_json || '{}'); } catch {}
          return { ...parsed, id: d.$id };
        });
      } catch {
        return [];
      }
    },

    async recordRedemption(promotionId) {
      if (!promotionId) return false;
      try {
        const getUrl = `${endpoint}/databases/${dbId}/collections/promotions/documents/${encodeURIComponent(promotionId)}`;
        const getRes = await fetch(getUrl, { headers });
        if (!getRes.ok) return false;
        const doc = await getRes.json();
        let parsed = {};
        try { parsed = JSON.parse(doc.data_json || '{}'); } catch {}
        parsed.current_redemptions = (parsed.current_redemptions || 0) + 1;

        const updateRes = await fetch(getUrl, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ data: { data_json: JSON.stringify(parsed) } }),
        });
        return updateRes.ok;
      } catch {
        return false;
      }
    },
  };
}

export function applyPromotion(promos, params) {
  const { product, originalPrice, userId, adesuaId, organizationId, isRenewal } = params;
  const none = (reason) => ({
    applicable: false,
    product,
    originalPrice,
    discountPercent: 0,
    discountAmount: 0,
    finalAmount: originalPrice,
    reason,
  });

  const now = Date.now();
  const activeAndBounded = promos.filter((p) => {
    if (p.product !== product) return false;
    if (!p.is_active) return false;
    if (p.start_date && new Date(p.start_date).getTime() > now) return false;
    if (p.end_date && new Date(p.end_date).getTime() < now) return false;
    return true;
  });

  const isExpiredOrInactive = promos.some(
    (p) => p.product === product && p.end_date && new Date(p.end_date).getTime() < now
  );

  const eligible = activeAndBounded.filter((p) => {
    if (p.max_redemptions != null && (p.current_redemptions ?? 0) >= p.max_redemptions) return false;
    if (p.first_period_only && isRenewal) return false;
    if (p.eligibility_type === 'selected_institutions') return !!organizationId && (p.target_institution_ids || []).includes(organizationId);
    if (p.eligibility_type === 'selected_users') {
      const t = p.target_user_ids || [];
      return (!!userId && t.includes(userId)) || (!!adesuaId && t.includes(adesuaId));
    }
    return true;
  });

  if (eligible.length === 0) {
    if (isExpiredOrInactive) return none('Promotion expired or inactive');
    return none('No eligible active promotion');
  }

  const promo = eligible.sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent))[0];
  const discountPercent = Math.min(100, Math.max(0, Number(promo.discount_percent || 0)));
  const priceCents = Math.round(originalPrice * 100);
  const finalCents = Math.max(0, Math.round((priceCents * (100 - discountPercent)) / 100));

  return {
    applicable: discountPercent > 0,
    promotionId: promo.id,
    promotionName: promo.title,
    product,
    originalPrice,
    discountPercent,
    discountAmount: (priceCents - finalCents) / 100,
    finalAmount: finalCents / 100,
    eligibilityType: promo.eligibility_type,
  };
}

export default async ({ req, res }) => {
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

  const db = createDbClient(endpoint, project, apiKey, dbId);
  const action = String(body.action || 'evaluate_discount');

  if (action === 'evaluate_discount') {
    const product = body.product || 'CAREER_DEVELOPMENT';
    const originalPrice = Number(body.originalPrice || 0);
    const promos = await db.listPromotions();
    const evaluation = applyPromotion(promos, {
      product,
      originalPrice,
      userId: body.userId,
      adesuaId: body.adesuaId,
      organizationId: body.organizationId,
      isRenewal: body.isRenewal,
    });
    return res.json(evaluation);
  }

  if (action === 'record_redemption') {
    const promotionId = body.promotionId;
    const ok = await db.recordRedemption(promotionId);
    return res.json({ ok });
  }

  return res.json({ error: `Unknown action: ${action}` }, 400);
};
