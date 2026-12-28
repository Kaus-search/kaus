/** The rules of Down to One. No screen, no clock: the same functions run the game and its checks. */
import { makePages, type Page } from "./pages";
import { seeded } from "./random";

/** With this many other pages left or fewer, the player can read them. */
export const READABLE = 3;

/** find: other pages fall away. climb: every page stays, and yours has to reach the top. */
export type Kind = "find" | "climb";
/** `out` marks a word taken from another page: everything that has it is thrown away. */
export type Move = { word: string; out: boolean };
export type Puzzle = { kind: Kind; pages: Page[]; target: number; taps: number; best: number; canThrow: boolean };

export class Library {
  readonly lists = new Map<string, Set<number>>();
  private readonly likes: number[];
  constructor(readonly pages: Page[]) {
    this.likes = pages.map((p) => likePoints(p.likes));
    for (const page of pages) for (const word of page.words) {
      const list = this.lists.get(word);
      if (list) list.add(page.id); else this.lists.set(word, new Set([page.id]));
    }
  }
  has(word: string, id: number) { return this.lists.get(word)?.has(id) ?? false; }
  count(word: string) { return this.lists.get(word)?.size ?? 0; }

  /** Pages still standing after these moves. */
  left(moves: Move[]): number[] {
    return this.pages.filter((p) => moves.every((m) => this.has(m.word, p.id) !== m.out)).map((p) => p.id);
  }

  /** Points a word is worth: the fewer pages have it, the more it says. */
  worth(word: string) {
    const n = this.count(word), all = this.pages.length;
    return Math.log(1 + (all - n + 0.5) / (n + 0.5));
  }
  score(id: number, moves: Move[]) {
    let s = this.likes[id];
    for (const m of moves) if (this.has(m.word, id)) s += this.worth(m.word);
    return s;
  }
  /** How many pages stand above this one. */
  above(id: number, moves: Move[]): number[] {
    const mine = this.score(id, moves);
    return this.pages.filter((p) => p.id !== id).map((p) => [p.id, this.score(p.id, moves)] as const)
      .filter(([, s]) => s >= mine).sort((a, b) => b[1] - a[1]).map(([i]) => i);
  }
}

export const likePoints = (likes: number) => Math.log(1 + likes) * 0.72;

export function rivals(lib: Library, p: Puzzle, moves: Move[]): number[] {
  return p.kind === "climb" ? lib.above(p.target, moves) : lib.left(moves).filter((id) => id !== p.target);
}
export function won(lib: Library, p: Puzzle, moves: Move[]) {
  const { target } = p;
  if (p.kind === "climb") {
    const mine = lib.score(target, moves);
    return p.pages.every((q) => q.id === target || lib.score(q.id, moves) < mine);
  }
  return p.pages.every((q) => q.id === target || moves.some((m) => lib.has(m.word, q.id) === m.out));
}

/** Every shortest way to win, up to `limit` taps. Brute force: a page has about a dozen words. */
export function solve(lib: Library, p: Pick<Puzzle, "kind" | "target" | "pages" | "canThrow">, limit = 4): Move[][] {
  const words = lib.pages[p.target].words;
  const puzzle = { ...p, taps: 0, best: 0 } as Puzzle;
  let layer: { moves: Move[]; next: number }[] = [{ moves: [], next: 0 }];
  for (let depth = 1; depth <= limit; depth++) {
    const wins: Move[][] = [], grown: typeof layer = [];
    for (const { moves, next } of layer) {
      for (let i = next; i < words.length; i++) {
        const m = [...moves, { word: words[i], out: false }];
        if (won(lib, puzzle, m)) wins.push(m); else grown.push({ moves: m, next: i + 1 });
      }
      if (p.kind === "find" && p.canThrow && moves.length) {
        const others = rivals(lib, puzzle, moves);
        if (others.length <= READABLE) for (const word of lib.pages[others[0]].words) {
          if (!lib.has(word, p.target) && others.every((id) => lib.has(word, id))) wins.push([...moves, { word, out: true }]);
        }
      }
    }
    if (wins.length) return wins;
    layer = grown;
  }
  return [];
}

type Wish = { kind: Kind; size: number; seed: number; best: number; ways: [number, number]; spare: number; canThrow?: boolean; twins?: boolean };

/** Looks through the library for a page that makes a puzzle of the wanted difficulty. */
export function makePuzzle(wish: Wish): Puzzle {
  const random = seeded(wish.seed * 7919 + 13);
  const pages = makePages(wish.size, wish.twins ? wish.seed : 1);
  const canThrow = wish.canThrow ?? false;
  if (wish.twins) return twinPuzzle(pages, random, wish);
  const lib = libraryOf(pages);
  let fallback: Puzzle | null = null;
  for (let tries = 0; tries < 4000; tries++) {
    const target = Math.floor(random() * pages.length);
    if (wish.kind === "climb" && lib.above(target, []).length < pages.length * 0.5) continue;
    const ways = solve(lib, { kind: wish.kind, pages, target, canThrow }, wish.best);
    if (!ways.length || ways[0].length !== wish.best) continue;
    const puzzle: Puzzle = { kind: wish.kind, pages, target, best: wish.best, taps: wish.best + wish.spare, canThrow };
    if (ways.length >= wish.ways[0] && ways.length <= wish.ways[1]) return puzzle;
    fallback ??= puzzle;
  }
  if (!fallback) throw new Error("no puzzle for " + JSON.stringify(wish));
  return fallback;
}

/**
 * A page whose every word also stands on other, longer pages. Its own words can never single it out,
 * so something has to be thrown away.
 */
function twinPuzzle(pages: Page[], random: () => number, wish: Wish): Puzzle {
  for (let tries = 0; tries < 4000; tries++) {
    const i = Math.floor(random() * pages.length), page = pages[i];
    if (page.words.length > 10 || page.words.includes("with")) continue;
    const next = pages.map((p) => ({ ...p }));
    const tails = ["and laughed", "and laughed again"];
    tails.forEach((tail, k) => {
      const at = (i + 1 + k) % pages.length, text = page.text.replace(".", ` ${tail}.`);
      next[at] = { ...next[at], text, words: [...new Set([...page.words, ...tail.split(" ")])] };
    });
    const lib = new Library(next);
    const ways = solve(lib, { kind: "find", pages: next, target: i, canThrow: true }, wish.best);
    if (ways[0]?.length === wish.best) return { kind: "find", pages: next, target: i, best: wish.best, taps: wish.best + wish.spare, canThrow: true };
  }
  throw new Error("no twin puzzle");
}

const cache = new WeakMap<Page[], Library>();
export function libraryOf(pages: Page[]) {
  let lib = cache.get(pages);
  if (!lib) cache.set(pages, (lib = new Library(pages)));
  return lib;
}
