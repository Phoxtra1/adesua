import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

/**
 * Read-only diagnostic: confirms whether the stored Paystack secret key is
 * accepted by Paystack. It never returns the key itself.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const key = Deno.env.get('PAYSTACK_SECRET_KEY') ?? ''
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  if (!key) return json({ configured: false, valid: false, message: 'No Paystack key is stored.' })

  const shape = key.startsWith('sk_live_') ? 'live' : key.startsWith('sk_test_') ? 'test' : 'unknown'

  try {
    const res = await fetch('https://api.paystack.co/transaction/totals', {
      headers: { Authorization: `Bearer ${key}` },
    })
    const body = await res.json().catch(() => ({}))
    return json({
      configured: true,
      valid: res.ok,
      mode: shape,
      http_status: res.status,
      message: res.ok ? 'Paystack accepted the stored key.' : (body?.message ?? 'Paystack rejected the stored key.'),
    })
  } catch (err) {
    return json({ configured: true, valid: false, mode: shape, message: String(err) })
  }
})
