export type ShareOutcome = 'shared' | 'fallback-downloaded' | 'cancelled';

export async function shareExportedBlob(
  blob: Blob,
  filename: string,
  title: string,
  text?: string
): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
      const canShareFiles =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });

      if (canShareFiles) {
        await navigator.share({
          title,
          text: text || title,
          files: [file],
        });
        return 'shared';
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  // Graceful fallback when native file share is unavailable (e.g. desktop or restricted iframe)
  triggerAutoDownload(blob, filename);
  return 'fallback-downloaded';
}

export function buildClearFrameFilename(baseName: string, tag: string, extension: string): string {
  const cleanBase = baseName
    .replace(/^clearframe[-_]?/i, '')
    .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'media';
  const now = new Date();
  const stamp = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  return `ClearFrame_${cleanBase}_${tag}_${stamp}.${extension}`;
}

export function triggerAutoDownload(urlOrBlob: string | Blob, filename: string): void {
  const isBlob = typeof urlOrBlob !== 'string';
  const url = isBlob ? URL.createObjectURL(urlOrBlob) : urlOrBlob;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (isBlob) {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  } catch {
    return false;
  }
}

export interface SocialPlatformTarget {
  id: 'youtube' | 'facebook' | 'tiktok' | 'instagram' | 'whatsapp' | 'telegram' | 'x' | 'threads';
  label: string;
  getUrl: (caption: string) => string;
}

export const SOCIAL_UPLOAD_TARGETS: SocialPlatformTarget[] = [
  { id: 'youtube', label: 'YouTube', getUrl: () => 'https://studio.youtube.com/' },
  { id: 'facebook', label: 'Facebook', getUrl: () => 'https://www.facebook.com/' },
  { id: 'tiktok', label: 'TikTok', getUrl: () => 'https://www.tiktok.com/upload' },
  { id: 'instagram', label: 'Instagram', getUrl: () => 'https://www.instagram.com/' },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    getUrl: (caption) => `https://wa.me/?text=${encodeURIComponent(caption)}`,
  },
  {
    id: 'telegram',
    label: 'Telegram',
    getUrl: (caption) => `https://t.me/share/url?url=${encodeURIComponent(window.location.origin)}&text=${encodeURIComponent(caption)}`,
  },
  {
    id: 'x',
    label: 'X / Twitter',
    getUrl: (caption) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`,
  },
  { id: 'threads', label: 'Threads', getUrl: () => 'https://www.threads.net/' },
];
