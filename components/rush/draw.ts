/** Everything Lost & Found puts on the canvas, drawn from plain shapes. */
import type { Item } from "@/lib/rush/sim";

export const INK = "#1d2440";
export const TAPE = ["#ffc531", "#f2503f", "#3b82f6", "#22a565"];
type C = CanvasRenderingContext2D;

const fill = (c: C, colour: string, stroke = true) => { c.fillStyle = colour; c.fill(); if (stroke) c.stroke(); };
const ball = (c: C, x: number, y: number, rx: number, ry: number, colour: string, stroke = true) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); fill(c, colour, stroke); };
const slab = (c: C, x: number, y: number, w: number, h: number, r: number, colour: string, stroke = true) => { c.beginPath(); c.roundRect(x, y, w, h, r); fill(c, colour, stroke); };
const shape = (c: C, d: string, colour: string, stroke = true) => { const p = new Path2D(d); c.fillStyle = colour; c.fill(p); if (stroke) c.stroke(p); };
const line = (c: C, d: string) => c.stroke(new Path2D(d));

/** Each thing sits in a 100 by 100 square around the origin. */
const THINGS: ((c: C) => void)[] = [
  (c) => { shape(c, "M-40 6Q-46 40-6 40H12Q42 38 42 4 26 18 8 4 14-8 12-16A22 22 0 1 0-30-10Q-24 0-28 4Q-36 8-40 6Z", "#ffd23f"); shape(c, "M-32-16L-50-8-30-4Z", "#ff8a1f"); ball(c, -16, -20, 3.5, 3.5, INK, false); line(c, "M0 18Q16 26 26 14"); },
  (c) => { shape(c, "M-8-6L38 40 28 48 20 40 12 44 4 36 8 28-18 4Z", "#ffc531"); ball(c, -20, -18, 26, 26, "#ffc531"); ball(c, -24, -22, 9, 9, "#fff6da"); },
  (c) => { ball(c, 0, 34, 10, 9, "#c98300"); shape(c, "M-40 30Q-28 20-28-6A28 28 0 0 1 28-6Q28 20 40 30Z", "#ffc531"); slab(c, -6, -46, 12, 14, 5, "#ffc531"); line(c, "M-14-8Q-14-20-4-24"); },
  (c) => { shape(c, "M0-18Q-20-34-36-16-48 6-26 34-12 48 0 38 12 48 26 34 48 6 36-16 20-34 0-18Z", "#f2503f"); line(c, "M0-18Q0-34 6-44"); shape(c, "M6-34Q18-50 34-42 26-26 6-34Z", "#3fb56b"); },
  (c) => { shape(c, "M-16 6H16L20 38Q0 48-20 38Z", "#fff3df"); shape(c, "M-46 8Q-44-40 0-40T46 8Q0 20-46 8Z", "#f2503f"); for (const [x, y, r] of [[-20, -10, 7], [6, -24, 8], [24, -4, 6]]) ball(c, x, y, r, r, "#fff", false); },
  (c) => { line(c, "M0-40V32Q0 44 12 42 20 40 18 30"); shape(c, "M-46 2Q-42-40 0-40T46 2Q34-8 24 2 12-8 0 2-12-8-24 2-34-8-46 2Z", "#f2503f"); line(c, "M0-40Q-20-24-24 2M0-40Q20-24 24 2"); },
  (c) => { shape(c, "M18 0L46-24V24Z", "#2563eb"); ball(c, -8, 0, 36, 25, "#4f97ff"); ball(c, -26, -6, 4, 4, INK, false); line(c, "M-10-16Q0 0-10 16"); },
  (c) => { c.beginPath(); c.ellipse(28, 4, 16, 16, 0, 0, 7); c.save(); c.lineWidth += 9; c.stroke(); c.strokeStyle = "#3b82f6"; c.lineWidth -= 9; c.stroke(); c.restore(); shape(c, "M-36-26H28V22Q28 38 12 38H-20Q-36 38-36 22Z", "#3b82f6"); ball(c, -4, -26, 32, 8, "#7a4a2b"); },
  (c) => { shape(c, "M-22-44H14V2Q34 10 38 26 36 44 14 42-22 40-22 14Z", "#4f97ff"); slab(c, -26, -46, 44, 16, 6, "#fff"); shape(c, "M38 26Q36 44 14 42 14 26 38 26Z", "#fff"); },
  (c) => { slab(c, -14, -44, 28, 66, 14, "#33b56e"); shape(c, "M-14 6H-26Q-38 6-38-6V-16Q-32-24-26-16V-6H-14ZM14-4H26V-16Q32-24 38-16V-4Q38 8 26 8H14Z", "#33b56e"); shape(c, "M-26 18H26L20 46H-20Z", "#e07a3f"); line(c, "M0-30V-22M0-10V-2"); },
  (c) => { ball(c, 0, 12, 42, 32, "#3fc27a"); ball(c, -20, -22, 15, 15, "#3fc27a"); ball(c, 20, -22, 15, 15, "#3fc27a"); ball(c, -20, -23, 6, 6, INK, false); ball(c, 20, -23, 6, 6, INK, false); line(c, "M-20 14Q0 32 20 14"); },
  (c) => { ball(c, 0, 24, 48, 13, "#1f8f56"); shape(c, "M-28 22V-14Q-28-34 0-34T28-14V22Q0 32-28 22Z", "#2fae6c"); shape(c, "M-28 6Q0 16 28 6V18Q0 28-28 18Z", "#ffd23f"); },
];

const stamps = new Map<string, HTMLCanvasElement>();
/** Drawing a thing once and stamping it afterwards keeps old phones smooth. */
export function thing(c: C, item: Item, x: number, y: number, size: number, { gold = false, blur = false, turn = 0, alpha = 1 } = {}) {
  if (size <= 1) return;
  const key = `${item}${gold ? "g" : ""}${blur ? "b" : ""}`;
  let s = stamps.get(key);
  if (!s) {
    s = document.createElement("canvas"); s.width = s.height = 280;
    const k = s.getContext("2d")!;
    k.translate(140, 140); k.scale(2.3, 2.3); k.lineWidth = 6; k.lineJoin = k.lineCap = "round"; k.strokeStyle = INK;
    if (gold) { k.shadowColor = "#ffb800"; k.shadowBlur = 26; }
    THINGS[item](k);
    if (gold) { k.shadowBlur = 0; k.globalCompositeOperation = "source-atop"; k.fillStyle = "#ffcf33b0"; k.fillRect(-70, -70, 140, 140); }
    if (blur) {
      // What a mumbler says: small, then blown up again, so only a rough shape is left.
      const tiny = document.createElement("canvas"); tiny.width = tiny.height = 9;
      const t = tiny.getContext("2d")!; t.drawImage(s, 0, 0, 9, 9);
      k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, 280, 280); k.imageSmoothingEnabled = true; k.drawImage(tiny, 0, 0, 280, 280);
    }
    stamps.set(key, s);
  }
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); if (turn) c.rotate(turn);
  c.drawImage(s, -size * 0.62, -size * 0.62, size * 1.24, size * 1.24); c.restore();
}

export interface BoxLook { open: number; squash: number; shake: number; label: Item | null; tape: string | null; shine: boolean; dim: number; item: Item; gold: boolean; full: boolean; pop: number }

export function box(c: C, x: number, y: number, s: number, b: BoxLook, time: number) {
  c.save();
  c.translate(x + s / 2 + Math.sin(b.shake * 24) * b.shake * 7, y + s);
  c.scale(1 + b.squash * 0.12, 1 - b.squash * 0.16);
  const w = s, h = s * 0.8, o = Math.max(0, b.open);
  c.lineWidth = Math.max(2.5, s * 0.032); c.strokeStyle = INK; c.lineJoin = "round";
  // inside
  slab(c, -w / 2, -h, w, h, s * 0.08, "#7a4a24");
  if (b.full && o > 0.02) {
    const lift = -h * 0.55 - b.pop * h * 0.42;
    thing(c, b.item, 0, lift, s * 0.66 * Math.min(1, 0.35 + b.pop * 0.7), { gold: b.gold });
  }
  // front
  const front = h * (1 - 0.42 * Math.min(1, o));
  slab(c, -w / 2, -front, w, front, s * 0.08, "#e3a860");
  c.fillStyle = "#c98a42"; c.fillRect(-w * 0.45, -h * 0.13, w * 0.9, h * 0.05);
  if (b.tape) { c.fillStyle = b.tape; c.fillRect(-w * 0.09, -front + c.lineWidth / 2, w * 0.18, front - c.lineWidth); }
  if (o < 0.5) {
    if (b.label !== null) {
      const k = s * 0.56;
      c.save(); c.lineWidth *= 0.7; c.rotate(-0.03); slab(c, -k / 2, -h * 0.86, k, k, s * 0.06, "#fff"); c.restore();
      thing(c, b.label, 0, -h * 0.86 + k / 2, k * 0.8);
    } else if (!b.tape) { c.fillStyle = "#c98a42"; c.font = `400 ${s * 0.36}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 0, -h * 0.46); }
  }
  // lid: two flaps that swing up and out
  c.fillStyle = "#f0bd7a";
  for (const side of [-1, 1]) {
    c.save(); c.translate((side * w) / 2, -h); c.rotate(side * Math.min(1.1, o) * 2.1);
    c.beginPath(); c.roundRect(side < 0 ? 0 : -w / 2, -s * 0.05, w / 2, s * 0.13, s * 0.03); c.fill(); c.stroke(); c.restore();
  }
  if (b.shine && o < 0.5) star(c, w * 0.32, -h * 0.92, s * (0.13 + 0.03 * Math.sin(time * 6)), "#ffe34d", time);
  if (b.dim) { c.globalAlpha = b.dim; slab(c, -w / 2, -h, w, h, s * 0.08, INK, false); }
  c.restore();
}

export function star(c: C, x: number, y: number, r: number, colour: string, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn); c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.42 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = colour; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.restore();
}

const COATS = ["#ff7a59", "#5b8cff", "#ffb52e", "#3fbf8f", "#b57bff", "#ff6fa5"];
const SKINS = ["#ffd9b8", "#c98a5b", "#8a5a3b", "#f3c49b"];

/** mood runs from 1, calm, to 0, about to leave. */
export function person(c: C, id: number, x: number, y: number, s: number, mood: number, state: "wait" | "happy" | "gone", t: number) {
  const coat = COATS[id % COATS.length], skin = SKINS[(id * 7) % SKINS.length], look = id % 4;
  c.save(); c.translate(x, y); c.lineWidth = Math.max(2.5, s * 0.035); c.strokeStyle = INK; c.lineJoin = c.lineCap = "round";
  c.rotate(state === "wait" && mood < 0.3 ? Math.sin(t * 26) * 0.035 : Math.sin(t * 2.4 + id) * 0.02);
  shape(c, `M${-s * 0.42} ${s * 0.06}Q${-s * 0.42} ${-s * 0.42} 0 ${-s * 0.42}T${s * 0.42} ${s * 0.06}Z`, coat);
  if (state === "happy") { for (const k of [-1, 1]) { c.save(); c.lineWidth = s * 0.15; c.strokeStyle = INK; c.beginPath(); c.moveTo(k * s * 0.3, -s * 0.26); c.lineTo(k * s * 0.46, -s * 0.72); c.stroke(); c.lineWidth = s * 0.09; c.strokeStyle = coat; c.stroke(); c.restore(); } }
  const hy = -s * 0.64;
  if (look === 1) ball(c, 0, hy - s * 0.02, s * 0.33, s * 0.33, "#4b2f1f");
  ball(c, 0, hy, s * 0.27, s * 0.27, state === "gone" || (state === "wait" && mood < 0.25) ? "#ff8f7a" : skin);
  if (look === 0) { shape(c, `M${-s * 0.27} ${hy - s * 0.08}Q${-s * 0.22} ${hy - s * 0.36} 0 ${hy - s * 0.36}T${s * 0.27} ${hy - s * 0.08}Z`, "#2f3c6e"); slab(c, -s * 0.32, hy - s * 0.12, s * 0.64, s * 0.08, s * 0.04, "#ffc531"); }
  if (look === 2) { shape(c, `M${-s * 0.28} ${hy - s * 0.06}Q${-s * 0.24} ${hy - s * 0.34} 0 ${hy - s * 0.32}T${s * 0.28} ${hy - s * 0.06}Q0 ${hy - s * 0.2} ${-s * 0.28} ${hy - s * 0.06}Z`, "#e8a13a"); }
  if (look === 3) { shape(c, `M${-s * 0.26} ${hy - s * 0.1}Q${-s * 0.2} ${hy - s * 0.34} 0 ${hy - s * 0.34}T${s * 0.26} ${hy - s * 0.1}Z`, "#f2503f"); ball(c, 0, hy - s * 0.37, s * 0.07, s * 0.07, "#fff"); }
  c.fillStyle = INK;
  const e = s * 0.034;
  for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * s * 0.1, hy + s * 0.01, e, state === "happy" ? e * 0.4 : e * 1.25, 0, 0, 7); c.fill(); }
  if (state === "gone" || (state === "wait" && mood < 0.35)) { c.beginPath(); c.moveTo(-s * 0.16, hy - s * 0.09); c.lineTo(-s * 0.06, hy - s * 0.05); c.moveTo(s * 0.16, hy - s * 0.09); c.lineTo(s * 0.06, hy - s * 0.05); c.stroke(); }
  const bend = state === "happy" ? 0.11 : state === "gone" ? -0.08 : (mood - 0.42) * 0.14;
  c.beginPath(); c.moveTo(-s * 0.09, hy + s * 0.13 - (bend < 0 ? bend * -s * 0.3 : 0)); c.quadraticCurveTo(0, hy + s * (0.13 + bend), s * 0.09, hy + s * 0.13); c.stroke();
  c.restore();
}

export const FONT = '"Paytone One", "Arial Rounded MT Bold", system-ui, sans-serif';
export function words(c: C, text: string, x: number, y: number, size: number, colour: string, outline = 0, align: CanvasTextAlign = "center") {
  c.font = `400 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = "middle";
  if (outline) { c.lineJoin = "round"; c.lineWidth = outline; c.strokeStyle = INK; c.strokeText(text, x, y); }
  c.fillStyle = colour; c.fillText(text, x, y);
}
