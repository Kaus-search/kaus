/** The crowd on a canvas. It knows where everyone stands and how they fall, never why. */
type Body = {
  id: number; face: string; x: number; y: number; s: number; tx: number; ty: number; ts: number;
  vx: number; vy: number; vs: number; turn: number; spin: number;
  wait: number; out: boolean; leave: number; hop: number; label: string;
};
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number };

const FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const COLORS = ["#ff6b2c", "#ffc21f", "#3f7bff", "#22b573", "#ff5b8d"];
/** Room above and below the crowd to jump and fall into. Matches one.css. */
const OVER = 130, UNDER = 160;
const BIG = 150;

export class Crowd {
  private bodies: Body[] = [];
  private sparks: Spark[] = [];
  private sprites = new Map<string, HTMLCanvasElement>();
  private ctx: CanvasRenderingContext2D;
  private watch: ResizeObserver;
  private raf = 0;
  private last = 0;
  private w = 1;
  private h = 1;
  private target = -1;
  private stay: number[] = [];
  private ring = false;
  private won = false;
  private nextIdle = 0;
  private dead = false;
  private sharp = 2;
  private pace = 16;
  private calm: boolean;

  constructor(private el: HTMLCanvasElement) {
    this.ctx = el.getContext("2d")!;
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.watch = new ResizeObserver(() => { this.size(); this.arrange(); });
    this.watch.observe(el);
    this.size();
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.watch.disconnect(); }

  private size() {
    const d = Math.min(this.sharp, devicePixelRatio || 1);
    this.w = this.el.clientWidth || 1;
    this.h = Math.max(1, this.el.clientHeight - UNDER - OVER);
    this.el.width = this.w * d; this.el.height = (this.h + UNDER + OVER) * d;
    this.ctx.setTransform(d, 0, 0, d, 0, OVER * d);
  }

  /** Each face is drawn once in each of three sizes, and then only copied. */
  private sprite(face: string, size: number) {
    const px = size > 80 ? BIG * 2 : size > 24 ? 128 : 48, key = face + px;
    let c = this.sprites.get(key);
    if (!c) {
      c = document.createElement("canvas");
      c.width = c.height = px;
      const x = c.getContext("2d")!;
      x.font = `${px * 0.78}px ${FONT}`; x.textAlign = "center"; x.textBaseline = "alphabetic";
      const m = x.measureText(face), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
      x.fillText(face, px / 2, px / 2 + (up - down) / 2);
      this.sprites.set(key, c);
    }
    return c;
  }

  load(people: { id: number; face: string }[], target: number) {
    this.target = target; this.won = false; this.ring = false; this.sparks = [];
    this.stay = people.map((p) => p.id);
    this.bodies = people.map((p, i) => ({ ...p, x: 0, y: 0, s: 0, tx: 0, ty: 0, ts: 0, vx: 0, vy: 0, vs: 0, turn: 0, spin: 0, wait: this.calm ? 0 : (i / people.length) * 0.45, out: false, leave: 0, hop: 0, label: "" }));
    this.arrange();
    for (const b of this.bodies) { b.x = b.tx; b.y = b.ty; }
    this.start();
  }

  /** Room for everyone who stays, in the order given. */
  private arrange() {
    const n = this.stay.length, { w, h } = this, place = new Map(this.stay.map((id, i) => [id, i]));
    if (!n) return;
    let cols = 1, cell = 0;
    for (let c = 1; c <= n; c++) { const s = Math.min((w - 12) / c, (h - 8) / Math.ceil(n / c), 118); if (s > cell) { cell = s; cols = c; } }
    const rows = Math.ceil(n / cols), x0 = (w - cell * cols) / 2, y0 = (h - cell * rows) / 2;
    for (const b of this.bodies) {
      const i = place.get(b.id);
      if (i === undefined) continue;
      const row = Math.floor(i / cols), gap = row === rows - 1 ? (rows * cols - n) * cell * 0.5 : 0;
      b.tx = x0 + ((i % cols) + 0.5) * cell + gap;
      b.ty = y0 + (row + 0.5) * cell - (b.label ? 7 : 0);
      b.ts = cell * (cell > 40 ? 0.8 : 1) - (b.label ? 8 : 0);
      if (!this.won) continue;
      // The winner takes the middle. Anyone who was behind in line waits at the bottom.
      const mine = b.id === this.target, behind = this.stay.filter((id) => id !== this.target), k = behind.indexOf(b.id), step = Math.min(48, (w - 40) / Math.max(1, behind.length));
      b.label = "";
      b.ts = mine ? Math.min(190, h * (n > 1 ? 0.56 : 0.66)) : step * 0.8;
      b.tx = mine ? w / 2 : w / 2 + (k - (behind.length - 1) / 2) * step;
      b.ty = mine ? h * (n > 1 ? 0.42 : 0.5) : h - 30;
    }
    this.start();
  }

  keep(ids: number[], labels: Map<number, string>) {
    const staying = new Set(ids);
    for (const b of this.bodies) {
      if (b.out) continue;
      b.label = "";
      if (!staying.has(b.id)) {
        b.out = true;
        b.leave = 0.28 + Math.random() * 0.25 + (b.x / this.w) * 0.3;
        b.vx = (Math.random() - 0.5) * 260; b.vy = -160 - Math.random() * 260; b.spin = (Math.random() - 0.5) * 9;
        if (this.calm) b.s = 0;
      } else { b.wait = this.calm ? 0 : 0.75 + Math.random() * 0.12; b.hop = this.calm ? 0 : 0.12; b.label = labels.get(b.id) ?? ""; }
    }
    this.stay = ids; this.ring = ids.length <= 40;
    this.arrange();
  }
  shake() { const b = this.bodies.find((x) => x.id === this.target); if (b) { b.vx += 420; b.hop = 0.1; this.ring = true; } this.start(); }

  win() {
    this.won = true; this.ring = false;
    this.arrange();
    const b = this.bodies.find((x) => x.id === this.target);
    if (!b || this.calm) return;
    for (let i = 0; i < 54; i++) {
      const a = Math.random() * 6.28, v = 160 + Math.random() * 420;
      this.sparks.push({ x: b.tx, y: b.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, life: 0.9 + Math.random() * 0.6, color: COLORS[i % 5], size: 4 + Math.random() * 6 });
    }
  }

  /** Who stands under the finger. */
  at(x: number, fromTop: number) {
    const y = fromTop - OVER;
    let best = -1, near = 26;
    for (const b of this.bodies) if (!b.out) { const d = Math.hypot(b.x - x, b.y - y) - b.s * 0.3; if (d < near) { near = d; best = b.id; } }
    const b = this.bodies.find((q) => q.id === best);
    if (b) { b.hop = 0.01; this.start(); return { id: b.id, x: b.x, y: b.y - b.s / 2 }; }
    return null;
  }

  private start() { if (!this.raf && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }

  private frame = (now: number) => {
    const { ctx: c, w, h } = this, dt = Math.min(0.034, (now - this.last) / 1000);
    // On a slow phone, fewer pixels matter less than a smooth fall.
    this.pace += (Math.min(100, now - this.last) - this.pace) * 0.08;
    if (this.pace > 27 && this.sharp > 1) { this.sharp = this.sharp > 1.4 ? 1.4 : 1; this.pace = 16; this.size(); }
    this.last = now;
    c.clearRect(0, -OVER, w, h + UNDER + OVER);
    // Now and then somebody hops, so the crowd feels alive while you think.
    if (!this.calm && now > this.nextIdle) {
      this.nextIdle = now + 260 + Math.random() * 500;
      const b = this.bodies[Math.floor(Math.random() * this.bodies.length)];
      if (b && !b.out && !b.hop) b.hop = 0.01;
    }
    const mine = this.bodies.find((b) => b.id === this.target);
    if (mine && this.ring && !mine.wait) {
      c.fillStyle = "#ffffffd9"; c.beginPath(); c.arc(mine.x, mine.y, mine.s * 0.66, 0, 7); c.fill();
      c.strokeStyle = "#ff6b2c"; c.lineWidth = Math.max(2.5, mine.s * 0.05); c.stroke();
    }
    let gone = 0;
    for (const b of this.bodies) {
      if (b.out) {
        if (b.leave > 0) { b.leave -= dt; } else {
          b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
          if (b.x < 0 || b.x > w) b.vx *= -0.7;
        }
        if (b.y > h + UNDER + 40 || b.s <= 0) { gone++; continue; }
        this.paint(b, b.leave > 0 ? 0.35 : 1, 0);
        continue;
      }
      if (b.wait > 0) { b.wait = Math.max(0, b.wait - dt); if (b.s > 0) this.paint(b, 1, 0); continue; }
      if (this.calm) { b.x = b.tx; b.y = b.ty; b.s = b.ts; }
      else {
        // A light spring: quick to arrive, with a small overshoot.
        b.vx += ((b.tx - b.x) * 130 - b.vx * 17) * dt; b.vy += ((b.ty - b.y) * 130 - b.vy * 17) * dt; b.vs += ((b.ts - b.s) * 190 - b.vs * 16) * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.s = Math.max(0, b.s + b.vs * dt);
      }
      let lift = 0;
      if (b.hop > 0) { b.hop += dt; const k = b.hop / 0.42; if (k >= 1) b.hop = 0; else lift = Math.sin(k * Math.PI) * Math.min(22, b.s * 0.34); }
      this.paint(b, 1, lift);
    }
    if (gone) this.bodies = this.bodies.filter((b) => !(b.out && (b.y > h + UNDER + 40 || b.s <= 0)));
    for (const s of this.sparks) {
      s.life -= dt; s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      c.globalAlpha = Math.max(0, Math.min(1, s.life * 2)); c.fillStyle = s.color;
      c.beginPath(); c.arc(s.x, s.y, s.size, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    this.raf = this.dead ? 0 : requestAnimationFrame(this.frame);
  };

  private paint(b: Body, alpha: number, lift: number) {
    const c = this.ctx, s = b.s;
    if (s < 1) return;
    if (alpha !== 1) c.globalAlpha = alpha;
    if (b.turn) { c.save(); c.translate(b.x, b.y); c.rotate(b.turn); c.drawImage(this.sprite(b.face, s), -s / 2, -s / 2, s, s); c.restore(); }
    else c.drawImage(this.sprite(b.face, s), b.x - s / 2, b.y - s / 2 - lift, s, s);
    if (alpha !== 1) c.globalAlpha = 1;
    if (b.label && !b.wait) { c.fillStyle = "#11182a"; c.font = "600 13px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "top"; c.fillText(b.label, b.x, b.y + s / 2 + 1); }
  }
}
