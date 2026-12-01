/**
 * 3-panel folded paper map with vibrant red location pin,
 * modeled after Pin 1111404014323610281.
 */
export default function FoldedMapLocationIcon({ width = 30, height = 27 }) {
  return (
    <svg
      className="folded-map-loc-icon"
      width={width}
      height={height}
      viewBox="0 0 64 58"
      aria-hidden="true"
    >
      {/* Subtle ground fold shadow beneath map */}
      <path
        d="M5 47 L23 52 L42 47 L59 51 L57 53 L42 50 L23 54 L4 49 Z"
        fill="rgba(28, 27, 30, 0.16)"
      />

      {/* Left folded cream street-grid panel */}
      <path
        d="M6 21 L23 25 L23 50 L5 46 Z"
        fill="#F2E7CF"
      />
      {/* Center folded split panel (streets fading into park edge) */}
      <path
        d="M23 25 L41 21 L41 46 L23 50 Z"
        fill="#F2E7CF"
      />
      <path
        d="M32 23 L41 21 L41 46 L29 48.6 Q31 37 32 23 Z"
        fill="#8BB146"
      />

      {/* White street lines across left/center panels */}
      <g stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" fill="none">
        <path d="M9 30 L28 33" />
        <path d="M7 39 L30 42" />
        <path d="M14 23 L12 47" />
        <path d="M22 25 L20 49" />
      </g>

      {/* Street markers */}
      <circle cx="15" cy="31" r="1.4" fill="#EC4526" />
      <circle cx="24" cy="37" r="1.4" fill="#4692BA" />

      {/* Right folded park + winding river panel */}
      <path
        d="M41 21 L58 25 L59 50 L41 46 Z"
        fill="#8BB146"
      />
      <path
        d="M52 24 C45 31 54 38 48 48"
        fill="none"
        stroke="#4692BA"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="46" cy="35" r="1.4" fill="#5B7D22" />
      <circle cx="53" cy="43" r="1.3" fill="#4692BA" />

      {/* Crisp bold ink panel outlines & center fold creases */}
      <path
        d="M6 21 L23 25 L41 21 L58 25 L59 50 L41 46 L23 50 L5 46 Z"
        fill="none"
        stroke="#1C1B1E"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <line x1="23" y1="25" x2="23" y2="50" stroke="#1C1B1E" strokeWidth="1.5" />
      <line x1="41" y1="21" x2="41" y2="46" stroke="#1C1B1E" strokeWidth="1.5" />

      {/* Red-orange map pin hovering cleanly over center crease */}
      <path
        d="M32 4 C24.5 4 19 9.5 19 16.5 C19 25.5 32 36 32 36 C32 36 45 25.5 45 16.5 C45 9.5 39.5 4 32 4 Z"
        fill="#EB4426"
        stroke="#1C1B1E"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle
        cx="32"
        cy="16"
        r="5"
        fill="#FAF6EE"
        stroke="#1C1B1E"
        strokeWidth="2.1"
      />
    </svg>
  );
}
