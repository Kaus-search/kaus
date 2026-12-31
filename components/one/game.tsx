"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BOOK_REPO_URL, dailyPuzzle, dayNumber, LEVELS, levelPuzzle, morePuzzle, WAGON_URL } from "@/lib/one/levels";
import { ALL, type Puzzle } from "@/lib/one/rules";
import { save, streak, useSaved, type Saved } from "@/lib/one/saved";
import { Round, type Outcome } from "./round";

type Place = { mode: "level"; n: number } | { mode: "today" } | { mode: "more" };
const TINTS = ["#bfe6ff", "#ffd9c4", "#c9f0d2", "#e0d9ff", "#ffe59a", "#ffd3e2"];
const NOT_FROM = 5;

const nextLevel = (s: Saved) => LEVELS.findIndex((_, i) => !(i in s.levels));
/** New players start with the levels. Once they know the idea, today's puzzle comes first. */
function start(saved: Saved, day: number): Place {
  const next = nextLevel(saved);
  if ((next === -1 || next >= 4) && !saved.days[day]) return { mode: "today" };
  return next === -1 ? { mode: "more" } : { mode: "level", n: next };
}

export function Game() {
  const saved = useSaved();
  if (!saved) return <div className="one"><header className="bar"><h1>Down to One</h1></header></div>;
  return <Playing saved={saved} />;
}

function pick(place: Place, saved: Saved, day: number): Puzzle {
  return place.mode === "level" ? levelPuzzle(place.n) : place.mode === "today" ? dailyPuzzle(day) : morePuzzle(saved.found, saved.turn);
}

function Playing({ saved }: { saved: Saved }) {
  const [day] = useState(() => dayNumber(new Date()));
  // The puzzle is kept with the round, so finishing one does not swap it under the player's hands.
  const [round, setRound] = useState(() => { const place = start(saved, day); return { place, puzzle: pick(place, saved, day), turn: 0 }; });
  const menu = useRef<HTMLDialogElement>(null), { place, puzzle } = round;
  const go = (p: Place) => { menu.current?.close(); setRound((r) => ({ place: p, puzzle: pick(p, saved, day), turn: r.turn + 1 })); };
  const again = () => setRound((r) => ({ ...r, turn: r.turn + 1 }));

  const level = place.mode === "level" ? LEVELS[place.n] : null;
  const title = place.mode === "level" ? `Level ${place.n + 1}` : place.mode === "today" ? "Today’s one" : `${saved.found.length} of ${ALL.length} found`;
  const run = streak(saved.days, day);

  function done(o: Outcome) {
    const name = ALL[puzzle.target].name;
    save((s) => ({
      found: s.found.includes(name) ? s.found : [...s.found, name],
      ...(place.mode === "level" ? { levels: { ...s.levels, [place.n]: Math.min(s.levels[place.n] ?? 99, o.moves.length + (o.helped ? 9 : 0)) } } : {}),
      // The first try of the day is the one that counts.
      ...(place.mode === "today" && !s.days[day] ? { days: { ...s.days, [day]: o.trail } } : {}),
      ...(place.mode === "more" ? { turn: s.turn + 1 } : {}),
    }));
  }

  const after = (o: Outcome) => {
    if (place.mode === "level" && place.n + 1 < LEVELS.length) return <button type="button" className="big" onClick={() => go({ mode: "level", n: place.n + 1 })}>Next</button>;
    if (place.mode === "level") return <><button type="button" className="big" onClick={() => go({ mode: "today" })}>Play today’s one</button><Link href="/book">See how it is built</Link></>;
    const n = nextLevel(saved);
    return <>
      <button type="button" className="big" onClick={() => go(place.mode === "today" && n !== -1 ? { mode: "level", n } : { mode: "more" })}>{place.mode === "today" ? "Keep playing" : "Find another"}</button>
      {place.mode === "today" && <Share day={day} trail={saved.days[day] ?? o.trail} par={puzzle.par} />}
    </>;
  };

  return (
    <div className="one" style={{ "--tint": TINTS[(puzzle.target + (puzzle.goal === "first" ? 1 : 0)) % TINTS.length] } as React.CSSProperties}>
      <header className="bar">
        <h1>{title}</h1>
        {run > 1 && <span>{run} days in a row</span>}
        <button type="button" onClick={() => menu.current?.showModal()}>Menu</button>
      </header>
      <main>
        <Round key={round.turn} puzzle={puzzle} canNot={place.mode !== "level" || place.n >= NOT_FROM}
          say={level?.say ?? (puzzle.goal === "first" ? "They stand in line, most liked first. Get yours to the front." : "Type a word that fits.")}
          learn={level?.learn} onDone={done} onAgain={again}>{after}</Round>
      </main>
      <dialog ref={menu} className="menu" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <button type="button" className="big" onClick={() => go({ mode: "today" })}>Today’s one{saved.days[day] ? ", played" : ""}</button>
          <ol className="levels">{LEVELS.map((l, i) => {
            const words = saved.levels[i], open = i === 0 || i in saved.levels || i - 1 in saved.levels, won = words !== undefined;
            return <li key={i}><button type="button" disabled={!open} className={won ? (words <= levelPuzzle(i).par ? "perfect" : "done") : undefined} aria-label={`Level ${i + 1}${won ? ", won" : open ? "" : ", locked"}`} onClick={() => go({ mode: "level", n: i })}>{won ? ALL[levelPuzzle(i).target].face : i + 1}</button></li>;
          })}</ol>
          <button type="button" onClick={() => go({ mode: "more" })}>Find somebody new</button>
          <h2>{saved.found.length} of {ALL.length} found</h2>
          <p className="shelf">{ALL.map((t) => { const have = saved.found.includes(t.name); return <span key={t.id} className={have ? "have" : undefined} title={have ? t.name : undefined}>{t.face}</span>; })}</p>
          <button type="button" aria-pressed={!saved.muted} onClick={() => save((s) => ({ muted: !s.muted }))}>Sound is {saved.muted ? "off" : "on"}</button>
          <nav>
            <Link href="/book">The book: how a search engine is built</Link>
            <a href={WAGON_URL}><span className="mark" aria-hidden="true" />Made by the people building Wagon, a search engine</a>
            <a href={BOOK_REPO_URL}>Source on GitHub</a>
          </nav>
          <button type="button" className="close" onClick={() => menu.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}

/** Tells how it went without giving the words or the answer away. */
function shareText(day: number, trail: number[], par: number) {
  const words = trail.length - 1;
  return `Down to One, day ${day}\n${trail.map((n) => n.toLocaleString("en")).join(" ▸ ")}\n${words === 1 ? "One word! Hole in one." : `${words} words.${words > par ? "" : " Superb."}`} Can you beat that?\n${location.origin}`;
}

function Share({ day, trail, par }: { day: number; trail: number[]; par: number }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(t); }, [copied]);
  async function share() {
    const text = shareText(day, trail, par);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* no clipboard: nothing was copied, so say nothing */ }
  }
  return <button type="button" onClick={share}>{copied ? "Copied" : "Share my score"}</button>;
}
