import { CARD_SIZE, shareCard } from "@/components/game/share-card";
import { LEVELS, levelBySlug } from "@/lib/game/levels";

export const alt = "A playable lesson from The Search Engines Book";
export const size = CARD_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return LEVELS.map((l) => ({ level: l.slug }));
}

export default async function Image({ params }: { params: Promise<{ level: string }> }) {
  const l = levelBySlug((await params).level) ?? LEVELS[0];
  return shareCard({ act: l.act, title: l.title, line: l.hook, cargo: [l.cargo] });
}
