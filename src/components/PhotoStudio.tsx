import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  RotateCcw,
  RotateCw,
  Upload,
} from 'lucide-react';
import type { Lang, Translations } from '../lib/i18n';
import { COLOR_PRESETS, type ColorPreset, type ColorPresetId } from '../lib/colorPresets';
import { buildClearFrameFilename, triggerAutoDownload } from '../lib/shareHelper';
import {
  PHOTO_RESOLUTIONS,
  exportProcessedPhoto,
  getPhotoTargetDimensions,
  loadImageElement,
  renderPhotoToCanvas,
  type PhotoAspectId,
  type PhotoExportResult,
  type PhotoFormat,
  type PhotoResolutionId,
} from '../lib/photoProcessor';
import type { FrameFitMode } from '../lib/videoProcessor';
import {
  PHOTO_SHIELD_PRESETS,
  assessPhotoShield,
  type ShieldLevel,
} from '../lib/copyrightShield';
import { DEFAULT_PRIVACY_BLUR, type PrivacyBlurConfig } from '../lib/privacyBlur';
import { CopyrightShieldCard } from './CopyrightShieldCard';
import { PrivacyBlurControls } from './PrivacyBlurControls';
import { SocialSharePanel } from './SocialSharePanel';
import type { ExportHistoryEntry } from './VideoStudio';

interface Props {
  t: Translations;
  lang: Lang;
  onAddHistory: (entry: ExportHistoryEntry) => void;
}

const SAMPLE_PHOTOS = [
  {
    id: 'landscape',
    label: '16:9 Sunset',
    src: '/src/assets/images/sample_studio_landscape_1797449238587.jpg',
    alt: 'Riverfront sunset sample photo',
  },
  {
    id: 'portrait',
    label: 'Creator Desk',
    src: '/src/assets/images/sample_creator_portrait_1797449237287.jpg',
    alt: 'Creator portrait recording desk sample',
  },
  {
    id: 'product',
    label: '1:1 Studio',
    src: '/src/assets/images/sample_product_minimal_1797449238611.jpg',
    alt: 'Studio headphones product sample',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const PhotoStudio: React.FC<Props> = ({ t, lang, onAddHistory }) => {
  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_PHOTOS[0].src);
  const [sourceName, setSourceName] = useState<string>('studio-photo');
  const [sourceDims, setSourceDims] = useState<{ w: number; h: number } | null>(null);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);

  const [resolutionId, setResolutionId] = useState<PhotoResolutionId>('1080p');
  const [aspect, setAspect] = useState<PhotoAspectId>('preset');
  const [fitMode, setFitMode] = useState<FrameFitMode>('cover');
  const [format, setFormat] = useState<PhotoFormat>('image/jpeg');
  const [quality, setQuality] = useState(0.95);
  const [flipHorizontal, setFlipHorizontal] = useState(PHOTO_SHIELD_PRESETS.strong.flipHorizontal);
  const [flipVertical, setFlipVertical] = useState(false);
  const [cropTopPct, setCropTopPct] = useState(PHOTO_SHIELD_PRESETS.strong.cropTopPct);
  const [cropBottomPct, setCropBottomPct] = useState(PHOTO_SHIELD_PRESETS.strong.cropBottomPct);
  const [cropLeftPct, setCropLeftPct] = useState(PHOTO_SHIELD_PRESETS.strong.cropLeftPct);
  const [cropRightPct, setCropRightPct] = useState(PHOTO_SHIELD_PRESETS.strong.cropRightPct);
  const [zoom, setZoom] = useState(PHOTO_SHIELD_PRESETS.strong.zoom);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(0);
  const [brightness, setBrightness] = useState(PHOTO_SHIELD_PRESETS.strong.brightness);
  const [contrast, setContrast] = useState(PHOTO_SHIELD_PRESETS.strong.contrast);
  const [saturation, setSaturation] = useState(PHOTO_SHIELD_PRESETS.strong.saturation);
  const [warmth, setWarmth] = useState(PHOTO_SHIELD_PRESETS.strong.warmth);
  const [hueDeg, setHueDeg] = useState(PHOTO_SHIELD_PRESETS.strong.hueDeg);
  const [grayscalePct, setGrayscalePct] = useState(0);
  const [vignettePct, setVignettePct] = useState(PHOTO_SHIELD_PRESETS.strong.vignettePct);
  const [colorPreset, setColorPreset] = useState<ColorPresetId>('normal');
  const [watermarkText, setWatermarkText] = useState('');
  const [watermarkPos, setWatermarkPos] = useState<'br' | 'bl' | 'tr' | 'tl' | 'center'>('br');
  const [watermarkColor, setWatermarkColor] = useState('#FFFFFF');
  const [watermarkSize, setWatermarkSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [stripMetadata, setStripMetadata] = useState(true);
  const [privacyBlur, setPrivacyBlur] = useState<PrivacyBlurConfig>(DEFAULT_PRIVACY_BLUR);
  const [shieldLevel, setShieldLevel] = useState<ShieldLevel>('strong');
  const [microTiltDeg, setMicroTiltDeg] = useState(PHOTO_SHIELD_PRESETS.strong.microTiltDeg);
  const [grainPct, setGrainPct] = useState(PHOTO_SHIELD_PRESETS.strong.grainPct);
  const [frameBorderPct, setFrameBorderPct] = useState(PHOTO_SHIELD_PRESETS.strong.frameBorderPct);

  const [compareOriginal, setCompareOriginal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [result, setResult] = useState<PhotoExportResult | null>(null);
  const [savedFilename, setSavedFilename] = useState<string>('');
  const [autoSaveDownloads, setAutoSaveDownloads] = useState<boolean>(() => {
    const saved = localStorage.getItem('clearframe-autosave');
    return saved === null ? true : saved === 'true';
  });

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setImgLoadFailed(false);
    loadImageElement(sourceUrl)
      .then((img) => {
        if (!active) return;
        setSourceDims({ w: img.naturalWidth, h: img.naturalHeight });
        if (previewCanvasRef.current && !compareOriginal) {
          renderPhotoToCanvas(img, previewCanvasRef.current, {
            resolutionId,
            aspect,
            fitMode,
            format,
            quality,
            flipHorizontal,
            flipVertical,
            cropTopPct,
            cropBottomPct,
            cropLeftPct,
            cropRightPct,
            zoom,
            panX,
            panY,
            rotateDeg,
            brightness,
            contrast,
            saturation,
            warmth,
            hueDeg,
            grayscalePct,
            vignettePct,
            watermarkText,
            watermarkPos,
            watermarkColor,
            watermarkSize,
            stripMetadata,
            privacyBlur,
            microTiltDeg,
            grainPct,
            frameBorderPct,
          });
        }
      })
      .catch(() => {
        if (active) setImgLoadFailed(true);
      });

    return () => {
      active = false;
    };
  }, [
    sourceUrl,
    resolutionId,
    aspect,
    fitMode,
    format,
    quality,
    flipHorizontal,
    flipVertical,
    cropTopPct,
    cropBottomPct,
    cropLeftPct,
    cropRightPct,
    zoom,
    panX,
    panY,
    rotateDeg,
    brightness,
    contrast,
    saturation,
    warmth,
    hueDeg,
    grayscalePct,
    vignettePct,
    watermarkText,
    watermarkPos,
    watermarkColor,
    watermarkSize,
    stripMetadata,
    privacyBlur,
    microTiltDeg,
    grainPct,
    frameBorderPct,
    compareOriginal,
  ]);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setResult(null);
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    setSourceName(file.name.replace(/\.[^.]+$/, ''));
  };

  const handleExport = async () => {
    setIsExporting(true);
    setResult(null);
    try {
      const exported = await exportProcessedPhoto(sourceUrl, {
        resolutionId,
        aspect,
        fitMode,
        format,
        quality,
        flipHorizontal,
        flipVertical,
        cropTopPct,
        cropBottomPct,
        cropLeftPct,
        cropRightPct,
        zoom,
        panX,
        panY,
        rotateDeg,
        brightness,
        contrast,
        saturation,
        warmth,
        hueDeg,
        grayscalePct,
        vignettePct,
        watermarkText,
        watermarkPos,
        watermarkColor,
        watermarkSize,
        stripMetadata,
        privacyBlur,
        microTiltDeg,
        grainPct,
        frameBorderPct,
      });
      const filename = buildClearFrameFilename(sourceName, resolutionId, exported.extension);
      setResult(exported);
      setSavedFilename(filename);
      if (autoSaveDownloads) {
        triggerAutoDownload(exported.url, filename);
      }
      onAddHistory({
        id: `${Date.now()}`,
        kind: 'photo',
        name: filename,
        spec: `${exported.width}×${exported.height} · ${exported.extension.toUpperCase()}`,
        sizeBytes: exported.sizeBytes,
        url: exported.url,
        blob: exported.blob,
        createdAt: new Date().toLocaleTimeString(),
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    setFlipHorizontal(false);
    setFlipVertical(false);
    setCropTopPct(0);
    setCropBottomPct(0);
    setCropLeftPct(0);
    setCropRightPct(0);
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
    setRotateDeg(0);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setWarmth(0);
    setHueDeg(0);
    setGrayscalePct(0);
    setVignettePct(0);
    setColorPreset('normal');
    setWatermarkText('');
    setWatermarkPos('br');
    setWatermarkColor('#FFFFFF');
    setWatermarkSize('md');
    setPrivacyBlur(DEFAULT_PRIVACY_BLUR);
    setShieldLevel('off');
    setMicroTiltDeg(0);
    setGrainPct(0);
    setFrameBorderPct(0);
  };

  const applyShieldPreset = (level: ShieldLevel) => {
    const p = PHOTO_SHIELD_PRESETS[level];
    setShieldLevel(level);
    setStripMetadata(p.stripMetadata);
    setFlipHorizontal(p.flipHorizontal);
    setCropTopPct(p.cropTopPct);
    setCropBottomPct(p.cropBottomPct);
    setCropLeftPct(p.cropLeftPct);
    setCropRightPct(p.cropRightPct);
    setZoom(p.zoom);
    setBrightness(p.brightness);
    setContrast(p.contrast);
    setSaturation(p.saturation);
    setWarmth(p.warmth);
    setHueDeg(p.hueDeg);
    setVignettePct(p.vignettePct);
    setMicroTiltDeg(p.microTiltDeg);
    setGrainPct(p.grainPct);
    setFrameBorderPct(p.frameBorderPct);
  };

  const applyColorPreset = (preset: ColorPreset) => {
    setColorPreset(preset.id);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturation(preset.saturation);
    setWarmth(preset.warmth);
    setHueDeg(preset.hueDeg);
    setGrayscalePct(preset.grayscalePct);
    setVignettePct(preset.vignettePct);
  };

  const activePreset = PHOTO_RESOLUTIONS.find((r) => r.id === resolutionId) ?? PHOTO_RESOLUTIONS[1];
  const targetPhotoDims = getPhotoTargetDimensions(resolutionId, aspect);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Canvas Stage */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl studio-surface border p-4 sm:p-5 space-y-4">
          {/* Quick Platform Frame Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <span className="text-xs font-medium text-[var(--text-muted)]">{t.platformPresets}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { label: 'YouTube 16:9', res: '1080p', asp: '16:9', fit: 'cover' },
                  { label: 'FB Square 1:1', res: 'square_hd', asp: 'preset', fit: 'contain-blur' },
                  { label: 'FB/IG 4:5', res: 'fb_ig_feed', asp: 'preset', fit: 'cover' },
                  { label: 'Reels/TikTok 9:16', res: 'portrait_reels', asp: 'preset', fit: 'contain-blur' },
                  { label: 'X / Twitter 16:9', res: 'x_post', asp: 'preset', fit: 'contain-black' },
                  { label: 'Cinema 21:9', res: '1080p', asp: '21:9', fit: 'cover' },
                ] as const
              ).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setResolutionId(p.res);
                    setAspect(p.asp);
                    setFitMode(p.fit);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--accent-border)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sample / Upload Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 overflow-x-auto">
              {SAMPLE_PHOTOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setSourceUrl(s.src);
                    setSourceName(`clearframe-${s.id}`);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    sourceUrl === s.src
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]'
                      : 'studio-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t.uploadPhoto}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
          </div>

          {/* Preview Frame */}
          <div className="relative rounded-xl studio-well border overflow-hidden flex items-center justify-center min-h-[280px] max-h-[460px] p-2">
            {imgLoadFailed ? (
              <div className="py-16 text-center space-y-2">
                <ImageIcon className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-muted)]">{sourceName}</p>
              </div>
            ) : compareOriginal ? (
              <img
                src={sourceUrl}
                alt={sourceName}
                referrerPolicy="no-referrer"
                className="max-h-[430px] w-auto object-contain rounded"
              />
            ) : (
              <canvas
                ref={previewCanvasRef}
                className="max-h-[430px] max-w-full w-auto h-auto object-contain rounded"
              />
            )}
          </div>

          {/* Preview Mode Toggle + Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-mono-tabular">
              {sourceDims && (
                <>
                  <span>
                    {lang === 'bn' ? 'মূল:' : 'Src:'} {sourceDims.w}×{sourceDims.h}
                  </span>
                  <span aria-hidden="true">→</span>
                </>
              )}
              <span className="text-[var(--accent-text)] font-medium">
                {targetPhotoDims.width}×{targetPhotoDims.height}
              </span>
              <span aria-hidden="true">·</span>
              <span>{stripMetadata ? 'EXIF Cleaned' : 'Standard'}</span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg studio-well border">
              <button
                type="button"
                onClick={() => setCompareOriginal(false)}
                className={`min-h-[32px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  !compareOriginal ? 'studio-elevated text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {t.processed}
              </button>
              <button
                type="button"
                onClick={() => setCompareOriginal(true)}
                className={`min-h-[32px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  compareOriginal ? 'studio-elevated text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {t.original}
              </button>
            </div>
          </div>

          {/* Download & Social Share Result */}
          {result && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-text)]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{lang === 'bn' ? 'ছবি এক্সপোর্ট প্রস্তুত' : 'Photo Export Ready'}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] font-mono-tabular">
                    {result.width}×{result.height} · {result.extension.toUpperCase()} · {formatBytes(result.sizeBytes)}
                  </p>
                  {autoSaveDownloads && savedFilename && (
                    <p className="text-[11px] text-[var(--accent-text)] font-mono-tabular truncate">
                      {t.savedToDownloadsNote} {savedFilename}
                    </p>
                  )}
                </div>
                <a
                  href={result.url}
                  download={savedFilename || `${sourceName}-${resolutionId}.${result.extension}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-sm whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{autoSaveDownloads ? t.downloadAgain : t.downloadFile}</span>
                </a>
              </div>
              <SocialSharePanel
                t={t}
                blob={result.blob}
                filename={savedFilename || `${sourceName}-${resolutionId}.${result.extension}`}
                title={sourceName}
              />
            </div>
          )}
        </div>
      </div>

      {/* Right Control Inspector */}
      <div className="lg:col-span-5 rounded-2xl studio-surface border p-5 space-y-6">
        {/* Photo Resolution Options */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.resolution}</label>
            <span className="text-xs font-mono-tabular text-[var(--accent-text)]">
              {targetPhotoDims.width}×{targetPhotoDims.height}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PHOTO_RESOLUTIONS.map((preset) => {
              const active = resolutionId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setResolutionId(preset.id);
                    setAspect('preset');
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                      : 'studio-well border text-[var(--text-secondary)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{preset.label}</div>
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">{preset.tag}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Platform Frame Aspect + Frame Fit + Format */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.aspectRatio}</label>
            <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1 p-1 rounded-xl studio-well border">
              {(
                [
                  { id: 'preset', label: t.aspectPresetAuto },
                  { id: '16:9', label: '16:9' },
                  { id: '9:16', label: '9:16' },
                  { id: '1:1', label: '1:1' },
                  { id: '4:5', label: '4:5' },
                  { id: '4:3', label: '4:3' },
                  { id: '21:9', label: '21:9' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAspect(a.id)}
                  className={`min-h-[34px] rounded-lg text-[11px] font-mono-tabular font-medium transition-colors cursor-pointer ${
                    aspect === a.id
                      ? 'studio-elevated text-[var(--accent-text)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.frameFitLabel}</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5 p-1 rounded-xl studio-well border">
              {(
                [
                  { id: 'cover', label: t.fitCover },
                  { id: 'contain-blur', label: t.fitBlur },
                  { id: 'contain-black', label: t.fitBlack },
                  { id: 'contain-white', label: t.fitWhite },
                  { id: 'stretch', label: t.fitStretch },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setFitMode(mode.id)}
                  className={`min-h-[34px] px-2 rounded-lg text-[11px] font-medium truncate cursor-pointer ${
                    fitMode === mode.id
                      ? 'studio-elevated text-[var(--accent-text)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.format}</label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl studio-well border">
              {(
                [
                  { id: 'image/jpeg', label: 'JPG' },
                  { id: 'image/png', label: 'PNG' },
                  { id: 'image/webp', label: 'WEBP' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={`min-h-[36px] rounded-lg text-xs font-mono-tabular font-semibold cursor-pointer ${
                    format === f.id
                      ? 'studio-elevated text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Remix & Color Grade */}
        <div className="space-y-4 pt-3 border-t border-[var(--border-subtle)]">
          <CopyrightShieldCard
            t={t}
            mode="photo"
            shieldLevel={shieldLevel}
            onSelectLevel={applyShieldPreset}
            assessment={assessPhotoShield({
              stripMetadata,
              flipHorizontal,
              flipVertical,
              zoom,
              cropTopPct,
              cropBottomPct,
              cropLeftPct,
              cropRightPct,
              brightness,
              contrast,
              saturation,
              hueDeg,
              microTiltDeg,
              grainPct,
              frameBorderPct,
            })}
            microTiltDeg={microTiltDeg}
            onChangeMicroTilt={(v) => {
              setMicroTiltDeg(v);
              setShieldLevel('off');
            }}
            grainPct={grainPct}
            onChangeGrain={(v) => {
              setGrainPct(v);
              setShieldLevel('off');
            }}
            frameBorderPct={frameBorderPct}
            onChangeFrameBorder={(v) => {
              setFrameBorderPct(v);
              setShieldLevel('off');
            }}
          />

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-primary)]">{t.transformations}</span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setStripMetadata((v) => !v)}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium cursor-pointer ${
                stripMetadata
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'studio-well border text-[var(--text-muted)]'
              }`}
            >
              <span className="truncate">{t.stripMetadata}</span>
              <Check className={`w-4 h-4 shrink-0 ${stripMetadata ? 'opacity-100' : 'opacity-20'}`} />
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFlipHorizontal((v) => !v)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium cursor-pointer ${
                  flipHorizontal
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                    : 'studio-well border text-[var(--text-secondary)]'
                }`}
              >
                <span className="truncate">{t.mirrorFlip}</span>
                <FlipHorizontal2 className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => setFlipVertical((v) => !v)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium cursor-pointer ${
                  flipVertical
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                    : 'studio-well border text-[var(--text-secondary)]'
                }`}
              >
                <span className="truncate">{t.flipVertical}</span>
                <FlipVertical2 className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--text-secondary)]">{t.quality}</span>
                <span className="font-mono-tabular text-[var(--text-muted)]">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.0}
                step={0.01}
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-3 rounded-xl studio-well border p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">{t.zoomCrop}</span>
                <button
                  type="button"
                  onClick={() => setRotateDeg((d) => ((d + 90) % 360) as 0 | 90 | 180 | 270)}
                  className="min-h-[32px] px-2.5 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{t.rotateBtn} ({rotateDeg}°)</span>
                </button>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-secondary)]">{t.zoomCrop}</span>
                  <span className="font-mono-tabular text-[var(--text-muted)]">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={1.8}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[var(--text-muted)]">{t.panX}</span>
                    <span className="font-mono-tabular text-[var(--text-secondary)]">{panX > 0 ? `+${panX}%` : `${panX}%`}</span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={1}
                    value={panX}
                    onChange={(e) => setPanX(parseInt(e.target.value, 10))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[var(--text-muted)]">{t.panY}</span>
                    <span className="font-mono-tabular text-[var(--text-secondary)]">{panY > 0 ? `+${panY}%` : `${panY}%`}</span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={1}
                    value={panY}
                    onChange={(e) => setPanY(parseInt(e.target.value, 10))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {/* Top / Bottom & Side Edge Crop */}
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                <div className="text-[11px] font-semibold text-[var(--text-primary)]">{t.edgeCropTitle}</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">{t.cropTop}</span>
                      <span className="font-mono-tabular text-[var(--text-secondary)]">{cropTopPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={cropTopPct}
                      onChange={(e) => setCropTopPct(parseInt(e.target.value, 10))}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">{t.cropBottom}</span>
                      <span className="font-mono-tabular text-[var(--text-secondary)]">{cropBottomPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={cropBottomPct}
                      onChange={(e) => setCropBottomPct(parseInt(e.target.value, 10))}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">{t.cropLeft}</span>
                      <span className="font-mono-tabular text-[var(--text-secondary)]">{cropLeftPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={cropLeftPct}
                      onChange={(e) => setCropLeftPct(parseInt(e.target.value, 10))}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">{t.cropRight}</span>
                      <span className="font-mono-tabular text-[var(--text-secondary)]">{cropRightPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={cropRightPct}
                      onChange={(e) => setCropRightPct(parseInt(e.target.value, 10))}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">{t.colorPresetsTitle}</span>
                <span className="text-[11px] font-mono-tabular text-[var(--accent-text)]">12</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {COLOR_PRESETS.map((preset) => {
                  const active = colorPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyColorPreset(preset)}
                      className={`min-h-[36px] px-2 py-1.5 rounded-xl border flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] font-semibold'
                          : 'studio-well border text-[var(--text-secondary)] hover:border-[var(--accent-border)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                        style={{ background: preset.swatch }}
                      />
                      <span className="truncate">{lang === 'bn' ? preset.labelBn : preset.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.brightness}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={120}
                  value={brightness}
                  onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.contrast}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={130}
                  value={contrast}
                  onChange={(e) => setContrast(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.saturation}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{saturation}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={140}
                  value={saturation}
                  onChange={(e) => setSaturation(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.warmth}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">
                    {warmth > 0 ? `+${warmth}` : warmth}
                  </span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={30}
                  step={1}
                  value={warmth}
                  onChange={(e) => setWarmth(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.hueShift}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{hueDeg}°</span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={hueDeg}
                  onChange={(e) => setHueDeg(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.vignette}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{vignettePct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={vignettePct}
                  onChange={(e) => setVignettePct(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[var(--text-secondary)]">{t.watermark}</label>
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder={t.watermarkPlaceholder}
              className="w-full min-h-[42px] px-3.5 rounded-xl studio-well border text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {watermarkText.trim().length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-5 gap-1 p-1 rounded-xl studio-well border">
                  {(
                    [
                      { id: 'tl', label: t.posTL },
                      { id: 'tr', label: t.posTR },
                      { id: 'center', label: t.posCenter },
                      { id: 'bl', label: t.posBL },
                      { id: 'br', label: t.posBR },
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setWatermarkPos(pos.id)}
                      className={`min-h-[32px] px-1 rounded-lg text-[10px] sm:text-[11px] font-medium truncate cursor-pointer ${
                        watermarkPos === pos.id
                          ? 'studio-elevated text-[var(--accent-text)] font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--text-muted)]">{t.textColorLabel}:</span>
                    {['#FFFFFF', '#FACC15', '#38BDF8', '#F472B6', '#34D399'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setWatermarkColor(hex)}
                        aria-label={`Text color ${hex}`}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                          watermarkColor === hex ? 'border-[var(--accent)] scale-110' : 'border-slate-500/40'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg studio-well border">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setWatermarkSize(sz)}
                        className={`min-h-[28px] px-2 rounded-md text-[11px] font-semibold uppercase cursor-pointer ${
                          watermarkSize === sz
                            ? 'studio-elevated text-[var(--accent-text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <PrivacyBlurControls t={t} value={privacyBlur} onChange={setPrivacyBlur} />

          <button
            type="button"
            onClick={() =>
              setAutoSaveDownloads((v) => {
                const next = !v;
                localStorage.setItem('clearframe-autosave', String(next));
                return next;
              })
            }
            className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium cursor-pointer ${
              autoSaveDownloads
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                : 'studio-well border text-[var(--text-muted)]'
            }`}
          >
            <span className="truncate">{t.autoSaveDownloads}</span>
            <Check className={`w-4 h-4 shrink-0 ${autoSaveDownloads ? 'opacity-100' : 'opacity-20'}`} />
          </button>
        </div>

        <button
          type="button"
          disabled={isExporting || imgLoadFailed}
          onClick={handleExport}
          className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-[var(--accent-fg)] font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <ImageIcon className="w-4 h-4" />
          <span>{isExporting ? t.processing : `${t.exportMedia} (${activePreset.label})`}</span>
        </button>
      </div>
    </div>
  );
};
