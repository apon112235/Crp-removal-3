export type ColorPresetId =
  | 'normal'
  | 'vivid'
  | 'cinema'
  | 'warm_gold'
  | 'cool_ice'
  | 'vintage'
  | 'emerald'
  | 'rose_glow'
  | 'sunset'
  | 'dark_fade'
  | 'pastel'
  | 'bw_noir';

export interface ColorPreset {
  id: ColorPresetId;
  labelBn: string;
  labelEn: string;
  swatch: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  hueDeg: number;
  grayscalePct: number;
  vignettePct: number;
}

export const COLOR_PRESETS: ColorPreset[] = [
  {
    id: 'normal',
    labelBn: 'নরমাল',
    labelEn: 'Normal',
    swatch: 'linear-gradient(135deg, #64748b, #94a3b8)',
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    hueDeg: 0,
    grayscalePct: 0,
    vignettePct: 0,
  },
  {
    id: 'vivid',
    labelBn: 'ভিভিড',
    labelEn: 'Vivid',
    swatch: 'linear-gradient(135deg, #ec4899, #3b82f6)',
    brightness: 106,
    contrast: 114,
    saturation: 136,
    warmth: 4,
    hueDeg: 0,
    grayscalePct: 0,
    vignettePct: 0,
  },
  {
    id: 'cinema',
    labelBn: 'সিনেমা',
    labelEn: 'Cinema',
    swatch: 'linear-gradient(135deg, #0f172a, #d97706)',
    brightness: 95,
    contrast: 122,
    saturation: 108,
    warmth: 12,
    hueDeg: -4,
    grayscalePct: 0,
    vignettePct: 24,
  },
  {
    id: 'warm_gold',
    labelBn: 'সোনালী',
    labelEn: 'Warm Gold',
    swatch: 'linear-gradient(135deg, #f59e0b, #fde047)',
    brightness: 105,
    contrast: 108,
    saturation: 122,
    warmth: 20,
    hueDeg: 0,
    grayscalePct: 0,
    vignettePct: 8,
  },
  {
    id: 'cool_ice',
    labelBn: 'শীতল নীল',
    labelEn: 'Cool Ice',
    swatch: 'linear-gradient(135deg, #0284c7, #67e8f9)',
    brightness: 104,
    contrast: 110,
    saturation: 92,
    warmth: -14,
    hueDeg: -10,
    grayscalePct: 0,
    vignettePct: 10,
  },
  {
    id: 'vintage',
    labelBn: 'ভিনটেজ',
    labelEn: 'Vintage',
    swatch: 'linear-gradient(135deg, #78350f, #d6d3d1)',
    brightness: 98,
    contrast: 112,
    saturation: 85,
    warmth: 28,
    hueDeg: 4,
    grayscalePct: 0,
    vignettePct: 22,
  },
  {
    id: 'emerald',
    labelBn: 'সবুজ আভা',
    labelEn: 'Emerald',
    swatch: 'linear-gradient(135deg, #059669, #34d399)',
    brightness: 102,
    contrast: 110,
    saturation: 124,
    warmth: 0,
    hueDeg: 18,
    grayscalePct: 0,
    vignettePct: 10,
  },
  {
    id: 'rose_glow',
    labelBn: 'গোলাপি আভা',
    labelEn: 'Rose Glow',
    swatch: 'linear-gradient(135deg, #db2777, #fbcfe8)',
    brightness: 106,
    contrast: 105,
    saturation: 118,
    warmth: 8,
    hueDeg: -16,
    grayscalePct: 0,
    vignettePct: 8,
  },
  {
    id: 'sunset',
    labelBn: 'সানসেট',
    labelEn: 'Sunset',
    swatch: 'linear-gradient(135deg, #dc2626, #fb923c)',
    brightness: 103,
    contrast: 116,
    saturation: 130,
    warmth: 24,
    hueDeg: -8,
    grayscalePct: 0,
    vignettePct: 15,
  },
  {
    id: 'dark_fade',
    labelBn: 'ডার্ক ফেড',
    labelEn: 'Dark Fade',
    swatch: 'linear-gradient(135deg, #111827, #4b5563)',
    brightness: 90,
    contrast: 124,
    saturation: 82,
    warmth: 4,
    hueDeg: 0,
    grayscalePct: 0,
    vignettePct: 32,
  },
  {
    id: 'pastel',
    labelBn: 'প্যাস্টেল',
    labelEn: 'Soft Pastel',
    swatch: 'linear-gradient(135deg, #a78bfa, #f9a8d4)',
    brightness: 112,
    contrast: 92,
    saturation: 88,
    warmth: 6,
    hueDeg: 6,
    grayscalePct: 0,
    vignettePct: 0,
  },
  {
    id: 'bw_noir',
    labelBn: 'সাদা-কালো',
    labelEn: 'B&W Noir',
    swatch: 'linear-gradient(135deg, #09090b, #e4e4e7)',
    brightness: 102,
    contrast: 128,
    saturation: 100,
    warmth: 0,
    hueDeg: 0,
    grayscalePct: 100,
    vignettePct: 26,
  },
];
