/**
 * Every puzzle must be winnable with words a player may use, and must show the right numbers.
 * Run with `npm run test:game`.
 */
import { dailyPuzzle, dayNumber, LEVELS, levelPuzzle, morePuzzle } from "../lib/one/levels";
import { ALL, fits, has, isBanned, judge, known, rivals, solve, staying, suggest, type Move, type Puzzle } from "../lib/one/rules";
import { streak } from "../lib/one/saved";

let failures = 0, checks = 0;
function check(name: string, ok: boolean, detail: unknown = "") {
  checks++;
  if (!ok) { failures++; console.log(`FAIL  ${name}`, detail); }
}

function fair(name: string, p: Puzzle) {
  const way = solve(p), label = `${name} (${ALL[p.target].name})`;
  check(`${label}: not already won`, rivals(p, []).length > 0);
  check(`${label}: can be won`, !!way);
  check(`${label}: the number to beat can be reached`, !!way && way.length <= p.par && p.par <= 3, [way, p.par]);
  check(`${label}: the name itself is not allowed`, ALL[p.target].names.every((n) => isBanned(p, n)));
  const moves: Move[] = [];
  for (const word of way ?? []) {
    check(`${label}: "${word}" is accepted`, judge(p, moves, { word, not: false }) === "ok");
    moves.push({ word, not: false });
    check(`${label}: yours never falls`, staying(p, moves).includes(p.target));
  }
  check(`${label}: nobody is left in the way`, rivals(p, moves).length === 0);
}

LEVELS.forEach((_, i) => fair(`level ${i + 1}`, levelPuzzle(i)));
// One lap of the calendar is every thing once.
for (let d = 1; d <= ALL.length; d++) fair(`day ${d}`, dailyPuzzle(d));
const found: string[] = [];
for (let n = 0; n < 60; n++) { const p = morePuzzle(found, n); fair(`more ${n}`, p); check(`more ${n}: somebody new`, !found.includes(ALL[p.target].name)); found.push(ALL[p.target].name); }

check("no two things share a face or a name", new Set(ALL.map((t) => t.face)).size === ALL.length && new Set(ALL.map((t) => t.name)).size === ALL.length);
check("everybody comes up once before anyone returns", new Set(ALL.map((_, i) => dailyPuzzle(i + 1).target)).size === ALL.length);
const owl = levelPuzzle(3), id = (n: string) => ALL.find((t) => t.name === n)!.id;
check("one word, many endings", has(id("owl"), "eye") && has(id("owl"), "eyes") && known("Wings"));
check("“not” throws out those who have the word", !fits(id("bat"), [{ word: "blood", not: true }]) && fits(id("owl"), [{ word: "blood", not: true }]));
check("a word that would drop your own is refused", judge(owl, [], { word: "bird", not: true }) === "hits-target" && judge(owl, [], { word: "metal", not: false }) === "hits-target");
check("typing slips are forgiven", suggest(owl, [], "elefant").includes("elephant") && suggest(owl, [], "yelow").includes("yellow"));
check("suggestions never offer a word that is not allowed", ALL.every((_, i) => { const p = dailyPuzzle(i + 1); return p.banned.every((b) => !suggest(p, [], b.slice(0, 3), 20).some((w) => isBanned(p, w))); }));
check("days follow the player's calendar", dayNumber(new Date(2026, 11, 31, 23, 59)) === 1 && dayNumber(new Date(2027, 0, 1, 0, 1)) === 2);
check("a streak survives until today is over", streak({ 3: [1], 4: [1] }, 5) === 2 && streak({ 3: [1] }, 5) === 0);

console.log(`${checks - failures} of ${checks} game checks passed`);
if (failures) process.exit(1);
