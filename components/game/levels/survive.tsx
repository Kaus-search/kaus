"use client";

import { useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { useGlide } from "../glide";
import { Btn, Conductor, listOf, Score, toggled, useSay, type GameProps } from "../kit";

// ----------------------------------------------------------------- Level 11

const YARD_PAR = P.yardPar();

export function MergeYard({ onWin }: GameProps) {
  const [stacks, setStacks] = useState<{ id: number; size: number; crates: number[] }[]>([]);
  const [turn, setTurn] = useState(0);
  const [cost, setCost] = useState(0);
  const [ids, setIds] = useState(1);
  const [on, setOn] = useState<ReadonlySet<number>>(new Set());
  const [said, say] = useSay("Take the first delivery. Each one makes a new stack.");
  const box = useGlide<HTMLDivElement>();
  const full = stacks.length > P.YARD_LIMIT;
  const done = turn === P.YARD_BATCHES && !full;
  const picked = stacks.filter((s) => on.has(s.id));
  const size = picked.reduce((n, s) => n + s.size, 0);

  const deliver = () => {
    setStacks([...stacks, { id: ids, size: 1, crates: [turn] }]); setIds(ids + 1); setTurn(turn + 1);
    if (stacks.length + 1 > P.YARD_LIMIT) say("Five stacks, but only four fit. Tap two or more stacks, then join them. Every crate you pick has to be moved, so pick small stacks.", "bad");
    else play("tap");
  };
  const merge = () => {
    const rest = stacks.filter((s) => !on.has(s.id));
    setStacks([...rest, { id: ids, size, crates: picked.flatMap((s) => s.crates) }].sort((a, b) => b.size - a.size)); setIds(ids + 1);
    setCost(cost + size); setOn(new Set());
    const lopsided = Math.max(...picked.map((s) => s.size)) >= 4 && Math.min(...picked.map((s) => s.size)) === 1;
    say(lopsided ? `You moved ${size} crates just to add a little one. Leave the big stacks alone if you can.` : `${size} crates moved.`, lopsided ? "bad" : "good");
  };
  const restart = () => { setStacks([]); setTurn(0); setCost(0); setOn(new Set()); say("An empty yard. Join stacks of the same size, and only when you must."); };

  return (
    <div ref={box}>
      <Score>Delivery <b>{turn}</b> of {P.YARD_BATCHES}, <b>{cost}</b> crates moved, best is {YARD_PAR}</Score>
      <div className="g-yard">
        {stacks.map((s) => (
          <button key={s.id} type="button" aria-pressed={on.has(s.id)} aria-label={`Stack of ${s.size}`} onClick={() => { play("tap"); setOn(toggled(on, s.id)); }}>
            <span className="pile">{s.crates.map((c) => <i key={c} data-glide={`c${c}`} />)}</span><b>{s.size}</b>
          </button>
        ))}
        {Array.from({ length: Math.max(0, P.YARD_LIMIT - stacks.length) }, (_, i) => <span key={`e${i}`} className="empty">free</span>)}
      </div>
      <Conductor said={said} hint={done ? undefined : () => say(full ? "Tap all the stacks that have just 1 crate, then join them." : "There is still room, so take the next delivery. Join stacks only when the yard is too full.")}>
        {done ? (
          <>
            {cost > YARD_PAR + 2 && <Btn onClick={restart}>Try for fewer</Btn>}
            <Btn kind="go" onClick={() => onWin(cost <= YARD_PAR + 2 ? 3 : cost <= YARD_PAR + 8 ? 2 : 1, `12 deliveries, ${cost} crates moved. The best plan moves ${YARD_PAR}.`)}>Collect the wagon</Btn>
          </>
        ) : (
          <>
            <Btn onClick={merge} disabled={picked.length < 2}>{picked.length > 1 ? `Join, moving ${size}` : "Join stacks"}</Btn>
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
  const box = useGlide<HTMLDivElement>();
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
      return say(out.fail === "visitor" ? "The visitor could not find a parcel. It was still on the desk, and visitors only look on the shelf." : `Lightning! ${out.state.desk + out.state.shelf - out.state.logged} parcels were not in the strongbox. They are gone.`, "bad");
    }
    if (out.state.hour === r.hours.length) return say(round ? "Nothing lost, and the log book cost far less than the strongbox." : "Everyone served and nothing lost, but the timing had to be perfect.", "good");
    if (event === "storm") say(act.log && !act.save ? "Lightning! The shelves are bare, so you read the log book back. Every parcel is recovered." : "Lightning! Everything was in the strongbox. Nothing lost.", "good");
    else if (event === "visitor") say("The visitor found every parcel.", "good");
    else play("tap");
  };
  const again = (n: number) => {
    setRound(n); setS(P.stormStart(P.STORM_ROUNDS[n])); setAct(OFF); setFail(false);
    say(P.STORM_ROUNDS[n].ask);
  };

  // Parcels only ever move on together, so the oldest are always the safest.
  const pile = ({ name, note, n, kind, from }: { name: string; note: string; n: number; kind: string; from: number }) => (
    <div className={kind}><b>{name}</b><small>{note}</small><span>{Array.from({ length: n }, (_, i) => <i key={from + i} data-glide={`${round}${kind === "book" ? "note" : "p"}${from + i}`} />)}</span></div>
  );
  const lever = ({ name, label, hint, price }: { name: keyof typeof OFF; label: string; hint: string; price: number }) => (
    <button type="button" aria-pressed={act[name]} disabled={done || fail} onClick={() => { play("tap"); setAct({ ...act, [name]: !act[name] }); }}><b>{label}</b><span>{hint}</span><em>{price} coal</em></button>
  );

  return (
    <div className="g-stormbox" ref={box}>
      {flash > 0 && <span key={flash} className="g-flash" aria-hidden="true" />}
      <Score round={round} rounds={2}><strong>{r.title}</strong> <span className="g-coal"><b>{s.coal}</b> coal left</span></Score>
      <ol className="g-hours">
        {r.hours.map((h, i) => {
          const known = r.forecast || h === "visitor" || i < s.hour || (fail && i === s.hour);
          return <li key={i} className={`${i < s.hour ? "past" : i === s.hour ? "now" : ""} ${known ? h : "unknown"}`}><small>Hour {i + 1}</small><b>{!known ? "?" : h === "calm" ? "Calm" : h === "visitor" ? "Visitor" : "Storm"}</b></li>;
        })}
      </ol>
      <div className="g-piles">
        {pile({ name: "Desk", note: "just arrived", n: s.desk, kind: "desk", from: s.safe + s.shelf })}
        {pile({ name: "Shelf", note: "visitors can find these", n: s.shelf, kind: "shelf", from: s.safe })}
        {pile({ name: "Strongbox", note: "no storm can touch these", n: s.safe, kind: "strong", from: 0 })}
        {r.log && pile({ name: "Log book", note: "notes to rebuild from", n: s.logged, kind: "book", from: s.safe })}
      </div>
      <div className="g-machines three">
        {lever({ name: "refresh", label: "Put on the shelf", hint: "so that visitors find them", price: P.COST.refresh })}
        {lever({ name: "save", label: "Lock in the strongbox", hint: "everything becomes safe", price: P.COST.save })}
        {r.log && lever({ name: "log", label: "Keep the log book", hint: "jot down what arrives", price: P.COST.log })}
      </div>
      <Conductor said={said} hint={done || fail ? undefined : () => say(round ? "Keep the log book open from the first hour on. Put parcels on the shelf only when a visitor comes." : ({ calm: "This hour is calm. You can let it pass and save your coal.", visitor: "A visitor comes this hour. Put the parcels on the shelf first.", storm: "A storm comes this hour. Lock everything in the strongbox first." })[r.hours[s.hour]])}>
        {fail ? <Btn kind="go" onClick={() => again(round)}>Try that day again</Btn>
          : done ? <Btn kind="go" onClick={() => (round ? onWin(P.starsFor(slips, 2, 4), "Every parcel could be found, and none was lost.") : again(1))}>{round ? "Collect the wagon" : "Next day"}</Btn>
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
  const box = useGlide<HTMLDivElement>();
  const count = (shard: string) => placed.flat().filter((x) => x === shard).length;
  const left = r.shards.reduce((n, shard) => n + r.copies - count(shard), 0);
  const losses = P.lossesOf(r, placed);
  const safe = tested.length === losses.length;

  /** Which copy of its part this is, counting from the first engine. */
  const copyAt = (e: number, slot: number) => [...placed.slice(0, e).flat(), ...placed[e].slice(0, slot)].filter((x) => x === placed[e][slot]).length;

  const change = (next: string[][]) => { setPlaced(next); setTested([]); setDown(null); };
  const load = (e: number) => {
    if (!hand || count(hand) === r.copies) return say("Tap one of the parts at the top first.", "bad");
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
    say(tested.length + 1 === losses.length ? `${l.down} is down too, and still nothing is lost. Whichever fails, the search goes on.` : `${l.down} is down. Every part still has a copy running. Repair it, and try the next one.`, "good");
  };
  const next = () => {
    if (round) return onWin(P.starsFor(slips), "Any engine, even a whole town, can fail and every search still works.");
    const n = P.SPARE_ROUNDS[1];
    setRound(1); setPlaced(n.engines.map(() => [])); setHand("A"); setTested([]); setDown(null);
    say(n.ask);
  };

  return (
    <div ref={box}>
      <Score round={round} rounds={2}><strong>{r.title}</strong></Score>
      <div className="g-tray" role="group" aria-label="Parts still to load">
        {r.shards.map((shard) => <button key={shard} type="button" aria-pressed={hand === shard} disabled={count(shard) === r.copies} onClick={() => { play("tap"); setHand(shard); }}>{Array.from({ length: r.copies - count(shard) }, (_, i) => <b key={i} className={`sh ${shard}`} data-glide={`${round}${shard}${r.copies - 1 - i}`}>{shard}</b>)}{count(shard) === r.copies && <small>loaded</small>}</button>)}
      </div>
      <div className={`g-engines n${r.engines.length}`}>
        {r.engines.map((e, i) => {
          const off = down !== null && (r.byTown ? e.town : e.name) === down;
          return (
            <div key={e.name} className={`${off ? "off" : ""} ${e.town.toLowerCase()}`}>
              <b>{e.name}</b>{e.town && <small>{e.town}</small>}
              <div>
                {Array.from({ length: r.slots }, (_, n) => placed[i][n]
                  ? <button key={n} type="button" className={`sh ${placed[i][n]}`} data-glide={`${round}${placed[i][n]}${copyAt(i, n)}`} aria-label={`Take part ${placed[i][n]} off ${e.name}`} onClick={() => unload(i, n)}>{placed[i][n]}</button>
                  : <button key={n} type="button" className="slot" aria-label={`Load ${e.name}`} onClick={() => load(i)}>+</button>)}
              </div>
              {off && <em>broken down</em>}
            </div>
          );
        })}
      </div>
      <Conductor said={said} hint={safe ? undefined : () => say(round ? "Put one copy of each part in Hillside and the other copy in Harbour." : "Never put both copies of a part on the same engine.")}>
        {safe ? <Btn kind="go" onClick={next}>{round ? "Collect the wagon" : "Next journey"}</Btn>
          : <Btn kind="go" disabled={left > 0} onClick={breakOne}>{left > 0 ? `${left} still to load` : `Break ${losses[tested.length].down}`}</Btn>}
      </Conductor>
    </div>
  );
}
