import { useId } from "react";
import deliveredStampImg from "./theme/delivered-stamp.svg";

function buildStarPoints(cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const angle = ((-90 + i * 36) * Math.PI) / 180;
    const radius = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(angle) * radius).toFixed(2)},${(cy + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return pts.join(" ");
}

/**
 * Circular rubber-stamp "DELIVERED" badge backed by local image ./theme/delivered-stamp.svg
 * for standard cards/timelines, with custom tint support for active filter pills.
 */
export default function DeliveredStampBadge({
  size = 64,
  color = "#15803d",
  bgFill = "#ffffff",
  className = "",
  label = "Delivered",
}) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const topArcId = `delivered-top-${uid}`;
  const bottomArcId = `delivered-bottom-${uid}`;

  if (color.toLowerCase() === "#15803d") {
    return (
      <img
        className={`delivered-stamp-badge ${className}`.trim()}
        src={deliveredStampImg}
        width={size}
        height={size}
        alt={label}
      />
    );
  }

  const stars = [
    [46, 41, 3.3, 1.4],
    [60, 37.8, 4.8, 2.0],
    [74, 41, 3.3, 1.4],
    [46, 79, 3.3, 1.4],
    [60, 82.2, 4.8, 2.0],
    [74, 79, 3.3, 1.4],
  ];

  return (
    <svg
      className={`delivered-stamp-badge ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
    >
      <defs>
        <path id={topArcId} d="M 22.6 60 A 37.4 37.4 0 0 1 97.4 60" />
        <path id={bottomArcId} d="M 14.6 60 A 45.4 45.4 0 0 0 105.4 60" />
      </defs>

      <g transform="rotate(-11 60 60)" fontFamily="'Arial Black', 'Helvetica Neue', Arial, sans-serif">
        <circle cx="60" cy="60" r="52" fill={bgFill} stroke={color} strokeWidth="2.4" />
        <circle cx="60" cy="60" r="49" fill="none" stroke={color} strokeWidth="1" />
        <circle cx="60" cy="60" r="33.5" fill="none" stroke={color} strokeWidth="1.5" />
        <circle cx="60" cy="60" r="31" fill="none" stroke={color} strokeWidth="0.9" />

        <text fill={color} fontSize="9.8" fontWeight="900" letterSpacing="1.6">
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            DELIVERED
          </textPath>
        </text>
        <text fill={color} fontSize="9.8" fontWeight="900" letterSpacing="1.9">
          <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
            DELIVERED
          </textPath>
        </text>

        {stars.map(([cx, cy, outerR, innerR], idx) => (
          <polygon key={idx} points={buildStarPoints(cx, cy, outerR, innerR)} fill={color} />
        ))}

        <rect x="2.5" y="45" width="115" height="30" rx="5.5" fill={bgFill} />
        <rect x="4" y="47" width="112" height="26" rx="4.5" fill={bgFill} stroke={color} strokeWidth="2.3" />
        <text
          x="60"
          y="60.5"
          fill={color}
          fontSize="15.5"
          fontWeight="900"
          letterSpacing="1.1"
          textAnchor="middle"
          dominantBaseline="central"
        >
          DELIVERED
        </text>
      </g>
    </svg>
  );
}
