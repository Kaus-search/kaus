import { DEFAULT_ANALYZER } from "../engine/analyzer";
import { buildIndex, type InvertedIndex } from "../engine/inverted-index";
import { makeSearchContext, type SearchContext } from "../engine/query";
import type { SourceDoc } from "../engine/types";

/** The finale's little library: pages about things everyone knows, so the search is the only new part. */
const PAGES: [title: string, body: string][] = [
  ["Chocolate cake for beginners", "Mix flour, sugar, eggs and cocoa. Bake the cake for thirty minutes and let it cool before you add the chocolate."],
  ["How bees make honey", "Bees collect nectar from flowers and carry it home. In the hive they dry it with their wings until it turns into honey."],
  ["Why cats sleep all day", "Cats hunt at dawn and dusk. In between they save their energy, so a cat may sleep for fifteen hours."],
  ["Teaching a dog to sit", "Hold a treat above the nose of your dog. When the dog sits, say the word and give the treat."],
  ["The moon and the tides", "The moon pulls on the sea. As the earth turns, the water rises and falls about twice a day."],
  ["Growing tomatoes on a balcony", "Tomatoes love sun and water. Use a deep pot, and tie the plant to a stick as it grows."],
  ["A short history of the train", "The first trains ran on steam. Later came diesel and electric trains, which are quieter and faster."],
  ["How to fold a paper plane", "Fold the paper in half, then fold the corners to the middle. A sharp nose makes the plane fly straight."],
  ["Why the sky is blue", "Sunlight holds every colour. The air scatters blue light the most, so the sky looks blue from the ground."],
  ["Making tea the slow way", "Warm the pot, add one spoon of tea for each cup, and wait four minutes before you pour the water off."],
  ["Learning to swim", "Start in shallow water. Learn to float first, then to kick, and only then to use your arms."],
  ["What whales sing about", "Whales sing under water, and the song can travel for hundreds of kilometres. Each group has its own song."],
  ["Fixing a flat bicycle tyre", "Take off the wheel, find the hole, and cover it with a patch. Pump up the tyre and check it again."],
  ["The best soup for a cold day", "Fry onions slowly, add carrots, potatoes and water, and let the soup cook for an hour."],
  ["How snow is made", "Water in a cloud freezes into tiny crystals. They grow as they fall, and every flake of snow looks different."],
  ["Playing your first song on the guitar", "Three chords are enough for hundreds of songs. Practise the change between them slowly."],
  ["Birds that fly around the world", "The arctic tern flies from pole to pole each year. No other bird travels so far."],
  ["Baking bread at home", "Bread needs flour, water, salt, yeast and time. Let the dough rest until it is twice as big, then bake it."],
  ["Sleeping well at night", "Keep the room dark and cool. Go to bed at the same time each day, and leave the phone outside."],
  ["Volcanoes explained", "Deep under the ground, rock is so hot that it melts. A volcano is a place where it finds a way out."],
  ["A walk in the forest", "Listen for birds, look for mushrooms, and follow the marked path. Take water and leave nothing behind."],
  ["The first people on the moon", "In 1969 two people walked on the moon for the first time. They brought home stones and dust."],
  ["Painting a room", "Cover the floor, tape the edges, and paint from the window towards the door. Two thin coats beat one thick coat."],
  ["Why we dream", "Nobody knows for sure. Dreams may help the brain to sort the day and to keep what matters."],
];

export const LIBRARY: SourceDoc[] = PAGES.map(([title, body], i) => ({
  id: `page-${i + 1}`, title, body, status: "published", tags: [], author: "library", price: 0, rating: 0, created_at: "2026-01-01", lat: 0, lon: 0,
}));

let index: InvertedIndex | null = null;
let context: SearchContext | null = null;
export const libraryIndex = () => (index ??= buildIndex(LIBRARY, () => DEFAULT_ANALYZER));
export const libraryContext = () => (context ??= makeSearchContext(libraryIndex()));
