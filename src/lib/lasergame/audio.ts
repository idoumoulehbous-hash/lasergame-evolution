// Bande son et bruitages synthétisés en direct (Web Audio) : aucun fichier, aucun droit d'auteur.
import type { SoundName } from './types';

let ctx: AudioContext | undefined;
let master: GainNode;
let loop: ReturnType<typeof setInterval> | undefined;
let step = 0;
let muted = false;

export function initAudio() {
  if (!ctx) {
    if (typeof AudioContext === 'undefined') return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  void ctx.resume();
}

function tone(f: number, dur: number, type: OscillatorType = 'square', vol = 0.15, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur);
}

const arp = (notes: number[], type: OscillatorType = 'triangle') =>
  notes.forEach((f, i) => tone(f, 0.18, type, 0.18, 0, i * 0.07));

const SOUNDS: Record<SoundName, () => void> = {
  shot: () => tone(900, 0.14, 'sawtooth', 0.09, -700),
  good: () => arp([523, 659, 784, 1047]),
  bad: () => arp([330, 247, 185], 'sawtooth'),
  warp: () => tone(180, 0.5, 'sine', 0.25, 1400),
  break: () => { tone(140, 0.25, 'square', 0.2, -100); tone(90, 0.3, 'sawtooth', 0.2, -50, 0.05); },
  clang: () => tone(1600, 0.1, 'triangle', 0.12, -300),
  hit: () => tone(220, 0.3, 'sawtooth', 0.2, -170),
  weird: () => [0, 1, 2, 3, 4].forEach((i) => tone(200 + Math.random() * 900, 0.12, 'square', 0.12, Math.random() * 400 - 200, i * 0.09)),
  tick: () => tone(1200, 0.05, 'square', 0.08),
  win: () => arp([392, 523, 659, 784, 1047, 784, 1047, 1319]),
};

export const playSound = (name: SoundName) => SOUNDS[name]();

export function music(on: boolean, urgent: () => boolean = () => false) {
  clearInterval(loop);
  if (!on) return;
  const bass = [55, 55, 65.4, 55, 73.4, 73.4, 65.4, 49];
  const lead = [440, 0, 523, 659, 0, 587, 523, 0, 392, 0, 440, 523, 0, 659, 784, 0];
  let skip = false;
  loop = setInterval(() => {
    // tempo doublé dans les dernières secondes
    if (!urgent() && (skip = !skip)) return;
    if (step % 4 === 0) tone(110, 0.12, 'sine', 0.35, -75);
    if (step % 2 === 0) tone(bass[(step >> 2) % 8] * 2, 0.2, 'sawtooth', 0.05);
    if (lead[step % 16]) tone(lead[step % 16], 0.16, 'triangle', 0.05);
    step++;
  }, 90);
}

export function toggleMute() {
  muted = !muted;
  if (ctx) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
