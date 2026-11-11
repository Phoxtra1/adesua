# Adesua hybrid backend migration

## Status

Planning and migration contract only. This branch is isolated from `main`. No production configuration, existing data, authentication, or frontend behaviour has been changed.

## Target architecture

- **React/Vite frontend:** remains the existing Lovable application. Do not redesign or replace working screens.
- **Laravel Cloud:** primary application API and business-logic layer. The frontend calls Laravel for protected application operations; privileged database credentials remain server-side.
- **Laravel-managed database:** source of truth for Adesua identity, authentication/session records, account recovery metadata, user profiles and core records that require reliable application availability.
- **Supabase PostgreSQL:** a separately configured Laravel database connection for explicitly selected cloud-persistent Practical Studio records (and any further datasets approved after the inventory). Do not make Supabase Auth a second identity provider.
- **IndexedDB:** browser-local learning workspace, cached learning content, reading position, bookmarks, notes, lesson progress, drafts, temporary practical editing state and a durable offline outbox.

Laravel cannot directly read a learner's IndexedDB. The React client owns IndexedDB and synchronises selected records with Laravel over authenticated API endpoints.

## Non-negotiable safety rules

1. Do not merge this branch into `main`, deploy it, or switch production traffic until migration and acceptance tests pass.
2. Do not delete, rename, truncate or rewrite existing Appwrite collections, files, accounts, or browser storage during discovery or migration.
3. Do not disable the existing Appwrite adapter until each dependent operation has a tested Laravel/local replacement.
4. Never expose Laravel database credentials, Supabase service-role keys, or privileged secrets in `VITE_*` variables or browser code.
5. Never trust a user ID, role, owner ID, PIN hash, or permission supplied by the browser. Derive identity from the verified Laravel session/token.
6. Preserve existing Adesua ID + six-digit PIN + Recovery ID user experience. Do not silently convert learners to email/password.
7. Never store a plaintext PIN. Use Laravel's password hashing facilities and rate-limit PIN verification and recovery.
8. Do not accept a locally cached PIN/hash as proof for online authentication. Offline access is a limited capability for a previously authenticated device, not a new login.
9. Keep the offline outbox until Laravel acknowledges each operation. Use idempotency keys; never discard a learner submission after a fixed retry count.
10. No secrets or production connection strings in commits. Use Laravel Cloud environment variables and local ignored `.env` files.

## Phase 0 — discovery before code migration

Produce a checked-in inventory before changing runtime paths:

- Every Appwrite collection/database, attribute, index, bucket and permission used by the app.
- Every Appwrite Function and the frontend call sites that invoke it.
- All account creation, login, recovery, session refresh, logout and admin authorisation paths.
- Existing user ID formats and relationships between Appwrite account IDs, Adesua IDs and profile records.
- All localStorage, IndexedDB, Cache Storage and service-worker keys, including data shapes and versioning.
- Every Practical Studio read/write path and current local fallback.
- Existing payment, book-processing, AI, email and media integrations that must remain untouched.
- Existing automated tests, build commands and deployment assumptions.

For each data set, record its current source of truth, target owner (Laravel DB / Supabase DB / IndexedDB / external service), migration method, retention rule and rollback plan. Do not infer a schema from frontend types alone; verify against the actual Appwrite instance or a database export when available.

## Phase 1 — Laravel foundation

Create a Laravel application in `backend/` (or a separately deployed Laravel repository if Laravel Cloud's deployment model for this project requires it). Keep the current React/Vite root application intact.

Implement:

- Versioned API routes (for example, `/api/v1`).
- Health/readiness endpoint that does not disclose secrets.
- Request validation, structured error responses, logging and rate limiting.
- Laravel-managed primary database.
- A named secondary PostgreSQL connection for Supabase.
- Separate configuration for local, staging and production.
- Automated tests for health checks and database connectivity.

Do not add a Supabase service-role key to the frontend. Prefer least-privilege database roles and scoped server-side access. Confirm the Supabase connection method/pooler mode and SSL settings against the project's actual Supabase configuration.

## Phase 2 — identity and authentication

Before implementing migration, determine whether existing Appwrite account credentials can be safely and lawfully migrated. Do not assume Appwrite password hashes are portable.

Preserve:
- Adesua ID
- six-digit PIN entry
- Recovery ID

Laravel becomes the only authority for online identity and authorisation. Use Laravel's secure session or token strategy selected to match the actual frontend and Laravel Cloud custom-domain topology. If using Sanctum SPA cookies, configure same-site/domain, CORS, CSRF and secure-cookie settings correctly; if domains cannot support that arrangement, choose a secure bearer-token design with refresh/revocation rather than mixing models.

Create an explicit legacy-account migration/linking flow. Where credential migration is not supported, require a verified recovery/reset flow without changing the learner's Adesua ID or duplicating their account. Add PIN rate limits, recovery throttles, session revocation, account suspension checks and audit events.

## Phase 3 — data ownership and APIs

Laravel is the API gateway and enforces ownership. Do not let the frontend independently write the same logical record to Laravel and Supabase.

Create service/repository boundaries for:
- authentication and profiles
- Practical Studio
- learning progress and submissions
- books/library metadata
- administration
- notifications
- careers, scholarships, opportunities and institutions
- payments and external integrations

For each domain, document the one authoritative write location. Laravel may route selected repository operations to Supabase, but the client only calls Laravel.

Do not migrate every Appwrite collection automatically. Migrate only after the Phase 0 inventory and a per-domain decision.

## Phase 4 — Practical Studio and local-first data

Use IndexedDB (not localStorage) for structured and potentially large editable practical content.

- Namespace records by the authenticated account's immutable user ID.
- Include stable record IDs, schema version, created/updated timestamps and sync state.
- Store draft/editing state locally first.
- Persist approved project metadata and cross-device records through Laravel to the designated Supabase tables.
- Validate ownership and permissions on every API request.
- Prevent one learner on a shared device from seeing another learner's cached workspace.
- Preserve existing local Practical Studio data through a one-time, versioned, non-destructive import.

Keep large media in an explicitly selected object-storage service; do not put large binary files into PostgreSQL rows or assume browser local storage is permanent.

## Phase 5 — offline synchronisation

Implement a durable IndexedDB outbox with:
- unique idempotency key per operation
- user ID namespace
- operation type and schema version
- payload and timestamps
- retry metadata and next-attempt time
- server acknowledgement
- conflict policy per record type

Retry with backoff, but do not delete failed operations automatically. Surface a recoverable sync state and provide a safe retry/export path. Resolve conflicts using domain-specific rules; do not blindly use last-write-wins for submissions or assessment records.

## Phase 6 — staged frontend cutover

Introduce a central API client and backend-independent service interfaces. Migrate one bounded domain at a time.

Keep existing Appwrite code available behind a feature flag during the transition. Do not route production users to Laravel until the replacement domain passes tests. Do not modify unrelated visual design, book processing, Odeneho, Dipa, payment providers or existing product behaviour unless a dependency is explicitly found and approved.

## Acceptance gates

- Existing learner accounts are mapped without duplicates and can sign in or complete a documented recovery flow.
- New registration retains the Adesua ID/PIN/Recovery ID experience.
- Session persistence, logout, revocation, suspension and admin permissions work.
- No privileged key is present in the built frontend bundle.
- Practical Studio drafts survive refresh, offline use and browser restart.
- User-specific local data is isolated on shared devices.
- Cloud saves are owner-checked and cannot be forged by changing request payloads.
- Offline submissions remain queued until acknowledged and are not duplicated on retry.
- Existing library, lessons, assessments, payments, AI integrations and admin functions continue to work.
- Build, lint, unit, integration and end-to-end tests pass.
- Staging migration and rollback have been rehearsed using a backup/export.
- Production cutover is explicitly approved after evidence is reviewed.

## Required implementation report

Lovable/developer must report:
1. Discovery inventory and confirmed current schemas.
2. Files changed and why.
3. Laravel routes, services, models and migrations created.
4. Laravel Cloud deployment settings still requiring owner action.
5. Supabase tables/roles/connections used and why.
6. IndexedDB schema and import strategy.
7. Legacy account mapping/recovery strategy.
8. Tests run and actual results (do not claim unrun tests passed).
9. Remaining blockers, secrets/configuration owner actions and rollback procedure.

**Stop condition:** if a task requires live Appwrite access, production secrets, a destructive data migration, or an uncertain credential conversion, stop and request the necessary verified input. Do not invent data or proceed destructively.
