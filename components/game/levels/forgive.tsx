"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { Btn, Conductor, listOf, Score, toggled, useSay, type GameProps } from "../kit";

// ------------------------------------------------------------------ Level 8

const ALPHABET = "abcdefghijklmnopqrstuvwxyz".split("");

export function SignPainter({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [word, setWord] = useState(P.SIGNS[0].from);
  const [spot, setSpot] = useState<{ kind: "letter" | "gap"; at: number } | null>(null);
  const [strokes, setStrokes] = useState(0);
  const [extra, setExtra] = useState(0);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const [said, say] = useSay("Tap a letter to change or remove it. Tap a gap to add one.");
  const quiz = round === P.SIGNS.length;
  const sign = P.SIGNS[Math.min(round, P.SIGNS.length - 1)];
  const solved = !quiz && word === sign.to;

  const paint = (next: string) => {
    setWord(next); setSpot(null); setStrokes(strokes + 1);
    if (next === sign.to) say(strokes + 1 === sign.par ? `Fixed in ${sign.par} ${sign.par === 1 ? "stroke" : "strokes"}, the fewest possible.` : `Fixed in ${strokes + 1} strokes. It can be done in ${sign.par}.`, "good");
    else play("tap");
  };
  const type = (l: string) => {
    if (!spot || solved) return;
    if (spot.kind === "letter" && word[spot.at] === l) return setSpot(null);
    paint(word.slice(0, spot.at) + l + word.slice(spot.at + (spot.kind === "letter" ? 1 : 0)));
  };
  const remove = () => { if (spot?.kind === "letter") paint(word.slice(0, spot.at) + word.slice(spot.at + 1)); };

  // A real keyboard works too. The ref keeps one listener on the latest handlers.
  const keys = useRef({ type, remove });
  useEffect(() => { keys.current = { type, remove }; });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-z]$/i.test(e.key)) keys.current.type(e.key.toLowerCase());
      if (e.key === "Backspace" || e.key === "Delete") keys.current.remove();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  const next = () => {
    setExtra(extra + strokes - sign.par); setStrokes(0); setRound(round + 1); setSpot(null);
    if (round + 1 < P.SIGNS.length) { setWord(P.SIGNS[round + 1].from); say("Next sign."); }
    else say(<>Last one. Someone searched for <b>{P.REACH.typed}</b> and one mistake is allowed. Which words does that reach?</>);
  };
  const check = () => {
    const wrong = P.REACH.words.filter((w) => P.reachable(w) !== picked.has(w));
    if (wrong.length) { setExtra(extra + 1); return say(P.reachable(wrong[0]) ? <>You are missing one that is a single stroke away.</> : <>“{wrong[0]}” needs more than one stroke. Count them.</>, "bad"); }
    setChecked(true);
    say("Right. “train” is two strokes away, so allowing one mistake misses it, while “crane” gets in. Forgiveness is a trade.", "good");
  };

  if (quiz) {
    return (
      <div>
        <Score round={3} rounds={4}><b>{P.REACH.typed}</b> with one mistake allowed</Score>
        <div className="g-words">{P.REACH.words.map((w) => <button key={w} type="button" aria-pressed={picked.has(w)} disabled={checked} onClick={() => { play("tap"); setPicked(toggled(picked, w)); }}>{w}</button>)}</div>
        <Conductor said={said}>
          {checked ? <Btn kind="go" onClick={() => onWin(P.starsFor(extra, 2, 5), "You can now measure how wrong a word is.")}>Collect the wagon</Btn> : <Btn kind="go" onClick={check} disabled={!picked.size}>Check</Btn>}
        </Conductor>
      </div>
    );
  }

  return (
    <div>
      <Score round={round} rounds={4}><b>{strokes}</b> strokes, best is {sign.par}</Score>
      <div className="g-sign">
        <div className="board">
          {[...word, ""].map((c, i) => (
            <span key={i}>
              <button type="button" className={`plus ${spot?.kind === "gap" && spot.at === i ? "on" : ""}`} disabled={solved} aria-label={`Add a letter at position ${i + 1}`} onClick={() => { play("tap"); setSpot({ kind: "gap", at: i }); }}>+</button>
              {c && <button type="button" className={`ltr ${spot?.kind === "letter" && spot.at === i ? "on" : ""}`} disabled={solved} aria-label={`Letter ${c}, position ${i + 1}`} onClick={() => { play("tap"); setSpot({ kind: "letter", at: i }); }}>{c}</button>}
            </span>
          ))}
        </div>
        <p>should read <b>{sign.to}</b></p>
      </div>
      <div className="g-keys" aria-label="Letters">
        {ALPHABET.map((l) => <button key={l} type="button" disabled={!spot || solved} onClick={() => type(l)}>{l}</button>)}
        <button type="button" className="wide" disabled={spot?.kind !== "letter" || solved} onClick={remove}>Remove</button>
      </div>
      <Conductor said={said}>
        {solved ? <Btn kind="go" onClick={next}>Next</Btn> : strokes > 0 && <Btn onClick={() => { setWord(sign.from); setStrokes(0); setSpot(null); say("Fresh paint. Try again."); }}>Start this sign again</Btn>}
      </Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 9

const TREE = P.buildTree();
const NODES = P.walk(TREE);
const HITS = P.fuzzyHits();
const NX = (n: P.TrieNode) => 26 + n.depth * 56;
const NY = (n: P.TrieNode) => 24 + n.row * 42;

export function DeadTracks({ onWin }: GameProps) {
  const [closed, setClosed] = useState<string[]>([]);
  const [slips, setSlips] = useState(0);
  const [said, say] = useSay(<>Read along the tracks to spell each word. Tap a letter to close it and everything after it.</>);
  const best = useMemo(() => P.perfectCuts(TREE).length, []);
  const isShut = (path: string) => closed.some((c) => path.startsWith(c));
  const open = P.PRUNE_WORDS.filter((w) => !isShut(w));
  const done = open.length === HITS.length;

  const tap = (n: P.TrieNode) => {
    if (n.depth === 0 || isShut(n.path) || done) return;
    const lost = HITS.filter((w) => w.startsWith(n.path));
    if (lost.length) { setSlips(slips + 1); return say(<>Keep that one open. It leads to “{lost[0]}”, which is one mistake from “trin”.</>, "bad"); }
    const gone = open.filter((w) => w.startsWith(n.path));
    setClosed([...closed, n.path]);
    if (open.length - gone.length === HITS.length) return say(`Only ${listOf(HITS)} are left. Those are the words “trin” could have meant.`, "good");
    say(gone.length > 1 ? `One gate, ${gone.length} words ruled out: ${listOf(gone)}.` : `“${gone[0]}” is out.${n.depth > 2 ? " Could you have closed it earlier?" : ""}`, "good");
  };

  return (
    <div>
      <Score><b>trin</b> with one mistake allowed: <b>{closed.length}</b> gates closed, best is {best}</Score>
      <div className="g-tree">
        <svg viewBox="0 0 460 432" role="group" aria-label="A tree of ten words">
          {NODES.flatMap((n) => n.children.map((k) => (
            <path key={k.path} d={`M${NX(n)} ${NY(n)}C${NX(n) + 30} ${NY(n)} ${NX(k) - 30} ${NY(k)} ${NX(k)} ${NY(k)}`} className={`track ${isShut(k.path) ? "shut" : ""}`} />
          )))}
          {NODES.map((n) => {
            const shut = isShut(n.path), gate = closed.includes(n.path);
            return (
              <g key={n.path} transform={`translate(${NX(n)} ${NY(n)})`} className={`node ${shut ? "shut" : ""} ${n.word ? "word" : ""} ${done && !shut ? "live" : ""}`}
                 role={n.depth ? "button" : undefined} tabIndex={n.depth && !shut && !done ? 0 : undefined} aria-label={n.depth ? `Close everything that starts with ${n.path}` : undefined}
                 onClick={() => tap(n)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(n); } }}>
                {n.depth > 0 && <rect x="-26" y="-20" width="52" height="40" fill="transparent" />}
                <circle r={n.depth ? 15 : 8} /><text dy="5.5">{n.letter}</text>
                {gate && <path d="M-11-11L11 11M11-11L-11 11" className="x" />}
                {n.word && <text x="23" dy="5" className="label">{n.path}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <Conductor said={said}>
        {done && <Btn kind="go" onClick={() => onWin(P.starsFor(slips + Math.max(0, closed.length - best - 1), 1, 4), `${closed.length} gates ruled out ${P.PRUNE_WORDS.length - HITS.length} words.`)}>Collect the wagon</Btn>}
      </Conductor>
    </div>
  );
}

// ----------------------------------------------------------------- Level 10

const ROOT = P.buildRegions();

export function MapBoxes({ onWin }: GameProps) {
  const [queue, setQueue] = useState<P.Region[]>([ROOT]);
  const [past, setPast] = useState<{ region: P.Region; how: "in" | "out" | "cross" }[]>([]);
  const [slips, setSlips] = useState(0);
  const [said, say] = useSay("Which stations are inside the white frame? The glowing box holds all 32. Start there.");
  const now = queue[0];
  const looked = past.filter((p) => p.how === "cross" && !p.region.kids.length).flatMap((p) => p.region.pts);
  const taken = [...past.filter((p) => p.how === "in").flatMap((p) => p.region.pts), ...looked.filter((p) => P.inside(p, P.MAP_QUERY))];
  const skipped = past.filter((p) => p.how === "out").flatMap((p) => p.region.pts);

  const choose = (how: "in" | "out" | "cross") => {
    const truth = P.relation(now.box, P.MAP_QUERY);
    if (how !== truth) {
      setSlips(slips + 1);
      return say({ in: "This box is completely inside the frame. No need to look at a single dot.", out: "This box does not touch the frame at all. Skip it.", cross: "The edge of the frame runs through this box, so some dots may be in and some out. Open it." }[truth], "bad");
    }
    setPast([...past, { region: now, how }]);
    const rest = [...(how === "cross" ? now.kids : []), ...queue.slice(1)];
    setQueue(rest);
    if (!rest.length) return say("Every box is settled. Count what you had to look at.", "good");
    if (how === "in") say(`${now.pts.length} stations taken at once.`, "good");
    else if (how === "out") say(`${now.pts.length} stations skipped at once.`, "good");
    else if (now.kids.length) say(`Split in two, ${now.kids[0].pts.length} stations in each half.`);
    else say(`A smallest box. You check its ${now.pts.length} stations one by one.`);
  };

  const B = (b: P.Box) => ({ x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 });
  return (
    <div>
      <Score><b>{taken.length}</b> found, <b>{looked.length}</b> checked one by one, <b>{skipped.length}</b> skipped</Score>
      <div className="g-map">
        <svg viewBox="0 0 100 100" role="img" aria-label="A map with 32 stations and a search frame">
          <rect width="100" height="100" className="land" />
          <path d="M-2 72Q20 58 38 78T74 70 102 52" className="river" />
          <path d="M0 40Q30 30 52 44T102 20M40 0Q48 40 30 102" className="line" />
          {past.filter((p) => p.how !== "cross" || !p.region.kids.length).map((p) => <rect key={p.region.id} {...B(p.region.box)} className={`done ${p.how}`} rx="1" />)}
          <rect {...B(P.MAP_QUERY)} className="frame" />
          {P.MAP_POINTS.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="1.7" className={taken.includes(p) ? "got" : skipped.includes(p) || looked.includes(p) ? "no" : ""} />)}
          {now && <rect key={now.id} {...B(now.box)} className="now" rx="1" />}
        </svg>
      </div>
      <Conductor said={said}>
        {now ? <><Btn onClick={() => choose("in")}>Take all</Btn><Btn onClick={() => choose("cross")}>Open it</Btn><Btn onClick={() => choose("out")}>Skip all</Btn></>
          : <Btn kind="go" onClick={() => onWin(P.starsFor(slips, 2, 5), `${taken.length} stations found and only ${looked.length} of 32 checked by hand.`)}>Collect the wagon</Btn>}
      </Conductor>
    </div>
  );
}
