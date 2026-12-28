import { ImageResponse } from "next/og";

export const alt = "Down to One: a thousand orange dots with one glowing among them, above the sentence The old keeper fed a stray cat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const dots = Array.from({ length: 40 * 11 }, (_, i) => ({ x: 20 + (i % 40) * 30, y: 22 + Math.floor(i / 40) * 30, hue: 17 + Math.floor(i / 40) * 2.6 }));
  // Drawn last, so its dark halo covers the dots around it.
  const mine = dots.splice(40 * 5 + 30, 1)[0];
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", background: "#11182a", color: "#fbf6ec", position: "relative" }}>
      {dots.map((d, i) => <div key={i} style={{ position: "absolute", left: d.x, top: d.y, width: 14, height: 14, borderRadius: 99, background: `hsl(${d.hue}, 100%, 62%)` }} />)}
      <div style={{ position: "absolute", left: mine.x - 22, top: mine.y - 22, width: 58, height: 58, borderRadius: 99, background: "#ffc94a", boxShadow: "0 0 0 26px #11182a" }} />
      <div style={{ display: "flex", flexDirection: "column", background: "#fbf6ec", color: "#11182a", padding: "38px 60px 44px" }}>
        <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>Down to One</div>
        <div style={{ fontSize: 40, marginTop: 14 }}>A thousand pages. Find yours in the fewest taps.</div>
      </div>
    </div>,
    size,
  );
}
