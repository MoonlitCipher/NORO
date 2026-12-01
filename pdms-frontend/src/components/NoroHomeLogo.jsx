import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sliders,
  Truck,
  User,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  isAdminOrOpsRole,
  resolveNoroHomePath,
  UNIFIED_LOGIN_PATH,
} from "../utils/noroHome";
import DefaultSealIcon from "./DefaultSealIcon";
import FoldedMapLocationIcon from "./FoldedMapLocationIcon";
import HelpCartoonIcon from "./HelpCartoonIcon";
import noroLogoImg from "./theme/noro-logo.png";

function getHomeLabel(targetPath, isDashboardHome) {
  if (isDashboardHome) return "Account details, user options & logout";
  if (targetPath === "/admin") return "Go to Admin dashboard";
  if (targetPath === "/partner") return "Go to Partner dashboard";
  if (targetPath === "/customer") return "Go to Customer home";
  return "Go to NORO home";
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "NR";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function getRoleConfig(targetPath, user) {
  if (targetPath === "/admin" || isAdminOrOpsRole(user?.role)) {
    return {
      roleLabel: user?.role === "OPERATIONS" ? "Operations Manager" : "Administrator",
      fallbackName: user?.role === "OPERATIONS" ? "NORO Operations Desk" : "NORO Operations Admin",
      loginPath: UNIFIED_LOGIN_PATH,
      hubLabel: "Central Dispatch Desk",
      options: [
        { label: "Manage Orders", desc: "Dispatch & status board", path: "/admin/orders", icon: ClipboardList },
        { label: "Support Tickets", desc: "Review & solve tickets", path: "/admin/tickets", icon: MessageSquare },
        { label: "Live Fleet Tracking", desc: "Real-time courier map", path: "/admin/tracking", icon: Truck },
        { label: "Partner Approvals", desc: "Driver KYC & roster", path: "/admin/partners", icon: Users },
        { label: "Pricing & Settlements", desc: "Rates & partner payouts", path: "/admin/pricing", icon: Sliders },
      ],
    };
  }

  if (targetPath === "/partner" || user?.role === "PARTNER") {
    return {
      roleLabel: "Delivery Partner",
      fallbackName: "NORO Delivery Partner",
      loginPath: UNIFIED_LOGIN_PATH,
      hubLabel: "Nagercoil Delivery Zone",
      options: [
        { label: "Job Requests", desc: "Claim nearby deliveries", path: "/partner/requests", icon: ClipboardList },
        { label: "Active Delivery", desc: "Current pickup & drop", path: "/partner/active", icon: Truck },
        { label: "Earnings & Wallet", desc: "Payout balance & history", path: "/partner/earnings", icon: CreditCard },
        { label: "KYC & Verification", desc: "License & vehicle docs", path: "/partner/kyc", icon: ShieldCheck },
      ],
    };
  }

  return {
    roleLabel: "Customer Account",
    fallbackName: "Devi Kumar",
    loginPath: UNIFIED_LOGIN_PATH,
    hubLabel: "Nagercoil, Tamil Nadu",
    options: [
      { label: "My Account & Profile", desc: "Personal info & settings", path: "/customer/profile", icon: User },
      { label: "My Orders", desc: "Active, delivered & cancelled", path: "/customer/orders", icon: ClipboardList },
      { label: "Saved Addresses", desc: "Default pickup & drop points", path: "/customer/addresses", icon: FoldedMapLocationIcon, isCustom: true },
      { label: "Notifications", desc: "Live status & updates", path: "/customer/notifications", icon: Bell },
      { label: "Help & Support", desc: "24/7 support & tickets", action: "help", icon: HelpCartoonIcon, isCustom: true },
    ],
  };
}

/**
 * Clickable circular NORO brand mark:
 * - On sub-pages, redirects straight to the active user/partner/admin home page.
 * - On the user/partner/admin home page itself, toggles a popover showing
 *   account details, user detail options, and session/logout controls.
 */
export default function NoroHomeLogo({ className = "page-header-logo" }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const anchorRef = useRef(null);

  const targetPath = resolveNoroHomePath(pathname, user);
  const isDashboardHome =
    pathname === "/customer" || pathname === "/partner" || pathname === "/admin";
  const label = getHomeLabel(targetPath, isDashboardHome);
  const alignRight =
    className.includes("page-header-logo") || pathname === "/partner" || pathname === "/admin";

  useEffect(() => {
    setMenuOpen(false);
    setConfirmLogout(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target)) {
        setMenuOpen(false);
        setConfirmLogout(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setConfirmLogout(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const handleLogoClick = () => {
    if (isDashboardHome) {
      setConfirmLogout(false);
      setMenuOpen((prev) => !prev);
      return;
    }
    navigate(targetPath);
  };

  if (!isDashboardHome) {
    return (
      <button
        type="button"
        className={`noro-home-logo-btn ${className}`.trim()}
        onClick={handleLogoClick}
        aria-label={label}
        title={label}
      >
        <img src={noroLogoImg} alt="NORO" />
      </button>
    );
  }

  const roleCfg = getRoleConfig(targetPath, user);
  const displayName = user?.name || roleCfg.fallbackName;
  const displayEmail = user?.email || "customer@example.com";
  const displayPhone = user?.phone || "+91 98765 43210";

  const handleOptionSelect = (opt) => {
    setMenuOpen(false);
    setConfirmLogout(false);
    if (opt.action === "help") {
      window.dispatchEvent(new CustomEvent("noro:open-help"));
      return;
    }
    if (opt.path) {
      navigate(opt.path);
    }
  };

  const handleLogoutConfirm = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
      setConfirmLogout(false);
      navigate(UNIFIED_LOGIN_PATH, { replace: true });
    }
  };

  return (
    <div
      ref={anchorRef}
      className={`noro-logo-anchor ${className}`.trim()}
    >
      <button
        type="button"
        className="noro-home-logo-btn noro-home-logo-trigger"
        onClick={handleLogoClick}
        aria-label={label}
        title={label}
        aria-expanded={menuOpen}
        aria-haspopup="dialog"
      >
        <img src={noroLogoImg} alt="NORO" />
      </button>

      {menuOpen && (
        <div
          className={`noro-account-menu ${alignRight ? "align-right" : "align-left"}`}
          role="dialog"
          aria-label="User account details and options"
        >
          {/* ACCOUNT HEADER & DETAILS */}
          <div className="noro-account-card-top">
            <div className="noro-account-avatar">{getInitials(displayName)}</div>
            <div className="noro-account-identity">
              <div className="noro-account-name-row">
                <strong>{displayName}</strong>
                <span className="noro-account-verified-badge">
                  <DefaultSealIcon size={13} fill="#15803d" />
                  {user ? "Signed In" : "Preview"}
                </span>
              </div>
              <small>{roleCfg.roleLabel}</small>
            </div>
            <button
              type="button"
              className="noro-account-close"
              aria-label="Close account menu"
              onClick={() => setMenuOpen(false)}
            >
              <X size={15} />
            </button>
          </div>

          <div className="noro-account-details-box">
            <span className="noro-account-section-label">Account Details</span>
            <div className="noro-account-detail-row">
              <Phone size={14} />
              <span>{displayPhone}</span>
            </div>
            <div className="noro-account-detail-row">
              <Mail size={14} />
              <span>{displayEmail}</span>
            </div>
            <div className="noro-account-detail-row">
              <FoldedMapLocationIcon width={16} height={14} />
              <span>{roleCfg.hubLabel}</span>
            </div>
          </div>

          {/* USER DETAIL OPTIONS */}
          <div className="noro-account-options">
            <span className="noro-account-section-label">User Detail Options</span>
            {roleCfg.options.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.label}
                  type="button"
                  className="noro-account-option-btn"
                  onClick={() => handleOptionSelect(opt)}
                >
                  <span className="noro-account-option-icon">
                    {opt.isCustom ? <Icon size={20} /> : <Icon size={16} />}
                  </span>
                  <span className="noro-account-option-copy">
                    <strong>{opt.label}</strong>
                    <small>{opt.desc}</small>
                  </span>
                  <ChevronRight size={15} className="noro-account-option-arrow" />
                </button>
              );
            })}
          </div>

          {/* LOGOUT DETAILS */}
          <div className="noro-account-logout-section">
            <span className="noro-account-section-label">Logout Details</span>
            {user ? (
              <>
                <p className="noro-logout-meta">
                  Signed in as <b>{user.email || user.phone || displayName}</b>. Logging out ends your active session on this device.
                </p>
                {!confirmLogout ? (
                  <button
                    type="button"
                    className="noro-logout-btn"
                    onClick={() => setConfirmLogout(true)}
                  >
                    <LogOut size={16} />
                    Log Out
                  </button>
                ) : (
                  <div className="noro-logout-confirm-row">
                    <button
                      type="button"
                      className="noro-logout-cancel-btn"
                      onClick={() => setConfirmLogout(false)}
                      disabled={loggingOut}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="noro-logout-confirm-btn"
                      onClick={handleLogoutConfirm}
                      disabled={loggingOut}
                    >
                      <LogOut size={15} />
                      {loggingOut ? "Signing out..." : "Yes, Log Out"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="noro-logout-meta">
                  You are browsing in guest mode. Sign in to save orders and account settings.
                </p>
                <button
                  type="button"
                  className="noro-signin-btn"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(roleCfg.loginPath);
                  }}
                >
                  <LogIn size={16} />
                  Sign In to Account
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
