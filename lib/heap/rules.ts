/** The rules of the heap game. No screen, no clock: the same functions run the game and its checks. */
import { seeded } from "./random";

export const SLOTS = 7;
/** pile: things differ in kind. tint: in kind and colour. best: every thing has likes, and only the three most liked will do. */
export type Mode = "pile" | "tint" | "best";
export type Item = { face: string; tint?: number; likes?: number };
export type Customer = { who: string; want: Item };
export type Level = { mode: Mode; things: Item[]; customers: Customer[]; seats: number; sort: boolean; search: boolean; patience: number };
export const keyOf = (t: Item) => t.face + (t.tint ?? "");

const SETS: string[][] = [
  ["🍎", "🍌", "🍇", "🍓", "🍉", "🍊", "🍍", "🥝", "🍑", "🍒", "🍋", "🥥", "🍐", "🥭"],
  ["🐶", "🐱", "🐼", "🦊", "🐸", "🐵", "🐷", "🦁", "🐯", "🐰", "🐨", "🐮", "🐻", "🐔"],
  ["🍩", "🍪", "🧁", "🍭", "🍦", "🍫", "🍿", "🎂", "🍬", "🥧", "🍯", "🥞", "🍕", "🍔"],
  ["⚽", "🏀", "🎾", "🏏", "🎈", "🎁", "🎲", "🧸", "🪁", "🎸", "🥁", "🎺", "🏆", "🎯"],
  ["🚗", "🚌", "🚂", "✈️", "🚀", "🚲", "⛵", "🚁", "🚜", "🛵", "🚒", "🚕", "🚑", "🛶"],
  ["🐟", "🐙", "🦀", "🐬", "🐳", "🐢", "🐚", "🦈", "🦐", "🐠", "🐡", "🦑", "⚓", "🌊"],
  ["🔑", "⏰", "📷", "💡", "☂️", "🔔", "✂️", "📚", "🎒", "👓", "🔨", "🕯️", "💎", "👑"],
  ["🌹", "🌻", "🌵", "🍄", "🍀", "🌴", "🦋", "🐝", "🐞", "🌙", "⭐", "☀️", "🌈", "❄️"],
];
/** Things that are easy to mix up, for when the player has warmed up. */
const ALIKE: string[][] = [["🍎", "🍅", "🍒", "🍓", "🌶️"], ["🐻", "🧸", "🐵", "🐶", "🦊"], ["🏀", "🍊", "🎃", "🥭", "🍑"], ["🐟", "🐠", "🐡", "🐬", "🦈"], ["🍀", "🥦", "🥝", "🐸", "🐢"], ["⭐", "🌻", "☀️", "🍋", "🏆"]];

/** Faces that still look right in any colour. The colours themselves are in components/heap/draw.ts. */
const TINTABLE = ["🎈", "🚗", "🎁", "🧢", "🦋", "🌷", "🎒"];
export const TINTS = 4;
const ANIMALS = ["🐶", "🐱", "🐼", "🦊", "🐸", "🐵", "🐷", "🦁", "🐯", "🐰", "🐨", "🐮", "🐻", "🐔", "🦄", "🐧"];

type Shape = { mode?: Mode; kinds: number; of?: number; total: number; customers: number; sort?: boolean; search?: boolean };
const SHAPES: Shape[] = [
  { kinds: 3, total: 9, customers: 1 },
  { kinds: 5, total: 18, customers: 2 },
  { kinds: 7, total: 27, customers: 3 },
  { kinds: 9, total: 42, customers: 4 },
  { kinds: 14, total: 90, customers: 5, sort: true },
  { kinds: 10, total: 54, customers: 5, sort: true },
  { kinds: 11, total: 60, customers: 5 },
  { kinds: 14, total: 90, customers: 6, sort: true, search: true },
  { mode: "tint", kinds: 3, of: 3, total: 27, customers: 3 },
  { mode: "tint", kinds: 4, of: 4, total: 78, customers: 5, sort: true },
  { mode: "tint", kinds: 4, of: 4, total: 60, customers: 5, search: true },
  { kinds: 13, total: 84, customers: 7, sort: true, search: true },
  { mode: "best", kinds: 3, total: 21, customers: 3 },
  { mode: "best", kinds: 5, total: 50, customers: 5, sort: true },
  { mode: "best", kinds: 5, total: 40, customers: 5, search: true },
  { mode: "tint", kinds: 5, of: 4, total: 96, customers: 8, sort: true, search: true },
];
export const LEVELS = SHAPES.length;
/** The levels that bring something new. */
export const SORT_FROM = 4, SEARCH_FROM = 7, TINT_FROM = 8, TABLE_FROM = 9, BEST_FROM = 12, ROWS_FROM = 13;

export function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

function shapeOf(n: number): Shape {
  if (SHAPES[n]) return SHAPES[n];
  const k = n - LEVELS, mode = (["pile", "best", "tint"] as const)[k % 3], sort = k % 2 === 0;
  return { mode, kinds: mode === "pile" ? 11 + (n % 5) : mode === "tint" ? 4 + (n % 2) : 5 + (n % 2), of: 4, total: mode === "best" ? 48 : 72 + (n % 4) * 6, customers: 6 + (n % 3), sort, search: !sort || k % 4 === 0 };
}

/** Level 0 is the first. After the last planned one they go on for ever. */
export function makeLevel(n: number): Level {
  const random = seeded(n * 977 + 5), shape = shapeOf(n), { mode = "pile", kinds, total } = shape;
  const first = SETS[n % SETS.length], other = SETS[(n * 3 + 1) % SETS.length], like = n > 4 && n % 2 ? ALIKE[n % ALIKE.length] : [];
  const pool = mode === "tint" ? shuffle([...TINTABLE], random) : mode === "best" ? shuffle([...SETS[n % 2 ? 2 : 0]], random) : [...new Set([...like, ...shuffle([...first], random), ...shuffle([...other], random), ...shuffle(SETS.flat(), random)])];
  // The very first thing to find is an apple, whatever the dice say.
  const faces = n === 0 ? ["🍎", "🍌", "🍇"] : pool.slice(0, kinds);
  const items: Item[] = mode === "tint" ? faces.flatMap((face) => Array.from({ length: shape.of! }, (_, tint) => ({ face, tint }))) : faces.map((face) => ({ face }));

  // What the customers ask for. Nobody asks for what the two before them asked for, if there is a choice.
  const order = mode === "pile" ? [...items] : shuffle([...items], random), who = shuffle([...ANIMALS.filter((a) => !faces.includes(a))], random);
  const customers = Array.from({ length: shape.customers }, (_, i) => ({ who: n === 0 ? "🐰" : who[i % who.length], want: order[i % Math.min(order.length, mode === "pile" ? Math.max(3, Math.ceil(shape.customers * 0.7)) : order.length)] }));

  const counts = new Map(items.map((t) => [keyOf(t), 3]));
  const asked = new Map<string, number>();
  for (const c of customers) asked.set(keyOf(c.want), (asked.get(keyOf(c.want)) ?? 0) + 3);
  for (const [k, c] of asked) counts.set(k, c);
  const sum = () => [...counts.values()].reduce((a, b) => a + b, 0);
  if (mode === "best") for (const t of items) counts.set(keyOf(t), Math.max(Math.round(total / kinds), (asked.get(keyOf(t)) ?? 0) + 3));
  else while (sum() < total) { const k = keyOf(items[Math.floor(random() * items.length)]); if (counts.get(k)! < 12) counts.set(k, counts.get(k)! + 3); }

  const things = items.flatMap((t) => {
    // No two of a kind have the same number of likes, so that there is never a doubt about the best three.
    const likes = mode === "best" ? shuffle(Array.from({ length: 99 }, (_, i) => i + 1), random) : [];
    return Array.from({ length: counts.get(keyOf(t))! }, (_, i) => (mode === "best" ? { ...t, likes: likes[i] } : { ...t }));
  });
  return { mode, things: shuffle(things, random), customers, seats: Math.min(shape.customers, n < 2 ? 1 : n < 6 ? 2 : 3), sort: !!shape.sort, search: !!shape.search, patience: n < 5 ? 0 : 26 };
}

/** What the next customer asks for: the plan, unless it is gone or someone is already asking for it. */
export function nextWant(plan: Item, left: Item[], taken: string[]): Item | null {
  const count = new Map<string, { item: Item; n: number }>();
  for (const t of left) { const k = keyOf(t), c = count.get(k); if (c) c.n++; else count.set(k, { item: { face: t.face, tint: t.tint }, n: 1 }); }
  const free = [...count].filter(([k, c]) => c.n >= 3 && !taken.includes(k));
  return (free.find(([k]) => k === keyOf(plan)) ?? free[0])?.[1].item ?? null;
}
/** The three that will do, where only the best will do. */
export const bestThree = <T extends Item>(things: T[], want: Item): T[] => things.filter((t) => keyOf(t) === keyOf(want)).sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0)).slice(0, 3);

/** A new thing goes next to its own kind. */
export function put<T extends Item>(tray: T[], thing: T): T[] {
  const last = tray.findLastIndex((t) => keyOf(t) === keyOf(thing)), at = last === -1 ? tray.length : last + 1;
  return [...tray.slice(0, at), thing, ...tray.slice(at)];
}
/** The first three alike, if there are any. */
export function three<T extends Item>(tray: T[]): T[] | null {
  for (let i = 2; i < tray.length; i++) if (keyOf(tray[i]) === keyOf(tray[i - 1]) && keyOf(tray[i]) === keyOf(tray[i - 2])) return tray.slice(i - 2, i + 1);
  return null;
}
export const isFull = (tray: unknown[]) => tray.length >= SLOTS;

/** What the search button fetches: as many as are missing for the customer who is nearest to being served. */
export function fetchList(wants: Item[], tray: Item[]): { want: Item; count: number } | null {
  const held = (w: Item) => tray.filter((t) => keyOf(t) === keyOf(w)).length;
  const best = [...wants].sort((a, b) => held(b) - held(a))[0];
  return best ? { want: best, count: 3 - held(best) } : null;
}
