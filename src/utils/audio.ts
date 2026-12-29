// Offline Web Audio synthesizer for gentle chimes and soothing brown/pink noise

let audioCtx: AudioContext | null = null;
let noiseSource: AudioBufferSourceNode | null = null;
let noiseGain: GainNode | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playGentleChime(kind: 'bell' | 'soft' = 'bell'): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(kind === 'bell' ? 528 : 396, now);
  osc.frequency.exponentialRampToValueAtTime(kind === 'bell' ? 524 : 392, now + 1.8);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 2.2);
}

export type AmbientKind = 'off' | 'brown' | 'pink' | 'rain';

export function setAmbientSound(kind: AmbientKind, volume = 0.18): void {
  stopAmbientSound();
  if (kind === 'off') return;
  const ctx = getContext();
  if (!ctx) return;

  const bufferSize = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (kind === 'brown') {
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.2;
    }
  } else {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = kind === 'brown' ? 420 : kind === 'rain' ? 1100 : 820;

  const gain = ctx.createGain();
  gain.gain.value = Math.max(0.01, Math.min(0.45, volume));

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  noiseSource = source;
  noiseGain = gain;
}

export function stopAmbientSound(): void {
  if (noiseSource) {
    try {
      noiseSource.stop();
      noiseSource.disconnect();
    } catch {
      // ignore already stopped source
    }
    noiseSource = null;
  }
  if (noiseGain) {
    try {
      noiseGain.disconnect();
    } catch {
      // ignore
    }
    noiseGain = null;
  }
}

export function updateAmbientVolume(volume: number): void {
  if (noiseGain) {
    noiseGain.gain.value = Math.max(0.01, Math.min(0.45, volume));
  }
}

export type ModeSoundId = 'standard' | 'focus' | 'foggy' | 'lowbattery' | 'guard';

const MODE_SOUND_STORAGE_KEY = 'steady_mode_sounds_enabled_v1';

export function getModeSoundsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(MODE_SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setModeSoundsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MODE_SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

function playSoftTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  filterHz = 1200,
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  // Microscopic organic drift for warmth instead of sterile digital beep
  osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + duration);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.max(180, filterHz * 0.65), now);
  filter.frequency.exponentialRampToValueAtTime(filterHz, now + Math.min(0.18, duration * 0.25));
  filter.frequency.exponentialRampToValueAtTime(Math.max(160, filterHz * 0.45), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + Math.min(0.12, duration * 0.16));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.04);
}

function playBreathSwell(ctx: AudioContext, duration: number, peakGain: number, centerHz = 420): void {
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < sampleCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.015) * 2.2;
  }

  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(centerHz * 0.65, now);
  filter.frequency.exponentialRampToValueAtTime(centerHz * 1.25, now + duration * 0.42);
  filter.frequency.exponentialRampToValueAtTime(centerHz * 0.55, now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + duration * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
  source.stop(now + duration + 0.04);
}

/**
 * Plays a whisper-soft, distinct harmonic cue tailored to each planner mode.
 * Synthesized 100% offline with Web Audio API so zero audio files are needed.
 */
export function playModeTransitionSound(mode: ModeSoundId): void {
  if (!getModeSoundsEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;

  switch (mode) {
    case 'standard':
      // Calm opening breath — warm Cmaj9 two-note bloom
      playSoftTone(ctx, 261.63, 0.0, 1.05, 0.065, 'sine', 950);
      playSoftTone(ctx, 392.0, 0.09, 1.15, 0.045, 'sine', 1200);
      playSoftTone(ctx, 493.88, 0.19, 1.2, 0.025, 'sine', 1400);
      break;

    case 'focus':
      // Clear crystal singing bowl — grounded D5 harmonic chord
      playSoftTone(ctx, 293.66, 0.0, 1.45, 0.06, 'sine', 1100);
      playSoftTone(ctx, 440.0, 0.07, 1.35, 0.048, 'sine', 1450);
      playSoftTone(ctx, 587.33, 0.16, 1.3, 0.028, 'triangle', 1650);
      break;

    case 'foggy':
      // Velvety cloud sigh — gentle filtered breath wave + deep warm F3 pad
      playBreathSwell(ctx, 1.25, 0.07, 360);
      playSoftTone(ctx, 174.61, 0.05, 1.4, 0.058, 'sine', 520);
      playSoftTone(ctx, 261.63, 0.18, 1.2, 0.03, 'sine', 640);
      break;

    case 'lowbattery':
      // Slow gentle exhale — warm descending interval
      playSoftTone(ctx, 329.63, 0.0, 1.1, 0.055, 'sine', 780);
      playSoftTone(ctx, 246.94, 0.22, 1.35, 0.052, 'sine', 620);
      playSoftTone(ctx, 164.81, 0.12, 1.45, 0.038, 'sine', 420);
      break;

    case 'guard':
      // Protective crystalline water-drop pair
      playSoftTone(ctx, 392.0, 0.0, 0.85, 0.055, 'sine', 1400);
      playSoftTone(ctx, 587.33, 0.11, 1.15, 0.045, 'sine', 1800);
      playBreathSwell(ctx, 0.65, 0.022, 680);
      break;
  }
}

