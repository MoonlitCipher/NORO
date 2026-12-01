import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Sparkles, X } from "lucide-react";
import kycVerifiedImg from "./theme/admin-kyc-verified.svg";
import kycRejectedImg from "./theme/admin-kyc-rejected.svg";
import jobClaimedImg from "./theme/partner-job-claimed.svg";
import payoutTransferImg from "./theme/payout-wallet-transfer.svg";
import paymentSuccessImg from "./theme/payment-success.svg";
import cancelConfirmImg from "./theme/cancel-order-confirm.svg";
import orderSupportSentImg from "./theme/order-support-sent.svg";
import "./CancelOrderModal.css";

const SCENE_MAP = {
  kycVerified: kycVerifiedImg,
  kycRejected: kycRejectedImg,
  jobClaimed: jobClaimedImg,
  payoutTransfer: payoutTransferImg,
  paymentSuccess: paymentSuccessImg,
  confirmDelete: cancelConfirmImg,
  supportSent: orderSupportSentImg,
};

/**
 * Shared animated NORO 2D-cartoon action, prompt, confirmation, and feedback modal
 * replacing native browser alert(), prompt(), and confirm() dialogs across portals.
 */
export default function NoroActionModal({
  isOpen,
  mode = "result",
  scene = "paymentSuccess",
  pillText,
  pillVariant = "success",
  title,
  description,
  quickChips = [],
  inputLabel = "Details",
  inputPlaceholder = "Enter details...",
  initialValue = "",
  confirmLabel = "Done",
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  loading = false,
  error = "",
  onConfirm,
  onClose,
}) {
  const [value, setValue] = useState(initialValue);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setValue(initialValue);
    setLocalError("");
  }, [isOpen, initialValue]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading && onClose) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const sceneSrc = SCENE_MAP[scene] || paymentSuccessImg;
  const effectiveError = error || localError;
  const pillClass =
    pillVariant === "order"
      ? "cancel-order-pill"
      : pillVariant === "danger"
        ? "cancel-success-pill"
        : "noro-modal-success-pill";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loading) return;
    if (mode === "prompt" && !value.trim()) {
      setLocalError("Please provide a reason before continuing.");
      return;
    }
    setLocalError("");
    if (onConfirm) {
      onConfirm(mode === "prompt" ? value.trim() : undefined);
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <div
      className="cancel-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="noro-action-modal-title"
      onClick={() => (!loading && onClose ? onClose() : undefined)}
    >
      <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
        {onClose && (
          <button
            type="button"
            className="cancel-modal-close"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={loading}
          >
            <X size={18} />
          </button>
        )}

        <div className="cancel-cartoon-stage">
          <img
            src={sceneSrc}
            width={250}
            height={163}
            alt={title || "NORO action animation"}
            className="cancel-cartoon-svg"
          />
        </div>

        <form className="cancel-modal-body" onSubmit={handleSubmit}>
          <div className="cancel-modal-header">
            {pillText && (
              <span className={pillClass}>
                {pillVariant === "danger" ? <AlertCircle size={13} /> : <CheckCircle2 size={13} />}
                {pillText}
              </span>
            )}
            <h2 id="noro-action-modal-title">{title}</h2>
            {description && <p>{description}</p>}
          </div>

          {mode === "prompt" && quickChips.length > 0 && (
            <div className="cancel-reason-chips" role="group" aria-label="Quick reasons">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className={`cancel-reason-chip ${value === chip ? "selected" : ""}`}
                  onClick={() => {
                    setValue(chip);
                    setLocalError("");
                  }}
                  disabled={loading}
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {mode === "prompt" && (
            <div className="cancel-input-group">
              <label htmlFor="noro-action-modal-input">{inputLabel}</label>
              <textarea
                id="noro-action-modal-input"
                rows={2}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (e.target.value.trim()) setLocalError("");
                }}
                placeholder={inputPlaceholder}
                disabled={loading}
                required
              />
            </div>
          )}

          {effectiveError && (
            <p className="cancel-inline-error" role="alert">
              {effectiveError}
            </p>
          )}

          {mode === "result" ? (
            <button
              type="submit"
              className="cancel-done-btn"
              style={
                confirmVariant === "green"
                  ? { background: "#16a34a", boxShadow: "0 6px 16px rgba(22, 163, 74, 0.24)" }
                  : undefined
              }
              disabled={loading}
            >
              <Sparkles size={15} />
              {confirmLabel}
            </button>
          ) : (
            <div className="cancel-modal-actions">
              <button
                type="button"
                className="cancel-keep-btn"
                onClick={onClose}
                disabled={loading}
              >
                {cancelLabel}
              </button>
              <button
                type="submit"
                className="cancel-confirm-btn"
                style={
                  confirmVariant === "green"
                    ? { background: "#16a34a", boxShadow: "0 6px 16px rgba(22, 163, 74, 0.24)" }
                    : undefined
                }
                disabled={loading}
              >
                {loading ? "Processing..." : confirmLabel}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

