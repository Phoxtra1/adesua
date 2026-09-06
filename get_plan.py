plan = """
1.  **Remove No-Code Case Activity Builder**
    *   In `src/pages/admin/Materials.tsx`, locate the button for "No-Code Case Activity Builder".
    *   Remove this button entirely.
    *   Also remove the `CaseStudyBuilderDialog` component import and its usage in the JSX.
2.  **Add Book Form button**
    *   In `src/pages/admin/Materials.tsx`, next to the "Add New Material" button, add a new button for "Book" (with a Book icon or something similar if preferred, but specifically text "Book").
    *   Clicking this button should open a new dialog form (`bookFormOpen` state).
3.  **Create Book Form**
    *   Create a new Dialog in `src/pages/admin/Materials.tsx` (or a separate component if preferred) for the Book Form.
    *   This form must contain only the specified fields:
        *   Book Title (`title`)
        *   Author (`author`)
        *   Category (Dropdown: "Novels", "Poems", "Drama", "Stories", "General Books")
        *   Price (Label exactly "Price", currency "$", representing one-time purchase)
        *   Description (`description`)
        *   Cover Image (Local file upload for image)
        *   Main File Upload (PDF, EPUB, DOCX)
        *   Publish (Submit button)
    *   No "Content Type" field.
    *   When the admin publishes the Book, save the form data (saveBook store method), upload cover and main files (if applicable, using standard supabase storage pattern), set the category, set price, mark it published (`is_published: true`), and close the form.
    *   For the main file upload, it should be associated with the Book record (e.g. `file_url`).
4.  **Refine Existing Learner Materials Form**
    *   In the existing form (`handleOpenForm`), remove the "Novels", "Poems", "Drama", "Stories", "General Books" categories.
    *   Ensure the "Content Type" only shows "Adesua Original" and "External Source". Update the kind state to only be `adesua` or `external`. Remove `third_party` from options.
    *   Completely remove the "Single Purchase Price" field from the learner material form.
5.  **Book Reader Download**
    *   In the library item router or Book Reader component (e.g. `src/pages/dashboard/BookReader.tsx` and `ThirdPartyReader.tsx` or similar), adjust download logic.
    *   Only allow PDF and EPUB downloads.
    *   If a DOCX is uploaded, it is for reading only (the built-in reader must handle DOCX or use externalURL for it, or pdf fallback, whatever the system does). The prompt says: "Because these are third-party works, the original editable/source formats must remain protected... The only downloadable format exposed to the learner should be: EPUB, PDF... If the system supports generating a valid EPUB representation from a PDF/DOCX..., that EPUB may be provided. Do not expose the original DOCX as a downloadable file."
    *   Let's check where the download button is implemented (maybe `BookReader.tsx`).
6.  **Pre-commit steps**
    *   Run tests, verify types and UI layout.
"""
print(plan)
