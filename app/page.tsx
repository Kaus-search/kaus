import type { Metadata, Viewport } from "next";
import { Game } from "@/components/heap/game";
import "./heap.css";

export const metadata: Metadata = { title: { absolute: "Pick Three" } };
export const viewport: Viewport = { themeColor: "#ffd84d", viewportFit: "cover" };

export default function Home() {
  return <Game />;
}
