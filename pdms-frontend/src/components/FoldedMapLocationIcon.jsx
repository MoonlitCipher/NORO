import foldedMapLocationImg from "./theme/folded-map-location.svg";

/**
 * 3-panel folded paper map with vibrant red location pin,
 * backed by local image ./theme/folded-map-location.svg.
 */
export default function FoldedMapLocationIcon({ width = undefined, height = undefined, size = 24 }) {
  const w = width ?? Math.round(size * 1.12);
  const h = height ?? size;

  return (
    <img
      className="folded-map-loc-icon"
      src={foldedMapLocationImg}
      width={w}
      height={h}
      alt=""
      aria-hidden="true"
    />
  );
}
