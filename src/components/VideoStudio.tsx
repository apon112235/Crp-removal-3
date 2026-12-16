import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Lang, Translations } from '../lib/i18n';
import { COLOR_PRESETS, type ColorPreset, type ColorPresetId } from '../lib/colorPresets';
import { DEFAULT_PRIVACY_BLUR, type PrivacyBlurConfig } from '../lib/privacyBlur';
import { buildClearFrameFilename, triggerAutoDownload } from '../lib/shareHelper';
import {
  VIDEO_RESOLUTIONS,
  createSampleVideoBlob,
  exportProcessedVideo,
  getTargetDimensions,
  type FrameFitMode,
  type VideoAspectId,
  type VideoExportResult,
  type VideoResolutionId,
} from '../lib/videoProcessor';
import {
  VIDEO_SHIELD_PRESETS,
  assessVideoShield,
  type ShieldLevel,
} from '../lib/copyrightShield';
import { PrivacyBlurControls } from './PrivacyBlurControls';
import { SocialSharePanel } from './SocialSharePanel';
import { CopyrightShieldCard } from './CopyrightShieldCard';
import { VoiceoverMusicPanel } from './VoiceoverMusicPanel';

export interface ExportHistoryEntry {
  id: string;
  kind: 'video' | 'photo' | 'audio';
  name: string;
  spec: string;
  sizeBytes: number;
  url: string;
  blob?: Blob;
  createdAt: string;
}

interface Props {
  t: Translations;
  lang: Lang;
  onAddHistory: (entry: ExportHistoryEntry) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const VideoStudio: React.FC<Props> = ({ t, lang, onAddHistory }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState<string>('video-clip');
  const [sourceMeta, setSourceMeta] = useState<{ w: number; h: number; dur: number; size: number } | null>(null);

  const [resolutionId, setResolutionId] = useState<VideoResolutionId>('1080p');
  const [aspect, setAspect] = useState<VideoAspectId>('16:9');
  const [fitMode, setFitMode] = useState<FrameFitMode>('cover');
  const [flipHorizontal, setFlipHorizontal] = useState(VIDEO_SHIELD_PRESETS.strong.flipHorizontal);
  const [flipVertical, setFlipVertical] = useState(false);
  const [cropTopPct, setCropTopPct] = useState(VIDEO_SHIELD_PRESETS.strong.cropTopPct);
  const [cropBottomPct, setCropBottomPct] = useState(VIDEO_SHIELD_PRESETS.strong.cropBottomPct);
  const [cropLeftPct, setCropLeftPct] = useState(VIDEO_SHIELD_PRESETS.strong.cropLeftPct);
  const [cropRightPct, setCropRightPct] = useState(VIDEO_SHIELD_PRESETS.strong.cropRightPct);
  const [zoom, setZoom] = useState(VIDEO_SHIELD_PRESETS.strong.zoom);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(0);
  const [trimStartSec, setTrimStartSec] = useState(0);
  const [trimEndSec, setTrimEndSec] = useState(0);
  const [speed, setSpeed] = useState(VIDEO_SHIELD_PRESETS.strong.speed);
  const [brightness, setBrightness] = useState(VIDEO_SHIELD_PRESETS.strong.brightness);
  const [contrast, setContrast] = useState(VIDEO_SHIELD_PRESETS.strong.contrast);
  const [saturation, setSaturation] = useState(VIDEO_SHIELD_PRESETS.strong.saturation);
  const [warmth, setWarmth] = useState(VIDEO_SHIELD_PRESETS.strong.warmth);
  const [hueDeg, setHueDeg] = useState(VIDEO_SHIELD_PRESETS.strong.hueDeg);
  const [grayscalePct, setGrayscalePct] = useState(0);
  const [vignettePct, setVignettePct] = useState(VIDEO_SHIELD_PRESETS.strong.vignettePct);
  const [colorPreset, setColorPreset] = useState<ColorPresetId>('normal');
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(false);
  const [originalVolumePct, setOriginalVolumePct] = useState(100);
  const [bgVolumePct, setBgVolumePct] = useState(70);
  const [replacementAudioFile, setReplacementAudioFile] = useState<File | null>(null);
  const [voiceoverFile, setVoiceoverFile] = useState<File | null>(null);
  const [voiceoverVolumePct, setVoiceoverVolumePct] = useState(120);
  const [watermarkText, setWatermarkText] = useState('');
  const [watermarkPos, setWatermarkPos] = useState<'br' | 'bl' | 'tr' | 'tl' | 'center'>('br');
  const [watermarkColor, setWatermarkColor] = useState('#FFFFFF');
  const [watermarkSize, setWatermarkSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [stripMetadata, setStripMetadata] = useState(true);
  const [privacyBlur, setPrivacyBlur] = useState<PrivacyBlurConfig>(DEFAULT_PRIVACY_BLUR);
  const [shieldLevel, setShieldLevel] = useState<ShieldLevel>('strong');
  const [microTiltDeg, setMicroTiltDeg] = useState(VIDEO_SHIELD_PRESETS.strong.microTiltDeg);
  const [grainPct, setGrainPct] = useState(VIDEO_SHIELD_PRESETS.strong.grainPct);
  const [frameBorderPct, setFrameBorderPct] = useState(VIDEO_SHIELD_PRESETS.strong.frameBorderPct);
  const [audioDspShift, setAudioDspShift] = useState(VIDEO_SHIELD_PRESETS.strong.audioDspShift);

  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<VideoExportResult | null>(null);
  const [savedFilename, setSavedFilename] = useState<string>('');
  const [autoSaveDownloads, setAutoSaveDownloads] = useState<boolean>(() => {
    const saved = localStorage.getItem('clearframe-autosave');
    return saved === null ? true : saved === 'true';
  });

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (previewVideoRef.current && !result) {
      previewVideoRef.current.muted = muteOriginalAudio;
      previewVideoRef.current.volume = Math.max(0, Math.min(1, originalVolumePct / 100));
    }
  }, [muteOriginalAudio, originalVolumePct, result, sourceUrl]);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  const handleVideoFile = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setErrorMsg(
        lang === 'bn'
          ? 'অনুগ্রহ করে একটি বৈধ ভিডিও ফাইল (MP4/WEBM/MOV) দিন।'
          : 'Please choose a valid video file.'
      );
      return;
    }
    setErrorMsg(null);
    setResult(null);
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    setSourceName(file.name.replace(/\.[^.]+$/, ''));

    const probe = document.createElement('video');
    probe.src = url;
    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) ? probe.duration : 0;
      setSourceMeta({
        w: probe.videoWidth,
        h: probe.videoHeight,
        dur,
        size: file.size,
      });
      setTrimStartSec(0);
      setTrimEndSec(Number(dur.toFixed(1)));
    };
  };

  const handleLoadSample = async () => {
    setIsGeneratingSample(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const blob = await createSampleVideoBlob();
      const url = URL.createObjectURL(blob);
      setSourceUrl(url);
      setSourceName('clearframe-sample-reel');
      setSourceMeta({ w: 1280, h: 720, dur: 4.2, size: blob.size });
      setTrimStartSec(0);
      setTrimEndSec(4.2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create sample clip');
    } finally {
      setIsGeneratingSample(false);
    }
  };

  const applyPlatformPreset = (
    platform: 'youtube' | 'shorts' | 'facebook' | 'feed45' | 'tiktok' | 'instagram' | 'x' | 'cinema'
  ) => {
    if (platform === 'youtube') {
      setAspect('16:9');
      setResolutionId('4k');
      setFitMode('cover');
    } else if (platform === 'shorts') {
      setAspect('9:16');
      setResolutionId('1080p');
      setFitMode('cover');
    } else if (platform === 'tiktok') {
      setAspect('9:16');
      setResolutionId('1080p');
      setFitMode('contain-blur');
    } else if (platform === 'instagram') {
      setAspect('9:16');
      setResolutionId('1280p');
      setFitMode('cover');
    } else if (platform === 'feed45') {
      setAspect('4:5');
      setResolutionId('1080p');
      setFitMode('cover');
    } else if (platform === 'x') {
      setAspect('16:9');
      setResolutionId('1080p');
      setFitMode('contain-black');
    } else if (platform === 'cinema') {
      setAspect('21:9');
      setResolutionId('1280p');
      setFitMode('cover');
    } else {
      setAspect('1:1');
      setResolutionId('1080p');
      setFitMode('contain-blur');
    }
  };

  const applyShieldPreset = (level: ShieldLevel) => {
    const p = VIDEO_SHIELD_PRESETS[level];
    setShieldLevel(level);
    setStripMetadata(p.stripMetadata);
    setFlipHorizontal(p.flipHorizontal);
    setCropTopPct(p.cropTopPct);
    setCropBottomPct(p.cropBottomPct);
    setCropLeftPct(p.cropLeftPct);
    setCropRightPct(p.cropRightPct);
    setZoom(p.zoom);
    setSpeed(p.speed);
    setBrightness(p.brightness);
    setContrast(p.contrast);
    setSaturation(p.saturation);
    setWarmth(p.warmth);
    setHueDeg(p.hueDeg);
    setVignettePct(p.vignettePct);
    setMicroTiltDeg(p.microTiltDeg);
    setGrainPct(p.grainPct);
    setFrameBorderPct(p.frameBorderPct);
    setAudioDspShift(p.audioDspShift);
  };

  const handleExport = async () => {
    if (!sourceUrl) return;
    setErrorMsg(null);
    setResult(null);
    setProgress(0);
    setIsProcessing(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await exportProcessedVideo(
        sourceUrl,
        {
          resolutionId,
          aspect,
          fitMode,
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
          trimStartSec,
          trimEndSec,
          speed,
          brightness,
          contrast,
          saturation,
          warmth,
          hueDeg,
          grayscalePct,
          vignettePct,
          muteOriginalAudio,
          originalVolumePct,
          bgVolumePct,
          watermarkText,
          watermarkPos,
          watermarkColor,
          watermarkSize,
          replacementAudioFile,
          voiceoverFile,
          voiceoverVolumePct,
          privacyBlur,
          microTiltDeg,
          grainPct,
          frameBorderPct,
          audioDspShift,
        },
        setProgress,
        controller.signal
      );
      const filename = buildClearFrameFilename(sourceName, resolutionId, res.extension);
      setResult(res);
      setSavedFilename(filename);
      if (autoSaveDownloads) {
        triggerAutoDownload(res.url, filename);
      }
      onAddHistory({
        id: `${Date.now()}`,
        kind: 'video',
        name: filename,
        spec: `${res.width}×${res.height} · ${res.extension.toUpperCase()}`,
        sizeBytes: res.sizeBytes,
        url: res.url,
        blob: res.blob,
        createdAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      if ((err as Error)?.message !== 'Processing cancelled') {
        setErrorMsg(err instanceof Error ? err.message : 'Video export failed');
      }
    } finally {
      setIsProcessing(false);
      abortRef.current = null;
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
    if (sourceMeta) {
      setTrimStartSec(0);
      setTrimEndSec(Number(sourceMeta.dur.toFixed(1)));
    }
    setSpeed(1.0);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setWarmth(0);
    setHueDeg(0);
    setGrayscalePct(0);
    setVignettePct(0);
    setColorPreset('normal');
    setMuteOriginalAudio(false);
    setOriginalVolumePct(100);
    setBgVolumePct(70);
    setReplacementAudioFile(null);
    setVoiceoverFile(null);
    setVoiceoverVolumePct(120);
    setWatermarkText('');
    setWatermarkPos('br');
    setWatermarkColor('#FFFFFF');
    setWatermarkSize('md');
    setPrivacyBlur(DEFAULT_PRIVACY_BLUR);
    setShieldLevel('off');
    setMicroTiltDeg(0);
    setGrainPct(0);
    setFrameBorderPct(0);
    setAudioDspShift(false);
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

  const handlePreviewTrim = () => {
    const el = previewVideoRef.current;
    if (!el || result) return;
    el.currentTime = trimStartSec;
    void el.play().catch(() => {});
  };

  const totalDur = sourceMeta?.dur ?? 0;
  const effectiveEnd = trimEndSec > trimStartSec + 0.1 ? trimEndSec : totalDur;
  const clipDuration = Math.max(0, effectiveEnd - trimStartSec);

  const targetDims = getTargetDimensions(resolutionId, aspect);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left / Main Preview Stage */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl studio-surface border p-4 sm:p-5">
          {/* Quick Platform Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
            <span className="text-xs font-medium text-[var(--text-muted)]">{t.platformPresets}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'youtube', label: 'YouTube 16:9' },
                  { id: 'shorts', label: 'Shorts 9:16' },
                  { id: 'facebook', label: 'Facebook 1:1' },
                  { id: 'feed45', label: 'FB/IG 4:5' },
                  { id: 'tiktok', label: 'TikTok 9:16' },
                  { id: 'instagram', label: 'Reels 9:16' },
                  { id: 'x', label: 'X / Twitter' },
                  { id: 'cinema', label: 'Cinema 21:9' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPlatformPreset(p.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg studio-elevated border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--accent-border)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Video Viewport */}
          {!sourceUrl ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleVideoFile(file);
              }}
              className="mt-4 rounded-xl border border-dashed border-[var(--border-dashed)] studio-well px-6 py-14 text-center flex flex-col items-center justify-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl studio-elevated flex items-center justify-center text-[var(--accent-text)]">
                <Film className="w-6 h-6" />
              </div>
              <div className="max-w-sm space-y-1.5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">{t.uploadVideo}</p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t.noFileVideo}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.uploadVideo}</span>
                </button>
                <button
                  type="button"
                  disabled={isGeneratingSample}
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl studio-elevated border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-4 h-4 text-[var(--accent-text)]" />
                  <span>{isGeneratingSample ? t.processing : t.sampleLoad}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="relative rounded-xl studio-well border overflow-hidden flex items-center justify-center min-h-[260px] max-h-[430px]">
                <video
                  ref={previewVideoRef}
                  src={result ? result.url : sourceUrl}
                  controls
                  playsInline
                  onTimeUpdate={() => {
                    const el = previewVideoRef.current;
                    if (!el || result || effectiveEnd <= 0) return;
                    if (el.currentTime >= effectiveEnd && !el.paused) {
                      el.pause();
                      el.currentTime = trimStartSec;
                    }
                  }}
                  style={
                    result
                      ? undefined
                      : {
                          clipPath: `inset(${cropTopPct}% ${cropRightPct}% ${cropBottomPct}% ${cropLeftPct}%)`,
                          transform: `translate(${panX * 0.35}%, ${panY * 0.35}%) scale(${(zoom * (1 + Math.abs(microTiltDeg) * 0.032)).toFixed(3)}) rotate(${rotateDeg + microTiltDeg}deg) scaleX(${flipHorizontal ? -1 : 1}) scaleY(${flipVertical ? -1 : 1})`,
                          filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${warmth > 0 ? warmth : 0}%) hue-rotate(${(warmth < 0 ? warmth : 0) + hueDeg}deg) grayscale(${grayscalePct}%)`,
                          boxShadow: frameBorderPct > 0 ? `inset 0 0 0 ${Math.round(frameBorderPct * 4)}px rgba(11,14,20,0.92)` : undefined,
                        }
                  }
                  className="max-h-[420px] w-auto object-contain transition-transform duration-150"
                />
                {!result && vignettePct > 0 && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${Math.min(0.85, vignettePct / 100)}) 100%)`,
                    }}
                  />
                )}
                {!result && privacyBlur.enabled && (
                  <div
                    className="pointer-events-none absolute rounded-lg border border-dashed border-[var(--accent)]"
                    style={{
                      left: `${privacyBlur.xPct}%`,
                      top: `${privacyBlur.yPct}%`,
                      width: `${privacyBlur.wPct}%`,
                      height: `${privacyBlur.hPct}%`,
                      backdropFilter: `blur(${Math.max(6, privacyBlur.strength * 2)}px)`,
                      backgroundColor:
                        privacyBlur.mode === 'pixelate'
                          ? 'rgba(15, 23, 42, 0.35)'
                          : 'rgba(15, 23, 42, 0.15)',
                    }}
                  />
                )}
                {!result && watermarkText.trim() && (
                  <div
                    style={{ color: watermarkColor }}
                    className={`pointer-events-none absolute font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] ${
                      watermarkSize === 'lg' ? 'text-lg' : watermarkSize === 'sm' ? 'text-xs' : 'text-sm'
                    } ${
                      watermarkPos === 'center'
                        ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center'
                        : watermarkPos === 'tl'
                          ? 'top-4 left-4'
                          : watermarkPos === 'tr'
                            ? 'top-4 right-4'
                            : watermarkPos === 'bl'
                              ? 'bottom-12 left-4'
                              : 'bottom-12 right-4'
                    }`}
                  >
                    {watermarkText}
                  </div>
                )}
              </div>

              {/* Unboxed Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                  <span className="text-[var(--text-primary)] font-medium truncate max-w-[180px]">
                    {sourceName}
                  </span>
                  {sourceMeta && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {sourceMeta.w}×{sourceMeta.h}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{sourceMeta.dur.toFixed(1)}s</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(sourceMeta.size)}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[36px] px-3 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'ভিডিও বদলান' : 'Replace Video'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleVideoFile(f);
              e.target.value = '';
            }}
          />

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-500">
              {errorMsg}
            </div>
          )}

          {/* Export Result Card */}
          {result && (
            <div className="mt-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-text)]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{lang === 'bn' ? 'ভিডিও এক্সপোর্ট সম্পন্ন' : 'Video Export Ready'}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] font-mono-tabular">
                    {result.width}×{result.height} · {result.extension.toUpperCase()} · {formatBytes(result.sizeBytes)} ·{' '}
                    {lang === 'bn' ? 'মেটাডেটা ক্লিনড' : 'Metadata Cleaned'}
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
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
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
        {/* Resolution Selector: 720p, 1080p, 1280p, 4K */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.resolution}</label>
            <span className="text-xs font-mono-tabular text-[var(--accent-text)]">
              {targetDims.width}×{targetDims.height}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
            {VIDEO_RESOLUTIONS.map((res) => {
              const active = resolutionId === res.id;
              return (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => setResolutionId(res.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                      : 'studio-well border text-[var(--text-secondary)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap">{res.label}</div>
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                    {res.baseWidth}×{res.baseHeight}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aspect Ratio & Fit Mode */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.aspectRatio}</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-1.5 p-1 rounded-xl studio-well border">
              {(['16:9', '9:16', '1:1', '4:5', '4:3', '21:9'] as VideoAspectId[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAspect(a)}
                  className={`min-h-[36px] rounded-lg text-xs font-mono-tabular font-medium transition-colors cursor-pointer ${
                    aspect === a
                      ? 'studio-elevated text-[var(--accent-text)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {a}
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
                  className={`min-h-[36px] px-2 rounded-lg text-[11px] font-medium transition-colors truncate cursor-pointer ${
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
        </div>

        {/* Remix & Clean Controls */}
        <div className="space-y-4 pt-3 border-t border-[var(--border-subtle)]">
          <CopyrightShieldCard
            t={t}
            mode="video"
            shieldLevel={shieldLevel}
            onSelectLevel={applyShieldPreset}
            assessment={assessVideoShield({
              stripMetadata,
              flipHorizontal,
              flipVertical,
              zoom,
              cropTopPct,
              cropBottomPct,
              cropLeftPct,
              cropRightPct,
              speed,
              brightness,
              contrast,
              saturation,
              hueDeg,
              microTiltDeg,
              grainPct,
              frameBorderPct,
              muteOriginalAudio,
              replacementAudioFile,
              voiceoverFile,
              audioDspShift,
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
            audioDspShift={audioDspShift}
            onToggleAudioDsp={() => setAudioDspShift((v) => !v)}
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

          {/* Toggle Row */}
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

          {/* Trim & Precision Crop Section */}
          <div className="space-y-3 rounded-xl studio-well border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Scissors className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>{t.editTrimCropTitle}</span>
              </span>
              <button
                type="button"
                onClick={() => setRotateDeg((d) => ((d + 90) % 360) as 0 | 90 | 180 | 270)}
                className="min-h-[32px] px-2.5 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>{t.rotateBtn} ({rotateDeg}°)</span>
              </button>
            </div>

            {sourceMeta && totalDur > 0.2 && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">{t.trimStart}</span>
                      <span className="font-mono-tabular text-[var(--text-primary)]">{trimStartSec.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, Number((effectiveEnd - 0.2).toFixed(1)))}
                      step={0.1}
                      value={trimStartSec}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setTrimStartSec(val);
                        if (previewVideoRef.current && !result) {
                          previewVideoRef.current.currentTime = val;
                        }
                      }}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">{t.trimEnd}</span>
                      <span className="font-mono-tabular text-[var(--text-primary)]">{effectiveEnd.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={Math.min(totalDur, Number((trimStartSec + 0.2).toFixed(1)))}
                      max={Number(totalDur.toFixed(1))}
                      step={0.1}
                      value={effectiveEnd}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setTrimEndSec(val);
                        if (previewVideoRef.current && !result) {
                          previewVideoRef.current.currentTime = Math.max(trimStartSec, val - 0.2);
                        }
                      }}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)] font-mono-tabular">
                    {t.trimDuration}: <strong className="text-[var(--accent-text)]">{clipDuration.toFixed(1)}s</strong> / {totalDur.toFixed(1)}s
                  </span>
                  <button
                    type="button"
                    onClick={handlePreviewTrim}
                    className="min-h-[30px] px-2.5 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-text)] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>{t.previewTrim}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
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
          </div>

          {/* 12 Color & Tone Presets + Sliders */}
          <div className="space-y-3">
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

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--text-secondary)]">{t.speed}</span>
                <span className="font-mono-tabular text-[var(--text-muted)]">{speed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.9}
                max={1.15}
                step={0.01}
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="w-full studio-slider"
              />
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
                  value={vignettePct}
                  onChange={(e) => setVignettePct(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>

          {/* Audio Track Controls */}
          <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--text-primary)]">{t.originalAudioLabel}</label>
                <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  {muteOriginalAudio ? t.audioMuted : t.audioUnmuted}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl studio-well border">
                <button
                  type="button"
                  onClick={() => setMuteOriginalAudio(false)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    !muteOriginalAudio
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>{t.audioUnmuted}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMuteOriginalAudio(true)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    muteOriginalAudio
                      ? 'bg-amber-500/20 text-amber-500 border border-amber-500/40'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <VolumeX className="w-4 h-4 shrink-0" />
                  <span>{t.audioMuted}</span>
                </button>
              </div>
            </div>

            {!muteOriginalAudio && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.originalVol}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{originalVolumePct}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={150}
                  step={5}
                  value={originalVolumePct}
                  onChange={(e) => setOriginalVolumePct(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
            )}

            <VoiceoverMusicPanel
              t={t}
              lang={lang}
              voiceoverFile={voiceoverFile}
              onChangeVoiceoverFile={setVoiceoverFile}
              voiceoverVolumePct={voiceoverVolumePct}
              onChangeVoiceoverVolume={setVoiceoverVolumePct}
              bgAudioFile={replacementAudioFile}
              onChangeBgAudioFile={setReplacementAudioFile}
              bgVolumePct={bgVolumePct}
              onChangeBgVolume={setBgVolumePct}
            />
          </div>

          {/* Channel Watermark & Corner */}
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

        {/* Export Action / Progress */}
        {isProcessing ? (
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--accent-text)] font-medium">{t.processing}</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">{progress}%</span>
            </div>
            <div className="h-2 rounded-full studio-well overflow-hidden border">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="w-full min-h-[44px] rounded-xl studio-elevated border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!sourceUrl}
            onClick={handleExport}
            className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-[var(--accent-fg)] font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Film className="w-4 h-4" />
            <span>
              {t.exportMedia} ({resolutionId.toUpperCase()})
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
