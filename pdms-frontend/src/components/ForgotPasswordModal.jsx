import { useEffect, useRef, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Send, ShieldCheck, X } from "lucide-react";
import forgotPasswordIdleImg from "./theme/forgot-password-idle.svg";
import forgotPasswordSentImg from "./theme/forgot-password-sent.svg";
import "./CancelOrderModal.css";

const RECOVERY_CHANNELS = [
  "SMS Verification",
  "Email Reset Link",
  "Support Desk Callback",
];

/**
 * Animated 2D cartoon illustration for the password recovery dialog,
 * sourced from local SVGs in ./theme/.
 */
function ForgotPasswordCartoon({ submitted }) {
  return (
    <img
      className="cancel-cartoon-svg"
      src={submitted ? forgotPasswordSentImg : forgotPasswordIdleImg}
      width={250}
      height={163}
      alt="Animated NORO support courier helping unlock a password"
    />
  );
}

/**
 * Animated password recovery modal replacing the browser alert() across login screens.
 */
export default function ForgotPasswordModal({
  isOpen,
  onClose,
  defaultIdentifier = "",
  portalName = "Customer Account",
}) {
  const [channel, setChannel] = useState(RECOVERY_CHANNELS[0]);
  const [identifier, setIdentifier] = useState(defaultIdentifier);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setChannel(RECOVERY_CHANNELS[0]);
    setIdentifier(defaultIdentifier || "");
    setError("");
    setSubmitting(false);
    setSubmitted(false);
  }, [isOpen, defaultIdentifier]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, submitting]);

  if (!isOpen) return null;

  const trimmed = identifier.trim();
  const digits = trimmed.replace(/\D+/g, "");
  const requestCode = `RST-${digits.slice(-4) || "4810"}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!trimmed) {
      setError("Please enter your registered mobile number or email.");
      return;
    }
    setError("");
    setSubmitting(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setSubmitting(false);
      setSubmitted(true);
    }, 360);
  };

  return (
    <div
      className="cancel-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-modal-title"
      onClick={() => !submitting && onClose()}
    >
      <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="cancel-modal-close"
          aria-label="Close password recovery dialog"
          disabled={submitting}
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="cancel-cartoon-stage">
          <ForgotPasswordCartoon submitted={submitted} />
        </div>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="cancel-modal-body">
            <div className="cancel-modal-header">
              <span className="cancel-order-pill">
                <KeyRound size={13} />
                {portalName}
              </span>
              <h2 id="forgot-modal-title">Forgot Password?</h2>
              <p>
                Choose how you want to recover your account and our NORO support team will help unlock it.
              </p>
            </div>

            <div className="cancel-reason-chips" role="group" aria-label="Recovery options">
              {RECOVERY_CHANNELS.map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={submitting}
                  className={`cancel-reason-chip ${channel === item ? "selected" : ""}`}
                  onClick={() => setChannel(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="cancel-input-group">
              <label htmlFor="forgot-identifier-input">Mobile Number or Email</label>
              <input
                id="forgot-identifier-input"
                type="text"
                placeholder="Enter registered phone or email"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError("");
                }}
                disabled={submitting}
              />
            </div>

            {error && (
              <p className="cancel-inline-error" role="alert">
                {error}
              </p>
            )}

            <div className="cancel-modal-actions">
              <button
                type="button"
                className="cancel-keep-btn"
                disabled={submitting}
                onClick={onClose}
              >
                Back to Login
              </button>
              <button type="submit" className="cancel-confirm-btn" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Request Reset
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="cancel-modal-body cancel-success-body">
            <div className="cancel-modal-header">
              <span className="support-ticket-pill">
                <CheckCircle2 size={14} />
                Request #{requestCode} Ready
              </span>
              <h2 id="forgot-modal-title">Reset Assistance Requested</h2>
              <p>
                Your <strong>{channel}</strong> request for{" "}
                <strong>{trimmed}</strong> ({portalName}) is logged with NORO Support.
              </p>
            </div>

            <div className="cancel-recorded-reason">
              <small>Need immediate help?</small>
              <strong style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <ShieldCheck size={15} color="#15803d" />
                support@noro.delivery · 1800-NORO-HELP
              </strong>
            </div>

            <button type="button" className="cancel-done-btn" onClick={onClose}>
              Return to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
