# Market Link — Workflow Correction Drop-In Pack

All files live under `agroclimate-copy/` and are **ready to copy** into the real AgroClimate project at the matching paths below. Do **not** symlink — copy the file contents into your editor so Vite picks them up.

## File map (copy these into AgroClimate)

| From `agroclimate-copy/`                             | Into AgroClimate project                                |
| ---------------------------------------------------- | ------------------------------------------------------- |
| `lib/pricingEngine.ts`                               | `src/lib/pricingEngine.ts`                              |
| `lib/negotiationEngine.ts`                           | `src/lib/negotiationEngine.ts`                          |
| `components/market/Agreement.tsx`                    | `src/components/market/Agreement.tsx`                   |
| `components/market/ChatPanel.tsx`                    | `src/components/market/ChatPanel.tsx` *(replace)*       |
| `components/market/SupplyList.tsx`                   | `src/components/market/SupplyList.tsx` *(replace)*      |
| `components/market/Orders.tsx`                       | `src/components/market/Orders.tsx` *(replace)*          |
| `components/MarketLink.tsx`                          | `src/components/MarketLink.tsx` *(replace)*             |
| `pages/MarketplaceHome.tsx`                          | `src/pages/marketplace/MarketplaceHome.tsx` *(replace)* |
| `db/migrations.sql`                                  | Run once in Supabase SQL editor                         |

## Routes (App.tsx)

```tsx
// Dashboard area
<Route path="/dashboard/market"     element={<MarketLink />} />
<Route path="/dashboard/agreements" element={<Agreement role="both" />} />

// Marketplace public area (buyer)
<Route path="/marketplace"          element={<MarketplaceHome />} />
<Route path="/marketplace/supply"   element={<MarketplaceHome />} />
<Route path="/marketplace/orders"   element={<MarketplaceHome />} />
<Route path="/marketplace/auth"     element={<MarketplaceAuth />} />
```

`/admin` is unaffected — admin still uses Amineva central auth (no local sign-in gate).

## Required imports cheat-sheet

```ts
import { estimateMarketPrice }   from "@/lib/pricingEngine";
import {
  openNegotiation, acceptNegotiation, declineNegotiation,
  setNegotiationStatus, statusBadgeTone,
  type NegotiationRow, type NegotiationStatus,
} from "@/lib/negotiationEngine";

import Agreement                 from "@/components/market/Agreement";
import { SupplyList }            from "@/components/market/SupplyList";
import { OrderListing, OwnOrderListing, PlaceOrderForm }
                                 from "@/components/market/Orders";
import { ChatPanel }             from "@/components/market/ChatPanel";
```

## Where each new module is wired

| Module                  | Used in                                                                 |
| ----------------------- | ----------------------------------------------------------------------- |
| `pricingEngine.ts`      | `MarketLink.tsx` → `<SupplyForm>` (live estimate) and `<PricePanel>`.   |
| `negotiationEngine.ts`  | `ChatPanel.tsx`, `SupplyList.tsx` (Request Agreement), `Orders.tsx` (Accept/Decline). |
| `Agreement.tsx`         | Dashboard → Market Link → "Agreements" tab; deep-links into Contracts.   |

## Database changes

Run `agroclimate-copy/db/migrations.sql` once. It is **additive** and migration-safe:

- `farmer_inputs` gains `owner_id`, `estimated_price`, `demand_level`, `listing_status`
- `buyer_orders` gains `order_status`, `negotiation_status`
- New tables: `negotiations`, `agreements` (with FK + indexes + RLS)
- All existing rows, FKs, and policies are preserved.

## Workflow rules now enforced in code

1. Supplier listings (`farmer_inputs`) and buyer orders (`buyer_orders`) are never mixed in the UI.
2. Supplier-owned listing card actions = **Edit · Delete · View Responses** only — Negotiate is removed.
3. Buyer on Market Link homepage acts on supplier listings = **Negotiate · Request Agreement**.
4. Buyer-owned order rows (Place Order page) = **Edit · Save · Delete**.
5. Supplier on Order Listings = **Negotiate · Accept · Decline**. Decline keeps the order active for other suppliers.
6. Self-negotiation is blocked everywhere via `assertDifferentParties`.
7. Accept triggers `agreements` row creation; the Contracts page consumes `agreement_id`.
8. Marketplace top bar: brand → `/marketplace`, Home icon → `/`. Buyers never reach `/dashboard`.

## Schema-cache error fix (`demand_level`, `estimated_price`, `listing_status`, `risk_level`, `owner_id`)

If publishing a supply listing fails with:

> Could not find the 'demand_level' column of 'farmer_inputs' in the schema cache

it means `db/migrations.sql` has **not** been run yet on the connected Supabase project. `MarketLink.tsx` (the supplier publish form) is now resilient to this:

- It first attempts the insert with the new optional columns (`estimated_price`, `demand_level`, `listing_status`, `risk_level`, `owner_id`).
- On a PostgREST `PGRST204` (missing column) error, it automatically strips the offending column and retries until the insert succeeds.

So publishing keeps working even before the migration runs. **Run `db/migrations.sql` once** in the Supabase SQL editor to unlock the full pricing-engine UI (demand badges, estimated price column, listing status filters).
