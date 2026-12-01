import { useEffect, useState } from "react";
import { X, Send, CheckCircle2, MessageCircleQuestion } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./CancelOrderModal.css";

const HELP_TOPICS = [
  "Where is my parcel?",
  "Delay or ETA update",
  "Billing / fare question",
  "Contact delivery partner",
];

/**
 * Animated 2D cartoon support agent wearing a NORO yellow cap and glowing headset
 * with gently floating chat bubble beside the parcel buddy.
 */
function SupportCartoonIllustration({ submitted }) {
  return (
    <svg
      className="cancel-cartoon-svg"
      viewBox="0 0 260 170"
      role="img"
      aria-label="Animated cartoon NORO customer support agent with headset"
    >
      <circle
        cx="130"
        cy="88"
        r="72"
        fill={submitted ? "#E7F8EE" : "#FFF1D6"}
      />
      <g className="cancel-cloud-drift" opacity="0.75" fill="#FFFFFF">
        <path d="M36 48 Q42 38 54 40 Q62 32 72 40 Q80 40 80 48 Z" />
        <path d="M184 54 Q190 45 201 47 Q208 40 217 47 Q224 47 224 54 Z" />
      </g>

      <ellipse cx="130" cy="152" rx="82" ry="8" fill="rgba(28, 27, 30, 0.1)" />

      {/* Sparkles */}
      <g className="cancel-sparkle-group" strokeLinecap="round" strokeWidth="2.6">
        <path d="M38 74 L46 74 M42 70 L42 78" stroke="#D4030B" />
        <path d="M214 34 L222 34 M218 30 L218 38" stroke="#22A06B" />
        <path d="M220 98 L226 98 M223 95 L223 101" stroke="#F59E0B" />
      </g>

      {/* Left floating comic chat bubble with animated typing dots or checkmark */}
      <g className="cartoon-question-float">
        <rect
          x="36"
          y="40"
          width="56"
          height="32"
          rx="12"
          fill="#FFFFFF"
          stroke="#1C1B1E"
          strokeWidth="2.6"
        />
        <path
          d="M74 71 L80 80 L65 71 Z"
          fill="#FFFFFF"
          stroke="#1C1B1E"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <line x1="65" y1="71" x2="75" y2="71" stroke="#FFFFFF" strokeWidth="3.4" />
        {submitted ? (
          <path
            d="M55 56 L61 62 L73 49"
            fill="none"
            stroke="#15803D"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <g fill="#D4030B">
            <circle cx="53" cy="56" r="3" className="support-dot-1" />
            <circle cx="64" cy="56" r="3" className="support-dot-2" />
            <circle cx="75" cy="56" r="3" className="support-dot-3" />
          </g>
        )}
      </g>

      {/* Cute little parcel resting on left side */}
      <g className="cartoon-courier-rig">
        <rect
          x="52"
          y="98"
          width="46"
          height="46"
          rx="5"
          fill="#E4AF72"
          stroke="#1C1B1E"
          strokeWidth="2.8"
        />
        <path
          d="M98 98 L110 92 L110 138 L98 144 Z"
          fill="#C5894B"
          stroke="#1C1B1E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <rect x="69" y="98" width="11" height="12" fill="#D4030B" stroke="#1C1B1E" strokeWidth="2.2" />
        <g className="cartoon-blink-eyes">
          <circle cx="67" cy="122" r="2.5" fill="#1C1B1E" />
          <circle cx="83" cy="122" r="2.5" fill="#1C1B1E" />
        </g>
        <path d="M70 130 Q75 135 80 130" fill="none" stroke="#1C1B1E" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Friendly NORO Cartoon Support Agent */}
      <g className="cartoon-courier-rig">
        {/* Torso */}
        <path
          d="M134 92 Q160 85 186 92 L190 144 Q190 148 183 148 L137 148 Q130 148 130 144 Z"
          fill="#D4030B"
          stroke="#1C1B1E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <text
          x="160"
          y="120"
          textAnchor="middle"
          fontSize="11"
          fontWeight="900"
          fill="#FDE10F"
          fontFamily="Arial, sans-serif"
        >
          SUPPORT
        </text>

        {/* Waving helping hand */}
        <g className="cartoon-wave-arm">
          <path
            d="M185 100 Q200 84 206 66"
            fill="none"
            stroke="#1C1B1E"
            strokeWidth="12.5"
            strokeLinecap="round"
          />
          <path
            d="M185 100 Q200 84 206 66"
            fill="none"
            stroke="#F6C18E"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <circle cx="207" cy="63" r="6" fill="#F6C18E" stroke="#1C1B1E" strokeWidth="2.6" />
        </g>

        {/* Headset Band over cap */}
        <path
          d="M135 58 C135 28 185 28 185 58"
          fill="none"
          stroke="#1C1B1E"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Head */}
        <ellipse
          cx="160"
          cy="60"
          rx="22"
          ry="20"
          fill="#F6C18E"
          stroke="#1C1B1E"
          strokeWidth="2.8"
        />
        <ellipse cx="145" cy="66" rx="4" ry="2.5" fill="#F48A7E" opacity="0.65" />
        <ellipse cx="175" cy="66" rx="4" ry="2.5" fill="#F48A7E" opacity="0.65" />

        {/* Friendly blinking eyes + big smile */}
        <g className="cartoon-blink-eyes">
          <circle cx="152" cy="59" r="2.7" fill="#1C1B1E" />
          <circle cx="168" cy="59" r="2.7" fill="#1C1B1E" />
          <circle cx="153" cy="58" r="0.9" fill="#FFFFFF" />
          <circle cx="169" cy="58" r="0.9" fill="#FFFFFF" />
        </g>
        <path
          d="M152 67 Q160 75 168 67 Z"
          fill="#FFFFFF"
          stroke="#1C1B1E"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Signature NORO Yellow Cap */}
        <path
          d="M137 51 C138 32 150 26 160 26 C170 26 182 32 183 51 Z"
          fill="#FDE10F"
          stroke="#1C1B1E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M145 44 Q149 33 159 31"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M136 51 Q160 43 187 53 Q160 55 136 51 Z"
          fill="#E2C200"
          stroke="#1C1B1E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Headset ear cups & boom mic */}
        <rect x="132" y="53" width="8" height="14" rx="4" fill="#D4030B" stroke="#1C1B1E" strokeWidth="2.4" />
        <rect x="180" y="53" width="8" height="14" rx="4" fill="#D4030B" stroke="#1C1B1E" strokeWidth="2.4" />
        <path
          d="M136 65 Q138 75 151 74"
          fill="none"
          stroke="#1C1B1E"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="152" cy="74" r="2.6" fill="#1C1B1E" />
      </g>
    </svg>
  );
}

/**
 * Animated order support dialog triggered by the animated Help button on Order Details.
 */
export default function OrderSupportModal({ isOpen, order, onClose }) {
  const navigate = useNavigate();
  const [topic, setTopic] = useState(HELP_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTopic(HELP_TOPICS[0]);
    setMessage("");
    setSubmitted(false);
  }, [isOpen, order?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ticketNumber = `SUP-${(order?.trackingNumber || "10246").replace(/\D+/g, "") || "10246"}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      className="cancel-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      onClick={onClose}
    >
      <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="cancel-modal-close"
          aria-label="Close help dialog"
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="cancel-cartoon-stage">
          <SupportCartoonIllustration submitted={submitted} />
        </div>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="cancel-modal-body">
            <div className="cancel-modal-header">
              <span className="cancel-order-pill">
                <MessageCircleQuestion size={13} />
                {order?.trackingNumber || "Order Support"}
              </span>
              <h2 id="support-modal-title">How can we help?</h2>
              <p>Our operations team monitors live orders 24/7 and replies in minutes.</p>
            </div>

            <div className="cancel-reason-chips" role="group" aria-label="Help topics">
              {HELP_TOPICS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`cancel-reason-chip ${topic === item ? "selected" : ""}`}
                  onClick={() => setTopic(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="cancel-input-group">
              <label htmlFor="support-note-input">Additional note (optional)</label>
              <textarea
                id="support-note-input"
                rows={2}
                placeholder="Tell our support agent a quick detail..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="cancel-modal-actions">
              <button
                type="button"
                className="cancel-keep-btn"
                onClick={() => navigate("/customer/support", { state: { orderId: order?.trackingNumber } })}
              >
                Help Center
              </button>
              <button type="submit" className="cancel-confirm-btn">
                <Send size={15} />
                Send Request
              </button>
            </div>
          </form>
        ) : (
          <div className="cancel-modal-body cancel-success-body">
            <div className="cancel-modal-header">
              <span className="support-ticket-pill">
                <CheckCircle2 size={14} />
                Ticket {ticketNumber} Opened
              </span>
              <h2 id="support-modal-title">Help is on the way!</h2>
              <p>
                Our operations specialist has received your request regarding{" "}
                <strong>{topic}</strong> for{" "}
                <strong>{order?.trackingNumber || "your order"}</strong>.
              </p>
            </div>

            <button type="button" className="cancel-done-btn" onClick={onClose}>
              Got It
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
