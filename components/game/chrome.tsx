"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { setMuted, starTotal, useMuted, useProgress } from "@/lib/game/progress";
import { BOOK_REPO_URL, LEVELS, WAGON_URL } from "@/lib/game/levels";

export function TopBar() {
  const progress = useProgress();
  const muted = useMuted();
  return (
    <header className="g-top">
      <Link href="/" className="logo">The Search Engines Book</Link>
      <nav>
        <Link href="/book">Chapters</Link>
        <Link href="/playground">Playground</Link>
        <span className="count">{starTotal(progress)} of {LEVELS.length * 3} stars</span>
        <button type="button" className="g-pill" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? "Sound off" : "Sound on"}</button>
        <ThemeToggle />
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="g-foot band">
      <p>Free to play. No sign-up, no tracking. Your stars are kept in this browser only.</p>
      <p>
        <a href={BOOK_REPO_URL}>Source on GitHub</a>
        <a href={WAGON_URL}>Made by the people behind Wagon, a search engine in Rust</a>
      </p>
    </footer>
  );
}
