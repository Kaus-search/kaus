"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { chapterBySlug } from "@/lib/chapters";
import { ACTS, LEVELS, WAGON_URL, type Level } from "@/lib/game/levels";
import { recordStars, useProgress } from "@/lib/game/progress";
import { play } from "@/lib/game/sound";
import { StarRow, WagonIcon } from "./art";
import type { GameProps } from "./kit";
import { CutTheWords, Crates, Drawers, Rails } from "./levels/find";
import { DeadTracks, MapBoxes, SignPainter } from "./levels/forgive";
import { Express, Judge, RareWords } from "./levels/rank";
import { MergeYard, SpareEngines, Storm } from "./levels/survive";
import { SearchMoment } from "./moment";
import { MyTrain } from "./train";

const GAMES: Record<string, ComponentType<GameProps>> = {
  "open-every-crate": Crates, "cut-the-words": CutTheWords, "fill-the-drawers": Drawers, "two-rails": Rails,
  "rare-words": RareWords, "tune-the-judge": Judge, "score-or-skip": Express,
  "fix-the-sign": SignPainter, "close-dead-tracks": DeadTracks, "search-the-map": MapBoxes,
  "merge-yard": MergeYard, "beat-the-storm": Storm, "spare-engines": SpareEngines,
};

function ShareButton({ level, line }: { level: Level; line: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    const text = `${level.title}: ${line}`;
    try {
      if (navigator.share) await navigator.share({ title: level.title, text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); }
    } catch { /* the player closed the share sheet */ }
  };
  return <button type="button" className="g-btn" onClick={share}>{copied ? "Link copied" : "Share this level"}</button>;
}

export function PlayLevel({ level }: { level: Level }) {
  const Game = GAMES[level.slug];
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<{ stars: number; line: string } | null>(null);
  const [peek, setPeek] = useState(false);
  const progress = useProgress();
  const after = useRef<HTMLElement>(null);
  const next = LEVELS.find((l) => l.number === level.number + 1);
  const act = ACTS.find((a) => a.id === level.act)!;

  useEffect(() => {
    if (!result) return;
    after.current?.focus({ preventScroll: true });
    after.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [result]);

  const win = (stars: number, line: string) => { recordStars(level.slug, stars); play("win"); setResult({ stars, line }); };
  const again = () => { setResult(null); setRun(run + 1); window.scrollTo({ top: 0 }); };

  return (
    <main className={`g-level act-${level.act}`}>
      <div className={`g-title band on-${level.act}`}>
        <div className="words">
          <p><Link href={`/#${act.id}`}>{act.name}</Link>, level {level.number} of {LEVELS.length}</p>
          <h1>{level.title}</h1>
          <p className="goal">{level.goal}</p>
        </div>
        <SearchMoment moment={level.moment} />
      </div>

      <section className="g-stage band" aria-label="The puzzle"><Game key={run} onWin={win} /></section>

      {result && (
        <section className={`g-won band on-${level.act}`} ref={after} tabIndex={-1} aria-label="Level complete">
          <div className="shown"><div className="roll"><WagonIcon cargo={level.cargo} /></div><SearchMoment moment={level.moment} solved /></div>
          <div>
            <StarRow stars={result.stars} />
            <h2>{level.cargo === "engine" ? "The engine is yours" : `${level.wagon} is coupled on`}</h2>
            <p>{result.line}</p>
            <div className="acts">
              <Link className="g-btn go" href={next ? `/play/${next.slug}` : "/play/full-steam"}>{next ? `Next: ${next.title}` : "Drive the whole train"}</Link>
              <button type="button" className="g-btn" onClick={again}>{result.stars < 3 ? "Try for three stars" : "Play again"}</button>
              <ShareButton level={level} line={result.line} />
            </div>
          </div>
        </section>
      )}

      {result || peek || progress[level.slug] ? (
        <section className="g-lesson band">
          <h2>What you just worked out</h2>
          <div className="plain">{level.built.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</div>
          <MyTrain current={level.slug} />
          <details>
            <summary>Curious? See what engineers call it</summary>
            <dl>
              <dt>The proper name</dt><dd className="term">{level.term}</dd>
              <dt>In a real search engine</dt><dd>{level.real}</dd>
              <dt>In Wagon</dt><dd>{level.wagonNote} <a href={WAGON_URL}>See Wagon</a></dd>
              <dt>Read more</dt>
              <dd className="chs">{level.chapters.map((slug) => { const c = chapterBySlug(slug)!; return <Link key={slug} href={`/ch/${slug}`}>{c.number}. {c.title}</Link>; })}</dd>
            </dl>
          </details>
        </section>
      ) : (
        <p className="g-peek band"><button type="button" onClick={() => setPeek(true)}>Show me the answer in words</button></p>
      )}
    </main>
  );
}
