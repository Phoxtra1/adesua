# Paystack currency-aware checkout — staged files

Copy these files into your project as listed:

| Staged file | Destination in project |
| --- | --- |
| `pages/PricingPage.tsx` | `src/pages/PricingPage.tsx` |
| `lib/paystackCurrency.ts` | `src/lib/paystackCurrency.ts` (optional client helper) |
| `supabase/functions/paystack-init/index.ts` | `supabase/functions/paystack-init/index.ts` |

## What was fixed

1. **UI shows USD only.** The "$X - GHS X" mixed-currency string is gone.
   Pricing cards always render `$29 / $59 / $89 /month USD`.
2. **Single-currency Paystack payload.** `paystack-init` returns `{ amount, currency }`
   where `currency` is exactly one ISO code — never a concatenation.
3. **Smart currency resolution** (server-side, at checkout only):
   - Detect country from IP (`x-forwarded-for` → `ipapi.co`).
   - Map country → Paystack-supported currency (`NGN`, `GHS`, `ZAR`, `KES`).
   - Convert USD → local using the `USD_FX` table.
   - Fall back to `USD` if the country has no Paystack-supported local currency.
4. **Debug logs** at every stage: country, USD plan, resolved currency,
   converted amount, final Paystack payload, and the response.

## Required secret

Set `PAYSTACK_SECRET_KEY` in Supabase Edge Function secrets.

## Updating FX rates

`USD_FX` is a static table for predictability. Replace the lookup inside
`paystack-init/index.ts` (and `lib/paystackCurrency.ts`) with a call to your
preferred FX API (e.g. openexchangerates, exchangerate.host) when you want
live rates. The rest of the flow does not need to change.
