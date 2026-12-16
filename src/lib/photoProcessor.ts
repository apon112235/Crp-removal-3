import { createMicroGrainCanvas } from './copyrightShield';
import { applyPrivacyBlurToCanvas, type PrivacyBlurConfig } from './privacyBlur';

import type { FrameFitMode } from './videoProcessor';

export type PhotoResolutionId =
  | '720p'
  | '1280p'
  | '1080p'
  | '4k'
  | 'square_hd'
  | 'portrait_reels'
  | 'fb_ig_feed'
  | 'x_post';

export type PhotoAspectId = 'preset' | '16:9' | '9:16' | '1:1' | '4:5' | '4:3' | '21:9';

export interface PhotoResolutionPreset {
  id: PhotoResolutionId;
  label: string;
  width: number;
  height: number;
  tag: string;
}

export const PHOTO_RESOLUTIONS: PhotoResolutionPreset[] = [
  { id: '720p', label: '720p HD', width: 1280, height: 720, tag: '1280×720' },
  { id: '1080p', label: '1080p Full HD', width: 1920, height: 1080, tag: '1920×1080' },
  { id: '1280p', label: '1280p QHD', width: 2276, height: 1280, tag: '2276×1280' },
  { id: '4k', label: '4K Ultra HD', width: 3840, height: 2160, tag: '3840×2160' },
  { id: 'square_hd', label: 'Square 1:1 (FB/IG)', width: 1440, height: 1440, tag: '1440×1440' },
  { id: 'fb_ig_feed', label: 'Feed 4:5 (IG/FB)', width: 1080, height: 1350, tag: '1080×1350' },
  { id: 'portrait_reels', label: 'Story/Reels 9:16', width: 1080, height: 1920, tag: '1080×1920' },
  { id: 'x_post', label: 'X / Banner 16:9', width: 1600, height: 900, tag: '1600×900' },
];

const toEvenPhoto = (n: number): number => Math.max(16, Math.round(n / 2) * 2);

export function getPhotoTargetDimensions(
  resolutionId: PhotoResolutionId,
  aspect: PhotoAspectId = 'preset'
): { width: number; height: number } {
  const preset = PHOTO_RESOLUTIONS.find((r) => r.id === resolutionId) ?? PHOTO_RESOLUTIONS[1];
  if (aspect === 'preset') {
    return { width: preset.width, height: preset.height };
  }
  const baseShort = Math.min(preset.width, preset.height);
  if (aspect === '16:9') return { width: toEvenPhoto((baseShort * 16) / 9), height: baseShort };
  if (aspect === '9:16') return { width: baseShort, height: toEvenPhoto((baseShort * 16) / 9) };
  if (aspect === '4:5') return { width: baseShort, height: toEvenPhoto((baseShort * 5) / 4) };
  if (aspect === '4:3') return { width: toEvenPhoto((baseShort * 4) / 3), height: baseShort };
  if (aspect === '21:9') return { width: toEvenPhoto((baseShort * 21) / 9), height: baseShort };
  return { width: baseShort, height: baseShort };
}

export type PhotoFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export interface PhotoProcessOptions {
  resolutionId: PhotoResolutionId;
  aspect?: PhotoAspectId;
  fitMode: FrameFitMode;
  format: PhotoFormat;
  quality: number; // 0.7 to 1.0
  flipHorizontal: boolean;
  flipVertical?: boolean;
  cropTopPct?: number;
  cropBottomPct?: number;
  cropLeftPct?: number;
  cropRightPct?: number;
  zoom: number; // 1.0 to 1.8
  panX?: number;
  panY?: number;
  rotateDeg?: 0 | 90 | 180 | 270;
  brightness: number; // 80 to 120
  contrast: number; // 80 to 130
  saturation: number; // 70 to 140
  warmth: number; // -20 to +30
  hueDeg?: number;
  grayscalePct?: number;
  vignettePct?: number;
  watermarkText: string;
  watermarkPos?: 'br' | 'bl' | 'tr' | 'tl' | 'center';
  watermarkColor?: string;
  watermarkSize?: 'sm' | 'md' | 'lg';
  stripMetadata: boolean;
  privacyBlur?: PrivacyBlurConfig;
  microTiltDeg?: number;
  grainPct?: number;
  frameBorderPct?: number;
}

export interface PhotoExportResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  sizeBytes: number;
  extension: string;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

export function renderPhotoToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  options: PhotoProcessOptions
): void {
  const { width: targetW, height: targetH } = getPhotoTargetDimensions(
    options.resolutionId,
    options.aspect ?? 'preset'
  );

  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = '#0B0E14';
  ctx.fillRect(0, 0, targetW, targetH);

  const sepiaAmt = options.warmth > 0 ? options.warmth : 0;
  const hueShift = (options.warmth < 0 ? options.warmth : 0) + (options.hueDeg ?? 0);
  const gray = options.grayscalePct ?? 0;
  const filterStr = `brightness(${options.brightness}%) contrast(${options.contrast}%) saturate(${options.saturation}%) sepia(${sepiaAmt}%) hue-rotate(${hueShift}deg) grayscale(${gray}%)`;

  const rawW = img.naturalWidth;
  const rawH = img.naturalHeight;
  const cLeft = Math.max(0, Math.min(40, options.cropLeftPct ?? 0));
  const cRight = Math.max(0, Math.min(40, options.cropRightPct ?? 0));
  const cTop = Math.max(0, Math.min(40, options.cropTopPct ?? 0));
  const cBottom = Math.max(0, Math.min(40, options.cropBottomPct ?? 0));

  const sx = Math.round((cLeft / 100) * rawW);
  const sy = Math.round((cTop / 100) * rawH);
  const sw = Math.max(16, Math.round(rawW * (1 - (cLeft + cRight) / 100)));
  const sh = Math.max(16, Math.round(rawH * (1 - (cTop + cBottom) / 100)));

  const rotateDeg = options.rotateDeg ?? 0;
  const isQuarterTurn = rotateDeg === 90 || rotateDeg === 270;
  const srcW = isQuarterTurn ? sh : sw;
  const srcH = isQuarterTurn ? sw : sh;
  const imgRatio = srcW / srcH;
  const targetRatio = targetW / targetH;
  const panOffsetX = ((options.panX ?? 0) / 100) * targetW * 0.35;
  const panOffsetY = ((options.panY ?? 0) / 100) * targetH * 0.35;

  const microTilt = options.microTiltDeg ?? 0;
  const tiltScale = 1 + Math.abs(microTilt) * 0.032;

  const applyFlipAndRotate = () => {
    ctx.scale(
      (options.flipHorizontal ? -1 : 1) * tiltScale,
      (options.flipVertical ? -1 : 1) * tiltScale
    );
    const totalDeg = rotateDeg + microTilt;
    if (totalDeg !== 0) ctx.rotate((totalDeg * Math.PI) / 180);
  };

  if (options.fitMode === 'contain-blur' || options.fitMode === 'contain-black' || options.fitMode === 'contain-white') {
    if (options.fitMode === 'contain-blur') {
      // Soft blurred backdrop for clean social framing
      ctx.save();
      ctx.filter = `${filterStr} blur(28px) brightness(65%)`;
      const bgScale = Math.max(targetW / srcW, targetH / srcH) * 1.15;
      const bgW = sw * bgScale;
      const bgH = sh * bgScale;
      ctx.translate(targetW / 2, targetH / 2);
      applyFlipAndRotate();
      ctx.drawImage(img, sx, sy, sw, sh, -bgW / 2, -bgH / 2, bgW, bgH);
      ctx.restore();
    } else {
      ctx.fillStyle = options.fitMode === 'contain-white' ? '#F8FAFC' : '#05070B';
      ctx.fillRect(0, 0, targetW, targetH);
    }

    // Crisp foreground fit
    ctx.save();
    ctx.filter = filterStr;
    const fgScale = Math.min(targetW / srcW, targetH / srcH) * options.zoom;
    const fgW = sw * fgScale;
    const fgH = sh * fgScale;
    ctx.translate(targetW / 2 + panOffsetX, targetH / 2 + panOffsetY);
    applyFlipAndRotate();
    ctx.drawImage(img, sx, sy, sw, sh, -fgW / 2, -fgH / 2, fgW, fgH);
    ctx.restore();
  } else if (options.fitMode === 'stretch') {
    ctx.save();
    ctx.filter = filterStr;
    const baseScaleX = (targetW * options.zoom) / srcW;
    const baseScaleY = (targetH * options.zoom) / srcH;
    const drawW = isQuarterTurn ? sh * baseScaleY : sw * baseScaleX;
    const drawH = isQuarterTurn ? sw * baseScaleX : sh * baseScaleY;
    ctx.translate(targetW / 2 + panOffsetX, targetH / 2 + panOffsetY);
    applyFlipAndRotate();
    ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  } else {
    // Cover crop with zoom & pan
    ctx.save();
    ctx.filter = filterStr;
    let drawW: number;
    let drawH: number;
    if (imgRatio > targetRatio) {
      const baseScale = (targetH * options.zoom) / srcH;
      drawW = sw * baseScale;
      drawH = sh * baseScale;
    } else {
      const baseScale = (targetW * options.zoom) / srcW;
      drawW = sw * baseScale;
      drawH = sh * baseScale;
    }
    ctx.translate(targetW / 2 + panOffsetX, targetH / 2 + panOffsetY);
    applyFlipAndRotate();
    ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // Optional privacy blur for personal details
  applyPrivacyBlurToCanvas(canvas, ctx, options.privacyBlur);

  const grainAmt = options.grainPct ?? 0;
  if (grainAmt > 0) {
    const grainCanvas = createMicroGrainCanvas();
    const pattern = ctx.createPattern(grainCanvas, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.12, grainAmt / 160);
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.restore();
    }
  }

  const borderPct = options.frameBorderPct ?? 0;
  if (borderPct > 0) {
    const borderPx = Math.max(2, Math.round(Math.min(targetW, targetH) * (borderPct / 100)));
    ctx.save();
    ctx.strokeStyle = 'rgba(11, 14, 20, 0.92)';
    ctx.lineWidth = borderPx * 2;
    ctx.strokeRect(0, 0, targetW, targetH);
    ctx.restore();
  }

  const vig = options.vignettePct ?? 0;
  if (vig > 0) {
    ctx.save();
    const rInner = Math.min(targetW, targetH) * 0.34;
    const rOuter = Math.hypot(targetW, targetH) * 0.56;
    const grad = ctx.createRadialGradient(targetW / 2, targetH / 2, rInner, targetW / 2, targetH / 2, rOuter);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, vig / 100)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.restore();
  }

  // Optional creator watermark
  const wm = options.watermarkText.trim();
  if (wm.length > 0) {
    ctx.save();
    const sizeScale = options.watermarkSize === 'lg' ? 0.04 : options.watermarkSize === 'sm' ? 0.019 : 0.028;
    const fontSize = Math.max(18, Math.round(targetW * sizeScale));
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
    const pos = options.watermarkPos ?? 'br';
    const isCenter = pos === 'center';
    const isLeft = pos === 'bl' || pos === 'tl';
    const isTop = pos === 'tr' || pos === 'tl';
    ctx.textAlign = isCenter ? 'center' : isLeft ? 'left' : 'right';
    ctx.textBaseline = isCenter ? 'middle' : isTop ? 'top' : 'bottom';
    const x = isCenter ? targetW / 2 : isLeft ? fontSize * 0.9 : targetW - fontSize * 0.9;
    const y = isCenter ? targetH / 2 : isTop ? fontSize * 0.75 : targetH - fontSize * 0.75;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillText(wm, x + 2, y + 2);
    ctx.fillStyle = options.watermarkColor || 'rgba(255, 255, 255, 0.92)';
    ctx.fillText(wm, x, y);
    ctx.restore();
  }
}

export async function exportProcessedPhoto(
  sourceUrl: string,
  options: PhotoProcessOptions
): Promise<PhotoExportResult> {
  const img = await loadImageElement(sourceUrl);
  const canvas = document.createElement('canvas');
  renderPhotoToCanvas(img, canvas, options);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Image export failed'));
      },
      options.format,
      options.quality
    );
  });

  const ext = options.format === 'image/png' ? 'png' : options.format === 'image/webp' ? 'webp' : 'jpg';
  return {
    blob,
    url: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
    sizeBytes: blob.size,
    extension: ext,
  };
}
