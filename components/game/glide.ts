"use client";

import { useLayoutEffect, useRef } from "react";

interface Spot { x: number; y: number; w: number }

const EASE = "cubic-bezier(.22, .8, .26, 1)";

/**
 * Makes things travel instead of jump. Give an element a `data-glide` name; when
 * the next render puts that name somewhere else, even in another element, it
 * glides there from where it was. A name nobody has seen before fades in.
 */
export function useGlide<T extends HTMLElement>() {
  const root = useRef<T>(null);
  const seen = useRef<Map<string, Spot> | null>(null);

  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const base = box.getBoundingClientRect();
    const spot = (el: Element): Spot => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top, w: r.width };
    };
    const before = seen.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = new Map<string, Spot>();
    const moves: [HTMLElement, Keyframe[], number][] = [];

    box.querySelectorAll<HTMLElement>("[data-glide]").forEach((el) => {
      const name = el.dataset.glide!;
      // Caught mid-flight: carry on from where it is on screen.
      const flying = el.getAnimations().filter((a) => a.id === "glide");
      const midway = flying.length ? spot(el) : null;
      flying.forEach((a) => a.cancel());
      const to = spot(el);
      now.set(name, to);
      if (still || !before) return;
      const from = midway ?? before.get(name);
      if (!from) return void moves.push([el, [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "none" }], 260]);
      const dx = from.x - to.x, dy = from.y - to.y, s = to.w ? from.w / to.w : 1;
      if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(s - 1) < 0.02) return;
      moves.push([el, [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, zIndex: 3 }, { transform: "none", zIndex: 3 }], 460]);
    });
    for (const [el, frames, duration] of moves) el.animate(frames, { duration, easing: EASE, id: "glide" });
    seen.current = now;
  });

  return root;
}
