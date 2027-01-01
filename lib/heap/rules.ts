/** The rules of the heap game. No screen, no clock: the same functions run the game and its checks. */
import { seeded } from "./random";

export const SLOTS = 7;
export type Goal = { face: string; need: number };
export type Level = { things: string[]; goals: Goal[]; sort: boolean; search: boolean };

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

/** kinds, threes of each kind (on average), kinds to find */
const SHAPE: [number, number, number][] = [[3, 1, 1], [5, 1, 2], [7, 1.3, 2], [9, 1.6, 2], [14, 2.3, 3], [10, 1.8, 2], [11, 1.9, 3], [14, 2.3, 3], [11, 2, 3], [13, 2.1, 3], [13, 2.2, 3], [16, 2.2, 3]];
export const LEVELS = SHAPE.length;
/** The levels that bring something new. */
export const SORT_FROM = 4, SEARCH_FROM = 7;

export function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

/** Level 0 is the first. After the last planned one they go on for ever. */
export function makeLevel(n: number): Level {
  const random = seeded(n * 977 + 5), [kinds, threes, wanted] = SHAPE[n] ?? [11 + (n % 6), 1.9 + (n % 4) * 0.1, 3];
  const first = SETS[n % SETS.length], other = SETS[(n * 3 + 1) % SETS.length];
  const like = n > 4 && n % 2 ? ALIKE[n % ALIKE.length] : [];
  const pool = [...new Set([...like, ...shuffle([...first], random), ...shuffle([...other], random), ...shuffle(SETS.flat(), random)])];
  // The very first thing to find is an apple, whatever the dice say.
  const faces = n === 0 ? ["🍎", "🍌", "🍇"] : pool.slice(0, kinds);
  const counts = faces.map(() => 3);
  // Never more than six to find of one kind: it should stay a hunt, not a chore.
  for (let extra = Math.round(kinds * threes) - kinds; extra > 0;) { const i = Math.floor(random() * kinds); if (counts[i] < (i < wanted ? 6 : 12)) { counts[i] += 3; extra--; } }
  const goals = faces.slice(0, wanted).map((face, i) => ({ face, need: counts[i] }));
  return { things: shuffle(faces.flatMap((f, i) => Array<string>(counts[i]).fill(f)), random), goals, sort: n >= SORT_FROM && (n < SORT_FROM + 2 || n % 2 === 1), search: n >= SEARCH_FROM };
}

export type Tray<T extends { face: string }> = T[];
/** A new thing goes next to its own kind. */
export function put<T extends { face: string }>(tray: Tray<T>, thing: T): Tray<T> {
  const last = tray.findLastIndex((t) => t.face === thing.face), at = last === -1 ? tray.length : last + 1;
  return [...tray.slice(0, at), thing, ...tray.slice(at)];
}
/** The first three alike, if there are any. */
export function three<T extends { face: string }>(tray: Tray<T>): T[] | null {
  for (let i = 2; i < tray.length; i++) if (tray[i].face === tray[i - 1].face && tray[i].face === tray[i - 2].face) return tray.slice(i - 2, i + 1);
  return null;
}
export const isFull = (tray: unknown[]) => tray.length >= SLOTS;

/** What the search button fetches: as many as are missing to make three of something wanted. */
export function fetchList(goals: Goal[], tray: { face: string }[]): { face: string; count: number } | null {
  const open = goals.filter((g) => g.need > 0);
  if (!open.length) return null;
  const held = (f: string) => tray.filter((t) => t.face === f).length;
  const best = open.sort((a, b) => held(b.face) - held(a.face))[0];
  return { face: best.face, count: 3 - held(best.face) };
}
