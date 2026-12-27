import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer, TopBar } from "@/components/game/chrome";
import { PlayLevel } from "@/components/game/play";
import { LEVELS, levelBySlug } from "@/lib/game/levels";

export const dynamicParams = false;

export function generateStaticParams() {
  return LEVELS.map((l) => ({ level: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }): Promise<Metadata> {
  const level = levelBySlug((await params).level);
  return level ? { title: level.title, description: `${level.hook} A playable lesson about ${level.term.replace(/^The /, "the ")}.` } : {};
}

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const level = levelBySlug((await params).level);
  if (!level) notFound();
  return <div className="g"><TopBar /><PlayLevel key={level.slug} level={level} /><Footer /></div>;
}
