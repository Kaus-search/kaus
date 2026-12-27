"use client";

import { isMuted } from "./progress";

/** Five tiny sounds made on the spot, so the site ships no audio files. */
let ctx: AudioContext | null = null;

function note(freq: number, at: number, length: number, type: OscillatorType, volume: number, bend = 1) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * bend, t + length);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function play(name: "tap" | "good" | "bad" | "win" | "boom") {
  if (typeof window === "undefined" || !("AudioContext" in window) || isMuted()) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  if (name === "tap") note(420, 0, 0.06, "triangle", 0.09, 0.8);
  if (name === "good") { note(523, 0, 0.12, "triangle", 0.12); note(784, 0.08, 0.18, "triangle", 0.12); }
  if (name === "bad") note(190, 0, 0.2, "sawtooth", 0.05, 0.7);
  if (name === "boom") note(110, 0, 0.6, "sawtooth", 0.12, 0.3);
  if (name === "win") {
    // A two-note steam whistle, then a chord.
    for (const f of [587, 740, 880]) { note(f, 0, 0.22, "sine", 0.07, 1.03); note(f, 0.28, 0.6, "sine", 0.07, 0.97); }
  }
}
