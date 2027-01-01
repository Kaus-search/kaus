"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOOK_REPO_URL, WAGON_URL } from "@/lib/heap/links";
import { LEVELS, makeLevel, ROWS_FROM, SEARCH_FROM, SORT_FROM, TABLE_FROM, type Item } from "@/lib/heap/rules";
import { save, useSaved, type Saved } from "@/lib/heap/saved";
import { sticker } from "./draw";
import { Heap, type Seat } from "./heap";
import { hello } from "./sound";

const GROUNDS = ["#ffd84d", "#8fd8ff", "#ffb3c7", "#a5e8b6", "#cdbdff", "#ffc49b"];

/** Coloured things stand on violet, which is not one of their colours. */
const ground = (n: number) => (makeLevel(n).mode === "tint" ? "#cdbdff" : GROUNDS[n % GROUNDS.length]);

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
    <div className="heap" style={{ "--ground": ground(round.n) } as React.CSSProperties}>
      <h1 className="sr">Pick Three</h1>
      <Round key={round.turn} n={round.n} onMenu={() => menu.current?.showModal()} onNext={() => go(round.n + 1)} />
      <dialog ref={menu} className="menu" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <ol>{Array.from({ length: top + 1 }, (_, i) => (
            <li key={i}><button type="button" disabled={i > saved.level} className={i in saved.stars ? "won" : undefined} aria-label={`Level ${i + 1}`} onClick={() => go(i)}>{i + 1}<small aria-hidden="true">{"★".repeat(saved.stars[i] ?? 0)}</small></button></li>
          ))}</ol>
          {saved.served > 0 && <p className="served" aria-label={`${saved.served} served`}>❤️ {saved.served}</p>}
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
  const [seats, setSeats] = useState<(Seat | null)[]>([]);
  const [served, setServed] = useState(0);
  const [slips, setSlips] = useState(0);
  const [won, setWon] = useState<string[] | null>(null);
  const [didSort, setDidSort] = useState(false);
  const [searches, setSearches] = useState(level.search ? 2 : 0);
  const canvas = useRef<HTMLCanvasElement>(null), counter = useRef<HTMLUListElement>(null), heap = useRef<Heap | null>(null), slipped = useRef(0);

  useEffect(() => {
    const el = canvas.current!;
    const slip = () => setSlips(++slipped.current);
    const h = (heap.current = new Heap(el, level, n, {
      seats: (now, count) => { setSeats(now); setServed(count); },
      spill: slip,
      cross: slip,
      win: (everyone) => {
        const stars = Math.max(1, 3 - slipped.current);
        save((s) => ({ level: Math.max(s.level, n + 1), stars: { ...s.stars, [n]: Math.max(s.stars[n] ?? 0, stars) }, served: s.served + everyone.length }));
        setWon([...everyone]);
      },
    }, (seat) => {
      const box = el.getBoundingClientRect(), at = counter.current?.children[seat]?.getBoundingClientRect();
      return at ? { x: at.left + at.width / 2 - box.left, y: at.bottom - 24 - box.top } : null;
    }));
    return () => h.destroy();
  }, [level, n]);

  // A new button asks to be pressed the first time it is there, or does something new.
  const trySort = [SORT_FROM, TABLE_FROM, ROWS_FROM].includes(n) && !didSort && !won, trySearch = n === SEARCH_FROM && searches === 2 && !won;

  return (
    <div className="round">
      <header>
        <button type="button" className="icon" aria-label="Menu" onClick={onMenu}>☰</button>
        <ul ref={counter} className="counter" aria-label="They ask for">
          {seats.map((s, i) => <li key={i}>{s && <Guest key={s.id} seat={s} best={level.mode === "best"} />}</li>)}
        </ul>
        <span className="level" aria-label={`Level ${n + 1}`}>{n + 1}</span>
      </header>
      {level.customers.length > 1 && <ol className="line" aria-label={`${served} of ${level.customers.length} served`}>{level.customers.map((c, i) => <li key={i} className={i < served ? "ok" : undefined}>{i < served ? "❤️" : ""}</li>)}</ol>}
      <canvas ref={canvas} role="img" aria-label="A heap of things. Tap three of what they ask for." data-slips={slips} />
      {(level.sort || level.search) && !won && (
        <div className="tools">
          {level.sort && <button type="button" className={trySort ? "try" : undefined} disabled={didSort} aria-label="Sort the heap" onClick={() => { heap.current?.sort(); setDidSort(true); }}><SortIcon /></button>}
          {level.search && <button type="button" className={trySearch ? "try" : undefined} disabled={!searches} aria-label="Search" onClick={() => { if (heap.current?.search()) setSearches((s) => s - 1); }}>🔍<b>{searches}</b></button>}
        </div>
      )}
      {won && <Won n={n} who={won} stars={Math.max(1, 3 - slips)} onNext={onNext} />}
    </div>
  );
}

/** Someone at the counter with a wish. */
function Guest({ seat, best }: { seat: Seat; best: boolean }) {
  useEffect(() => { const t = setTimeout(() => hello(seat.id % 4), 150); return () => clearTimeout(t); }, [seat.id]);
  return (
    <div className={`guest mood${seat.mood}${seat.served ? " served" : ""}`}>
      <div className="wish">
        {best && <em aria-label="the best">👑</em>}
        <Face item={seat.want} size={62} />
        <small aria-label={`${seat.got} of 3`}>{[0, 1, 2].map((i) => <i key={i} className={i < seat.got ? "on" : undefined} />)}</small>
      </div>
      <span className="who" aria-hidden="true">{seat.who}<b>{seat.served ? "❤️" : seat.mood === 2 ? "💢" : seat.mood === 1 ? "⏳" : ""}</b></span>
    </div>
  );
}

const COLORS = ["red", "blue", "yellow", "green"];
function Face({ item, size }: { item: Item; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 150, 150); c.drawImage(sticker(item.face, 150, item.tint), 0, 0); }, [item.face, item.tint]);
  return <canvas ref={ref} width={150} height={150} style={{ width: size, height: size }} role="img" aria-label={`${item.tint === undefined ? "" : `${COLORS[item.tint]} `}${item.face}`} />;
}

function SortIcon() {
  return <svg viewBox="0 0 48 40" width="44" height="37" aria-hidden="true">{[["#ff4f5e", 3], ["#ffb800", 18], ["#22b573", 33]].map(([c, x]) => [0, 1, 2].map((r) => <circle key={`${x}${r}`} cx={Number(x) + 6} cy={33 - r * 13} r="6" fill={String(c)} />))}</svg>;
}

type Idea = { from: "mess" | "ask" | "both" | "many"; to: "piles" | "three" | "one" | "best"; text: string };
const IDEAS: Record<number, Idea> = {
  [SORT_FROM]: { from: "mess", to: "piles", text: "A search engine sorts everything first. Then finding is easy." },
  [SEARCH_FROM]: { from: "ask", to: "three", text: "You ask. It goes straight to the right pile." },
  [TABLE_FROM]: { from: "both", to: "one", text: "You ask for two things. It looks where they meet." },
  [ROWS_FROM]: { from: "many", to: "best", text: "Many fit. The most liked come first." },
  [LEVELS - 1]: { from: "mess", to: "best", text: "Sort, find, best first. Now you know how search works." },
};

function Won({ n, who, stars, onNext }: { n: number; who: string[]; stars: number; onNext: () => void }) {
  const idea = IDEAS[n];
  return (
    <section className={`won${idea ? " idea" : ""}`} aria-live="polite">
      <p className="stars" role="img" aria-label={`${stars} of 3 stars`}>{[0, 1, 2].map((i) => <span key={i} className={i < stars ? "on" : undefined} style={{ animationDelay: `${0.15 + i * 0.16}s` }}>★</span>)}</p>
      <p className="party" aria-hidden="true">{who.slice(0, 8).map((w, i) => <span key={i} style={{ animationDelay: `${i * 0.11}s` }}>{w}</span>)}</p>
      {idea && <><div className="picture" aria-hidden="true"><Picture name={idea.from} /><i>→</i><Picture name={idea.to} /></div><p className="say">{idea.text}</p></>}
      <button type="button" className="big" aria-label="Next level" onClick={onNext} autoFocus>▶</button>
      {n === LEVELS - 1 && <Link href="/book">📖 See how it is built</Link>}
    </section>
  );
}

const MESS = ["🍎", "🐶", "⚽", "🍎", "🐶", "⚽", "🐶", "🍎", "⚽"];
function Picture({ name }: { name: Idea["from"] | Idea["to"] }) {
  switch (name) {
    case "mess": return <div className="mess">{MESS.map((f, i) => <span key={i} style={{ rotate: `${(i * 47) % 70 - 35}deg`, translate: `${(i * 31) % 12 - 6}px ${(i * 17) % 12 - 6}px` }}>{f}</span>)}</div>;
    case "piles": return <div className="mess">{["🍎", "🐶", "⚽", "🍎", "🐶", "⚽", "🍎", "🐶", "⚽"].map((f, i) => <span key={i}>{f}</span>)}</div>;
    case "ask": return <div className="ask">🔍 <span>🐶</span></div>;
    case "three": return <div className="ask">🐶🐶🐶</div>;
    case "both": return <div className="ask">🔵 + 🎈</div>;
    case "one": return <div className="ask"><Face item={{ face: "🎈", tint: 1 }} size={46} /></div>;
    case "many": return <div className="ask">🍩🍩🍩</div>;
    case "best": return <div className="ask">👑🍩</div>;
  }
}
