"use client";

import { useSyncExternalStore } from "react";
import { LEVELS } from "./levels";

/** Best star count per level slug. Kept in this browser only; there is no account. */
export type Progress = Record<string, number>;

const KEY = "book-progress";
const MUTE = "book-muted";
const EVENT = "book-progress-change";
const EMPTY: Progress = {};

let raw: string | null = null;
let parsed: Progress = EMPTY;

function storage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

function read(): Progress {
  const now = storage()?.getItem(KEY) ?? null;
  if (now !== raw) {
    raw = now;
    try {
      const data: unknown = now ? JSON.parse(now) : {};
      parsed = Object.fromEntries(
        Object.entries(data && typeof data === "object" ? data : {}).filter(([, v]) => v === 1 || v === 2 || v === 3),
      ) as Progress;
    } catch { parsed = EMPTY; }
  }
  return parsed;
}

function subscribe(change: () => void) {
  window.addEventListener(EVENT, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(EVENT, change);
    window.removeEventListener("storage", change);
  };
}

export const useProgress = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function recordStars(slug: string, stars: number) {
  const now = read();
  if ((now[slug] ?? 0) >= stars) return;
  try { storage()?.setItem(KEY, JSON.stringify({ ...now, [slug]: stars })); } catch { /* private mode: play on without saving */ }
  window.dispatchEvent(new Event(EVENT));
}

export function clearProgress() {
  storage()?.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export const isMuted = () => storage()?.getItem(MUTE) === "1";
export const useMuted = () => useSyncExternalStore(subscribe, isMuted, () => false);
export function setMuted(on: boolean) {
  try { storage()?.setItem(MUTE, on ? "1" : "0"); } catch { /* not saved */ }
  window.dispatchEvent(new Event(EVENT));
}

export const earned = (p: Progress) => LEVELS.filter((l) => p[l.slug]).length;
export const starTotal = (p: Progress) => LEVELS.reduce((n, l) => n + (p[l.slug] ?? 0), 0);
export const nextLevel = (p: Progress) => LEVELS.find((l) => !p[l.slug]);
