"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { useGlide } from "../glide";
import { Btn, Conductor, listOf, Score, toggled, useSay, type GameProps } from "../kit";

// ------------------------------------------------------------------ Level 8

const ALPHABET = "abcdefghijklmnopqrstuvwxyz".split("");

/** Each letter keeps its own name, so the others slide aside when one is added. */
interface Tile { c: string; id: number }
let made = 0;
const tilesOf = (word: string): Tile[] => [...word].map((c) => ({ c, id: made++ }));

export function SignPainter({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState(() => tilesOf(P.SIGNS[0].from));
  const word = tiles.map((t) => t.c).join("");
  const box = useGlide<HTMLDivElement>();
  const [spot, setSpot] = useState<{ kind: "letter" | "gap"; at: number } | null>(null);
  const [strokes, setStrokes] = useState(0);
  const [extra, setExtra] = useState(0);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const [said, say] = useSay("A letter is missing. Tap the + where it belongs, then choose the letter.");
  const quiz = round === P.SIGNS.length;
  const sign = P.SIGNS[Math.min(round, P.SIGNS.length - 1)];
  const solved = !quiz && word === sign.to;

  const paint = (made: Tile[]) => {
    const next = made.map((t) => t.c).join("");
    setTiles(made); setSpot(null); setStrokes(strokes + 1);
    if (next === sign.to) say(strokes + 1 === sign.par ? `Fixed in ${sign.par} ${sign.par === 1 ? "stroke" : "strokes"}, the fewest possible.` : `Fixed in ${strokes + 1} strokes. It can be done in ${sign.par}.`, "good");
    else play("tap");
  };
  const type = (l: string) => {
    if (!spot || solved) return;
    if (spot.kind === "letter" && word[spot.at] === l) return setSpot(null);
    paint([...tiles.slice(0, spot.at), ...tilesOf(l), ...tiles.slice(spot.at + (spot.kind === "letter" ? 1 : 0))]);
  };
  const remove = () => { if (spot?.kind === "letter") paint(tiles.filter((_, i) => i !== spot.at)); };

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
    if (round + 1 < P.SIGNS.length) { setTiles(tilesOf(P.SIGNS[round + 1].from)); say(round ? "Last sign. This one needs two strokes." : "Now there are letters too many. Tap a letter, then Remove."); }
    else say(<>Someone typed <b>{P.REACH.typed}</b>. Which of these words could they have meant, if they made just one mistake? Tap them all.</>);
  };
  const check = () => {
    const wrong = P.REACH.words.filter((w) => P.reachable(w) !== picked.has(w));
    if (wrong.length) { setExtra(extra + 1); return say(P.reachable(wrong[0]) ? <>You are missing one. Try changing just one letter of “{P.REACH.typed}”.</> : <>“{wrong[0]}” needs more than one stroke.</>, "bad"); }
    setChecked(true);
    say("Right. “train” needs two strokes, so allowing one mistake misses it, while “crane” gets in. Being kind to typing mistakes has a price.", "good");
  };

  if (quiz) {
    return (
      <div>
        <Score round={3} rounds={4}><b>{P.REACH.typed}</b> with one mistake allowed</Score>
        <div className="g-words">{P.REACH.words.map((w) => <button key={w} type="button" aria-pressed={picked.has(w)} disabled={checked} onClick={() => { play("tap"); setPicked(toggled(picked, w)); }}>{w}</button>)}</div>
        <Conductor said={said} hint={checked ? undefined : () => say("Take “trane” and change one letter at a time. t to c gives “crane”. Two more words are one change away.")}>
          {checked ? <Btn kind="go" onClick={() => onWin(P.starsFor(extra, 2, 5), "Now you can tell how wrong a word is.")}>Collect the wagon</Btn> : <Btn kind="go" onClick={check} disabled={!picked.size}>Check</Btn>}
        </Conductor>
      </div>
    );
  }

  return (
    <div ref={box}>
      <Score round={round} rounds={4}><b>{strokes}</b> strokes, best is {sign.par}</Score>
      <div className="g-sign">
        <div className="board">
          {[...tiles, null].map((t, i) => { const c = t?.c; return (
            <span key={t ? t.id : "end"} data-glide={t ? `t${t.id}` : "end"}>
              <button type="button" className={`plus ${spot?.kind === "gap" && spot.at === i ? "on" : ""}`} disabled={solved} aria-label={`Add a letter at position ${i + 1}`} onClick={() => { play("tap"); setSpot({ kind: "gap", at: i }); }}>+</button>
              {c && <button type="button" className={`ltr ${spot?.kind === "letter" && spot.at === i ? "on" : ""}`} disabled={solved} aria-label={`Letter ${c}, position ${i + 1}`} onClick={() => { play("tap"); setSpot({ kind: "letter", at: i }); }}>{c}</button>}
            </span>
          ); })}
        </div>
        <p>should read <b>{sign.to}</b></p>
      </div>
      <div className="g-keys" aria-label="Letters">
        {ALPHABET.map((l) => <button key={l} type="button" disabled={!spot || solved} onClick={() => type(l)}>{l}</button>)}
        <button type="button" className="wide" disabled={spot?.kind !== "letter" || solved} onClick={remove}>Remove</button>
      </div>
      <Conductor said={said} hint={solved ? undefined : () => say(["An “a” is missing between “e” and “r”.", "Take away one g and one n.", "One k should be a c, and an i is missing near the end."][round])}>
        {solved ? <Btn kind="go" onClick={next}>Next</Btn> : strokes > 0 && <Btn onClick={() => { setTiles(tilesOf(sign.from)); setStrokes(0); setSpot(null); say("Fresh paint. Try again."); }}>Start this sign again</Btn>}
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
  const [said, say] = useSay(<>Follow a track from left to right and it spells a word. No word here starting with “c” is close to “trin”, so tap the c to close it.</>);
  const best = useMemo(() => P.perfectCuts(TREE).length, []);
  const isShut = (path: string) => closed.some((c) => path.startsWith(c));
  const open = P.PRUNE_WORDS.filter((w) => !isShut(w));
  const done = open.length === HITS.length;

  const tap = (n: P.TrieNode) => {
    if (n.depth === 0 || isShut(n.path) || done) return;
    const lost = HITS.filter((w) => w.startsWith(n.path));
    if (lost.length) { setSlips(slips + 1); return say(<>Keep that one open. It leads to “{lost[0]}”, and that is only one mistake away from “trin”.</>, "bad"); }
    const gone = open.filter((w) => w.startsWith(n.path));
    setClosed([...closed, n.path]);
    if (open.length - gone.length === HITS.length) return say(`Only ${listOf(HITS)} are left. Those are the words they could have meant.`, "good");
    say(gone.length > 1 ? `One gate, ${gone.length} words ruled out: ${listOf(gone)}.` : `“${gone[0]}” is out.${n.depth > 2 ? " Could you have closed it earlier?" : ""}`, "good");
  };

  return (
    <div>
      <Score>Someone typed <b>trin</b>. You closed <b>{closed.length}</b> gates, best is {best}</Score>
      <div className="g-tree">
        <svg viewBox="0 0 460 432" role="group" aria-label="A tree of ten words">
          {NODES.flatMap((n) => n.children.map((k) => (
            <path key={k.path} d={`M${NX(n)} ${NY(n)}C${NX(n) + 30} ${NY(n)} ${NX(k) - 30} ${NY(k)} ${NX(k)} ${NY(k)}`} className={`track ${isShut(k.path) ? "shut" : ""}`} style={{ transitionDelay: `${k.depth * 45}ms` }} />
          )))}
          {NODES.map((n) => {
            const shut = isShut(n.path), gate = closed.includes(n.path);
            return (
              <g key={n.path} transform={`translate(${NX(n)} ${NY(n)})`} style={{ transitionDelay: `${n.depth * 45}ms` }} className={`node ${shut ? "shut" : ""} ${n.word ? "word" : ""} ${done && !shut ? "live" : ""}`}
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
      <Conductor said={said} hint={done ? undefined : () => { const next = P.perfectCuts(TREE).find((c) => !isShut(c)); say(<>No word that starts with “{next}” is one mistake away from “trin”. Close it at the “{next?.slice(-1)}”.</>); }}>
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
  const [said, say] = useSay("Look at the glowing yellow box. Is all of it inside the white frame, only part of it, or none of it?");
  const now = queue[0];
  const looked = past.filter((p) => p.how === "cross" && !p.region.kids.length).flatMap((p) => p.region.pts);
  const taken = [...past.filter((p) => p.how === "in").flatMap((p) => p.region.pts), ...looked.filter((p) => P.inside(p, P.MAP_QUERY))];
  const skipped = past.filter((p) => p.how === "out").flatMap((p) => p.region.pts);

  const choose = (how: "in" | "out" | "cross") => {
    const truth = P.relation(now.box, P.MAP_QUERY);
    if (how !== truth) {
      setSlips(slips + 1);
      return say({ in: "The whole box is inside the frame, so every dot in it counts.", out: "The box does not touch the frame at all.", cross: "Part of the box is inside the frame and part of it is outside." }[truth], "bad");
    }
    setPast([...past, { region: now, how }]);
    const rest = [...(how === "cross" ? now.kids : []), ...queue.slice(1)];
    setQueue(rest);
    if (!rest.length) return say("All done. The yellow dots are the stations inside the frame.", "good");
    if (how === "in") say(`${now.pts.length} stations found in one go. You did not look at a single dot.`, "good");
    else if (how === "out") say(`${now.pts.length} stations ruled out in one go.`, "good");
    else if (now.kids.length) say("Only part of it, so we cut the box in half. Now the same question for the first half.");
    else say(`This box is tiny, so its ${now.pts.length} stations were checked one by one.`);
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
          {now && <rect {...B(now.box)} style={B(now.box)} className="now" rx="1" />}
        </svg>
      </div>
      <Conductor said={said} hint={now ? () => say("Follow the four sides of the yellow box. If the white line cuts through it, the answer is “Part of it”.") : undefined}>
        {now ? <><Btn onClick={() => choose("in")}>All of it</Btn><Btn onClick={() => choose("cross")}>Part of it</Btn><Btn onClick={() => choose("out")}>None of it</Btn></>
          : <Btn kind="go" onClick={() => onWin(P.starsFor(slips, 2, 5), `${taken.length} stations found and only ${looked.length} of 32 checked by hand.`)}>Collect the wagon</Btn>}
      </Conductor>
    </div>
  );
}
