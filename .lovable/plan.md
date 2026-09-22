# Stabilize Examiner access, Dipa marking, and publication editing

## What will change

### Examiner account access
- Make Examiner registration wait for the account and Examiner profile to be saved before showing credentials.
- Sign in against the authoritative Examiner record instead of relying on one browser’s saved copy.
- Enforce context-specific IDs in `PREFIX-XXX-XXXX` form, including Examiner and Recovery IDs, and require exactly six numeric PIN digits on registration, sign-in, invitations, and PIN reset.
- Surface account-creation or sign-in failures instead of silently continuing with an incomplete account.

### Examiner marking scheme and Dipa scoring
- Require each examination question to include its maximum mark and an Examiner-defined marking scheme before scripts can enter marking.
- Add a secure Dipa examination-marking function that evaluates each extracted candidate answer only against that question’s scheme and returns a bounded score, confidence, reasoning, and matched criteria.
- Trigger Dipa automatically after a scanned answer becomes a marking item, save the evaluation, and recalculate the candidate’s running total from persisted item scores.
- Keep human marker scores and approved moderation authoritative over Dipa suggestions.

### Marker workflow and persistence
- Complete the marker portal flow for assigned and open items: assign, exclusive lock, submit score, moderate, audit, and refresh from the shared backend.
- Include lock records in synchronization so a second browser/device sees ownership and cannot overwrite another marker.
- Persist candidate totals/results after Dipa evaluation, marker scoring, and moderation.

### Learning Materials, Institutions, and Careers
- Use one reliable save path for manual forms and Dipa discovery records, without depending on a missing self-hosted function.
- Preserve Dipa-discovered fields when records are edited and republished.
- Stop showing success when a remote save fails; keep existing content intact and show the real error.
- Keep publication updates idempotent so editing or republishing updates the existing record rather than creating a duplicate.

## Verification
- Test a newly created Examiner ID and PIN through logout and fresh sign-in.
- Create an exam question with a marking scheme, add/scan a candidate answer, confirm automatic Dipa scoring, assign and lock it, submit a human score, moderate it, and confirm the same records after a fresh browser session.
- Edit and republish one Learning Material, Institution, and Career, then refresh and confirm each saved record remains without a “Function not found” error.
- Run focused type checks and the full automated test suite.

## Technical details
- Examiner auth remains separate from learner auth but uses the same canonical ID formatter and six-digit PIN validator.
- Privileged locking, scoring, moderation, and audit writes remain server-validated.
- Dipa output will use strict structured JSON and server-side bounds checking; malformed AI output cannot change marks.
