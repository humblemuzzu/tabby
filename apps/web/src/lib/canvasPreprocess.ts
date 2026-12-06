const MAX_LONG_EDGE_PX = 1800;

function loadImageElement(file: File): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode prescription image"));
    };
    img.src = objectUrl;
  });
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Applies ink-lifting contrast boost designed for handwritten Indian prescriptions:
 * deepens blue/black pen ink strokes while brightening shadowed paper background.
 */
function applyInkContrastBoost(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Contrast factor ~1.34 with subtle paper-lifting bias around mid-high luminance
  const contrast = 1.34;
  const intercept = 128 * (1 - contrast);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Perceived luminance
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;

    if (luma < 145) {
      // Deepen ink strokes slightly for crisp OCR legibility
      const inkScale = 0.88;
      data[i] = clampByte(r * contrast * inkScale + intercept * 0.7);
      data[i + 1] = clampByte(g * contrast * inkScale + intercept * 0.7);
      data[i + 2] = clampByte(b * contrast * inkScale + intercept * 0.7);
    } else {
      // Lift paper background slightly to cut mobile camera shadows
      const lift = luma > 185 ? 14 : 6;
      data[i] = clampByte(r * contrast + intercept + lift);
      data[i + 1] = clampByte(g * contrast + intercept + lift);
      data[i + 2] = clampByte(b * contrast + intercept + lift);
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Draws a DPDP zero-retention frosted privacy mask over the top 16% header
 * where clinic letterheads, patient names, ages, and phone numbers appear.
 */
function applyHeaderPiiBlur(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  const maskHeight = Math.max(44, Math.round(height * 0.16));

  // Pixelate/blur top strip via downscale-upscale offscreen canvas (works universally even where ctx.filter is unsupported)
  const offscreen = document.createElement("canvas");
  const sampleW = Math.max(12, Math.round(width / 22));
  const sampleH = Math.max(6, Math.round(maskHeight / 22));
  offscreen.width = sampleW;
  offscreen.height = sampleH;
  const offCtx = offscreen.getContext("2d");

  if (offCtx) {
    offCtx.imageSmoothingEnabled = true;
    offCtx.drawImage(ctx.canvas, 0, 0, width, maskHeight, 0, 0, sampleW, sampleH);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(offscreen, 0, 0, sampleW, sampleH, 0, 0, width, maskHeight);

    // Frosted clinical privacy veil
    ctx.fillStyle = "rgba(241, 245, 249, 0.78)";
    ctx.fillRect(0, 0, width, maskHeight);

    // Hairline Clinical Teal bottom boundary
    ctx.fillStyle = "#0D6E6E";
    ctx.fillRect(0, maskHeight - 2, width, 2);

    // Centered crisp DPDP badge label
    const fontSize = Math.max(13, Math.min(26, Math.round(maskHeight * 0.24)));
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#0D6E6E";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "DPDP PRIVACY MASK • PATIENT HEADER REDACTED ON-DEVICE",
      width / 2,
      maskHeight / 2
    );
    ctx.restore();
  }
}

export async function preprocessPrescriptionImage(
  file: File,
  options: { enhanceContrast: boolean; blurHeaderPii: boolean }
): Promise<{ base64: string; mimeType: "image/jpeg"; previewUrl: string }> {
  const { img, revoke } = await loadImageElement(file);

  try {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const longEdge = Math.max(srcW, srcH);
    const scale = longEdge > MAX_LONG_EDGE_PX ? MAX_LONG_EDGE_PX / longEdge : 1;

    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("HTML5 Canvas 2D context unavailable");
    }

    // Crisp white backdrop for transparent PNGs
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    if (options.enhanceContrast) {
      applyInkContrastBoost(ctx, targetW, targetH);
    }

    if (options.blurHeaderPii) {
      applyHeaderPiiBlur(ctx, targetW, targetH);
    }

    const previewUrl = canvas.toDataURL("image/jpeg", 0.9);
    const commaIdx = previewUrl.indexOf(",");
    const base64 = commaIdx >= 0 ? previewUrl.slice(commaIdx + 1) : previewUrl;

    return {
      base64,
      mimeType: "image/jpeg",
      previewUrl,
    };
  } finally {
    revoke();
  }
}

export async function fileToBase64(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      const mimeType =
        file.type ||
        (file.name.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "application/octet-stream");
      resolve({ base64, mimeType });
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}
