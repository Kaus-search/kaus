"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BOOK_REPO_URL, dailyPuzzle, dayNumber, endlessPuzzle, LEVELS, levelPuzzle, WAGON_URL } from "@/lib/one/levels";
import { save, streak, useSaved, type Saved } from "@/lib/one/saved";
import { Round, type Outcome } from "./round";

type Place = { mode: "level"; n: number } | { mode: "today" } | { mode: "more"; n: number };

/** New players start with the levels. Once they know the idea, today's puzzle comes first. */
function start(saved: Saved, day: number): Place {
  const next = LEVELS.findIndex((_, i) => !(i in saved.levels));
  if ((next === -1 || next >= 3) && !saved.days[day]) return { mode: "today" };
  return next === -1 ? { mode: "more", n: saved.more } : { mode: "level", n: next };
}

export function Game() {
  const saved = useSaved();
  if (!saved) return <div className="one"><Bar title="Down to One" /></div>;
  return <Playing saved={saved} />;
}

function Bar({ title, children }: { title: string; children?: React.ReactNode }) {
  return <header className="bar"><h1>{title}</h1>{children}</header>;
}

function Playing({ saved }: { saved: Saved }) {
  const [day] = useState(() => dayNumber(new Date()));
  const [place, setPlace] = useState<Place>(() => start(saved, day));
  const [attempt, setAttempt] = useState(0);
  const menu = useRef<HTMLDialogElement>(null);
  const go = (p: Place) => { menu.current?.close(); setPlace(p); setAttempt((a) => a + 1); };

  const puzzle = place.mode === "level" ? levelPuzzle(place.n) : place.mode === "today" ? dailyPuzzle(day) : endlessPuzzle(place.n);
  const title = place.mode === "level" ? `Level ${place.n + 1}` : place.mode === "today" ? "Today’s puzzle" : "One more";
  const level = place.mode === "level" ? LEVELS[place.n] : null;
  const run = streak(saved.days, day);

  function done(o: Outcome) {
    if (place.mode === "today") {
      // The first finished try is the one that counts.
      if (!saved.days[day]) save((s) => ({ days: { ...s.days, [day]: o.won ? o.trail : [...o.trail, 0] } }));
      return;
    }
    if (!o.won) return;
    if (place.mode === "level") save((s) => ({ levels: { ...s.levels, [place.n]: Math.min(s.levels[place.n] ?? 99, o.moves.length) } }));
    else save((s) => ({ more: Math.max(s.more, place.n + 1) }));
  }

  const after = (o: Outcome) => {
    if (place.mode === "today") return <>
      <Share day={day} trail={saved.days[day] ?? o.trail} best={puzzle.best} />
      <button type="button" className={o.won ? "big" : undefined} onClick={() => go(nextLevel(saved))}>Keep playing</button>
    </>;
    if (!o.won) return null;
    if (place.mode === "level") {
      if (place.n + 1 < LEVELS.length) return <>
        <button type="button" className="big" onClick={() => go({ mode: "level", n: place.n + 1 })}>Next level</button>
      </>;
      return <><button type="button" className="big" onClick={() => go({ mode: "today" })}>Play today’s puzzle</button><Link href="/book">See how it is built</Link></>;
    }
    return <button type="button" className="big" onClick={() => go({ mode: "more", n: place.n + 1 })}>One more</button>;
  };

  return (
    <div className="one">
      <Bar title={title}>
        {run > 1 && <span className="run">{run} days in a row</span>}
        <button type="button" onClick={() => menu.current?.showModal()}>Menu</button>
      </Bar>
      <main>
        <Round key={attempt} puzzle={puzzle} say={level?.say ?? (puzzle.kind === "climb" ? "Lift your page to the very top." : "Get down to your page in as few taps as you can.")} learn={level?.learn} onDone={done} onAgain={() => setAttempt((a) => a + 1)}>{after}</Round>
      </main>
      <dialog ref={menu} className="menu" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <button type="button" className="big" onClick={() => go({ mode: "today" })}>Today’s puzzle{saved.days[day] ? ", played" : ""}</button>
          <h2>Levels</h2>
          <ol>{LEVELS.map((l, i) => {
            const taps = saved.levels[i], open = i === 0 || i in saved.levels || i - 1 in saved.levels;
            return <li key={i}><button type="button" disabled={!open} className={taps ? (taps <= l.wish.best ? "perfect" : "done") : undefined} aria-label={`Level ${i + 1}${taps ? `, won in ${taps}` : open ? "" : ", locked"}`} onClick={() => go({ mode: "level", n: i })}>{i + 1}</button></li>;
          })}</ol>
          <button type="button" onClick={() => go({ mode: "more", n: saved.more })}>Puzzles without end</button>
          <button type="button" aria-pressed={!saved.muted} onClick={() => save((s) => ({ muted: !s.muted }))}>Sound is {saved.muted ? "off" : "on"}</button>
          <nav>
            <Link href="/book">The book: how a search engine is built</Link>
            <a href={WAGON_URL}><span className="mark" aria-hidden="true" />Made by the people building Wagon, a search engine</a>
            <a href={BOOK_REPO_URL}>Source on GitHub</a>
          </nav>
          <button type="button" onClick={() => menu.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}

function nextLevel(saved: Saved): Place {
  const n = LEVELS.findIndex((_, i) => !(i in saved.levels));
  return n === -1 ? { mode: "more", n: saved.more } : { mode: "level", n };
}

/** A trail ends in 0 when the page was not found. */
function shareText(day: number, trail: number[], best: number) {
  const lost = trail.at(-1) === 0, steps = lost ? trail.slice(0, -1) : trail, taps = steps.length - 1;
  const square = (n: number) => (n === 1 ? "🟡" : n < 10 ? "🟧" : n < 100 ? "🟧🟧" : "🟧🟧🟧");
  return `Down to One, day ${day}\n${steps.map((n) => `${square(n)} ${n.toLocaleString("en")}`).join("\n")}\n${lost ? "So close." : taps === best ? `${taps} taps, the fewest possible` : `${taps} taps. Can you do it in ${best}?`}\n${location.origin}`;
}

function Share({ day, trail, best }: { day: number; trail: number[]; best: number }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(t); }, [copied]);
  async function share() {
    const text = shareText(day, trail, best);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* no clipboard: nothing was copied, so say nothing */ }
  }
  return <button type="button" onClick={share}>{copied ? "Copied" : "Share my score"}</button>;
}
