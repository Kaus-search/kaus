"use client";

import { useSyncExternalStore } from "react";

type Theme = "system" | "light" | "dark";
const THEME_EVENT = "book-theme-change";

/**
 * The theme lives on the `<html>` element, put there by an inline script before
 * first paint so there is no flash. That makes the DOM the source of truth, not
 * React, so we subscribe to it rather than keeping a second copy in state.
 */
function subscribe(onChange: () => void): () => void {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

function read(): Theme {
  const attribute = document.documentElement.getAttribute("data-theme");
  return attribute === "light" || attribute === "dark" ? attribute : "system";
}

const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Theme, string> = { system: "Auto", light: "Day", dark: "Night" };

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  const apply = () => {
    const next = NEXT[theme];
    try {
      if (next === "system") localStorage.removeItem("book-theme");
      else localStorage.setItem("book-theme", next);
    } catch { /* private mode: the choice lasts for this visit */ }
    if (next === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", next);
    window.dispatchEvent(new Event(THEME_EVENT));
  };
  return (
    <button type="button" onClick={apply} className={`g-pill ${className}`} aria-label={`Theme: ${LABEL[theme]}. Change it`}>
      {LABEL[theme]}
    </button>
  );
}
