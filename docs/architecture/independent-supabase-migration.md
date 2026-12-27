# Independent Supabase migration plan — Adesua Alerts

## Target product

The current product brief in the repository README describes a location-aware weather and environmental alert system for crop farming, livestock, aquaculture, and farm operations. Alerts must interpret rainfall, wind, temperature, humidity, storms and airborne risks; distinguish short-term (1–3 day) and mid-term (4–7 day) lead times; and return clear, actionable, location-specific recommendations.

The old Adesua education-platform schema and functions are not the target product and must not be replayed wholesale into the new database.

## Connection status

- Supabase organization: `Adesua` (free plan).
- Supplied reference `pozwtaxgzqtaytirmdex` resolves as the **organization ID**, not a project.
- The connected Supabase account currently returns an empty project list for this organization; direct project lookup is denied.
- The repository's current runtime default still points to the previous project `oktygrjgcipplasmxxzp`. Do not use that fallback for the independent backend.
- The independent project's actual project reference, URL and publishable key must be supplied through the connected project / deployment environment. Never paste a service-role key into chat or frontend variables.

## Lean data model

The draft SQL at `supabase/independent/001_alerts_core.sql` creates only the records required by the current brief:

1. `profiles` — basic account identity linked to Supabase Auth.
2. `monitoring_locations` — a user's jurisdiction, coordinates, operation types, hazard preferences, severity floor, lead time and notification channels.
3. `alert_events` — actionable alert records for a monitored location. Unique `dedupe_key` prevents repeated events.
4. `alert_deliveries` — delivery status per alert/user/channel, protected by a uniqueness constraint.
5. `push_subscriptions` — PWA web-push endpoints and keys for subscribed devices.

Forecast snapshots, raw provider responses, repeated weather polls, AI prompts, vector stores, chat history and education-platform tables are intentionally not persisted. Weather data should be fetched server-side, evaluated, and discarded; only a new actionable alert and its delivery state should be written. Keep alert history on a controlled retention window once the product's retention rule is decided.

The initial SQL is a **draft** and is not applied to any project.

## Functions to add only when integrations are selected

- `evaluate-weather-alerts`: fetch a forecast for active monitoring locations, evaluate deterministic weather / environmental thresholds, and insert only newly generated alerts.
- `dispatch-alerts`: send eligible alerts through enabled channels, persist delivery status, and use idempotency to avoid duplicate messages.
- `manage-push-subscription`: validate and save/remove a signed-in user's PWA push endpoint.

Do not add AI or any AI-specific tables/functions now. The initial alert recommendation logic should use explicit weather thresholds and readable deterministic rules. AI integration comes after the core backend and alert flow are stable.

The weather provider, push provider, API secrets, schedule frequency and exact hazard thresholds have not yet been specified, so no production Edge Function has been fabricated or deployed.

## Admin access

The `/admin` route remains available without a route-level login/role gate, as requested. No mandatory admin-role system or private-link gate is included in this draft.

RLS still isolates each signed-in user's monitoring locations, alerts, deliveries and push subscriptions. Any later cross-user admin operation or global configuration endpoint must be deliberately designed as a server-side privileged operation; the service-role key must never be sent to the browser. This distinction keeps the admin UI accessible without exposing all user records through public database policies.

## Legacy cleanup / exclusions

The existing repository contains 31 legacy Supabase migration files, 22 Supabase Edge Function directories and extensive Appwrite adapters. They include education, institution, assessment, subscription, referral, examiner, payments and legacy admin flows. They must not be applied or deployed to the independent Alerts backend simply because they exist in the repository.

No old user rows, assessment data, books, referral records, payments, verification documents, Appwrite files, or local browser data should be copied unless a current Alerts feature explicitly requires them.

## Safe migration sequence

1. Confirm the independent Supabase project reference and that the ChatGPT Supabase connector can access it.
2. Verify project status, region, plan, current tables, extensions and migrations. Do not assume the project is empty.
3. Compare the live repository UI and README against the target Alerts functionality. Remove/replace only obsolete educational modules after their callers and required data are mapped.
4. Apply the lean SQL to a new independent project after reviewing the live database inventory.
5. Generate and install types for the independent project's schema; update the existing Supabase client configuration so it cannot silently fall back to the old Lovable project.
6. Implement the selected weather data and push integrations as server-side Edge Functions using secrets stored in Supabase.
7. Add a low-frequency scheduler and deduped alert pipeline. Avoid per-keystroke writes and frequent forecast snapshot writes.
8. Verify signup, location setup, alert creation, alert deduplication, PWA delivery, user isolation, admin route access, and expiry/retention.
9. Cut over gradually with a rollback path. Do not delete or overwrite the old backend during the discovery phase.

## Open implementation decisions

- The new project's project reference and permission to access it.
- Authentication UX to retain (the existing Adesua ID/PIN experience is not described in the Alerts README; do not assume it should be carried across without confirmation).
- Weather data provider and its coverage/licensing for the intended jurisdictions.
- PWA push/email provider and its secrets.
- Exact thresholds for severe weather, crop disease conditions, dust/pollen and aquaculture water/temperature risk.
- Alert history retention period and scheduler cadence.
- Whether admin should later have a distinct cross-user management session. It is not required to open `/admin`.

## Safety constraints

- No destructive DDL or production cutover during inspection.
- One authoritative write path per data type; no duplicate writes across Appwrite and Supabase.
- Keep secrets server-side; use RLS for user-owned data.
- Do not persist large raw weather payloads or AI context.
- Report only tests actually run and functions actually deployed.
