/** The rules of Down to One. No screen, no clock: the same functions run the game and its checks. */
import { porterStem } from "../engine/stemmer";
import { seeded } from "./random";
import { SHARED, THINGS } from "./things";

export type Thing = { id: number; face: string; name: string; names: string[]; words: string[]; likes: number };

/** find: everyone else has to go. first: you only have to be the most liked of those who stay. */
export type Goal = "find" | "first";
export type Move = { word: string; not: boolean };
export type Puzzle = { goal: Goal; crowd: number[]; target: number; banned: string[]; par: number };

const plain = (face: string) => face.replaceAll("\ufe0f", "");
/** "wing", "wings" and "winged" are one word to the game, as they are to a search engine. */
export const root = (word: string) => porterStem(word.toLowerCase().replace(/[^\p{L}]/gu, ""));

function readThings(): Thing[] {
  const things: Thing[] = [], byFace = new Map<string, Thing>(), random = seeded(2027);
  let common: string[] = [];
  for (const line of THINGS.trim().split("\n")) {
    if (line.startsWith("##")) { common = line.slice(2).trim().split(" "); continue; }
    const [head, own] = line.split("|");
    const [face, namePart] = head.trim().split(" ");
    const names = namePart.split("/");
    const thing: Thing = { id: things.length, face, name: names[0], names, words: [...names, ...own.trim().split(" "), ...common], likes: Math.floor(20 * Math.exp(random() * 6.2)) };
    things.push(thing);
    byFace.set(plain(face), thing);
  }
  const faces = [...byFace.keys()].sort((a, b) => b.length - a.length);
  for (const line of SHARED.trim().split("\n")) {
    const at = line.indexOf(" "), words = line.slice(0, at).split("/");
    let rest = plain(line.slice(at + 1));
    for (const face of faces) if (rest.includes(face)) { rest = rest.replaceAll(face, " "); byFace.get(face)!.words.push(...words); }
  }
  for (const t of things) t.words = [...new Set(t.words)];
  return things;
}

export const ALL: Thing[] = readThings();

/** For every word, the list of things that have it. This is the whole trick of a search engine. */
const LISTS = new Map<string, Set<number>>();
/** The way each word is written, most used first, for the suggestions. */
export const VOCABULARY: string[] = [];
{
  const uses = new Map<string, number>();
  for (const t of ALL) for (const w of t.words) {
    const r = root(w), list = LISTS.get(r);
    if (list) list.add(t.id); else LISTS.set(r, new Set([t.id]));
    uses.set(w, (uses.get(w) ?? 0) + 1);
  }
  VOCABULARY.push(...[...uses].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).map(([w]) => w));
}

export const has = (id: number, word: string) => LISTS.get(root(word))?.has(id) ?? false;
export const known = (word: string) => LISTS.has(root(word));

export const fits = (id: number, moves: Move[]) => moves.every((m) => has(id, m.word) !== m.not);
export const staying = (p: Puzzle, moves: Move[]) => p.crowd.filter((id) => fits(id, moves));
/** Those the player still has to get rid of. */
export function rivals(p: Puzzle, moves: Move[]) {
  const mine = ALL[p.target].likes;
  return staying(p, moves).filter((id) => id !== p.target && (p.goal === "find" || ALL[id].likes > mine));
}
export const isBanned = (p: Pick<Puzzle, "banned">, word: string) => p.banned.some((b) => root(b) === root(word));

export type Verdict = "ok" | "banned" | "unknown" | "used" | "hits-target";
/** Only "ok" counts as a word. Everything else is free, so guessing never hurts. */
export function judge(p: Puzzle, moves: Move[], move: Move): Verdict {
  if (isBanned(p, move.word)) return "banned";
  if (!known(move.word)) return "unknown";
  if (moves.some((m) => root(m.word) === root(move.word))) return "used";
  if (has(p.target, move.word) === move.not) return "hits-target";
  return "ok";
}

/** The fewest words that win, using only words that at least `ordinary` things in the crowd share. */
export function solve(p: Omit<Puzzle, "par">, ordinary = 1, limit = 3): string[] | null {
  const puzzle = { ...p, par: 0 }, crowd = new Set(p.crowd);
  const others = rivals(puzzle, []);
  const words: { word: string; left: Set<number> }[] = [], seen = new Set<string>();
  for (const word of ALL[p.target].words) {
    const r = root(word);
    if (seen.has(r) || isBanned(p, word)) continue;
    seen.add(r);
    if ([...LISTS.get(r)!].filter((id) => crowd.has(id)).length < ordinary) continue;
    words.push({ word, left: new Set(others.filter((id) => has(id, word))) });
  }
  let layer = words.map((w, i) => ({ used: [w.word], left: w.left, next: i + 1 }));
  for (let n = 1; n <= limit; n++) {
    const win = layer.find((l) => l.left.size === 0);
    if (win) return win.used;
    layer = layer.flatMap((l) => words.slice(l.next).map((w, i) => ({ used: [...l.used, w.word], left: new Set([...l.left].filter((id) => w.left.has(id))), next: l.next + i + 1 })));
  }
  return null;
}

/** The give-away words: the name, then the words almost nothing else in the crowd has. */
export function giveaways(target: number, crowd: number[], extra: number): string[] {
  const inside = new Set(crowd), banned = [...ALL[target].names], roots = new Set(banned.map(root));
  const rest = ALL[target].words.filter((w) => !roots.has(root(w)))
    .map((w) => ({ w, n: [...LISTS.get(root(w))!].filter((id) => inside.has(id)).length }))
    .filter((x) => x.n <= 2).sort((a, b) => a.n - b.n);
  for (const { w } of rest) {
    if (banned.length >= ALL[target].names.length + extra) break;
    if (!roots.has(root(w))) { roots.add(root(w)); banned.push(w); }
  }
  return banned;
}

/** Good opening words, the ones that would do half the job: hard puzzles take some of them away too. */
export function openers(target: number, crowd: number[], banned: string[], count: number): string[] {
  const inside = new Set(crowd), taken = new Set(banned.map(root)), out: string[] = [];
  const sizes = ALL[target].words.map((w) => ({ w, n: [...LISTS.get(root(w))!].filter((id) => inside.has(id)).length }))
    .filter((x) => x.n >= 5 && x.n <= 45).sort((a, b) => Math.abs(a.n - 16) - Math.abs(b.n - 16));
  for (const { w } of sizes) if (out.length < count && !taken.has(root(w))) { taken.add(root(w)); out.push(w); }
  return out;
}

export type Wish = { target: string; size: number; bans: number; hard?: number; goal?: Goal; seed?: number };
export function makePuzzle({ target: name, size, bans, hard = 0, goal = "find", seed = 1 }: Wish): Puzzle {
  const target = ALL.find((t) => t.name === name)!.id, random = seeded(seed * 7919 + target);
  const others = ALL.map((t) => t.id).filter((id) => id !== target);
  // Relatives first, so that even a small crowd puts up a fight.
  const close = new Map(others.map((id) => [id, ALL[id].words.filter((w) => has(target, w)).length + random() * 3]));
  others.sort((a, b) => close.get(b)! - close.get(a)!);
  const near = others.slice(0, Math.floor(size / 2)), far = others.slice(Math.floor(size / 2));
  const crowd = [target, ...near, ...shuffle(far, random).slice(0, size - 1 - near.length)];
  if (goal === "first") crowd.sort((a, b) => ALL[b].likes - ALL[a].likes); else shuffle(crowd, random);
  // Never take away so many words that nobody could win.
  for (let taken = bans + hard; ; taken--) {
    const banned = giveaways(target, crowd, Math.min(bans, taken));
    banned.push(...openers(target, crowd, banned, Math.max(0, taken - bans)));
    const base = { goal, crowd, target, banned }, usual = solve(base, 3) ?? solve(base, 2);
    if (usual) return { ...base, par: usual.length };
    if (taken <= 0) return { ...base, par: solve(base, 1)?.length ?? 4 };
  }
}

export function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

/** What the player may be trying to write. When nothing starts that way, the closest spelling. */
export function suggest(p: Puzzle, moves: Move[], typed: string, count = 3): string[] {
  if (!typed) return [];
  const free = (w: string) => !isBanned(p, w) && !moves.some((m) => root(m.word) === root(w));
  const out: string[] = [], roots = new Set<string>();
  const add = (w: string) => { if (out.length < count && free(w) && !roots.has(root(w))) { roots.add(root(w)); out.push(w); } };
  if (VOCABULARY.includes(typed)) add(typed);
  for (const w of VOCABULARY) if (w.startsWith(typed)) add(w);
  if (!out.length && typed.length > 2) VOCABULARY.filter((w) => slips(typed, w) <= (typed.length > 5 ? 2 : 1)).sort((a, b) => slips(typed, a) - slips(typed, b)).forEach(add);
  return out;
}

/** Typing slips between two words: a letter missing, extra, wrong or swapped with its neighbour. */
export function slips(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
