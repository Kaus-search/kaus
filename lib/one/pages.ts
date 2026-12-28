/**
 * A thousand tiny pages, each one sentence long. They are made from twelve small worlds, so that
 * words travel together the way they do in real writing: a page with a lighthouse probably has a
 * keeper too. That is what makes choosing good words a puzzle.
 */
import { seeded } from "./random";

export type Page = { id: number; text: string; words: string[]; likes: number };

type World = { people: string[]; places: string[]; acts: string[] };

const WORLDS: World[] = [
  { people: ["keeper", "sailor", "captain", "diver"], places: ["at the lighthouse", "by the harbour", "on the pier", "beside the sea"], acts: ["fed a gull", "painted a boat", "mended a net", "found a shell", "rang the bell", "counted the waves"] },
  { people: ["baker", "cook", "waiter", "grandmother"], places: ["in the kitchen", "at the bakery", "beside the oven", "in the café"], acts: ["burned the toast", "iced a cake", "peeled an onion", "stirred the soup", "dropped an egg", "hid the biscuits"] },
  { people: ["farmer", "shepherd", "milkmaid", "beekeeper"], places: ["in the barn", "on the farm", "by the gate", "in the orchard"], acts: ["milked a cow", "chased a goat", "picked an apple", "sold the honey", "counted the sheep", "fixed the tractor"] },
  { people: ["driver", "conductor", "porter", "passenger"], places: ["at the station", "on the platform", "in the tunnel", "on the train"], acts: ["lost a ticket", "missed the bus", "carried a suitcase", "blew the whistle", "read the timetable", "saved a seat"] },
  { people: ["teacher", "pupil", "librarian", "professor"], places: ["at school", "in the library", "behind the desk", "in the classroom"], acts: ["borrowed a book", "solved a riddle", "sharpened a pencil", "drew a map", "forgot the answer", "learned a poem"] },
  { people: ["king", "queen", "knight", "jester"], places: ["in the castle", "on the drawbridge", "beside the throne", "in the tower"], acts: ["lost the crown", "fed a dragon", "polished a sword", "told a joke", "hid the treasure", "opened the dungeon"] },
  { people: ["astronaut", "pilot", "robot", "scientist"], places: ["on the moon", "in the rocket", "near a planet", "at the observatory"], acts: ["planted a flag", "fixed the engine", "watched a comet", "pressed the button", "counted the stars", "dropped a spanner"] },
  { people: ["drummer", "singer", "pianist", "dancer"], places: ["on the stage", "at the concert", "behind the curtain", "in the theatre"], acts: ["forgot the song", "tuned the piano", "bowed to the crowd", "broke a drumstick", "learned a dance", "hummed a tune"] },
  { people: ["gardener", "painter", "neighbour", "postman"], places: ["in the garden", "under the window", "by the fence", "in the greenhouse"], acts: ["watered a rose", "planted a tree", "delivered a letter", "swept the leaves", "fed the birds", "painted a door"] },
  { people: ["goalkeeper", "runner", "referee", "swimmer"], places: ["at the stadium", "on the pitch", "beside the pool", "on the track"], acts: ["caught the ball", "won a medal", "blew the whistle", "lost a shoe", "scored a goal", "started the race"] },
  { people: ["explorer", "hiker", "ranger", "climber"], places: ["in the forest", "on the mountain", "by the river", "in the cave"], acts: ["followed a bear", "lit a fire", "drew a map", "crossed a bridge", "found a mushroom", "lost a compass"] },
  { people: ["shopkeeper", "tailor", "barber", "juggler"], places: ["at the market", "in the shop", "on the corner", "in the square"], acts: ["sold a hat", "dropped a coin", "sewed a button", "weighed the oranges", "wrapped a parcel", "swept the floor"] },
];

const ADJECTIVES = ["old", "sleepy", "little", "famous", "cheerful", "tired", "clever", "grumpy", "lonely", "brave", "hungry", "quiet", "curious", "lucky", "shy", "nervous", "polite", "stubborn"];
const EXTRAS = ["cat", "dog", "lantern", "umbrella", "violin", "sandwich", "ladder", "balloon", "parrot", "bicycle", "teapot", "trumpet", "mouse", "blanket", "camera", "kite", "tortoise", "telescope", "accordion", "cactus"];
const TIMES = ["in the rain", "at midnight", "before breakfast", "on Sunday", "in the snow", "at sunset", "during the storm", "all winter", "after lunch", "in the fog", "on Tuesday", "at dawn", "every summer", "by moonlight"];

export const tokens = (text: string) => text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
const article = (word: string) => (/^[aeiou]/.test(word) ? "an" : "a");
const sentence = (text: string) => text[0].toUpperCase() + text.slice(1) + ".";

/** Pages come out in the same order for the same seed, so everyone gets the same thousand. */
export function makePages(count: number, seed: number): Page[] {
  const random = seeded(seed);
  // Earlier items are picked more often, so some words are common and some are rare.
  const pick = <T,>(list: T[]) => list[Math.floor(list.length * random() ** 1.45)];
  const even = <T,>(list: T[]) => list[Math.floor(list.length * random())];
  const pages: Page[] = [];
  const seen = new Set<string>();
  while (pages.length < count) {
    const world = even(WORLDS);
    const who = pick(world.people), where = pick(world.places), did = pick(world.acts);
    const a = pick(ADJECTIVES), b = pick(ADJECTIVES), extra = pick(EXTRAS), when = pick(TIMES);
    if (a === b) continue;
    const text = sentence(even([
      `the ${a} ${who} ${did} ${where} ${when}`,
      `the ${a} ${who} with the ${extra} ${did} ${where}`,
      `${when}, the ${who} ${did} with ${article(b)} ${b} ${extra}`,
      `${article(a)} ${a} ${extra} waited ${where} while the ${who} ${did}`,
      `the ${who} and the ${a} ${extra} ${did} ${when}`,
    ]));
    const words = [...new Set(tokens(text))];
    const key = [...words].sort().join(" ");
    if (seen.has(key)) continue;
    seen.add(key);
    pages.push({ id: pages.length, text, words, likes: Math.floor(3 * Math.exp(random() ** 2 * 9.6)) });
  }
  return pages;
}
