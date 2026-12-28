/** The dots. One canvas, one dot per page; it only knows where dots go, never the rules. */
type Dot = {
  x: number; y: number; r: number; a: number;
  fx: number; fy: number; fr: number; tx: number; ty: number; tr: number;
  start: number; span: number;
  fall: number; vx: number; dim: number; alive: boolean; seed: number;
};
/** How far the canvas continues above and below the space the dots live in. Matches one.css. */
const OVER = 140, UNDER = 180;
type Ring = { t: number };

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export class Field {
  private dots: Dot[] = [];
  private raf = 0;
  private w = 1;
  private h = 1;
  private ctx: CanvasRenderingContext2D;
  private watch: ResizeObserver;
  private layout: () => void = () => {};
  private target = -1;
  private showMine = false;
  private rings: Ring[] = [];
  private line = false;
  private still: boolean;
  private bottom = 0;

  constructor(private el: HTMLCanvasElement) {
    this.ctx = el.getContext("2d")!;
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.watch = new ResizeObserver(() => { this.size(); this.layout(); this.settle(); this.wake(); });
    this.watch.observe(el);
    this.size();
  }
  destroy() { cancelAnimationFrame(this.raf); this.raf = -1; this.watch.disconnect(); }

  private size() {
    const d = Math.min(2.5, devicePixelRatio || 1);
    this.w = this.el.clientWidth || 1;     // The canvas reaches down behind the card, so falling pages are never cut off in mid-air.
    this.bottom = Math.max(1, this.el.clientHeight - OVER);
    this.h = Math.max(1, this.bottom - UNDER);
    this.el.width = this.w * d; this.el.height = (this.bottom + OVER) * d;
    this.ctx.setTransform(d, 0, 0, d, 0, OVER * d);
  }
  private settle() { for (const d of this.dots) { d.start = -1e9; } }
  private go(d: Dot, x: number, y: number, r: number, delay: number, span: number) {
    if (this.still) { delay = 0; span = 1; }
    d.fx = d.x; d.fy = d.y; d.fr = d.r; d.tx = x; d.ty = y; d.tr = r;
    d.start = performance.now() + delay; d.span = span;
  }

  load(count: number, target: number, climb: number[] | null) {
    this.target = target;
    this.showMine = climb !== null;
    this.line = climb !== null;
    this.rings = [];
    this.dots = Array.from({ length: count }, (_, i) => {
      const seed = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
      return { x: seed * this.w, y: -20 - seed * 60, r: 0, a: 1, fx: 0, fy: 0, fr: 0, tx: 0, ty: 0, tr: 0, start: 0, span: 1, fall: 0, vx: (seed - 0.5) * 90, dim: 0, alive: true, seed };
    });
    if (climb) this.climb(climb, 0); else this.keep(this.dots.map((_, i) => i), 0);
    const now = performance.now();
    this.dots.forEach((d, i) => {
      d.x = d.fx = d.tx; d.y = d.fy = d.ty + 26; d.fr = d.r = 0;
      d.start = this.still ? now : now + (i / count) * 420; d.span = this.still ? 1 : 480;
    });
    this.wake();
  }

  /** Everything not in `ids` falls; the rest spread out into the space. */
  keep(ids: number[], delay = 360) {
    const stay = new Set(ids), now = performance.now();
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      if (d.alive && !stay.has(i)) {
        d.alive = false; d.dim = now;
        d.fall = now + delay * (0.85 + 0.15 * d.seed) + (d.x / this.w) * 260 + d.seed * 90;
      }
    }
    this.layout = () => {
      const n = ids.length, { w, h } = this;
      if (n <= 4) {
        const gap = Math.min(64, w / 5), y = n === 1 ? h * 0.42 : 26, r = n === 1 ? Math.min(34, h * 0.14) : 9;
        ids.forEach((id, i) => this.go(this.dots[id], w / 2 + (i - (n - 1) / 2) * gap, y, r, delay + 420, 620));
        return;
      }
      const pad = 10, W = w - pad * 2, H = h - 14;
      let cols = Math.max(1, Math.round(Math.sqrt((n * W) / H)));
      cols = Math.min(cols, n);
      const cell = Math.min(W / cols, H / Math.ceil(n / cols), 46), rows = Math.ceil(n / cols);
      const x0 = (w - cell * cols) / 2, y0 = (h - cell * rows) / 2;
      ids.forEach((id, i) => {
        const row = Math.floor(i / cols), col = i % cols, short = row === rows - 1 ? (cols * rows - n) * cell * 0.5 : 0;
        this.go(this.dots[id], x0 + (col + 0.5) * cell + short, y0 + (row + 0.5) * cell, Math.min(11, cell * 0.33), delay + 380 + this.dots[id].seed * 160, 620);
      });
    };
    this.layout();
    this.wake();
  }

  /** No page falls. Height is the page's score. */
  climb(scores: number[], delay = 160) {
    const top = Math.max(...scores), low = Math.min(...scores);
    this.layout = () => {
      this.dots.forEach((d, i) => {
        const mine = i === this.target, k = (scores[i] - low) / (top - low || 1);
        const x = mine ? this.w / 2 : 10 + ((i * 0.61803398875) % 1) * (this.w - 20);
        this.go(d, x, this.h - 18 - k * (this.h - 44), mine ? 10 : 2.6, delay + (mine ? 260 : d.seed * 200), mine ? 900 : 700);
      });
    };
    this.layout();
    this.wake();
  }

  win(delay = 0) {
    this.showMine = true;
    const now = performance.now() + delay;
    this.rings = this.still ? [] : [0, 170, 340, 700].map((t) => ({ t: now + t }));
    this.wake();
  }

  private wake() { if (this.raf === 0) this.raf = requestAnimationFrame(this.draw); }

  private draw = (now: number) => {
    const { ctx: c, w, h } = this;
    c.clearRect(0, -OVER, w, this.bottom + OVER);
    let busy = false;
    const mine = this.dots[this.target];
    const hue = (y: number) => 17 + 26 * clamp(y / h);
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      if (d.fall && now > d.fall + 1300) continue;
      const k = clamp((now - d.start) / d.span), e = ease(k);
      if (k < 1) busy = true;
      if (!d.fall) { d.x = d.fx + (d.tx - d.fx) * e; d.y = d.fy + (d.ty - d.fy) * e; d.r = d.fr + (d.tr - d.fr) * e; }
      if (i === this.target && this.showMine) continue;
      let x = d.x, y = d.y, light = 62, alpha = 1, sat = 100;
      if (d.fall) {
        busy = true;
        const out = clamp((now - d.dim) / 220);
        sat = 100 - 72 * out; light = 62 - 22 * out;
        const f = Math.max(0, (now - d.fall) / 1000);
        if (this.still) { if (now > d.dim + 200) continue; } else { x += d.vx * f; y += -60 * f + 1100 * f * f; }
        if (y > this.bottom + 20) continue;
      } else if (this.line && mine && d.y > mine.y) { alpha = 0.34; }
      c.fillStyle = `hsla(${hue(y)} ${sat}% ${light}% / ${alpha})`;
      c.beginPath(); c.arc(x, y, Math.max(0, d.r), 0, 7); c.fill();
    }
    if (mine && this.showMine) {
      if (this.line) {
        c.strokeStyle = "#ffc94a88"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(0, mine.y); c.lineTo(w, mine.y); c.stroke();
      }
      for (const ring of this.rings) {
        const k = (now - ring.t) / 1100;
        if (k < 1) busy = true;
        if (k <= 0 || k >= 1) continue;
        c.strokeStyle = `rgba(255,201,74,${(1 - k) * 0.8})`; c.lineWidth = 5 * (1 - k) + 1;
        c.beginPath(); c.arc(mine.x, mine.y, mine.r + (1 - (1 - k) ** 3) * Math.max(w, h) * 0.42, 0, 7); c.stroke();
      }
      const glow = c.createRadialGradient(mine.x, mine.y, mine.r * 0.5, mine.x, mine.y, mine.r * 2.6);
      glow.addColorStop(0, "#ffc94a66"); glow.addColorStop(1, "#ffc94a00");
      c.fillStyle = glow; c.beginPath(); c.arc(mine.x, mine.y, mine.r * 2.6, 0, 7); c.fill();
      c.fillStyle = "#ffc94a"; c.beginPath(); c.arc(mine.x, mine.y, mine.r, 0, 7); c.fill();
    }
    this.raf = busy ? requestAnimationFrame(this.draw) : 0;
  };
}
