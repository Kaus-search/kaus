"use client";

import { LEVELS } from "@/lib/game/levels";
import { useProgress } from "@/lib/game/progress";
import { WagonArt, wagonWidth } from "./art";

const OFFSETS = LEVELS.reduce<number[]>((list, l, i) => [...list, i === 0 ? 0 : list[i - 1] + wagonWidth(LEVELS[i - 1].cargo) + 4], []);
const LENGTH = OFFSETS[OFFSETS.length - 1] + 150;

/** The player's whole train on one rail. Wagons not earned yet are ghosts. */
export function MyTrain({ current }: { current?: string }) {
  const progress = useProgress();
  return (
    <svg viewBox={`-6 0 ${LENGTH + 6} 134`} className="g-mytrain" role="img" aria-label={`Your train: ${LEVELS.filter((l) => progress[l.slug]).length} of ${LEVELS.length} wagons`}>
      <path d={`M-6 126H${LENGTH}`} stroke="var(--g-rail)" strokeWidth="4" />
      {LEVELS.map((l, i) => (
        <g key={l.slug} transform={`translate(${OFFSETS[i]} 0)`} className={`act-${l.act} ${progress[l.slug] ? "" : "ghost"} ${l.slug === current ? "current" : ""}`}><WagonArt cargo={l.cargo} /></g>
      ))}
    </svg>
  );
}
