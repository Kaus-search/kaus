"use client";

import type { Moment } from "@/lib/game/levels";

/** A search box anyone has used: what it does before this level, and after. */
export function SearchMoment({ moment, solved = false }: { moment: Moment; solved?: boolean }) {
  return (
    <div className={`g-moment ${solved ? "ok" : ""}`}>
      <p className="box">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="M15 15l6 6" /></svg>
        <span style={{ "--n": moment.q.length } as React.CSSProperties}>{moment.q}</span>
      </p>
      <p className="out">{solved ? moment.after : moment.before}</p>
    </div>
  );
}
