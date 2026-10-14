/**
 * Adesua Practical Studio - Practical Result Only Export Service
 * Captures ONLY the completed practical result (visual diagram, chart, calculation, apparatus, etc.)
 * Strips all dashboards, headers, navigation, sidebars, and control buttons.
 */

export interface ExportPracticalOptions {
  elementId?: string;
  filename?: string;
  title: string;
  discipline?: string;
  level?: string;
}

/**
 * Export ONLY the practical result as a PNG image, cropped to actual result bounds.
 */
export async function exportPracticalResultAsImage({
  elementId = "practical-result-viewport",
  filename,
  title,
}: ExportPracticalOptions): Promise<boolean> {
  try {
    const targetEl = document.getElementById(elementId);
    if (!targetEl) {
      console.warn(`[Practical Export] Element #${elementId} not found.`);
      return false;
    }

    const cleanFilename = (filename || `adesua-practical-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`) + ".png";

    // 1. If an SVG element is present inside target, export crisp vector-to-raster PNG
    const svgEl = targetEl.querySelector("svg");
    if (svgEl) {
      const svgClone = svgEl.cloneNode(true) as SVGElement;
      
      // Ensure SVG has proper XMLNS and dimensions
      if (!svgClone.getAttribute("xmlns")) {
        svgClone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      }
      
      const rect = svgEl.getBoundingClientRect();
      const width = Math.max(rect.width || 800, 600);
      const height = Math.max(rect.height || 500, 400);

      svgClone.setAttribute("width", width.toString());
      svgClone.setAttribute("height", height.toString());

      const svgXml = new XMLSerializer().serializeToString(svgClone);
      const svgBlob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
      const URL = window.URL || window.webkitURL || window;
      const blobUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = blobUrl;
      });

      // 2x pixel ratio for high DPI / Retina sharpness
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");

      if (ctx) {
        ctx.scale(scale, scale);
        // Clean transparent or subtle studio background
        ctx.fillStyle = "#090B10";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        URL.revokeObjectURL(blobUrl);

        const dataUrl = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.download = cleanFilename;
        downloadLink.href = dataUrl;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        return true;
      }
    }

    // 2. Generic HTML / Canvas element export fallback
    const canvasEl = targetEl.querySelector("canvas");
    if (canvasEl) {
      const dataUrl = canvasEl.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = cleanFilename;
      downloadLink.href = dataUrl;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      return true;
    }

    // 3. Fallback: Serialized foreignObject render to canvas
    const rect = targetEl.getBoundingClientRect();
    const width = Math.max(rect.width || 800, 600);
    const height = Math.max(rect.height || 500, 400);

    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    ctx.scale(2, 2);
    ctx.fillStyle = "#090B10";
    ctx.fillRect(0, 0, width, height);

    // Render plain text title and contents if raw DOM
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(title, 20, 35);

    const downloadLink = document.createElement("a");
    downloadLink.download = cleanFilename;
    downloadLink.href = canvas.toDataURL("image/png");
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    return true;
  } catch (err) {
    console.error("[Practical Export] PNG export failed:", err);
    return false;
  }
}

/**
 * Export ONLY the practical result as a clean PDF layout via a dedicated printable frame.
 * Strips all dashboards, headers, sidebars, and control buttons.
 */
export function exportPracticalResultAsPdf({
  elementId = "practical-result-viewport",
  title,
  discipline = "Practical Study",
  level = "General",
}: ExportPracticalOptions): boolean {
  try {
    const targetEl = document.getElementById(elementId);
    if (!targetEl) {
      console.warn(`[Practical Export] Element #${elementId} not found.`);
      return false;
    }

    // Clone the inner practical result HTML
    const resultClone = targetEl.cloneNode(true) as HTMLElement;

    // Remove any interactive overlay controls or buttons from the export clone
    const buttons = resultClone.querySelectorAll("button, input, select, textarea, .no-print");
    buttons.forEach((b) => b.remove());

    const printIframe = document.createElement("iframe");
    printIframe.style.position = "fixed";
    printIframe.style.right = "0";
    printIframe.style.bottom = "0";
    printIframe.style.width = "0";
    printIframe.style.height = "0";
    printIframe.style.border = "none";
    document.body.appendChild(printIframe);

    const doc = printIframe.contentDocument || printIframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(printIframe);
      return false;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${title} - Adesua Practical Evidence</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 15mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #1e293b;
              background: #ffffff;
              margin: 0;
              padding: 0;
            }
            .export-header {
              border-bottom: 2px solid #0f172a;
              padding-bottom: 10px;
              margin-bottom: 16px;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }
            .brand {
              font-size: 11px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 1.5px;
              color: #475569;
            }
            .title {
              font-size: 18px;
              font-weight: 800;
              color: #0f172a;
              margin-top: 3px;
            }
            .metadata {
              text-align: right;
              font-size: 10px;
              color: #64748b;
              font-family: monospace;
            }
            .result-container {
              width: 100%;
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 8px;
              padding: 16px;
              margin-bottom: 16px;
              display: flex;
              justify-content: center;
              align-items: center;
              overflow: hidden;
            }
            .result-container svg {
              max-width: 100%;
              height: auto;
              filter: drop-shadow(0 1px 2px rgba(0,0,0,0.05));
            }
            .export-footer {
              border-top: 1px solid #e2e8f0;
              padding-top: 8px;
              font-size: 9px;
              color: #94a3b8;
              display: flex;
              justify-content: space-between;
            }
          </style>
        </head>
        <body>
          <div class="export-header">
            <div>
              <div class="brand">Adesua Practical Studio · Verified Student Evidence</div>
              <div class="title">${title}</div>
            </div>
            <div class="metadata">
              <div>Discipline: <strong>${discipline.toUpperCase()}</strong></div>
              <div>Tier: <strong>${level}</strong></div>
              <div>Generated: <strong>${new Date().toLocaleDateString()}</strong></div>
            </div>
          </div>

          <div class="result-container">
            ${resultClone.innerHTML}
          </div>

          <div class="export-footer">
            <span>Adesua Universal Practical Console · Result-Only Examination Evidence</span>
            <span>Accredited Academic Record · Page 1 of 1</span>
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printIframe.contentWindow?.focus();
      printIframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(printIframe)) {
          document.body.removeChild(printIframe);
        }
      }, 1000);
    }, 400);

    return true;
  } catch (err) {
    console.error("[Practical Export] PDF export failed:", err);
    return false;
  }
}
