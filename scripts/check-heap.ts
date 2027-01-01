/** Checks the rules of Pick Three: every level can be won, whatever is tapped first, and nobody asks for what is not there. */
import { BEST_FROM, bestThree, fetchList, isFull, keyOf, LEVELS, makeLevel, nextWant, put, SEARCH_FROM, SLOTS, SORT_FROM, TABLE_FROM, three, type Item } from "../lib/heap/rules";
import { seeded } from "../lib/heap/random";

let bad = 0, all = 0;
const check = (ok: boolean, what: string) => { all++; if (!ok) { bad++; console.error("FAIL", what); } };
const take = (from: Item[], t: Item) => { from.splice(from.indexOf(t), 1); };

for (let n = 0; n < 300; n++) {
  const level = makeLevel(n), name = `level ${n + 1}`, count = new Map<string, number>();
  for (const t of level.things) count.set(keyOf(t), (count.get(keyOf(t)) ?? 0) + 1);
  const asked = new Map<string, number>();
  for (const c of level.customers) asked.set(keyOf(c.want), (asked.get(keyOf(c.want)) ?? 0) + 3);
  check([...asked].every(([k, c]) => (count.get(k) ?? 0) >= c), `${name}: there is enough of what they ask for`);
  check(level.things.length <= 110, `${name}: not too many things (${level.things.length})`);
  check(JSON.stringify(makeLevel(n)) === JSON.stringify(level), `${name}: always the same`);
  check(level.customers.every((c) => !level.things.some((t) => t.face === c.who)), `${name}: nobody in the line is also in the heap`);
  if (level.mode === "best") for (const k of count.keys()) { const l = level.things.filter((t) => keyOf(t) === k).map((t) => t.likes); check(new Set(l).size === l.length, `${name}: no two equally liked`); }

  // Serve everyone. The second time, pop things nobody asked for along the way.
  for (const messy of [false, true]) {
    const random = seeded(n), left = [...level.things], seats: Item[] = [];
    let tray: Item[] = [], next = 0, served = 0;
    const fill = () => { while (seats.length < level.seats && next < level.customers.length) { const w = nextWant(level.customers[next].want, [...left, ...tray], seats.map(keyOf)); if (!w) break; next++; seats.push(w); } };
    fill();
    for (let turn = 0; seats.length && turn < 60; turn++) {
      check(new Set(seats.map(keyOf)).size === seats.length, `${name}: nobody asks for the same at the same time`);
      if (messy && level.mode !== "best" && random() < 0.4) {
        const other = left.find((t) => left.filter((o) => keyOf(o) === keyOf(t)).length >= 3 && !seats.some((s) => keyOf(s) === keyOf(t)));
        if (other) left.filter((o) => keyOf(o) === keyOf(other)).slice(0, 3).forEach((o) => take(left, o));
      }
      const want = fetchList(seats, tray)!, found = level.mode === "best" ? bestThree(left, want.want) : left.filter((t) => keyOf(t) === keyOf(want.want)).slice(0, want.count);
      check(found.length === want.count, `${name}: what they ask for is there`);
      for (const t of found) { take(left, t); tray = put(tray, t); }
      const done = three(tray);
      check(!!done && !isFull(tray), `${name}: three alike go to who asked`);
      if (!done) break;
      tray = tray.filter((t) => !done.includes(t)); seats.splice(seats.findIndex((s) => keyOf(s) === keyOf(done[0])), 1); served++;
      fill();
    }
    check(messy || served === level.customers.length, `${name}: everyone is served (${served} of ${level.customers.length})`);
  }
}
check(makeLevel(0).customers[0].want.face === "🍎" && makeLevel(0).things.length === 9, "the first level is three apples among nine things");
check(makeLevel(SORT_FROM).sort && !makeLevel(SORT_FROM - 1).sort, "sorting arrives on its level");
check(makeLevel(SEARCH_FROM).search && !makeLevel(SEARCH_FROM - 1).search, "searching arrives on its level");
check(makeLevel(TABLE_FROM).mode === "tint" && makeLevel(TABLE_FROM).sort && makeLevel(BEST_FROM).mode === "best", "colours and likes arrive on theirs");
check(LEVELS === 16 && SLOTS === 7, "sizes");
console.log(`${all - bad}/${all} checks passed`);
process.exit(bad ? 1 : 0);
