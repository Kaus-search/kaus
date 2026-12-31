"use client";

import { useSyncExternalStore } from "react";

/** What this browser remembers: fewest words per level, the crowd's size after each word of a day, who was found. */
export type Saved = { levels: Record<number, number>; days: Record<number, number[]>; found: string[]; turn: number; muted: boolean };

const KEY = "down-to-one-crowd", EMPTY: Saved = { levels: {}, days: {}, found: [], turn: 0, muted: false };
let current: Saved | null = null;
const listeners = new Set<() => void>();

function read(): Saved {
  if (current) return current;
  try { current = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { current = EMPTY; }
  return current!;
}
export function save(change: (s: Saved) => Partial<Saved>) {
  const now = read();
  current = { ...now, ...change(now) };
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* private window: play on without saving */ }
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** null while the page is still the one the server sent. */
export const useSaved = () => useSyncExternalStore(subscribe, read, () => null);
export const isMuted = () => read().muted;

/** Days in a row, counting back from today or, if today is not played yet, from yesterday. */
export function streak(days: Record<number, number[]>, today: number) {
  let d = days[today] ? today : today - 1, n = 0;
  while (days[d--]) n++;
  return n;
}
