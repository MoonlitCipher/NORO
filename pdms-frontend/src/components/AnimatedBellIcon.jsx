import animatedBellImg from "./theme/animated-bell.svg";

/**
 * Animated bell-only notification icon backed by local image ./theme/animated-bell.svg
 * (omitting thumbs-up and video-platform logo, keeping only the bell ring animation).
 */
export default function AnimatedBellIcon({ size = 34 }) {
  return (
    <img
      className="animated-bell-svg"
      src={animatedBellImg}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
    />
  );
}
