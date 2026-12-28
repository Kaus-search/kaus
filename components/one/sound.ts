"use client";

import { isMuted } from "@/lib/one/saved";

let ctx: AudioContext | null = null, out: GainNode | null = null;

function ready() {
  if (typeof window === "undefined" || !("AudioContext" in window) || isMuted()) return false;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.7;
    const soft = ctx.createDynamicsCompressor();
    out.connect(soft).connect(ctx.destination);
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
  gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out!);
  osc.start(t);
  osc.stop(t + length + 0.02);
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047];

/** A wooden pluck that climbs the scale with every tap. */
export function pluck(step: number) {
  if (!ready()) return;
  const f = SCALE[Math.min(step * 2, 8)];
  note(f, 0, 0.5, 0.22, "triangle"); note(f * 2, 0, 0.25, 0.08);
}
/** Pages falling: a shower of small notes, more of them the more pages go. */
export function rain(count: number, delay = 0.3) {
  if (!count || !ready()) return;
  const drops = Math.min(26, 2 + Math.round(Math.sqrt(count)));
  for (let i = 0; i < drops; i++) {
    const k = i / drops;
    note(SCALE[Math.max(0, 9 - Math.floor(k * 9))] * (i % 3 ? 2 : 1), delay + k * 0.6 + (i % 4) * 0.012, 0.16, 0.05 * (1 - k * 0.5));
  }
}
export function rise(delay = 0.2) {
  if (!ready()) return;
  for (let i = 0; i < 8; i++) note(SCALE[i], delay + i * 0.055, 0.22, 0.06, "triangle");
}
export function thud() { if (ready()) note(130, 0, 0.28, 0.25, "sine", 0.6); }
export function found(delay = 0) {
  if (!ready()) return;
  [262, 330, 392, 523, 659].forEach((f, i) => { note(f, delay + i * 0.07, 1.5, 0.11, "triangle"); note(f * 2, delay + i * 0.07, 0.9, 0.03); });
}
export function missed() { if (ready()) { note(330, 0, 0.35, 0.12, "triangle"); note(247, 0.2, 0.7, 0.12, "triangle"); } }
