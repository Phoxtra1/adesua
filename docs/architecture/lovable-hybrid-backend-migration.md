# Adesua hybrid backend reconnection and local-first migration

## Purpose

This is a migration of the existing Adesua application, not a backend rewrite.

The current application already contains its backend clients, service functions, authentication flows, storage helpers, local persistence and offline queue. Lovable must inspect and reuse those existing integrations. Do not create a second/parallel client, a duplicate set of edge functions, a new authentication system, or a replacement application architecture.

The target is to move Adesua away from depending on the current Upright self-hosted backend and distribute responsibilities between:

1. **Lovable Cloud/backend** for the cloud-side operations that genuinely require a reliable server/backend.
2. **The existing local-first/browser storage and offline capabilities** for suitable learner data and work that can safely remain on the user's device.
3. **The existing Supabase integration**, selectively reconnected through Lovable where cloud persistence is required and where the project owner has configured the connection.

The aim is to avoid sending every operation, event, draft and progress update to Lovable Cloud or Supabase. The app should use the right existing storage path for each kind of data.

## Existing integration points to reuse

The repository already contains these relevant integration points. Treat them as the starting point and inspect their callers and configuration before changing anything:

- `src/lib/edgeFn.ts` — current shared function-call interface. At present, `callCloudFn` and `callAdminFn` route through Appwrite Functions.
- `src/lib/appwrite.ts` and `src/lib/appwriteAdapter.ts` — existing Appwrite client, account, database, storage and Functions integration, including the current host configuration.
- `src/integrations/supabase/client.ts` and the existing Supabase integration directory — existing Supabase client/configuration. Reuse it; do not create a second Supabase client.
- `src/lib/offlineSync.ts` — existing offline submission queue and synchronisation entry point.
- Existing localStorage, service-worker/PWA and any IndexedDB code already present in the project.
- Existing authentication and account flows in `src/lib/store.ts`, `src/services/authService.ts`, `src/pages/Login.tsx` and `src/pages/Register.tsx`.
- Existing Practical Studio persistence in `src/pages/dashboard/AdesuaStudio.tsx`.

Do a repository-wide reference search before editing these modules. Identify every function name, collection, bucket, auth operation and storage key currently used. Do not assume that the files listed above are the only callers.

## Required architecture and routing

### A. Reconnect existing cloud-function calls

Keep the existing exported function interfaces and call sites wherever possible. Reconfigure the implementation behind the existing `callCloudFn` / `callAdminFn` interface so that the current Appwrite Functions execution path can be redirected to the corresponding Lovable backend functions/endpoints.

- Reuse and reconnect existing function responsibilities. Do not create duplicate functions that perform the same work.
- First inventory the Appwrite Function IDs/names, request payloads, response shapes, authentication requirements and all callers.
- Map each existing function to its Lovable backend equivalent and preserve its contract unless a documented incompatibility requires a controlled adapter.
- Keep the existing client-facing function names stable so the rest of the application does not needlessly change.
- Keep privileged operations on the server. Never put service-role keys, private API keys or backend secrets in frontend code or `VITE_*` variables.
- Do not silently route a failed cloud operation to a different backend if doing so could create duplicate records or bypass authorization. Define explicit routing and safe failure behaviour.
- Remove the Upright/Appwrite Functions dependency only after every function has a verified replacement and tests pass.

### B. Reconnect existing Supabase integration selectively

The Supabase client and generated types already exist. Do not add another Supabase client or independently invent a parallel data layer.

- The project owner will connect/configure the existing Supabase project from Lovable.
- Inspect existing Supabase usage, environment variable names, generated database types, migrations and current data access before changing them.
- Use the existing Supabase integration only for datasets explicitly assigned to cloud persistence.
- Avoid making Supabase the destination for every keystroke, lesson event, temporary draft, local edit or frequent progress tick.
- Do not create a second identity provider. Preserve the existing Adesua ID/PIN/Recovery ID experience and establish one authoritative online identity/session model based on the existing project configuration.
- Enforce authorization and row ownership on the server/database. A publishable key in the browser is not a substitute for RLS.
- Do not assume a Lovable backend proxy makes Supabase usage free or removes database/storage/egress consumption. Reduce usage by reducing unnecessary cloud writes and reads.

### C. Retain and strengthen local-first persistence

Use the application's existing local storage and offline architecture rather than introducing a competing local store.

- Keep small preferences and lightweight settings in localStorage where appropriate.
- Use the existing IndexedDB capability if present, or extend the current local persistence layer consistently for structured/offline learner data. Do not add a second unrelated database wrapper.
- Keep suitable reading position, bookmarks, notes, lesson progress, drafts, temporary Practical Studio editing state and offline work on-device where the product's data rules allow.
- Namespace private local records by the authenticated user's immutable ID so accounts sharing a device cannot see one another's data.
- Preserve existing local data with a versioned, non-destructive upgrade/import. Never clear storage as a migration shortcut.
- Keep the PWA/service-worker behaviour working.

### D. Make offline synchronisation safe

The current `src/lib/offlineSync.ts` uses a localStorage queue and contains logic that drops an item after more than three retries. This is a data-loss risk and must be corrected as part of the migration.

- Preserve the existing queue API and event contract where practical; extend the current queue rather than creating a parallel queue.
- Retain failed or temporarily unsynchronised learner actions. Never delete an item solely because it exceeded a retry count.
- Use stable operation IDs/idempotency keys so retrying cannot create duplicate registrations, progress records or submissions.
- Remove an item only after the destination confirms successful processing, or after a deliberate, user-visible resolution of a permanent validation error.
- Add retry backoff and clear pending/failed status.
- Do not swallow write failures and then report that all items synchronised.
- Resolve conflicts according to record type. Do not blindly overwrite assessment submissions or other consequential records.

### E. Route data according to purpose

Before changing data access, prepare a data ownership table covering every existing collection/table, bucket, function and local key. For each record type, specify exactly one authoritative cloud write destination (if it needs cloud persistence) and whether it also has a local cache/draft.

Use local persistence for appropriate high-frequency or offline-first work. Use Lovable backend and the existing Supabase integration for operations and records that require cloud availability, cross-device access, privileged processing or shared institutional data. Keep files/media in the existing or explicitly configured object-storage path; do not put large binary data into localStorage or database rows.

Do not dual-write the same logical record to Upright/Appwrite, Lovable Cloud and Supabase. During a controlled transition, legacy reads may be needed, but writes must have a single clearly defined destination to prevent divergence and duplicates.

## Preserve existing Adesua behaviour

Do not redesign the application or remove existing functionality.

In particular:

- Preserve Adesua ID, six-digit PIN and Recovery ID login/registration and recovery experience.
- Do not force existing learners to register again or silently create duplicate accounts.
- Do not assume existing Appwrite password hashes can be imported into another auth provider. Inspect the actual account migration options and provide a verified account-link/recovery path if direct credential migration is unsupported.
- Preserve roles, admin permissions, account status, institution relationships and user ownership.
- Preserve books, library, lessons, assessments, Practical Studio, Odeneho/book processing, Dipa integrations, payments, notifications, careers, scholarships, opportunities, institutions, media and existing admin workflows.
- Change only the backend routing/storage necessary for this migration. Do not change approved UI or product behaviour as part of backend reconnection.

## Migration sequence — no destructive cutover

1. **Inspect:** map all existing integrations, call sites, function contracts, schemas, environment variables, storage keys and data dependencies. Identify which endpoints are currently Upright/Appwrite-backed and which are already Supabase/local.
2. **Plan:** produce a mapping from each existing function and data operation to its new Lovable Cloud, existing Supabase or local destination. Identify all owner actions and required secrets. Do not guess.
3. **Configure:** the project owner connects the existing Supabase project in Lovable. Use the already-present Supabase integration and the project's configured Lovable backend. Do not ask the owner to connect Lovable to ChatGPT.
4. **Reconnect:** adapt the existing function transport and existing service/client configuration behind their current interfaces. Reuse existing function responsibilities; do not create parallel replacements.
5. **Local-first:** preserve and strengthen current local persistence and repair offline queue reliability.
6. **Verify:** test each existing function contract, auth path, data operation, offline flow and affected screen against the mapped destination.
7. **Cut over gradually:** move one bounded function/data domain at a time. Keep the legacy path available for rollback until the replacement is verified. Do not send writes to two backends.
8. **Retire only after proof:** remove Upright/self-host references only when no active code path, stored data dependency or rollback requirement remains.

## Safety and acceptance requirements

- No production data, accounts, collections, files or local storage are deleted during discovery or migration.
- Existing users can sign in, remain correctly mapped, and use the existing recovery process.
- No duplicate account or duplicate submission is created by retries or transition logic.
- Existing cloud functions retain their expected request/response contracts or have documented, tested adapters.
- The existing Supabase client is reused and its cloud access is limited to approved datasets.
- Suitable learner work remains available offline and survives refresh/browser restart.
- Local data is isolated by account on shared devices.
- Offline queue entries remain until acknowledged and are not silently discarded.
- No privileged secret appears in the frontend bundle, source control or browser storage.
- RLS/server-side authorization prevents cross-user access.
- All affected screens and workflows continue to work.
- Run the project's actual build, lint and tests; report exact commands and results. Do not claim a test passed if it was not run.
- Provide a rollback plan before any production cutover.

## Lovable implementation report required

Return:
1. A concise inventory of existing integrations and all discovered callers.
2. A mapping of existing Appwrite/Upright function names to the corresponding Lovable backend functions/endpoints, showing which were reconnected rather than duplicated.
3. A data ownership table: Lovable Cloud, existing Supabase, local persistence, or existing external/object storage.
4. Exact files changed and the reason for each.
5. Required Lovable/Supabase environment configuration, identifying which values the owner must supply in Lovable (never request secrets in chat).
6. Account continuity and recovery approach.
7. Offline queue changes and data-preservation measures.
8. Tests actually run and their results.
9. Any unresolved dependency on the old Upright/self-hosted service and the evidence required before removing it.

**Stop and ask before proceeding** if the live schema, function contract, production account mapping, required credentials or migration safety cannot be verified. Do not make destructive changes, deploy a production cutover, or remove the legacy integration without explicit owner approval.
