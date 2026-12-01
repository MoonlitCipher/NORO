import { useEffect, useState } from "react";
import { X, Send, CheckCircle2, MessageCircleQuestion } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { submitSupportTicket } from "../utils/supportTickets";
import HelpCartoonIcon from "./HelpCartoonIcon";
import orderSupportIdleImg from "./theme/order-support-idle.svg";
import orderSupportSentImg from "./theme/order-support-sent.svg";
import "./CancelOrderModal.css";

const HELP_TOPICS = [
  "Where is my parcel?",
  "Delay or ETA update",
  "Billing / fare question",
  "Contact delivery partner",
];

/**
 * Animated 2D cartoon support scene backed by local images ./theme/order-support-idle.svg
 * and ./theme/order-support-sent.svg.
 */
function SupportCartoonIllustration({ submitted }) {
  return (
    <img
      className="cancel-cartoon-svg"
      src={submitted ? orderSupportSentImg : orderSupportIdleImg}
      width={250}
      height={163}
      alt="Animated cartoon NORO customer support agent with headset"
    />
  );
}

/**
 * Animated order support dialog triggered by the animated Help button on Order Details.
 */
export default function OrderSupportModal({ isOpen, order, onClose }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState(HELP_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setTopic(HELP_TOPICS[0]);
    setMessage("");
    setSubmitting(false);
    setSubmitted(false);
    setCreatedTicket(null);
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

  const fallbackTicketCode = `SUP-${(order?.trackingNumber || "10246").replace(/\D+/g, "") || "10246"}`;
  const ticketNumber = createdTicket?.code || (createdTicket?.id ? `SUP-${String(createdTicket.id).slice(-5).toUpperCase()}` : fallbackTicketCode);
  const canOpenHelpCenter = !user?.role || user.role === "CUSTOMER";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { ticket } = await submitSupportTicket({
        subject: topic,
        message: message.trim() || `Support request regarding ${topic}`,
        orderId: order?.id || order?.trackingNumber,
        trackingNumber: order?.trackingNumber,
        priority: "MEDIUM",
        user,
      });
      setCreatedTicket(ticket);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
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
              {canOpenHelpCenter && (
                <button
                  type="button"
                  className="cancel-keep-btn"
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                  onClick={() => {
                    onClose();
                    navigate("/customer/support", { state: order?.trackingNumber ? { orderId: order.trackingNumber } : undefined });
                  }}
                >
                  <HelpCartoonIcon size={20} />
                  Help Center
                </button>
              )}
              <button type="submit" className="cancel-confirm-btn" disabled={submitting}>
                <Send size={15} />
                {submitting ? "Sending..." : "Send Request"}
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
