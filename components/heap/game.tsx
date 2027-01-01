"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOOK_REPO_URL, WAGON_URL } from "@/lib/heap/links";
import { LEVELS, makeLevel, SEARCH_FROM, SORT_FROM } from "@/lib/heap/rules";
import { save, useSaved, type Saved } from "@/lib/heap/saved";
import { Heap } from "./heap";

const GROUNDS = ["#ffd84d", "#8fd8ff", "#ffb3c7", "#a5e8b6", "#cdbdff", "#ffc49b"];

export function Game() {
  const saved = useSaved();
  if (!saved) return <div className="heap"><h1 className="sr">Pick Three</h1></div>;
  return <Playing saved={saved} />;
}

function Playing({ saved }: { saved: Saved }) {
  const [round, setRound] = useState(() => ({ n: saved.level, turn: 0 }));
  const menu = useRef<HTMLDialogElement>(null);
  const go = (n: number) => { menu.current?.close(); setRound((r) => ({ n, turn: r.turn + 1 })); };
  const top = Math.max(saved.level, LEVELS - 1);

  return (
    <div className="heap" style={{ "--ground": GROUNDS[round.n % GROUNDS.length] } as React.CSSProperties}>
      <h1 className="sr">Pick Three</h1>
      <Round key={round.turn} n={round.n} onMenu={() => menu.current?.showModal()} onNext={() => go(round.n + 1)} />
      <dialog ref={menu} className="menu" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <ol>{Array.from({ length: top + 1 }, (_, i) => (
            <li key={i}><button type="button" disabled={i > saved.level} className={i in saved.stars ? "won" : undefined} aria-label={`Level ${i + 1}`} onClick={() => go(i)}>{i + 1}<small aria-hidden="true">{"★".repeat(saved.stars[i] ?? 0)}</small></button></li>
          ))}</ol>
          <button type="button" aria-pressed={!saved.muted} onClick={() => save((s) => ({ muted: !s.muted }))}>{saved.muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
          <nav>
            <Link href="/book">📖 The book: how a search engine is built</Link>
            <a href={WAGON_URL}><span className="mark" aria-hidden="true" />Made by the people building Wagon, a search engine</a>
            <a href={BOOK_REPO_URL}>Source on GitHub</a>
          </nav>
          <button type="button" className="big" onClick={() => menu.current?.close()}>▶ Play</button>
        </div>
      </dialog>
    </div>
  );
}

function Round({ n, onMenu, onNext }: { n: number; onMenu: () => void; onNext: () => void }) {
  const level = useMemo(() => makeLevel(n), [n]);
  const [need, setNeed] = useState(() => level.goals.map((g) => g.need));
  const [spills, setSpills] = useState(0);
  const [won, setWon] = useState(false);
  const [didSort, setDidSort] = useState(false);
  const [searches, setSearches] = useState(level.search ? 2 : 0);
  const [touched, setTouched] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null), chips = useRef<HTMLUListElement>(null), heap = useRef<Heap | null>(null), spilled = useRef(0);

  useEffect(() => {
    const el = canvas.current!;
    const h = (heap.current = new Heap(el, level, n, {
      pop: (_, left) => setNeed(left.map((g) => g.need)),
      spill: () => { spilled.current++; setSpills(spilled.current); },
      win: () => {
        const stars = Math.max(1, 3 - spilled.current);
        save((s) => ({ level: Math.max(s.level, n + 1), stars: { ...s.stars, [n]: Math.max(s.stars[n] ?? 0, stars) } }));
        setWon(true);
      },
      touch: () => setTouched((t) => t + 1),
    }, (face) => {
      const i = level.goals.findIndex((g) => g.face === face), chip = chips.current?.children[i]?.getBoundingClientRect(), box = el.getBoundingClientRect();
      return chip ? { x: chip.left + chip.width / 2 - box.left, y: chip.top + chip.height / 2 - box.top } : null;
    }));
    return () => h.destroy();
  }, [level, n]);

  // The new button asks to be pressed the first time it is there.
  const trySort = n === SORT_FROM && !didSort && !won, trySearch = n === SEARCH_FROM && searches === 2 && !won;

  return (
    <div className="round">
      <header>
        <button type="button" className="icon" aria-label="Menu" onClick={onMenu}>☰</button>
        <ul ref={chips} aria-label="Find these">
          {level.goals.map((g, i) => <li key={g.face} className={need[i] <= 0 ? "done" : undefined}><span key={need[i]} className="face">{g.face}</span><b>{need[i] <= 0 ? "✓" : need[i]}</b></li>)}
        </ul>
        <span className="level" aria-label={`Level ${n + 1}`}>{n + 1}</span>
      </header>
      <canvas ref={canvas} role="img" aria-label={`A heap of things. Tap three alike. To find: ${level.goals.map((g, i) => `${need[i]} ${g.face}`).join(", ")}`} data-touched={touched} data-spills={spills} />
      {(level.sort || level.search) && !won && (
        <div className="tools">
          {level.sort && <button type="button" className={trySort ? "try" : undefined} disabled={didSort} aria-label="Sort the heap" onClick={() => { heap.current?.sort(); setDidSort(true); }}><SortIcon /></button>}
          {level.search && <button type="button" className={trySearch ? "try" : undefined} disabled={!searches} aria-label="Search" onClick={() => { if (heap.current?.search()) setSearches((s) => s - 1); }}>🔍<b>{searches}</b></button>}
        </div>
      )}
      {won && <Won n={n} stars={Math.max(1, 3 - spills)} onNext={onNext} />}
    </div>
  );
}

function SortIcon() {
  return <svg viewBox="0 0 48 40" width="44" height="37" aria-hidden="true">{[["#ff4f5e", 3], ["#ffb800", 18], ["#22b573", 33]].map(([c, x]) => [0, 1, 2].map((r) => <circle key={`${x}${r}`} cx={Number(x) + 6} cy={33 - r * 13} r="6" fill={String(c)} />))}</svg>;
}

const IDEAS: Record<number, { from: string; to: string; text: string }> = {
  [SORT_FROM]: { from: "mess", to: "piles", text: "A search engine sorts everything first. Then finding is easy." },
  [SEARCH_FROM]: { from: "ask", to: "three", text: "You ask. It goes straight to the right pile." },
  [LEVELS - 1]: { from: "mess", to: "piles", text: "That is how search works: sort first, then find." },
};

function Won({ n, stars, onNext }: { n: number; stars: number; onNext: () => void }) {
  const idea = IDEAS[n];
  return (
    <section className={`won${idea ? " idea" : ""}`} aria-live="polite">
      <p className="stars" role="img" aria-label={`${stars} of 3 stars`}>{[0, 1, 2].map((i) => <span key={i} className={i < stars ? "on" : undefined} style={{ animationDelay: `${0.15 + i * 0.16}s` }}>★</span>)}</p>
      {idea && <><Picture name={idea.from} then={idea.to} /><p className="say">{idea.text}</p></>}
      <button type="button" className="big" onClick={onNext} autoFocus>▶</button>
      {n === LEVELS - 1 && <Link href="/book">📖 See how it is built</Link>}
    </section>
  );
}

const MESS = ["🍎", "🐶", "⚽", "🍎", "🐶", "⚽", "🐶", "🍎", "⚽"];
function Picture({ name, then }: { name: string; then: string }) {
  return (
    <div className="picture" aria-hidden="true">
      {name === "mess" ? <div className="mess">{MESS.map((f, i) => <span key={i} style={{ rotate: `${(i * 47) % 70 - 35}deg`, translate: `${(i * 31) % 12 - 6}px ${(i * 17) % 12 - 6}px` }}>{f}</span>)}</div> : <div className="ask">🔍 <span>🐶</span></div>}
      <i>→</i>
      {then === "piles" ? <div className="mess">{["🍎", "🐶", "⚽", "🍎", "🐶", "⚽", "🍎", "🐶", "⚽"].map((f, i) => <span key={i}>{f}</span>)}</div> : <div className="ask"><span>🐶🐶🐶</span></div>}
    </div>
  );
}
