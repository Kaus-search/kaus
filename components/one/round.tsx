"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { libraryOf, READABLE, rivals, solve, type Move, type Puzzle } from "@/lib/one/rules";
import { Field } from "./field";
import * as sound from "./sound";

const number = (n: number) => n.toLocaleString("en");
/** Splits a sentence into words and what sits between them. */
const pieces = (text: string) => text.match(/[\p{L}]+|[^\p{L}]+/gu) ?? [];

function Words({ text, used, onPick, locked, out }: { text: string; used: Set<string>; onPick: (w: string) => void; locked: boolean; out?: boolean }) {
  const all = pieces(text);
  return all.map((piece, i) => {
    if (!/\p{L}/u.test(piece)) return /\s/.test(piece) ? " " : null;
    const word = piece.toLowerCase(), on = used.has(word);
    const tail = (all[i + 1] ?? "").trim();
    const button = <button type="button" className="w" aria-pressed={on} aria-label={out ? `Throw out “${word}”` : undefined} disabled={on} aria-disabled={locked} onClick={() => { if (!locked) onPick(word); }}>{piece}</button>;
    // A comma or full stop never starts a new line on its own.
    return <span key={i} className="stay">{button}{tail}</span>;
  });
}

/** Counts from the number on screen to the new one, a little after the tap. */
function Count({ value, delay }: { value: number; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null), shown = useRef(value);
  useEffect(() => {
    const from = shown.current, el = ref.current;
    if (!el) return;
    if (from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) { shown.current = value; el.textContent = number(value); return; }
    const start = performance.now() + delay;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - start) / 720)), n = Math.round(from + (value - from) * (1 - (1 - k) ** 3));
      shown.current = n;
      el.textContent = number(n);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, delay]);
  return <span ref={ref} suppressHydrationWarning />;
}

export type Outcome = { won: boolean; moves: Move[]; trail: number[] };
type Props = { puzzle: Puzzle; say: string; learn?: string; onDone: (o: Outcome) => void; onAgain: () => void; children: (o: Outcome) => React.ReactNode };

export function Round({ puzzle, say, learn, onDone, onAgain, children }: Props) {
  const lib = libraryOf(puzzle.pages), climb = puzzle.kind === "climb";
  const page = puzzle.pages[puzzle.target];
  const [moves, setMoves] = useState<Move[]>([]);
  const [locked, setLocked] = useState(false);
  const [found, setFound] = useState(false);
  const [ended, setEnded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), field = useRef<Field | null>(null), timers = useRef<number[]>([]);

  const others = useMemo(() => rivals(lib, puzzle, moves), [lib, puzzle, moves]);
  const trail = useMemo(() => [...moves.keys(), moves.length].map((n) => rivals(lib, puzzle, moves.slice(0, n)).length + 1), [lib, puzzle, moves]);
  const used = useMemo(() => new Set(moves.filter((m) => !m.out).map((m) => m.word)), [moves]);
  const won = others.length === 0, over = won || moves.length >= puzzle.taps;
  const readable = !won && others.length <= READABLE;

  useEffect(() => {
    const f = (field.current = new Field(canvas.current!)), waiting = timers.current;
    f.load(puzzle.pages.length, puzzle.target, puzzle.kind === "climb" ? puzzle.pages.map((p) => lib.score(p.id, [])) : null);
    return () => { f.destroy(); waiting.forEach(clearTimeout); };
  }, [puzzle, lib]);

  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  function pick(word: string, out: boolean) {
    if (locked || over) return;
    const next = [...moves, { word, out }], after = rivals(lib, puzzle, next).length;
    setMoves(next);
    setLocked(true);
    sound.pluck(moves.length);
    if (climb) { field.current?.climb(puzzle.pages.map((p) => lib.score(p.id, next))); sound.rise(); }
    else if (after === others.length) sound.thud();
    else { field.current?.keep(lib.left(next)); sound.rain(others.length - after); }
    const win = after === 0, last = win || next.length >= puzzle.taps;
    if (win) later(1250, () => { setFound(true); field.current?.win(); sound.found(); });
    if (!last) { later(780, () => setLocked(false)); return; }
    later(win ? 2150 : 1700, () => {
      if (!win) sound.missed();
      setEnded(true);
      onDone({ won: win, moves: next, trail: [...trail, after + 1] });
    });
  }

  const last = moves.at(-1), before = trail.at(-2) ?? 0, now = trail.at(-1)!;
  let line = say;
  if (last && !won) {
    const n = number(lib.count(last.word));
    if (climb) line = `“${last.word}” is on ${n} pages, so it lifts ${lib.count(last.word) > 60 ? "a little" : "a lot"}.`;
    else if (now === before) line = before === puzzle.pages.length ? `Every page has “${last.word}”. Nothing fell.` : `Every page left has “${last.word}” too. Nothing fell.`;
    else if (last.out) line = `Every page with “${last.word}” is out.`;
    else if (moves.length > 1 && now > before * 0.45) line = `“${last.word}” is on ${n} pages, but most of these had it too.`;
    else line = `“${last.word}” is on ${n} of ${number(puzzle.pages.length)} pages.`;
  }
  const left = puzzle.taps - moves.length;

  return (
    <div className={`round ${puzzle.kind}${ended ? " ended" : ""}${readable ? " few" : ""}`}>
      <div className="count" aria-live="polite">
        <b className={found ? "win" : undefined}>{climb && <i>#</i>}<Count value={now} delay={climb ? 420 : 520} /></b>
        <small>{climb ? (found ? "at the very top" : "from the top") : found ? "page left. Found it!" : "pages left"}</small>
      </div>
      <div className="field">
        <canvas ref={canvas} aria-hidden="true" />
        {readable && (
          <ul key={moves.length} className="rivals">
            {others.slice(0, READABLE).map((id) => (
              <li key={id}>
                {climb && <em>{number(puzzle.pages[id].likes)} likes</em>}
                {!climb && puzzle.canThrow && !over
                  ? <Words text={puzzle.pages[id].text} used={used} locked={locked} out onPick={(w) => pick(w, !lib.has(w, puzzle.target))} />
                  : pieces(puzzle.pages[id].text).map((t, i) => used.has(t.toLowerCase()) ? <mark key={i}>{t}</mark> : t)}
              </li>
            ))}
          </ul>
        )}
      </div>
      {!ended ? (
        <div className="hand">
          <p className="say" aria-live="polite" key={won ? "won" : moves.length}>{won ? "" : line}</p>
          <div className="page">
            {climb && <em>Your page, {number(page.likes)} likes</em>}
            <p><Words text={page.text} used={used} locked={locked || over} onPick={(w) => pick(w, false)} /></p>
          </div>
          <div className="taps" role="img" aria-label={`${left} taps left`}>
            {Array.from({ length: puzzle.taps }, (_, i) => <i key={i} className={i < moves.length ? "gone" : undefined} />)}
            <span>{left === 1 ? "last tap" : `${left} taps left`}</span>
          </div>
        </div>
      ) : (
        <Result puzzle={puzzle} moves={moves} trail={trail} won={won} learn={learn} onAgain={onAgain}>{children({ won, moves, trail })}</Result>
      )}
    </div>
  );
}

function Result({ puzzle, moves, trail, won, learn, onAgain, children }: { puzzle: Puzzle; moves: Move[]; trail: number[]; won: boolean; learn?: string; onAgain: () => void; children: React.ReactNode }) {
  const lib = libraryOf(puzzle.pages), climb = puzzle.kind === "climb", n = moves.length;
  const perfect = won && n <= puzzle.best;
  const best = useMemo(() => solve(lib, puzzle, puzzle.best)[0], [lib, puzzle]);
  const [peek, setPeek] = useState(false);
  const most = Math.max(...moves.map((m) => lib.count(m.word)));
  const more = trail.at(-1)! - 1;
  return (
    <section className="result" aria-live="polite">
      <h2>{!won ? (more === 1 ? "One page short!" : climb ? `${number(more)} still above you` : `${number(more)} pages too many`) : perfect ? (n === 1 ? "One tap. Perfect." : `${n} taps. Unbeatable.`) : `Found in ${n} taps`}</h2>
      {won && !perfect && <p className="dare">It can be done in {puzzle.best}.</p>}
      <table>
        <caption>{climb ? "How far each word lifted you" : "The list for each word you tapped"}</caption>
        <tbody>
          {moves.map((m) => {
            const count = lib.count(m.word), share = climb ? lib.worth(m.word) / 6 : count / most;
            return (
              <tr key={m.word} className={m.out ? "out" : undefined}>
                <th scope="row">{m.out ? "without " : ""}{m.word}</th>
                <td><i style={{ width: `${Math.max(2, Math.min(100, share * 100))}%` }} /></td>
                <td>{climb ? `on ${number(count)} ${count === 1 ? "page" : "pages"}` : `${number(count)} ${count === 1 ? "page" : "pages"}`}</td>
              </tr>
            );
          })}
          {won && !climb && <tr className="both"><th scope="row">{n > 1 ? "all together" : "yours"}</th><td><i style={{ width: "2%" }} /></td><td>1 page</td></tr>}
        </tbody>
      </table>
      {won && learn && <p className="learn">{learn}</p>}
      {!perfect && peek && best && <p className="learn">{best.map((m) => `${m.out ? "without " : ""}“${m.word}”`).join(", then ")}.</p>}
      <div className="acts">
        {!won && <button type="button" className="big" onClick={onAgain}>Try again</button>}
        {children}
        {won && !perfect && <button type="button" onClick={onAgain}>Try for {puzzle.best}</button>}
        {!perfect && !peek && <button type="button" onClick={() => setPeek(true)}>Show me how</button>}
      </div>
    </section>
  );
}
