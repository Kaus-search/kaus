"use client";

import { isMuted } from "@/lib/one/saved";

let ctx: AudioContext | null = null, out: AudioNode | null = null;

function ready() {
  if (typeof window === "undefined" || !("AudioContext" in window) || isMuted()) return false;
  if (!ctx) {
    ctx = new AudioContext();
    const soft = ctx.createDynamicsCompressor(), gain = ctx.createGain();
    gain.gain.value = 0.7;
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
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047];

export function key() { if (ready()) note(520, 0, 0.04, 0.06, "triangle", 0.8); }
export function go(step: number) { if (ready()) { note(SCALE[Math.min(step * 2, 8)], 0, 0.4, 0.2, "triangle"); note(SCALE[Math.min(step * 2, 8)] * 2, 0.05, 0.3, 0.08); } }
/** The crowd leaving: a tumble of falling pops, longer when more of them go. */
export function tumble(count: number, delay = 0.35) {
  if (!count || !ready()) return;
  const pops = Math.min(30, 2 + Math.round(Math.sqrt(count) * 1.4));
  for (let i = 0; i < pops; i++) {
    const k = i / pops;
    note(620 - 360 * k + ((i * 97) % 90), delay + k * 0.75, 0.12, 0.075, "sine", 0.5);
  }
}
/** Those who stay, jumping up one after the other. */
export function hop(count: number, delay = 1.1) {
  if (!ready()) return;
  for (let i = 0; i < Math.min(8, count); i++) note(SCALE[2 + i], delay + i * 0.07, 0.2, 0.08, "triangle", 1.15);
}
export function no() { if (ready()) { note(210, 0, 0.12, 0.16, "triangle", 0.85); note(170, 0.12, 0.2, 0.16, "triangle", 0.8); } }
export function found() {
  if (!ready()) return;
  [392, 523, 659, 784, 1047].forEach((f, i) => { note(f, i * 0.08, 0.9, 0.13, "triangle"); note(f * 1.5, i * 0.08, 0.5, 0.03); });
}
