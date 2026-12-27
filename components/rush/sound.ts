"use client";

import { isMuted } from "@/lib/game/progress";

let ctx: AudioContext | null = null;
function note(f: number, at: number, len: number, type: OscillatorType, vol: number, bend = 1) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * bend, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
/** A rising five-note scale: a streak sounds like a tune. */
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];

export type Sound = "open" | "miss" | "lost" | "dark" | "light" | "shift" | "pick" | "over" | "best" | { serve: number; gold: boolean };
export function sound(s: Sound) {
  if (typeof window === "undefined" || !("AudioContext" in window) || isMuted()) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  if (typeof s === "object") {
    const f = SCALE[Math.min(SCALE.length - 1, s.serve - 1)];
    note(f, 0, 0.16, "triangle", 0.16); note(f * 1.5, 0.07, 0.22, "triangle", 0.12);
    if (s.gold) for (let i = 0; i < 5; i++) note(1568 * 1.12 ** i, 0.12 + i * 0.05, 0.16, "sine", 0.07);
  }
  else if (s === "open") note(300, 0, 0.07, "triangle", 0.13, 1.7);
  else if (s === "miss") note(210, 0.03, 0.12, "sine", 0.13, 0.7);
  else if (s === "lost") { note(220, 0, 0.22, "sawtooth", 0.06, 0.8); note(165, 0.18, 0.35, "sawtooth", 0.06, 0.6); }
  else if (s === "dark") note(420, 0, 0.9, "sawtooth", 0.07, 0.08);
  else if (s === "light") { note(880, 0, 0.05, "square", 0.03); note(1320, 0.05, 0.2, "sine", 0.08); }
  else if (s === "shift") for (const f of [587, 740, 880]) { note(f, 0, 0.18, "sine", 0.05); note(f, 0.24, 0.45, "sine", 0.05, 0.98); }
  else if (s === "pick") [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.06, 0.2, "triangle", 0.12));
  else if (s === "over") [440, 392, 330, 262].forEach((f, i) => note(f, i * 0.16, 0.3, "triangle", 0.12));
  else if (s === "best") [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, 0.5 + i * 0.09, 0.3, "triangle", 0.13));
}
