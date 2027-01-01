/**
 * The heap itself: things that fall, lie on each other, can be stirred with a finger, fly to the
 * tray and pop. It asks the rules what happens and tells the page about it through `on`.
 */
import { bestThree, fetchList, isFull, keyOf, nextWant, put, SLOTS, three, type Item, type Level } from "@/lib/heap/rules";
import { sticker, TINT } from "./draw";
import * as sound from "./sound";

type Thing = {
  face: string; tint?: number; likes?: number; layer: number; x: number; y: number; px: number; py: number; turn: number; spin: number; r: number;
  /** heap: loose. pile: sorted. fly: on its way to the tray. tray: there. gone: popped. */
  state: "heap" | "pile" | "fly" | "tray" | "gone";
  tx: number; ty: number; tr: number; k: number; sx: number; sy: number; sr: number; wait: number; size: number; wobble: number; no: number; plain?: boolean;
};
type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string };
type Gift = { item: Item; x: number; y: number; tx: number; ty: number; k: number; wait: number };
/** Someone at the counter. mood: 0 fine, 1 waiting, 2 cross. got: how many of three are in the tray. */
export type Seat = { id: number; who: string; want: Item; got: number; mood: 0 | 1 | 2; served: boolean; waited: number };
type Events = { seats: (seats: (Seat | null)[], served: number) => void; spill: () => void; cross: () => void; win: (everyone: string[]) => void };

const COLORS = ["#ff6b2c", "#ffc21f", "#2f7bff", "#1fb573", "#ff4f86", "#fff"];
const ease = (k: number) => 1 - (1 - k) ** 3;

export class Heap {
  private things: Thing[] = [];
  private tray: Thing[] = [];
  private sparks: Spark[] = [];
  private gifts: Gift[] = [];
  private seats: (Seat | null)[] = [];
  private next = 0;
  private served: string[] = [];
  private ctx: CanvasRenderingContext2D;
  private watch: ResizeObserver;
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
  /** The order of the piles, chosen once: a pile that moves is a pile to look for again. */
  private kinds?: string[];
  private turned = new Set<Thing>();
  private started = 0;

  constructor(private el: HTMLCanvasElement, private level: Level, private n: number, private on: Events, private seatSpot: (seat: number) => { x: number; y: number } | null) {
    this.ctx = el.getContext("2d")!;
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.size();
    this.fill();
    this.seats = Array.from({ length: level.seats }, () => this.invite());
    queueMicrotask(() => this.tell());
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
    const n = this.level.things.length, layers = (this.layers = n > 30 && this.level.mode !== "best" ? 2 : 1);
    const r = Math.max(22, Math.min(50, Math.sqrt((this.w * this.floor * 0.68) / ((n / layers) * 2.9))));
    this.things = this.level.things.map((item, i) => {
      const layer = i % layers, size = r * (0.94 + Math.random() * 0.12), x = r + Math.random() * (this.w - 2 * r), y = this.calm ? r + Math.random() * (this.floor - r) : -r - (i / n) * this.floor * 1.5;
      return { ...item, layer, x, y, px: x, py: y, turn: (Math.random() - 0.5) * 1.2, spin: 0, r: size, state: "heap", tx: 0, ty: 0, tr: 0, k: 0, sx: 0, sy: 0, sr: 0, wait: 0, size, wobble: 0, no: 0 };
    });
    if (this.calm) for (let i = 0; i < 200; i++) this.physics(1 / 60);
  }
  private refit(w: number, floor: number) {
    if (this.over) return;
    for (const t of this.things) if (t.state === "heap") { t.x *= this.w / w; t.y *= this.floor / floor; t.px = t.x; t.py = t.y; }
    if (this.sorted) this.pile();
    this.settleTray();
  }

  private sprite(t: Item, size = 64) {
    // Drawn once at about the size it is shown: shrinking big pictures every frame is what slows phones down.
    const want = size * this.sharp;
    return sticker(t.face, want <= 72 ? 72 : want <= 112 ? 112 : want <= 150 ? 150 : 224, t.tint);
  }

  /* ---- customers ---- */
  private wants() { return this.seats.filter((s): s is Seat => !!s && !s.served).map((s) => s.want); }
  private loose() { return this.things.filter((t) => t.state === "heap" || t.state === "pile"); }
  private invite(): Seat | null {
    const plan = this.level.customers[this.next];
    if (!plan) return null;
    const want = nextWant(plan.want, [...this.loose(), ...this.tray], this.wants().map(keyOf));
    if (!want) return null;
    return { id: this.next++, who: plan.who, want, got: 0, mood: 0, served: false, waited: 0 };
  }
  private tell() {
    if (this.dead) return;
    for (const s of this.seats) if (s && !s.served) s.got = this.tray.filter((t) => keyOf(t) === keyOf(s.want)).length;
    this.on.seats(this.seats.map((s) => s && { ...s }), this.served.length);
  }
  private wait(dt: number) {
    const max = this.level.patience;
    if (!max || this.over || document.querySelector("dialog[open]")) return;
    for (const s of this.seats) {
      if (!s || s.served) continue;
      s.waited += dt;
      const mood = s.waited > max * 2 ? 2 : s.waited > max ? 1 : 0;
      if (mood !== s.mood) { s.mood = mood; if (mood === 2) { sound.cross(); this.on.cross(); } this.tell(); }
    }
  }
  private serve(seat: Seat) {
    seat.served = true; seat.got = 3; this.served.push(seat.who);
    const at = this.seats.indexOf(seat);
    if (this.next >= this.level.customers.length && !this.wants().length) { this.finish(); return; }
    setTimeout(() => {
      if (this.dead || this.over) return;
      this.seats[at] = this.invite();
      if (this.seats.every((s) => !s)) this.finish();
      if (this.sorted) this.pile();
      this.tell();
    }, 1150);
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
    // Where only the best will do, anything else shakes its head and stays.
    if (this.level.mode === "best" && !this.wants().some((w) => keyOf(w) === keyOf(t) && bestThree([...this.loose(), ...this.tray], w).includes(t))) { t.no = 0.4; sound.no(); this.lastTouch = performance.now(); return; }
    this.lastTouch = performance.now();
    const held = this.tray.filter((q) => keyOf(q) === keyOf(t)).length;
    if (!wait) sound.pick(held % 3); else setTimeout(() => sound.pick(held % 3), wait * 1000);
    t.state = "fly"; t.k = 0; t.wait = wait; t.sx = t.x; t.sy = t.y; t.sr = t.size;
    this.tray = put(this.tray, t);
    this.settleTray();
    this.tell();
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
      const key = keyOf(same[0]), x = same[1].tx, y = same[1].ty;
      same.forEach((t) => { t.state = "gone"; });
      this.tray = this.tray.filter((t) => !same.includes(t));
      this.things = this.things.filter((t) => !same.includes(t));
      this.settleTray();
      this.burst(x, y, 26);
      sound.pop(this.combo);
      const at = this.seats.findIndex((s) => s && !s.served && keyOf(s.want) === key), seat = this.seats[at];
      if (seat) {
        const to = this.seatSpot(at);
        if (to) for (let i = 0; i < 3; i++) this.gifts.push({ item: same[i], x, y, tx: to.x, ty: to.y, k: 0, wait: i * 0.07 });
        sound.goal();
        this.serve(seat);
      }
      if (this.sorted && !this.over) this.pile();
      this.tell();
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
    this.tell();
  }
  private finish() {
    if (this.over) return;
    this.over = true;
    setTimeout(() => {
      if (this.dead) return;
      sound.win();
      for (const t of this.things) if (t.state !== "gone") { if (t.state !== "heap") { t.x = t.state === "pile" ? t.x : t.tx; t.state = "heap"; } t.px = t.x - (Math.random() - 0.5) * 14; t.py = t.y + 16 + Math.random() * 16; }
      for (let i = 0; i < 4; i++) this.burst(this.w * (0.2 + 0.2 * i), this.floor * (0.3 + 0.2 * (i % 2)), 22);
      this.on.win(this.served);
    }, 900);
  }

  /** Everything in its place. From here on, finding something is a glance. */
  sort() {
    if (this.sorted || this.over) return;
    this.sorted = true; this.lastTouch = performance.now();
    this.pile();
    sound.sorted(new Set(this.things.map(keyOf)).size);
  }
  private settle(t: Thing, x: number, y: number, size: number, layer: number, wait: number) {
    if (t.state === "heap") { t.k = 0; t.sx = t.x; t.sy = t.y; t.sr = t.size; t.wait = this.calm ? 0 : wait; }
    t.state = "pile"; t.layer = layer; t.tx = x; t.ty = y; t.tr = size;
  }
  /** Colours down, kinds across: what is wanted is where the two meet. */
  private table() {
    const faces = [...new Set(this.level.things.map((t) => t.face))], tints = [...new Set(this.level.things.map((t) => t.tint!))].sort();
    const x0 = 36, y0 = 40, cw = (this.w - x0 - 6) / faces.length, ch = (this.floor - y0) / tints.length;
    return { faces, tints, x0, y0, cw, ch };
  }
  /** One row for each kind, the most liked first. */
  private rows() { const faces = [...new Set(this.level.things.map((t) => t.face))]; return { faces, ch: Math.min(110, this.floor / faces.length) }; }
  private pile() {
    const loose = this.loose();
    if (this.level.mode === "tint") {
      const { faces, tints, x0, y0, cw, ch } = this.table(), seen = new Map<string, number>();
      for (const t of loose) {
        const c = faces.indexOf(t.face), q = tints.indexOf(t.tint!), i = seen.get(keyOf(t)) ?? 0;
        seen.set(keyOf(t), i + 1);
        this.settle(t, x0 + (c + 0.5) * cw, y0 + (q + 0.5) * ch + ch * 0.08 - Math.min(i, 3) * Math.min(7, ch * 0.07), Math.min(cw, ch) * 0.36, 10 + i, (q * 0.4 + c * 0.1) * 0.5 + i * 0.02);
      }
      return;
    }
    if (this.level.mode === "best") {
      const { faces, ch } = this.rows(), top = (this.floor - ch * faces.length) / 2;
      faces.forEach((face, q) => {
        const row = loose.filter((t) => t.face === face).sort((a, b) => b.likes! - a.likes!), big = Math.min(ch * 0.4, this.w / 9);
        let x = big + 8;
        const shrink = Math.min(1, (this.w - big * 7) / (Math.max(1, row.length - 3) * big * 1.05));
        row.forEach((t, i) => { const r = i < 3 ? big : big * 0.62; t.plain = i > 2; this.settle(t, x, top + (q + 0.5) * ch, r, 30 - i, q * 0.1 + i * 0.03); x += i < 2 ? big * 2 : i === 2 ? big * 1.75 : big * 1.05 * shrink; });
      });
      return;
    }
    const wanted = this.wants().map(keyOf), kinds = (this.kinds ||= [...new Set(this.level.things.map(keyOf))].sort((a, b) => Number(wanted.includes(b)) - Number(wanted.includes(a))));
    let cols = 3;
    while (Math.ceil(kinds.length / cols) * (this.w / cols) * 0.98 > this.floor && cols < 8) cols++;
    const rows = Math.ceil(kinds.length / cols), cw = this.w / cols, ch = Math.min(this.floor / rows, cw * 1.25), top = (this.floor - ch * rows) / 2;
    const seen = new Map<string, number>(), count = new Map<string, number>();
    for (const t of loose) count.set(keyOf(t), (count.get(keyOf(t)) ?? 0) + 1);
    for (const t of loose) {
      const key = keyOf(t), k = kinds.indexOf(key), i = seen.get(key) ?? 0;
      seen.set(key, i + 1);
      this.settle(t, ((k % cols) + 0.5) * cw, top + (Math.floor(k / cols) + 0.5) * ch + 8 - Math.max(0, i - Math.max(0, count.get(key)! - 3)) * 8, Math.min(cw, ch) * 0.38, 10 + i, (k / kinds.length) * 0.55 + i * 0.02);
    }
  }

  /** Straight to what is wanted, without looking at anything else. */
  search() {
    if (this.over) return false;
    const want = fetchList(this.wants(), this.tray);
    if (!want || this.tray.length + want.count > SLOTS) return false;
    const all = this.loose().filter((t) => keyOf(t) === keyOf(want.want));
    const found = (this.level.mode === "best" ? bestThree([...all, ...this.tray], want.want).filter((t) => !this.tray.includes(t)) : all.sort((a, b) => b.layer - a.layer)).slice(0, want.count);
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
    if (this.over || this.finger || quiet < (this.n === 0 ? 1100 : this.n < 4 || this.n === 8 || this.n === 12 ? 4500 : 12000)) return null;
    const wants = this.wants(), want = wants.find((w) => this.tray.some((t) => keyOf(t) === keyOf(w))) ?? wants[0];
    if (!want) return null;
    const all = this.level.mode === "best" ? bestThree([...this.loose(), ...this.tray], want).filter((t) => !this.tray.includes(t)) : this.loose().filter((t) => keyOf(t) === keyOf(want));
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

    this.wait(dt);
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
    if (this.sorted && !this.over) this.drawShelf(c);
    const hint = this.pointAt(now);
    const order = [...this.things].sort((a, b) => this.depth(a) - this.depth(b) || a.layer - b.layer || a.y - b.y);
    for (const t of order) this.paint(c, t, t === hint?.t && !hint.buried ? 1 + 0.12 * Math.sin(now / 130) : 1);
    // On top of everything, so that no number is ever hidden.
    if (this.level.mode === "best" && !this.over) for (const t of order) if (!(t.plain && t.state === "pile")) { const r = Math.max(11, t.size * 0.42); this.drawLikes(c, Math.min(this.w - r * 1.5, t.x + t.size * 0.5), t.y + t.size * 0.55, r, t.likes!); }
    for (const g of this.gifts) {
      if (g.wait > 0) { g.wait -= dt; continue; }
      g.k += dt / 0.42;
      const e = g.k * g.k, s = 40 * (1 - 0.45 * g.k);
      if (g.k < 1) c.drawImage(this.sprite(g.item), g.x + (g.tx - g.x) * e - s / 2, g.y + (g.ty - g.y) * e - Math.sin(g.k * Math.PI) * 30 - s / 2, s, s);
    }
    this.gifts = this.gifts.filter((g) => g.k < 1);
    for (const s of this.sparks) { s.life -= dt; s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = Math.max(0, Math.min(1, s.life * 3)); c.fillStyle = s.color; c.beginPath(); c.arc(s.x, s.y, s.size, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    if (hint?.buried) { const s = 62, x = hint.t.x + Math.sin(now / 260) * 60; c.drawImage(this.sprite({ face: "👆" }), x - s / 2, hint.t.y - s / 2, s, s); } else if (hint) this.drawHand(c, hint.t.x, hint.t.y, now);
    this.raf = requestAnimationFrame(this.frame);
  };
  private depth(t: Thing) { return t.state === "fly" ? 2 : t.state === "tray" ? 1 : 0; }

  private paint(c: CanvasRenderingContext2D, t: Thing, grow: number) {
    t.no = Math.max(0, t.no - 0.017);
    const x = t.x + Math.sin(t.no * 45) * t.no * 22;
    if (t.y < -t.size * 2 || t.y > this.h + 60) return;
    const s = t.size * 2.35 * grow * (t.wobble ? 1 + Math.sin(t.wobble * 30) * 0.12 : 1);
    if (Math.abs(t.turn) > 0.01) { c.save(); c.translate(x, t.y); c.rotate(t.turn); c.drawImage(this.sprite(t, t.size * 2.35), -s / 2, -s / 2, s, s); c.restore(); }
    else c.drawImage(this.sprite(t, t.size * 2.35), x - s / 2, t.y - s / 2, s, s);
  }
  /** How liked it is, on a heart. */
  private drawLikes(c: CanvasRenderingContext2D, x: number, y: number, r: number, likes: number) {
    c.fillStyle = "#e0123c"; c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath();
    c.moveTo(x, y + r * 1.05); c.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.95, y - r * 1.5, x, y - r * 0.6); c.bezierCurveTo(x + r * 0.95, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r * 1.05);
    c.closePath(); c.stroke(); c.fill();
    c.fillStyle = "#fff"; c.font = `800 ${r * 0.95}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(likes), x, y - r * 0.08);
  }
  /** What the sorted heap stands on: a table of colours and kinds, or a gold place for the best three. */
  private drawShelf(c: CanvasRenderingContext2D) {
    if (this.level.mode === "tint") {
      const { faces, tints, x0, y0, cw, ch } = this.table();
      c.fillStyle = "#ffffff59";
      faces.forEach((_, i) => tints.forEach((__, q) => { c.beginPath(); c.roundRect(x0 + i * cw + 2, y0 + q * ch + 2, cw - 4, ch - 4, 14); c.fill(); }));
      tints.forEach((t, q) => { c.fillStyle = TINT[t][0]; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(x0 / 2 + 1, y0 + (q + 0.5) * ch, 12, 0, 7); c.fill(); c.stroke(); });
      c.globalAlpha = 0.9; c.filter = "grayscale(1)";
      faces.forEach((face, i) => c.drawImage(this.sprite({ face }, 34), x0 + (i + 0.5) * cw - 18, 2, 36, 36));
      c.filter = "none"; c.globalAlpha = 1;
    } else if (this.level.mode === "best") {
      const { faces, ch } = this.rows(), top = (this.floor - ch * faces.length) / 2, big = Math.min(ch * 0.4, this.w / 9);
      faces.forEach((_, q) => { c.fillStyle = "#ffffff59"; c.beginPath(); c.roundRect(4, top + q * ch + 3, this.w - 8, ch - 6, 16); c.fill(); c.fillStyle = "#ffd23f"; c.beginPath(); c.roundRect(4, top + q * ch + 3, big * 6 + 10, ch - 6, 16); c.fill(); });
    }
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
    c.drawImage(this.sprite({ face: "👆" }), x - s * 0.42, y + 4 + (1 - push) * 20, s, s);
  }
}
