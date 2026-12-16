export interface PrivacyBlurConfig {
  enabled: boolean;
  mode: 'blur' | 'pixelate';
  xPct: number; // 0 to 95
  yPct: number; // 0 to 95
  wPct: number; // 5 to 60
  hPct: number; // 5 to 60
  strength: number; // 2 to 10
}

export const DEFAULT_PRIVACY_BLUR: PrivacyBlurConfig = {
  enabled: false,
  mode: 'blur',
  xPct: 68,
  yPct: 80,
  wPct: 26,
  hPct: 14,
  strength: 7,
};

let scratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  return scratchCanvas;
}

/**
 * Applies a fast, cross-browser privacy blur or pixelation mosaic to a specific region
 * on an already-rendered target canvas (works reliably on Android, iOS Safari, and Desktop).
 */
export function applyPrivacyBlurToCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  config?: PrivacyBlurConfig
): void {
  if (!config || !config.enabled) return;

  const targetW = canvas.width;
  const targetH = canvas.height;

  const rx = Math.max(0, Math.min(targetW - 8, Math.round((config.xPct / 100) * targetW)));
  const ry = Math.max(0, Math.min(targetH - 8, Math.round((config.yPct / 100) * targetH)));
  const rw = Math.max(16, Math.min(targetW - rx, Math.round((config.wPct / 100) * targetW)));
  const rh = Math.max(16, Math.min(targetH - ry, Math.round((config.hPct / 100) * targetH)));

  const scratch = getScratchCanvas();
  const sCtx = scratch.getContext('2d');
  if (!sCtx) return;

  // Downscale factor proportional to strength (2..10 -> factor 6..28)
  const factor = 4 + config.strength * 2.6;
  const tinyW = Math.max(2, Math.round(rw / factor));
  const tinyH = Math.max(2, Math.round(rh / factor));

  scratch.width = tinyW;
  scratch.height = tinyH;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'medium';
  sCtx.clearRect(0, 0, tinyW, tinyH);
  sCtx.drawImage(canvas, rx, ry, rw, rh, 0, 0, tinyW, tinyH);

  ctx.save();
  const radius = Math.min(14, Math.round(Math.min(rw, rh) * 0.16));
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, radius);
  ctx.clip();

  if (config.mode === 'pixelate') {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scratch, 0, 0, tinyW, tinyH, rx, ry, rw, rh);
  } else {
    // Double-pass smooth upscaling + optional CSS blur if supported
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if ('filter' in ctx) {
      ctx.filter = `blur(${Math.max(4, config.strength * 2)}px)`;
    }
    ctx.drawImage(scratch, 0, 0, tinyW, tinyH, rx - 6, ry - 6, rw + 12, rh + 12);
  }
  ctx.restore();
}
