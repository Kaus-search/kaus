/**
 * The heap itself: things that fall, lie on each other, can be stirred with a finger, fly to the
 * tray and pop. It asks the rules what happens and tells the page about it through `on`.
 */
import { fetchList, isFull, put, SLOTS, three, type Goal, type Level } from "@/lib/heap/rules";
import * as sound from "./sound";

type Thing = {
  face: string; layer: number; x: number; y: number; px: number; py: number; turn: number; spin: number; r: number;
  /** heap: loose. pile: sorted. fly: on its way to the tray. tray: there. gone: popped. */
  state: "heap" | "pile" | "fly" | "tray" | "gone";
  tx: number; ty: number; tr: number; k: number; sx: number; sy: number; sr: number; wait: number; size: number; wobble: number;
};
type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string };
type Gift = { face: string; x: number; y: number; tx: number; ty: number; k: number; wait: number };
type Events = { pop: (face: string, left: Goal[]) => void; spill: () => void; win: () => void; touch: () => void };

const FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
const COLORS = ["#ff6b2c", "#ffc21f", "#2f7bff", "#1fb573", "#ff4f86", "#fff"];
const ease = (k: number) => 1 - (1 - k) ** 3;

export class Heap {
  private things: Thing[] = [];
  private tray: Thing[] = [];
  private sparks: Spark[] = [];
  private gifts: Gift[] = [];
  private goals: Goal[];
  private ctx: CanvasRenderingContext2D;
  private watch: ResizeObserver;
  private sprites = new Map<string, HTMLCanvasElement>();
  private w = 1;
  private h = 1;
  private floor = 1;
  private slot = 48;
  private raf = 0;
  private last = 0;
  private dead = false;
  private over = false;
  private sorted = false;
  private combo = 0;
  private lastPop = 0;
  private lastTouch = 0;
  private down: { x: number; y: number; moved: boolean } | null = null;
  private finger: { x: number; y: number; vx: number; vy: number } | null = null;
  private sharp = 2;
  private pace = 16;
  private shake = 0;
  private calm: boolean;
  private layers = 1;
  private turned = new Set<Thing>();
  private started = 0;

  constructor(private el: HTMLCanvasElement, private level: Level, private n: number, private on: Events, private goalSpot: (face: string) => { x: number; y: number } | null) {
    this.ctx = el.getContext("2d")!;
    this.goals = level.goals.map((g) => ({ ...g }));
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.size();
    this.fill();
    this.watch = new ResizeObserver(() => { const w = this.w, h = this.floor; this.size(); if (w !== this.w || h !== this.floor) this.refit(w, h); });
    this.watch.observe(el);
    el.addEventListener("pointerdown", this.press);
    el.addEventListener("pointermove", this.move);
    addEventListener("pointerup", this.release);
    addEventListener("pointercancel", this.cancel);
    this.last = this.started = this.lastTouch = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf); this.watch.disconnect();
    this.el.removeEventListener("pointerdown", this.press); this.el.removeEventListener("pointermove", this.move);
    removeEventListener("pointerup", this.release); removeEventListener("pointercancel", this.cancel);
  }

  private size() {
    const d = Math.min(this.sharp, devicePixelRatio || 1);
    this.w = this.el.clientWidth || 1; this.h = this.el.clientHeight || 1;
    this.slot = Math.min(58, (this.w - 28) / SLOTS);
    this.floor = this.h - this.slot - 26;
    this.el.width = this.w * d; this.el.height = this.h * d;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  /** As big as fits: the heap should reach about two thirds of the way up, in at most two layers. */
  private fill() {
    const n = this.level.things.length, layers = (this.layers = n > 30 ? 2 : 1);
    const r = Math.max(22, Math.min(50, Math.sqrt((this.w * this.floor * 0.68) / ((n / layers) * 2.9))));
    this.things = this.level.things.map((face, i) => {
      const layer = i % layers, size = r * (0.94 + Math.random() * 0.12), x = r + Math.random() * (this.w - 2 * r), y = this.calm ? r + Math.random() * (this.floor - r) : -r - (i / n) * this.floor * 1.5;
      return { face, layer, x, y, px: x, py: y, turn: (Math.random() - 0.5) * 1.2, spin: 0, r: size, state: "heap", tx: 0, ty: 0, tr: 0, k: 0, sx: 0, sy: 0, sr: 0, wait: 0, size, wobble: 0 };
    });
    if (this.calm) for (let i = 0; i < 200; i++) this.physics(1 / 60);
  }
  private refit(w: number, floor: number) {
    if (this.over) return;
    for (const t of this.things) if (t.state === "heap") { t.x *= this.w / w; t.y *= this.floor / floor; t.px = t.x; t.py = t.y; }
    if (this.sorted) this.pile();
    this.settleTray();
  }

  /** The face with a white rim, like a sticker, so that it stands out on top of others. */
  private sprite(face: string, size = 64) {
    // Drawn once at about the size it is shown: shrinking big pictures every frame is what slows phones down.
    const px = size * this.sharp <= 72 ? 72 : size * this.sharp <= 112 ? 112 : size * this.sharp <= 150 ? 150 : 224, rim = px / 24, key = face + px;
    let c = this.sprites.get(key);
    if (c) return c;
    const ink = document.createElement("canvas"); ink.width = ink.height = px;
    const a = ink.getContext("2d")!;
    a.font = `${px * 0.7}px ${FONT}`; a.textAlign = "center"; a.textBaseline = "alphabetic";
    const m = a.measureText(face);
    a.fillText(face, px / 2, px / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const white = document.createElement("canvas"); white.width = white.height = px;
    const b = white.getContext("2d")!;
    b.drawImage(ink, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = "#fff"; b.fillRect(0, 0, px, px);
    c = document.createElement("canvas"); c.width = c.height = px;
    const x = c.getContext("2d")!;
    x.globalAlpha = 0.16; x.filter = "brightness(0)";
    x.drawImage(white, 0, px / 21); x.filter = "none"; x.globalAlpha = 1;
    for (let i = 0; i < 20; i++) x.drawImage(white, Math.cos((i / 20) * 6.283) * rim, Math.sin((i / 20) * 6.283) * rim);
    x.drawImage(ink, 0, 0);
    this.sprites.set(key, c);
    return c;
  }

  /* ---- touch ---- */
  private spot(e: PointerEvent) { const b = this.el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  private press = (e: PointerEvent) => { const p = this.spot(e); this.down = { ...p, moved: false }; this.turned.clear(); this.finger = { ...p, vx: 0, vy: 0 }; };
  private move = (e: PointerEvent) => {
    if (!this.down || !this.finger) return;
    const p = this.spot(e);
    if (Math.hypot(p.x - this.down.x, p.y - this.down.y) > 14) this.down.moved = true;
    this.lastTouch = performance.now(); this.finger.vx = p.x - this.finger.x; this.finger.vy = p.y - this.finger.y; this.finger.x = p.x; this.finger.y = p.y;
  };
  private cancel = () => { this.down = this.finger = null; };
  private release = () => {
    const d = this.down;
    this.down = this.finger = null;
    if (!d || d.moved || this.over) return;
    const t = this.at(d.x, d.y);
    if (t) this.take(t);
  };
  private at(x: number, y: number) {
    let best: Thing | null = null, score = Infinity;
    for (const t of this.things) {
      if (t.state !== "heap" && t.state !== "pile") continue;
      const d = Math.hypot(t.x - x, t.y - y);
      // The one on top wins. A near miss still counts.
      if (d < t.size * 1.25) { const s = d / t.size - t.layer * (d < t.size * 0.9 ? 3 : 0); if (s < score) { score = s; best = t; } }
    }
    return best;
  }

  /* ---- what happens ---- */
  private take(t: Thing, wait = 0) {
    if (isFull(this.tray)) return;
    this.lastTouch = performance.now();
    this.on.touch();
    const held = this.tray.filter((q) => q.face === t.face).length;
    if (!wait) sound.pick(held % 3); else setTimeout(() => sound.pick(held % 3), wait * 1000);
    t.state = "fly"; t.k = 0; t.wait = wait; t.sx = t.x; t.sy = t.y; t.sr = t.size;
    this.tray = put(this.tray, t);
    this.settleTray();
  }
  private settleTray() {
    const x0 = this.w / 2 - (this.slot * SLOTS) / 2, y = this.h - 14 - this.slot / 2;
    this.tray.forEach((t, i) => { t.tx = x0 + (i + 0.5) * this.slot; t.ty = y; t.tr = this.slot * 0.47; });
  }
  private landed() {
    const same = three(this.tray);
    if (same && same.every((t) => t.state === "tray")) {
      const now = performance.now();
      this.combo = now - this.lastPop < 3500 ? this.combo + 1 : 0; this.lastPop = now;
      const face = same[0].face, x = same[1].tx, y = same[1].ty;
      same.forEach((t) => { t.state = "gone"; });
      this.tray = this.tray.filter((t) => !same.includes(t));
      this.things = this.things.filter((t) => !same.includes(t));
      this.settleTray();
      this.burst(x, y, 26);
      sound.pop(this.combo);
      const goal = this.goals.find((g) => g.face === face && g.need > 0);
      if (goal) {
        goal.need -= 3;
        const to = this.goalSpot(face);
        if (to) for (let i = 0; i < 3; i++) this.gifts.push({ face, x, y, tx: to.x, ty: to.y, k: 0, wait: i * 0.07 });
        if (goal.need <= 0) sound.goal();
      }
      const left = this.goals.map((g) => ({ ...g }));
      setTimeout(() => { if (!this.dead) this.on.pop(face, left); }, goal ? 420 : 0);
      if (this.goals.every((g) => g.need <= 0)) this.finish();
      return;
    }
    if (isFull(this.tray) && !same && this.tray.every((t) => t.state === "tray")) this.spill();
  }
  /** Too much in the hands: everything drops back. Nothing is lost. */
  private spill() {
    this.shake = 0.5; sound.spill(); this.on.spill();
    for (const t of this.tray) { t.x = t.tx; t.y = t.ty - 30; t.px = t.x - (Math.random() - 0.5) * 7; t.py = t.y + 15 + Math.random() * 7; t.size = t.r; t.state = "heap"; }
    this.tray = [];
    if (this.sorted) this.pile();
  }
  private finish() {
    this.over = true;
    setTimeout(() => {
      if (this.dead) return;
      sound.win();
      for (const t of this.things) if (t.state !== "gone") { if (t.state !== "heap") { t.x = t.state === "pile" ? t.x : t.tx; t.state = "heap"; } t.px = t.x - (Math.random() - 0.5) * 14; t.py = t.y + 16 + Math.random() * 16; }
      for (let i = 0; i < 4; i++) this.burst(this.w * (0.2 + 0.2 * i), this.floor * (0.3 + 0.2 * (i % 2)), 22);
      this.on.win();
    }, 650);
  }

  /** One neat pile for every kind. From here on, finding something is a glance. */
  sort() {
    if (this.sorted || this.over) return;
    this.sorted = true; this.lastTouch = performance.now();
    this.pile();
    sound.sorted(new Set(this.things.map((t) => t.face)).size);
  }
  private pile() {
    const loose = this.things.filter((t) => t.state === "heap" || t.state === "pile");
    const wanted = this.goals.map((g) => g.face), kinds = [...new Set(this.level.things)].sort((a, b) => Number(wanted.includes(b)) - Number(wanted.includes(a)));
    let cols = 3;
    while (Math.ceil(kinds.length / cols) * (this.w / cols) * 0.98 > this.floor && cols < 8) cols++;
    const rows = Math.ceil(kinds.length / cols), cw = this.w / cols, ch = Math.min(this.floor / rows, cw * 1.25), top = (this.floor - ch * rows) / 2;
    const seen = new Map<string, number>(), count = new Map<string, number>();
    for (const t of loose) count.set(t.face, (count.get(t.face) ?? 0) + 1);
    for (const t of loose) {
      const k = kinds.indexOf(t.face), i = seen.get(t.face) ?? 0;
      seen.set(t.face, i + 1);
      if (t.state === "heap") { t.k = 0; t.sx = t.x; t.sy = t.y; t.sr = t.size; t.wait = this.calm ? 0 : (k / kinds.length) * 0.55 + i * 0.02; }
      t.state = "pile"; t.layer = 10 + i;
      t.tx = ((k % cols) + 0.5) * cw; t.ty = top + (Math.floor(k / cols) + 0.5) * ch + 8 - Math.max(0, i - Math.max(0, count.get(t.face)! - 3)) * 8; t.tr = Math.min(cw, ch) * 0.38;
    }
  }

  /** Straight to what is wanted, without looking at anything else. */
  search() {
    if (this.over) return false;
    const want = fetchList(this.goals, this.tray);
    if (!want || this.tray.length + want.count > SLOTS) return false;
    const found = this.things.filter((t) => (t.state === "heap" || t.state === "pile") && t.face === want.face).sort((a, b) => b.layer - a.layer).slice(0, want.count);
    found.forEach((t, i) => this.take(t, 0.12 + i * 0.16));
    return true;
  }

  private burst(x: number, y: number, n: number) {
    if (this.calm) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 90 + Math.random() * 330; this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.5 + Math.random() * 0.5, size: 3 + Math.random() * 6, color: COLORS[i % COLORS.length] }); }
  }

  /* ---- physics: round things in layers, a layer never touches another ---- */
  private physics(dt: number) {
    const loose = this.things.filter((t) => t.state === "heap"), g = 2300 * dt * dt, out = this.over;
    for (const t of loose) {
      const vx = (t.x - t.px) * 0.985, vy = (t.y - t.py) * 0.985;
      t.px = t.x; t.py = t.y;
      t.x += Math.max(-26, Math.min(26, vx)); t.y += Math.max(-30, Math.min(26, vy)) + g;
      if (this.finger && this.down?.moved) {
        const dx = t.x - this.finger.x, dy = t.y - this.finger.y, d = Math.hypot(dx, dy) || 1, reach = 46 + t.r;
        // A swipe turns the heap over: what was below comes up, once for every swipe.
        if (d < t.r * 1.3 && this.layers > 1 && !this.turned.has(t)) { this.turned.add(t); t.layer = this.layers - 1 - t.layer; }
        if (d < reach) { const push = ((reach - d) / reach) * 9; t.x += (dx / d) * push + this.finger.vx * 0.12; t.y += (dy / d) * push + this.finger.vy * 0.12; }
      }
    }
    if (out) { for (const t of loose) t.turn += (t.x - t.px) * 0.03; return; }
    const layers = new Map<number, Thing[]>();
    for (const t of loose) { const l = layers.get(t.layer); if (l) l.push(t); else layers.set(t.layer, [t]); }
    for (let pass = 0; pass < 5; pass++) {
      for (const list of layers.values()) for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j], dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * 0.9;
          if (dx > min || dx < -min || dy > min || dy < -min) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || 0.01, s = ((min - d) / d) * 0.5;
          a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s;
        }
      }
      for (const t of loose) {
        const edge = t.r * 0.9;
        if (t.x < edge) t.x = edge; else if (t.x > this.w - edge) t.x = this.w - edge;
        if (t.y > this.floor - edge) { t.y = this.floor - edge; t.px += (t.x - t.px) * 0.25; }
      }
    }
    for (const t of loose) {
      const dx = t.x - t.px, dy = t.y - t.py;
      // Lying still means lying still: no endless trembling at the bottom.
      if (dx * dx + dy * dy < 0.05) { t.px = t.x; t.py = t.y; } else t.turn += dx * 0.02;
    }
  }

  /** What the pointing hand should show, if anything. Buried things cannot be tapped, so there it swipes. */
  private pointAt(now: number): { t: Thing; buried: boolean } | null {
    const quiet = now - Math.max(this.lastTouch, this.started);
    if (this.over || this.finger || quiet < (this.n === 0 ? 1100 : this.n < 4 ? 5000 : 12000)) return null;
    const want = this.goals.filter((g) => g.need > 0), held = this.tray.map((t) => t.face);
    const face = want.find((g) => held.includes(g.face))?.face ?? want[0]?.face;
    const all = this.things.filter((t) => t.face === face && (t.state === "heap" || t.state === "pile"));
    const clear = all.filter((t) => this.at(t.x, t.y) === t).sort((a, b) => b.y - a.y)[0];
    return clear ? { t: clear, buried: false } : all[0] ? { t: all[0], buried: true } : null;
  }

  private frame = (now: number) => {
    if (this.dead) return;
    const c = this.ctx, gap = now - this.last, dt = Math.min(0.034, gap / 1000);
    // On a slow phone, fewer pixels matter less than a smooth heap.
    this.pace += (Math.min(100, gap) - this.pace) * 0.05;
    if (this.pace > 27 && this.sharp > 1 && now - this.started > 1500) { this.sharp = this.sharp > 1.5 ? 1.5 : 1; this.pace = 16; this.size(); }
    this.last = now;
    for (let left = dt; left > 0.001; left -= 1 / 60) this.physics(1 / 60);

    let arrived = false;
    for (const t of this.things) {
      if (t.state === "fly" || (t.state === "pile" && t.k < 1)) {
        if (t.wait > 0) { t.wait -= dt; continue; }
        t.k = Math.min(1, t.k + dt / (this.calm ? 0.01 : t.state === "fly" ? 0.3 : 0.5));
        const e = ease(t.k);
        t.x = t.sx + (t.tx - t.sx) * e; t.y = t.sy + (t.ty - t.sy) * e - Math.sin(t.k * Math.PI) * (t.state === "fly" ? 34 : 50);
        t.size = t.sr + (t.tr - t.sr) * e + Math.sin(t.k * Math.PI) * 8; t.turn *= 1 - 0.2 * t.k;
        if (t.k === 1 && t.state === "fly") { t.state = "tray"; t.wobble = 0.3; arrived = true; }
      } else if (t.state === "tray" || t.state === "pile") {
        const q = Math.min(1, dt * 16);
        t.x += (t.tx - t.x) * q; t.y += (t.ty - t.y) * q; t.size += (t.tr - t.size) * q; t.turn *= 1 - q; t.wobble = Math.max(0, t.wobble - dt);
      }
    }
    if (arrived) this.landed();

    c.clearRect(0, 0, this.w, this.h);
    this.drawTray(c);
    const hint = this.pointAt(now);
    const order = [...this.things].sort((a, b) => this.depth(a) - this.depth(b) || a.layer - b.layer || a.y - b.y);
    for (const t of order) this.paint(c, t, t === hint?.t && !hint.buried ? 1 + 0.12 * Math.sin(now / 130) : 1);
    for (const g of this.gifts) {
      if (g.wait > 0) { g.wait -= dt; continue; }
      g.k += dt / 0.42;
      const e = g.k * g.k, s = 40 * (1 - 0.45 * g.k);
      if (g.k < 1) c.drawImage(this.sprite(g.face), g.x + (g.tx - g.x) * e - s / 2, g.y + (g.ty - g.y) * e - Math.sin(g.k * Math.PI) * 30 - s / 2, s, s);
    }
    this.gifts = this.gifts.filter((g) => g.k < 1);
    for (const s of this.sparks) { s.life -= dt; s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = Math.max(0, Math.min(1, s.life * 3)); c.fillStyle = s.color; c.beginPath(); c.arc(s.x, s.y, s.size, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    if (hint?.buried) { const s = 62, x = hint.t.x + Math.sin(now / 260) * 60; c.drawImage(this.sprite("👆"), x - s / 2, hint.t.y - s / 2, s, s); } else if (hint) this.drawHand(c, hint.t.x, hint.t.y, now);
    this.raf = requestAnimationFrame(this.frame);
  };
  private depth(t: Thing) { return t.state === "fly" ? 2 : t.state === "tray" ? 1 : 0; }

  private paint(c: CanvasRenderingContext2D, t: Thing, grow: number) {
    if (t.y < -t.size * 2 || t.y > this.h + 60) return;
    const s = t.size * 2.35 * grow * (t.wobble ? 1 + Math.sin(t.wobble * 30) * 0.12 : 1);
    if (Math.abs(t.turn) > 0.01) { c.save(); c.translate(t.x, t.y); c.rotate(t.turn); c.drawImage(this.sprite(t.face, t.size * 2.35), -s / 2, -s / 2, s, s); c.restore(); }
    else c.drawImage(this.sprite(t.face, t.size * 2.35), t.x - s / 2, t.y - s / 2, s, s);
  }
  private drawTray(c: CanvasRenderingContext2D) {
    this.shake = Math.max(0, this.shake - 0.017);
    const w = this.slot * SLOTS + 12, x = this.w / 2 - w / 2 + Math.sin(this.shake * 60) * this.shake * 14, y = this.h - 20 - this.slot, tight = this.tray.length >= SLOTS - 1;
    c.fillStyle = this.shake ? "#ff5a4f" : tight ? "#ffb020" : "#11182a"; c.beginPath(); c.roundRect(x, y, w, this.slot + 12, 18); c.fill();
    for (let i = 0; i < SLOTS; i++) { c.fillStyle = "#ffffff26"; c.beginPath(); c.roundRect(x + 8 + i * this.slot, y + 8, this.slot - 4, this.slot - 4, 12); c.fill(); }
  }
  private drawHand(c: CanvasRenderingContext2D, x: number, y: number, now: number) {
    const k = (now % 1000) / 1000, push = k < 0.3 ? k / 0.3 : k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) / 0.3), s = 62;
    if (push > 0.8) { c.strokeStyle = "#11182a"; c.lineWidth = 4; c.globalAlpha = 0.5; c.beginPath(); c.arc(x, y, 40 + (k - 0.3) * 60, 0, 7); c.stroke(); c.globalAlpha = 1; }
    c.drawImage(this.sprite("👆"), x - s * 0.42, y + 4 + (1 - push) * 20, s, s);
  }
}
