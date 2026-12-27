import type { Metadata } from "next";
import { Footer, TopBar } from "@/components/game/chrome";
import { FullSteam } from "@/components/game/full-steam";

export const metadata: Metadata = {
  title: "Full steam",
  description: "Type a search and watch a real engine answer it, one wagon at a time.",
};

export default function Page() {
  return <div className="g"><TopBar /><FullSteam /><Footer /></div>;
}
