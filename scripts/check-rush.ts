/**
 * Plays Lost & Found with make-believe people, so its difficulty is measured and
 * not guessed: how far does someone get who taps at random, and someone who remembers?
 */
import * as S from "../lib/rush/sim";

interface Bot { name: string; pause: number; memory: number; picks: "random" | S.UpgradeId[] }
const BOTS: Bot[] = [
  { name: "taps at random", pause: 0.5, memory: 0, picks: "random" },
  { name: "remembers 3, no hurry", pause: 0.85, memory: 3, picks: "random" },
  { name: "remembers 5", pause: 0.65, memory: 5, picks: "random" },
  { name: "remembers 5, picks well", pause: 0.65, memory: 5, picks: ["labels", "night", "ears", "notebook", "hands", "robot", "tray", "colours", "sparkle"] },
  { name: "remembers 5, never labels", pause: 0.65, memory: 5, picks: ["hands", "tray", "ears", "robot", "colours", "sparkle"] },
  { name: "expert", pause: 0.4, memory: 8, picks: ["labels", "night", "ears", "notebook", "hands", "robot", "tray", "colours", "sparkle"] },
];

function run(bot: Bot, seed: number) {
  const g = S.newGame(seed), rand = S.random(seed + 999);
  let known: { box: number; item: number }[] = [], wait = 0.8, time = 0;
  while (g.phase !== "over" && g.shift < 25 && time < 1500) {
    if (g.phase === "pick") {
      const picks = bot.picks;
      const id = picks === "random" ? g.offer[Math.floor(rand() * g.offer.length)] : picks.find((p) => g.offer.includes(p)) ?? g.offer[0];
      S.choose(g, id); known = []; wait = 0.8; continue;
    }
    S.step(g, 1 / 30); time += 1 / 30;
    for (const e of g.events) {
      if (e.type === "miss" || e.type === "refill") known = [...known.filter((k) => k.box !== e.box), { box: e.box, item: g.boxes[e.box].item }].slice(-bot.memory || known.length + 1);
      if (e.type === "serve") known = known.filter((k) => k.box !== e.box);
      if (e.type === "light" && !g.owned.includes("notebook")) known = [];
    }
    if (bot.memory === 0) known = [];
    g.events = [];
    wait -= 1 / 30;
    if (wait > 0) continue;
    wait = bot.pause * (0.8 + rand() * 0.5);
    const people = g.people.filter((p) => p.state === "wait").sort((a, b) => a.left - b.left);
    const clear = people.filter((p) => !p.mumbles || g.owned.includes("ears"));
    const onTray = people.find((p) => g.tray.includes(p.want));
    if (onTray) { S.tapPerson(g, onTray.id); continue; }
    let choice = -1;
    for (const p of clear) {
      const k = g.boxes.findIndex((b, i) => (b.item === p.want && ((bot.memory && S.labelled(g, b)) || b.state === "refill")) || known.some((m) => m.box === i && m.item === p.want));
      if (k >= 0) { choice = k; break; }
    }
    if (choice < 0) {
      const tape = g.owned.includes("colours");
      let open = g.boxes.map((b, i) => ({ b, i })).filter(({ b, i }) => b.state === "shut" && !(bot.memory && S.labelled(g, b)) && !known.some((k) => k.box === i));
      if (tape && clear.length) { const fits = open.filter(({ b }) => clear.some((p) => S.colourOf(p.want) === S.colourOf(b.item))); if (fits.length) open = fits; }
      if (!open.length) open = g.boxes.map((b, i) => ({ b, i })).filter(({ b }) => b.state === "shut");
      if (open.length) choice = open[Math.floor(rand() * open.length)].i;
    }
    if (choice >= 0) S.tapBox(g, choice);
  }
  return { shift: g.shift, score: g.score, time, served: g.served };
}

const mid = (list: number[], q = 0.5) => [...list].sort((a, b) => a - b)[Math.floor(list.length * q)];
const table: Record<string, { shift: number; score: number }> = {};
for (const bot of BOTS) {
  const runs = Array.from({ length: 300 }, (_, i) => run(bot, i * 7 + 1));
  const s = runs.map((r) => r.shift);
  table[bot.name] = { shift: mid(s), score: mid(runs.map((r) => r.score)) };
  console.log(`${bot.name.padEnd(28)} shift ${mid(s, 0.1)}-${mid(s)}-${mid(s, 0.9)}, median ${Math.round(mid(runs.map((r) => r.time)))}s, served ${mid(runs.map((r) => r.served))}, score ${mid(runs.map((r) => r.score))}`);
}
const quarter = mid(Array.from({ length: 300 }, (_, i) => run(BOTS[1], i * 7 + 1).shift), 0.1);
const ok = (name: string, pass: boolean) => { if (!pass) { console.log(`FAIL  ${name}`); process.exitCode = 1; } };
ok("nobody loses in the first shift by being new", quarter >= 3);
ok("remembering beats tapping at random", table["remembers 5"].score > table["taps at random"].score * 1.4);
ok("the label maker is worth it", table["remembers 5, picks well"].shift > table["remembers 5, never labels"].shift);
ok("even an expert loses in the end", table.expert.shift < 25);
