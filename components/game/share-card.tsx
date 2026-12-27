import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ActId, Cargo } from "@/lib/game/levels";
import { WagonArt, wagonWidth } from "./art";

export const CARD_SIZE = { width: 1200, height: 630 };

/** The drawings take their colours from CSS variables, which an image has to spell out. */
const INKS: Record<string, string> = {
  "var(--g-iron)": "#1c2947", "var(--g-steel)": "#c3cee3", "var(--g-brass)": "#ffc93c", "var(--g-glass)": "#a9e2ff",
};
const ACTS: Record<ActId, { ground: string; ink: string; body: string }> = {
  find: { ground: "#1b62d6", ink: "#fff", body: "#7fb8ff" },
  rank: { ground: "#d92f25", ink: "#fff", body: "#ff9d8c" },
  forgive: { ground: "#0f7a45", ink: "#fff", body: "#6fe0a3" },
  survive: { ground: "#ffc321", ink: "#14213d", body: "#fff3cc" },
};

async function wagonUri(cargo: Cargo, body: string) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  let art = renderToStaticMarkup(<WagonArt cargo={cargo} />).replaceAll("var(--body)", body);
  for (const [name, hex] of Object.entries(INKS)) art = art.replaceAll(name, hex);
  const w = wagonWidth(cargo) + 4;
  return { w, uri: `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 ${w} 126" width="${w * 3}" height="378">${art}</svg>`).toString("base64")}` };
}

/** The picture a link shows when someone shares a level. */
export async function shareCard({ act, title, line, cargo }: { act: ActId; title: string; line: string; cargo: Cargo[] }) {
  const font = await readFile(join(process.cwd(), "assets/PaytoneOne-Regular.ttf"));
  const { ground, ink, body } = ACTS[act];
  const wagons = await Promise.all(cargo.map((c) => wagonUri(c, body)));
  const height = cargo.length > 1 ? 210 : 300;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: ground, color: ink, fontFamily: "Paytone", padding: "56px 64px 0" }}>
        <div style={{ fontSize: 78, lineHeight: 1.05, display: "flex", maxWidth: 1060 }}>{title}</div>
        <div style={{ fontSize: 32, lineHeight: 1.35, marginTop: 18, display: "flex", maxWidth: 940, opacity: 0.92 }}>{line}</div>
        <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          {wagons.map(({ w, uri }, i) => <img key={i} src={uri} width={(w / 126) * height} height={height} />)}
          {cargo.length === 1 && <div style={{ display: "flex", fontSize: 28, marginLeft: "auto", marginBottom: 26 }}>The Search Engines Book</div>}
        </div>
        <div style={{ display: "flex", height: 12, background: ink, margin: "0 -64px 38px" }} />
      </div>
    ),
    { ...CARD_SIZE, fonts: [{ name: "Paytone", data: font, style: "normal", weight: 400 }] },
  );
}
