"use client";

import { useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { useGlide } from "../glide";
import { Btn, Conductor, Score, toggled, useSay, type GameProps } from "../kit";

// ------------------------------------------------------------------ Level 5

export function RareWords({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const [taps, setTaps] = useState(0);
  const [slips, setSlips] = useState(0);
  const [said, say] = useSay("Find the parcel with the red outline. Tap one of its words below, and see which parcels stay lit.");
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
    if (n === 1) say(<>Found it! See the bars: the fewer parcels a word is on, the more it helps.</>, "good");
    else if (next.size === 2) say(`Still ${n} parcels lit. Swap the more common word for a rarer one.`, "bad");
    else say(n > 9 ? `“${w}” is on ${n} parcels. That hardly narrows it down.` : `“${w}” is on ${n} parcels. One more word.`);
  };
  const next = () => {
    if (last) return onWin(P.starsFor(slips, 2, 6), "The rare word did the work.");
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
            <span className="bar"><i style={{ width: solved ? `${Math.max(3, (P.rareIdf(w) / top) * 100)}%` : 0 }} /></span>
            {solved && <small>on {P.docsMatching([w]).length} parcels</small>}
          </button>
        ))}
      </div>
      <Conductor said={said} hint={solved ? undefined : () => say(`Count how many parcels say “${[...words].sort((a, b) => P.rareIdf(b) - P.rareIdf(a))[0]}”. Very few, so start with that one.`)}>{solved && <Btn kind="go" onClick={next}>{last ? "Collect the wagon" : "Next parcel"}</Btn>}</Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 6

const HINTS = ["Slide the first dial to the left, so that repeating a word stops paying off.", "Slide the second dial to the right, so that long pages lose points.", "Pull the first dial well to the left, and the second a little way back from the right."];

export function Judge({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [dials, setDials] = useState(P.JUDGE_ROUNDS[0].start);
  const [locked, setLocked] = useState(false);
  const r = P.JUDGE_ROUNDS[round];
  const [said, say] = useSay(r.ask);
  const order = P.judgeOrder(r.docs, dials);
  const right = P.judged(r, dials);
  const top = Math.max(...order.map((o) => o.score), 0.01);
  const last = round === P.JUDGE_ROUNDS.length - 1;

  const next = () => {
    if (last) return onWin(3, "The helpful page is on top, and the cheat is not.");
    const n = P.JUDGE_ROUNDS[round + 1];
    setRound(round + 1); setDials(n.start); setLocked(false);
    say(n.ask);
  };

  return (
    <div>
      <Score round={round} rounds={P.JUDGE_ROUNDS.length}><strong>{r.title}</strong></Score>
      <p className="g-found">Someone searched for <b>train tickets</b>. Put <b>{r.docs.find((d) => d.id === r.want[0])!.name}</b> first and <b>{r.docs.find((d) => d.id === r.want[2])!.name}</b> last.</p>
      <ol className="g-podium" style={{ height: `${r.docs.length * 84}px` }}>
        {r.docs.map((doc) => {
          const place = order.findIndex((o) => o.doc.id === doc.id);
          const ok = r.want[place] === doc.id;
          return (
            <li key={doc.id} style={{ transform: `translateY(${place * 84}px)` }} className={ok ? "ok" : ""}>
              <span className="place">{place + 1}</span>
              <span className="who"><b>{doc.name}</b><small>{doc.note}</small><span className="bar"><i style={{ width: `${(order[place].score / top) * 100}%` }} /></span></span>
            </li>
          );
        })}
      </ol>
      <div className="g-dials">
        <label htmlFor="dial-k1"><b>Repeating a word</b>
          <input id="dial-k1" type="range" min="0" max="10" step="0.1" value={dials.k1} disabled={locked} onChange={(e) => setDials({ ...dials, k1: +e.target.value })} />
          <small><i>hardly helps</i><i>helps every time</i></small>
        </label>
        <label htmlFor="dial-b"><b>Being a long page</b>
          <input id="dial-b" type="range" min="0" max="1" step="0.05" value={dials.b} disabled={locked} onChange={(e) => setDials({ ...dials, b: +e.target.value })} />
          <small><i>costs nothing</i><i>costs a lot</i></small>
        </label>
      </div>
      <Conductor said={said} hint={locked || right ? undefined : () => say(HINTS[round])}>
        {locked ? <Btn kind="go" onClick={next}>{last ? "Collect the wagon" : "Next case"}</Btn> : (
          <Btn kind="go" disabled={!right} onClick={() => { setLocked(true); say(r.lesson, "good"); }}>{right ? "Lock it in" : "Not in order yet"}</Btn>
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
  const [said, say] = useSay("The label says the most this crate could be worth. Inside, it may be less. Your shelf is empty, so open it.");
  const box = useGlide<HTMLDivElement>();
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
      if (!could) { setSlips(slips + 1); say(`No need to open that one. It could be worth ${crate.max.toFixed(1)} at most, and third place is already ${bar.toFixed(1)}.`, "bad"); }
      else if (shelf.length === 3 && P.barOf(next) === bar) say(`Worth ${crate.score.toFixed(1)}. Not enough, but you had to check.`);
      else say(`Worth ${crate.score.toFixed(1)}. ${next.length === 3 ? `Third place is now ${P.barOf(next).toFixed(1)}.` : "On the shelf."}`, "good");
    } else say(`Right. ${crate.max.toFixed(1)} at best cannot beat ${bar.toFixed(1)}.`, "good");
    setLog([...log, open ? "open" : "skip"]);
    setAt(at + 1);
  };

  return (
    <div ref={box}>
      <Score><b>{opened}</b> opened, <b>{log.length - opened}</b> waved past, {P.EXPRESS.length - at} to come</Score>
      <div className="g-express">
        <div className="next" key={at}>
          {done ? <p>All crates have passed.</p> : (
            <>
              <span>Crate {at + 1}</span>
              <b data-glide={`v${at}`}><small>worth at most</small>{crate.max.toFixed(1)}</b>
              <span className="gauge"><i style={{ width: `${crate.max * 10}%` }} />{shelf.length === 3 && <em style={{ left: `${bar * 10}%` }}><small>third place {bar.toFixed(1)}</small></em>}</span>
            </>
          )}
        </div>
        <ol className="best">
          {[0, 1, 2].map((n) => <li key={n} className={shelf[n] ? "full" : ""}><span>{["First", "Second", "Third"][n]}</span>{shelf[n] ? <b key={shelf[n]} data-glide={`v${P.EXPRESS.findIndex((e) => e.score === shelf[n])}`}>{shelf[n].toFixed(1)}</b> : <b>empty</b>}</li>)}
        </ol>
      </div>
      <Conductor said={said} hint={done ? undefined : () => say(shelf.length < 3 ? "There is still a free place on the shelf, so open it." : `Could this crate beat third place? It is worth ${crate.max.toFixed(1)} at most, and third place is ${bar.toFixed(1)}.`)}>
        {done
          ? <Btn kind="go" onClick={() => onWin(P.starsFor(slips, 2, 5), `You found the top three and left ${log.length - opened} of ${P.EXPRESS.length} crates shut. The best possible is ${par.skipped}.`)}>Collect the wagon</Btn>
          : <><Btn onClick={() => act(true)}>Open it</Btn><Btn onClick={() => act(false)}>Wave it past</Btn></>}
      </Conductor>
    </div>
  );
}
