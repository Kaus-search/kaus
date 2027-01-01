/** Checks the rules of Pick Three: every level can be won, and nothing is ever lost. */
import { fetchList, isFull, LEVELS, makeLevel, put, SEARCH_FROM, SLOTS, SORT_FROM, three } from "../lib/heap/rules";

let bad = 0, all = 0;
const check = (ok: boolean, what: string) => { all++; if (!ok) { bad++; console.error("FAIL", what); } };

for (let n = 0; n < 300; n++) {
  const level = makeLevel(n), count = new Map<string, number>();
  for (const t of level.things) count.set(t, (count.get(t) ?? 0) + 1);
  check([...count.values()].every((c) => c % 3 === 0), `level ${n + 1}: everything comes in threes`);
  check(level.goals.every((g) => count.get(g.face) === g.need && g.need <= 6), `level ${n + 1}: what to find is there, at most six of each`);
  check(new Set(level.goals.map((g) => g.face)).size === level.goals.length && level.goals.length <= 3, `level ${n + 1}: one to three different goals`);
  check(level.things.length <= 110, `level ${n + 1}: not too many things (${level.things.length})`);
  check(JSON.stringify(makeLevel(n)) === JSON.stringify(level), `level ${n + 1}: always the same`);

  // Play it with the search alone.
  const goals = level.goals.map((g) => ({ ...g }));
  let tray: { face: string }[] = [], moves = 0;
  for (let want = fetchList(goals, tray); want && moves < 200; want = fetchList(goals, tray)) {
    for (let i = 0; i < want.count; i++, moves++) tray = put(tray, { face: want.face });
    const done = three(tray);
    if (done) { tray = tray.filter((t) => !done.includes(t)); goals.find((g) => g.face === done[0].face)!.need -= 3; }
    check(!isFull(tray), `level ${n + 1}: the tray never fills when you only take what is wanted`);
  }
  check(goals.every((g) => g.need === 0), `level ${n + 1}: can be won`);
}
check(makeLevel(0).goals[0].face === "🍎" && makeLevel(0).things.length === 9, "the first level is three apples among nine things");
check(makeLevel(SORT_FROM).sort && !makeLevel(SORT_FROM - 1).sort, "sorting arrives on its level");
check(makeLevel(SEARCH_FROM).search && makeLevel(SEARCH_FROM).sort && !makeLevel(SEARCH_FROM - 1).search, "searching arrives on its level");
check(LEVELS === 12 && SLOTS === 7, "sizes");
const mixed = ["a", "b", "a", "b", "a"].reduce<{ face: string }[]>((t, face) => put(t, { face }), []);
check(mixed.map((t) => t.face).join("") === "aaabb" && three(mixed)?.length === 3, "the same kinds sit together");
console.log(`${all - bad}/${all} checks passed`);
process.exit(bad ? 1 : 0);
