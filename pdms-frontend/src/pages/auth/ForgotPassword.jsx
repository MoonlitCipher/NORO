import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, AlertCircle, CheckCircle2, KeyRound, Lock, Phone } from "lucide-react";
import { authApi } from "../../api/client";

function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(identifier.trim());
      setInfo(
        res?.devOtp
          ? `${res.message} (Dev OTP: ${res.devOtp})`
          : res?.message || "Verification code sent if the account exists.",
      );
      setStep(2);
    } catch (err) {
      setError(err.message || "Could not request password reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await authApi.resetPassword(identifier.trim(), otp.trim(), newPassword);
      setInfo(res?.message || "Password reset successfully.");
      setStep(3);
    } catch (err) {
      setError(err.message || "Invalid or expired verification code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <img src="/NORO.png" alt="NORO" />
        </div>

        <h1>Reset Password</h1>
        <p className="auth-subtitle">
          Recover your NORO account with a 6-digit verification code.
        </p>

        {error && (
          <div style={{ background: "#fee2e2", color: "#b91c1c", padding: "10px 14px", borderRadius: "8px", display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", marginBottom: "14px" }}>
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div style={{ background: "#dcfce7", color: "#166534", padding: "10px 14px", borderRadius: "8px", display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", marginBottom: "14px" }}>
            <CheckCircle2 size={17} />
            <span>{info}</span>
          </div>
        )}

        {step === 1 && (
          <form className="auth-form" onSubmit={handleRequestCode}>
            <label>Registered Mobile Number or Email</label>
            <div className="auth-input">
              <Phone size={20} />
              <input
                type="text"
                placeholder="Enter mobile number or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <button className="auth-btn" type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send Verification Code"}
              <ArrowRight size={19} />
            </button>
          </form>
        )}

        {step === 2 && (
          <form className="auth-form" onSubmit={handleReset}>
            <label>6-Digit Verification Code</label>
            <div className="auth-input">
              <KeyRound size={20} />
              <input
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                required
              />
            </div>

            <label>New Password</label>
            <div className="auth-input">
              <Lock size={20} />
              <input
                type="password"
                placeholder="Min 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <button className="auth-btn" type="submit" disabled={loading}>
              {loading ? "Resetting..." : "Reset Password"}
              <ArrowRight size={19} />
            </button>
          </form>
        )}

        {step === 3 && (
          <button className="auth-btn" type="button" onClick={() => navigate("/customer/login")}>
            Proceed to Login
            <ArrowRight size={19} />
          </button>
        )}

        <p className="register-text" style={{ marginTop: "14px" }}>
          <button
            type="button"
            onClick={() => navigate("/customer/login")}
            style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
          >
            <ArrowLeft size={14} /> Back to Sign In
          </button>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
