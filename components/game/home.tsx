"use client";

import Link from "next/link";
import { ACTS, LEVELS, levelsIn } from "@/lib/game/levels";
import { earned, nextLevel, useProgress } from "@/lib/game/progress";
import { StarRow, WagonArt, WagonIcon } from "./art";

export function StartButton() {
  const progress = useProgress();
  const next = nextLevel(progress);
  const n = earned(progress);
  if (!next) return <Link href="/play/full-steam" className="g-btn go big">Drive your train</Link>;
  return <Link href={`/play/${next.slug}`} className="g-btn go big">{n === 0 ? "Play level 1" : `Continue with level ${next.number}`}</Link>;
}

/** The picture at the top: the engine and its first wagons crossing a valley. */
export function Scene() {
  const front = LEVELS.filter((l) => ["engine", "drawers", "scales", "tree", "safe"].includes(l.cargo));
  const wide = (cargo: string) => (cargo === "engine" ? 196 : 148) * 1.5;
  const at = (i: number) => front.slice(0, i).reduce((x, l) => x + wide(l.cargo), 60);
  return (
    <svg className="g-scene" viewBox="0 0 1440 620" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--g-sky1)" /><stop offset="1" stopColor="var(--g-sky2)" /></linearGradient>
        <linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--g-hill3)" /><stop offset="1" stopColor="var(--g-hill4)" /></linearGradient>
      </defs>
      <rect width="1440" height="620" fill="url(#sky)" />
      <circle cx="1180" cy="150" r="62" fill="var(--g-sun)" />
      <g className="g-stars-sky" fill="#fff">{[[880, 60], [960, 150], [1040, 40], [1100, 210], [1290, 60], [1330, 160], [1390, 90], [1010, 220]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={a % 3 ? 2 : 3.2} />)}</g>
      <g className="g-clouds" fill="#fff"><path d="M820 128q6-34 42-30 18-34 56-20 26-12 40 12 38-6 40 38z" /><path d="M1240 268q4-22 28-20 14-22 38-12 30-8 34 32z" opacity=".8" /></g>
      <path d="M0 400L170 330 330 390 520 320 660 380 860 230 1010 370 1180 210 1330 330 1440 270V620H0z" fill="var(--g-hill1)" />
      <path d="M860 230l46 43-26 0-18 22-24-24-28 12zM1180 210l57 46-31 0-22 24-28-28-28 10z" fill="#fff" opacity=".75" />
      <path d="M0 430Q220 330 460 410T900 390 1440 400V620H0z" fill="var(--g-hill2)" />
      <g fill="var(--g-hill1)">{[70, 118, 640, 690, 735, 1050, 1290, 1345].map((t, i) => <path key={t} d={`M${t} ${430 - (i % 3) * 8}l22-62 22 62z`} />)}</g>
      <path d="M0 500Q360 440 720 486T1440 470V620H0z" fill="url(#near)" />
      {/* viaduct */}
      <path d="M0 534h1440v18H0z" fill="var(--g-stone)" /><path d="M0 534h1440v5H0z" fill="#fff" opacity=".35" />
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${i * 120 - 14} 552h28v68h-28z`} fill="var(--g-stone)" />)}
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${i * 120 + 6} 552h8v68h-8z`} fill="#000" opacity=".15" />)}
      <path d="M0 529h1440" stroke="var(--g-iron)" strokeWidth="6" />
      <g className="g-run">
        <g className="g-smoke" fill="#fff">{[0, 1, 2, 3].map((i) => <circle key={i} cx={156} cy={322} r={17} style={{ animationDelay: `${i * -0.9}s` }} />)}</g>
        {front.map((l, i) => <g key={l.slug} transform={`translate(${at(i)} 340) scale(1.5)`} className={`act-${l.act}`}><WagonArt cargo={l.cargo} /></g>)}
      </g>
    </svg>
  );
}

export function LevelMap() {
  const progress = useProgress();
  const next = nextLevel(progress);
  return (
    <>
      {ACTS.map((act) => (
        <section key={act.id} className={`g-act band on-${act.id}`} id={act.id}>
          <div className="head"><h2>{act.name}</h2><p>{act.line}</p></div>
          <ol>
            {levelsIn(act.id).map((l) => {
              const stars = progress[l.slug] ?? 0;
              return (
                <li key={l.slug} className={`act-${l.act} ${stars ? "won" : ""} ${l.slug === next?.slug ? "next" : ""}`}>
                  <Link href={`/play/${l.slug}`}>
                    <WagonIcon cargo={l.cargo} />
                    <span className="rail" />
                    <strong><i>{l.number}</i> {l.title}</strong>
                    <span className="hook">{l.hook}</span>
                    <StarRow stars={stars} />
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </>
  );
}
