"use client";

import { useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { Btn, Conductor, Score, toggled, useSay, type GameProps } from "../kit";

// ------------------------------------------------------------------ Level 5

export function RareWords({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const [taps, setTaps] = useState(0);
  const [slips, setSlips] = useState(0);
  const [said, say] = useSay("The marked parcel carries these words. Pick the two that single it out.");
  const { target } = P.RARE_ROUNDS[round];
  const words = P.RARE_DOCS[target];
  const lit = P.docsMatching([...on]);
  const solved = lit.length === 1;
  const last = round === P.RARE_ROUNDS.length - 1;
  const top = Math.max(...words.map(P.rareIdf));

  const pick = (w: string) => {
    if (solved) return;
    if (!on.has(w) && on.size === 2) return say("Two words at most. Put one back first.", "bad");
    const next = toggled(on, w);
    setOn(next);
    if (!next.has(w)) return play("tap");
    if (taps + 1 > 2) setSlips(slips + 1);
    setTaps(taps + 1);
    const n = P.docsMatching([...next]).length;
    if (n === 1) say(<>Only the right parcel is left. Look at the weights: rare words are the heavy ones.</>, "good");
    else if (next.size === 2) say(`Still ${n} parcels lit. Swap the more common word for a rarer one.`, "bad");
    else say(n > 9 ? `“${w}” is on ${n} parcels. That hardly narrows it down.` : `“${w}” is on ${n} parcels. One more word.`);
  };
  const next = () => {
    if (last) return onWin(P.starsFor(slips, 2, 6), "Rare words do the work. Common words come along for free.");
    setRound(round + 1); setOn(new Set()); setTaps(0);
    say("Another parcel. Think first: which word is on the fewest?");
  };

  return (
    <div>
      <Score round={round} rounds={P.RARE_ROUNDS.length}><b>{on.size ? lit.length : 16}</b> parcels lit</Score>
      <div className="g-shelf16">
        {P.RARE_DOCS.map((d, n) => (
          <div key={n} className={`${on.size === 0 || lit.includes(n) ? "lit" : ""} ${n === target ? "target" : ""}`}>
            {d.map((w) => <i key={w} className={on.has(w) ? "yes" : ""}>{w}</i>)}
          </div>
        ))}
      </div>
      <div className="g-weights">
        {words.map((w) => (
          <button key={w} type="button" aria-pressed={on.has(w)} onClick={() => pick(w)}>
            <b>{w}</b>
            {solved && <span className="bar"><i style={{ width: `${Math.max(3, (P.rareIdf(w) / top) * 100)}%` }} /></span>}
            {solved && <small>on {P.docsMatching([w]).length}, weight {P.rareIdf(w).toFixed(2)}</small>}
          </button>
        ))}
      </div>
      <Conductor said={said}>{solved && <Btn kind="go" onClick={next}>{last ? "Collect the wagon" : "Next parcel"}</Btn>}</Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 6

const HINTS = ["Pull k1 down. High values reward every repeat.", "Push b up. It makes long pages pay for their length.", "Bring both dials back towards the middle, k1 near 1 and b near 0.75."];

export function Judge({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [dials, setDials] = useState(P.JUDGE_ROUNDS[0].start);
  const [hints, setHints] = useState(0);
  const [hinted, setHinted] = useState(false);
  const [locked, setLocked] = useState(false);
  const r = P.JUDGE_ROUNDS[round];
  const [said, say] = useSay(r.ask);
  const order = P.judgeOrder(r.docs, dials);
  const right = P.judged(r, dials);
  const top = Math.max(...order.map((o) => o.score), 0.01);
  const last = round === P.JUDGE_ROUNDS.length - 1;

  const next = () => {
    if (last) return onWin(P.starsFor(hints), "You tuned BM25, the formula behind most search boxes.");
    const n = P.JUDGE_ROUNDS[round + 1];
    setRound(round + 1); setDials(n.start); setLocked(false); setHinted(false);
    say(n.ask);
  };

  return (
    <div>
      <Score round={round} rounds={P.JUDGE_ROUNDS.length}><strong>{r.title}</strong></Score>
      <p className="g-found">Someone searched for <b>train tickets</b>. The order should be: {r.want.map((id) => r.docs.find((d) => d.id === id)!.name).join(", then ")}.</p>
      <ol className="g-podium" style={{ height: `${r.docs.length * 84}px` }}>
        {r.docs.map((doc) => {
          const place = order.findIndex((o) => o.doc.id === doc.id);
          const ok = r.want[place] === doc.id;
          return (
            <li key={doc.id} style={{ transform: `translateY(${place * 84}px)` }} className={ok ? "ok" : ""}>
              <span className="place">{place + 1}</span>
              <span className="who"><b>{doc.name}</b><small>{doc.note}</small><span className="bar"><i style={{ width: `${(order[place].score / top) * 100}%` }} /></span></span>
              <span className="pts">{order[place].score.toFixed(1)}</span>
            </li>
          );
        })}
      </ol>
      <div className="g-dials">
        <label htmlFor="dial-k1"><b>k1: how much do repeats count?</b><span>{dials.k1.toFixed(1)}</span>
          <input id="dial-k1" type="range" min="0" max="10" step="0.1" value={dials.k1} disabled={locked} onChange={(e) => setDials({ ...dials, k1: +e.target.value })} />
          <small><i>one mention is enough</i><i>every repeat counts</i></small>
        </label>
        <label htmlFor="dial-b"><b>b: do long pages pay a price?</b><span>{dials.b.toFixed(2)}</span>
          <input id="dial-b" type="range" min="0" max="1" step="0.05" value={dials.b} disabled={locked} onChange={(e) => setDials({ ...dials, b: +e.target.value })} />
          <small><i>length is ignored</i><i>length costs a lot</i></small>
        </label>
      </div>
      <Conductor said={said}>
        {locked ? <Btn kind="go" onClick={next}>{last ? "Collect the wagon" : "Next case"}</Btn> : (
          <>
            {!right && <Btn onClick={() => { if (!hinted) { setHints(hints + 1); setHinted(true); } say(HINTS[round]); }}>Hint</Btn>}
            <Btn kind="go" disabled={!right} onClick={() => { setLocked(true); say(r.lesson, "good"); }}>{right ? "Lock it in" : "Not in order yet"}</Btn>
          </>
        )}
      </Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 7

export function Express({ onWin }: GameProps) {
  const [at, setAt] = useState(0);
  const [shelf, setShelf] = useState<number[]>([]);
  const [log, setLog] = useState<("open" | "skip")[]>([]);
  const [slips, setSlips] = useState(0);
  const [said, say] = useSay("The label is a promise: this crate is worth that much at most. The shelf is empty, so open the first few.");
  const done = at === P.EXPRESS.length;
  const crate = P.EXPRESS[at];
  const bar = P.barOf(shelf);
  const par = P.expressPar();
  const opened = log.filter((l) => l === "open").length;

  const act = (open: boolean) => {
    const could = crate.max > bar;
    if (!open && could) {
      setSlips(slips + 1);
      return say(shelf.length < 3 ? "The shelf still has room, so anything could win a place. Open it." : `Careful. It could be worth up to ${crate.max.toFixed(1)}, and third place is only ${bar.toFixed(1)}. You have to look.`, "bad");
    }
    if (open) {
      const next = P.shelfAfter([...shelf, crate.score]);
      setShelf(next);
      if (!could) { setSlips(slips + 1); say(`Wasted effort. It promised ${crate.max.toFixed(1)} at most, and third place was already ${bar.toFixed(1)}.`, "bad"); }
      else if (shelf.length === 3 && P.barOf(next) === bar) say(`Worth ${crate.score.toFixed(1)}. Not enough, but you had to check.`);
      else say(`Worth ${crate.score.toFixed(1)}. ${next.length === 3 ? `Third place is now ${P.barOf(next).toFixed(1)}.` : "On the shelf."}`, "good");
    } else say(`Right. ${crate.max.toFixed(1)} at best cannot beat ${bar.toFixed(1)}.`, "good");
    setLog([...log, open ? "open" : "skip"]);
    setAt(at + 1);
  };

  return (
    <div>
      <Score><b>{opened}</b> opened, <b>{log.length - opened}</b> waved past, {P.EXPRESS.length - at} to come</Score>
      <div className="g-express">
        <div className="next" key={at}>
          {done ? <p>All crates have passed.</p> : (
            <>
              <span>Crate {at + 1}</span>
              <b><small>worth at most</small>{crate.max.toFixed(1)}</b>
              <span className="gauge"><i style={{ width: `${crate.max * 10}%` }} />{shelf.length === 3 && <em style={{ left: `${bar * 10}%` }}><small>third place {bar.toFixed(1)}</small></em>}</span>
            </>
          )}
        </div>
        <ol className="best">
          {[0, 1, 2].map((n) => <li key={n} className={shelf[n] ? "full" : ""}><span>{["First", "Second", "Third"][n]}</span><b>{shelf[n]?.toFixed(1) ?? "empty"}</b></li>)}
        </ol>
      </div>
      <Conductor said={said}>
        {done
          ? <Btn kind="go" onClick={() => onWin(P.starsFor(slips, 2, 5), `The same top three, with ${log.length - opened} of ${P.EXPRESS.length} crates never opened. The perfect run skips ${par.skipped}.`)}>Collect the wagon</Btn>
          : <><Btn onClick={() => act(true)}>Open it</Btn><Btn onClick={() => act(false)}>Wave it past</Btn></>}
      </Conductor>
    </div>
  );
}
