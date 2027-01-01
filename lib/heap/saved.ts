"use client";

import { useSyncExternalStore } from "react";

/** What this browser remembers: the next level, the stars of each level, and whether sound is on. */
export type Saved = { level: number; stars: Record<number, number>; muted: boolean };

const KEY = "heap-game", EMPTY: Saved = { level: 0, stars: {}, muted: false };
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
