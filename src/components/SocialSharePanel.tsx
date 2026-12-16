import React, { useState } from 'react';
import { Check, Copy, ExternalLink, RotateCcw, Share2 } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import {
  SOCIAL_UPLOAD_TARGETS,
  copyTextToClipboard,
  shareExportedBlob,
  type ShareOutcome,
} from '../lib/shareHelper';

interface Props {
  t: Translations;
  blob: Blob;
  filename: string;
  title: string;
}

const QUICK_SNIPPETS = [
  '#reels #shorts #viral',
  '#fyp #trending #video',
  'Follow & Subscribe!',
];

export const SocialSharePanel: React.FC<Props> = ({ t, blob, filename, title }) => {
  const [postTitle, setPostTitle] = useState(title);
  const [postText, setPostText] = useState('#reels #shorts #viral');
  const [copied, setCopied] = useState(false);
  const [shareState, setShareState] = useState<ShareOutcome | null>(null);

  const fullPostText = [postTitle.trim(), postText.trim()].filter(Boolean).join('\n\n');

  const handleShare = async () => {
    const outcome = await shareExportedBlob(blob, filename, postTitle.trim() || title, fullPostText);
    if (outcome !== 'cancelled') {
      setShareState(outcome);
    }
  };

  const handleCopyFullText = async () => {
    const ok = await copyTextToClipboard(fullPostText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const appendSnippet = (snippet: string) => {
    setPostText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return snippet;
      if (trimmed.includes(snippet)) return prev;
      return `${trimmed} ${snippet}`;
    });
  };

  return (
    <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-primary)]">{t.socialShareTitle}</span>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-lg studio-elevated border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--accent-text)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t.shareFile}</span>
        </button>
      </div>

      {shareState && (
        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {shareState === 'shared' ? t.shareSuccessNote : t.shareFallbackNote}
        </p>
      )}

      {/* Editable Social Post Title & Multi-line Text Composer */}
      <div className="space-y-2 rounded-xl studio-well border p-3">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] font-semibold text-[var(--text-primary)]">{t.postTitleLabel}</label>
          <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
            {fullPostText.length} {t.charsLabel}
          </span>
        </div>

        <input
          type="text"
          value={postTitle}
          onChange={(e) => setPostTitle(e.target.value)}
          placeholder={t.postTitlePlaceholder}
          className="w-full min-h-[38px] px-3 rounded-lg studio-surface border text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
        />

        <textarea
          rows={3}
          value={postText}
          onChange={(e) => setPostText(e.target.value)}
          placeholder={t.postBodyPlaceholder}
          aria-label={t.captionLabel}
          className="w-full px-3 py-2 rounded-lg studio-surface border text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
        />

        {/* Quick Append Tag Buttons + Clear & Copy */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_SNIPPETS.map((snippet) => (
              <button
                key={snippet}
                type="button"
                onClick={() => appendSnippet(snippet)}
                className="min-h-[30px] px-2 rounded-md studio-elevated border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] cursor-pointer"
              >
                + {snippet}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPostTitle('');
                setPostText('');
              }}
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t.clearText}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyFullText()}
              className="inline-flex items-center gap-1.5 min-h-[32px] px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[11px] font-semibold whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? t.captionCopied : t.copyCaption}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Direct Platform Upload & Share Links */}
      <div className="space-y-1.5">
        <div className="text-[11px] text-[var(--text-muted)]">{t.openToUpload}</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SOCIAL_UPLOAD_TARGETS.map((target) => (
            <a
              key={target.id}
              href={target.getUrl(fullPostText)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (fullPostText) {
                  void copyTextToClipboard(fullPostText);
                }
              }}
              className="min-h-[38px] px-2.5 rounded-lg studio-well border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>{target.label}</span>
              <ExternalLink className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
