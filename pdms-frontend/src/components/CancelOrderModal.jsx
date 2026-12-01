import { useEffect, useState } from "react";
import { X, Loader2, RotateCcw, CheckCircle2 } from "lucide-react";
import "./CancelOrderModal.css";

const PRESET_REASONS = [
  "Changed delivery time",
  "Booked by mistake",
  "Incorrect address details",
  "Found an alternative",
];

/**
 * Expressive animated 2D cartoon scene depicting either:
 *  - "confirm": NORO courier & blinking parcel buddy holding a stop/cancel sign
 *  - "cancelled": sealed parcel stamped CANCELLED with waving courier goodbye
 */
function CancelCartoonIllustration({ step }) {
  const isDone = step === "cancelled";

  return (
    <svg
      className="cancel-cartoon-svg"
      viewBox="0 0 260 170"
      role="img"
      aria-label={
        isDone
          ? "Cartoon delivery courier waving beside a cancelled parcel"
          : "Cartoon delivery courier holding a cancel sign next to a parcel box"
      }
    >
      {/* Pastel comic stage circle & gentle floating clouds */}
      <circle
        cx="130"
        cy="88"
        r="72"
        fill={isDone ? "#FFE5E5" : "#FFEBD4"}
        className="cancel-stage-halo"
      />
      <g className="cancel-cloud-drift" opacity="0.72" fill="#FFFFFF">
        <path d="M40 46 Q46 36 58 38 Q66 30 76 38 Q84 38 84 46 Z" />
        <path d="M180 54 Q185 45 196 47 Q203 40 212 47 Q219 47 219 54 Z" />
      </g>

      {/* Soft ground shadow ellipse */}
      <ellipse cx="128" cy="152" rx="84" ry="8" fill="rgba(28, 27, 30, 0.1)" />

      {/* Animated comic sparkles */}
      <g className="cancel-sparkle-group" strokeLinecap="round" strokeWidth="2.6">
        <path d="M36 66 L44 66 M40 62 L40 70" stroke="#D4030B" />
        <path d="M214 34 L222 34 M218 30 L218 38" stroke="#FDE10F" />
        <path d="M222 96 L228 96 M225 93 L225 99" stroke="#3898EC" />
      </g>

      {/* ── LEFT CHARACTER: 2D CARTOON PARCEL BUDDY ── */}
      <g className={isDone ? "cartoon-box-settled" : "cartoon-box-wobble"}>
        {/* Right 2.5D shaded box face */}
        <path
          d="M108 92 L123 86 L123 140 L108 148 Z"
          fill="#C5894B"
          stroke="#1C1B1E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Front kraft box face */}
        <rect
          x="52"
          y="92"
          width="56"
          height="56"
          rx="5"
          fill="#E4AF72"
          stroke="#1C1B1E"
          strokeWidth="2.8"
        />
        {/* Glossy comic highlight */}
        <path
          d="M58 100 L58 118"
          stroke="#F8D8AF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Top open/closed box lid flaps */}
        {isDone ? (
          <path
            d="M49 92 L65 82 L125 82 L109 92 Z"
            fill="#F0C289"
            stroke="#1C1B1E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <path
              d="M52 92 L41 80 L82 78 L82 92 Z"
              fill="#F0C289"
              stroke="#1C1B1E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M108 92 L123 79 L95 77 L82 92 Z"
              fill="#D49B5D"
              stroke="#1C1B1E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Red NORO tape strip */}
        <rect
          x="74"
          y="92"
          width="12"
          height="13"
          fill="#D4030B"
          stroke="#1C1B1E"
          strokeWidth="2.2"
        />

        {/* Cartoon Parcel Face */}
        {!isDone ? (
          <>
            {/* Blinking big cartoon eyes */}
            <g className="cartoon-blink-eyes">
              <ellipse cx="69" cy="118" rx="5.2" ry="6.2" fill="#FFFFFF" stroke="#1C1B1E" strokeWidth="2.2" />
              <ellipse cx="91" cy="118" rx="5.2" ry="6.2" fill="#FFFFFF" stroke="#1C1B1E" strokeWidth="2.2" />
              <circle cx="70" cy="119" r="2.6" fill="#1C1B1E" />
              <circle cx="92" cy="119" r="2.6" fill="#1C1B1E" />
              <circle cx="71" cy="117.6" r="0.9" fill="#FFFFFF" />
              <circle cx="93" cy="117.6" r="0.9" fill="#FFFFFF" />
            </g>
            {/* Worried curved eyebrows & cute tiny "o" mouth */}
            <path d="M63 109 Q68 106 73 109" fill="none" stroke="#1C1B1E" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M87 109 Q92 106 97 109" fill="none" stroke="#1C1B1E" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="80" cy="131" rx="3.4" ry="2.6" fill="#1C1B1E" />

            {/* Floating comic "?" above box */}
            <g className="cartoon-question-float">
              <circle cx="48" cy="54" r="10.5" fill="#FFFFFF" stroke="#1C1B1E" strokeWidth="2.4" />
              <text
                x="48"
                y="58.5"
                textAnchor="middle"
                fontSize="13"
                fontWeight="900"
                fill="#D4030B"
                fontFamily="Arial, sans-serif"
              >
                ?
              </text>
            </g>
          </>
        ) : (
          <>
            {/* Peaceful closed crescent eyes + animated CANCELLED comic ribbon stamp */}
            <path d="M64 114 Q69 118 74 114" fill="none" stroke="#1C1B1E" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M86 114 Q91 118 96 114" fill="none" stroke="#1C1B1E" strokeWidth="2.4" strokeLinecap="round" />
            <g className="cartoon-cancelled-stamp">
              <rect
                x="44"
                y="121"
                width="74"
                height="20"
                rx="4"
                fill="#FFFFFF"
                stroke="#D4030B"
                strokeWidth="2.6"
                transform="rotate(-9 81 131)"
              />
              <text
                x="81"
                y="134.5"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="900"
                letterSpacing="0.8"
                fill="#D4030B"
                fontFamily="Arial, sans-serif"
                transform="rotate(-9 81 131)"
              >
                CANCELLED
              </text>
            </g>
          </>
        )}
      </g>

      {/* ── RIGHT CHARACTER: 2D CARTOON NORO COURIER BUDDY ── */}
      <g className="cartoon-courier-rig">
        {/* Denim legs & chunky comic sneakers */}
        <rect x="150" y="116" width="11" height="24" rx="4" fill="#2A548E" stroke="#1C1B1E" strokeWidth="2.8" />
        <rect x="167" y="116" width="11" height="24" rx="4" fill="#2A548E" stroke="#1C1B1E" strokeWidth="2.8" />
        <ellipse cx="154" cy="144" rx="9" ry="5" fill="#1C1B1E" />
        <ellipse cx="174" cy="144" rx="9" ry="5" fill="#1C1B1E" />
        <path d="M148 145 L161 145 M167 145 L181 145" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />

        {/* Red NORO shirt torso */}
        <path
          d="M144 82 Q164 76 184 82 L187 118 Q187 122 181 122 L147 122 Q141 122 141 118 Z"
          fill="#D4030B"
          stroke="#1C1B1E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <text
          x="164"
          y="104"
          textAnchor="middle"
          fontSize="11"
          fontWeight="900"
          fill="#FDE10F"
          fontFamily="Arial, sans-serif"
        >
          NORO
        </text>

        {/* Left arm holding stop sign (confirm) OR waving goodbye (cancelled) */}
        {!isDone ? (
          <g className="cartoon-sign-arm">
            <path
              d="M182 88 L200 72"
              stroke="#F6C18E"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M182 88 L200 72"
              stroke="#1C1B1E"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Cartoon Cancel/Stop Sign Circle */}
            <g className="cartoon-cancel-sign">
              <line x1="200" y1="68" x2="200" y2="94" stroke="#1C1B1E" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="200" cy="56" r="15" fill="#D4030B" stroke="#1C1B1E" strokeWidth="2.8" />
              <path
                d="M194 50 L206 62 M206 50 L194 62"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
          </g>
        ) : (
          <g className="cartoon-wave-arm">
            <path
              d="M184 89 Q198 76 205 60"
              fill="none"
              stroke="#1C1B1E"
              strokeWidth="12.5"
              strokeLinecap="round"
            />
            <path
              d="M184 89 Q198 76 205 60"
              fill="none"
              stroke="#F6C18E"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <circle cx="206" cy="57" r="6" fill="#F6C18E" stroke="#1C1B1E" strokeWidth="2.6" />
          </g>
        )}

        {/* Courier forearm pointing calmly toward parcel */}
        <path
          d="M145 88 L130 98"
          stroke="#1C1B1E"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M145 88 L130 98"
          stroke="#F6C18E"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="129" cy="98" r="5" fill="#F6C18E" stroke="#1C1B1E" strokeWidth="2.5" />

        {/* Ears, Head, Rosy Cheeks, Eyes, Smile, Yellow Cap */}
        <circle cx="141" cy="59" r="5" fill="#F6C18E" stroke="#1C1B1E" strokeWidth="2.6" />
        <circle cx="187" cy="59" r="5" fill="#F6C18E" stroke="#1C1B1E" strokeWidth="2.6" />

        <ellipse
          cx="164"
          cy="58"
          rx="22"
          ry="20"
          fill="#F6C18E"
          stroke="#1C1B1E"
          strokeWidth="2.8"
        />
        {/* Cheeks */}
        <ellipse cx="149" cy="64" rx="4.2" ry="2.6" fill="#F48A7E" opacity="0.65" />
        <ellipse cx="179" cy="64" rx="4.2" ry="2.6" fill="#F48A7E" opacity="0.65" />

        {/* Courier Eyes */}
        <g className="cartoon-blink-eyes">
          <circle cx="156" cy="57" r="2.7" fill="#1C1B1E" />
          <circle cx="172" cy="57" r="2.7" fill="#1C1B1E" />
          <circle cx="157" cy="56" r="0.9" fill="#FFFFFF" />
          <circle cx="173" cy="56" r="0.9" fill="#FFFFFF" />
        </g>

        {/* Expressive Mouth */}
        {!isDone ? (
          <path d="M158 67 Q164 64 170 67" fill="none" stroke="#1C1B1E" strokeWidth="2.4" strokeLinecap="round" />
        ) : (
          <path
            d="M156 65 Q164 73 172 65 Z"
            fill="#FFFFFF"
            stroke="#1C1B1E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}

        {/* Signature NORO Yellow Baseball Cap */}
        <path
          d="M141 49 C142 30 154 24 164 24 C174 24 186 30 187 49 Z"
          fill="#FDE10F"
          stroke="#1C1B1E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* White cap highlight */}
        <path
          d="M149 42 Q153 31 163 29"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Cap visor brim */}
        <path
          d="M140 49 Q164 41 191 51 Q164 53 140 49 Z"
          fill="#E2C200"
          stroke="#1C1B1E"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </g>
    </svg>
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
