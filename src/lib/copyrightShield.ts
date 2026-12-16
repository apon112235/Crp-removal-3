export type ShieldLevel = 'off' | 'standard' | 'strong';

export interface VideoShieldPresetValues {
  level: ShieldLevel;
  stripMetadata: boolean;
  flipHorizontal: boolean;
  cropTopPct: number;
  cropBottomPct: number;
  cropLeftPct: number;
  cropRightPct: number;
  zoom: number;
  speed: number;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  hueDeg: number;
  vignettePct: number;
  microTiltDeg: number;
  grainPct: number;
  frameBorderPct: number;
  audioDspShift: boolean;
}

export interface PhotoShieldPresetValues {
  level: ShieldLevel;
  stripMetadata: boolean;
  flipHorizontal: boolean;
  cropTopPct: number;
  cropBottomPct: number;
  cropLeftPct: number;
  cropRightPct: number;
  zoom: number;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  hueDeg: number;
  vignettePct: number;
  microTiltDeg: number;
  grainPct: number;
  frameBorderPct: number;
}

export interface AudioShieldPresetValues {
  level: ShieldLevel;
  stripMetadata: boolean;
  normalize: boolean;
  playbackRate: number;
  bassGainDb: number;
  trebleGainDb: number;
  fingerprintShield: boolean;
}

export const VIDEO_SHIELD_PRESETS: Record<ShieldLevel, VideoShieldPresetValues> = {
  off: {
    level: 'off',
    stripMetadata: true,
    flipHorizontal: false,
    cropTopPct: 0,
    cropBottomPct: 0,
    cropLeftPct: 0,
    cropRightPct: 0,
    zoom: 1.0,
    speed: 1.0,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    hueDeg: 0,
    vignettePct: 0,
    microTiltDeg: 0,
    grainPct: 0,
    frameBorderPct: 0,
    audioDspShift: false,
  },
  standard: {
    level: 'standard',
    stripMetadata: true,
    flipHorizontal: false,
    cropTopPct: 2,
    cropBottomPct: 2,
    cropLeftPct: 2,
    cropRightPct: 2,
    zoom: 1.06,
    speed: 1.04,
    brightness: 103,
    contrast: 105,
    saturation: 108,
    warmth: 4,
    hueDeg: 3,
    vignettePct: 8,
    microTiltDeg: 0.9,
    grainPct: 5,
    frameBorderPct: 1.5,
    audioDspShift: true,
  },
  strong: {
    level: 'strong',
    stripMetadata: true,
    flipHorizontal: true,
    cropTopPct: 4,
    cropBottomPct: 4,
    cropLeftPct: 4,
    cropRightPct: 4,
    zoom: 1.12,
    speed: 1.07,
    brightness: 105,
    contrast: 109,
    saturation: 114,
    warmth: 8,
    hueDeg: 6,
    vignettePct: 14,
    microTiltDeg: 1.6,
    grainPct: 9,
    frameBorderPct: 3,
    audioDspShift: true,
  },
};

export const PHOTO_SHIELD_PRESETS: Record<ShieldLevel, PhotoShieldPresetValues> = {
  off: {
    level: 'off',
    stripMetadata: true,
    flipHorizontal: false,
    cropTopPct: 0,
    cropBottomPct: 0,
    cropLeftPct: 0,
    cropRightPct: 0,
    zoom: 1.0,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    hueDeg: 0,
    vignettePct: 0,
    microTiltDeg: 0,
    grainPct: 0,
    frameBorderPct: 0,
  },
  standard: {
    level: 'standard',
    stripMetadata: true,
    flipHorizontal: false,
    cropTopPct: 2,
    cropBottomPct: 2,
    cropLeftPct: 2,
    cropRightPct: 2,
    zoom: 1.06,
    brightness: 103,
    contrast: 105,
    saturation: 108,
    warmth: 4,
    hueDeg: 3,
    vignettePct: 8,
    microTiltDeg: 0.9,
    grainPct: 5,
    frameBorderPct: 1.5,
  },
  strong: {
    level: 'strong',
    stripMetadata: true,
    flipHorizontal: true,
    cropTopPct: 4,
    cropBottomPct: 4,
    cropLeftPct: 4,
    cropRightPct: 4,
    zoom: 1.12,
    brightness: 106,
    contrast: 110,
    saturation: 114,
    warmth: 8,
    hueDeg: 6,
    vignettePct: 14,
    microTiltDeg: 1.6,
    grainPct: 9,
    frameBorderPct: 3,
  },
};

export const AUDIO_SHIELD_PRESETS: Record<ShieldLevel, AudioShieldPresetValues> = {
  off: {
    level: 'off',
    stripMetadata: true,
    normalize: false,
    playbackRate: 1.0,
    bassGainDb: 0,
    trebleGainDb: 0,
    fingerprintShield: false,
  },
  standard: {
    level: 'standard',
    stripMetadata: true,
    normalize: true,
    playbackRate: 1.04,
    bassGainDb: 2,
    trebleGainDb: 2,
    fingerprintShield: true,
  },
  strong: {
    level: 'strong',
    stripMetadata: true,
    normalize: true,
    playbackRate: 1.08,
    bassGainDb: 4,
    trebleGainDb: 3,
    fingerprintShield: true,
  },
};

export interface ShieldAssessment {
  scorePct: number;
  metadataClean: boolean;
  visualHashBreak: boolean;
  audioHashBreak: boolean;
  framingChanged: boolean;
}

export function assessVideoShield(params: {
  stripMetadata: boolean;
  flipHorizontal: boolean;
  flipVertical: boolean;
  zoom: number;
  cropTopPct: number;
  cropBottomPct: number;
  cropLeftPct: number;
  cropRightPct: number;
  speed: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hueDeg: number;
  microTiltDeg: number;
  grainPct: number;
  frameBorderPct: number;
  muteOriginalAudio: boolean;
  replacementAudioFile: File | null;
  voiceoverFile?: File | null;
  audioDspShift: boolean;
}): ShieldAssessment {
  const metadataClean = params.stripMetadata;
  const framingChanged =
    params.flipHorizontal ||
    params.flipVertical ||
    params.zoom >= 1.03 ||
    params.cropTopPct + params.cropBottomPct + params.cropLeftPct + params.cropRightPct >= 3 ||
    Math.abs(params.microTiltDeg) >= 0.4 ||
    params.frameBorderPct >= 1;

  const colorOrGrainChanged =
    Math.abs(params.brightness - 100) >= 2 ||
    Math.abs(params.contrast - 100) >= 3 ||
    Math.abs(params.saturation - 100) >= 4 ||
    Math.abs(params.hueDeg) >= 2 ||
    params.grainPct >= 2;

  const visualHashBreak = framingChanged && colorOrGrainChanged;
  const audioHashBreak =
    params.muteOriginalAudio ||
    Boolean(params.replacementAudioFile) ||
    Boolean(params.voiceoverFile) ||
    (params.audioDspShift && Math.abs(params.speed - 1) >= 0.02) ||
    params.audioDspShift;

  let score = 0;
  if (metadataClean) score += 25;
  if (framingChanged) score += 25;
  if (colorOrGrainChanged) score += 20;
  if (audioHashBreak) score += 20;
  if ((params.grainPct >= 4 && Math.abs(params.microTiltDeg) >= 0.5) || params.voiceoverFile) score += 10;

  return {
    scorePct: Math.min(100, score),
    metadataClean,
    visualHashBreak,
    audioHashBreak,
    framingChanged,
  };
}

export function assessPhotoShield(params: {
  stripMetadata: boolean;
  flipHorizontal: boolean;
  flipVertical: boolean;
  zoom: number;
  cropTopPct: number;
  cropBottomPct: number;
  cropLeftPct: number;
  cropRightPct: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hueDeg: number;
  microTiltDeg: number;
  grainPct: number;
  frameBorderPct: number;
}): ShieldAssessment {
  const metadataClean = params.stripMetadata;
  const framingChanged =
    params.flipHorizontal ||
    params.flipVertical ||
    params.zoom >= 1.03 ||
    params.cropTopPct + params.cropBottomPct + params.cropLeftPct + params.cropRightPct >= 3 ||
    Math.abs(params.microTiltDeg) >= 0.4 ||
    params.frameBorderPct >= 1;

  const colorOrGrainChanged =
    Math.abs(params.brightness - 100) >= 2 ||
    Math.abs(params.contrast - 100) >= 3 ||
    Math.abs(params.saturation - 100) >= 4 ||
    Math.abs(params.hueDeg) >= 2 ||
    params.grainPct >= 2;

  const visualHashBreak = framingChanged && colorOrGrainChanged;

  let score = 0;
  if (metadataClean) score += 30;
  if (framingChanged) score += 30;
  if (colorOrGrainChanged) score += 25;
  if (params.grainPct >= 4 && Math.abs(params.microTiltDeg) >= 0.5) score += 15;

  return {
    scorePct: Math.min(100, score),
    metadataClean,
    visualHashBreak,
    audioHashBreak: true,
    framingChanged,
  };
}

export function assessAudioShield(params: {
  stripMetadata: boolean;
  normalize: boolean;
  playbackRate: number;
  bassGainDb: number;
  trebleGainDb: number;
  fingerprintShield: boolean;
}): ShieldAssessment {
  const metadataClean = params.stripMetadata;
  const audioHashBreak =
    params.fingerprintShield ||
    Math.abs(params.playbackRate - 1) >= 0.02 ||
    Math.abs(params.bassGainDb) >= 2 ||
    Math.abs(params.trebleGainDb) >= 2;

  let score = 0;
  if (metadataClean) score += 30;
  if (params.fingerprintShield) score += 35;
  if (Math.abs(params.playbackRate - 1) >= 0.02) score += 20;
  if (params.normalize || Math.abs(params.bassGainDb) + Math.abs(params.trebleGainDb) >= 3) score += 15;

  return {
    scorePct: Math.min(100, score),
    metadataClean,
    visualHashBreak: true,
    audioHashBreak,
    framingChanged: true,
  };
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;

/**
 * Generates and caches a lightweight reusable 128x128 luminance noise pattern canvas
 * to perturb exact pixel hashes & block-DCT perceptual hashes cleanly.
 */
export function createMicroGrainCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 128;
  const grain = document.createElement('canvas');
  grain.width = size;
  grain.height = size;
  const gCtx = grain.getContext('2d');
  if (!gCtx) return grain;

  const imgData = gCtx.createImageData(size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const val = Math.floor(Math.random() * 256);
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }
  gCtx.putImageData(imgData, 0, 0);
  cachedGrainCanvas = grain;
  return grain;
}
