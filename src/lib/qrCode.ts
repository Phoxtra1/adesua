/**
 * Standards-compliant QR generator (ISO/IEC 18004) for Examiner pairing codes.
 * Any phone camera can scan the output.
 */
import QRCode from "qrcode";

export function createQrMatrix(text: string): boolean[][] {
  const qr = QRCode.create(text || " ", { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const matrix: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) row.push(!!data[r * size + c]);
    matrix.push(row);
  }
  return matrix;
}

export function generateQrSvg(text: string, size = 250): string {
  const matrix = createQrMatrix(text);
  const quiet = 4;
  const cells = matrix.length + quiet * 2;
  let path = "";
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) path += `M${c + quiet} ${r + quiet}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cells} ${cells}" width="${size}" height="${size}" shape-rendering="crispEdges" class="rounded-xl bg-white">
    <rect width="${cells}" height="${cells}" fill="#FFFFFF" />
    <path d="${path}" fill="#000000" />
  </svg>`;
}
