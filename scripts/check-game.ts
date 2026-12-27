/**
 * Every puzzle in the game must be solvable, must not start solved, and must
 * teach the thing it claims to teach. Run with `npm run test:game`.
 */
import * as P from "../lib/game/puzzles";
import { LEVELS, ACTS } from "../lib/game/levels";
import { CHAPTERS } from "../lib/chapters";

let failures = 0, checks = 0;
function check(name: string, ok: boolean, detail: unknown = "") {
  checks++;
  if (!ok) { failures++; console.log(`FAIL  ${name}`, detail); }
}

check("crates: several to find, and the last one is near the end", P.cratesWith(P.CRATE_WORD).length === 3 && P.cratesWith(P.CRATE_WORD)[2] === 10);

for (const r of P.ANALYZER_ROUNDS) {
  const few = P.fewestFilters(r);
  check(`analyzer "${r.query}": solvable, not with all filters off`, few >= 1 && few <= 4, few);
}
check("analyzer rounds need different numbers of filters", new Set(P.ANALYZER_ROUNDS.map(P.fewestFilters)).size > 1, P.ANALYZER_ROUNDS.map(P.fewestFilters));

const drawers = P.drawersOf(P.PARCELS);
check("drawers: sorted", drawers.map((d) => d.term).join() === [...drawers.map((d) => d.term)].sort().join());
check("drawers: answers", JSON.stringify(P.DRAWER_QUESTIONS.map((q) => P.answerFor(q, drawers))) === "[[0,3],[1,3],[2]]", P.DRAWER_QUESTIONS.map((q) => P.answerFor(q, drawers)));

for (const r of P.RAIL_ROUNDS) check(`rails ${r.a.word}: at least two meetings`, P.common(r.a.docs, r.b.docs).length >= 2);
check("rails: jumping beats stepping by a lot", P.parMoves(P.RAIL_ROUNDS[1]) * 3 < P.parMoves({ ...P.RAIL_ROUNDS[1], jump: false }), [P.parMoves(P.RAIL_ROUNDS[1]), P.parMoves({ ...P.RAIL_ROUNDS[1], jump: false })]);

for (const { target } of P.RARE_ROUNDS) {
  const words = P.RARE_DOCS[target];
  const pairs = words.flatMap((a, i) => words.slice(i + 1).map((b) => [a, b]));
  const good = pairs.filter((p) => P.docsMatching(p).length === 1);
  check(`rare words, parcel ${target}: a pair isolates it, one word does not`, good.length >= 1 && words.every((w) => P.docsMatching([w]).length > 1), good);
  const rarest = [...words].sort((a, b) => P.rareIdf(b) - P.rareIdf(a))[0];
  check(`rare words, parcel ${target}: every answer uses the rarest word`, good.every((p) => p.includes(rarest)));
}

for (const r of P.JUDGE_ROUNDS) {
  check(`judge "${r.title}": does not start solved`, !P.judged(r, r.start));
  let solved = 0;
  for (let k = 0; k <= 100; k++) for (let b = 0; b <= 20; b++) if (P.judged(r, { k1: k / 10, b: b / 20 })) solved++;
  check(`judge "${r.title}": a fair share of the dials solves it`, solved > 60, solved);
  check(`judge "${r.title}": the real defaults solve it`, P.judged(r, { k1: 1.2, b: 0.75 }), P.judgeOrder(r.docs, { k1: 1.2, b: 0.75 }).map((x) => [x.doc.id, x.score]));
}

const par = P.expressPar();
const truth = P.shelfAfter(P.EXPRESS.map((e) => e.score));
check("express: skipping never changes the shelf", par.shelf.join() === truth.join(), [par, truth]);
check("express: plenty to skip", par.skipped >= 5, par);
check("express: a score never beats its own maximum", P.EXPRESS.every((e) => e.score <= e.max));

check("signs: pars", P.SIGNS.map((s) => s.par).join() === "1,2,2", P.SIGNS);
check("reach: a mix", P.REACH.words.filter(P.reachable).length >= 3 && P.REACH.words.some((w) => !P.reachable(w)), P.REACH.words.filter(P.reachable));

const tree = P.buildTree();
check("prune: some words survive, most die", P.fuzzyHits().length >= 3 && P.fuzzyHits().length <= 5, P.fuzzyHits());
check("prune: cuts leave exactly the hits", P.PRUNE_WORDS.filter((w) => !P.perfectCuts(tree).some((c) => w.startsWith(c))).join() === P.fuzzyHits().join(), P.perfectCuts(tree));

const root = P.buildRegions();
const count = (r: P.Region): number => {
  const rel = P.relation(r.box, P.MAP_QUERY);
  if (rel === "out") return 0;
  if (rel === "in") return r.pts.length;
  return r.kids.length ? r.kids.reduce((n, k) => n + count(k), 0) : r.pts.filter((p) => P.inside(p, P.MAP_QUERY)).length;
};
const rels = (r: P.Region): string[] => { const rel = P.relation(r.box, P.MAP_QUERY); return rel === "cross" ? [rel, ...r.kids.flatMap(rels)] : [rel]; };
check("map: boxes agree with checking every point", count(root) === P.MAP_POINTS.filter((p) => P.inside(p, P.MAP_QUERY)).length);
check("map: all three answers come up", ["in", "out", "cross"].every((k) => rels(root).includes(k)), rels(root));

const yard = P.yardPar();
check("yard: a par exists and lazy merging costs more", yard > 0 && yard < 60, yard);

for (const r of P.STORM_ROUNDS) {
  const wins: number[] = [];
  const play = (s: P.StormState) => {
    if (s.hour === r.hours.length) { wins.push(s.coal); return; }
    for (let m = 0; m < 8; m++) {
      const act = { refresh: !!(m & 1), save: !!(m & 2), log: !!(m & 4) };
      if (act.log && !r.log) continue;
      const out = P.stormStep(r, s, act);
      if (!out.fail) play(out.state);
    }
  };
  play(P.stormStart(r));
  check(`storm "${r.title}": solvable`, wins.length > 0);
  console.log(`storm "${r.title}": ${wins.length} winning lines, best leaves ${Math.max(...wins)} coal`);
}

check("spares: a safe layout", P.lossesOf(P.SPARE_ROUNDS[0], [["A", "B"], ["B", "C"], ["C", "A"]]).every((l) => l.lost.length === 0));
check("spares: a careless layout loses data", P.lossesOf(P.SPARE_ROUNDS[0], [["A", "A"], ["B", "B"], ["C", "C"]]).every((l) => l.lost.length === 1));
check("spares: towns", P.lossesOf(P.SPARE_ROUNDS[1], [["A", "B"], ["C", "D"], ["A", "B"], ["C", "D"]]).every((l) => l.lost.length === 0));

const slugs = new Set(CHAPTERS.map((c) => c.slug));
for (const l of LEVELS) {
  check(`level ${l.slug}: links to real chapters`, l.chapters.length > 0 && l.chapters.every((c) => slugs.has(c)), l.chapters);
  check(`level ${l.slug}: belongs to an act`, ACTS.some((a) => a.id === l.act));
}
check("every chapter is reachable from some level", CHAPTERS.every((c) => LEVELS.some((l) => l.chapters.includes(c.slug))), CHAPTERS.filter((c) => !LEVELS.some((l) => l.chapters.includes(c.slug))).map((c) => c.slug));

console.log(`pars: rails ${P.RAIL_ROUNDS.map(P.parMoves)}, express ${JSON.stringify(par)}, cuts ${P.perfectCuts(tree)}, hits ${P.fuzzyHits()}, yard ${yard}, map ${rels(root).length} boxes, filters ${P.ANALYZER_ROUNDS.map(P.fewestFilters)}, reach ${P.REACH.words.filter(P.reachable)}`);
console.log(failures === 0 ? `all ${checks} game checks passed` : `${failures} of ${checks} game checks FAILED`);
if (failures > 0) process.exit(1);
