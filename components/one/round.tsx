"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ALL, judge, known, rivals, solve, staying, suggest, type Move, type Puzzle } from "@/lib/one/rules";
import { Crowd } from "./crowd";
import * as sound from "./sound";

const number = (n: number) => n.toLocaleString("en");
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** Runs from the number on screen to the new one while the crowd falls. */
function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null), shown = useRef(value);
  useEffect(() => {
    const from = shown.current, el = ref.current;
    if (!el) return;
    if (from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) { shown.current = value; el.textContent = number(value); return; }
    const begin = performance.now() + 350;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - begin) / 750)), n = Math.round(from + (value - from) * (1 - (1 - k) ** 3));
      shown.current = n;
      el.textContent = number(n);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span ref={ref} suppressHydrationWarning />;
}

export type Outcome = { moves: Move[]; trail: number[]; helped: boolean; perfect: boolean };
type Props = { puzzle: Puzzle; say: string; learn?: string; canNot: boolean; onDone: (o: Outcome) => void; onAgain: () => void; children: (o: Outcome) => React.ReactNode };

export function Round({ puzzle, say, learn, canNot, onDone, onAgain, children }: Props) {
  const target = ALL[puzzle.target], first = puzzle.goal === "first";
  const [moves, setMoves] = useState<Move[]>([]);
  const [typed, setTyped] = useState("");
  const [not, setNot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [helped, setHelped] = useState(false);
  const [ended, setEnded] = useState(false);
  const [look, setLook] = useState<{ id: number; x: number; y: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), crowd = useRef<Crowd | null>(null), timers = useRef<number[]>([]);

  const count = useCallback((m: Move[]) => rivals(puzzle, m).length + 1, [puzzle]);
  const trail = useMemo(() => [0, ...moves.map((_, i) => i + 1)].map((n) => count(moves.slice(0, n))), [moves, count]);
  const now = trail.at(-1)!, won = now === 1;
  const ideas = useMemo(() => suggest(puzzle, moves, typed), [puzzle, moves, typed]);

  useEffect(() => {
    const c = (crowd.current = new Crowd(canvas.current!)), waiting = timers.current;
    c.load(puzzle.crowd.map((id) => ({ id, face: ALL[id].face })), puzzle.target);
    return () => { c.destroy(); waiting.forEach(clearTimeout); };
  }, [puzzle]);

  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const say2 = (text: string) => { setNote(text); sound.no(); crowd.current?.shake(); };

  function enter(word: string, help = false) {
    if (busy || won || !word) return;
    const move = { word, not }, verdict = judge(puzzle, moves, move);
    setLook(null);
    if (verdict !== "ok") {
      say2(verdict === "banned" ? `“${word}” is not allowed this time.` : verdict === "unknown" ? `Nobody here has “${word}”. Try another word.` : verdict === "used" ? `You already used “${word}”.`
        : not ? `But “${word}” fits the ${target.name}. It would have to go.` : `The ${target.name} doesn’t have “${word}”. It would have to go too.`);
      setTyped("");
      return;
    }
    const next = [...moves, move], ids = staying(puzzle, next), left = count(next), gone = staying(puzzle, moves).length - ids.length;
    setMoves(next); setTyped(""); setNot(false); setBusy(true);
    if (help) setHelped(true);
    setNote(left === 1 ? "" : gone === 0 ? `Everyone here has “${word}” too.` : left <= 6 ? "What sets yours apart?" : left <= 25 ? "Look who is left. What are they not?" : "");
    sound.go(moves.length); sound.tumble(gone); if (left > 1) sound.hop(ids.length);
    crowd.current?.keep(ids, new Map(first && ids.length <= 15 ? ids.map((id) => [id, number(ALL[id].likes)]) : []));
    if (left > 1) { later(800, () => setBusy(false)); return; }
    later(1350, () => { sound.found(); crowd.current?.win(); });
    later(2300, () => {
      setEnded(true);
      onDone({ moves: next, trail: [...trail, left], helped: helped || help, perfect: !helped && !help && next.length <= puzzle.par });
    });
  }

  function hint() {
    const left = staying(puzzle, moves);
    const best = solve({ ...puzzle, crowd: left, banned: [...puzzle.banned, ...moves.map((m) => m.word)] }, 1, 2)?.[0];
    if (best) { setNot(false); enterHint(best); }
  }
  const enterHint = (word: string) => { if (!not) enter(word, true); };

  const press = (k: string) => { sound.key(); setNote(""); setLook(null); setTyped((t) => (k === "back" ? t.slice(0, -1) : t.length < 14 ? t + k : t)); };

  // A real keyboard works too: letters, Backspace, Enter, and minus for "not".
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || ended || busy || document.querySelector("dialog[open]")) return;
      if (/^[a-z]$/i.test(e.key)) press(e.key.toLowerCase());
      else if (e.key === "Backspace") press("back");
      else if (e.key === "-" && canNot) setNot((n) => !n);
      else if (e.key === "Enter" && typed && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); enter(known(typed) ? typed : ideas[0] ?? typed); }
    };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => keys.current(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  function touch(e: React.PointerEvent<HTMLCanvasElement>) {
    if (busy || won) return;
    const box = e.currentTarget.getBoundingClientRect(), hit = crowd.current?.at(e.clientX - box.left, e.clientY - box.top) ?? null;
    if (hit) sound.key();
    setLook(hit);
  }
  const seen = look && ALL[look.id];

  return (
    <div className={`round${ended ? " ended" : ""}`}>
      <div className="goal">
        <span className="face" aria-hidden="true">{target.face}</span>
        <div>
          <h2>{first ? `Get the ${target.name} to the front` : `Down to the ${target.name}`}</h2>
          <p>{first && <>{number(target.likes)} likes. </>}Don’t say {puzzle.banned.map((w, i) => <span key={w}>{i > 0 && ", "}<s>{w}</s></span>)}</p>
        </div>
        <b aria-live="polite" aria-label={first ? `Number ${now} in line` : `${now} left`}><Count value={now} /><small>{first ? "in line" : "left"}</small></b>
      </div>

      <div className="crowd">
        <canvas ref={canvas} onPointerDown={touch} role="img" aria-label={now <= 12 ? `Left: ${staying(puzzle, moves).map((id) => ALL[id].name).join(", ")}` : `A crowd of ${now}`} />
        {seen && (
          <p className={`look${look.y < 96 ? " under" : ""}`} style={{ "--x": `${look.x}px`, "--y": `${look.y}px` } as React.CSSProperties}>
            <b>{seen.name}</b> {look.id === puzzle.target ? "That’s yours. You find the words." : seen.words.filter((w) => !seen.names.includes(w)).slice(0, 9).join(", ")}
          </p>
        )}
      </div>

      {ended ? (
        <Result puzzle={puzzle} moves={moves} trail={trail} helped={helped} learn={learn} onAgain={onAgain}>
          {children({ moves, trail, helped, perfect: !helped && moves.length <= puzzle.par })}
        </Result>
      ) : (
        <div className={`desk${not ? " not" : ""}`}>
          <div className="line">
            {moves.map((m) => <span key={m.word} className={m.not ? "used out" : "used"}>{m.not && "not "}{m.word}</span>)}
            <span className="typing" aria-live="polite">{not && <em>not </em>}{typed}<i /></span>
          </div>
          <div className="ideas">
            {typed && ideas.map((w) => <button key={w} type="button" disabled={busy} onClick={() => enter(w)}>{w}</button>)}
            {typed && !ideas.length && <p>Nobody here has a word like that.</p>}
            {!typed && !won && <p key={note + moves.length}>{note || (moves.length ? "Another word that fits." : say)}</p>}
            {!typed && !won && moves.length > 0 && <button type="button" className="hint" disabled={busy || not} onClick={hint}>Help</button>}
          </div>
          <div className="keys">
            {ROWS.map((row, i) => (
              <div key={row}>
                {i === 2 && canNot && <button type="button" className="wide" aria-pressed={not} onClick={() => { sound.key(); setNot(!not); }}>not</button>}
                {[...row].map((k) => <button key={k} type="button" onClick={() => press(k)}>{k}</button>)}
                {i === 2 && <button type="button" className="wide" aria-label="Delete the last letter" onClick={() => press("back")}>⌫</button>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Result({ puzzle, moves, trail, helped, learn, onAgain, children }: { puzzle: Puzzle; moves: Move[]; trail: number[]; helped: boolean; learn?: string; onAgain: () => void; children: React.ReactNode }) {
  const n = moves.length, name = ALL[puzzle.target].name;
  const title = helped ? `You found the ${name}` : n === 1 ? "One word! Hole in one!" : n <= puzzle.par ? `${n} words. Superb!` : `Found in ${n} words`;
  return (
    <section className="result" aria-live="polite">
      <h2>{title}</h2>
      {(helped || n > puzzle.par) && <p>{helped ? "With a little help." : `It can be done in ${puzzle.par}.`}</p>}
      <ol>
        {moves.map((m, i) => <li key={m.word}><span className={m.not ? "used out" : "used"}>{m.not && "not "}{m.word}</span><i style={{ width: `${Math.max(3, Math.sqrt(trail[i + 1] / trail[0]) * 100)}%` }} /><b>{number(trail[i + 1])}</b></li>)}
      </ol>
      {learn && <p className="learn">{learn}</p>}
      <div className="acts">{children}{(helped || n > puzzle.par) && <button type="button" onClick={onAgain}>Do it better</button>}</div>
    </section>
  );
}
