import { useState, useEffect } from "react";
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  Package,
  Bell,
  HelpCircle,
  LogOut,
  ChevronRight,
  Lock,
  Check,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { authApi, ordersApi, usersApi } from "../../api/client";

function Profile() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();
  const [orderCount, setOrderCount] = useState(0);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || "");
  const [editEmail, setEditEmail] = useState(user?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [feedback, setFeedback] = useState({ type: "", message: "" });

  useEffect(() => {
    setEditName(user?.name || "");
    setEditEmail(user?.email || "");
  }, [user?.name, user?.email]);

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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback({ type: "", message: "" });
    try {
      const updated = await usersApi.updateProfile({
        name: editName.trim(),
        email: editEmail.trim() || undefined,
      });
      setUser({ ...user, ...updated });
      setEditing(false);
      setFeedback({ type: "success", message: "Profile updated successfully." });
    } catch (err) {
      setFeedback({ type: "error", message: err.message || "Failed to update profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    setFeedback({ type: "", message: "" });
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordForm(false);
      setFeedback({ type: "success", message: "Password updated successfully." });
    } catch (err) {
      setFeedback({ type: "error", message: err.message || "Failed to change password." });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      await logout();
      navigate("/customer/login");
    }
  };

  const name = user?.name || "Customer";
  const phone = user?.phone || "";
  const email = user?.email || "Not provided";

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer")}>
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>My Account</h1>
          <p>Manage your profile and settings</p>
        </div>
      </header>

      <main className="profile-page">
        {feedback.message && (
          <div
            style={{
              background: feedback.type === "error" ? "#fee2e2" : "#dcfce7",
              color: feedback.type === "error" ? "#b91c1c" : "#166534",
              padding: "10px 14px",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            {feedback.type === "error" ? <AlertCircle size={16} /> : <Check size={16} />}
            <span>{feedback.message}</span>
          </div>
        )}

        <section className="profile-card">
          <div className="profile-avatar">
            <User size={32} />
          </div>

          <div className="profile-info">
            <h2>{name}</h2>
            <p>{user?.role || "CUSTOMER"}</p>
          </div>

          <button
            className="edit-profile-btn"
            type="button"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? "Cancel" : "Edit"}
          </button>
        </section>

        {editing && (
          <form className="form-card" onSubmit={handleSaveProfile} style={{ marginBottom: "16px" }}>
            <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Update Profile</h2>
            <label className="field-label">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "10px" }}
            />
            <label className="field-label">Email Address</label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="name@example.com"
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
            />
            <button className="continue-btn" type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>
        )}

        <section className="profile-section">
          <h2>Personal Information</h2>

          <div className="profile-info-row">
            <div className="profile-row-icon">
              <Phone size={18} />
            </div>
            <div>
              <small>Mobile Number</small>
              <strong>{phone}</strong>
            </div>
          </div>

          <div className="profile-info-row">
            <div className="profile-row-icon">
              <Mail size={18} />
            </div>
            <div>
              <small>Email Address</small>
              <strong>{email}</strong>
            </div>
          </div>

          <div className="profile-info-row">
            <div className="profile-row-icon">
              <MapPin size={18} />
            </div>
            <div>
              <small>Saved Addresses</small>
              <strong>{user?.addresses?.length || 0} addresses configured</strong>
            </div>
          </div>
        </section>

        <section className="profile-section">
          <h2>Activity & Settings</h2>

          <div className="profile-menu-item" onClick={() => navigate("/customer/orders")} style={{ cursor: "pointer" }}>
            <div className="profile-menu-icon"><Package size={20} /></div>
            <div className="profile-menu-text">
              <strong>Order History</strong>
              <span>{orderCount} parcels dispatched</span>
            </div>
            <ChevronRight size={18} />
          </div>

          <div className="profile-menu-item" onClick={() => navigate("/customer/addresses")} style={{ cursor: "pointer" }}>
            <div className="profile-menu-icon"><MapPin size={20} /></div>
            <div className="profile-menu-text">
              <strong>Saved Addresses</strong>
              <span>Manage delivery addresses</span>
            </div>
            <ChevronRight size={18} />
          </div>

          <div className="profile-menu-item" onClick={() => navigate("/customer/notifications")} style={{ cursor: "pointer" }}>
            <div className="profile-menu-icon"><Bell size={20} /></div>
            <div className="profile-menu-text">
              <strong>Notifications</strong>
              <span>Updates and delivery alerts</span>
            </div>
            <ChevronRight size={18} />
          </div>

          <div className="profile-menu-item" onClick={() => navigate("/customer/support")} style={{ cursor: "pointer" }}>
            <div className="profile-menu-icon"><HelpCircle size={20} /></div>
            <div className="profile-menu-text">
              <strong>Help & Support</strong>
              <span>Raise tickets or track responses</span>
            </div>
            <ChevronRight size={18} />
          </div>

          <div className="profile-menu-item" onClick={() => setShowPasswordForm((v) => !v)} style={{ cursor: "pointer" }}>
            <div className="profile-menu-icon"><Lock size={20} /></div>
            <div className="profile-menu-text">
              <strong>Change Password</strong>
              <span>Update your account password</span>
            </div>
            <ChevronRight size={18} />
          </div>

          {showPasswordForm && (
            <form onSubmit={handleChangePassword} style={{ padding: "12px", background: "#f9fafb", borderRadius: "10px", marginBottom: "10px" }}>
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "8px" }}
              />
              <input
                type="password"
                placeholder="New password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "10px" }}
              />
              <button className="continue-btn" type="submit" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}

          <div
            className="profile-menu-item logout"
            onClick={handleLogout}
            style={{ cursor: "pointer", color: "#D4030B" }}
          >
            <div className="profile-menu-icon" style={{ color: "#D4030B" }}>
              <LogOut size={20} />
            </div>
            <div className="profile-menu-text">
              <strong style={{ color: "#D4030B" }}>Log Out</strong>
              <span>Sign out of your account</span>
            </div>
            <ChevronRight size={18} />
          </div>
        </section>
      </main>
    </div>
  );
}

export default Profile;
