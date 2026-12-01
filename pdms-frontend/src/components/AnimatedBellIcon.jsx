/**
 * Animated bell-only notification icon modeled after the bell ring sequence in Pin 1093248878308504134
 * (omitting the thumbs-up and video-platform logo, keeping only the animated bell, clapper, ripple & ring arcs).
 */
export default function AnimatedBellIcon({ size = 34 }) {
  return (
    <svg
      className="animated-bell-svg"
      width={size}
      height={size}
      viewBox="0 0 44 44"
      aria-hidden="true"
    >
      {/* Subtle white radial ripple ring matching the ring-pulse beat */}
      <circle
        cx="22"
        cy="22"
        r="17"
        fill="none"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeWidth="2.6"
        className="bell-ripple-ring"
      />

      {/* Left & right ringing sound arcs popping on chime */}
      <path
        d="M11 11 A13 13 0 0 0 7.2 19.5"
        fill="none"
        stroke="#D4030B"
        strokeWidth="2.6"
        strokeLinecap="round"
        className="bell-wave-left"
      />
      <path
        d="M33 11 A13 13 0 0 1 36.8 19.5"
        fill="none"
        stroke="#D4030B"
        strokeWidth="2.6"
        strokeLinecap="round"
        className="bell-wave-right"
      />

      {/* Swinging bell body + clapper anchored at top mount */}
      <g className="bell-swing-group">
        {/* Amber-orange clapper tucked beneath bell mouth */}
        <circle
          cx="22"
          cy="31"
          r="3.1"
          fill="#E8640C"
          stroke="#1C1B1E"
          strokeWidth="1.7"
          className="bell-clapper-ball"
        />

        {/* Slight 3D depth bevel edge along left side of bell */}
        <path
          d="M19.8 8.5 C14.5 9.5 11.8 14.5 11.8 22.8 L9.5 27.6 L13 28.2 L14.5 22.8 C14.5 15 17 10 21 8.5 Z"
          fill="#D4D8DF"
          stroke="#1C1B1E"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Top knob */}
        <circle
          cx="22"
          cy="7.8"
          r="2.4"
          fill="#2F3238"
          stroke="#1C1B1E"
          strokeWidth="1.6"
        />

        {/* Main dark slate bell dome */}
        <path
          d="M22 9.4 C16.4 9.4 13.5 14 13.5 22 L11.2 27.8 L32.8 27.8 L30.5 22 C30.5 14 27.6 9.4 22 9.4 Z"
          fill="#2F3238"
          stroke="#1C1B1E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Crisp white specular shine streak on left shoulder */}
        <path
          d="M16 14.5 Q18.5 12.2 22 12"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
      </g>
    </svg>
  );
}
