# Examiner Realtime and Homepage Carousel

## Goal
Make the Examiner System durable and synchronized through Appwrite, close marker workflow gaps, and replace the homepage carousel with natural African student and apprentice imagery.

## Implementation
1. **Align the Appwrite data model**
   - Standardize Examiner users, organizations, examinations, submissions, subscriptions, marking items and claims, moderation, results, audit logs, and feedback.
   - Add safe serialization adapters so Appwrite receives only schema-supported fields.
   - Keep Appwrite as the authoritative shared source while retaining local storage only as an offline cache.

2. **Complete realtime Examiner synchronization**
   - Load every Examiner collection during initialization.
   - Subscribe once to create, update, and delete events for all collections.
   - Merge events by document ID and update the signed-in examiner, organization, and subscription immediately.
   - Surface persistence failures instead of reporting success for browser-only changes.

3. **Complete examination and marker workflows**
   - Persist exam creation, lifecycle status, candidates, questions, scripts, generated marking items, marks, handwriting flags, moderation records, and results.
   - Add marker and moderator assignment controls to examination management.
   - Filter marker queues by assignment and enforce an exclusive server-side marking lock.
   - Persist moderation approval, calculate real class ranks, normalize result fields, and update all results when released.

4. **Harden accounts and activity records**
   - Normalize role values used by routing and navigation.
   - Replace the shared invited-staff PIN with a unique temporary PIN and persist invited staff.
   - Persist PIN resets, Examiner feedback, and audit history.
   - Keep account and organization administration routed through the privileged backend bridge.

5. **Finish homepage imagery**
   - Use the five generated local 4:3 images showing African learners and apprentices in natural environments.
   - Preserve carousel timing, crossfade, swipe behavior, layout stability, and descriptive alternative text.

6. **Validate**
   - Run focused Examiner tests, TypeScript validation, syntax checks, and project diff checks.
   - Verify homepage carousel rendering and core Examiner flows in the preview.
   - Provision the new Appwrite collections when the configured backend credentials permit it; otherwise leave the verified provisioning script ready for the existing deployment process.

## Technical notes
- Exclusive marker claims use the privileged `claim_marking_item` action and an Appwrite document ID equal to the marking item ID.
- Rich records are stored in `data_json` where needed, with indexed organization, examination, and status metadata beside them.
- Realtime event reducers deserialize each collection into its corresponding Zustand repository and prevent duplicate records.
