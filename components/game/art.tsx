import type { Cargo } from "@/lib/game/levels";

/**
 * The train. The engine leads on the left and every wagon shares its baseline
 * (rail at y = 124) and its light, which comes from the upper left. Colours come
 * from CSS custom properties, so one drawing serves day, night and "not earned yet".
 */

const Wheel = ({ x, r = 13, y = 124 }: { x: number; r?: number; y?: number }) => (
  <g className="g-wheel">
    <circle cx={x} cy={y - r} r={r} fill="var(--g-iron)" />
    <circle cx={x} cy={y - r} r={r * 0.62} fill="none" stroke="var(--g-steel)" strokeWidth={r * 0.2} />
    <path d={`M${x} ${y - r * 1.6}V${y - r * 0.4}M${x - r * 0.6} ${y - r}H${x + r * 0.6}`} stroke="var(--g-steel)" strokeWidth={r * 0.16} />
    <circle cx={x} cy={y - r} r={r * 0.2} fill="var(--g-brass)" />
  </g>
);

export function EngineArt() {
  return (
    <g>
      <path d="M168 98h24" stroke="var(--g-iron)" strokeWidth="6" />
      {/* cowcatcher and frame */}
      <path d="M22 100h146v10H34L8 122z" fill="var(--g-iron)" />
      {/* boiler */}
      <path d="M34 52h84v48H34a10 24 0 0 1 0-48z" fill="var(--body)" />
      <path d="M26 84h92v16H34q-6-3-8-16z" fill="#000" opacity=".18" />
      <path d="M36 57h80" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />
      <path d="M58 52v48M88 52v48" stroke="var(--g-brass)" strokeWidth="5" />
      <ellipse cx="33" cy="76" rx="8" ry="21" fill="var(--g-iron)" />
      <circle cx="27" cy="66" r="8" fill="var(--g-brass)" />
      <circle cx="25" cy="64" r="4" fill="#fff" />
      {/* chimney and dome */}
      <path d="M44 53l-4-27h22l-4 27z" fill="var(--g-iron)" />
      <path d="M34 26q2-10 8-10h18q6 0 8 10z" fill="var(--g-iron)" />
      <path d="M71 53q0-17 13-17t13 17z" fill="var(--g-brass)" />
      {/* cab */}
      <path d="M112 34h52v66h-52z" fill="var(--body)" />
      <path d="M150 34h14v66h-14z" fill="#000" opacity=".16" />
      <path d="M104 34q2-11 10-11h50q9 0 12 11z" fill="var(--g-iron)" />
      <rect x="121" y="45" width="30" height="24" rx="4" fill="var(--g-glass)" />
      <path d="M125 65l12-16" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
      <Wheel x={52} r={12} /><Wheel x={84} r={17} /><Wheel x={128} r={17} />
      <path d="M50 111h82" stroke="var(--g-steel)" strokeWidth="5" strokeLinecap="round" className="g-rod" />
    </g>
  );
}

/** What stands on each flat wagon. Drawn in a 120 × 84 space above the deck. */
function CargoArt({ cargo }: { cargo: Cargo }) {
  switch (cargo) {
    case "blade":
      return (
        <g>
          <path d="M16 30h88v54H16z" fill="var(--body)" /><path d="M16 68h88v16H16z" fill="#000" opacity=".16" />
          <circle cx="60" cy="34" r="29" fill="var(--g-steel)" />
          <path d={Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${(60 + 26 * Math.cos(a)).toFixed(1)} ${(34 + 26 * Math.sin(a)).toFixed(1)}L${(60 + 35 * Math.cos(a + 0.12)).toFixed(1)} ${(34 + 35 * Math.sin(a + 0.12)).toFixed(1)}L${(60 + 27 * Math.cos(a + 0.4)).toFixed(1)} ${(34 + 27 * Math.sin(a + 0.4)).toFixed(1)}z`; }).join("")} fill="var(--g-steel)" />
          <circle cx="60" cy="34" r="8" fill="var(--g-iron)" />
          <path d="M8 48h104v14H8z" fill="var(--g-iron)" />
        </g>
      );
    case "drawers":
      return (
        <g>
          <path d="M10 8h100v76H10z" fill="var(--body)" /><path d="M96 8h14v76H96z" fill="#000" opacity=".16" />
          {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => (
            <g key={`${r}${c}`}>
              <rect x={17 + c * 30} y={14 + r * 23} width="25" height="18" rx="2" fill="#fff" opacity={r === 1 && c === 1 ? 1 : 0.86} />
              <circle cx={29.5 + c * 30} cy={26 + r * 23} r="2.6" fill="var(--g-iron)" />
            </g>
          )))}
        </g>
      );
    case "switch":
      return (
        <g>
          <path d="M8 58h104v26H8z" fill="var(--body)" /><path d="M8 72h104v12H8z" fill="#000" opacity=".16" />
          <path d="M20 58V30q0-10 18-10t22 19 22 19h18M20 58q0-8 10-8h70" stroke="var(--g-steel)" strokeWidth="6" fill="none" />
          <path d="M84 50L96 12" stroke="var(--g-iron)" strokeWidth="6" strokeLinecap="round" /><circle cx="96" cy="11" r="8" fill="var(--g-brass)" />
        </g>
      );
    case "scales":
      return (
        <g>
          <path d="M8 66h104v18H8z" fill="var(--body)" /><path d="M8 76h104v8H8z" fill="#000" opacity=".16" />
          <path d="M60 66V12" stroke="var(--g-iron)" strokeWidth="6" /><path d="M24 26l72-14" stroke="var(--g-iron)" strokeWidth="5" strokeLinecap="round" />
          <path d="M24 26L12 48h24zM96 12L84 34h24z" fill="none" stroke="var(--g-steel)" strokeWidth="2.5" />
          <path d="M9 48h30q-2 11-15 11T9 48zM81 34h30q-2 11-15 11T81 34z" fill="var(--g-brass)" />
          <circle cx="24" cy="42" r="6" fill="var(--g-iron)" /><circle cx="60" cy="13" r="6" fill="var(--g-brass)" />
        </g>
      );
    case "star":
      return (
        <g>
          <path d="M12 34h96v50H12z" fill="var(--body)" /><path d="M12 68h96v16H12z" fill="#000" opacity=".16" />
          <path d="M6 34L60 8l54 26z" fill="var(--g-iron)" />
          <path d="M60 36l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="var(--g-brass)" />
          <path d="M24 44v34M96 44v34" stroke="#fff" strokeWidth="7" opacity=".85" />
        </g>
      );
    case "clock":
      return (
        <g>
          <path d="M4 84l14-46q3-8 12-8h70q10 0 10 10v44z" fill="var(--body)" /><path d="M8 72h102v12H4z" fill="#000" opacity=".16" />
          <circle cx="66" cy="42" r="28" fill="#fff" /><circle cx="66" cy="42" r="28" fill="none" stroke="var(--g-iron)" strokeWidth="6" />
          <path d="M66 42V24M66 42l13 8" stroke="var(--g-iron)" strokeWidth="5" strokeLinecap="round" /><circle cx="66" cy="42" r="4" fill="var(--g-brass)" />
        </g>
      );
    case "brush":
      return (
        <g>
          <path d="M8 62h104v22H8z" fill="var(--body)" /><path d="M8 74h104v10H8z" fill="#000" opacity=".16" />
          <path d="M22 62V20M88 62V20" stroke="var(--g-iron)" strokeWidth="6" />
          <rect x="12" y="12" width="86" height="34" rx="4" fill="#fff" />
          <path d="M22 30q6-12 12 0t12 0 12 0" stroke="var(--g-iron)" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M106 6L80 34" stroke="var(--g-brass)" strokeWidth="7" strokeLinecap="round" /><path d="M84 26l-14 14 14-2 6-6z" fill="var(--g-iron)" />
        </g>
      );
    case "tree":
      return (
        <g>
          <path d="M8 66h104v18H8z" fill="var(--body)" /><path d="M8 76h104v8H8z" fill="#000" opacity=".16" />
          <path d="M60 66V46M60 46L34 30M60 46l26-16M34 30L20 12M34 30l12-18M86 30L74 12M86 30l14-18" stroke="var(--g-iron)" strokeWidth="5" strokeLinecap="round" />
          {[[60, 46], [34, 30], [86, 30]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" fill="var(--g-steel)" />)}
          {[[20, 11], [46, 11], [74, 11], [100, 11]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="9" fill={i === 1 ? "var(--g-brass)" : "#fff"} />)}
        </g>
      );
    case "map":
      return (
        <g>
          <path d="M8 66h104v18H8z" fill="var(--body)" /><path d="M8 76h104v8H8z" fill="#000" opacity=".16" />
          <path d="M14 14l31-6 30 6 31-6v52l-31 6-30-6-31 6z" fill="#fff" /><path d="M45 8l30 6v52l-30-6z" fill="#000" opacity=".1" />
          <path d="M14 46q20-16 40-4t52-14" stroke="var(--g-glass)" strokeWidth="7" fill="none" />
          <rect x="52" y="18" width="32" height="26" fill="none" stroke="var(--g-iron)" strokeWidth="4" />
          <circle cx="67" cy="30" r="5" fill="var(--g-brass)" /><circle cx="28" cy="26" r="4" fill="var(--g-iron)" /><circle cx="94" cy="50" r="4" fill="var(--g-iron)" />
        </g>
      );
    case "crates":
      return (
        <g>
          {[[8, 46, 48], [60, 36, 50], [18, 12, 34]].map(([x, y, s]) => (
            <g key={x}>
              <rect x={x} y={y} width={s} height={x === 18 ? 34 : 84 - y} fill="var(--body)" /><path d={`M${x + s - 9} ${y}h9v${x === 18 ? 34 : 84 - y}h-9z`} fill="#000" opacity=".16" />
              <path d={`M${x + 4} ${y + 5}h${s - 8}`} stroke="#fff" strokeWidth="4" opacity=".5" /><rect x={x + s / 2 - 8} y={y + 13} width="16" height="11" rx="2" fill="#fff" />
            </g>
          ))}
        </g>
      );
    case "safe":
      return (
        <g>
          <rect x="16" y="6" width="88" height="78" rx="8" fill="var(--body)" /><path d="M90 6h6q8 0 8 8v62q0 8-8 8h-6z" fill="#000" opacity=".16" />
          <rect x="26" y="16" width="60" height="58" rx="4" fill="none" stroke="#fff" strokeWidth="3" opacity=".7" />
          <circle cx="56" cy="45" r="17" fill="var(--g-steel)" /><path d="M56 24v42M35 45h42" stroke="var(--g-iron)" strokeWidth="5" strokeLinecap="round" /><circle cx="56" cy="45" r="7" fill="var(--g-brass)" />
        </g>
      );
    case "twins":
      return (
        <g>
          {[8, 63].map((x) => (
            <g key={x}>
              <rect x={x} y="16" width="49" height="68" rx="5" fill="var(--body)" /><path d={`M${x + 38} 16h6q5 0 5 5v58q0 5-5 5h-6z`} fill="#000" opacity=".16" />
              <path d={`M${x - 3} 18q3-10 10-10h35q7 0 10 10z`} fill="var(--g-iron)" />
              <rect x={x + 9} y="28" width="26" height="20" rx="3" fill="var(--g-glass)" /><circle cx={x + 22} cy="64" r="7" fill="var(--g-brass)" />
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}

export function WagonArt({ cargo }: { cargo: Cargo }) {
  if (cargo === "engine") return <EngineArt />;
  return (
    <g>
      <path d="M-4 98h148" stroke="var(--g-iron)" strokeWidth="6" />
      <g transform="translate(10 8)"><CargoArt cargo={cargo} /></g>
      <path d="M6 90h128v13H6z" fill="var(--g-iron)" /><path d="M8 92h124" stroke="var(--g-steel)" strokeWidth="2" />
      <Wheel x={34} /><Wheel x={106} />
    </g>
  );
}

export const wagonWidth = (cargo: Cargo) => (cargo === "engine" ? 192 : 144);

export function WagonIcon({ cargo, className = "" }: { cargo: Cargo; className?: string }) {
  return (
    <svg viewBox={`-4 0 ${wagonWidth(cargo) + 4} 128`} className={className} aria-hidden="true">
      <WagonArt cargo={cargo} />
    </svg>
  );
}

export function StarRow({ stars, label = true }: { stars: number; label?: boolean }) {
  return (
    <span className="g-stars" role={label ? "img" : undefined} aria-label={label ? `${stars} of 3 stars` : undefined} aria-hidden={label ? undefined : true}>
      {[1, 2, 3].map((n) => (
        <svg key={n} viewBox="0 0 24 24" className={n <= stars ? "on" : ""}><path d="M12 2l3 6.6 7.2 .9-5.3 5 1.4 7.200L12 18.1 5.7 21.700l1.4-7.2-5.3-5 7.2-.9z" /></svg>
      ))}
    </span>
  );
}
