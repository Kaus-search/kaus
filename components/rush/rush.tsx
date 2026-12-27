"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as S from "@/lib/rush/sim";
import { box as drawBox, INK, person as drawPerson, star, TAPE, thing, words } from "./draw";
import { setMuted, useMuted } from "@/lib/game/progress";
import { sound } from "./sound";

const BEST = "lost-and-found-best";
const bestSoFar = () => { try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; } };

interface BoxView { open: number; v: number; pop: number; pv: number; squash: number; shake: number }
interface PersonView { x: number; hop: number }
interface Flight { item: number; gold: boolean; x0: number; y0: number; x1: number; y1: number; t: number; points: number; streak: number }
interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; colour: string; r: number }
interface Float { text: string; x: number; y: number; t: number; size: number; colour: string }
interface Layout { w: number; h: number; counter: number; size: number; cells: [number, number][]; personSize: number; slots: number }

type Screen =
  | { is: "play" }
  | { is: "pick"; offer: S.UpgradeId[]; done: string }
  | { is: "over"; score: number; best: number; record: boolean; shift: string; served: number; streak: number; owned: S.UpgradeId[] };

function layoutOf(g: S.Game, w: number, h: number): Layout {
  const top = 58, slots = S.plan(g.shift).atOnce;
  const counter = Math.round(Math.max(250, h * 0.4)), pad = 14, gap = 10;
  const zoneW = w - pad * 2, zoneH = h - counter - 34 - 16;
  const n = g.boxes.length;
  let size = 0, cols = 3;
  for (const c of [2, 3, 4, 5, 6]) {
    const rows = Math.ceil(n / c), s = Math.min((zoneW - gap * (c - 1)) / c, (zoneH - gap * 1.6 * (rows - 1)) / rows / 0.94);
    if (s > size) { size = s; cols = c; }
  }
  size = Math.min(size, 128);
  const rows = Math.ceil(n / cols), stepX = size + gap, stepY = size * 0.94 + gap * 1.6;
  const left = (w - (cols * stepX - gap)) / 2, first = counter + 34 + Math.max(0, (zoneH - rows * stepY + gap) / 2);
  return { w, h, counter, size, slots, personSize: Math.min(104, (counter - top) * 0.42, (w / slots) * 0.95), cells: g.boxes.map((_, i) => [left + (i % cols) * stepX, first + Math.floor(i / cols) * stepY]) };
}

const slotX = (l: Layout, slot: number) => (l.w / l.slots) * (slot + 0.5);

export function Rush() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<S.Game | null>(null);
  const [screen, setScreen] = useState<Screen>({ is: "play" });
  const muted = useMuted();
  const restart = useRef<() => void>(() => {});
  const pick = useRef<(id: S.UpgradeId) => void>(() => {});

  useEffect(() => {
    const el = canvas.current!, c = el.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let g = S.newGame(Date.now()), l = layoutOf(g, 390, 760), raf = 0, last = performance.now(), time = 0;
    let boxes: BoxView[] = [], people = new Map<number, PersonView>(), flights: Flight[] = [], bits: Bit[] = [], floats: Float[] = [];
    let sheetAt = 0, shake = 0, red = 0, shown = 0, bump = 0, dark = 0, banner = { text: S.shiftName(1), sub: "", t: 0 }, heartPop = 0;
    game.current = g;

    const size = () => {
      const r = el.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1);
      el.width = r.width * d; el.height = r.height * d; c.setTransform(d, 0, 0, d, 0, 0);
      l = layoutOf(g, r.width, r.height);
    };
    const freshBoxes = () => { boxes = g.boxes.map((_, i) => ({ open: 0, v: 0, pop: 0, pv: 0, squash: -0.6 - i * 0.05, shake: 0 })); };
    const watcher = new ResizeObserver(size); watcher.observe(el); size(); freshBoxes();

    const burst = (x: number, y: number, n: number, colours: string[], power = 260) => {
      if (still) return;
      for (let i = 0; i < n; i++) { const a = Math.random() * 7, p = power * (0.35 + Math.random() * 0.65); bits.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - power * 0.5, t: 0, life: 0.5 + Math.random() * 0.4, colour: colours[i % colours.length], r: 3 + Math.random() * 4 }); }
    };
    const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not every phone */ } };
    const spotOf = (i: number): [number, number] => [l.cells[i][0] + l.size / 2, l.cells[i][1] + l.size * 0.45];

    const react = (e: S.Event) => {
      if (e.type === "open") { sound("open"); boxes[e.box].squash = 1; }
      if (e.type === "miss") sound("miss");
      if (e.type === "repeat") { boxes[e.box].shake = 1; const [x, y] = spotOf(e.box); floats.push({ text: "You looked there!", x, y: y - l.size * 0.6, t: 0, size: 17, colour: "#ffb3a6" }); }
      if (e.type === "serve") {
        const p = g.people.find((q) => q.id === e.person)!;
        const [x0, y0] = e.box >= 0 ? spotOf(e.box) : [l.w / 2, l.counter];
        flights.push({ item: e.item, gold: e.gold, x0, y0, x1: slotX(l, p.slot), y1: l.counter - l.personSize * 0.5, t: 0, points: e.points, streak: e.streak });
        if (e.by === "robot") floats.push({ text: "Robot found it!", x: x0, y: y0 - l.size * 0.5, t: 0, size: 18, colour: "#a9d8ff" });
        sound({ serve: e.streak, gold: e.gold }); buzz(12);
      }
      if (e.type === "lost") { sound("lost"); shake = 1; red = 1; heartPop = 1; buzz(90); const p = g.people.find((q) => q.id === e.person)!; floats.push({ text: "Too slow!", x: slotX(l, p.slot), y: l.counter - l.personSize * 1.5, t: 0, size: 22, colour: "#ff9c8a" }); }
      if (e.type === "dark") { sound("dark"); banner = { text: "Power cut!", sub: g.owned.includes("notebook") ? "You wrote it all down." : "Everything got mixed up.", t: 0 }; }
      if (e.type === "light") sound("light");
      if (e.type === "shiftEnd" && g.phase === "pick") { sound("shift"); const perfect = g.lostThisShift === 0; setTimeout(() => { sheetAt = performance.now(); setScreen({ is: "pick", offer: [...g.offer], done: perfect ? "Nobody left without their things." : "The shift is over." }); }, 450); }
      if (e.type === "over") {
        const old = bestSoFar(), record = g.score > old; sound("over"); if (record && g.score) sound("best");
        try { if (record) localStorage.setItem(BEST, String(g.score)); } catch { /* not saved */ }
        const done: Screen = { is: "over", score: g.score, best: Math.max(old, g.score), record, shift: S.shiftName(g.shift), served: g.served, streak: g.best, owned: [...g.owned] };
        setTimeout(() => { sheetAt = performance.now(); setScreen(done); }, 900);
      }
    };

    const spring = (from: number, v: number, to: number, dt: number, k = 420, d = 24): [number, number] => { const nv = v + ((to - from) * k - v * d) * dt; return [from + nv * dt, nv]; };

    const draw = (dt: number) => {
      const { w, h, counter, size: s, personSize: ps } = l;
      time += dt;
      shake = Math.max(0, shake - dt * 2.6); red = Math.max(0, red - dt * 1.8); bump = Math.max(0, bump - dt * 4); heartPop = Math.max(0, heartPop - dt * 1.6);
      dark += ((g.dark > 0 ? 1 : 0) - dark) * Math.min(1, dt * 9);
      shown += (g.score - shown) * Math.min(1, dt * 10); if (g.score - shown < 0.6) shown = g.score;
      c.save(); c.fillStyle = "#2b6f8f"; c.fillRect(0, 0, w, h);
      if (shake > 0 && !still) c.translate(Math.sin(time * 70) * shake * 7, Math.cos(time * 55) * shake * 4);

      // wall, window and the train outside
      c.fillStyle = "#3b86a6"; c.fillRect(-20, -20, w + 40, counter + 20);
      const wy = 62, wh = counter - 62 - ps * 0.42;
      c.fillStyle = "#bfe9f7"; c.beginPath(); c.roundRect(14, wy, w - 28, wh, 16); c.fill();
      c.save(); c.beginPath(); c.roundRect(14, wy, w - 28, wh, 16); c.clip();
      c.fillStyle = "#9bd8c0"; c.beginPath(); c.ellipse(w * 0.25, wy + wh * 1.05, w * 0.5, wh * 0.45, 0, 0, 7); c.ellipse(w * 0.85, wy + wh * 1.1, w * 0.45, wh * 0.6, 0, 0, 7); c.fill();
      c.restore();

      // people behind the counter
      const here = new Set(g.people.map((p) => p.id));
      for (const id of people.keys()) if (!here.has(id)) people.delete(id);
      for (const p of g.people) {
        let v = people.get(p.id);
        if (!v) people.set(p.id, (v = { x: slotX(l, p.slot) + w * 0.55, hop: 0 }));
        const landed = p.state === "happy" && !flights.some((f) => Math.abs(f.x1 - slotX(l, p.slot)) < 1);
        const leaving = (landed && p.t > 0.55) || (p.state === "gone" && p.t > 0.35);
        const to = leaving ? slotX(l, p.slot) - w * 0.9 : slotX(l, p.slot);
        v.x += (to - v.x) * Math.min(1, dt * (leaving ? 6 : 8));
        const walking = Math.abs(to - v.x) > 6, hop = landed && !leaving ? Math.abs(Math.sin(p.t * 13)) * ps * 0.2 : walking ? Math.abs(Math.sin(time * 14)) * ps * 0.06 : 0;
        const mood = p.left / p.patience;
        drawPerson(c, p.id, v.x, counter + 6 - hop, ps, mood, landed ? "happy" : p.state === "gone" ? "gone" : "wait", p.t);
        if (p.state === "wait") {
          // what they want, and how long they will wait for it
          const bs = Math.min(ps * 0.86, 84), by = counter - ps * 1.04 - bs * 0.62, late = mood < 0.3 ? Math.sin(time * 30) * 2.5 : 0;
          const grow = Math.min(1, p.t * 5), over = 1 + Math.sin(Math.min(1, p.t * 3.4) * Math.PI) * 0.16;
          c.save(); c.translate(v.x + late, by + bs * 0.5); c.scale(grow * over, grow * over); c.translate(0, -bs * 0.5);
          c.beginPath(); c.moveTo(-8, bs * 0.42); c.lineTo(0, bs * 0.66); c.lineTo(10, bs * 0.42); c.closePath(); c.fillStyle = "#fff"; c.fill();
          c.beginPath(); c.arc(0, 0, bs * 0.54, 0, 7); c.fill();
          c.lineWidth = 7; c.strokeStyle = "#dbe4ee"; c.beginPath(); c.arc(0, 0, bs * 0.54, 0, 7); c.stroke();
          c.strokeStyle = mood > 0.55 ? "#22b573" : mood > 0.28 ? "#ffb020" : "#f2503f"; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, bs * 0.54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, mood)); c.stroke();
          const unclear = p.mumbles && !g.owned.includes("ears");
          thing(c, p.want, 0, 0, bs * 0.72, { blur: unclear, turn: unclear ? Math.sin(time * 3 + p.id) * 0.12 : 0 });
          if (g.tray.includes(p.want)) star(c, bs * 0.42, -bs * 0.42, 12 + Math.sin(time * 8) * 2, "#ffe34d", time);
          c.restore();
        }
      }

      // the counter
      c.fillStyle = "#8a4b2a"; c.fillRect(-20, counter, w + 40, h); c.fillStyle = "#b9683a"; c.fillRect(-20, counter - 6, w + 40, 22); c.fillStyle = "#1d244022"; c.fillRect(-20, counter + 16, w + 40, 7);
      g.tray.forEach((item, i) => { c.fillStyle = "#fff"; c.beginPath(); c.roundRect(w / 2 - 44 + i * 46, counter - 24, 42, 34, 8); c.fill(); thing(c, item, w / 2 - 23 + i * 46, counter - 9, 30); });

      // boxes
      const free = g.phase === "play" && g.dark <= 0;
      g.boxes.forEach((b, i) => {
        const v = boxes[i], [x, y] = l.cells[i], isOpen = b.state === "open" || b.state === "refill" || (b.state === "empty" && b.t < 0.35);
        [v.open, v.v] = spring(v.open, v.v, isOpen ? 1 : 0, dt);
        [v.pop, v.pv] = spring(v.pop, v.pv, b.state === "open" || b.state === "refill" ? 1 : 0, dt, 300, 17);
        v.squash += (0 - v.squash) * Math.min(1, dt * 11); v.shake = Math.max(0, v.shake - dt * 2.2);
        drawBox(c, x, y, s, { ...v, open: Math.max(0, v.open), label: S.labelled(g, b) ? b.item : null, tape: g.owned.includes("colours") && b.state === "shut" ? TAPE[S.colourOf(b.item)] : null, shine: g.owned.includes("sparkle") && b.gold && b.state === "shut", dim: 0, item: b.item, gold: b.gold, full: b.state !== "empty" }, time);
      });

      // things flying to their owners
      flights = flights.filter((f) => {
        f.t += dt / 0.34; const k = Math.min(1, f.t), e = 1 - (1 - k) ** 2.2;
        const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * 60;
        if (!still && k < 1) bits.push({ x, y, vx: 0, vy: 30, t: 0, life: 0.3, colour: f.gold ? "#ffe34d" : "#ffffffb0", r: 5 });
        thing(c, f.item, x, y, s * 0.72 * (1 - k * 0.25), { gold: f.gold, turn: Math.sin(k * 6) * 0.3 });
        if (k < 1) return true;
        burst(f.x1, f.y1, f.gold ? 26 : 13, f.gold ? ["#ffe34d", "#ffb800", "#fff"] : ["#ffe34d", "#fff", "#7ee2b0"]);
        floats.push({ text: `+${f.points}`, x: f.x1, y: f.y1 - ps * 0.8, t: 0, size: f.gold ? 38 : 28, colour: f.gold ? "#ffe34d" : "#fff" });
        if (f.streak % 3 === 0 && S.times(f.streak) > S.times(f.streak - 1)) floats.push({ text: `${S.times(f.streak)} times the points!`, x: w / 2, y: counter + 60, t: 0, size: 27, colour: "#ffe34d" });
        bump = 1;
        return false;
      });
      bits = bits.filter((b) => { b.t += dt; b.vy += b.vx ? 700 * dt : 0; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.t / b.life; if (k <= 0) return false; c.globalAlpha = Math.min(1, k * 1.6); c.fillStyle = b.colour; c.beginPath(); c.arc(b.x, b.y, b.r * k, 0, 7); c.fill(); c.globalAlpha = 1; return true; });
      floats = floats.filter((f) => { f.t += dt; if (f.t > 1) return false; const grow = Math.min(1, f.t * 9), half = f.size * f.text.length * 0.29; c.globalAlpha = Math.min(1, (1 - f.t) * 3); words(c, f.text, Math.max(half + 6, Math.min(w - half - 6, f.x)), f.y - f.t * 34, f.size * (0.5 + grow * 0.5), f.colour, 6); c.globalAlpha = 1; return true; });

      if (dark > 0.02) { c.fillStyle = `rgba(12, 16, 38, ${dark * 0.88})`; c.fillRect(-20, -20, w + 40, h + 40); }

      // the first move explains itself
      if (g.waiting && g.phase === "play" && g.people[0]?.t > 0.7) {
        const [x, y] = spotOf(0), k = Math.sin(time * 5);
        words(c, "Find it! Tap a box.", w / 2, counter + 26, 23, "#fff", 6);
        c.lineWidth = 6; c.strokeStyle = `rgba(255, 227, 77, ${0.6 + k * 0.4})`; c.beginPath(); c.arc(x, y + s * 0.1, s * (0.52 + k * 0.05), 0, 7); c.stroke();
      }

      // the top line
      c.fillStyle = INK; c.fillRect(-20, -20, w + 40, 70);
      for (let i = 0; i < S.HEARTS; i++) { const on = i < g.hearts, big = i === g.hearts && heartPop > 0 ? 1 + heartPop * 0.8 : 1; c.save(); c.translate(26 + i * 27, 26); c.scale(big, big); c.fillStyle = on ? "#ff5a4a" : "#3a4468"; c.fill(HEART); c.restore(); }
      words(c, String(Math.round(shown)), w - 16, 27, 27 * (1 + bump * 0.22), "#ffe34d", 0, "right");
      const all = S.plan(g.shift).people, gone = all - g.toCome - g.people.filter((p) => p.state === "wait").length;
      const bx = 116, bw = w - bx - 112;
      c.fillStyle = "#3a4468"; c.beginPath(); c.roundRect(bx, 21, bw, 11, 6); c.fill(); c.fillStyle = "#4fd18b"; c.beginPath(); c.roundRect(bx, 21, Math.max(11, bw * (gone / all)), 11, 6); c.fill();
      if (S.times(g.streak) > 1) words(c, `×${S.times(g.streak)}`, w - 34, 76, 26 * (1 + bump * 0.3), "#ffe34d", 6);

      banner.t += dt;
      if (banner.t < 1.9 && banner.text && !g.waiting) {
        const k = banner.t, slide = k < 0.35 ? (1 - k / 0.35) ** 3 * w : k > 1.55 ? -(((k - 1.55) / 0.35) ** 3) * w : 0;
        const y = counter + (h - counter) * 0.42, tall = banner.sub ? 96 : 70;
        c.save(); c.translate(slide, 0); c.fillStyle = INK; c.fillRect(-w, y - tall / 2, w * 3, tall); words(c, banner.text, w / 2, y - (banner.sub ? 15 : 0), 33, "#ffe34d");
        if (banner.sub) { c.font = '600 17px "Figtree", system-ui, sans-serif'; c.fillStyle = "#fff"; c.fillText(banner.sub, w / 2, y + 22); }
        c.restore();
      }
      if (red > 0) { c.fillStyle = `rgba(242, 60, 40, ${red * 0.35})`; c.fillRect(-20, -20, w + 40, h + 40); }
      c.restore();
      return free;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // The banner says what is coming before anyone can walk in.
      if (g.phase === "play" && (g.waiting || banner.t > 1.2 || g.dark > 0 || g.people.length)) S.step(g, dt);
      const events = g.events; g.events = [];
      events.forEach(react);
      draw(dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const down = (e: PointerEvent) => {
      e.preventDefault();
      if (g.phase !== "play") return;
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (y < l.counter) { const p = g.people.find((q) => q.state === "wait" && Math.abs(slotX(l, q.slot) - x) < l.w / l.slots / 2); if (p) S.tapPerson(g, p.id); return; }
      const i = l.cells.findIndex(([a, b]) => x >= a - 5 && x <= a + l.size + 5 && y >= b - 6 && y <= b + l.size + 8);
      if (i >= 0) { boxes[i].squash = 0.7; S.tapBox(g, i); }
    };
    el.addEventListener("pointerdown", down);
    // A hidden tab must not cost anyone a heart.
    const back = () => { last = performance.now(); };
    document.addEventListener("visibilitychange", back);

    // Fast fingers are still tapping boxes when a sheet slides in, so it ignores them for a moment.
    const early = () => performance.now() - sheetAt < 550;
    restart.current = () => { if (early()) return; g = S.newGame(Date.now()); game.current = g; people = new Map(); flights = []; bits = []; floats = []; shown = 0; banner = { text: S.shiftName(1), sub: "", t: 0 }; l = layoutOf(g, l.w, l.h); freshBoxes(); setScreen({ is: "play" }); };
    pick.current = (id) => {
      if (g.phase !== "pick" || early()) return;
      const u = S.UPGRADES.find((x) => x.id === id)!; sound("pick"); S.choose(g, id);
      banner = { text: S.shiftName(g.shift), sub: `${u.name}: search engines call it ${u.term}`, t: 0 };
      l = layoutOf(g, l.w, l.h); freshBoxes(); setScreen({ is: "play" });
    };
    return () => { cancelAnimationFrame(raf); watcher.disconnect(); el.removeEventListener("pointerdown", down); document.removeEventListener("visibilitychange", back); };
  }, []);

  const share = useCallback(async (score: number) => {
    const text = `I scored ${score} at Lost & Found. How long can you keep up?`;
    try { if (navigator.share) await navigator.share({ text, url: location.href }); else await navigator.clipboard.writeText(`${text} ${location.href}`); } catch { /* closed */ }
  }, []);

  return (
    <div className="r">
      <canvas ref={canvas} className="r-stage" aria-label="Lost & Found. People ask for lost things, and you find them in the boxes." />
      {screen.is === "pick" && (
        <div className="r-sheet" role="dialog" aria-label="Choose a helper">
          <h2>Pick a helper</h2>
          <p>{screen.done}</p>
          <div className="r-cards">
            {screen.offer.map((id, i) => { const u = S.UPGRADES.find((x) => x.id === id)!; return (
              <button key={id} type="button" onClick={() => pick.current(id)} style={{ animationDelay: `${0.12 + i * 0.09}s` }}>
                <Icon id={id} /><span><b>{u.name}</b>{u.does}</span>
              </button>
            ); })}
          </div>
        </div>
      )}
      {screen.is === "over" && (
        <div className="r-sheet over" role="dialog" aria-label="Game over">
          <h2>{screen.record ? "New best!" : "Closing time"}</h2>
          <p className="r-score">{screen.score}</p>
          <p>{screen.record ? `${screen.served} people got their things back.` : `Your best is ${screen.best}. ${screen.best - screen.score} more to beat it.`} You made it to “{screen.shift}”.</p>
          <button type="button" className="r-go" onClick={() => restart.current()}>One more go</button>
          {screen.owned.length > 0 && (
            <div className="r-built">
              <h3>You just built a search engine</h3>
              <ul>{screen.owned.map((id) => { const u = S.UPGRADES.find((x) => x.id === id)!; return <li key={id}><Icon id={id} /><span><b>{u.name} is {u.term}.</b> {u.real}</span></li>; })}</ul>
            </div>
          )}
          <p><button type="button" className="r-share" onClick={() => share(screen.score)}>Challenge a friend</button> <button type="button" className="r-share" onClick={() => setMuted(!muted)}>{muted ? "Turn sound on" : "Turn sound off"}</button></p>
        </div>
      )}
    </div>
  );
}

const HEART = typeof Path2D === "undefined" ? (null as unknown as Path2D) : new Path2D("M0 9C-13 0-11-10-5-10-2-10 0-7 0-5 0-7 2-10 5-10 11-10 13 0 0 9Z");

/** The helpers, as small stickers. */
function Icon({ id }: { id: S.UpgradeId }) {
  const s = { fill: "none", stroke: INK, strokeWidth: 3.4, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...s}>
      {id === "labels" && <><path d="M6 14h22l14 10-14 10H6z" fill="#fff" /><circle cx="30" cy="24" r="2.5" fill={INK} /><path d="M12 21h10M12 27h7" /></>}
      {id === "night" && <><path d="M32 8a17 17 0 1 0 8 26A15 15 0 0 1 32 8z" fill="#ffe34d" /><path d="M38 12v8M34 16h8" /></>}
      {id === "colours" && <><circle cx="24" cy="24" r="17" fill="#fff" /><path d="M24 24V7a17 17 0 0 1 17 17z" fill={TAPE[1]} /><path d="M24 24h17a17 17 0 0 1-17 17z" fill={TAPE[2]} /><path d="M24 24v17A17 17 0 0 1 7 24z" fill={TAPE[3]} /><path d="M24 24H7A17 17 0 0 1 24 7z" fill={TAPE[0]} /></>}
      {id === "tray" && <><path d="M5 30h38l-5 9H10z" fill="#b9683a" /><circle cx="17" cy="21" r="8" fill="#ff5a4a" /><path d="M27 13h12v16H27z" fill="#5b8cff" /></>}
      {id === "hands" && <path d="M27 4L10 27h12l-3 17 19-25H26z" fill="#ffe34d" />}
      {id === "ears" && <><path d="M15 38c10 8 12-4 16-9s6-8 5-14C34 5 14 3 12 18c0 4 3 4 4 8s-3 8-1 12z" fill="#ffd9b8" /><path d="M20 18c2-7 11-5 9 2-1 4-6 4-5 9" /></>}
      {id === "robot" && <><path d="M24 12V5" /><circle cx="24" cy="5" r="2.5" fill="#ff5a4a" /><rect x="8" y="12" width="32" height="26" rx="8" fill="#a9d8ff" /><circle cx="18" cy="23" r="3" fill={INK} /><circle cx="30" cy="23" r="3" fill={INK} /><path d="M18 31h12" /></>}
      {id === "notebook" && <><rect x="10" y="6" width="28" height="36" rx="4" fill="#4fd18b" /><path d="M17 6v36M23 16h9M23 23h9" /></>}
      {id === "sparkle" && <path d="M24 4l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill="#ffe34d" />}
    </svg>
  );
}
