"use client";

import { useCallback, useState, type ReactNode } from "react";
import { play } from "@/lib/game/sound";

/** What every level receives. `line` is the player's result in words. */
export interface GameProps { onWin: (stars: number, line: string) => void }

export type Mood = "plain" | "good" | "bad";
export interface Said { text: ReactNode; mood: Mood; n: number }

/** The conductor's line under each game: it reacts to every move, and gives a hint for free. */
export function useSay(first: ReactNode) {
  const [said, setSaid] = useState<Said>({ text: first, mood: "plain", n: 0 });
  const say = useCallback((text: ReactNode, mood: Mood = "plain") => {
    setSaid((was) => ({ text, mood, n: was.n + 1 }));
    play(mood === "good" ? "good" : mood === "bad" ? "bad" : "tap");
  }, []);
  return [said, say] as const;
}

export function Conductor({ said, hint, children }: { said: Said; hint?: () => void; children?: ReactNode }) {
  return (
    <div className={`g-say ${said.mood}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="29" r="15" fill="#f6c9a0" />
        <path d="M7 19q2-13 17-13t17 13z" fill="var(--g-iron)" /><path d="M5 19h38v5H5z" fill="var(--g-brass)" />
        <circle cx="18" cy="30" r="2.2" fill="#14213d" /><circle cx="30" cy="30" r="2.2" fill="#14213d" />
        {said.mood === "bad"
          ? <path d="M19 39q5-4 10 0" stroke="#14213d" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          : <path d="M17 35q7 7 14 0" stroke="#14213d" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      </svg>
      <p aria-live="polite"><span key={said.n}>{said.text}</span></p>
      <div className="g-say-act">{hint && <button type="button" className="g-hint" onClick={hint}>Hint</button>}{children}</div>
    </div>
  );
}

export function Btn({ children, kind = "plain", ...rest }: { kind?: "plain" | "go" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`g-btn ${kind}`} {...rest}>{children}</button>;
}

/** Round dots plus whatever the level counts. */
export function Score({ round, rounds, children }: { round?: number; rounds?: number; children?: ReactNode }) {
  return (
    <div className="g-score">
      {rounds && (
        <span className="g-dots" role="img" aria-label={`Round ${(round ?? 0) + 1} of ${rounds}`}>
          {Array.from({ length: rounds }, (_, i) => <i key={i} className={i < (round ?? 0) ? "done" : i === round ? "now" : ""} />)}
        </span>
      )}
      {children}
    </div>
  );
}

export const listOf = (items: (string | number)[]) =>
  items.length < 2 ? String(items[0] ?? "none") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export function toggled<T>(set: ReadonlySet<T>, item: T): Set<T> {
  const next = new Set(set);
  if (!next.delete(item)) next.add(item);
  return next;
}
