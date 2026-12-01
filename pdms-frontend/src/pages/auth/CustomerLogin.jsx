import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Phone,
  Lock,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import ForgotPasswordModal from "../../components/ForgotPasswordModal";
import { getDashboardPathForRole } from "../../utils/noroHome";

const PORTAL_PRESETS = {
  CUSTOMER: {
    label: "Customer",
    subtitle: "Delivery made easy across Nagercoil and Kanniyakumari.",
    identifierLabel: "Mobile Number or Email",
    placeholder: "Enter mobile number or email",
    defaultIdentifier: "9876543210",
    defaultPass: "Nextus@123",
    portalName: "Customer Account",
  },
  PARTNER: {
    label: "Partner",
    subtitle: "NORO delivery partner portal sign in.",
    identifierLabel: "Partner Mobile or Email",
    placeholder: "Enter partner phone or email",
    defaultIdentifier: "9876500002",
    defaultPass: "Nextus@123",
    portalName: "Partner Portal",
  },
  ADMIN: {
    label: "Admin / Ops",
    subtitle: "NORO operations, dispatch & ticket control.",
    identifierLabel: "Admin / Ops Phone or Email",
    placeholder: "Enter admin or operator phone/email",
    defaultIdentifier: "9876500000",
    defaultPass: "Admin@123456",
    portalName: "Operations Console",
  },
};

function CustomerLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [portalTab, setPortalTab] = useState("CUSTOMER");
  const [phone, setPhone] = useState(PORTAL_PRESETS.CUSTOMER.defaultIdentifier);
  const [password, setPassword] = useState(PORTAL_PRESETS.CUSTOMER.defaultPass);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const activePreset = PORTAL_PRESETS[portalTab] || PORTAL_PRESETS.CUSTOMER;

  const handleTabSwitch = (nextTab) => {
    const preset = PORTAL_PRESETS[nextTab];
    setPortalTab(nextTab);
    setPhone(preset.defaultIdentifier);
    setPassword(preset.defaultPass);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await login(phone, password);
      const role = res?.user?.role;
      navigate(getDashboardPathForRole(role), { replace: true });
    } catch (err) {
      setError(err.message || "Invalid phone number, email, or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <NoroHomeLogo className="auth-logo-btn" />
        </div>

        <h1>Sign In to NORO</h1>
        <p className="auth-subtitle">{activePreset.subtitle}</p>

        <div className="auth-role-tabs" role="tablist" aria-label="Select sign in role">
          {Object.entries(PORTAL_PRESETS).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={portalTab === key}
              className={`auth-role-tab ${portalTab === key ? "is-active" : ""}`}
              onClick={() => handleTabSwitch(key)}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        {error && (
          <div style={{
            background: "#fee2e2",
            color: "#b91c1c",
            padding: "10px 14px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "14px",
            marginBottom: "16px",
          }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>{activePreset.identifierLabel}</label>
          <div className="auth-input">
            <Phone size={20} />
            <input
              type="text"
              placeholder={activePreset.placeholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <label>Password</label>
          <div className="auth-input">
            <Lock size={20} />
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="forgot-row">
            <button type="button" onClick={() => setForgotOpen(true)}>
              Forgot Password?
            </button>
          </div>

          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? "Signing in..." : `Login as ${activePreset.label}`}
            <ArrowRight size={20} />
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <p className="register-text">
          {portalTab === "PARTNER" ? "Want to join as a delivery partner?" : "Don't have an account?"}
          <button
            type="button"
            onClick={() =>
              navigate(portalTab === "PARTNER" ? "/partner/register" : "/customer/register")
            }
          >
            {" "}{portalTab === "PARTNER" ? "Register Vehicle" : "Create Account"}
          </button>
        </p>
      </div>

      <ForgotPasswordModal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        defaultIdentifier={phone}
        portalName={activePreset.portalName}
      />
    </div>
  );
}

export default CustomerLogin;
