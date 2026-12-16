import { Mp3Encoder } from '@breezystack/lamejs';
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

export type AudioOutputFormat = 'mp3' | 'wav' | 'aac' | 'flac';
export type AudioFrameFitMode = 'stereo-normal' | 'stereo-wide' | 'mono-focus' | 'lofi-warm' | 'loop-ready';

export interface AudioProcessOptions {
  format: AudioOutputFormat;
  bitrateKbps: 128 | 192 | 256 | 320;
  playbackRate: number; // 0.85 to 1.15
  bassGainDb: number; // -6 to +10
  trebleGainDb: number; // -6 to +10
  normalize: boolean;
  stripMetadata: boolean;
  trimStartSec?: number;
  trimEndSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  fingerprintShield?: boolean;
  stereoFitMode?: AudioFrameFitMode;
  bgMixBuffer?: AudioBuffer | null;
  bgMixVolumePct?: number;
}

export interface AudioExportResult {
  blob: Blob;
  url: string;
  extension: string;
  mimeType: string;
  durationSec: number;
  sampleRate: number;
  channels: number;
  sizeBytes: number;
  codecLabel: string;
}

/**
 * Decode an uploaded audio (or video!) file into an AudioBuffer using Web Audio API.
 */
export async function decodeAudioFile(file: File | Blob): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    return await ctx.decodeAudioData(arrayBuffer);
  } finally {
    await ctx.close();
  }
}

/**
 * Generate a clean 6-second melodic synth beat sample in the browser so users can test immediately.
 */
export async function createSampleAudioBuffer(): Promise<AudioBuffer> {
  const sampleRate = 44100;
  const duration = 6;
  const length = sampleRate * duration;
  const offline = new OfflineAudioContext(2, length, sampleRate);

  const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 440.0, 349.23];
  notes.forEach((freq, idx) => {
    const start = idx * 0.5;
    const osc = offline.createOscillator();
    const gain = offline.createGain();
    osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.28, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.46);
    osc.connect(gain);
    gain.connect(offline.destination);
    osc.start(start);
    osc.stop(start + 0.48);
  });

  // Warm sub pulse
  for (let i = 0; i < 12; i++) {
    const t = i * 0.5;
    const kick = offline.createOscillator();
    const kGain = offline.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(120, t);
    kick.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    kGain.gain.setValueAtTime(0.4, t);
    kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    kick.connect(kGain);
    kGain.connect(offline.destination);
    kick.start(t);
    kick.stop(t + 0.2);
  }

  return await offline.startRendering();
}

/**
 * Apply real OfflineAudioContext DSP: speed/pitch, Bass & Treble EQ, and peak normalization.
 * Re-rendering through OfflineAudioContext also guarantees 100% clean PCM with zero legacy ID3 metadata.
 */
export async function processAudioBuffer(
  input: AudioBuffer,
  options: AudioProcessOptions
): Promise<AudioBuffer> {
  const rate = Math.max(0.75, Math.min(1.25, options.playbackRate));
  const rawStart = Math.max(0, Math.min(Math.max(0, input.duration - 0.1), options.trimStartSec ?? 0));
  const rawEnd =
    options.trimEndSec && options.trimEndSec > rawStart + 0.1
      ? Math.min(input.duration, options.trimEndSec)
      : input.duration;
  const trimDuration = Math.max(0.1, rawEnd - rawStart);
  const outLength = Math.max(1, Math.floor((trimDuration * input.sampleRate) / rate));
  const channels = Math.min(2, input.numberOfChannels);
  const sampleRate = input.sampleRate;

  const offline = new OfflineAudioContext(channels, outLength, sampleRate);
  const source = offline.createBufferSource();
  source.buffer = input;
  source.playbackRate.value = rate;

  const bass = offline.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 120;
  bass.gain.value = options.bassGainDb;

  const treble = offline.createBiquadFilter();
  treble.type = 'highshelf';
  treble.frequency.value = 6000;
  treble.gain.value = options.trebleGainDb;

  const fitMode = options.stereoFitMode ?? 'stereo-normal';
  const fadeGain = offline.createGain();
  const outDurationSec = outLength / sampleRate;
  const effectiveFadeIn = fitMode === 'loop-ready' ? Math.max(0.6, options.fadeInSec ?? 0) : (options.fadeInSec ?? 0);
  const effectiveFadeOut = fitMode === 'loop-ready' ? Math.max(0.8, options.fadeOutSec ?? 0) : (options.fadeOutSec ?? 0);
  const fadeIn = Math.max(0, Math.min(outDurationSec * 0.45, effectiveFadeIn));
  const fadeOut = Math.max(0, Math.min(outDurationSec * 0.45, effectiveFadeOut));

  if (fadeIn > 0.02) {
    fadeGain.gain.setValueAtTime(0.0001, 0);
    fadeGain.gain.linearRampToValueAtTime(1.0, fadeIn);
  } else {
    fadeGain.gain.setValueAtTime(1.0, 0);
  }

  if (fadeOut > 0.02) {
    const fadeOutStart = Math.max(fadeIn, outDurationSec - fadeOut);
    fadeGain.gain.setValueAtTime(1.0, fadeOutStart);
    fadeGain.gain.linearRampToValueAtTime(0.0001, outDurationSec);
  }

  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.18;

  source.connect(bass);
  bass.connect(treble);
  treble.connect(fadeGain);

  let tailNode: AudioNode = fadeGain;

  if (fitMode === 'lofi-warm') {
    const warmLp = offline.createBiquadFilter();
    warmLp.type = 'lowpass';
    warmLp.frequency.value = 4400;
    warmLp.Q.value = 0.7;
    tailNode.connect(warmLp);
    tailNode = warmLp;
  } else if (fitMode === 'mono-focus') {
    const monoGain = offline.createGain();
    monoGain.channelCount = 1;
    monoGain.channelCountMode = 'explicit';
    tailNode.connect(monoGain);
    tailNode = monoGain;
  } else if (fitMode === 'stereo-wide' && channels === 2) {
    const splitter = offline.createChannelSplitter(2);
    const merger = offline.createChannelMerger(2);
    const wideDelay = offline.createDelay(0.03);
    wideDelay.delayTime.value = 0.0014;
    tailNode.connect(splitter);
    splitter.connect(merger, 0, 0);
    splitter.connect(wideDelay, 1);
    wideDelay.connect(merger, 0, 1);
    tailNode = merger;
  }

  if (options.fingerprintShield) {
    const midPeak = offline.createBiquadFilter();
    midPeak.type = 'peaking';
    midPeak.frequency.value = 1850;
    midPeak.Q.value = 1.4;
    midPeak.gain.value = -1.5;

    const allpass = offline.createBiquadFilter();
    allpass.type = 'allpass';
    allpass.frequency.value = 920;

    tailNode.connect(midPeak);
    midPeak.connect(allpass);
    tailNode = allpass;

    if (channels === 2 && fitMode !== 'mono-focus') {
      const splitter = offline.createChannelSplitter(2);
      const merger = offline.createChannelMerger(2);
      const haas = offline.createDelay(0.02);
      haas.delayTime.value = 0.00045;
      tailNode.connect(splitter);
      splitter.connect(merger, 0, 0);
      splitter.connect(haas, 1);
      haas.connect(merger, 0, 1);
      tailNode = merger;
    }

    // Ultra-low (-56dB) spectral entropy floor
    const ditherBuf = offline.createBuffer(channels, outLength, sampleRate);
    for (let c = 0; c < channels; c++) {
      const d = ditherBuf.getChannelData(c);
      for (let i = 0; i < outLength; i++) {
        d[i] = (Math.random() * 2 - 1) * 0.0008;
      }
    }
    const ditherSrc = offline.createBufferSource();
    ditherSrc.buffer = ditherBuf;
    ditherSrc.connect(offline.destination);
    ditherSrc.start(0);
  }

  if (options.normalize || fitMode === 'loop-ready') {
    tailNode.connect(compressor);
    compressor.connect(offline.destination);
  } else {
    tailNode.connect(offline.destination);
  }

  source.start(0, rawStart, trimDuration);

  if (options.bgMixBuffer) {
    const bgSrc = offline.createBufferSource();
    bgSrc.buffer = options.bgMixBuffer;
    bgSrc.loop = true;
    const bgGain = offline.createGain();
    bgGain.gain.value = Math.max(0, Math.min(1.5, (options.bgMixVolumePct ?? 45) / 100));
    bgSrc.connect(bgGain);
    bgGain.connect(offline.destination);
    bgSrc.start(0);
  }

  const rendered = await offline.startRendering();

  if (options.normalize) {
    let peak = 0;
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const abs = Math.abs(data[i]);
        if (abs > peak) peak = abs;
      }
    }
    if (peak > 0.001) {
      const targetPeak = 0.92; // -0.7 dBFS clean headroom
      const gain = targetPeak / peak;
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        const data = rendered.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.max(-1, Math.min(1, data[i] * gain));
        }
      }
    }
  }

  return rendered;
}

function floatToInt16(float32: Float32Array): Int16Array {
  const out = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

/**
 * Pure TypeScript 16-bit PCM WAV Encoder
 */
export function encodeWAV(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const totalSize = 44 + dataSize;

  const arrayBuffer = new ArrayBuffer(totalSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const ch0 = floatToInt16(buffer.getChannelData(0));
  const ch1 = numChannels > 1 ? floatToInt16(buffer.getChannelData(1)) : null;

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    view.setInt16(offset, ch0[i], true);
    offset += 2;
    if (ch1) {
      view.setInt16(offset, ch1[i], true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Pure JavaScript MP3 Encoder via @breezystack/lamejs
 */
export function encodeMP3(buffer: AudioBuffer, kbps: number): Blob {
  const channels = Math.min(2, buffer.numberOfChannels);
  const encoder = new Mp3Encoder(channels, buffer.sampleRate, kbps);
  const left = floatToInt16(buffer.getChannelData(0));
  const right = channels > 1 ? floatToInt16(buffer.getChannelData(1)) : undefined;

  const chunks: Uint8Array[] = [];
  const blockSize = 1152;
  for (let i = 0; i < left.length; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const rightChunk = right ? right.subarray(i, i + blockSize) : undefined;
    const mp3buf = encoder.encodeBuffer(leftChunk, rightChunk);
    if (mp3buf.length > 0) {
      chunks.push(new Uint8Array(mp3buf));
    }
  }
  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    chunks.push(new Uint8Array(endBuf));
  }

  return new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
}

// CRC-8 (poly 0x07) and CRC-16 (poly 0x8005) for spec-compliant FLAC frames
const CRC8_TABLE = new Uint8Array(256);
const CRC16_TABLE = new Uint16Array(256);

(() => {
  for (let i = 0; i < 256; i++) {
    let c8 = i;
    for (let b = 0; b < 8; b++) {
      c8 = c8 & 0x80 ? ((c8 << 1) ^ 0x07) & 0xff : (c8 << 1) & 0xff;
    }
    CRC8_TABLE[i] = c8;

    let c16 = i << 8;
    for (let b = 0; b < 8; b++) {
      c16 = c16 & 0x8000 ? ((c16 << 1) ^ 0x8005) & 0xffff : (c16 << 1) & 0xffff;
    }
    CRC16_TABLE[i] = c16;
  }
})();

function calcCrc8(data: Uint8Array, start: number, end: number): number {
  let crc = 0;
  for (let i = start; i < end; i++) {
    crc = CRC8_TABLE[crc ^ data[i]];
  }
  return crc;
}

function calcCrc16(data: Uint8Array, start: number, end: number): number {
  let crc = 0;
  for (let i = start; i < end; i++) {
    crc = ((crc << 8) ^ CRC16_TABLE[((crc >> 8) ^ data[i]) & 0xff]) & 0xffff;
  }
  return crc;
}

function writeUtf8Uint(val: number): number[] {
  if (val < 0x80) return [val];
  if (val < 0x800) return [0xc0 | (val >> 6), 0x80 | (val & 0x3f)];
  if (val < 0x10000) return [0xe0 | (val >> 12), 0x80 | ((val >> 6) & 0x3f), 0x80 | (val & 0x3f)];
  return [
    0xf0 | (val >> 18),
    0x80 | ((val >> 12) & 0x3f),
    0x80 | ((val >> 6) & 0x3f),
    0x80 | (val & 0x3f),
  ];
}

/**
 * Pure TypeScript Lossless FLAC Encoder (RFC 9639 compliant fLaC + STREAMINFO + VERBATIM/CONSTANT frames)
 */
export function encodeFLAC(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const totalSamples = buffer.length;
  const blockSize = 4096;

  const chData: Int16Array[] = [];
  for (let c = 0; c < channels; c++) {
    chData.push(floatToInt16(buffer.getChannelData(c)));
  }

  // Sample rate code per FLAC spec
  const srMap: Record<number, number> = {
    88200: 1,
    176400: 2,
    192000: 3,
    8000: 4,
    16000: 5,
    22050: 6,
    24000: 7,
    32000: 8,
    44100: 9,
    48000: 10,
    96000: 11,
  };
  const srCode = srMap[sampleRate] ?? 13; // 13 = 16-bit Hz at end of frame header

  // 1. fLaC signature + STREAMINFO (4 + 4 + 34 = 42 bytes)
  const headerBuf = new Uint8Array(42);
  headerBuf[0] = 0x66; // f
  headerBuf[1] = 0x4c; // L
  headerBuf[2] = 0x61; // a
  headerBuf[3] = 0x43; // C
  headerBuf[4] = 0x80; // Last metadata block = 1, Type = 0 (STREAMINFO)
  headerBuf[5] = 0x00;
  headerBuf[6] = 0x00;
  headerBuf[7] = 34; // STREAMINFO length

  const dv = new DataView(headerBuf.buffer);
  dv.setUint16(8, Math.min(blockSize, totalSamples), false); // min block size
  dv.setUint16(10, Math.min(blockSize, totalSamples), false); // max block size
  // min/max frame size = 0 (bytes 12..17)
  // Bytes 18..25: 20 bits sampleRate | 3 bits (channels-1) | 5 bits (bps-1=15) | 36 bits totalSamples
  const sr = sampleRate & 0xfffff;
  const chBits = (channels - 1) & 0x7;
  const bpsBits = 15 & 0x1f;
  const hiSamples = Math.floor(totalSamples / 0x100000000) & 0xf;
  const loSamples = totalSamples >>> 0;

  headerBuf[18] = (sr >> 12) & 0xff;
  headerBuf[19] = (sr >> 4) & 0xff;
  headerBuf[20] = ((sr & 0xf) << 4) | (chBits << 1) | ((bpsBits >> 4) & 0x1);
  headerBuf[21] = ((bpsBits & 0xf) << 4) | hiSamples;
  dv.setUint32(22, loSamples, false);
  // Bytes 26..41 MD5 = zeros

  const parts: Uint8Array[] = [headerBuf];

  let frameIndex = 0;
  for (let start = 0; start < totalSamples; start += blockSize) {
    const curBlock = Math.min(blockSize, totalSamples - start);
    const bsCode = curBlock === 4096 ? 12 : 7; // 12 = 4096, 7 = 16-bit (blocksize-1)

    const frameHdr: number[] = [
      0xff,
      0xf8, // sync + fixed blocking strategy
      (bsCode << 4) | srCode,
      ((channels - 1) << 4) | (4 << 1), // channel assignment + 16-bit (code 4) + reserved 0
      ...writeUtf8Uint(frameIndex),
    ];

    if (bsCode === 7) {
      const bm1 = curBlock - 1;
      frameHdr.push((bm1 >> 8) & 0xff, bm1 & 0xff);
    }
    if (srCode === 13) {
      frameHdr.push((sampleRate >> 8) & 0xff, sampleRate & 0xff);
    }

    const hdrBytes = new Uint8Array(frameHdr.length + 1);
    hdrBytes.set(frameHdr, 0);
    hdrBytes[frameHdr.length] = calcCrc8(hdrBytes, 0, frameHdr.length);

    // Estimate subframe bytes
    const subParts: Uint8Array[] = [];
    for (let c = 0; c < channels; c++) {
      const pcm = chData[c];
      let allSame = true;
      const firstVal = pcm[start];
      for (let i = 1; i < curBlock; i++) {
        if (pcm[start + i] !== firstVal) {
          allSame = false;
          break;
        }
      }

      if (allSame) {
        const sub = new Uint8Array(3);
        sub[0] = 0x00; // SUBFRAME_CONSTANT
        sub[1] = (firstVal >> 8) & 0xff;
        sub[2] = firstVal & 0xff;
        subParts.push(sub);
      } else {
        const sub = new Uint8Array(1 + curBlock * 2);
        sub[0] = 0x02; // SUBFRAME_VERBATIM
        for (let i = 0; i < curBlock; i++) {
          const s = pcm[start + i];
          sub[1 + i * 2] = (s >> 8) & 0xff;
          sub[2 + i * 2] = s & 0xff;
        }
        subParts.push(sub);
      }
    }

    const totalFrameLen = hdrBytes.length + subParts.reduce((acc, s) => acc + s.length, 0) + 2;
    const frameBuf = new Uint8Array(totalFrameLen);
    let pos = 0;
    frameBuf.set(hdrBytes, pos);
    pos += hdrBytes.length;
    for (const sub of subParts) {
      frameBuf.set(sub, pos);
      pos += sub.length;
    }

    const crc16 = calcCrc16(frameBuf, 0, pos);
    frameBuf[pos] = (crc16 >> 8) & 0xff;
    frameBuf[pos + 1] = crc16 & 0xff;

    parts.push(frameBuf);
    frameIndex++;
  }

  return new Blob(parts as BlobPart[], { type: 'audio/flac' });
}

/**
 * AAC (.m4a) Encoder via WebCodecs AudioEncoder + mp4-muxer, with MediaRecorder fallback
 */
export async function encodeAAC(
  buffer: AudioBuffer,
  kbps: number
): Promise<{ blob: Blob; ext: string; mime: string; codecLabel: string }> {
  const channels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;

  // Attempt native WebCodecs AAC-LC -> .m4a
  if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    try {
      const support = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: channels,
        sampleRate,
        bitrate: kbps * 1000,
      });

      if (support.supported) {
        const target = new ArrayBufferTarget();
        const muxer = new Muxer({
          target,
          audio: {
            codec: 'aac',
            numberOfChannels: channels,
            sampleRate,
          },
          fastStart: 'in-memory',
        });

        let encodeError: Error | null = null;
        const encoder = new AudioEncoder({
          output: (chunk, meta) => {
            muxer.addAudioChunk(chunk, meta);
          },
          error: (err) => {
            encodeError = err instanceof Error ? err : new Error(String(err));
          },
        });

        encoder.configure({
          codec: 'mp4a.40.2',
          numberOfChannels: channels,
          sampleRate,
          bitrate: kbps * 1000,
        });

        const frameChunkSize = 4096;
        const totalFrames = buffer.length;
        for (let offset = 0; offset < totalFrames; offset += frameChunkSize) {
          const count = Math.min(frameChunkSize, totalFrames - offset);
          const planar = new Float32Array(count * channels);
          for (let c = 0; c < channels; c++) {
            const chSlice = buffer.getChannelData(c).subarray(offset, offset + count);
            planar.set(chSlice, c * count);
          }

          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate,
            numberOfFrames: count,
            numberOfChannels: channels,
            timestamp: Math.round((offset / sampleRate) * 1_000_000),
            data: planar,
          });
          encoder.encode(audioData);
          audioData.close();
        }

        await encoder.flush();
        encoder.close();
        if (encodeError) throw encodeError;
        muxer.finalize();

        return {
          blob: new Blob([target.buffer], { type: 'audio/mp4' }),
          ext: 'm4a',
          mime: 'audio/mp4',
          codecLabel: `AAC-LC (${kbps} kbps)`,
        };
      }
    } catch {
      // Fallback below
    }
  }

  // Fallback via MediaRecorder if WebCodecs AAC isn't available in current browser
  const mimeCandidates = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm'];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'audio/webm';
  const ext = chosenMime.includes('mp4') || chosenMime.includes('aac') ? 'm4a' : 'webm';

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx({ sampleRate });
  const dest = ctx.createMediaStreamDestination();
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(dest);

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(dest.stream, {
    mimeType: chosenMime,
    audioBitsPerSecond: kbps * 1000,
  });
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const resultPromise = new Promise<{ blob: Blob; ext: string; mime: string; codecLabel: string }>((resolve) => {
    recorder.onstop = async () => {
      await ctx.close();
      resolve({
        blob: new Blob(chunks, { type: chosenMime }),
        ext,
        mime: chosenMime,
        codecLabel: ext === 'm4a' ? `AAC (${kbps} kbps)` : `Opus/AAC Fallback (${kbps} kbps)`,
      });
    };
  });

  recorder.start();
  src.start();
  src.onended = () => {
    if (recorder.state !== 'inactive') recorder.stop();
  };

  return resultPromise;
}

export async function exportProcessedAudio(
  sourceBuffer: AudioBuffer,
  options: AudioProcessOptions
): Promise<AudioExportResult> {
  const processed = await processAudioBuffer(sourceBuffer, options);
  let blob: Blob;
  let extension: string = options.format;
  let mimeType = 'audio/wav';
  let codecLabel = 'PCM 16-bit Lossless';

  if (options.format === 'wav') {
    blob = encodeWAV(processed);
    extension = 'wav';
    mimeType = 'audio/wav';
    codecLabel = 'WAV PCM 16-bit';
  } else if (options.format === 'mp3') {
    blob = encodeMP3(processed, options.bitrateKbps);
    extension = 'mp3';
    mimeType = 'audio/mpeg';
    codecLabel = `MP3 CBR ${options.bitrateKbps} kbps`;
  } else if (options.format === 'flac') {
    blob = encodeFLAC(processed);
    extension = 'flac';
    mimeType = 'audio/flac';
    codecLabel = 'FLAC 16-bit Lossless';
  } else {
    const aacRes = await encodeAAC(processed, options.bitrateKbps);
    blob = aacRes.blob;
    extension = aacRes.ext;
    mimeType = aacRes.mime;
    codecLabel = aacRes.codecLabel;
  }

  return {
    blob,
    url: URL.createObjectURL(blob),
    extension,
    mimeType,
    durationSec: processed.duration,
    sampleRate: processed.sampleRate,
    channels: Math.min(2, processed.numberOfChannels),
    sizeBytes: blob.size,
    codecLabel,
  };
}
