import React from 'react';
import { Check, EyeOff } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { PrivacyBlurConfig } from '../lib/privacyBlur';

interface Props {
  t: Translations;
  value: PrivacyBlurConfig;
  onChange: (next: PrivacyBlurConfig) => void;
}

export const PrivacyBlurControls: React.FC<Props> = ({ t, value, onChange }) => {
  const update = (patch: Partial<PrivacyBlurConfig>) => {
    onChange({ ...value, ...patch });
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
      <button
        type="button"
        onClick={() => update({ enabled: !value.enabled })}
        className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium cursor-pointer transition-colors ${
          value.enabled
            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
            : 'studio-well border text-[var(--text-secondary)] hover:border-[var(--accent-border)]'
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <EyeOff className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.privacyBlurTitle}</span>
        </span>
        <Check className={`w-4 h-4 shrink-0 ${value.enabled ? 'opacity-100' : 'opacity-20'}`} />
      </button>

      {value.enabled && (
        <div className="space-y-3 rounded-xl studio-well border p-3.5">
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">{t.privacyBlurDesc}</p>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg studio-surface border">
            <button
              type="button"
              onClick={() => update({ mode: 'blur' })}
              className={`min-h-[34px] rounded-md text-xs font-medium cursor-pointer ${
                value.mode === 'blur'
                  ? 'studio-elevated text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {t.privacyBlurModeBlur}
            </button>
            <button
              type="button"
              onClick={() => update({ mode: 'pixelate' })}
              className={`min-h-[34px] rounded-md text-xs font-medium cursor-pointer ${
                value.mode === 'pixelate'
                  ? 'studio-elevated text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {t.privacyBlurModePixel}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[var(--text-muted)]">{t.privacyPosX}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">{value.xPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={92}
                value={value.xPct}
                onChange={(e) => update({ xPct: parseInt(e.target.value, 10) })}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[var(--text-muted)]">{t.privacyPosY}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">{value.yPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={92}
                value={value.yPct}
                onChange={(e) => update({ yPct: parseInt(e.target.value, 10) })}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[var(--text-muted)]">{t.privacyWidth}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">{value.wPct}%</span>
              </div>
              <input
                type="range"
                min={6}
                max={60}
                value={value.wPct}
                onChange={(e) => update({ wPct: parseInt(e.target.value, 10) })}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[var(--text-muted)]">{t.privacyHeight}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">{value.hPct}%</span>
              </div>
              <input
                type="range"
                min={6}
                max={60}
                value={value.hPct}
                onChange={(e) => update({ hPct: parseInt(e.target.value, 10) })}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[var(--text-muted)]">{t.privacyBlurStrength}</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">{value.strength}/10</span>
            </div>
            <input
              type="range"
              min={2}
              max={10}
              value={value.strength}
              onChange={(e) => update({ strength: parseInt(e.target.value, 10) })}
              className="w-full studio-slider"
            />
          </div>
        </div>
      )}
    </div>
  );
};
