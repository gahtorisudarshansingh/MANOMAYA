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
