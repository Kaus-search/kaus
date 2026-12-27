/**
 * Lost & Found: the rules, with no drawing in sight.
 *
 * You run the lost property office of a busy station. Every box hides one thing,
 * and people will not wait for ever. At first you are the search engine: you
 * open boxes and remember. Between shifts you pick one helper, and each helper
 * is something a real search engine does.
 */

export const ITEMS = ["duck", "key", "bell", "apple", "mushroom", "umbrella", "fish", "mug", "sock", "cactus", "frog", "hat"] as const;
export type Item = number;
/** Four colours, three things each. */
export const colourOf = (item: Item) => Math.floor(item / 3);
/** The order in which things join the game, so the first shift mixes colours. */
const ARRIVAL: Item[] = [0, 3, 6, 9, 1, 4, 7, 10, 2, 5, 8, 11];

export type UpgradeId = "labels" | "night" | "colours" | "tray" | "ears" | "hands" | "robot" | "notebook" | "sparkle";
export interface Upgrade { id: UpgradeId; name: string; does: string; term: string; real: string; needs?: UpgradeId; from?: number }

export const UPGRADES: Upgrade[] = [
  { id: "labels", name: "Label maker", does: "Every box you have looked into gets a picture on the front.", term: "an index", real: "A search engine reads each page once and writes down what is on it. After that it never has to look again." },
  { id: "colours", name: "Colour tape", does: "Tape on each box shows the colour of the thing inside.", term: "a filter", real: "Search engines sort pages into groups, so that most of them can be ruled out without opening one." },
  { id: "tray", name: "Counter tray", does: "Keeps copies of the last two things you gave out. Someone wants one? Tap the person.", term: "a cache", real: "Many people search for the same thing, so the newest answers are kept ready." },
  { id: "hands", name: "Quick hands", does: "You open boxes twice as fast.", term: "a faster machine", real: "The simplest way to speed up a search. It is also the most expensive, and it runs out first." },
  { id: "ears", name: "Good ears", does: "You understand people who mumble.", term: "spelling correction", real: "When you mistype, a search engine looks for the closest word it knows.", from: 2 },
  { id: "robot", name: "Helper robot", does: "Finds a box for you every few seconds.", term: "a second machine", real: "Big search engines share the work between thousands of machines.", from: 2 },
  { id: "sparkle", name: "Gold detector", does: "Boxes with a golden thing sparkle. Gold pays three times as much.", term: "ranking", real: "When many pages match, the best one should be on top.", from: 2 },
  { id: "night", name: "Night clerk", does: "Labels every box before the doors open.", term: "indexing ahead of time", real: "The slow work happens before anyone asks. That is why an answer takes a blink.", needs: "labels" },
  { id: "notebook", name: "Notebook", does: "After a power cut, your labels come back.", term: "a write-ahead log", real: "Everything is written down the moment it happens, so a crash loses nothing.", needs: "labels", from: 3 },
];

export interface Box {
  item: Item; gold: boolean;
  /** shut, being looked into, taken, or being refilled in full view. */
  state: "shut" | "open" | "empty" | "refill";
  t: number;
  /** The player has seen what is inside since it was last filled. */
  seen: boolean;
}
export interface Person { id: number; want: Item; mumbles: boolean; left: number; patience: number; state: "wait" | "happy" | "gone"; t: number; slot: number }

export type Event =
  | { type: "open" | "miss" | "shut" | "refill" | "repeat"; box: number }
  | { type: "serve"; box: number; person: number; item: Item; gold: boolean; points: number; streak: number; by: "you" | "robot" | "tray" }
  | { type: "arrive" | "lost"; person: number }
  | { type: "dark" | "light" | "shiftStart" | "shiftEnd" | "over" };

export interface Game {
  phase: "play" | "pick" | "over";
  shift: number; hearts: number; score: number; streak: number; best: number; served: number;
  boxes: Box[]; people: Person[]; toCome: number; next: number; ids: number;
  hands: number; queued: number; robot: number; dark: number; darkAt: number; lostThisShift: number;
  tray: Item[]; recent: Item[]; owned: UpgradeId[]; offer: UpgradeId[]; events: Event[]; rand: () => number;
  /** Waits for the very first tap before any clock starts. */
  waiting: boolean;
}

export const HEARTS = 3;
const LOOK = 1.05, REFILL_AFTER = 0.7, REFILL_SHOW = 1.35;

export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SHIFT_NAMES = ["Early train", "Market day", "The mumblers", "Stormy night", "Rush hour"];
export const shiftName = (n: number) => SHIFT_NAMES[n - 1] ?? `Holiday ${n - SHIFT_NAMES.length}`;

export const plan = (n: number) => ({
  boxes: [6, 9, 12, 12][n - 1] ?? 16,
  kinds: Math.min(12, 4 + n * 2),
  people: 4 + n * 2,
  atOnce: [2, 3, 3, 4][n - 1] ?? 4,
  gap: Math.max(0.4, 3.4 * 0.8 ** (n - 1)),
  patience: 1 + 15 * 0.84 ** (n - 1),
  mumble: n < 3 ? 0 : Math.min(0.6, 0.25 + n * 0.05),
  dark: n >= 4,
  craze: n >= 5 ? 0.55 : 0.3,
});

const pickOne = <T,>(g: Game, list: T[]) => list[Math.floor(g.rand() * list.length)];
const has = (g: Game, id: UpgradeId) => g.owned.includes(id);
const kindsNow = (g: Game) => ARRIVAL.slice(0, plan(g.shift).kinds);
/** Handing something over is quick. A wrong box has to be closed again, and that is what makes searching slow. */
const speed = (g: Game, right: boolean) => (right ? 0.22 : 0.85) * (has(g, "hands") ? 0.5 : 1);

export function newGame(seed: number): Game {
  const g: Game = {
    phase: "play", shift: 0, hearts: HEARTS, score: 0, streak: 0, best: 0, served: 0, boxes: [], people: [], toCome: 0, next: 0, ids: 0,
    hands: 0, queued: -1, robot: 0, dark: 0, darkAt: -1, lostThisShift: 0, tray: [], recent: [], owned: [], offer: [], events: [], rand: random(seed), waiting: true,
  };
  startShift(g);
  return g;
}

function startShift(g: Game) {
  g.shift++;
  g.phase = "play";
  const p = plan(g.shift), kinds = kindsNow(g);
  // Every kind appears before any kind appears twice.
  const bag: Item[] = [];
  while (bag.length < p.boxes) bag.push(...[...kinds].sort(() => g.rand() - 0.5));
  g.boxes = bag.slice(0, p.boxes).map((item) => ({ item, gold: g.rand() < 0.12, state: "shut", t: 0, seen: has(g, "night") }));
  g.people = []; g.toCome = p.people; g.next = 0.3; g.hands = 0; g.queued = -1; g.robot = 4; g.lostThisShift = 0; g.recent = [];
  g.dark = 0; g.darkAt = p.dark ? Math.floor(p.people * 0.55) : -1;
  g.events.push({ type: "shiftStart" });
}

/** How many of a thing can still be handed out, refills included. */
const stock = (g: Game, item: Item) => g.boxes.filter((b) => b.item === item && b.state !== "empty").length;
const waiting = (g: Game) => g.people.filter((p) => p.state === "wait");
const wanted = (g: Game, item: Item) => waiting(g).filter((p) => p.want === item).length;

function arrive(g: Game) {
  const p = plan(g.shift);
  const free = kindsNow(g).filter((k) => stock(g, k) > wanted(g, k));
  const craze = free.filter((k) => g.recent.includes(k) || g.tray.includes(k));
  // The very first box is always the right one: the first tap should feel good.
  const want = g.waiting ? g.boxes[0].item : craze.length && g.rand() < p.craze ? pickOne(g, craze) : pickOne(g, free.length ? free : kindsNow(g));
  const taken = g.people.map((x) => x.slot);
  const slot = [0, 1, 2, 3].find((s) => !taken.includes(s)) ?? 0;
  g.people.push({ id: ++g.ids, want, mumbles: g.rand() < p.mumble, left: p.patience, patience: p.patience, state: "wait", t: 0, slot });
  g.toCome--;
  g.next = p.gap * (0.75 + g.rand() * 0.5);
  g.events.push({ type: "arrive", person: g.ids });
}

const urgent = (g: Game, item: Item) => waiting(g).filter((p) => p.want === item).sort((a, b) => a.left - b.left)[0];

function serve(g: Game, person: Person, box: number, gold: boolean, by: "you" | "robot" | "tray") {
  person.state = "happy"; person.t = 0;
  g.served++; g.streak++; g.best = Math.max(g.best, g.streak);
  const points = Math.round((10 + 10 * (person.left / person.patience)) * times(g.streak) * (gold ? 3 : 1));
  g.score += points;
  g.recent = [person.want, ...g.recent.filter((x) => x !== person.want)].slice(0, 2);
  if (has(g, "tray") && by !== "tray") g.tray = [person.want, ...g.tray.filter((x) => x !== person.want)].slice(0, 2);
  g.events.push({ type: "serve", box, person: person.id, item: person.want, gold, points, streak: g.streak, by });
}

/** The multiplier: one more for every three in a row, up to five. */
export const times = (streak: number) => Math.min(5, 1 + Math.floor(streak / 3));

function take(g: Game, i: number, by: "you" | "robot"): boolean {
  const b = g.boxes[i], person = urgent(g, b.item);
  if (!person) return false;
  serve(g, person, i, b.gold, by);
  b.state = "empty"; b.t = 0; b.seen = false;
  return true;
}

export function tapBox(g: Game, i: number) {
  if (g.phase !== "play" || g.dark > 0 || !g.boxes[i]) return;
  g.waiting = false;
  if (g.hands > 0) { g.queued = i; return; }
  const b = g.boxes[i];
  if (b.state === "empty") return;
  g.hands = speed(g, true);
  const known = b.seen;
  g.events.push({ type: "open", box: i });
  if (take(g, i, "you")) return;
  if (b.state === "refill") return;
  // Looking into a new box is searching. Looking twice is forgetting, and that costs the streak.
  if (known && b.state === "shut" && !has(g, "labels")) {
    if (g.streak >= 3) g.events.push({ type: "repeat", box: i });
    g.streak = 0;
  }
  g.hands = speed(g, false);
  g.events.push({ type: "miss", box: i });
  b.state = "open"; b.t = 0; b.seen = true;
}

export function tapPerson(g: Game, id: number): boolean {
  const p = g.people.find((x) => x.id === id);
  if (g.phase !== "play" || !p || p.state !== "wait" || !g.tray.includes(p.want) || g.dark > 0) return false;
  serve(g, p, -1, false, "tray");
  return true;
}

export function choose(g: Game, id: UpgradeId) {
  if (g.phase !== "pick") return;
  g.owned.push(id);
  startShift(g);
}

function offerThree(g: Game): UpgradeId[] {
  const can = UPGRADES.filter((u) => !g.owned.includes(u.id) && (!u.needs || g.owned.includes(u.needs)) && (u.from ?? 1) <= g.shift);
  const list = can.map((u) => u.id).sort(() => g.rand() - 0.5);
  // The label maker is the heart of it, so it is on the table until it is taken.
  const first = can.some((u) => u.id === "labels") ? ["labels" as const] : [];
  return [...first, ...list.filter((id) => id !== "labels")].slice(0, 3).sort(() => g.rand() - 0.5);
}

function fill(g: Game, b: Box) {
  const short = waiting(g).map((p) => p.want).find((w) => stock(g, w) < wanted(g, w));
  b.item = short ?? pickOne(g, kindsNow(g).filter((k) => stock(g, k) === 0).concat(pickOne(g, kindsNow(g))));
  b.gold = g.rand() < 0.12;
}

export function step(g: Game, dt: number) {
  if (g.phase !== "play") return;
  g.boxes.forEach((b, i) => {
    b.t += dt;
    if (b.state === "open" && b.t > LOOK) { b.state = "shut"; g.events.push({ type: "shut", box: i }); }
    else if (b.state === "empty" && b.t > REFILL_AFTER) { fill(g, b); b.state = "refill"; b.t = 0; b.seen = true; g.events.push({ type: "refill", box: i }); }
    else if (b.state === "refill" && b.t > REFILL_SHOW) { b.state = "shut"; g.events.push({ type: "shut", box: i }); }
  });
  for (const p of g.people) p.t += dt;
  g.people = g.people.filter((p) => p.state === "wait" || p.t < 0.9);

  if (g.dark > 0) {
    g.dark -= dt;
    if (g.dark <= 0) {
      g.dark = 0;
      if (!has(g, "notebook")) {
        // The boxes were bumped about in the dark, and nobody wrote anything down.
        const mixed = g.boxes.map((b) => ({ item: b.item, gold: b.gold })).sort(() => g.rand() - 0.5);
        g.boxes.forEach((b, i) => { if (b.state !== "empty") { Object.assign(b, mixed[i]); b.state = "shut"; } b.seen = false; });
      }
      g.events.push({ type: "light" });
    }
    return;
  }

  if (g.hands > 0) {
    g.hands -= dt;
    if (g.hands <= 0) { g.hands = 0; const q = g.queued; g.queued = -1; if (q >= 0) tapBox(g, q); }
  }

  const p = plan(g.shift);
  g.next -= dt;
  const queue = waiting(g).length;
  if (g.toCome > 0 && g.people.length < p.atOnce && (g.next <= 0 || queue === 0) && !(g.waiting && g.people.length)) {
    arrive(g);
    if (g.toCome === g.darkAt) { g.dark = 1.7; g.events.push({ type: "dark" }); return; }
  }
  if (g.waiting) return;

  if (has(g, "robot")) {
    g.robot -= dt;
    if (g.robot <= 0) {
      const who = waiting(g).sort((a, b) => a.left - b.left).find((x) => g.boxes.some((b) => b.item === x.want && b.state !== "empty"));
      if (who) { take(g, g.boxes.findIndex((b) => b.item === who.want && b.state !== "empty"), "robot"); g.robot = 6; }
    }
  }

  for (const x of waiting(g)) {
    x.left -= dt;
    if (x.left <= 0) {
      x.state = "gone"; x.t = 0; g.hearts--; g.streak = 0; g.lostThisShift++;
      g.events.push({ type: "lost", person: x.id });
      if (g.hearts <= 0) { g.phase = "over"; g.events.push({ type: "over" }); return; }
    }
  }

  // A want that nothing can satisfy would be unfair, so quietly put one in an unopened box.
  for (const x of waiting(g)) {
    if (g.tray.includes(x.want) || stock(g, x.want) >= wanted(g, x.want) || g.boxes.some((b) => b.state === "empty")) continue;
    const spare = g.boxes.filter((b) => b.state === "shut" && stock(g, b.item) > wanted(g, b.item));
    const b = spare.find((s) => !s.seen) ?? spare[0];
    if (b) { b.item = x.want; b.seen = false; }
  }

  if (g.toCome === 0 && g.people.length === 0) {
    if (g.lostThisShift === 0) g.hearts = Math.min(HEARTS, g.hearts + 1);
    g.offer = offerThree(g);
    g.events.push({ type: "shiftEnd" });
    if (g.offer.length) g.phase = "pick"; else startShift(g);
  }
}

/** What a player can see on the front of a box without opening it. */
export const labelled = (g: Game, b: Box) => b.state === "shut" && b.seen && has(g, "labels");
