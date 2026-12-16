import React from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import type { ShieldAssessment, ShieldLevel } from '../lib/copyrightShield';
import type { Translations } from '../lib/i18n';

interface Props {
  t: Translations;
  mode: 'video' | 'photo' | 'audio';
  shieldLevel: ShieldLevel;
  onSelectLevel: (level: ShieldLevel) => void;
  assessment: ShieldAssessment;
  microTiltDeg?: number;
  onChangeMicroTilt?: (val: number) => void;
  grainPct?: number;
  onChangeGrain?: (val: number) => void;
  frameBorderPct?: number;
  onChangeFrameBorder?: (val: number) => void;
  audioDspShift?: boolean;
  onToggleAudioDsp?: () => void;
}

export const CopyrightShieldCard: React.FC<Props> = ({
  t,
  mode,
  shieldLevel,
  onSelectLevel,
  assessment,
  microTiltDeg = 0,
  onChangeMicroTilt,
  grainPct = 0,
  onChangeGrain,
  frameBorderPct = 0,
  onChangeFrameBorder,
  audioDspShift = false,
  onToggleAudioDsp,
}) => {
  const levels: { id: ShieldLevel; label: string }[] = [
    { id: 'off', label: t.shieldOff },
    { id: 'standard', label: t.shieldStandard },
    { id: 'strong', label: t.shieldStrong },
  ];

  const checks: { label: string; active: boolean }[] = [
    { label: t.shieldMetaBadge, active: assessment.metadataClean },
    ...(mode !== 'audio'
      ? [
          { label: t.shieldFrameBadge, active: assessment.framingChanged },
          { label: t.shieldVisualBadge, active: assessment.visualHashBreak },
        ]
      : []),
    ...(mode !== 'photo' ? [{ label: t.shieldAudioBadge, active: assessment.audioHashBreak }] : []),
  ];

  return (
    <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text-primary)]">{t.shieldTitle}</div>
            <p className="text-[11px] text-[var(--text-muted)] leading-snug mt-0.5">{t.shieldSubtitle}</p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs font-bold font-mono-tabular text-[var(--accent-text)]">
            {assessment.scorePct}%
          </div>
          <div className="text-[10px] text-[var(--text-muted)] whitespace-nowrap">{t.shieldScoreLabel}</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full studio-well overflow-hidden border">
        <div
          className="h-full bg-[var(--accent)] transition-all duration-200"
          style={{ width: `${assessment.scorePct}%` }}
        />
      </div>

      {/* 3 Shield Presets */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl studio-well border">
        {levels.map((lvl) => (
          <button
            key={lvl.id}
            type="button"
            onClick={() => onSelectLevel(lvl.id)}
            className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer truncate ${
              shieldLevel === lvl.id
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {lvl.label}
          </button>
        ))}
      </div>

      {/* Active Protection Indicators */}
      <div className="grid grid-cols-2 gap-1.5">
        {checks.map((item) => (
          <div
            key={item.label}
            className={`px-2 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 truncate ${
              item.active
                ? 'studio-elevated border-[var(--accent-border)] text-[var(--text-primary)]'
                : 'studio-well border text-[var(--text-muted)] opacity-70'
            }`}
          >
            <Check
              className={`w-3.5 h-3.5 shrink-0 ${
                item.active ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)] opacity-40'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Fine-tune Sliders for Visual/Audio Fingerprint Perturbation */}
      {mode !== 'audio' && onChangeMicroTilt && onChangeGrain && onChangeFrameBorder && (
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-[var(--text-muted)] truncate">{t.microTiltLabel}</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">{microTiltDeg.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              min={-2}
              max={2}
              step={0.1}
              value={microTiltDeg}
              onChange={(e) => onChangeMicroTilt(parseFloat(e.target.value))}
              className="w-full studio-slider"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-[var(--text-muted)] truncate">{t.grainLabel}</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">{grainPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={1}
              value={grainPct}
              onChange={(e) => onChangeGrain(parseInt(e.target.value, 10))}
              className="w-full studio-slider"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-[var(--text-muted)] truncate">{t.frameBorderLabel}</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">{frameBorderPct.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.5}
              value={frameBorderPct}
              onChange={(e) => onChangeFrameBorder(parseFloat(e.target.value))}
              className="w-full studio-slider"
            />
          </div>
        </div>
      )}

      {mode !== 'photo' && onToggleAudioDsp && (
        <button
          type="button"
          onClick={onToggleAudioDsp}
          className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] font-medium cursor-pointer ${
            audioDspShift
              ? 'studio-elevated border-[var(--accent-border)] text-[var(--accent-text)]'
              : 'studio-well border text-[var(--text-muted)]'
          }`}
        >
          <span className="truncate">{t.audioDspLabel}</span>
          <Check className={`w-3.5 h-3.5 shrink-0 ${audioDspShift ? 'opacity-100' : 'opacity-20'}`} />
        </button>
      )}

      <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">{t.shieldGuidance}</p>
    </div>
  );
};
