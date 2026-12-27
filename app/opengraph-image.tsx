import { CARD_SIZE, shareCard } from "@/components/game/share-card";

export const alt = "The Search Engines Book: a toy train made of the parts of a search engine";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return shareCard({
    act: "find",
    title: "Build a search engine. Then drive it.",
    line: "Thirteen small puzzles, in your browser. No sign-up.",
    cargo: ["engine", "drawers", "scales", "tree"],
  });
}
