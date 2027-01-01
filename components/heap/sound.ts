"use client";

import { isMuted } from "@/lib/heap/saved";

let ctx: AudioContext | null = null, out: AudioNode | null = null;

function ready() {
  if (typeof window === "undefined" || !("AudioContext" in window) || isMuted()) return false;
  if (!ctx) {
    ctx = new AudioContext();
    const soft = ctx.createDynamicsCompressor(), gain = ctx.createGain();
    gain.gain.value = 0.8;
    gain.connect(soft).connect(ctx.destination);
    out = gain;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return true;
}
function note(freq: number, at: number, length: number, volume: number, type: OscillatorType = "sine", bend = 1) {
  const t = ctx!.currentTime + at, osc = ctx!.createOscillator(), gain = ctx!.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(freq * bend, t + length);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out!);
  osc.start(t);
  osc.stop(t + length + 0.02);
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
const step = (i: number) => SCALE[Math.max(0, Math.min(SCALE.length - 1, i))];

/** Picking up: a soft bubble, higher for the second and third of a kind. */
export function pick(held: number) { if (ready()) note([392, 494, 587][held] ?? 392, 0, 0.13, 0.22, "sine", 1.5); }
/** Three alike. Each pop in a row starts higher. */
export function pop(combo: number) {
  if (!ready()) return;
  [0, 2, 4].forEach((k, i) => note(step(3 + combo + k), i * 0.055, 0.35, 0.18, "triangle"));
  note(150, 0, 0.14, 0.3, "sine", 0.4);
}
export function goal() { if (ready()) [5, 7, 9, 10].forEach((k, i) => note(step(k), 0.1 + i * 0.07, 0.5, 0.13, "triangle")); }
export function spill() { if (ready()) for (let i = 0; i < 7; i++) note(420 - i * 35, i * 0.05, 0.14, 0.13, "sine", 0.6); }
export function sorted(kinds: number) { if (ready()) for (let i = 0; i < Math.min(kinds, 13); i++) note(step(i), i * 0.05, 0.22, 0.1, "triangle"); }
export function win() { if (ready()) [0, 2, 4, 5, 7, 9, 10, 12].forEach((k, i) => { note(step(k), i * 0.085, 0.9, 0.13, "triangle"); note(step(k) * 2, i * 0.085, 0.4, 0.03); }); }
/** "Not that one": short and soft, never a buzzer. */
export function no() { if (ready()) { note(220, 0, 0.09, 0.16, "triangle"); note(185, 0.09, 0.14, 0.16, "triangle"); } }
/** Someone has waited too long. */
export function cross() { if (ready()) note(300, 0, 0.35, 0.12, "triangle", 0.55); }
export function hello(i: number) { if (ready()) { note(520 + i * 60, 0, 0.09, 0.07, "sine", 1.3); note(680 + i * 60, 0.09, 0.12, 0.07, "sine", 1.2); } }
