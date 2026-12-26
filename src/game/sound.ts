const MUTE_KEY = "reloader-math:muted";

let context: AudioContext | null = null;
let muted = readMuted();
let lastStrokeAt = 0;
let lastClinkAt = 0;

function readMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeMuted(next: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MUTE_KEY, next ? "1" : "0");
  } catch {
    // Ignore storage failures for mute preference.
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  writeMuted(next);
}

export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!context) context = new Ctor();
  if (context.state === "suspended") {
    void context.resume();
  }
}

function nowMs(): number {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

export function strokeMinInterval(roundsPerSecond: number): number {
  if (roundsPerSecond >= 30) return 90;
  if (roundsPerSecond >= 12) return 70;
  return 40;
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  slideTo?: number,
): void {
  if (muted || !context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, context.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), context.currentTime + duration);
  }
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(gainValue, context.currentTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start();
  osc.stop(context.currentTime + duration + 0.02);
}

function noiseBurst(duration: number, gainValue: number, highpass = 800): void {
  if (muted || !context) return;
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = highpass;
  const gain = context.createGain();
  gain.gain.setValueAtTime(gainValue, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start();
}

export function playStroke(roundsPerSecond: number): void {
  unlockAudio();
  const t = nowMs();
  if (t - lastStrokeAt < strokeMinInterval(roundsPerSecond)) return;
  lastStrokeAt = t;
  tone(92, 0.09, "triangle", 0.09, 48);
  tone(420, 0.05, "square", 0.025, 180);
  noiseBurst(0.04, 0.03, 1200);
  if (t - lastClinkAt > 70) {
    lastClinkAt = t;
    window.setTimeout(() => playBinClink(), 70);
  }
}

export function playBinClink(): void {
  unlockAudio();
  tone(980, 0.07, "sine", 0.04, 640);
  tone(1480, 0.04, "triangle", 0.02, 900);
}

export function playRangePing(): void {
  unlockAudio();
  tone(1860, 0.28, "sine", 0.08, 920);
  tone(2480, 0.16, "triangle", 0.035, 1400);
  noiseBurst(0.08, 0.05, 1800);
}

export function playUpgradeChime(): void {
  unlockAudio();
  tone(523, 0.12, "sine", 0.05);
  window.setTimeout(() => tone(659, 0.12, "sine", 0.05), 90);
  window.setTimeout(() => tone(784, 0.18, "sine", 0.06), 180);
}
