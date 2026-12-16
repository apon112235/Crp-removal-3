import { encodeWAV } from './audioEncoders';

export type RoyaltyTrackId = 'lofi-chill' | 'creator-vlog' | 'cinema-pad' | 'tech-news';

export interface RoyaltyFreeTrackMeta {
  id: RoyaltyTrackId;
  labelBn: string;
  labelEn: string;
  bpm: number;
  moodBn: string;
  moodEn: string;
}

export const ROYALTY_FREE_TRACKS: RoyaltyFreeTrackMeta[] = [
  {
    id: 'lofi-chill',
    labelBn: 'লো-ফাই চিল',
    labelEn: 'Lo-Fi Chill',
    bpm: 85,
    moodBn: 'সফট ও রিল্যাক্স',
    moodEn: 'Warm & Mellow',
  },
  {
    id: 'creator-vlog',
    labelBn: 'ভ্লগ গ্রুভ',
    labelEn: 'Vlog Groove',
    bpm: 110,
    moodBn: 'রিদমিক ও ফ্রেশ',
    moodEn: 'Upbeat & Fresh',
  },
  {
    id: 'cinema-pad',
    labelBn: 'সিনেমা অ্যাম্বিয়েন্ট',
    labelEn: 'Cinema Ambient',
    bpm: 72,
    moodBn: 'গভীর ও ড্রামাটিক',
    moodEn: 'Deep & Dramatic',
  },
  {
    id: 'tech-news',
    labelBn: 'শর্টস পালস',
    labelEn: 'Shorts Pulse',
    bpm: 124,
    moodBn: 'আধুনিক ও ফাস্ট',
    moodEn: 'Modern & Crisp',
  },
];

const cachedTracks = new Map<RoyaltyTrackId, File>();

/**
 * Synthesizes a 100% copyright-free, clean stereo 10-second loopable WAV File
 * locally via OfflineAudioContext with zero external network dependencies.
 */
export async function generateRoyaltyFreeTrackFile(id: RoyaltyTrackId): Promise<File> {
  const existing = cachedTracks.get(id);
  if (existing) return existing;

  const sampleRate = 44100;
  const durationSec = 10;
  const length = sampleRate * durationSec;
  const offline = new OfflineAudioContext(2, length, sampleRate);

  if (id === 'lofi-chill') {
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 349.23],
      [164.81, 196.0, 246.94, 329.63],
    ];
    const lp = offline.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    lp.connect(offline.destination);

    chords.forEach((chord, idx) => {
      const start = idx * 2.5;
      chord.forEach((freq) => {
        const osc = offline.createOscillator();
        const gain = offline.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.08, start + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 2.4);
        osc.connect(gain);
        gain.connect(lp);
        osc.start(start);
        osc.stop(start + 2.45);
      });
    });

    for (let beat = 0; beat < 16; beat++) {
      const t = beat * 0.625;
      const kick = offline.createOscillator();
      const kGain = offline.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(105, t);
      kick.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      kGain.gain.setValueAtTime(0.28, t);
      kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      kick.connect(kGain);
      kGain.connect(offline.destination);
      kick.start(t);
      kick.stop(t + 0.22);
    }
  } else if (id === 'creator-vlog') {
    const arp = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
    const step = 0.25;
    for (let i = 0; i < 40; i++) {
      const t = i * step;
      const freq = arp[i % arp.length];
      const osc = offline.createOscillator();
      const gain = offline.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(offline.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    for (let b = 0; b < 20; b++) {
      const t = b * 0.5;
      const kick = offline.createOscillator();
      const kGain = offline.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(135, t);
      kick.frequency.exponentialRampToValueAtTime(48, t + 0.12);
      kGain.gain.setValueAtTime(0.32, t);
      kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      kick.connect(kGain);
      kGain.connect(offline.destination);
      kick.start(t);
      kick.stop(t + 0.18);
    }
  } else if (id === 'cinema-pad') {
    const droneFreqs = [110.0, 164.81, 220.0, 277.18, 329.63];
    const lp = offline.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, 0);
    lp.frequency.linearRampToValueAtTime(2200, 5);
    lp.frequency.linearRampToValueAtTime(900, 9.8);
    lp.connect(offline.destination);

    droneFreqs.forEach((freq, i) => {
      const osc = offline.createOscillator();
      const gain = offline.createGain();
      const panner = offline.createStereoPanner();
      panner.pan.value = (i % 2 === 0 ? -1 : 1) * 0.35;
      osc.type = i === 0 ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, 0);
      gain.gain.setValueAtTime(0.001, 0);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.2 : 0.05, 1.2);
      gain.gain.setValueAtTime(i === 0 ? 0.2 : 0.05, 8.2);
      gain.gain.linearRampToValueAtTime(0.001, 9.95);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(lp);
      osc.start(0);
      osc.stop(10);
    });
  } else {
    // tech-news
    const notes = [329.63, 440.0, 493.88, 659.25, 493.88, 440.0];
    const step = 0.2;
    for (let i = 0; i < 50; i++) {
      const t = i * step;
      const freq = notes[i % notes.length];
      const osc = offline.createOscillator();
      const gain = offline.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(gain);
      gain.connect(offline.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    }

    for (let b = 0; b < 25; b++) {
      const t = b * 0.4;
      const sub = offline.createOscillator();
      const sGain = offline.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(110, t);
      sub.frequency.exponentialRampToValueAtTime(52, t + 0.12);
      sGain.gain.setValueAtTime(0.24, t);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      sub.connect(sGain);
      sGain.connect(offline.destination);
      sub.start(t);
      sub.stop(t + 0.16);
    }
  }

  const rendered = await offline.startRendering();
  const wavBlob = encodeWAV(rendered);
  const file = new File([wavBlob], `ClearFrame_RoyaltyFree_${id}.wav`, { type: 'audio/wav' });
  cachedTracks.set(id, file);
  return file;
}

export function pickVoiceoverRecorderMime(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) {
      return m;
    }
  }
  return '';
}
