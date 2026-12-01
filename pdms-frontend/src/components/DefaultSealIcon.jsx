import defaultSealImg from "./theme/default-seal.svg";
import defaultSealMutedImg from "./theme/default-seal-muted.svg";

function buildScallopPath(cx = 50, cy = 50, rMid = 40.5, amp = 4.3, lobes = 8, steps = 32) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const theta = -Math.PI / 2 + (i / steps) * Math.PI * 2;
    const r = rMid + amp * Math.cos(lobes * (theta + Math.PI / 2));
    pts.push([cx + Math.cos(theta) * r, cy + Math.sin(theta) * r]);
  }

  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < steps; i++) {
    const p0 = pts[(i - 1 + steps) % steps];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % steps];
    const p3 = pts[(i + 2) % steps];

    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return `${d} Z`;
}

const SCALLOP_SEAL_PATH = buildScallopPath();

/**
 * 8-lobed verified seal checkmark badge backed by ./theme/default-seal.svg
 * and ./theme/default-seal-muted.svg.
 */
export default function DefaultSealIcon({
  size = 22,
  fill = "currentColor",
  checkColor = "#FFFFFF",
  className = "",
}) {
  if (checkColor.toLowerCase() === "#ffffff") {
    if (fill.toLowerCase() === "#15803d") {
      return (
        <img
          className={`default-seal-icon ${className}`.trim()}
          src={defaultSealImg}
          width={size}
          height={size}
          alt=""
          aria-hidden="true"
        />
      );
    }
    if (fill === "currentColor" || fill.toLowerCase() === "#64748b") {
      return (
        <img
          className={`default-seal-icon ${className}`.trim()}
          src={defaultSealMutedImg}
          width={size}
          height={size}
          alt=""
          aria-hidden="true"
        />
      );
    }
  }

  return (
    <svg
      className={`default-seal-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <path d={SCALLOP_SEAL_PATH} fill={fill} />
      <path
        d="M 35 51.5 L 44.5 61.5 L 66 39"
        fill="none"
        stroke={checkColor}
        strokeWidth="10.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
