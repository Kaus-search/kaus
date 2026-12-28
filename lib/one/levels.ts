import { makePuzzle, type Puzzle } from "./rules";

export const WAGON_URL = "https://github.com/wagonse/wagon";
export const BOOK_REPO_URL = "https://github.com/wagonse/search-engines-book";

type Wish = Parameters<typeof makePuzzle>[0];
export type Level = { say: string; learn: string; wish: Wish };

/** Ten short levels. `say` is shown before the first tap, `learn` after the level is won. */
export const LEVELS: Level[] = [
  {
    say: "This page is one of the dots. Tap a word on it, and every page without that word falls.",
    learn: "That is a search. You give it words, and every page without them drops out.",
    wish: { kind: "find", size: 60, seed: 3, best: 1, ways: [2, 5], spare: 3 },
  },
  {
    say: "More pages now. Keep tapping until only yours is left.",
    learn: "Words like “the” are on every page, so they say nothing about yours. A search engine almost ignores them.",
    wish: { kind: "find", size: 250, seed: 5, best: 2, ways: [12, 40], spare: 3 },
  },
  {
    say: "A thousand pages. Which words would hardly anyone else use?",
    learn: "Rare words do the work. One good word throws out more pages than five ordinary ones.",
    wish: { kind: "find", size: 1000, seed: 7, best: 2, ways: [6, 20], spare: 3 },
  },
  {
    say: "Some words travel together. Look for two that don’t.",
    learn: "A page with a sailor often has a harbour too, so the second word changes little. Two words that rarely meet cut deepest.",
    wish: { kind: "find", size: 1000, seed: 11, best: 2, ways: [2, 4], spare: 2 },
  },
  {
    say: "Only three taps this time.",
    learn: "Nobody read a thousand pages just now. A search engine writes a list for every word beforehand, like the index at the back of a book, and only compares your lists.",
    wish: { kind: "find", size: 1000, seed: 17, best: 2, ways: [1, 3], spare: 1 },
  },
  {
    say: "Two other pages have all of your words, and more. When you can read them, tap a word you don’t want.",
    learn: "Sometimes the right words are not enough, and you have to say what you don’t want. In many search boxes you do that with a minus sign.",
    wish: { kind: "find", size: 1000, seed: 23, best: 3, ways: [1, 99], spare: 2, canThrow: true, twins: true },
  },
  {
    say: "Now nothing falls. The more likes a page has, the higher it floats. Tap words to lift yours to the top.",
    learn: "When many pages match, the order is everything. Sharing your words lifts a page, and so do likes.",
    wish: { kind: "climb", size: 1000, seed: 3, best: 2, ways: [2, 5], spare: 3 },
  },
  {
    say: "This page has very few likes. Find the words that lift it past the famous ones.",
    learn: "A rare word lifts a page further than a common one. That is how a small page can beat a famous one.",
    wish: { kind: "climb", size: 1000, seed: 5, best: 2, ways: [1, 5], spare: 2 },
  },
  {
    say: "It takes three good words to reach the top.",
    learn: "Likes change all day long, and the order has to keep up. That is the part we build Wagon for.",
    wish: { kind: "climb", size: 1000, seed: 3, best: 3, ways: [4, 30], spare: 1 },
  },
  {
    say: "Three thousand pages. Everything you know.",
    learn: "Three times the pages, and hardly any more work, because a rare word’s list stays short. That is how a search can be quick on a huge pile of pages.",
    wish: { kind: "find", size: 3000, seed: 41, best: 3, ways: [1, 60], spare: 1 },
  },
];

const made = new Map<string, Puzzle>();
const once = (key: string, wish: Wish) => {
  let p = made.get(key);
  if (!p) made.set(key, (p = makePuzzle(wish)));
  return p;
};

export const levelPuzzle = (index: number) => once(`level-${index}`, LEVELS[index].wish);
export const dailyPuzzle = (day: number) => once(`day-${day}`, { kind: "find", size: 1000, seed: 5000 + day, best: 2, ways: [1, 3], spare: 2 });
export const endlessPuzzle = (n: number) => once(`more-${n}`, { kind: n % 3 === 2 ? "climb" : "find", size: 1000, seed: 90000 + n, best: 2, ways: [1, 5], spare: 2 });

/** Day 1 is 28 December 2026, by the player's own calendar. */
export function dayNumber(now: Date) {
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 28)) / 86400000) + 1;
}
