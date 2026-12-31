import type { Metadata, Viewport } from "next";
import { Game } from "@/components/one/game";
import "./one.css";

export const metadata: Metadata = { title: { absolute: "Down to One" } };
export const viewport: Viewport = { themeColor: "#bfe6ff", viewportFit: "cover" };

export default function Home() {
  return <Game />;
}
