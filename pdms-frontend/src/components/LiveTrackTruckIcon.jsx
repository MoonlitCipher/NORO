import { useId } from "react";

/**
 * Animated flat-outline delivery truck icon modeled after Pin 893683119862621529,
 * with a gently bouncing truck chassis and seamlessly gliding road stripes.
 */
export default function LiveTrackTruckIcon({ width = 50, height = 30 }) {
  const uid = useId().replace(/:/g, "");
  const clipId = `live-road-${uid}`;

  return (
    <svg
      className="live-truck-svg"
      width={width}
      height={height}
      viewBox="0 0 64 38"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="4" y="31" width="56" height="6" />
        </clipPath>
      </defs>

      {/* Moving dashed road track gliding underneath the tyres */}
      <g clipPath={`url(#${clipId})`}>
        <g
          className="live-truck-road"
          stroke="#171717"
          strokeWidth="2.1"
          strokeLinecap="round"
        >
          <line x1="5" y1="34.5" x2="21" y2="34.5" />
          <line x1="37" y1="34.5" x2="53" y2="34.5" />
          <line x1="69" y1="34.5" x2="85" y2="34.5" />
        </g>
      </g>

      {/* Bouncing delivery truck rig */}
      <g className="live-truck-rig">
        {/* Red-orange cargo box with central dark slate stripe */}
        <rect
          x="10"
          y="6"
          width="26.5"
          height="16.8"
          rx="3"
          fill="#EA3A14"
          stroke="#171717"
          strokeWidth="1.6"
        />
        <rect
          x="10.4"
          y="11.8"
          width="25.7"
          height="4.8"
          fill="#5B5F66"
          stroke="#171717"
          strokeWidth="1.2"
        />

        {/* Peachy-tan cab */}
        <path
          d="M38 11.5 Q38 9.4 40.2 9.4 L43.4 9.4 Q47.8 9.4 49.4 17 L49.8 25 Q49.8 27.6 46.8 27.6 L43.2 27.6 Q41.2 24.4 39.2 24.4 L38 24.4 Z"
          fill="#F7C57E"
          stroke="#171717"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Cab window */}
        <path
          d="M39.8 11.6 L43 11.6 Q46.2 11.8 47.4 17.6 L39.8 17.6 Z"
          fill="#5B5F66"
          stroke="#171717"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Door handle & lower contour accent */}
        <line
          x1="40.6"
          y1="20.2"
          x2="42.8"
          y2="20.2"
          stroke="#171717"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Front grey bumper */}
        <rect
          x="46.4"
          y="24.3"
          width="4.6"
          height="3.6"
          rx="1.1"
          fill="#6B7078"
          stroke="#171717"
          strokeWidth="1.2"
        />

        {/* Red underbody side tank between axles */}
        <rect
          x="21.5"
          y="24.6"
          width="12.5"
          height="4.2"
          rx="2"
          fill="#EA3A14"
          stroke="#171717"
          strokeWidth="1.4"
        />

        {/* Front & rear wheels with spinning-motion arcs */}
        {[17.2, 40.8].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="28.3" r="4.5" fill="#171717" />
            <circle cx={cx} cy="28.3" r="2" fill="#FFFFFF" />
            <path
              d={`M${cx} 33.8 A5.5 5.5 0 0 0 ${cx + 5.5} 28.3`}
              fill="none"
              stroke="#171717"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
