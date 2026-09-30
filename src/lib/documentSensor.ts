import jsQR from "jsqr";

export interface DocumentDetectionResult {
  hasDocument: boolean;
  boundingBox?: { x: number; y: number; width: number; height: number };
  corners?: { x: number; y: number }[];
  isCentered: boolean;
  isStable: boolean;
  isFocused: boolean;
  focusScore: number; // 0 - 100
  brightness: number; // 0 - 255
  contrast: number; // 0 - 255
  isGoodLighting: boolean;
  overallQuality: number; // 0 - 100
  statusMessage: string;
}

export interface QrDetectionResult {
  found: boolean;
  data: string | null;
  location?: {
    topLeftCorner: { x: number; y: number };
    topRightCorner: { x: number; y: number };
    bottomRightCorner: { x: number; y: number };
    bottomLeftCorner: { x: number; y: number };
  };
  examId?: string;
  candidateId?: string;
  indexNumber?: string;
}

/**
 * Analyzes an ImageData buffer or HTMLCanvasElement frame in real-time.
 */
export function analyzeDocumentFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  previousFrameData?: ImageData | null
): { docResult: DocumentDetectionResult; qrResult: QrDetectionResult } {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const totalPixels = width * height;

  // 1. Calculate luminance, brightness, and contrast
  let totalLuminance = 0;
  let minLum = 255;
  let maxLum = 0;

  // Downsample pixel scan for performance (every 4th pixel)
  const step = 4;
  let samples = 0;

  // Grayscale buffer for edge / boundary / focus detection
  const grayBuffer = new Uint8ClampedArray(totalPixels);

  for (let i = 0; i < data.length; i += 4 * step) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // Perceptual luminance formula
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    totalLuminance += lum;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
    samples++;
  }

  // Populate grayBuffer completely for edge detection
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    grayBuffer[j] = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }

  const avgBrightness = totalLuminance / (samples || 1);
  const contrast = maxLum - minLum;
  const isGoodLighting = avgBrightness >= 40 && avgBrightness <= 240 && contrast >= 30;

  // 2. Measure Focus / Sharpness using Laplacian Variance approximation (high-pass edge magnitude)
  let laplacianSum = 0;
  let laplacianCount = 0;

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const idx = y * width + x;
      // 3x3 Laplacian kernel approximation: 4*center - left - right - top - bottom
      const lap =
        4 * grayBuffer[idx] -
        grayBuffer[idx - 1] -
        grayBuffer[idx + 1] -
        grayBuffer[idx - width] -
        grayBuffer[idx + width];
      laplacianSum += lap * lap;
      laplacianCount++;
    }
  }

  const variance = laplacianSum / (laplacianCount || 1);
  // Normalize focus score (variance above 150 is usually sharp)
  const focusScore = Math.min(100, Math.round((variance / 200) * 100));
  const isFocused = focusScore >= 20; // Acceptable focus threshold

  // 3. Document Boundary & Quad Detection (Finding paper bounding rectangle)
  // Threshold image to separate paper (bright) from background (darker)
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  let paperPixelCount = 0;

  // Paper threshold heuristic based on average brightness
  const paperThreshold = Math.max(100, avgBrightness + 15);

  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      const idx = y * width + x;
      if (grayBuffer[idx] >= paperThreshold) {
        paperPixelCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const docWidth = maxX > minX ? maxX - minX : 0;
  const docHeight = maxY > minY ? maxY - minY : 0;
  const docArea = docWidth * docHeight;
  const frameArea = width * height;
  const areaRatio = docArea / frameArea;

  const hasDocument = docWidth > width * 0.25 && docHeight > height * 0.25 && areaRatio >= 0.15;

  const centerX = minX + docWidth / 2;
  const centerY = minY + docHeight / 2;
  const isCentered =
    hasDocument &&
    Math.abs(centerX - width / 2) < width * 0.25 &&
    Math.abs(centerY - height / 2) < height * 0.25;

  // 4. Motion Stability Check against previous frame
  let isStable = true;
  if (previousFrameData && previousFrameData.data.length === data.length) {
    let diffSum = 0;
    let diffSamples = 0;
    const prevData = previousFrameData.data;
    for (let i = 0; i < data.length; i += 16) {
      diffSum += Math.abs(data[i] - prevData[i]);
      diffSamples++;
    }
    const avgDiff = diffSum / (diffSamples || 1);
    isStable = avgDiff < 25; // Lower diff indicates low camera motion/shaking
  }

  // 5. Overall Quality Evaluation
  const overallQuality = Math.round(
    (isFocused ? 35 : focusScore * 0.35) +
      (isGoodLighting ? 25 : 10) +
      (hasDocument ? 25 : 0) +
      (isStable ? 15 : 0)
  );

  let statusMessage = "Searching for document...";
  if (!hasDocument) {
    statusMessage = "Align physical sheet inside frame";
  } else if (!isGoodLighting) {
    statusMessage = avgBrightness < 40 ? "Low light: Increase lighting" : "Excessive glare detected";
  } else if (!isFocused) {
    statusMessage = "Adjust distance or hold camera steady for sharp focus";
  } else if (!isStable) {
    statusMessage = "Hold steady...";
  } else if (!isCentered) {
    statusMessage = "Center document in viewfinder";
  } else {
    statusMessage = "Document detected - Hold position";
  }

  const docResult: DocumentDetectionResult = {
    hasDocument,
    boundingBox: hasDocument
      ? { x: minX, y: minY, width: docWidth, height: docHeight }
      : undefined,
    corners: hasDocument
      ? [
          { x: minX, y: minY },
          { x: maxX, y: minY },
          { x: maxX, y: maxY },
          { x: minX, y: maxY },
        ]
      : undefined,
    isCentered,
    isStable,
    isFocused,
    focusScore,
    brightness: Math.round(avgBrightness),
    contrast: Math.round(contrast),
    isGoodLighting,
    overallQuality,
    statusMessage,
  };

  // 6. QR Code Detection using jsQR
  let qrResult: QrDetectionResult = { found: false, data: null };
  try {
    const code = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
    if (code && code.data) {
      const qrData = code.data;
      const examMatch = qrData.match(/EXAM:([^|]+)/);
      const candMatch = qrData.match(/CAND:([^|]+)/);
      const indMatch = qrData.match(/IND:([^|]+)/);

      qrResult = {
        found: true,
        data: qrData,
        location: code.location,
        examId: examMatch ? examMatch[1] : undefined,
        candidateId: candMatch ? candMatch[1] : undefined,
        indexNumber: indMatch ? indMatch[1] : undefined,
      };
    }
  } catch (err) {
    console.warn("jsQR evaluation error:", err);
  }

  return { docResult, qrResult };
}
