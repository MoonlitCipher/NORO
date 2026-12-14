import { useEffect, useState } from "react";
import { ArrowLeft, AlertCircle, CheckCircle2, Headphones, Loader2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { ordersApi, supportApi } from "../../api/client";

function Support() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryOrderId = new URLSearchParams(location.search).get("orderId") || "";

  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [orderId, setOrderId] = useState(queryOrderId);
  const [subject, setSubject] = useState("Delivery is delayed");
  const [priority, setPriority] = useState("MEDIUM");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, ticketList] = await Promise.all([
        ordersApi.list({ limit: 20 }).catch(() => ({ orders: [] })),
        supportApi.getTickets().catch(() => []),
      ]);
      setOrders(ordRes?.orders || []);
      setTickets(ticketList || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!message.trim()) {
      setError("Please describe your issue.");
      return;
    }

    setSubmitting(true);
    try {
      await supportApi.createTicket({
        orderId: orderId || undefined,
        subject,
        priority,
        message: message.trim(),
      });
      setMessage("");
      setSuccess("Support ticket created. Our operations team will respond shortly.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to submit support ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Help & Support</h1>
          <p>Submit and track support tickets</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {success && (
          <div style={{ background: "#dcfce7", color: "#166534", padding: "12px", borderRadius: "10px", marginBottom: "14px", display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
            <CheckCircle2 size={18} />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div style={{ background: "#fee2e2", color: "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "14px", display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form className="form-card" onSubmit={handleSubmit} style={{ marginBottom: "18px" }}>
          <div className="card-heading">
            <div className="card-heading-icon"><Headphones size={20} /></div>
            <div>
              <h2>New Support Ticket</h2>
              <p>Reach the NORO operations desk</p>
            </div>
          </div>

          <label className="field-label">Related Order (optional)</label>
          <select
            className="form-select"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
          >
            <option value="">General Inquiry</option>
            {orders.map((ord) => (
              <option key={ord.id} value={ord.id}>
                {ord.trackingNumber} · {ord.status}
              </option>
            ))}
          </select>

          <label className="field-label">Issue Type</label>
          <select
            className="form-select"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
          >
            <option value="Delivery is delayed">Delivery is delayed</option>
            <option value="Payment or refund issue">Payment or refund issue</option>
            <option value="Package condition concern">Package condition concern</option>
            <option value="Account or address support">Account or address support</option>
          </select>

          <label className="field-label">Priority</label>
          <select
            className="form-select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>

          <label className="field-label">Details</label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe what happened..."
            required
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "14px" }}
          />

          <button className="continue-btn" type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>

        <section className="form-card">
          <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>My Tickets</h2>
          {loading ? (
            <div style={{ textAlign: "center", padding: "20px" }}>
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : tickets.length === 0 ? (
            <p style={{ color: "#666", fontSize: "14px" }}>No support tickets submitted yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {tickets.map((t) => (
                <div key={t.id} style={{ borderBottom: "1px solid #eee", paddingBottom: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong>{t.subject}</strong>
                    <span className="status-badge">{t.status}</span>
                  </div>
                  {t.order?.trackingNumber && (
                    <small style={{ color: "#666", display: "block" }}>Order: {t.order.trackingNumber}</small>
                  )}
                  <p style={{ margin: "6px 0", fontSize: "13px", color: "#444" }}>{t.message}</p>
                  {t.response && (
                    <div style={{ background: "#f0fdf4", color: "#166534", padding: "8px 10px", borderRadius: "8px", fontSize: "12px" }}>
                      <b>Operations Reply:</b> {t.response}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Support;
