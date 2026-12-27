/**
 * The puzzles behind the thirteen levels, with no React in sight.
 *
 * Everything a level needs to judge a move lives here, so `npm run test:game`
 * can prove that each puzzle has a solution, and that the best possible score
 * shown to the player is really the best possible score.
 */

import { analyze, DEFAULT_ANALYZER, type AnalyzerConfig } from "../engine/analyzer";
import { bm25, idf } from "../engine/bm25";
import { levenshtein } from "../engine/edit-distance";

export type Stars = 1 | 2 | 3;

/** Three stars for a clean run, one fewer per band of slips, never below one. */
export function starsFor(slips: number, two = 1, one = 3): Stars {
  return slips < two ? 3 : slips < one ? 2 : 1;
}

// ---------------------------------------------------------------- 1. Crates

export interface Crate { id: number; label: string; words: string[] }

export const CRATE_WORD = "lantern";

export const CRATES: Crate[] = [
  ["Attic box", "rope candle ladder"],
  ["Night kit", "lantern map boots"],
  ["Kitchen", "kettle spoon tea"],
  ["Toolbox", "hammer nails rope"],
  ["Porch", "bench lantern broom"],
  ["Library", "paper ink candle"],
  ["Garden", "spade seeds boots"],
  ["Music", "drum fiddle paper"],
  ["Sewing", "needle thread cloth"],
  ["Workshop", "saw nails glue"],
  ["Boathouse", "oar rope lantern"],
  ["Pantry", "tea sugar jam"],
].map(([label, words], id) => ({ id, label, words: words.split(" ") }));

export const cratesWith = (word: string) => CRATES.filter((c) => c.words.includes(word)).map((c) => c.id);

// ------------------------------------------------------------- 2. Tokenizer

export const CUT_TEXT = "The RED train, at last!";

/** Tapping one of these cuts the text there; tapping anything else would split a word. */
export const isCut = (char: string) => !/[\p{L}\p{N}]/u.test(char);

export type FilterName = "lowercase" | "asciiFolding" | "stopwords" | "stemmer";
export const FILTERS: { name: FilterName; label: string; hint: string }[] = [
  { name: "lowercase", label: "Make letters small", hint: "RED becomes red" },
  { name: "asciiFolding", label: "Drop accents", hint: "café becomes cafe" },
  { name: "stopwords", label: "Drop tiny words", hint: "the, of and a disappear" },
  { name: "stemmer", label: "Cut endings", hint: "trains becomes train" },
];

export interface AnalyzerRound { query: string; doc: string; decoy: string }
export const ANALYZER_ROUNDS: AnalyzerRound[] = [
  { query: "cafe car", doc: "The Café Car", decoy: "Sleeping Car" },
  { query: "train tickets", doc: "A Ticket for the Train", decoy: "Train Snacks" },
  { query: "the colour of trains", doc: "Train Colour", decoy: "The Speed of Boats" },
];

export function analyzerFrom(on: ReadonlySet<FilterName>): AnalyzerConfig {
  return {
    ...DEFAULT_ANALYZER,
    lowercase: on.has("lowercase"),
    asciiFolding: on.has("asciiFolding"),
    stopwords: on.has("stopwords"),
    stemmer: on.has("stemmer") ? "porter" : "none",
  };
}

export function termsOf(text: string, on: ReadonlySet<FilterName>): string[] {
  return analyze(text, analyzerFrom(on)).terms;
}

/** Every query term must be in the document: an AND query. */
export function meets(query: string, doc: string, on: ReadonlySet<FilterName>): boolean {
  const have = new Set(termsOf(doc, on));
  const want = termsOf(query, on);
  return want.length > 0 && want.every((t) => have.has(t));
}

export function roundSolved(r: AnalyzerRound, on: ReadonlySet<FilterName>): boolean {
  return meets(r.query, r.doc, on) && !meets(r.query, r.decoy, on);
}

export function fewestFilters(r: AnalyzerRound): number {
  let best = Infinity;
  for (let mask = 0; mask < 16; mask++) {
    const on = new Set(FILTERS.filter((_, i) => mask & (1 << i)).map((f) => f.name));
    if (roundSolved(r, on)) best = Math.min(best, on.size);
  }
  return best;
}

// -------------------------------------------------------- 3. Inverted index

export const PARCELS = ["red kite", "blue boat", "red boat red", "blue kite boat"];

export interface PostingsDrawer { term: string; docs: { doc: number; tf: number }[] }

export function drawersOf(docs: string[]): PostingsDrawer[] {
  const map = new Map<string, Map<number, number>>();
  docs.forEach((text, doc) => {
    for (const t of text.split(" ")) {
      const row = map.get(t) ?? new Map<number, number>();
      row.set(doc, (row.get(doc) ?? 0) + 1);
      map.set(t, row);
    }
  });
  return [...map]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([term, row]) => ({ term, docs: [...row].map(([doc, tf]) => ({ doc, tf })) }));
}

export const wordStream = (docs: string[]) =>
  docs.flatMap((text, doc) => text.split(" ").map((word) => ({ word, doc })));

export const DRAWER_QUESTIONS: { ask: string; terms: string[]; mode: "one" | "and" | "most" }[] = [
  { ask: "Which parcels say “kite”?", terms: ["kite"], mode: "one" },
  { ask: "Which parcels say both “blue” and “boat”?", terms: ["blue", "boat"], mode: "and" },
  { ask: "Which parcel says “red” most often?", terms: ["red"], mode: "most" },
];

export function answerFor(q: (typeof DRAWER_QUESTIONS)[number], drawers: PostingsDrawer[]): number[] {
  const rows = q.terms.map((t) => drawers.find((d) => d.term === t)?.docs ?? []);
  if (q.mode === "most") {
    const top = Math.max(...rows[0].map((p) => p.tf));
    return rows[0].filter((p) => p.tf === top).map((p) => p.doc);
  }
  return rows[0].map((p) => p.doc).filter((d) => rows.every((r) => r.some((p) => p.doc === d)));
}

// ------------------------------------------------------------- 4. Leapfrog

export interface RailRound { a: { word: string; docs: number[] }; b: { word: string; docs: number[] }; jump: boolean }

export const RAIL_ROUNDS: RailRound[] = [
  {
    a: { word: "steam", docs: [2, 5, 9, 14, 20] },
    b: { word: "engine", docs: [3, 5, 8, 14, 17, 20] },
    jump: false,
  },
  {
    a: { word: "whistle", docs: [31, 74, 96] },
    b: { word: "train", docs: [2, 5, 7, 12, 18, 23, 27, 31, 36, 40, 45, 52, 58, 63, 67, 70, 79, 84, 88, 93, 96, 99] },
    jump: true,
  },
];

export const common = (a: number[], b: number[]) => a.filter((x) => b.includes(x));

/** Moves a perfect player needs: always move the rail that is behind. */
export function parMoves({ a, b, jump }: RailRound): number {
  let i = 0, j = 0, moves = 0;
  while (i < a.docs.length && j < b.docs.length) {
    const x = a.docs[i], y = b.docs[j];
    moves++;
    if (x === y) { i++; j++; }
    else if (x < y) i = jump ? advanceTo(a.docs, i, y) : i + 1;
    else j = jump ? advanceTo(b.docs, j, x) : j + 1;
  }
  return moves;
}

export function advanceTo(docs: number[], from: number, target: number): number {
  let i = from;
  while (i < docs.length && docs[i] < target) i++;
  return i;
}

// ------------------------------------------------------------ 5. Rare words

export const RARE_DOCS: string[][] = [
  "the train red", "the train blue whistle", "the train red tunnel", "the train blue",
  "the boat red", "the train red whistle", "the train blue tunnel", "the boat blue",
  "the train red snow", "the train blue snow", "the boat red tunnel", "the train red",
  "the train blue", "the boat blue whistle", "the train red", "the train blue",
].map((s) => s.split(" "));

export const RARE_ROUNDS: { target: number }[] = [{ target: 5 }, { target: 6 }, { target: 9 }];

export const docsMatching = (words: string[]) =>
  RARE_DOCS.flatMap((d, i) => (words.length > 0 && words.every((w) => d.includes(w)) ? [i] : []));

export const rareIdf = (word: string) => idf(RARE_DOCS.length, docsMatching([word]).length);

// ---------------------------------------------------------- 6. Tune the judge

export interface JudgeDoc { id: string; name: string; note: string; length: number; tf: [number, number] }
export interface JudgeRound {
  title: string; ask: string; lesson: string;
  start: { k1: number; b: number };
  docs: JudgeDoc[];
  /** Ids that must be in this order, best first. */
  want: string[];
}

export const JUDGE_QUERY = ["train", "tickets"] as const;
export const JUDGE_DF: [number, number] = [400, 60];
export const JUDGE_N = 1000;
export const JUDGE_AVG = 100;

export const JUDGE_ROUNDS: JudgeRound[] = [
  {
    title: "The cheat",
    ask: "One page just shouts “train” forty times. Get the honest guide above it.",
    lesson: "Saying a word again and again no longer helps much. The cheat is beaten.",
    start: { k1: 10, b: 0 },
    docs: [
      { id: "stuffer", name: "TRAIN TRAIN TRAIN", note: "says train 40 times, never tickets", length: 100, tf: [40, 0] },
      { id: "guide", name: "How to buy train tickets", note: "says each word twice", length: 100, tf: [2, 2] },
      { id: "news", name: "Station news", note: "says train once", length: 100, tf: [1, 0] },
    ],
    want: ["guide", "stuffer", "news"],
  },
  {
    title: "The endless manual",
    ask: "A very long manual contains almost every word somewhere. Put the short, helpful page first.",
    lesson: "Now a long page has to earn its place, and the short one wins.",
    start: { k1: 1.2, b: 0 },
    docs: [
      { id: "manual", name: "The complete railway manual", note: "900 words, train 12 times, tickets 9 times", length: 900, tf: [12, 9] },
      { id: "short", name: "Train tickets, explained", note: "40 words, each word twice", length: 40, tf: [2, 2] },
      { id: "poster", name: "Lost umbrella", note: "60 words, tickets once", length: 60, tf: [0, 1] },
    ],
    want: ["short", "manual", "poster"],
  },
  {
    title: "Not too harsh",
    ask: "Now we are too hard on long pages. Get the good guide back on top, but keep the cheat last.",
    lesson: "Not too soft, not too harsh. Real search engines set their dials in much the same place.",
    start: { k1: 3, b: 1 },
    docs: [
      { id: "stub", name: "Tickets!", note: "12 words, each word once", length: 12, tf: [1, 1] },
      { id: "thorough", name: "A thorough ticket guide", note: "240 words, train 9 times, tickets 8 times", length: 240, tf: [9, 8] },
      { id: "stuffer", name: "TICKETS TICKETS", note: "160 words, tickets 12 times", length: 160, tf: [0, 12] },
    ],
    want: ["thorough", "stub", "stuffer"],
  },
];

export function judgeScore(doc: JudgeDoc, params: { k1: number; b: number }): number {
  return doc.tf.reduce(
    (sum, tf, i) =>
      sum + (tf === 0 ? 0 : bm25({ tf, fieldLength: doc.length, avgFieldLength: JUDGE_AVG, numDocs: JUDGE_N, docFreq: JUDGE_DF[i], params }).score),
    0,
  );
}

export function judgeOrder(docs: JudgeDoc[], params: { k1: number; b: number }) {
  return docs.map((doc) => ({ doc, score: judgeScore(doc, params) })).sort((x, y) => y.score - x.score);
}

export const judged = (r: JudgeRound, params: { k1: number; b: number }) =>
  judgeOrder(r.docs, params).every((row, i) => row.doc.id === r.want[i]);

// ----------------------------------------------------------- 7. Score or skip

export const SHELF = 3;
export const EXPRESS: { max: number; score: number }[] = [
  [6.0, 4.1], [5.2, 3.0], [7.5, 5.6], [2.8, 2.2], [6.4, 4.9], [3.9, 3.7], [4.0, 1.9],
  [9.1, 7.8], [4.8, 4.6], [5.5, 2.4], [3.2, 3.1], [8.0, 6.3], [5.4, 5.0], [6.1, 5.8],
].map(([max, score]) => ({ max, score }));

export const shelfAfter = (scores: number[]) => [...scores].sort((a, b) => b - a).slice(0, SHELF);
export const barOf = (shelf: number[]) => (shelf.length < SHELF ? 0 : shelf[SHELF - 1]);

export function expressPar(): { scored: number; skipped: number; shelf: number[] } {
  let shelf: number[] = [], scored = 0;
  for (const c of EXPRESS) if (c.max > barOf(shelf)) { scored++; shelf = shelfAfter([...shelf, c.score]); }
  return { scored, skipped: EXPRESS.length - scored, shelf };
}

// ------------------------------------------------------------ 8. Fix the sign

export const SIGNS = [
  { from: "serch", to: "search" },
  { from: "waggonn", to: "wagon" },
  { from: "lokomotve", to: "locomotive" },
].map((s) => ({ ...s, par: levenshtein(s.from, s.to) }));

export const REACH = { typed: "trane", edits: 1, words: ["train", "crane", "trace", "tram", "brave", "trade", "lane"] };
export const reachable = (word: string) => levenshtein(REACH.typed, word) <= REACH.edits;

// --------------------------------------------------------- 9. Prune the tracks

export const PRUNE_QUERY = "trin";
export const PRUNE_EDITS = 1;
export const PRUNE_WORDS = ["coal", "coast", "goods", "grin", "ticket", "tin", "train", "tram", "trip", "trunk"];

export interface TrieNode {
  path: string; letter: string; word: boolean; children: TrieNode[];
  /** Smallest distance anything below this node could still reach. */
  best: number;
  depth: number; row: number;
}

export function buildTree(words = PRUNE_WORDS, query = PRUNE_QUERY): TrieNode {
  const nextRow = { value: 0 };
  const make = (path: string, table: number[]): TrieNode => {
    const letters = [...new Set(words.filter((w) => w.startsWith(path) && w.length > path.length).map((w) => w[path.length]))].sort();
    const node: TrieNode = {
      path, letter: path.slice(-1), word: words.includes(path), children: [], best: Math.min(...table), depth: path.length, row: 0,
    };
    node.children = letters.map((l) => {
      const row = [table[0] + 1];
      for (let i = 1; i <= query.length; i++) {
        row[i] = Math.min(row[i - 1] + 1, table[i] + 1, table[i - 1] + (query[i - 1] === l ? 0 : 1));
      }
      return make(path + l, row);
    });
    node.row = node.children.length === 0 ? nextRow.value++ : (node.children[0].row + node.children[node.children.length - 1].row) / 2;
    return node;
  };
  return make("", Array.from({ length: query.length + 1 }, (_, i) => i));
}

export const walk = (n: TrieNode): TrieNode[] => [n, ...n.children.flatMap(walk)];
export const fuzzyHits = () => PRUNE_WORDS.filter((w) => levenshtein(PRUNE_QUERY, w) <= PRUNE_EDITS);
/** Highest nodes with no reachable word below: where a perfect player cuts. */
export function perfectCuts(root = buildTree()): string[] {
  const hits = fuzzyHits();
  const dead = (n: TrieNode) => !hits.some((w) => w.startsWith(n.path));
  const visit = (n: TrieNode): string[] => (dead(n) ? [n.path] : n.children.flatMap(visit));
  return visit(root);
}

// ------------------------------------------------------------ 10. Map boxes

export interface Pt { x: number; y: number }
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Region { id: string; box: Box; pts: Pt[]; kids: Region[] }

export const MAP_POINTS: Pt[] = (
  [[6, 12], [11, 34], [8, 61], [14, 83], [19, 22], [22, 47], [17, 71], [24, 92], [31, 9], [34, 31], [29, 55], [37, 68],
   [42, 86], [46, 18], [44, 40], [48, 60], [55, 27], [53, 49], [58, 74], [61, 91], [64, 13], [67, 36], [63, 57], [72, 66],
   [76, 23], [79, 45], [74, 81], [83, 8], [86, 58], [91, 30], [88, 76], [95, 94]] as [number, number][]
).map(([x, y]) => ({ x, y }));

export const MAP_QUERY: Box = { x0: 27, y0: 5, x1: 70, y1: 52 };
export const MAP_LEAF = 4;

export const inside = (p: Pt, b: Box) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;

export function relation(region: Box, q: Box): "in" | "out" | "cross" {
  if (region.x1 < q.x0 || region.x0 > q.x1 || region.y1 < q.y0 || region.y0 > q.y1) return "out";
  if (region.x0 >= q.x0 && region.x1 <= q.x1 && region.y0 >= q.y0 && region.y1 <= q.y1) return "in";
  return "cross";
}

/** Each box hugs its own points, the way a BKD leaf stores its real bounds. */
export function buildRegions(pts = MAP_POINTS, id = "0"): Region {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const box = { x0: Math.min(...xs) - 1, y0: Math.min(...ys) - 1, x1: Math.max(...xs) + 1, y1: Math.max(...ys) + 1 };
  if (pts.length <= MAP_LEAF) return { id, box, pts, kids: [] };
  const axis = box.x1 - box.x0 >= box.y1 - box.y0 ? "x" : "y";
  const sorted = [...pts].sort((a, b) => a[axis] - b[axis]);
  const mid = sorted.length / 2;
  return { id, box, pts, kids: [buildRegions(sorted.slice(0, mid), id + "0"), buildRegions(sorted.slice(mid), id + "1")] };
}

// ------------------------------------------------------------ 11. Merge yard

export const YARD_BATCHES = 12;
export const YARD_LIMIT = 4;

/** Cheapest total rewriting that never leaves more than YARD_LIMIT segments standing. */
export function yardPar(batches = YARD_BATCHES, limit = YARD_LIMIT): number {
  let states = new Map<string, number>([["", 0]]);
  for (let turn = 0; turn < batches; turn++) {
    const next = new Map<string, number>();
    const offer = (sizes: number[], cost: number) => {
      const key = [...sizes].sort((a, b) => b - a).join(",");
      if (cost < (next.get(key) ?? Infinity)) next.set(key, cost);
    };
    for (const [key, cost] of states) {
      const sizes = [...(key ? key.split(",").map(Number) : []), 1];
      if (sizes.length <= limit) offer(sizes, cost);
      for (let mask = 1; mask < 1 << sizes.length; mask++) {
        const picked = sizes.filter((_, i) => mask & (1 << i));
        if (picked.length < 2) continue;
        const sum = picked.reduce((a, b) => a + b, 0);
        const rest = sizes.filter((_, i) => !(mask & (1 << i)));
        if (rest.length + 1 <= limit) offer([...rest, sum], cost + sum);
      }
    }
    states = next;
  }
  return Math.min(...states.values());
}

// ----------------------------------------------------------------- 12. Storm

export type HourEvent = "calm" | "visitor" | "storm";
export interface StormRound {
  title: string; ask: string; budget: number; hours: HourEvent[];
  forecast: boolean; log: boolean;
}
export const COST = { refresh: 1, save: 3, log: 1 };

export const STORM_ROUNDS: StormRound[] = [
  {
    title: "A storm you can see coming",
    ask: "You can see the whole day ahead. Before a visitor, fill the shelf. Before a storm, lock everything away.",
    budget: 9, forecast: true, log: false,
    hours: ["calm", "visitor", "storm", "calm", "visitor", "storm"],
  },
  {
    title: "A storm you cannot see coming",
    ask: "Now nobody knows when the storm comes, and the strongbox costs too much to use every hour. Try the log book.",
    budget: 8, forecast: false, log: true,
    hours: ["calm", "visitor", "calm", "storm", "visitor", "calm"],
  },
];

export interface StormState { hour: number; coal: number; desk: number; shelf: number; safe: number; logged: number; logOpen: boolean }
export const stormStart = (r: StormRound): StormState => ({ hour: 0, coal: r.budget, desk: 2, shelf: 0, safe: 0, logged: 0, logOpen: false });

/**
 * One hour. `desk` has arrived but cannot be found; `shelf` can be found but is
 * only in memory; `safe` is on disk; `logged` counts unsafe parcels also in the log.
 */
export function stormStep(r: StormRound, s: StormState, act: { refresh: boolean; save: boolean; log: boolean }):
  { state: StormState; fail: null | "coal" | "visitor" | "storm" } {
  const cost = (act.refresh ? COST.refresh : 0) + (act.save ? COST.save : 0) + (act.log ? COST.log : 0);
  if (cost > s.coal) return { state: s, fail: "coal" };
  const n = { ...s, coal: s.coal - cost, logOpen: act.log };
  // An open log catches this hour's two parcels as they arrive.
  if (act.log) n.logged += 2;
  if (act.refresh) { n.shelf += n.desk; n.desk = 0; }
  if (act.save) { n.safe += n.desk + n.shelf; n.desk = 0; n.shelf = 0; n.logged = 0; }
  const event = r.hours[s.hour];
  if (event === "visitor" && n.desk > 0) return { state: n, fail: "visitor" };
  if (event === "storm") {
    if (n.desk + n.shelf > n.logged) return { state: n, fail: "storm" };
    n.safe += n.desk + n.shelf; n.desk = 0; n.shelf = 0; n.logged = 0;
  }
  n.hour++;
  if (n.hour < r.hours.length) n.desk += 2;
  return { state: n, fail: null };
}

// ------------------------------------------------------------ 13. Spare parts

export interface SpareRound { title: string; ask: string; engines: { name: string; town: string }[]; slots: number; shards: string[]; copies: number; byTown: boolean }
export const SPARE_ROUNDS: SpareRound[] = [
  {
    title: "Three engines",
    ask: "Tap a part, then tap a free place on an engine. Any one engine may break, so where should the two copies go?",
    engines: ["Ada", "Bert", "Cleo"].map((name) => ({ name, town: "" })),
    slots: 2, shards: ["A", "B", "C"], copies: 2, byTown: false,
  },
  {
    title: "Two towns",
    ask: "Now a whole town can lose power, with both of its engines. Where should the copies go?",
    engines: [
      { name: "Ada", town: "Hillside" }, { name: "Bert", town: "Hillside" },
      { name: "Cleo", town: "Harbour" }, { name: "Dot", town: "Harbour" },
    ],
    slots: 2, shards: ["A", "B", "C", "D"], copies: 2, byTown: true,
  },
];

/** Placement maps engine index to the shards it carries. Returns what each failure would lose. */
export function lossesOf(r: SpareRound, placed: string[][]): { down: string; lost: string[] }[] {
  const groups = r.byTown ? [...new Set(r.engines.map((e) => e.town))] : r.engines.map((e) => e.name);
  return groups.map((down) => {
    const alive = r.engines.flatMap((e, i) => ((r.byTown ? e.town : e.name) === down ? [] : placed[i]));
    return { down, lost: r.shards.filter((s) => !alive.includes(s)) };
  });
}
