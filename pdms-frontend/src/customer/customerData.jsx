import { FileText, PackageCheck, Plus } from "lucide-react";
import LiveTrackTruckIcon from "../components/LiveTrackTruckIcon";
import FoldedMapLocationIcon from "../components/FoldedMapLocationIcon";
import AnimatedBellIcon from "../components/AnimatedBellIcon";
import HelpCartoonIcon from "../components/HelpCartoonIcon";

export const quickActions = [
  { label: "Book delivery", icon: Plus, path: "/customer/book" },
  { label: "Track parcel", icon: LiveTrackTruckIcon, path: "/customer/track" },
  { label: "Addresses", icon: FoldedMapLocationIcon, path: "/customer/addresses" },
  { label: "Get support", icon: HelpCartoonIcon, path: "/customer/support" },
];

export const notificationIcons = {
  delivery: LiveTrackTruckIcon,
  payment: FileText,
  success: PackageCheck,
  offer: AnimatedBellIcon,
};
