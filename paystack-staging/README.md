# Paystack currency-aware checkout — staged files

Copy these files into your project at the destinations below.

| Staged file (in code editor) | Destination in your AgroClimate project |
| --- | --- |
| `paystack-staging/supabase/functions/paystack-init/index.ts` | `supabase/functions/paystack-init/index.ts` |
| `paystack-staging/lib/paystackCurrency.ts` | `src/lib/paystackCurrency.ts` |
| `paystack-staging/pages/PricingPage.tsx` | `src/pages/PricingPage.tsx` |

After copying, deploy the edge function so `paystack-init` picks up the
new live-FX logic.

## What's new in this revision

### 1. Live FX with caching + safe fallback
Both `paystack-init/index.ts` and `paystackCurrency.ts` now fetch live
USD-base rates from `api.exchangerate.host` (free, no key required) and
cache them in memory for **1 hour** per edge instance / browser tab.
If the live call fails, conversion falls back to the static `USD_FX_FALLBACK`
table so checkout never blocks. Each Paystack response now includes
`fx_rate` and `fx_source` (`"live"` or `"fallback"`) for auditability.

To swap providers (e.g. openexchangerates with a key), only the `getRates()`
function needs to change — the rest of the flow is untouched.

### 2. Expanded country + currency coverage
`PAYSTACK_SUPPORTED` and `COUNTRY_TO_CURRENCY` now cover every
Paystack-served region:

| Currency | Countries |
| --- | --- |
| NGN | NG |
| GHS | GH |
| ZAR | ZA |
| KES | KE |
| EGP | EG |
| XOF | CI, SN, BJ, BF, ML, NE, TG, GW |
| USD | Everything else (international fallback) |

Any country not listed automatically falls back to USD, which Paystack
always accepts.

### 3. Unchanged guarantees
- UI is **always** USD ($29 / $59 / $89). No mixed strings.
- Paystack payload always carries exactly **one** `currency` and **one**
  integer `amount` in the smallest unit (kobo / pesewa / cents).
- Debug logs at every stage: country, USD plan, resolved currency, rate,
  source, and final payload.

## Required secret
Set `PAYSTACK_SECRET_KEY` in Supabase Edge Function secrets.
