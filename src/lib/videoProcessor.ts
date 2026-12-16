import { createMicroGrainCanvas } from './copyrightShield';
import { applyPrivacyBlurToCanvas, type PrivacyBlurConfig } from './privacyBlur';

export type VideoResolutionId = '720p' | '1080p' | '1280p' | '4k';
export type VideoAspectId = '16:9' | '9:16' | '1:1' | '4:5' | '4:3' | '21:9';
export type FrameFitMode = 'cover' | 'contain-blur' | 'contain-black' | 'contain-white' | 'stretch';

export interface VideoResolutionOption {
  id: VideoResolutionId;
  label: string;
  baseWidth: number;
  baseHeight: number;
  bitrateMbps: number;
}

export const VIDEO_RESOLUTIONS: VideoResolutionOption[] = [
  { id: '720p', label: '720p HD', baseWidth: 1280, baseHeight: 720, bitrateMbps: 5 },
  { id: '1080p', label: '1080p FHD', baseWidth: 1920, baseHeight: 1080, bitrateMbps: 10 },
  { id: '1280p', label: '1280p QHD', baseWidth: 2276, baseHeight: 1280, bitrateMbps: 14 },
  { id: '4k', label: '4K UHD', baseWidth: 3840, baseHeight: 2160, bitrateMbps: 24 },
];

const toEven = (n: number): number => Math.max(16, Math.round(n / 2) * 2);

export function getTargetDimensions(resId: VideoResolutionId, aspect: VideoAspectId): { width: number; height: number } {
  const res = VIDEO_RESOLUTIONS.find((r) => r.id === resId) ?? VIDEO_RESOLUTIONS[0];
  if (aspect === '16:9') return { width: res.baseWidth, height: res.baseHeight };
  if (aspect === '9:16') return { width: res.baseHeight, height: res.baseWidth };
  if (aspect === '4:5') return { width: res.baseHeight, height: toEven((res.baseHeight * 5) / 4) };
  if (aspect === '4:3') return { width: toEven((res.baseHeight * 4) / 3), height: res.baseHeight };
  if (aspect === '21:9') return { width: toEven((res.baseHeight * 21) / 9), height: res.baseHeight };
  return { width: res.baseHeight, height: res.baseHeight };
}

export interface VideoProcessOptions {
  resolutionId: VideoResolutionId;
  aspect: VideoAspectId;
  fitMode: FrameFitMode;
  flipHorizontal: boolean;
  flipVertical: boolean;
  cropTopPct: number;
  cropBottomPct: number;
  cropLeftPct: number;
  cropRightPct: number;
  zoom: number;
  panX: number;
  panY: number;
  rotateDeg: 0 | 90 | 180 | 270;
  trimStartSec: number;
  trimEndSec: number;
  speed: number;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth?: number;
  hueDeg?: number;
  grayscalePct?: number;
  vignettePct?: number;
  muteOriginalAudio: boolean;
  originalVolumePct?: number;
  bgVolumePct?: number;
  watermarkText: string;
  watermarkPos?: 'br' | 'bl' | 'tr' | 'tl' | 'center';
  watermarkColor?: string;
  watermarkSize?: 'sm' | 'md' | 'lg';
  replacementAudioFile: File | null;
  voiceoverFile?: File | null;
  voiceoverVolumePct?: number;
  privacyBlur?: PrivacyBlurConfig;
  microTiltDeg?: number;
  grainPct?: number;
  frameBorderPct?: number;
  audioDspShift?: boolean;
}

export interface VideoExportResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  sizeBytes: number;
  extension: string;
  mimeType: string;
  durationSec: number;
}

/**
 * Generates a crisp 5-second procedural MP4/WebM demo clip directly in browser
 * so users can test video 720p/1280p/4K conversion without needing a local file first.
 */
export async function createSampleVideoBlob(): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;
  const stream = canvas.captureStream(30);

  // Add subtle synth audio track
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const dest = audioCtx.createMediaStreamDestination();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 220;
  gain.gain.value = 0.08;
  osc.connect(gain);
  gain.connect(dest);
  osc.start();

  const combined = new MediaStream([
    ...stream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';
  const recorder = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 3_500_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    const durationMs = 4200;
    const start = performance.now();

    recorder.onstop = async () => {
      osc.stop();
      await audioCtx.close();
      resolve(new Blob(chunks, { type: mime }));
    };

    recorder.start();

    const draw = () => {
      const elapsed = performance.now() - start;
      const t = elapsed / 1000;

      // Dynamic sunset studio gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.55, '#134E4A');
      grad.addColorStop(1, '#0B0E14');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Moving geometric light rings
      for (let i = 0; i < 4; i++) {
        const cx = 640 + Math.cos(t * 1.4 + i * 1.5) * 260;
        const cy = 360 + Math.sin(t * 1.8 + i * 1.2) * 140;
        ctx.beginPath();
        ctx.arc(cx, cy, 70 + i * 22, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(248, 250, 252, 0.25)';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Crisp center motion bar
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CLEARFRAME SAMPLE REEL', 640, 345);
      ctx.fillStyle = '#10B981';
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(`TIME ${t.toFixed(2)}s  |  1280×720 30FPS`, 640, 395);

      if (elapsed < durationMs) {
        requestAnimationFrame(draw);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(draw);
  });
}

function pickSupportedVideoMime(): { mime: string; ext: string } {
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) {
      return c;
    }
  }
  return { mime: 'video/webm', ext: 'webm' };
}

/**
 * Re-renders a video frame-by-frame onto an HTML5 Canvas at target resolution (720p/1080p/1280p/4K),
 * applies visual remix filters, strips container metadata, mixes/replaces audio, and records clean output.
 */
export async function exportProcessedVideo(
  videoUrl: string,
  options: VideoProcessOptions,
  onProgress: (pct: number) => void,
  signal: AbortSignal
): Promise<VideoExportResult> {
  const { width, height } = getTargetDimensions(options.resolutionId, options.aspect);
  const resMeta = VIDEO_RESOLUTIONS.find((r) => r.id === options.resolutionId) ?? VIDEO_RESOLUTIONS[0];

  const video = document.createElement('video');
  video.src = videoUrl;
  video.crossOrigin = 'anonymous';
  video.playsInline = true;
  video.preload = 'auto';

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Could not load video metadata'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const grainCanvas = (options.grainPct ?? 0) > 0 ? createMicroGrainCanvas() : null;
  const grainPattern = grainCanvas ? ctx.createPattern(grainCanvas, 'repeat') : null;

  const canvasStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  // Audio pipeline
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioDest = audioCtx.createMediaStreamDestination();
  let extraAudioEl: HTMLAudioElement | null = null;
  let extraAudioUrl: string | null = null;
  let voiceoverEl: HTMLAudioElement | null = null;
  let voiceoverUrl: string | null = null;
  let noiseFloorSrc: AudioBufferSourceNode | null = null;

  let hasAudioTrack = false;

  const pitchCapable = video as HTMLVideoElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  const shiftPitchWithSpeed = Boolean(options.audioDspShift && Math.abs(options.speed - 1) >= 0.005);
  if ('preservesPitch' in pitchCapable) pitchCapable.preservesPitch = !shiftPitchWithSpeed;
  if ('mozPreservesPitch' in pitchCapable) pitchCapable.mozPreservesPitch = !shiftPitchWithSpeed;
  if ('webkitPreservesPitch' in pitchCapable) pitchCapable.webkitPreservesPitch = !shiftPitchWithSpeed;

  if (!options.muteOriginalAudio) {
    const vidSrc = audioCtx.createMediaElementSource(video);
    const origGain = audioCtx.createGain();
    origGain.gain.value = Math.max(0, Math.min(1.5, (options.originalVolumePct ?? 100) / 100));

    if (options.audioDspShift) {
      // Multi-band spectral + phase shift + stereo Haas micro-offset to diverge audio fingerprints naturally
      const lowShelf = audioCtx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 115;
      lowShelf.gain.value = 1.8;

      const midPeak = audioCtx.createBiquadFilter();
      midPeak.type = 'peaking';
      midPeak.frequency.value = 1850;
      midPeak.Q.value = 1.4;
      midPeak.gain.value = -1.6;

      const highShelf = audioCtx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 6500;
      highShelf.gain.value = 2.0;

      const allpass = audioCtx.createBiquadFilter();
      allpass.type = 'allpass';
      allpass.frequency.value = 920;
      allpass.channelCount = 2;
      allpass.channelCountMode = 'explicit';

      const splitter = audioCtx.createChannelSplitter(2);
      const merger = audioCtx.createChannelMerger(2);
      const haasDelay = audioCtx.createDelay(0.02);
      haasDelay.delayTime.value = 0.00045;

      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -15;
      compressor.knee.value = 16;
      compressor.ratio.value = 2.6;

      vidSrc.connect(lowShelf);
      lowShelf.connect(midPeak);
      midPeak.connect(highShelf);
      highShelf.connect(allpass);
      allpass.connect(splitter);
      splitter.connect(merger, 0, 0);
      splitter.connect(haasDelay, 1);
      haasDelay.connect(merger, 0, 1);
      merger.connect(compressor);
      compressor.connect(origGain);
      origGain.connect(audioDest);

      // Ultra-low (-56dB) filtered spectral entropy bed for silent segments
      const noiseLen = Math.floor(audioCtx.sampleRate * 2);
      const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * 0.5;
      }
      noiseFloorSrc = audioCtx.createBufferSource();
      noiseFloorSrc.buffer = noiseBuf;
      noiseFloorSrc.loop = true;
      const noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 1200;
      const noiseGain = audioCtx.createGain();
      noiseGain.gain.value = 0.0014;
      noiseFloorSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(audioDest);
      noiseFloorSrc.start();
    } else {
      vidSrc.connect(origGain);
      origGain.connect(audioDest);
    }

    hasAudioTrack = true;
  } else {
    video.muted = true;
  }

  if (options.replacementAudioFile) {
    extraAudioUrl = URL.createObjectURL(options.replacementAudioFile);
    extraAudioEl = new Audio(extraAudioUrl);
    extraAudioEl.crossOrigin = 'anonymous';
    extraAudioEl.loop = true;
    const extraSrc = audioCtx.createMediaElementSource(extraAudioEl);
    const bgGain = audioCtx.createGain();
    bgGain.gain.value = Math.max(0, Math.min(1.5, (options.bgVolumePct ?? 85) / 100));
    extraSrc.connect(bgGain);
    bgGain.connect(audioDest);
    hasAudioTrack = true;
  }

  if (options.voiceoverFile) {
    voiceoverUrl = URL.createObjectURL(options.voiceoverFile);
    voiceoverEl = new Audio(voiceoverUrl);
    voiceoverEl.crossOrigin = 'anonymous';
    const voSrc = audioCtx.createMediaElementSource(voiceoverEl);
    const voHp = audioCtx.createBiquadFilter();
    voHp.type = 'highpass';
    voHp.frequency.value = 85;
    const voPresence = audioCtx.createBiquadFilter();
    voPresence.type = 'peaking';
    voPresence.frequency.value = 2800;
    voPresence.Q.value = 1.1;
    voPresence.gain.value = 2.5;
    const voComp = audioCtx.createDynamicsCompressor();
    voComp.threshold.value = -18;
    voComp.ratio.value = 3;
    const voGain = audioCtx.createGain();
    voGain.gain.value = Math.max(0, Math.min(1.8, (options.voiceoverVolumePct ?? 120) / 100));
    voSrc.connect(voHp);
    voHp.connect(voPresence);
    voPresence.connect(voComp);
    voComp.connect(voGain);
    voGain.connect(audioDest);
    hasAudioTrack = true;
  }

  if (hasAudioTrack) {
    tracks.push(...audioDest.stream.getAudioTracks());
  }

  const outputStream = new MediaStream(tracks);
  const { mime, ext } = pickSupportedVideoMime();

  const recorder = new MediaRecorder(outputStream, {
    mimeType: mime,
    videoBitsPerSecond: resMeta.bitrateMbps * 1_000_000,
    audioBitsPerSecond: 192_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const startSec = Math.max(0, Math.min(Math.max(0, video.duration - 0.1), options.trimStartSec));
  const endSec =
    options.trimEndSec > startSec + 0.1
      ? Math.min(video.duration, options.trimEndSec)
      : video.duration;

  video.playbackRate = options.speed;
  if (Math.abs(video.currentTime - startSec) > 0.05) {
    await new Promise<void>((resolve) => {
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      video.currentTime = startSec;
    });
  }

  return new Promise<VideoExportResult>((resolve, reject) => {
    let rafId = 0;
    let stopped = false;

    const cleanup = async () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(rafId);
      video.pause();
      if (extraAudioEl) extraAudioEl.pause();
      if (extraAudioUrl) URL.revokeObjectURL(extraAudioUrl);
      if (voiceoverEl) voiceoverEl.pause();
      if (voiceoverUrl) URL.revokeObjectURL(voiceoverUrl);
      if (noiseFloorSrc) {
        try {
          noiseFloorSrc.stop();
        } catch {
          // ignore
        }
      }
      await audioCtx.close().catch(() => {});
    };

    signal.addEventListener('abort', () => {
      if (recorder.state !== 'inactive') recorder.stop();
      void cleanup();
      reject(new Error('Processing cancelled'));
    });

    recorder.onstop = async () => {
      await cleanup();
      if (signal.aborted) return;
      const blob = new Blob(chunks, { type: mime });
      onProgress(100);
      resolve({
        blob,
        url: URL.createObjectURL(blob),
        width,
        height,
        sizeBytes: blob.size,
        extension: ext,
        mimeType: mime,
        durationSec: Math.max(0.1, (endSec - startSec) / options.speed),
      });
    };

    const drawFrame = () => {
      if (stopped || signal.aborted) return;

      const gray = options.grayscalePct ?? 0;
      const w = options.warmth ?? 0;
      const sepiaAmt = w > 0 ? w : 0;
      const hueShift = (w < 0 ? w : 0) + (options.hueDeg ?? 0);
      const filterStr = `brightness(${options.brightness}%) contrast(${options.contrast}%) saturate(${options.saturation}%) sepia(${sepiaAmt}%) hue-rotate(${hueShift}deg) grayscale(${gray}%)`;
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(0, 0, width, height);

      const rawW = video.videoWidth || 1280;
      const rawH = video.videoHeight || 720;

      const cLeft = Math.max(0, Math.min(40, options.cropLeftPct));
      const cRight = Math.max(0, Math.min(40, options.cropRightPct));
      const cTop = Math.max(0, Math.min(40, options.cropTopPct));
      const cBottom = Math.max(0, Math.min(40, options.cropBottomPct));

      const sx = Math.round((cLeft / 100) * rawW);
      const sy = Math.round((cTop / 100) * rawH);
      const sw = Math.max(16, Math.round(rawW * (1 - (cLeft + cRight) / 100)));
      const sh = Math.max(16, Math.round(rawH * (1 - (cTop + cBottom) / 100)));

      const isQuarterTurn = options.rotateDeg === 90 || options.rotateDeg === 270;
      const vW = isQuarterTurn ? sh : sw;
      const vH = isQuarterTurn ? sw : sh;
      const vRatio = vW / vH;
      const tRatio = width / height;

      const panOffsetX = (options.panX / 100) * width * 0.35;
      const panOffsetY = (options.panY / 100) * height * 0.35;

      const microTilt = options.microTiltDeg ?? 0;
      const tiltScale = 1 + Math.abs(microTilt) * 0.032;

      const applyFlipAndRotate = () => {
        ctx.scale(
          (options.flipHorizontal ? -1 : 1) * tiltScale,
          (options.flipVertical ? -1 : 1) * tiltScale
        );
        const totalDeg = options.rotateDeg + microTilt;
        if (totalDeg !== 0) ctx.rotate((totalDeg * Math.PI) / 180);
      };

      if (options.fitMode === 'contain-blur' || options.fitMode === 'contain-black' || options.fitMode === 'contain-white') {
        if (options.fitMode === 'contain-blur') {
          ctx.save();
          ctx.filter = `${filterStr} blur(24px) brightness(60%)`;
          const bgScale = Math.max(width / vW, height / vH) * 1.12;
          const bgW = sw * bgScale;
          const bgH = sh * bgScale;
          ctx.translate(width / 2, height / 2);
          applyFlipAndRotate();
          ctx.drawImage(video, sx, sy, sw, sh, -bgW / 2, -bgH / 2, bgW, bgH);
          ctx.restore();
        } else {
          ctx.fillStyle = options.fitMode === 'contain-white' ? '#F8FAFC' : '#05070B';
          ctx.fillRect(0, 0, width, height);
        }

        ctx.save();
        ctx.filter = filterStr;
        const fgScale = Math.min(width / vW, height / vH) * options.zoom;
        const fgW = sw * fgScale;
        const fgH = sh * fgScale;
        ctx.translate(width / 2 + panOffsetX, height / 2 + panOffsetY);
        applyFlipAndRotate();
        ctx.drawImage(video, sx, sy, sw, sh, -fgW / 2, -fgH / 2, fgW, fgH);
        ctx.restore();
      } else if (options.fitMode === 'stretch') {
        ctx.save();
        ctx.filter = filterStr;
        const baseScaleX = (width * options.zoom) / vW;
        const baseScaleY = (height * options.zoom) / vH;
        const dW = isQuarterTurn ? sh * baseScaleY : sw * baseScaleX;
        const dH = isQuarterTurn ? sw * baseScaleX : sh * baseScaleY;
        ctx.translate(width / 2 + panOffsetX, height / 2 + panOffsetY);
        applyFlipAndRotate();
        ctx.drawImage(video, sx, sy, sw, sh, -dW / 2, -dH / 2, dW, dH);
        ctx.restore();
      } else {
        ctx.save();
        ctx.filter = filterStr;
        let dW: number;
        let dH: number;
        if (vRatio > tRatio) {
          const baseScale = (height * options.zoom) / vH;
          dW = sw * baseScale;
          dH = sh * baseScale;
        } else {
          const baseScale = (width * options.zoom) / vW;
          dW = sw * baseScale;
          dH = sh * baseScale;
        }
        ctx.translate(width / 2 + panOffsetX, height / 2 + panOffsetY);
        applyFlipAndRotate();
        ctx.drawImage(video, sx, sy, sw, sh, -dW / 2, -dH / 2, dW, dH);
        ctx.restore();
      }

      applyPrivacyBlurToCanvas(canvas, ctx, options.privacyBlur);

      const grainAmt = options.grainPct ?? 0;
      if (grainAmt > 0 && grainPattern) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.12, grainAmt / 160);
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      const borderPct = options.frameBorderPct ?? 0;
      if (borderPct > 0) {
        const borderPx = Math.max(2, Math.round(Math.min(width, height) * (borderPct / 100)));
        ctx.save();
        ctx.strokeStyle = 'rgba(11, 14, 20, 0.92)';
        ctx.lineWidth = borderPx * 2;
        ctx.strokeRect(0, 0, width, height);
        ctx.restore();
      }

      const vig = options.vignettePct ?? 0;
      if (vig > 0) {
        ctx.save();
        const rInner = Math.min(width, height) * 0.34;
        const rOuter = Math.hypot(width, height) * 0.56;
        const grad = ctx.createRadialGradient(width / 2, height / 2, rInner, width / 2, height / 2, rOuter);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, vig / 100)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      const wm = options.watermarkText.trim();
      if (wm.length > 0) {
        ctx.save();
        const sizeScale = options.watermarkSize === 'lg' ? 0.04 : options.watermarkSize === 'sm' ? 0.019 : 0.028;
        const fontSize = Math.max(18, Math.round(width * sizeScale));
        ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
        const pos = options.watermarkPos ?? 'br';
        const isCenter = pos === 'center';
        const isLeft = pos === 'bl' || pos === 'tl';
        const isTop = pos === 'tr' || pos === 'tl';
        ctx.textAlign = isCenter ? 'center' : isLeft ? 'left' : 'right';
        ctx.textBaseline = isCenter ? 'middle' : isTop ? 'top' : 'bottom';
        const x = isCenter ? width / 2 : isLeft ? fontSize * 0.8 : width - fontSize * 0.8;
        const y = isCenter ? height / 2 : isTop ? fontSize * 0.7 : height - fontSize * 0.7;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillText(wm, x + 2, y + 2);
        ctx.fillStyle = options.watermarkColor || 'rgba(255,255,255,0.92)';
        ctx.fillText(wm, x, y);
        ctx.restore();
      }

      const span = Math.max(0.1, endSec - startSec);
      const pct = Math.min(99, Math.max(0, Math.round(((video.currentTime - startSec) / span) * 100)));
      onProgress(pct);

      if (video.currentTime >= endSec || video.ended) {
        video.pause();
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }

      if (!video.paused) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    video.onended = () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    recorder.start(250);
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    if (extraAudioEl) {
      void extraAudioEl.play().catch(() => {});
    }
    if (voiceoverEl) {
      void voiceoverEl.play().catch(() => {});
    }
    void video.play().then(() => {
      rafId = requestAnimationFrame(drawFrame);
    }).catch((err) => {
      if (recorder.state !== 'inactive') recorder.stop();
      void cleanup();
      reject(err);
    });
  });
}
