import liveTrackTruckImg from "./theme/live-track-truck.svg";

/**
 * Animated flat-outline delivery truck icon backed by local image ./theme/live-track-truck.svg.
 */
export default function LiveTrackTruckIcon({ width = undefined, height = undefined, size = 24 }) {
  const w = width ?? Math.round(size * 1.65);
  const h = height ?? size;

  return (
    <img
      className="live-truck-svg"
      src={liveTrackTruckImg}
      width={w}
      height={h}
      alt=""
      aria-hidden="true"
    />
  );
}
