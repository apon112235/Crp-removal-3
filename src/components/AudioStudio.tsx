import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Music,
  Play,
  RotateCcw,
  Scissors,
  Upload,
} from 'lucide-react';
import {
  createSampleAudioBuffer,
  decodeAudioFile,
  exportProcessedAudio,
  type AudioExportResult,
  type AudioFrameFitMode,
  type AudioOutputFormat,
} from '../lib/audioEncoders';
import {
  AUDIO_SHIELD_PRESETS,
  assessAudioShield,
  type ShieldLevel,
} from '../lib/copyrightShield';
import type { Lang, Translations } from '../lib/i18n';
import { buildClearFrameFilename, triggerAutoDownload } from '../lib/shareHelper';
import { CopyrightShieldCard } from './CopyrightShieldCard';
import { SocialSharePanel } from './SocialSharePanel';
import { VoiceoverMusicPanel } from './VoiceoverMusicPanel';
import type { ExportHistoryEntry } from './VideoStudio';

interface Props {
  t: Translations;
  lang: Lang;
  onAddHistory: (entry: ExportHistoryEntry) => void;
}

const AUDIO_FORMATS: { id: AudioOutputFormat; label: string; desc: string }[] = [
  { id: 'mp3', label: 'MP3', desc: 'Universal Social' },
  { id: 'wav', label: 'WAV', desc: 'Uncompressed PCM' },
  { id: 'aac', label: 'AAC (.m4a)', desc: 'YouTube / Reels' },
  { id: 'flac', label: 'FLAC', desc: 'Lossless Studio' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AudioStudio: React.FC<Props> = ({ t, lang, onAddHistory }) => {
  const [sourceBuffer, setSourceBuffer] = useState<AudioBuffer | null>(null);
  const [sourceName, setSourceName] = useState<string>('audio-track');
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);

  const [format, setFormat] = useState<AudioOutputFormat>('mp3');
  const [bitrateKbps, setBitrateKbps] = useState<128 | 192 | 256 | 320>(320);
  const [playbackRate, setPlaybackRate] = useState(AUDIO_SHIELD_PRESETS.strong.playbackRate);
  const [bassGainDb, setBassGainDb] = useState(AUDIO_SHIELD_PRESETS.strong.bassGainDb);
  const [trebleGainDb, setTrebleGainDb] = useState(AUDIO_SHIELD_PRESETS.strong.trebleGainDb);
  const [eqPreset, setEqPreset] = useState<'flat' | 'voice' | 'bass' | 'bright'>('flat');
  const [stereoFitMode, setStereoFitMode] = useState<AudioFrameFitMode>('stereo-normal');
  const [trimStartSec, setTrimStartSec] = useState(0);
  const [trimEndSec, setTrimEndSec] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(0.5);
  const [fadeOutSec, setFadeOutSec] = useState(0.8);
  const [normalize, setNormalize] = useState(true);
  const [stripMetadata, setStripMetadata] = useState(true);
  const [shieldLevel, setShieldLevel] = useState<ShieldLevel>('strong');
  const [fingerprintShield, setFingerprintShield] = useState(AUDIO_SHIELD_PRESETS.strong.fingerprintShield);
  const [voiceoverFile, setVoiceoverFile] = useState<File | null>(null);
  const [voiceoverVolumePct, setVoiceoverVolumePct] = useState(120);
  const [bgMixFile, setBgMixFile] = useState<File | null>(null);
  const [bgMixBuffer, setBgMixBuffer] = useState<AudioBuffer | null>(null);
  const [bgMixVolumePct, setBgMixVolumePct] = useState(45);

  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AudioExportResult | null>(null);
  const [savedFilename, setSavedFilename] = useState<string>('');
  const [autoSaveDownloads, setAutoSaveDownloads] = useState<boolean>(() => {
    const saved = localStorage.getItem('clearframe-autosave');
    return saved === null ? true : saved === 'true';
  });

  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceBuffer || !waveformCanvasRef.current) return;
    const canvas = waveformCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(0, 0, w, h);

    const data = sourceBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / 120));
    const barW = w / 120;

    for (let i = 0; i < 120; i++) {
      let peak = 0;
      const start = i * step;
      for (let j = 0; j < step && start + j < data.length; j++) {
        const abs = Math.abs(data[start + j]);
        if (abs > peak) peak = abs;
      }
      const barH = Math.max(4, peak * (h * 0.82));
      const x = i * barW + 1;
      const y = (h - barH) / 2;
      ctx.fillStyle = i % 4 === 0 ? '#10B981' : '#334155';
      ctx.fillRect(x, y, Math.max(2, barW - 2), barH);
    }
  }, [sourceBuffer]);

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setResult(null);
    setIsLoading(true);
    try {
      const decoded = await decodeAudioFile(file);
      setSourceBuffer(decoded);
      setSourceName(file.name.replace(/\.[^.]+$/, ''));
      setTrimStartSec(0);
      setTrimEndSec(Number(decoded.duration.toFixed(1)));
      if (file.type.startsWith('audio/')) {
        setSourceUrl(URL.createObjectURL(file));
      } else {
        setSourceUrl(null);
      }
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'অডিও ডিকোড করা যায়নি। অনুগ্রহ করে MP3, WAV, M4A, OGG বা FLAC ফাইল ব্যবহার করুন।'
          : 'Could not decode audio stream. Please try MP3, WAV, M4A, OGG, or FLAC.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = async () => {
    setErrorMsg(null);
    setResult(null);
    setIsLoading(true);
    try {
      const buf = await createSampleAudioBuffer();
      setSourceBuffer(buf);
      setSourceName('clearframe-synth-beat');
      setTrimStartSec(0);
      setTrimEndSec(Number(buf.duration.toFixed(1)));
      setSourceUrl(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate sample track');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    if (!sourceBuffer) return;
    setErrorMsg(null);
    setResult(null);
    setIsExporting(true);
    try {
      const res = await exportProcessedAudio(sourceBuffer, {
        format,
        bitrateKbps,
        playbackRate,
        bassGainDb,
        trebleGainDb,
        normalize,
        stripMetadata,
        trimStartSec,
        trimEndSec,
        fadeInSec,
        fadeOutSec,
        fingerprintShield,
        stereoFitMode,
        bgMixBuffer,
        bgMixVolumePct,
      });
      const filename = buildClearFrameFilename(sourceName, format, res.extension);
      setResult(res);
      setSavedFilename(filename);
      if (autoSaveDownloads) {
        triggerAutoDownload(res.url, filename);
      }
      onAddHistory({
        id: `${Date.now()}`,
        kind: 'audio',
        name: filename,
        spec: `${res.codecLabel} · ${(res.sampleRate / 1000).toFixed(1)} kHz`,
        sizeBytes: res.sizeBytes,
        url: res.url,
        blob: res.blob,
        createdAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Audio export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    setPlaybackRate(1.0);
    setBassGainDb(0);
    setTrebleGainDb(0);
    setEqPreset('flat');
    setStereoFitMode('stereo-normal');
    setFadeInSec(0);
    setFadeOutSec(0);
    if (sourceBuffer) {
      setTrimStartSec(0);
      setTrimEndSec(Number(sourceBuffer.duration.toFixed(1)));
    }
    setNormalize(true);
    setStripMetadata(true);
    setShieldLevel('off');
    setFingerprintShield(false);
    setBgMixFile(null);
    setBgMixBuffer(null);
  };

  const handleVoiceoverInAudioStudio = async (file: File | null) => {
    setVoiceoverFile(file);
    if (file) {
      await handleFile(file);
    }
  };

  const handleBgMixFile = async (file: File | null) => {
    setBgMixFile(file);
    if (!file) {
      setBgMixBuffer(null);
      return;
    }
    try {
      const decoded = await decodeAudioFile(file);
      setBgMixBuffer(decoded);
    } catch {
      setBgMixBuffer(null);
    }
  };

  const applyShieldPreset = (level: ShieldLevel) => {
    const p = AUDIO_SHIELD_PRESETS[level];
    setShieldLevel(level);
    setStripMetadata(p.stripMetadata);
    setNormalize(p.normalize);
    setPlaybackRate(p.playbackRate);
    setBassGainDb(p.bassGainDb);
    setTrebleGainDb(p.trebleGainDb);
    setFingerprintShield(p.fingerprintShield);
  };

  const applyEqPreset = (preset: 'flat' | 'voice' | 'bass' | 'bright') => {
    setEqPreset(preset);
    if (preset === 'flat') {
      setBassGainDb(0);
      setTrebleGainDb(0);
    } else if (preset === 'voice') {
      setBassGainDb(-2);
      setTrebleGainDb(5);
      setNormalize(true);
    } else if (preset === 'bass') {
      setBassGainDb(8);
      setTrebleGainDb(1);
    } else {
      setBassGainDb(1);
      setTrebleGainDb(7);
    }
  };

  const applyAudioPlatformPreset = (
    platform: 'youtube' | 'reels' | 'tiktok' | 'facebook' | 'podcast' | 'x'
  ) => {
    if (platform === 'youtube') {
      setFormat('aac');
      setBitrateKbps(320);
      setNormalize(true);
      setStereoFitMode('stereo-wide');
      applyEqPreset('bright');
    } else if (platform === 'reels') {
      setFormat('aac');
      setBitrateKbps(256);
      setNormalize(true);
      setStereoFitMode('stereo-wide');
      applyEqPreset('bass');
    } else if (platform === 'tiktok') {
      setFormat('mp3');
      setBitrateKbps(320);
      setNormalize(true);
      setStereoFitMode('loop-ready');
      applyEqPreset('bright');
    } else if (platform === 'facebook') {
      setFormat('mp3');
      setBitrateKbps(256);
      setNormalize(true);
      setStereoFitMode('stereo-normal');
      applyEqPreset('voice');
    } else if (platform === 'podcast') {
      setFormat('flac');
      setNormalize(true);
      setStereoFitMode('mono-focus');
      applyEqPreset('voice');
    } else {
      setFormat('mp3');
      setBitrateKbps(192);
      setNormalize(true);
      setStereoFitMode('lofi-warm');
      applyEqPreset('flat');
    }
  };

  const totalAudioDur = sourceBuffer ? sourceBuffer.duration : 0;
  const effectiveAudioEnd = trimEndSec > trimStartSec + 0.1 ? trimEndSec : totalAudioDur;
  const clippedAudioDur = Math.max(0, effectiveAudioEnd - trimStartSec);

  const isLossless = format === 'wav' || format === 'flac';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Waveform & Player Stage */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl studio-surface border p-4 sm:p-5 space-y-4">
          {/* Quick Platform Bar for Audio */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <span className="text-xs font-medium text-[var(--text-muted)]">{t.platformPresets}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'youtube', label: 'YouTube AAC' },
                  { id: 'reels', label: 'Reels / IG' },
                  { id: 'tiktok', label: 'TikTok Loop' },
                  { id: 'facebook', label: 'Facebook' },
                  { id: 'podcast', label: 'Podcast FLAC' },
                  { id: 'x', label: 'X / WhatsApp' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyAudioPlatformPreset(p.id)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--accent-border)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          {!sourceBuffer ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
              className="rounded-xl border border-dashed border-[var(--border-dashed)] studio-well px-6 py-14 text-center flex flex-col items-center justify-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl studio-elevated flex items-center justify-center text-[var(--accent-text)]">
                <Music className="w-6 h-6" />
              </div>
              <div className="max-w-sm space-y-1.5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">{t.uploadAudio}</p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t.noFileAudio}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isLoading ? t.processing : t.uploadAudio}</span>
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl studio-elevated text-[var(--text-primary)] font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer border border-[var(--border-subtle)]"
                >
                  <Play className="w-4 h-4 text-[var(--accent-text)]" />
                  <span>{t.sampleLoad}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl studio-well border p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)] truncate max-w-[240px]">
                    {sourceName}
                  </span>
                  <div className="flex items-center gap-2 text-[var(--text-muted)] font-mono-tabular">
                    <span>{sourceBuffer.duration.toFixed(1)}s</span>
                    <span aria-hidden="true">·</span>
                    <span>{(sourceBuffer.sampleRate / 1000).toFixed(1)} kHz</span>
                    <span aria-hidden="true">·</span>
                    <span>{sourceBuffer.numberOfChannels === 1 ? 'Mono' : 'Stereo'}</span>
                  </div>
                </div>

                <canvas
                  ref={waveformCanvasRef}
                  width={680}
                  height={140}
                  className="w-full h-32 rounded-lg"
                />

                {sourceUrl && !result && (
                  <audio controls src={sourceUrl} className="w-full h-10" />
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-3.5 rounded-lg studio-elevated border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {lang === 'bn' ? 'অডিও ফাইল বদলান' : 'Replace Audio'}
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = '';
            }}
          />

          {errorMsg && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-500">
              {errorMsg}
            </div>
          )}

          {result && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-text)]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{lang === 'bn' ? 'অডিও এক্সপোর্ট প্রস্তুত' : 'Audio Export Ready'}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] font-mono-tabular">
                    {result.codecLabel} · {result.durationSec.toFixed(1)}s · {formatBytes(result.sizeBytes)}
                  </p>
                  {autoSaveDownloads && savedFilename && (
                    <p className="text-[11px] text-[var(--accent-text)] font-mono-tabular truncate">
                      {t.savedToDownloadsNote} {savedFilename}
                    </p>
                  )}
                </div>
                <a
                  href={result.url}
                  download={savedFilename || `${sourceName}-clean.${result.extension}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-sm whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{autoSaveDownloads ? t.downloadAgain : t.downloadFile}</span>
                </a>
              </div>
              <audio controls src={result.url} className="w-full h-10" />
              <SocialSharePanel
                t={t}
                blob={result.blob}
                filename={savedFilename || `${sourceName}-clean.${result.extension}`}
                title={sourceName}
              />
            </div>
          )}
        </div>
      </div>

      {/* Right Control Inspector */}
      <div className="lg:col-span-5 rounded-2xl studio-surface border p-5 space-y-6">
        {/* Format Selector: MP3, WAV, AAC, FLAC */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-[var(--text-primary)]">{t.format}</label>
          <div className="grid grid-cols-2 gap-2">
            {AUDIO_FORMATS.map((item) => {
              const active = format === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFormat(item.id)}
                  className={`min-h-[48px] px-3.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                      : 'studio-well border text-[var(--text-secondary)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <div className="text-xs font-bold font-mono-tabular">{item.label}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{item.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio Frame Fit Mode */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--text-primary)]">{t.audioFitTitle}</label>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5 p-1 rounded-xl studio-well border">
            {(
              [
                { id: 'stereo-normal', label: t.audioFitNormal },
                { id: 'stereo-wide', label: t.audioFitWide },
                { id: 'mono-focus', label: t.audioFitMono },
                { id: 'lofi-warm', label: t.audioFitWarm },
                { id: 'loop-ready', label: t.audioFitLoop },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setStereoFitMode(mode.id)}
                className={`min-h-[34px] px-2 rounded-lg text-[11px] font-medium truncate cursor-pointer ${
                  stereoFitMode === mode.id
                    ? 'studio-elevated text-[var(--accent-text)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bitrate Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--text-primary)]">{t.audioBitrate}</label>
            <span className="text-xs font-mono-tabular text-[var(--accent-text)]">
              {isLossless ? '16-bit Lossless' : `${bitrateKbps} kbps`}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl studio-well border">
            {([128, 192, 256, 320] as const).map((rate) => (
              <button
                key={rate}
                type="button"
                disabled={isLossless}
                onClick={() => setBitrateKbps(rate)}
                className={`min-h-[38px] rounded-lg text-xs font-mono-tabular font-medium cursor-pointer disabled:opacity-40 ${
                  !isLossless && bitrateKbps === rate
                    ? 'studio-elevated text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {rate}k
              </button>
            ))}
          </div>
        </div>

        {/* Audio DSP Controls */}
        <div className="space-y-4 pt-3 border-t border-[var(--border-subtle)]">
          <CopyrightShieldCard
            t={t}
            mode="audio"
            shieldLevel={shieldLevel}
            onSelectLevel={applyShieldPreset}
            assessment={assessAudioShield({
              stripMetadata,
              normalize,
              playbackRate,
              bassGainDb,
              trebleGainDb,
              fingerprintShield,
            })}
            audioDspShift={fingerprintShield}
            onToggleAudioDsp={() => setFingerprintShield((v) => !v)}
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

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setStripMetadata((v) => !v)}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs font-medium cursor-pointer ${
                stripMetadata
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'studio-well border text-[var(--text-muted)]'
              }`}
            >
              <span>{t.stripMetadata}</span>
              <Check className={`w-4 h-4 ${stripMetadata ? 'opacity-100' : 'opacity-20'}`} />
            </button>

            <button
              type="button"
              onClick={() => setNormalize((v) => !v)}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs font-medium cursor-pointer ${
                normalize
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'studio-well border text-[var(--text-muted)]'
              }`}
            >
              <span>{t.audioNormalize}</span>
              <Check className={`w-4 h-4 ${normalize ? 'opacity-100' : 'opacity-20'}`} />
            </button>
          </div>

          {/* Audio Trim & Smooth Fade In/Out */}
          <div className="space-y-3 rounded-xl studio-well border p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Scissors className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>{t.audioTrimTitle}</span>
              </span>
              {sourceBuffer && (
                <span className="text-[11px] font-mono-tabular text-[var(--accent-text)]">
                  {clippedAudioDur.toFixed(1)}s / {totalAudioDur.toFixed(1)}s
                </span>
              )}
            </div>

            {sourceBuffer && totalAudioDur > 0.2 && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[var(--text-muted)]">{t.trimStart}</span>
                    <span className="font-mono-tabular text-[var(--text-secondary)]">{trimStartSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, Number((effectiveAudioEnd - 0.2).toFixed(1)))}
                    step={0.1}
                    value={trimStartSec}
                    onChange={(e) => setTrimStartSec(parseFloat(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[var(--text-muted)]">{t.trimEnd}</span>
                    <span className="font-mono-tabular text-[var(--text-secondary)]">{effectiveAudioEnd.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={Math.min(totalAudioDur, Number((trimStartSec + 0.2).toFixed(1)))}
                    max={Number(totalAudioDur.toFixed(1))}
                    step={0.1}
                    value={effectiveAudioEnd}
                    onChange={(e) => setTrimEndSec(parseFloat(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.fadeIn}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{fadeInSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.1}
                  value={fadeInSec}
                  onChange={(e) => setFadeInSec(parseFloat(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.fadeOut}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{fadeOutSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.1}
                  value={fadeOutSec}
                  onChange={(e) => setFadeOutSec(parseFloat(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">{t.audioEqPresets}</span>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl studio-well border">
                {(
                  [
                    { id: 'flat', label: t.eqFlat },
                    { id: 'voice', label: t.eqVoice },
                    { id: 'bass', label: t.eqBass },
                    { id: 'bright', label: t.eqBright },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyEqPreset(preset.id)}
                    className={`min-h-[34px] px-1 rounded-lg text-[11px] font-medium truncate transition-colors cursor-pointer ${
                      eqPreset === preset.id
                        ? 'studio-elevated text-[var(--accent-text)] font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--text-secondary)]">{t.audioPitchSpeed}</span>
                <span className="font-mono-tabular text-[var(--text-muted)]">{playbackRate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.85}
                max={1.15}
                step={0.01}
                value={playbackRate}
                onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--text-secondary)]">{t.audioBass}</span>
                <span className="font-mono-tabular text-[var(--text-muted)]">
                  {bassGainDb > 0 ? `+${bassGainDb} dB` : `${bassGainDb} dB`}
                </span>
              </div>
              <input
                type="range"
                min={-6}
                max={10}
                step={1}
                value={bassGainDb}
                onChange={(e) => setBassGainDb(parseInt(e.target.value, 10))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--text-secondary)]">{t.audioTreble}</span>
                <span className="font-mono-tabular text-[var(--text-muted)]">
                  {trebleGainDb > 0 ? `+${trebleGainDb} dB` : `${trebleGainDb} dB`}
                </span>
              </div>
              <input
                type="range"
                min={-6}
                max={10}
                step={1}
                value={trebleGainDb}
                onChange={(e) => setTrebleGainDb(parseInt(e.target.value, 10))}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <VoiceoverMusicPanel
            t={t}
            lang={lang}
            voiceoverFile={voiceoverFile}
            onChangeVoiceoverFile={(f) => void handleVoiceoverInAudioStudio(f)}
            voiceoverVolumePct={voiceoverVolumePct}
            onChangeVoiceoverVolume={setVoiceoverVolumePct}
            bgAudioFile={bgMixFile}
            onChangeBgAudioFile={(f) => void handleBgMixFile(f)}
            bgVolumePct={bgMixVolumePct}
            onChangeBgVolume={setBgMixVolumePct}
          />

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
          disabled={!sourceBuffer || isExporting}
          onClick={handleExport}
          className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-[var(--accent-fg)] font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Music className="w-4 h-4" />
          <span>
            {isExporting ? t.processing : `${t.exportMedia} (${format.toUpperCase()})`}
          </span>
        </button>
      </div>
    </div>
  );
};
