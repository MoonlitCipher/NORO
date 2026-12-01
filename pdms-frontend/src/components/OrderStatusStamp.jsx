import { useId } from "react";
import DeliveredStampBadge from "./DeliveredStampBadge";
import CancelledStampBadge from "./CancelledStampBadge";
import placedStampImg from "./theme/placed-stamp.svg";
import inTransitStampImg from "./theme/in-transit-stamp.svg";

function normalizeStatusKey(status = "") {
  return String(status || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

function formatHumanStatus(status = "") {
  switch (normalizeStatusKey(status)) {
    case "PLACED":
    case "ORDER_PLACED":
      return "Order Placed";
    case "ASSIGNED":
      return "Partner Assigned";
    case "PICKUP_IN_PROGRESS":
      return "Pickup in Progress";
    case "PICKED_UP":
      return "Picked Up";
    case "OUT_FOR_DELIVERY":
      return "Out for Delivery";
    case "IN_TRANSIT":
    case "TRANSIT":
      return "In Transit";
    case "DELIVERED":
      return "Delivered";
    case "CANCELLED":
      return "Cancelled";
    default:
      return String(status || "In Transit").replace(/_/g, " ");
  }
}

/**
 * Parameterized fallback circular rubber stamp used when a custom tint
 * (such as white on red active filter buttons) differs from the default SVG asset.
 */
function TintedCircularStamp({
  size = 64,
  color,
  ringText,
  centerText,
  centerFontSize = 15.5,
  rotateDeg = -13,
  className = "",
  label,
}) {
  const uid = useId().replace(/:/g, "");
  const topArcId = `stamp-top-${uid}`;
  const bottomArcId = `stamp-bot-${uid}`;
  const bandMaskId = `stamp-band-${uid}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={label || ringText}
    >
      <title>{label || ringText}</title>
      <defs>
        <path id={topArcId} d="M 22.5 60 A 37.5 37.5 0 0 1 97.5 60" />
        <path id={bottomArcId} d="M 15 60 A 45 45 0 0 0 105 60" />
        <mask id={bandMaskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width="140" height="140">
          <rect x="-10" y="-10" width="140" height="140" fill="white" />
          <rect x="-10" y="43" width="140" height="34" fill="black" />
        </mask>
      </defs>
      <g
        transform={`rotate(${rotateDeg} 60 60)`}
        fontFamily="'Arial Black', 'Impact', 'Helvetica Neue', Arial, sans-serif"
      >
        <g mask={`url(#${bandMaskId})`}>
          <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="3.6" />
          <circle cx="60" cy="60" r="46.5" fill="none" stroke={color} strokeWidth="1.25" />
          <circle cx="60" cy="60" r="30.5" fill="none" stroke={color} strokeWidth="1.6" />
          <text fill={color} fontSize="8.6" fontWeight="900" letterSpacing="1.2">
            <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
              {ringText}
            </textPath>
          </text>
          <text fill={color} fontSize="8.6" fontWeight="900" letterSpacing="1.3">
            <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
              {ringText}
            </textPath>
          </text>
        </g>
        <rect x="6" y="45" width="108" height="30" rx="5" fill="none" stroke={color} strokeWidth="2.4" />
        <text
          x="60"
          y="60.5"
          fill={color}
          fontSize={centerFontSize}
          fontWeight="900"
          letterSpacing="1"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {centerText}
        </text>
      </g>
    </svg>
  );
}

/**
 * Circular "ORDER PLACED" rubber-stamp badge backed by ./theme/placed-stamp.svg.
 */
export function PlacedStampBadge({
  size = 64,
  color = "#b45309",
  className = "",
  label = "Order Placed",
}) {
  if (color.toLowerCase() === "#b45309") {
    return (
      <img
        className={`placed-stamp-badge ${className}`.trim()}
        src={placedStampImg}
        width={size}
        height={size}
        alt={label}
        title={label}
      />
    );
  }

  return (
    <TintedCircularStamp
      size={size}
      color={color}
      ringText="ORDER PLACED"
      centerText="PLACED"
      centerFontSize={16.5}
      rotateDeg={-13}
      className={`placed-stamp-badge ${className}`.trim()}
      label={label}
    />
  );
}

/**
 * Circular "IN TRANSIT" rubber-stamp badge backed by ./theme/in-transit-stamp.svg.
 */
export function InTransitStampBadge({
  size = 64,
  color = "#1d4ed8",
  className = "",
  label = "In Transit",
}) {
  if (color.toLowerCase() === "#1d4ed8") {
    return (
      <img
        className={`in-transit-stamp-badge ${className}`.trim()}
        src={inTransitStampImg}
        width={size}
        height={size}
        alt={label}
        title={label}
      />
    );
  }

  return (
    <TintedCircularStamp
      size={size}
      color={color}
      ringText="IN TRANSIT"
      centerText="IN TRANSIT"
      centerFontSize={14.2}
      rotateDeg={-14}
      className={`in-transit-stamp-badge ${className}`.trim()}
      label={label}
    />
  );
}

/**
 * Uniform status stamp renderer covering DELIVERED, CANCELLED, PLACED, and transit states.
 */
export default function OrderStatusStamp({
  status,
  size = 62,
  bgFill = "#ffffff",
  className = "",
  label,
}) {
  const key = normalizeStatusKey(status);
  const resolvedLabel = label || formatHumanStatus(status);

  if (key === "DELIVERED") {
    return (
      <DeliveredStampBadge
        size={size}
        bgFill={bgFill}
        className={className}
        label={resolvedLabel}
      />
    );
  }

  if (key === "CANCELLED") {
    return (
      <CancelledStampBadge
        size={size}
        className={className}
        label={resolvedLabel}
      />
    );
  }

  if (key === "PLACED" || key === "ORDER_PLACED" || key === "BOOKED" || key === "CONFIRMED") {
    return (
      <PlacedStampBadge
        size={size}
        className={className}
        label={resolvedLabel}
      />
    );
  }

  return (
    <InTransitStampBadge
      size={size}
      className={className}
      label={resolvedLabel}
    />
  );
}

