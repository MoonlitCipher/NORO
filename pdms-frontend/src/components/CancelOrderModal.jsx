import { useEffect, useState } from "react";
import { X, Loader2, RotateCcw, CheckCircle2 } from "lucide-react";
import cancelOrderConfirmImg from "./theme/cancel-order-confirm.svg";
import cancelOrderDoneImg from "./theme/cancel-order-done.svg";
import "./CancelOrderModal.css";

const PRESET_REASONS = [
  "Changed delivery time",
  "Booked by mistake",
  "Incorrect address details",
  "Found an alternative",
];

/**
 * Animated 2D cartoon scene backed by local images ./theme/cancel-order-confirm.svg
 * and ./theme/cancel-order-done.svg.
 */
function CancelCartoonIllustration({ step }) {
  const isDone = step === "cancelled";

  return (
    <img
      className="cancel-cartoon-svg"
      src={isDone ? cancelOrderDoneImg : cancelOrderConfirmImg}
      width={250}
      height={163}
      alt={
        isDone
          ? "Cartoon delivery courier waving beside a cancelled parcel"
          : "Cartoon delivery courier holding a cancel sign next to a parcel box"
      }
    />
  );
}

/**
 * Animated 2D-cartoon order cancellation modal replacing browser prompt()/alert().
 */
export default function CancelOrderModal({
  isOpen,
  order,
  onClose,
  onConfirmCancel,
}) {
  const [step, setStep] = useState("confirm");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setStep("confirm");
    setReason("");
    setSubmitting(false);
    setErrorMsg("");
  }, [isOpen, order?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = reason.trim();
    if (!cleaned) {
      setErrorMsg("Please select or enter a cancellation reason.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      await onConfirmCancel(cleaned);
      setStep("cancelled");
    } catch (err) {
      setErrorMsg(err?.message || "Could not cancel order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="cancel-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="cancel-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="cancel-modal-close"
          aria-label="Close cancellation dialog"
          disabled={submitting}
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="cancel-cartoon-stage">
          <CancelCartoonIllustration step={step} />
        </div>

        {step === "confirm" ? (
          <form onSubmit={handleSubmit} className="cancel-modal-body">
            <div className="cancel-modal-header">
              <span className="cancel-order-pill">
                {order?.trackingNumber || "Order Cancellation"}
              </span>
              <h2 id="cancel-modal-title">Cancel this delivery?</h2>
              <p>Tell us why so our courier team can update the dispatch.</p>
            </div>

            <div className="cancel-reason-chips" role="group" aria-label="Quick cancellation reasons">
              {PRESET_REASONS.map((item) => {
                const active = reason.trim() === item;
                return (
                  <button
                    key={item}
                    type="button"
                    className={`cancel-reason-chip ${active ? "selected" : ""}`}
                    onClick={() => {
                      setReason(item);
                      setErrorMsg("");
                    }}
                    disabled={submitting}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            <div className="cancel-input-group">
              <label htmlFor="cancel-reason-input">Cancellation reason</label>
              <textarea
                id="cancel-reason-input"
                rows={2}
                placeholder="Write a brief reason for cancelling..."
                value={reason}
                disabled={submitting}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
              />
            </div>

            {errorMsg && (
              <p className="cancel-inline-error" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="cancel-modal-actions">
              <button
                type="button"
                className="cancel-keep-btn"
                disabled={submitting}
                onClick={onClose}
              >
                <RotateCcw size={16} />
                Keep Delivery
              </button>

              <button
                type="submit"
                className="cancel-confirm-btn"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  "Confirm Cancel"
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="cancel-modal-body cancel-success-body">
            <div className="cancel-modal-header">
              <span className="cancel-success-pill">
                <CheckCircle2 size={14} />
                Order Cancelled
              </span>
              <h2 id="cancel-modal-title">All sorted! Booking cancelled</h2>
              <p>
                <strong>{order?.trackingNumber}</strong> has been cancelled and removed
                from active courier dispatch.
              </p>
            </div>

            <div className="cancel-recorded-reason">
              <small>Recorded Reason</small>
              <strong>{reason.trim()}</strong>
            </div>

            <button
              type="button"
              className="cancel-done-btn"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
