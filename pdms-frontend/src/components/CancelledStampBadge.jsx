import { useId } from "react";
import cancelledStampImg from "./theme/cancelled-stamp.svg";

/**
 * Shared SVG artwork for the circular distressed "CANCELLED" rubber stamp
 * modeled after Pin 4609434319522982464 (used for inverted custom-color filter pills).
 */
export function CancelledStampArtwork({
  color = "#dc2626",
  distressed = true,
  transform = undefined,
}) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const topArcId = `cancelled-top-${uid}`;
  const bottomArcId = `cancelled-bottom-${uid}`;
  const bandMaskId = `cancelled-band-${uid}`;
  const grungeMaskId = `cancelled-grunge-${uid}`;

  return (
    <g transform={transform}>
      <defs>
        <path id={topArcId} d="M 23 60 A 37 37 0 0 1 97 60" />
        <path id={bottomArcId} d="M 15.5 60 A 44.5 44.5 0 0 0 104.5 60" />
        <mask id={bandMaskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width="140" height="140">
          <rect x="-10" y="-10" width="140" height="140" fill="white" />
          <rect x="-10" y="44" width="140" height="32" fill="black" />
        </mask>
        <mask id={grungeMaskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width="140" height="140">
          <rect x="-10" y="-10" width="140" height="140" fill="white" />
          <g stroke="black" strokeLinecap="round" opacity="0.88">
            <line x1="8" y1="54" x2="112" y2="62" strokeWidth="0.85" />
            <line x1="12" y1="65" x2="108" y2="57" strokeWidth="0.7" />
            <line x1="20" y1="22" x2="96" y2="14" strokeWidth="0.95" />
            <line x1="18" y1="98" x2="102" y2="90" strokeWidth="0.95" />
          </g>
        </mask>
      </defs>

      <g
        transform="rotate(-16 60 60)"
        fontFamily="'Arial Black', 'Impact', 'Helvetica Neue', Arial, sans-serif"
        mask={distressed ? `url(#${grungeMaskId})` : undefined}
      >
        <g mask={`url(#${bandMaskId})`}>
          <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="3.8" />
          <circle cx="60" cy="60" r="46.5" fill="none" stroke={color} strokeWidth="1.25" />
          <circle cx="60" cy="60" r="29.5" fill={color} />
          <text fill={color} fontSize="9.4" fontWeight="900" letterSpacing="1.3">
            <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
              CANCELLED
            </textPath>
          </text>
          <text fill={color} fontSize="9.6" fontWeight="900" letterSpacing="1.5">
            <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
              CANCELLED
            </textPath>
          </text>
        </g>
        <text
          x="60"
          y="60.5"
          fill={color}
          fontSize="16.4"
          fontWeight="900"
          letterSpacing="0.7"
          textAnchor="middle"
          dominantBaseline="central"
        >
          CANCELLED
        </text>
      </g>
    </g>
  );
}

/**
 * Circular distressed "CANCELLED" rubber-stamp badge backed by ./theme/cancelled-stamp.svg
 * for standard cards/timelines/notifications/dashboards, with custom color tint fallback for pills.
 */
export default function CancelledStampBadge({
  size = 64,
  color = "#dc2626",
  className = "",
  label = "Cancelled",
  distressed = undefined,
}) {
  if (color.toLowerCase() === "#dc2626" && distressed !== false) {
    return (
      <img
        className={`cancelled-stamp-badge ${className}`.trim()}
        src={cancelledStampImg}
        width={size}
        height={size}
        alt={label}
      />
    );
  }

  const showDistressed = distressed ?? Number(size) >= 24;

  return (
    <svg
      className={`cancelled-stamp-badge ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
    >
      <CancelledStampArtwork color={color} distressed={showDistressed} />
    </svg>
  );
}
