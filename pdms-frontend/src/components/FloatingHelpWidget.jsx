import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import HelpCartoonIcon from "./HelpCartoonIcon";
import OrderSupportModal from "./OrderSupportModal";

const HIDDEN_HELP_PREFIXES = [
  "/login",
  "/customer/login",
  "/customer/register",
  "/partner/login",
  "/partner/register",
  "/admin/login",
  "/customer/support",
];

/**
 * Anchored in-page bottom-left "Get Help" cartoon icon fixed cleanly inside the page
 * container (not on browser bars or bottom nav), opening OrderSupportModal on click.
 */
export function PageHelpButton({ order = null, className = "" }) {
  const { pathname } = useLocation();
  const hidden = HIDDEN_HELP_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (hidden) return null;

  return (
    <button
      type="button"
      className={`page-help-btn ${className}`.trim()}
      aria-label="Get help"
      title="Get help"
      onClick={() => window.dispatchEvent(new CustomEvent("noro:open-help", { detail: { order } }))}
    >
      <HelpCartoonIcon size={56} />
    </button>
  );
}

/**
 * Global support modal controller mounted in App.jsx, triggered by PageHelpButton
 * or any "noro:open-help" event across the site.
 */
export default function FloatingHelpWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    const handleOpen = (e) => {
      setActiveOrder(e?.detail?.order ?? null);
      setOpen(true);
    };
    window.addEventListener("noro:open-help", handleOpen);
    return () => window.removeEventListener("noro:open-help", handleOpen);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <OrderSupportModal
      isOpen={open}
      order={activeOrder}
      onClose={() => setOpen(false)}
    />
  );
}
