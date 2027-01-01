"use client";

/** Draws a face like a sticker, with a white rim so that it stands out on top of others, in another colour if asked. */
const FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
/** Colour, and how much lighter the face gets first: yellow on something dark would be brown. */
export const TINT: [string, number][] = [["#ff2d3c", 0], ["#1668ff", 0.05], ["#ffc800", 0.55], ["#0faa4b", 0.1]];
const done = new Map<string, HTMLCanvasElement>();
const blank = (px: number) => { const c = document.createElement("canvas"); c.width = c.height = px; return c; };

export function sticker(face: string, px: number, tint?: number): HTMLCanvasElement {
  const key = `${face}${tint ?? ""}:${px}`, had = done.get(key);
  if (had) return had;
  const rim = px / 24, ink = blank(px), a = ink.getContext("2d")!;
  a.font = `${px * 0.7}px ${FONT}`; a.textAlign = "center"; a.textBaseline = "alphabetic";
  const m = a.measureText(face), y = px / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  a.fillText(face, px / 2, y);
  if (tint !== undefined) {
    const [color, light] = TINT[tint], shape = blank(px);
    shape.getContext("2d")!.drawImage(ink, 0, 0);
    if (light) { a.globalCompositeOperation = "screen"; a.fillStyle = `rgba(255,255,255,${light})`; a.fillRect(0, 0, px, px); }
    a.globalCompositeOperation = "color"; a.fillStyle = color; a.fillRect(0, 0, px, px);
    a.globalCompositeOperation = "destination-in"; a.drawImage(shape, 0, 0);
  }
  const white = blank(px), b = white.getContext("2d")!;
  b.drawImage(ink, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = "#fff"; b.fillRect(0, 0, px, px);
  const c = blank(px), x = c.getContext("2d")!;
  x.globalAlpha = 0.16; x.filter = "brightness(0)"; x.drawImage(white, 0, px / 21); x.filter = "none"; x.globalAlpha = 1;
  for (let i = 0; i < 20; i++) x.drawImage(white, Math.cos((i / 20) * 6.283) * rim, Math.sin((i / 20) * 6.283) * rim);
  x.drawImage(ink, 0, 0);
  done.set(key, c);
  return c;
}
