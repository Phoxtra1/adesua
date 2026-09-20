# Stabilize Adesua publications and Examiner System

## Institution images and publication consistency
- Audit every published institution record, including all paginated results, for uploaded image references, legacy image fields, and files already present in storage.
- Restore each recoverable original image to the institution record. Use only existing uploads or verifiable official institution imagery; do not replace missing images with AI-generated pictures.
- Remove the misleading generic campus-photo fallback. Institutions without a verified image will use a consistent neutral institution placeholder until an original is uploaded.
- Preserve an institution’s current image during edits and intelligence updates unless an administrator explicitly uploads or selects a replacement.
- Apply the same preserve-on-edit and durable-save rules to other published materials, careers, scholarships, and opportunities.

## Permanent admin actions
- Make server deletion authoritative: a delete succeeds in the interface only after the backend confirms the record is gone; errors remain visible and the item stays in place.
- Remove stale cache merging that can revive deleted publications after refresh, while retaining a safe local tombstone only as temporary protection during synchronization.
- Ensure all admin delete controls await completion, show accurate success/failure feedback, and cannot double-submit.
- Persist institution-intelligence queue removals rather than keeping them only on the current device.
- Make Examiner account suspension, restoration, deletion, system status, feedback updates, and core records persist to the backend instead of local storage alone. Realtime listeners will correctly distinguish create, update, and delete events.

## Homepage description
- Update the opening badge and description to present Adesua as a career development platform and examiner system.
- Keep the existing visual identity and page structure while making the two product areas immediately clear.

## Verification
- Add focused regression tests for durable deletion, failed deletion, image preservation, publication refresh, and Examiner account actions.
- Verify institution images and delete behavior in the live preview across refresh.
- Run the existing test suite and inspect the browser for errors.

## Technical details
- Strengthen the shared Appwrite persistence helpers so delete failures are thrown rather than swallowed.
- Extend the privileged document bridge only for the Examiner collections required by current admin actions.
- Keep Learner Reader and Adesua Original lesson forms unchanged.
