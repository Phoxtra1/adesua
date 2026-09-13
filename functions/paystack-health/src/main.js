export default async ({ req, res, log, error }) => {
  const key = process.env.PAYSTACK_SECRET_KEY || '';

  if (!key) {
    return res.json({ configured: false, valid: false, message: 'No Paystack key is stored.' });
  }

  const shape = key.startsWith('sk_live_') ? 'live' : key.startsWith('sk_test_') ? 'test' : 'unknown';

  try {
    const psRes = await fetch('https://api.paystack.co/transaction/totals', {
      headers: { Authorization: `Bearer ${key}` },
    });
    const body = await psRes.json().catch(() => ({}));
    return res.json({
      configured: true,
      valid: psRes.ok,
      mode: shape,
      http_status: psRes.status,
      message: psRes.ok ? 'Paystack accepted the stored key.' : (body?.message ?? 'Paystack rejected the stored key.'),
    });
  } catch (err) {
    return res.json({ configured: true, valid: false, mode: shape, message: String(err) });
  }
};
