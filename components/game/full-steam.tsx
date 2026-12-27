"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { demoContext, demoIndex, demoVocabulary } from "@/lib/demo";
import { analyzeToTerms, DEFAULT_ANALYZER } from "@/lib/engine/analyzer";
import { idf } from "@/lib/engine/bm25";
import { CORPUS } from "@/lib/engine/corpus";
import { levenshtein } from "@/lib/engine/edit-distance";
import { search, type Query } from "@/lib/engine/query";
import { LEVELS, type Cargo } from "@/lib/game/levels";
import { earned, starTotal, useProgress } from "@/lib/game/progress";
import { play } from "@/lib/game/sound";
import { WagonIcon } from "./art";
import { MyTrain } from "./train";

interface Word { typed: string; term: string | null; edits: number; pages: number; weight: number }

const TRY = ["kuberntes deploymnt", "the redis cache", "rolling updates", "zeppelin"];

/** Words by length: short ones must be exact, long ones may have two slips. */
const allowed = (word: string) => (word.length < 4 ? 0 : word.length < 7 ? 1 : 2);

function run(text: string) {
  const index = demoIndex();
  const vocabulary = [...new Set([...demoVocabulary("title"), ...demoVocabulary("body")])];
  const known = new Set(vocabulary);
  const pagesWith = (term: string) => new Set(["title", "body"].flatMap((f) => (index.postings(f, term) ?? []).map((p) => p.docId))).size;

  const words: Word[] = analyzeToTerms(text, DEFAULT_ANALYZER).map((typed) => {
    let term: string | null = known.has(typed) ? typed : null;
    let edits = 0;
    if (!term) {
      const near = vocabulary
        .map((v) => ({ v, d: levenshtein(typed, v) }))
        .filter((c) => c.d <= allowed(typed))
        .sort((a, b) => a.d - b.d || pagesWith(b.v) - pagesWith(a.v))[0];
      if (near) { term = near.v; edits = near.d; }
    }
    const pages = term ? pagesWith(term) : 0;
    return { typed, term, edits, pages, weight: pages ? idf(CORPUS.length, pages) : 0 };
  });

  const should: Query[] = words.flatMap((w) => (w.term ? [
    { kind: "match", field: "title", text: w.term, boost: 2 } as Query,
    { kind: "match", field: "body", text: w.term } as Query,
  ] : []));
  const found = should.length ? search(demoContext(), { kind: "bool", should }, { topK: 3, explain: false }) : null;
  return {
    words,
    total: found?.totalCandidates ?? 0,
    hits: (found?.hits ?? []).map((h) => ({ score: h.score, doc: index.source(h.docId)! })),
  };
}

function Step({ cargo, act, title, children }: { cargo: Cargo; act: string; title: string; children: React.ReactNode }) {
  return <li className={`act-${act}`}><WagonIcon cargo={cargo} /><div><b>{title}</b>{children}</div></li>;
}

export function FullSteam() {
  const progress = useProgress();
  const [text, setText] = useState(TRY[0]);
  const [asked, setAsked] = useState(TRY[0]);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const result = useMemo(() => run(asked), [asked]);
  const top = Math.max(...result.words.map((w) => w.weight), 0.01);
  const best = result.hits[0]?.score ?? 1;

  const quests = [
    { id: "typo", ask: "Misspell something and still get an answer", ok: result.words.some((w) => w.edits > 0) && result.total > 0 },
    { id: "one", ask: "Find a search that matches exactly one page", ok: result.total === 1 },
    { id: "none", ask: "Stump the train completely", ok: result.words.length > 0 && result.total === 0 },
  ];
  const go = (q: string) => {
    if (!q.trim()) return;
    const r = run(q);
    const won = new Set(done);
    if (r.words.some((w) => w.edits > 0) && r.total > 0) won.add("typo");
    if (r.total === 1) won.add("one");
    if (r.words.length > 0 && r.total === 0) won.add("none");
    play(won.size > done.size ? (won.size === 3 ? "win" : "good") : "tap");
    setText(q); setAsked(q); setDone(won);
  };

  const wagons = earned(progress), stars = starTotal(progress);
  const share = async () => {
    const line = `I built a search engine out of ${wagons} wagons and ${stars} of ${LEVELS.length * 3} stars.`;
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "The Search Engines Book", text: line, url });
      else { await navigator.clipboard.writeText(`${line} ${url}`); setCopied(true); }
    } catch { /* the player closed the share sheet */ }
  };

  return (
    <main className="g-level act-find">
      <div className="g-title band on-find">
        <div className="words">
          <p>The finale</p>
          <h1>Full steam</h1>
          <p className="goal">This is a real search engine over {CORPUS.length} short pages about running software. Send a search down the train and see what each wagon does to it.</p>
        </div>
      </div>
      <div className="g-strip"><MyTrain /></div>
      <section className="g-stage band g-steam">
        <form onSubmit={(e) => { e.preventDefault(); go(text); }}>
          <input id="steam-q" type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search the pages" placeholder="Search the pages" autoComplete="off" />
          <button className="g-btn go">Send it</button>
        </form>
        <p className="tries">{TRY.map((t) => <button key={t} type="button" onClick={() => go(t)}>{t}</button>)}</p>
        <ul className="quests">{quests.map((q) => <li key={q.id} className={done.has(q.id) ? "ok" : ""}><i aria-hidden="true">{done.has(q.id) ? "✓" : ""}</i>{q.ask}</li>)}</ul>

        <div className="ride">
          <ol className="steps" key={asked}>
            <Step cargo="blade" act="find" title="Cut into terms"><p className="chips">{result.words.map((w, i) => <i key={i}>{w.typed}</i>)}</p></Step>
            <Step cargo="tree" act="forgive" title="Look for near words">
              <p>{result.words.some((w) => w.edits || !w.term)
                ? result.words.filter((w) => w.edits || !w.term).map((w, i) => <span key={i}>“{w.typed}” {w.term ? <>is {w.edits} {w.edits === 1 ? "stroke" : "strokes"} from “{w.term}”. </> : "is nothing like any word here. "}</span>)
                : "Every word is in the dictionary. Nothing to repair."}</p>
            </Step>
            <Step cargo="drawers" act="find" title="Open the drawers"><p>{result.words.filter((w) => w.term).map((w, i) => <span key={i}>“{w.term}” is on {w.pages} {w.pages === 1 ? "page" : "pages"}. </span>)}{!result.words.some((w) => w.term) && "No drawer to open."}</p></Step>
            <Step cargo="scales" act="rank" title="Weigh the words">{result.words.filter((w) => w.term).map((w, i) => <span key={i} className="bar"><small>{w.term}</small><i style={{ width: `${Math.max(3, (w.weight / top) * 70)}%` }} /><small>{w.weight.toFixed(2)}</small></span>)}</Step>
            <Step cargo="star" act="rank" title="Score and keep the best"><p>{result.total} {result.total === 1 ? "page matches" : "pages match"}{result.total > 3 ? ", and three make the shelf" : ""}.</p></Step>
          </ol>
          <div className="hits" aria-live="polite">
            <h2>{result.hits.length ? "What came back" : "Nothing came back"}</h2>
            {result.hits.map((h) => (
              <article key={h.doc.id}><b>{h.doc.title}</b><p>{h.doc.body}</p><span className="bar"><i style={{ width: `${(h.score / best) * 80}%` }} /><small>{h.score.toFixed(2)}</small></span></article>
            ))}
            {!result.hits.length && <p>No page has a word close enough. A search engine that cannot find a term has nothing to rank, however clever the ranking is.</p>}
          </div>
        </div>
      </section>
      <section className="g-won band on-survive">
        <div className="ticket">
          <h2>{done.size === 3 ? "You are the driver now" : "Your ticket"}</h2>
          <p><b>{wagons}</b> of {LEVELS.length} wagons, <b>{stars}</b> of {LEVELS.length * 3} stars, <b>{done.size}</b> of 3 finale challenges</p>
          <div className="acts">
            <button type="button" className="g-btn go" onClick={share}>{copied ? "Copied" : "Share your train"}</button>
            <Link className="g-btn" href="/playground">See the arithmetic</Link>
            <Link className="g-btn" href="/book">Read the chapters</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
