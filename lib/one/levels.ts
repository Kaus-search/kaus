import { seeded } from "./random";
import { ALL, makePuzzle, shuffle, type Puzzle, type Wish } from "./rules";

export const WAGON_URL = "https://github.com/wagonse/wagon";
export const BOOK_REPO_URL = "https://github.com/wagonse/search-engines-book";

export type Level = { say: string; learn: string; wish: Wish };

/** Twelve levels. `say` is shown before the first word, `learn` once the level is won. */
export const LEVELS: Level[] = [
  {
    say: "Type a word that fits the elephant. Everyone it doesn’t fit has to go.",
    learn: "That was a search. Every word you type throws out everyone it doesn’t fit.",
    wish: { target: "elephant", size: 40, bans: 0 },
  },
  {
    say: "Get everyone out except the pizza.",
    learn: "A search engine can’t see a pizza. It only knows the words somebody wrote about it.",
    wish: { target: "pizza", size: 80, bans: 1 },
  },
  {
    say: "Tap anyone in the crowd to see their words.",
    learn: "Your first word did most of the work, because only a few of the crowd have it. A word that fits half the crowd helps far less.",
    wish: { target: "banana", size: 150, bans: 1 },
  },
  {
    say: "The whole crowd is here now.",
    learn: "Nobody asked them one by one. For every word there is a list, made beforehand, like the index at the back of a book. The game only compared your lists.",
    wish: { target: "owl", size: 375, bans: 2 },
  },
  {
    say: "Can’t spell it? Start anyway.",
    learn: "“Wheel” and “wheels” count as the same word here, and small typing slips are forgiven. Search engines do both.",
    wish: { target: "bicycle", size: 375, bans: 3 },
  },
  {
    say: "New key: “not”. Use it to throw out a word that doesn’t fit yours.",
    learn: "Saying what you don’t want is a search too. In many search boxes you do it with a minus sign.",
    wish: { target: "ghost", size: 375, bans: 5, hard: 1 },
  },
  {
    say: "The good words are taken. Find others.",
    learn: "Two everyday words together can be sharper than one clever word.",
    wish: { target: "snowman", size: 375, bans: 3, hard: 2 },
  },
  {
    say: "They now stand in line, most liked first. You don’t have to be alone, only at the front.",
    learn: "When many fit, something has to come first. Here it is the one with the most likes.",
    wish: { target: "guitar", size: 375, bans: 2, goal: "first" },
  },
  {
    say: "Hardly anyone likes this cake. Get it to the front anyway.",
    learn: "Good words beat fame: once the famous ones don’t fit, a small one can come first.",
    wish: { target: "cake", size: 375, bans: 2, goal: "first" },
  },
  {
    say: "No “sea”, no easy way out.",
    learn: "A search has to be right and quick. With lists for every word, a crowd ten times bigger is hardly more work.",
    wish: { target: "shark", size: 375, bans: 4, hard: 2 },
  },
  {
    say: "To the front of the line once more.",
    learn: "Likes change all day long, and the line has to keep up. That is the part we build Wagon for.",
    wish: { target: "butterfly", size: 375, bans: 3, hard: 2, goal: "first" },
  },
  {
    say: "The last one. Everything you know.",
    learn: "You now know how a search engine finds things: words, lists, what to leave out, and who comes first.",
    wish: { target: "crown", size: 375, bans: 3, hard: 3 },
  },
];

const made = new Map<string, Puzzle>();
function once(key: string, wish: Wish) {
  let p = made.get(key);
  if (!p) made.set(key, (p = makePuzzle(wish)));
  return p;
}
export const levelPuzzle = (n: number) => once(`level-${n}`, LEVELS[n].wish);

/** Everyone gets a turn before anyone comes back. */
const DAYS = shuffle(ALL.map((t) => t.name), seeded(31));
export const dailyPuzzle = (day: number) => once(`day-${day}`, { target: DAYS[(((day - 1) % DAYS.length) + DAYS.length) % DAYS.length], size: ALL.length, bans: 3, hard: 1, seed: day });

/** The next one to find: somebody not in the collection yet, a little harder as it grows. */
export function morePuzzle(found: string[], turn: number): Puzzle {
  const have = new Set(found), missing = ALL.filter((t) => !have.has(t.name)), pool = missing.length ? missing : ALL;
  const random = seeded(turn * 101 + 7), target = pool[Math.floor(random() * pool.length)];
  const p = once(`more-${turn}-${target.name}`, { target: target.name, size: ALL.length, bans: 2 + (turn % 3), hard: turn % 4 === 3 ? 2 : turn > 8 ? 1 : 0, goal: turn % 5 === 4 ? "first" : "find", seed: turn });
  // Somebody everybody already likes would start at the front of the line.
  return p.goal === "first" && p.crowd.indexOf(p.target) < 40 ? once(`more-${turn}-${target.name}-find`, { target: target.name, size: ALL.length, bans: 3, seed: turn }) : p;
}

/** Day 1 is 31 December 2026, by the player's own calendar. */
export function dayNumber(now: Date) {
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 31)) / 86400000) + 1;
}
