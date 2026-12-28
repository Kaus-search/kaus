/**
 * Every puzzle must be winnable, must not start won, and must show the true fewest taps.
 * Run with `npm run test:game`.
 */
import { dailyPuzzle, dayNumber, endlessPuzzle, LEVELS, levelPuzzle } from "../lib/one/levels";
import { libraryOf, rivals, solve, won, type Move, type Puzzle } from "../lib/one/rules";
import { streak } from "../lib/one/saved";

let failures = 0, checks = 0;
function check(name: string, ok: boolean, detail: unknown = "") {
  checks++;
  if (!ok) { failures++; console.log(`FAIL  ${name}`, detail); }
}

function fair(name: string, p: Puzzle) {
  const lib = libraryOf(p.pages), ways = solve(lib, p, p.best);
  check(`${name}: not already won`, !won(lib, p, []));
  check(`${name}: can be won in ${p.best}, and no faster`, ways[0]?.length === p.best, ways[0]);
  check(`${name}: leaves a spare tap`, p.taps > p.best);
  check(`${name}: winning means nobody is left above or beside it`, ways.every((m) => rivals(lib, p, m).length === 0));
  // The fast check and the plain count must agree, also half way.
  const words = lib.pages[p.target].words;
  for (let i = 0; i < words.length; i++) {
    const moves: Move[] = [{ word: words[i], out: false }, { word: words[(i + 3) % words.length], out: false }];
    check(`${name}: both ways of counting agree`, won(lib, p, moves) === (rivals(lib, p, moves).length === 0));
  }
  if (p.kind === "find") check(`${name}: the page itself never falls`, lib.left(ways[0] ?? []).includes(p.target));
}

LEVELS.forEach((_, i) => fair(`level ${i + 1}`, levelPuzzle(i)));
for (let d = 1; d <= 365; d++) fair(`day ${d}`, dailyPuzzle(d));
for (let n = 0; n < 60; n++) fair(`more ${n}`, endlessPuzzle(n));

const pages = dailyPuzzle(1).pages;
check("a thousand different pages", new Set(pages.map((p) => p.text)).size === 1000);
check("everyone gets the same pages", pages === dailyPuzzle(1).pages && pages[0].text === dailyPuzzle(2).pages[0].text);
check("days follow the player's calendar", dayNumber(new Date(2026, 11, 28, 23, 59)) === 1 && dayNumber(new Date(2026, 11, 29, 0, 1)) === 2);
check("a streak survives until today is over", streak({ 3: [1], 4: [1] }, 5) === 2 && streak({ 3: [1] }, 5) === 0);

console.log(`${checks - failures} of ${checks} game checks passed`);
if (failures) process.exit(1);
