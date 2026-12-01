import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Check,
  LogOut,
  ChevronRight,
  Pencil,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ordersApi, api } from "../../api/client";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import AnimatedBellIcon from "../../components/AnimatedBellIcon";
import HelpCartoonIcon from "../../components/HelpCartoonIcon";
import DefaultSealIcon from "../../components/DefaultSealIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import profileAvatarBuddyImg from "../../components/theme/profile-avatar-buddy.svg";
import animatedParcelBoxImg from "../../components/theme/animated-parcel-box.svg";
import animatedPhoneImg from "../../components/theme/animated-contact-phone.svg";
import animatedMailImg from "../../components/theme/animated-contact-mail.svg";

function Profile() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();
  const [orderCount, setOrderCount] = useState(0);
  const [displayName, setDisplayName] = useState(user?.name || "Devi Kumar");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.name || "Devi Kumar");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setDisplayName(user.name);
      setNameDraft(user.name);
    }
  }, [user?.name]);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await ordersApi.list();
        setOrderCount(res?.total || res?.orders?.length || 0);
      } catch (e) {
        console.warn(e);
      }
    }
    fetchStats();
  }, []);

  const handleSaveName = (e) => {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) return;
    setDisplayName(cleaned);
    if (user) {
      const updated = { ...user, name: cleaned };
      setUser(updated);
      api.setUser(updated);
    }
    setEditingName(false);
  };

  const handleLogoutConfirm = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/customer/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const phone = user?.phone || "+91 98765 43210";
  const email = user?.email || "customer@example.com";

  return (
    <div className="app">
      {/* HEADER */}
      <header className="page-header">
        <button
          className="back-btn"
          onClick={() => navigate("/customer")}
        >
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>My Account</h1>
          <p>Manage your profile and settings</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="profile-page">
        {/* PROFILE CARD */}
        <section className="profile-card">
          <div className="profile-avatar">
            <img
              src={profileAvatarBuddyImg}
              alt={displayName}
              className="profile-avatar-img"
            />
          </div>

          <div className="profile-info">
            {!editingName ? (
              <>
                <h2>{displayName}</h2>
                <p className="profile-role-pill">
                  <DefaultSealIcon size={13} fill="#15803d" />
                  <span>{user?.role || "CUSTOMER"}</span>
                </p>
              </>
            ) : (
              <form className="profile-inline-edit" onSubmit={handleSaveName}>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  aria-label="Account display name"
                  autoFocus
                />
                <button type="submit" className="profile-save-btn" aria-label="Save name">
                  <Check size={14} />
                </button>
                <button
                  type="button"
                  className="profile-cancel-edit-btn"
                  aria-label="Cancel edit"
                  onClick={() => {
                    setNameDraft(displayName);
                    setEditingName(false);
                  }}
                >
                  <X size={14} />
                </button>
              </form>
            )}
          </div>

          {!editingName && (
            <button
              type="button"
              className="edit-profile-btn"
              onClick={() => {
                setNameDraft(displayName);
                setEditingName(true);
              }}
            >
              <Pencil size={13} />
              <span>Edit</span>
            </button>
          )}
        </section>

        {/* CONTACT INFORMATION */}
        <section className="profile-section">
          <h2>Personal Information</h2>

          <div className="profile-info-row">
            <div className="profile-row-icon">
              <img src={animatedPhoneImg} width={28} height={28} alt="" aria-hidden="true" />
            </div>

            <div className="profile-row-copy">
              <small>Mobile Number</small>
              <strong>{phone}</strong>
            </div>
          </div>

          <div className="profile-info-row">
            <div className="profile-row-icon">
              <img src={animatedMailImg} width={28} height={28} alt="" aria-hidden="true" />
            </div>

            <div className="profile-row-copy">
              <small>Email Address</small>
              <strong>{email}</strong>
            </div>
          </div>

          <div className="profile-info-row">
            <div className="profile-row-icon">
              <FoldedMapLocationIcon width={26} height={24} />
            </div>

            <div className="profile-row-copy">
              <small className="profile-default-label">
                <DefaultSealIcon size={13} fill="#15803d" />
                <span>Default City</span>
              </small>
              <strong>Nagercoil, Tamil Nadu</strong>
            </div>
          </div>
        </section>

        {/* QUICK MENU */}
        <section className="profile-section">
          <h2>Activity &amp; Settings</h2>

          <button
            type="button"
            className="profile-menu-item"
            onClick={() => navigate("/customer/orders")}
          >
            <div className="profile-menu-icon">
              <img src={animatedParcelBoxImg} width={30} height={30} alt="" aria-hidden="true" />
            </div>

            <div className="profile-menu-text">
              <strong>Order History</strong>
              <span>{orderCount} {orderCount === 1 ? "parcel" : "parcels"} dispatched</span>
            </div>

            <ChevronRight size={18} className="profile-menu-arrow" />
          </button>

          <button
            type="button"
            className="profile-menu-item"
            onClick={() => navigate("/customer/addresses")}
          >
            <div className="profile-menu-icon">
              <FoldedMapLocationIcon width={26} height={24} />
            </div>

            <div className="profile-menu-text">
              <strong>Saved Addresses</strong>
              <span>Manage delivery addresses</span>
            </div>

            <ChevronRight size={18} className="profile-menu-arrow" />
          </button>

          <button
            type="button"
            className="profile-menu-item"
            onClick={() => navigate("/customer/notifications")}
          >
            <div className="profile-menu-icon">
              <AnimatedBellIcon size={28} />
            </div>

            <div className="profile-menu-text">
              <strong>Notifications</strong>
              <span>Updates and promotions</span>
            </div>

            <ChevronRight size={18} className="profile-menu-arrow" />
          </button>

          <button
            type="button"
            className="profile-menu-item"
            onClick={() => window.dispatchEvent(new CustomEvent("noro:open-help"))}
          >
            <div className="profile-menu-icon">
              <HelpCartoonIcon size={30} />
            </div>

            <div className="profile-menu-text">
              <strong>Help &amp; Support</strong>
              <span>Get help or open a support ticket</span>
            </div>

            <ChevronRight size={18} className="profile-menu-arrow" />
          </button>

          {!confirmLogout ? (
            <button
              type="button"
              className="profile-menu-item logout"
              onClick={() => setConfirmLogout(true)}
            >
              <div className="profile-menu-icon is-logout">
                <LogOut size={19} />
              </div>

              <div className="profile-menu-text">
                <strong>Log Out</strong>
                <span>Sign out of your account</span>
              </div>

              <ChevronRight size={18} className="profile-menu-arrow" />
            </button>
          ) : (
            <div className="profile-logout-confirm" role="region" aria-label="Confirm log out">
              <div className="profile-menu-icon is-logout">
                <LogOut size={19} />
              </div>
              <div className="profile-menu-text">
                <strong>Sign out of NORO?</strong>
                <span>Ends your active session on this device</span>
              </div>
              <div className="profile-logout-actions">
                <button
                  type="button"
                  className="profile-logout-cancel"
                  onClick={() => setConfirmLogout(false)}
                  disabled={loggingOut}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="profile-logout-submit"
                  onClick={handleLogoutConfirm}
                  disabled={loggingOut}
                >
                  {loggingOut ? "Signing out..." : "Yes, Log Out"}
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
      <PageHelpButton />
    </div>
  );
}

export default Profile;
