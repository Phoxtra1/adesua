# Amineva Docs — PageCanvas + Exporters Upgrade

Copy these files into your project:

| Staged File | Project Destination |
| :--- | :--- |
| `amineva-docs-staging/PageCanvas.tsx` | `src/components/docs/PageCanvas.tsx` |
| `amineva-docs-staging/exporters.ts`   | `src/components/docs/exporters.ts` (or `src/lib/exporters.ts` — keep your existing path) |

## What's new

### PageCanvas.tsx
- **Custom size & margins**: `customSize: { w, h }` and `customMargin: number` override presets.
- **Page color** (`pageColor`): paper background.
- **Watermarks**:
  - `textWatermark` (text, color, opacity, angle, size)
  - `imageWatermark` (url, opacity, scale)
- **Header / Footer + page numbers**: editable bands with `{pageNumber}` / `{totalPages}` / `{date}` tokens (`showPageNumbers`).
- **Page borders** (`pageBorder`) preserved.
- **Multi-page rendering** with hard page-break support: editor content containing `<div data-page-break="true">` (or the `pageBreak` TipTap node) is split into separate paper sheets, each with its own header/footer/watermark layer.
- **Shape / textbox / image overlay layer**: `overlays: OverlayItem[]` renders floating shapes, textboxes, images, signatures with `position {x,y}`, `size {w,h}`, `layer` ("front" | "behind"), `wrap` ("inline" | "square" | "tight" | "behind" | "front"), rotation, and z-index. Used by `insert:shape`, `insert:object`, `insert:signature`, `insert:signatureDraw`, `image:position`, `textbox:position/layer/wrap`.
- **Signature draw**: overlay type `"signatureDraw"` renders an inline SVG path.

All existing props remain backwards compatible — new fields are optional.

### exporters.ts
- **PDF** export now respects current page settings (size, orientation, margins) and uses `html2pdf.js`.
- **DOCX** (`exportDOCX`) — real `.docx` via `docx` library (paragraphs, tables, page size, headers/footers).
- **DOC** (legacy Word-HTML) kept for compatibility.
- **TXT** (`exportTXT`) — plain text extraction from TipTap JSON.
- **CSV** — unchanged, all tables flattened.
- **JSON** — unchanged.
- **HTML** (`exportHTML`) — standalone styled HTML file.
- `escapeHtml`, `safeName`, `download` helpers kept.

### Export dialog z-index
Wrap your export dialog with `z-[100]` (Radix Dialog already portals to body — make sure the trigger Ribbon uses `z-40` or lower). Example:
```tsx
<DialogContent className="z-[100]"> ... </DialogContent>
```
This prevents the dialog from being covered by the ribbon.

## AI translate action
The exporters file now exposes `runAITranslate({ text, target })` that calls your Lovable AI Gateway endpoint (`/functions/v1/ai-translate`) — wire into your toolbar `ai` action with `action: "translate"`.

## Required deps
```bash
bun add html2pdf.js docx
```
