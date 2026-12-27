"use client";

import { useState } from "react";
import * as P from "@/lib/game/puzzles";
import { play } from "@/lib/game/sound";
import { useGlide } from "../glide";
import { Btn, Conductor, listOf, Score, toggled, useSay, type GameProps } from "../kit";

// ------------------------------------------------------------------ Level 1

export function Crates({ onWin }: GameProps) {
  const answer = P.cratesWith(P.CRATE_WORD);
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const [slips, setSlips] = useState(0);
  const [phase, setPhase] = useState<"scan" | "card" | "found">("scan");
  const [opened, setOpened] = useState(0);
  const [said, say] = useSay("Tap a crate to look inside.");

  const look = (id: number) => {
    if (open.has(id) || phase !== "scan") return;
    const next = new Set(open).add(id);
    setOpen(next);
    if (answer.includes(id)) say(next.size < 12 ? "A lantern! Could there be another?" : "A lantern!", "good");
    else if (next.size === 12) say("That is every crate. So, how many lanterns?");
    else if (next.size === 1) say("No lantern here. Try the next one. When you think you know how many there are, tap the number.");
    else { play("tap"); }
  };

  const guess = (n: number) => {
    if (n !== answer.length) {
      setSlips(slips + 1);
      const missed = answer.filter((id) => !open.has(id)).length;
      return say(missed ? "Not quite. There is at least one in a crate you have not opened." : "Count again. The lit crates are the ones with a lantern.", "bad");
    }
    setOpened(open.size);
    setPhase("card");
    say(open.size === 12
      ? `Yes, three, and it took all 12 crates to be sure. Now someone else wants a lantern. This time there is a card. Tap it.`
      : `Yes, three. You opened ${open.size}, but you could not be certain without opening all 12. Now someone else wants a lantern. This time there is a card. Tap it.`, "good");
  };

  const lookUp = () => {
    setOpen(new Set(answer));
    setPhase("found");
    say(`One look at the card, straight to three crates. Before: ${opened} opened.`, "good");
  };

  return (
    <div>
      <Score><b>{phase === "scan" ? open.size : phase === "card" ? opened : 1}</b> {phase === "found" ? "card read" : "crates opened"}</Score>
      <div className="g-crates">
        {P.CRATES.map((c) => {
          const isOpen = phase !== "card" && open.has(c.id);
          const hit = isOpen && answer.includes(c.id);
          return (
            <button key={c.id} type="button" className={`g-crate ${isOpen ? "open" : ""} ${hit ? "hit" : ""} ${c.id === 0 && open.size === 0 ? "nudge" : ""}`} onClick={() => look(c.id)} aria-label={isOpen ? `Crate ${c.id + 1}: ${c.words.join(", ")}` : `Open crate ${c.id + 1}`}>
              <span className="n">{c.id + 1}</span>
              {isOpen ? <span className="in">{c.words.map((w) => <i key={w} className={w === P.CRATE_WORD ? "yes" : ""}>{w}</i>)}</span> : <span className="lid">{c.label}</span>}
            </button>
          );
        })}
      </div>
      {phase !== "scan" && (
        <button type="button" className="g-card" onClick={lookUp} disabled={phase === "found"}>
          <b>lantern</b><span key={phase}>{phase === "found" ? "crates 2, 5, 11" : "Tap to read the card"}</span>
        </button>
      )}
      <Conductor said={said} hint={phase === "scan" ? () => say("Open all 12 crates and count the yellow ones. It is slow, and that is the point.") : undefined}>
        {phase === "scan" && [1, 2, 3, 4].map((n) => <Btn key={n} onClick={() => guess(n)} disabled={open.size === 0}>{n}</Btn>)}
        {phase === "found" && <Btn kind="go" onClick={() => onWin(P.starsFor(slips), "Twelve crates by hand, or one look at a card.")}>Collect the engine</Btn>}
      </Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 2

export function CutTheWords({ onWin }: GameProps) {
  const chars = [...P.CUT_TEXT];
  const needed = chars.filter(P.isCut).length;
  const [cut, setCut] = useState<ReadonlySet<number>>(new Set());
  const [round, setRound] = useState(-1);
  const [on, setOn] = useState<ReadonlySet<P.FilterName>>(new Set());
  const [slips, setSlips] = useState(0);
  const [solved, setSolved] = useState(false);
  const [said, say] = useSay("Cut out everything that is not part of a word: the spaces, the comma and the exclamation mark.");

  const tapChar = (i: number) => {
    if (cut.has(i)) return;
    if (!P.isCut(chars[i])) { setSlips(slips + 1); return say(`That would cut a word in half. Tap the gaps between the words.`, "bad"); }
    const next = new Set(cut).add(i);
    setCut(next);
    if (next.size === needed) say("Five clean words. That is how a computer starts reading a page.", "good");
    else play("tap");
  };

  if (round < 0) {
    return (
      <div>
        <Score><b>{cut.size}</b> of {needed} cuts</Score>
        <div className="g-letters" role="group" aria-label="The sentence, letter by letter">
          {chars.map((c, i) => (
            <button key={i} type="button" onClick={() => tapChar(i)} className={cut.has(i) ? "cut" : P.isCut(c) ? `gap ${cut.size === 0 && i === chars.findIndex(P.isCut) ? "nudge" : ""}` : ""} aria-label={c === " " ? "space" : c}>{c === " " ? "\u00a0" : c}</button>
          ))}
        </div>
        <Conductor said={said}>
          {cut.size === needed && <Btn kind="go" onClick={() => { setRound(0); say("The customer typed “cafe car”. The page says “The Café Car”. Switch on the machines that make the words look the same, then test it."); }}>Next: the machines</Btn>}
        </Conductor>
      </div>
    );
  }

  const r = P.ANALYZER_ROUNDS[round];
  const q = P.termsOf(r.query, on);
  const last = round === P.ANALYZER_ROUNDS.length - 1;

  const test = () => {
    if (!P.roundSolved(r, on)) {
      setSlips(slips + 1);
      const have = new Set(P.termsOf(r.doc, on));
      const stuck = q.filter((t) => !have.has(t));
      return say(stuck.length ? <>No match yet. The customer wants “{stuck[0]}”, and the page does not have exactly that.</> : "It finds the wrong page too.", "bad");
    }
    const few = P.fewestFilters(r);
    if (on.size > few) return say(`It works, but ${few} machines are enough. Switch off what you do not need.`);
    setSolved(true);
    say("Found it! The words now look the same on both sides.", "good");
  };

  const next = () => {
    if (last) return onWin(P.starsFor(slips, 2, 5), "Now a search finds the page, however it was typed.");
    setRound(round + 1); setOn(new Set()); setSolved(false);
    say("A new customer. Which machines does this one need?");
  };

  const line = ({ kind, text }: { kind: string; text: string }) => (
    <div className={`g-belt ${kind === "Customer types" ? "search" : ""}`}>
      <span className="k">{kind}</span><span className="raw">{text}</span>
      <span className="chips">{P.termsOf(text, on).map((t, i) => <i key={`${i}${t}`} className={kind !== "Customer types" && q.includes(t) ? "yes" : ""}>{t}</i>)}</span>
    </div>
  );

  return (
    <div>
      <Score round={round} rounds={P.ANALYZER_ROUNDS.length}>Make the yellow words match</Score>
      {line({ kind: "Customer types", text: r.query })}
      <div className="g-machines">
        {P.FILTERS.map((f) => (
          <button key={f.name} type="button" aria-pressed={on.has(f.name)} disabled={solved} onClick={() => { play("tap"); setOn(toggled(on, f.name)); }}>
            <b>{f.label}</b><span>{f.hint}</span>
          </button>
        ))}
      </div>
      {line({ kind: "The right page", text: r.doc })}
      {line({ kind: "The wrong page", text: r.decoy })}
      <Conductor said={said} hint={solved ? undefined : () => say(["Is the é the same as e? Is C the same as c? You need two machines.", "“tickets” ends in s and “Ticket” starts with a big letter. You need two machines.", "The page never says “the” or “of”, and it says “Train”, not “trains”. You need three machines."][round])}>
        {solved ? <Btn kind="go" onClick={next}>{last ? "Collect the wagon" : "Next customer"}</Btn> : <Btn kind="go" onClick={test}>Test it</Btn>}
      </Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 3

const STREAM = P.wordStream(P.PARCELS);
const DRAWERS = P.drawersOf(P.PARCELS);

export function Drawers({ onWin }: GameProps) {
  const [at, setAt] = useState(0);
  const [slips, setSlips] = useState(0);
  const [q, setQ] = useState(-1);
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [solved, setSolved] = useState(false);
  const [said, say] = useSay("Tap the drawer that has the same name as the big yellow word.");
  const box = useGlide<HTMLDivElement>();
  const filing = at < STREAM.length;
  const current = STREAM[at];

  const file = (term: string) => {
    if (!filing) return;
    if (term !== current.word) { setSlips(slips + 1); return say(`“${current.word}” does not go in the “${term}” drawer.`, "bad"); }
    const again = STREAM.slice(0, at).some((s) => s.word === term && s.doc === current.doc);
    setAt(at + 1);
    if (again) say(`Parcel ${current.doc + 1} says this word twice, so its number now shows ×2.`, "good");
    else if (at + 1 === STREAM.length) say("All sorted, and the parcels are taped shut. Can you still answer questions?", "good");
    else if (at === 0) say("The drawer now holds a 1, because the word came from parcel 1. Carry on.", "good");
    else play("good");
  };

  const question = P.DRAWER_QUESTIONS[q];
  const check = () => {
    const want = P.answerFor(question, DRAWERS);
    if (want.length !== picked.size || want.some((d) => !picked.has(d))) { setSlips(slips + 1); return say(`Not quite. Look at the numbers in the yellow ${question.terms.length > 1 ? "drawers" : "drawer"}.`, "bad"); }
    setSolved(true);
    say(["Straight from one drawer. No parcel opened.", "The numbers that are in both drawers. That is how two search words work together.", "The ×2 told you. That will help to pick the best result soon."][q], "good");
  };
  const advance = () => {
    if (q === P.DRAWER_QUESTIONS.length - 1) return onWin(P.starsFor(slips), "Three questions answered, no parcel opened.");
    setQ(q + 1); setPicked(new Set()); setSolved(false);
    say("Read the yellow drawers, tap the parcels they point to, then answer.");
  };

  return (
    <div ref={box}>
      <Score round={q < 0 ? undefined : q} rounds={q < 0 ? undefined : P.DRAWER_QUESTIONS.length}>{q < 0 ? <><b>{at}</b> of {STREAM.length} words filed</> : <strong>{question.ask}</strong>}</Score>
      <div className="g-parcels">
        {P.PARCELS.map((text, d) => {
          let index = STREAM.findIndex((s) => s.doc === d);
          return (
            <button key={d} type="button" className={`g-parcel ${picked.has(d) ? "on" : ""}`} disabled={q < 0 || solved} aria-pressed={q < 0 ? undefined : picked.has(d)} onClick={() => { play("tap"); setPicked(toggled(picked, d)); }}>
              <b>Parcel {d + 1}</b>
              <span>{filing ? text.split(" ").map((w) => { const i = index++; return <i key={i} className={i < at ? "gone" : i === at ? "now" : ""}>{w}</i>; }) : <em>sealed</em>}</span>
            </button>
          );
        })}
      </div>
      {filing && <p className="g-now"><span>From parcel {current.doc + 1}</span><b key={at} data-glide={`w${at}`}>{current.word}</b></p>}
      <div className="g-drawers">
        {DRAWERS.map(({ term, docs }) => (
          <button key={term} type="button" onClick={() => file(term)} disabled={!filing} className={question?.terms.includes(term) ? "ask" : ""}>
            <b>{term}</b>
            <span>
              {docs.map(({ doc }) => {
                const mine = STREAM.flatMap((s, i) => (i < at && s.word === term && s.doc === doc ? [i] : []));
                const n = mine.length;
                return n > 0 && <i key={doc} data-glide={`w${mine[n - 1]}`}>{doc + 1}{n > 1 && <small>×{n}</small>}</i>;
              })}
            </span>
          </button>
        ))}
      </div>
      <Conductor said={said} hint={solved || (!filing && q < 0) ? undefined : () => say(filing ? `Look for the drawer called “${current.word}”.` : ["Open the “kite” drawer. Its numbers are the parcels.", "Which numbers are in the “blue” drawer and also in the “boat” drawer?", "Look for the ×2."][q])}>
        {!filing && q < 0 && <Btn kind="go" onClick={advance}>Ask me</Btn>}
        {q >= 0 && !solved && <Btn kind="go" onClick={check} disabled={picked.size === 0}>Answer</Btn>}
        {solved && <Btn kind="go" onClick={advance}>{q === P.DRAWER_QUESTIONS.length - 1 ? "Collect the wagon" : "Next question"}</Btn>}
      </Conductor>
    </div>
  );
}

// ------------------------------------------------------------------ Level 4

export function Rails({ onWin }: GameProps) {
  const [round, setRound] = useState(0);
  const [[i, j], setAt] = useState([0, 0]);
  const [moves, setMoves] = useState(0);
  const [extra, setExtra] = useState(0);
  const [slips, setSlips] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [said, say] = useSay("Each row lists the parcels that say one word. The smaller number is behind, so move that train. When both show the same number, collect it.");
  const box = useGlide<HTMLDivElement>();
  const r = P.RAIL_ROUNDS[round];
  const par = P.parMoves(r);
  const x = r.a.docs[i], y = r.b.docs[j];
  const over = x === undefined || y === undefined;
  const meet = !over && x === y;

  const move = (rail: "a" | "b", jump: boolean) => {
    const mine = rail === "a" ? x : y, other = rail === "a" ? y : x;
    if (mine > other) { setSlips(slips + 1); return say(`${mine} is ahead of ${other}. Let the other train catch up first.`, "bad"); }
    const docs = r[rail].docs, from = rail === "a" ? i : j;
    const to = jump ? P.advanceTo(docs, from, other) : from + 1;
    setMoves(moves + 1);
    setAt(rail === "a" ? [to, j] : [i, to]);
    if (to >= docs.length) say(`The “${r[rail].word}” list has ended, so nothing else can match.`, "good");
    else if (docs[to] === other) say(`Both trains are at ${other}.`, "good");
    else if (jump && to - from > 2) say(`Leapt over ${to - from - 1} numbers without reading them.`, "good");
    else play("tap");
  };
  const collect = () => {
    setFound([...found, x]); setMoves(moves + 1); setAt([i + 1, j + 1]);
    const done = i + 1 >= r.a.docs.length || j + 1 >= r.b.docs.length;
    say(done ? `Parcel ${x} collected, and one list has ended. That is all of them.` : `Parcel ${x} says both words. Collected.`, "good");
  };
  const next = () => {
    const spare = extra + Math.max(0, moves - par);
    if (round === P.RAIL_ROUNDS.length - 1) return onWin(P.starsFor(slips * 2 + spare, 3, 8), `${moves} moves. Comparing every number with every other would take ${r.a.docs.length * r.b.docs.length}.`);
    setExtra(spare); setRound(round + 1); setAt([0, 0]); setMoves(0); setFound([]);
    say("“Train” is on many parcels, “whistle” on only three. Now you can also jump, straight to where the other train is.");
  };

  const rail = ({ side }: { side: "a" | "b" }) => {
    const { word, docs } = r[side], at = side === "a" ? i : j;
    const mine = side === "a" ? x : y, other = side === "a" ? y : x;
    return (
      <div className={`g-rail ${side}`}>
        <b>{word}</b>
        <ol>{docs.map((d, n) => <li key={d} className={`${n < at ? "past" : n === at ? "at" : ""} ${found.includes(d) ? "hit" : ""}`} aria-current={n === at || undefined}>{n === at && <i data-glide={`${round}${side}`} />}<span>{d}</span></li>)}</ol>
        <div>
          <Btn onClick={() => move(side, false)} disabled={over || meet}>Move one stop</Btn>
          {r.jump && <Btn onClick={() => move(side, true)} disabled={over || meet}>{over || meet || mine > other ? "Jump" : `Jump to ${other} or later`}</Btn>}
        </div>
      </div>
    );
  };

  return (
    <div ref={box}>
      <Score round={round} rounds={P.RAIL_ROUNDS.length}><b>{moves}</b> moves, best is {par}</Score>
      {rail({ side: "a" })}{rail({ side: "b" })}
      <p className="g-found">Parcels with both words: {found.length ? listOf(found) : "none yet"}</p>
      <Conductor said={said} hint={over ? undefined : () => say(meet ? `Both say ${x}. Collect it.` : `${Math.min(x, y)} is smaller than ${Math.max(x, y)}, so move the “${x < y ? r.a.word : r.b.word}” train${r.jump ? ", and jump" : ""}.`)}>
        {meet && <Btn kind="go" onClick={collect}>Collect {x}</Btn>}
        {over && <Btn kind="go" onClick={next}>{round ? "Collect the wagon" : "Next pair"}</Btn>}
      </Conductor>
    </div>
  );
}
