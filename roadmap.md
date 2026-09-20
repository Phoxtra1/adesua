# Roadmap

- [x] Audit every Examiner System workflow, especially marker operations and real-time persistence.
- [x] Isolate theme state and customization for /admin, /dashboard, /referral, and /examiner.
- [x] Correct dark-theme contrast across all four dashboards.
- [x] Verify Examiner actions, theme independence, tests, and rendered dashboards.

## Examiner follow-up requiring backend collection work
- [ ] Persist examinations, scripts, marking items, moderation records, results, feedback, and audit logs in Appwrite; currently browser-only.
- [ ] Add Chief Examiner marker/moderator assignment controls and server-enforced exclusive claim locking.
- [ ] Reconcile examiner_profiles versus examiner_users and add the missing examiner feedback collection before claiming live sync.
- [ ] Replace shared default staff PINs with one-time credentials and forced reset.

## Current request
- [ ] Make every Examiner workflow persist and synchronize in real time, including marker assignment and exclusive claims.
- [ ] Replace homepage carousel imagery with natural African student and apprentice scenes.
