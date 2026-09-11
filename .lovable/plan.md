# Fix reading, payments, stability and switch on the Examiner System

## 1. Book reader must actually open EPUB and any uploaded file

What happens now: when a book is published with an uploaded file, the reader builds a file link that has no `.epub` ending, so the reader never recognises the format and falls back to the "Download / Open Document" card you screenshotted.

Fixes:
- Detect the format from the **original uploaded file name** (stored on the book) rather than from the generated link, so `The African Brain.epub` is recognised as EPUB.
- Load EPUB files as raw data through the storage client instead of a plain link, so page turns, chapters and the table of contents work even when the file is served from the self-hosted server.
- Keep PDF/DOCX/TXT working: PDF opens inline, DOCX/XLS/PPT open through a document viewer, TXT and processed text open in the text reader.
- Keep the download button as a fallback only, plus a clear message if a file is missing.
- Book form: also record the original file name and detected type when publishing, so older books can be repaired by re-saving.

## 2. "Proceed to Paystack" says "Key Invalid"

Cause: the stored Paystack secret key is rejected by Paystack (wrong key, or a test key used against live).

Steps:
- Run a live check against Paystack with the currently stored key and report exactly what it says.
- If the key is invalid, open a secure form so you can paste the correct secret key (from your Paystack dashboard, Settings → API Keys & Webhooks). No key is ever put in the code.
- Show a plain error at checkout ("Payment service is not configured yet") instead of a raw provider message.
- Self-host option: because your Appwrite instance currently has no Functions runtime, payment initialisation stays on the managed function that already holds the key. If you want it on Appwrite instead, I will supply a ready-made Appwrite function folder (`appwrite-functions/paystack/`) plus a short step list you run once in your Appwrite console, and a switch in the app to use it.

## 3. Installed phone app showing different / unstable content

Cause: the installed app caches old files and old data, so it can show a different version from the browser.

Fixes:
- Change the offline cache so pages and data always come from the network first and only fall back to cache when offline.
- Add a version stamp so the installed app updates itself as soon as a new version is published, with a small "Update available" refresh prompt.
- Make careers, institutions, scholarships and learning content read from one shared loader with a short retry, so a single failed request no longer blanks a section.

## 4. Test Mode must unlock everything, everywhere

Currently Test Mode partly lives on each device.

Fixes:
- Store Test Mode centrally and read it on every device (phone app included), refreshing live when you toggle it.
- Apply it to every gate: library, careers, scholarships, institutions, assessments, subscription pages and the Examiner System.

## 5. Examiner System live, plus admin controls

To run in real time it needs its own stored data instead of device-local data. Required collections on your server: `examiner_profiles`, `exams`, `exam_scripts`, `marking_allocations`, `marking_scores`, `examiner_audit`, `examiner_subscriptions`.

Work:
- Create those collections and move the Examiner store onto them, with live refresh so scanning, marking and moderation update across devices instantly.
- Open the Examiner System from the switch (respecting Test Mode) so you can test now.
- New admin area at `/admin/examiner`: approve, suspend, remove and re-role examiners; view exams and marking activity; manage examiner subscribers and see the audit trail.

## What I need from you
- Confirm your app's addresses are registered as Web platforms in the Appwrite console (needed for the phone app and file loading).
- The correct Paystack secret key if the check shows the stored one is rejected.

## Technical notes
- Reader: derive `fileKind` from `book.fileName`/`file_path` extension; EPUB via `ReactReader` with an `ArrayBuffer` fetched through the storage SDK; keep `LibraryItemRouter` routing intact.
- Service worker: network-first for navigation and API, cache-first only for hashed static assets; `skipWaiting` + `clients.claim` with an update toast.
- Test mode: single source in `platform_settings`, mirrored to local storage only as an offline cache; `useEntitlement` and `ExaminerGuard` both consume it.
- Examiner: replace localStorage persistence in `src/lib/examinerStore.ts` with Appwrite documents + polling/realtime; guard roles unchanged.
