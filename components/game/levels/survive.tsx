"use client";

import { useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { Btn, Conductor, listOf, Score, toggled, useSay, type GameProps } from "../kit";

// ----------------------------------------------------------------- Level 11

const YARD_PAR = P.yardPar();

export function MergeYard({ onWin }: GameProps) {
  const [stacks, setStacks] = useState<{ id: number; size: number }[]>([]);
  const [turn, setTurn] = useState(0);
  const [cost, setCost] = useState(0);
  const [ids, setIds] = useState(1);
  const [on, setOn] = useState<ReadonlySet<number>>(new Set());
  const [said, say] = useSay("Take the first delivery. Merging rewrites every crate in the stacks you pick, so choose small ones.");
  const full = stacks.length > P.YARD_LIMIT;
  const done = turn === P.YARD_BATCHES && !full;
  const picked = stacks.filter((s) => on.has(s.id));
  const size = picked.reduce((n, s) => n + s.size, 0);

  const deliver = () => {
    setStacks([...stacks, { id: ids, size: 1 }]); setIds(ids + 1); setTurn(turn + 1);
    if (stacks.length + 1 > P.YARD_LIMIT) say("Five stacks, and only four may stand. Tap two or more, then merge them.", "bad");
    else play("tap");
  };
  const merge = () => {
    const rest = stacks.filter((s) => !on.has(s.id));
    setStacks([...rest, { id: ids, size }].sort((a, b) => b.size - a.size)); setIds(ids + 1);
    setCost(cost + size); setOn(new Set());
    const lopsided = Math.max(...picked.map((s) => s.size)) >= 4 && Math.min(...picked.map((s) => s.size)) === 1;
    say(lopsided ? `${size} crates rewritten, most of them only to add a little one. Leave the big stacks alone if you can.` : `${size} crates rewritten.`, lopsided ? "bad" : "good");
  };
  const restart = () => { setStacks([]); setTurn(0); setCost(0); setOn(new Set()); say("An empty yard. Merge things of the same size, and as late as you can."); };

  return (
    <div>
      <Score>delivery <b>{turn}</b> of {P.YARD_BATCHES}, <b>{cost}</b> crates rewritten, best is {YARD_PAR}</Score>
      <div className="g-yard">
        {stacks.map((s) => (
          <button key={s.id} type="button" aria-pressed={on.has(s.id)} aria-label={`Stack of ${s.size}`} onClick={() => { play("tap"); setOn(toggled(on, s.id)); }}>
            <span className="pile">{Array.from({ length: s.size }, (_, i) => <i key={i} />)}</span><b>{s.size}</b>
          </button>
        ))}
        {Array.from({ length: Math.max(0, P.YARD_LIMIT - stacks.length) }, (_, i) => <span key={`e${i}`} className="empty">free</span>)}
      </div>
      <Conductor said={said}>
        {done ? (
          <>
            {cost > YARD_PAR + 2 && <Btn onClick={restart}>Try for fewer</Btn>}
            <Btn kind="go" onClick={() => onWin(cost <= YARD_PAR + 2 ? 3 : cost <= YARD_PAR + 8 ? 2 : 1, `12 deliveries with ${cost} crates rewritten. The best plan rewrites ${YARD_PAR}.`)}>Collect the wagon</Btn>
          </>
        ) : (
          <>
            <Btn onClick={merge} disabled={picked.length < 2}>{picked.length > 1 ? `Merge, rewrite ${size}` : "Merge"}</Btn>
            <Btn kind="go" onClick={deliver} disabled={full || turn === P.YARD_BATCHES}>Take a delivery</Btn>
          </>
        )}
      </Conductor>
    </div>
  );
}

// ----------------------------------------------------------------- Level 12

const OFF = { refresh: false, save: false, log: false };

export function Storm({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const r = P.STORM_ROUNDS[round];
  const [s, setS] = useState(() => P.stormStart(r));
  const [act, setAct] = useState(OFF);
  const [fail, setFail] = useState(false);
  const [slips, setSlips] = useState(0);
  const [flash, setFlash] = useState(0);
  const [said, say] = useSay(r.ask);
  const done = s.hour === r.hours.length;
  const cost = (act.refresh ? P.COST.refresh : 0) + (act.save ? P.COST.save : 0) + (act.log ? P.COST.log : 0);

  const pass = () => {
    const event = r.hours[s.hour];
    const out = P.stormStep(r, s, act);
    if (out.fail === "coal") return say("Not enough coal left for that.", "bad");
    setS(out.state);
    // An open log book stays open, so nobody has to tick it every hour.
    setAct({ ...OFF, log: act.log && out.state.coal > 0 });
    if (event === "storm") { setFlash(flash + 1); play("boom"); }
    if (out.fail) {
      setFail(true); setSlips(slips + 1);
      return say(out.fail === "visitor" ? "The visitor asked for a parcel still on the desk. It has arrived, but nobody can find it until it is on the shelf." : `Lightning! ${out.state.desk + out.state.shelf - out.state.logged} parcels were only in memory. They are gone.`, "bad");
    }
    if (out.state.hour === r.hours.length) return say(round ? "Nothing lost, and the log book cost a third of what the strongbox would have." : "Everyone served and nothing lost, but the timing had to be perfect.", "good");
    if (event === "storm") say(act.log && !act.save ? "Lightning! The shelves are bare, so you read the log book back. Every parcel is recovered." : "Lightning! Everything was in the strongbox. Nothing lost.", "good");
    else if (event === "visitor") say("The visitor found every parcel.", "good");
    else play("tap");
  };
  const again = (n: number) => {
    setRound(n); setS(P.stormStart(P.STORM_ROUNDS[n])); setAct(OFF); setFail(false);
    say(P.STORM_ROUNDS[n].ask);
  };

  const pile = ({ name, note, n, kind }: { name: string; note: string; n: number; kind: string }) => (
    <div className={kind}><b>{name}</b><small>{note}</small><span>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span><em>{n}</em></div>
  );
  const lever = ({ name, label, hint, price }: { name: keyof typeof OFF; label: string; hint: string; price: number }) => (
    <button type="button" aria-pressed={act[name]} disabled={done || fail} onClick={() => { play("tap"); setAct({ ...act, [name]: !act[name] }); }}><b>{label}</b><span>{hint}</span><em>{price} coal</em></button>
  );

  return (
    <div className="g-stormbox">
      {flash > 0 && <span key={flash} className="g-flash" aria-hidden="true" />}
      <Score round={round} rounds={2}><strong>{r.title}</strong> <span className="g-coal"><b>{s.coal}</b> coal left</span></Score>
      <ol className="g-hours">
        {r.hours.map((h, i) => {
          const known = r.forecast || h === "visitor" || i < s.hour || (fail && i === s.hour);
          return <li key={i} className={`${i < s.hour ? "past" : i === s.hour ? "now" : ""} ${known ? h : "unknown"}`}><small>Hour {i + 1}</small><b>{!known ? "?" : h === "calm" ? "Calm" : h === "visitor" ? "Visitor" : "Storm"}</b></li>;
        })}
      </ol>
      <div className="g-piles">
        {pile({ name: "Desk", note: "arrived, cannot be found", n: s.desk, kind: "desk" })}
        {pile({ name: "Shelf", note: "can be found, not safe", n: s.shelf, kind: "shelf" })}
        {pile({ name: "Strongbox", note: "safe for good", n: s.safe, kind: "strong" })}
        {r.log && pile({ name: "Log book", note: "unsafe parcels noted down", n: s.logged, kind: "book" })}
      </div>
      <div className="g-machines three">
        {lever({ name: "refresh", label: "Put on the shelf", hint: "desk to shelf", price: P.COST.refresh })}
        {lever({ name: "save", label: "Lock in the strongbox", hint: "everything becomes safe", price: P.COST.save })}
        {r.log && lever({ name: "log", label: "Keep the log book", hint: "note this hour’s two parcels", price: P.COST.log })}
      </div>
      <Conductor said={said}>
        {fail ? <Btn kind="go" onClick={() => again(round)}>Try that day again</Btn>
          : done ? <Btn kind="go" onClick={() => (round ? onWin(P.starsFor(slips, 2, 4), "Findable and safe are two different promises. You kept both.") : again(1))}>{round ? "Collect the wagon" : "Next day"}</Btn>
          : <Btn kind="go" onClick={pass}>Let the hour pass{cost ? `, ${cost} coal` : ""}</Btn>}
      </Conductor>
    </div>
  );
}

// ----------------------------------------------------------------- Level 13

export function SpareEngines({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const r = P.SPARE_ROUNDS[round];
  const [placed, setPlaced] = useState<string[][]>(() => r.engines.map(() => []));
  const [hand, setHand] = useState<string | null>("A");
  const [slips, setSlips] = useState(0);
  const [down, setDown] = useState<string | null>(null);
  const [tested, setTested] = useState<string[]>([]);
  const [said, say] = useSay(r.ask);
  const count = (shard: string) => placed.flat().filter((x) => x === shard).length;
  const left = r.shards.reduce((n, shard) => n + r.copies - count(shard), 0);
  const losses = P.lossesOf(r, placed);
  const safe = tested.length === losses.length;

  const change = (next: string[][]) => { setPlaced(next); setTested([]); setDown(null); };
  const load = (e: number) => {
    if (!hand || count(hand) === r.copies) return say("Pick a part from the tray first.", "bad");
    if (placed[e].length === r.slots) return say(`${r.engines[e].name} is full.`, "bad");
    const next = placed.map((p, i) => (i === e ? [...p, hand] : p));
    change(next); play("tap");
    if (next.flat().filter((x) => x === hand).length === r.copies) setHand(r.shards.find((x) => next.flat().filter((y) => y === x).length < r.copies) ?? null);
  };
  const unload = (e: number, slot: number) => { setHand(placed[e][slot]); change(placed.map((p, i) => (i === e ? p.filter((_, n) => n !== slot) : p))); play("tap"); };
  const breakOne = () => {
    const l = losses[tested.length];
    setDown(l.down); play("boom");
    if (l.lost.length) { setSlips(slips + 1); setTested([]); return say(`${l.down} is down, and part ${listOf(l.lost)} is gone. Both copies were there. Tap a loaded part to move it.`, "bad"); }
    setTested([...tested, l.down]);
    say(tested.length + 1 === losses.length ? `${l.down} is down too, and still nothing is lost. Whichever fails, the search goes on.` : `${l.down} is down. Every part still has a copy running. Now the next one.`, "good");
  };
  const next = () => {
    if (round) return onWin(P.starsFor(slips), "Any engine, even a whole town, can fail and every search still works.");
    const n = P.SPARE_ROUNDS[1];
    setRound(1); setPlaced(n.engines.map(() => [])); setHand("A"); setTested([]); setDown(null);
    say(n.ask);
  };

  return (
    <div>
      <Score round={round} rounds={2}><strong>{r.title}</strong></Score>
      <div className="g-tray" role="group" aria-label="Parts still to load">
        {r.shards.map((shard) => <button key={shard} type="button" aria-pressed={hand === shard} disabled={count(shard) === r.copies} onClick={() => { play("tap"); setHand(shard); }}><b className={`sh ${shard}`}>{shard}</b><small>{r.copies - count(shard)} left</small></button>)}
      </div>
      <div className={`g-engines n${r.engines.length}`}>
        {r.engines.map((e, i) => {
          const off = down !== null && (r.byTown ? e.town : e.name) === down;
          return (
            <div key={e.name} className={`${off ? "off" : ""} ${e.town.toLowerCase()}`}>
              <b>{e.name}</b>{e.town && <small>{e.town}</small>}
              <div>
                {Array.from({ length: r.slots }, (_, n) => placed[i][n]
                  ? <button key={n} type="button" className={`sh ${placed[i][n]}`} aria-label={`Take part ${placed[i][n]} off ${e.name}`} onClick={() => unload(i, n)}>{placed[i][n]}</button>
                  : <button key={n} type="button" className="slot" aria-label={`Load ${e.name}`} onClick={() => load(i)}>+</button>)}
              </div>
              {off && <em>broken down</em>}
            </div>
          );
        })}
      </div>
      <Conductor said={said}>
        {safe ? <Btn kind="go" onClick={next}>{round ? "Collect the wagon" : "Next journey"}</Btn>
          : <Btn kind="go" disabled={left > 0} onClick={breakOne}>{left > 0 ? `${left} still to load` : `Break ${losses[tested.length].down}`}</Btn>}
      </Conductor>
    </div>
  );
}
