import { CircleHelp, FileText, PackageCheck, Plus } from "lucide-react";
import LiveTrackTruckIcon from "../components/LiveTrackTruckIcon";
import FoldedMapLocationIcon from "../components/FoldedMapLocationIcon";
import AnimatedBellIcon from "../components/AnimatedBellIcon";

function QuickTrackGlyph() {
  return <LiveTrackTruckIcon width={28} height={17} />;
}

function QuickLocationGlyph() {
  return <FoldedMapLocationIcon width={22} height={20} />;
}

function OfferBellGlyph() {
  return <AnimatedBellIcon size={24} />;
}

export const quickActions = [
  { label: "Book delivery", icon: Plus, path: "/customer/book" },
  { label: "Track parcel", icon: QuickTrackGlyph, path: "/customer/track" },
  { label: "Addresses", icon: QuickLocationGlyph, path: "/customer/addresses" },
  { label: "Get support", icon: CircleHelp, path: "/customer/support" },
];

export const notificationIcons = {
  delivery: QuickTrackGlyph,
  payment: FileText,
  success: PackageCheck,
  offer: OfferBellGlyph,
};
