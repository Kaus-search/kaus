import type { Metadata } from "next";
import { Rush } from "@/components/rush/rush";
import "./rush.css";

export const metadata: Metadata = { title: "Lost & Found", description: "Everyone has lost something, and nobody wants to wait. How long can you keep up?" };

export default function RushPage() { return <Rush />; }
