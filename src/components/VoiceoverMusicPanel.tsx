import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Headphones,
  Mic,
  Music,
  Pause,
  Play,
  RefreshCw,
  Square,
  Upload,
  X,
} from 'lucide-react';
import type { Lang, Translations } from '../lib/i18n';
import {
  enumerateStudioDevices,
  formatDeviceLabel,
  pickPreferredHeadsetMicId,
} from '../lib/mediaDevicesHelper';
import {
  ROYALTY_FREE_TRACKS,
  generateRoyaltyFreeTrackFile,
  pickVoiceoverRecorderMime,
  type RoyaltyTrackId,
} from '../lib/voiceAndMusic';

interface Props {
  t: Translations;
  lang: Lang;
  voiceoverFile: File | null;
  onChangeVoiceoverFile: (file: File | null) => void;
  voiceoverVolumePct: number;
  onChangeVoiceoverVolume: (pct: number) => void;
  bgAudioFile: File | null;
  onChangeBgAudioFile: (file: File | null) => void;
  bgVolumePct: number;
  onChangeBgVolume: (pct: number) => void;
  showVoiceoverSection?: boolean;
}

export const VoiceoverMusicPanel: React.FC<Props> = ({
  t,
  lang,
  voiceoverFile,
  onChangeVoiceoverFile,
  voiceoverVolumePct,
  onChangeVoiceoverVolume,
  bgAudioFile,
  onChangeBgAudioFile,
  bgVolumePct,
  onChangeBgVolume,
  showVoiceoverSection = true,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<RoyaltyTrackId | null>(null);
  const [previewingId, setPreviewingId] = useState<RoyaltyTrackId | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<RoyaltyTrackId | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const meterRafRef = useRef<number>(0);
  const meterAudioCtxRef = useRef<AudioContext | null>(null);
  const voInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const refreshAudioDevices = useCallback(async () => {
    try {
      const { audioInputs: inputs } = await enumerateStudioDevices();
      setAudioInputs(inputs);
      setSelectedMicId((prev) => {
        if (prev && inputs.some((d) => d.deviceId === prev)) return prev;
        return pickPreferredHeadsetMicId(inputs);
      });
    } catch {
      // ignore unsupported environments
    }
  }, []);

  useEffect(() => {
    void refreshAudioDevices();
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.addEventListener) return;
    const onChange = () => void refreshAudioDevices();
    mediaDevices.addEventListener('devicechange', onChange);
    return () => mediaDevices.removeEventListener('devicechange', onChange);
  }, [refreshAudioDevices]);

  useEffect(() => {
    if (!voiceoverFile) {
      setVoicePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(voiceoverFile);
    setVoicePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [voiceoverFile]);

  const stopMeter = () => {
    if (meterRafRef.current) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = 0;
    }
    setMicLevel(0);
    if (meterAudioCtxRef.current) {
      void meterAudioCtxRef.current.close().catch(() => {});
      meterAudioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      stopMeter();
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError(t.micPermissionError);
      return;
    }
    try {
      let stream: MediaStream;
      const baseAudioOpts: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      };
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: selectedMicId
            ? { ...baseAudioOpts, deviceId: { ideal: selectedMicId } }
            : baseAudioOpts,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      streamRef.current = stream;

      // Refresh device labels now that permission was granted (reveals Bluetooth/Headset names)
      void refreshAudioDevices();

      // Start live audio level meter
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const mCtx = new AudioCtx();
        meterAudioCtxRef.current = mCtx;
        const src = mCtx.createMediaStreamSource(stream);
        const analyser = mCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 95) * 100)));
          meterRafRef.current = requestAnimationFrame(tickMeter);
        };
        meterRafRef.current = requestAnimationFrame(tickMeter);
      } catch {
        // meter is optional
      }

      const mime = pickVoiceoverRecorderMime();
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stopMeter();
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const blobType = recorder.mimeType || 'audio/webm';
        const ext = blobType.includes('mp4') ? 'm4a' : blobType.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunks, { type: blobType });
        const recordedFile = new File([blob], `ClearFrame_Voiceover_${Date.now()}.${ext}`, {
          type: blobType,
        });
        onChangeVoiceoverFile(recordedFile);
        setIsRecording(false);
      };

      setRecordSec(0);
      setIsRecording(true);
      recorder.start(250);
      timerRef.current = window.setInterval(() => {
        setRecordSec((s) => s + 1);
      }, 1000);
    } catch {
      stopMeter();
      setMicError(t.micPermissionError);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const togglePreviewTrack = async (trackId: RoyaltyTrackId) => {
    if (previewingId === trackId && previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setPreviewingId(null);
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }

    setLoadingTrackId(trackId);
    try {
      const file = await generateRoyaltyFreeTrackFile(trackId);
      const url = URL.createObjectURL(file);
      const audio = new Audio(url);
      audio.loop = true;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setPreviewingId(null);
      };
      previewAudioRef.current = audio;
      setPreviewingId(trackId);
      await audio.play();
    } finally {
      setLoadingTrackId(null);
    }
  };

  const selectRoyaltyTrack = async (trackId: RoyaltyTrackId) => {
    if (activeTrackId === trackId && bgAudioFile) {
      setActiveTrackId(null);
      onChangeBgAudioFile(null);
      return;
    }
    setLoadingTrackId(trackId);
    try {
      const file = await generateRoyaltyFreeTrackFile(trackId);
      setActiveTrackId(trackId);
      onChangeBgAudioFile(file);
    } finally {
      setLoadingTrackId(null);
    }
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="space-y-4">
      {/* Own Voiceover Recorder / Headphone & Bluetooth Mic Selector */}
      {showVoiceoverSection && (
        <div className="rounded-xl studio-well border p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Headphones className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              <span>{t.voiceoverSectionTitle}</span>
            </span>
            {isRecording && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-red-500 font-semibold">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                {formatTimer(recordSec)}
              </span>
            )}
          </div>

          {/* Headphone / Bluetooth / Headset Mic Picker */}
          {audioInputs.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] text-[var(--text-muted)]">{t.micDeviceLabel}</label>
                <button
                  type="button"
                  onClick={() => void refreshAudioDevices()}
                  className="inline-flex items-center gap-1 text-[10px] text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{t.refreshDevices}</span>
                </button>
              </div>
              <select
                value={selectedMicId}
                disabled={isRecording}
                onChange={(e) => setSelectedMicId(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg studio-surface border text-[11px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
              >
                {audioInputs.map((dev, idx) => (
                  <option key={dev.deviceId || `mic-${idx}`} value={dev.deviceId}>
                    {formatDeviceLabel(dev, idx, 'audio', lang)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {isRecording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="min-h-[40px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t.stopRecording}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="min-h-[40px] px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{t.recordVoiceover}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => voInputRef.current?.click()}
              className="min-h-[40px] px-3 rounded-xl studio-elevated border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              <span className="truncate">{t.uploadVoiceover}</span>
            </button>
            <input
              ref={voInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onChangeVoiceoverFile(f);
                e.target.value = '';
              }}
            />
          </div>

          {/* Live Mic Level Bar while recording */}
          {isRecording && (
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>{t.liveMicLevel}</span>
                <span className="font-mono-tabular">{micLevel}%</span>
              </div>
              <div className="h-1.5 rounded-full studio-surface overflow-hidden border">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>
          )}

          {micError && <p className="text-[11px] text-red-500 leading-snug">{micError}</p>}

          {voiceoverFile && voicePreviewUrl && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[var(--accent-text)] font-medium truncate">{voiceoverFile.name}</span>
                <button
                  type="button"
                  onClick={() => onChangeVoiceoverFile(null)}
                  className="p-1 rounded-md studio-elevated text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                  aria-label="Remove voiceover"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <audio controls src={voicePreviewUrl} className="w-full h-9" />
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">{t.voiceoverVol}</span>
                  <span className="font-mono-tabular text-[var(--text-secondary)]">{voiceoverVolumePct}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={160}
                  step={5}
                  value={voiceoverVolumePct}
                  onChange={(e) => onChangeVoiceoverVolume(parseInt(e.target.value, 10))}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Built-in Royalty-Free Audio Library + Custom Upload */}
      <div className="rounded-xl studio-well border p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Music className="w-3.5 h-3.5 text-[var(--accent-text)]" />
            <span>{t.royaltyLibraryTitle}</span>
          </span>
          <button
            type="button"
            onClick={() => bgInputRef.current?.click()}
            className="min-h-[30px] px-2.5 rounded-lg studio-elevated border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3 h-3 text-[var(--accent-text)]" />
            <span>{t.uploadCustomMusic}</span>
          </button>
          <input
            ref={bgInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setActiveTrackId(null);
                onChangeBgAudioFile(f);
              }
              e.target.value = '';
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {ROYALTY_FREE_TRACKS.map((track) => {
            const isSelected = activeTrackId === track.id && Boolean(bgAudioFile);
            const isPlaying = previewingId === track.id;
            const isBusy = loadingTrackId === track.id;
            return (
              <div
                key={track.id}
                className={`rounded-xl border p-2 flex items-center justify-between gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                    : 'studio-surface border-[var(--border-subtle)]'
                }`}
              >
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void selectRoyaltyTrack(track.id)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate flex items-center gap-1">
                    {isSelected && <Check className="w-3 h-3 text-[var(--accent-text)] shrink-0" />}
                    <span className="truncate">{lang === 'bn' ? track.labelBn : track.labelEn}</span>
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">
                    {lang === 'bn' ? track.moodBn : track.moodEn} · {track.bpm} BPM
                  </div>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void togglePreviewTrack(track.id)}
                  aria-label={isPlaying ? 'Stop preview' : 'Preview track'}
                  className="w-7 h-7 rounded-lg studio-elevated border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-text)] shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>

        {bgAudioFile && (
          <div className="space-y-1.5 pt-1 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--accent-text)] font-medium truncate">
                {t.musicSelected}: {bgAudioFile.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveTrackId(null);
                  onChangeBgAudioFile(null);
                }}
                className="p-1 rounded-md studio-elevated text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                aria-label="Remove background music"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[var(--text-muted)]">{t.bgMixVol}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">{bgVolumePct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={150}
                step={5}
                value={bgVolumePct}
                onChange={(e) => onChangeBgVolume(parseInt(e.target.value, 10))}
                className="w-full studio-slider"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
