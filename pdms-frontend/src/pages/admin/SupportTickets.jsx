import { useEffect, useState } from "react";
import { ArrowLeft, Headphones, Loader2, Send } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supportApi } from "../../api/client";

function SupportTickets() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTicketId, setActiveTicketId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyStatus, setReplyStatus] = useState("RESOLVED");
  const [sending, setSending] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await supportApi.getTickets();
      setTickets(list || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleReply = async (e, ticketId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await supportApi.replyTicket(ticketId, {
        response: replyText.trim(),
        status: replyStatus,
      });
      setActiveTicketId(null);
      setReplyText("");
      await load();
    } catch (err) {
      alert(err.message || "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/admin")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Support Tickets</h1>
          <p>Customer & partner helpdesk queue</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : tickets.length === 0 ? (
          <div className="form-card" style={{ textAlign: "center", padding: "32px" }}>
            <Headphones size={32} color="#888" style={{ margin: "0 auto 8px" }} />
            <p style={{ margin: 0, color: "#666" }}>No support tickets open.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {tickets.map((t) => (
              <div key={t.id} className="form-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <strong>{t.subject}</strong>
                  <span className="status-badge">{t.status} · {t.priority}</span>
                </div>
                <div style={{ fontSize: "12px", color: "#666", marginBottom: "6px" }}>
                  From: <b>{t.user?.name}</b> ({t.user?.role} · {t.user?.phone})
                  {t.order?.trackingNumber ? ` · Order ${t.order.trackingNumber}` : ""}
                </div>
                <p style={{ fontSize: "14px", color: "#333", margin: "6px 0" }}>{t.message}</p>

                {t.response && (
                  <div style={{ background: "#f0fdf4", color: "#166534", padding: "8px 10px", borderRadius: "8px", fontSize: "13px", marginTop: "8px" }}>
                    <b>Response:</b> {t.response}
                  </div>
                )}

                {activeTicketId === t.id ? (
                  <form onSubmit={(e) => handleReply(e, t.id)} style={{ marginTop: "10px", display: "grid", gap: "8px" }}>
                    <textarea
                      rows={3}
                      placeholder="Write response..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      required
                      style={{ padding: "8px", borderRadius: "8px", border: "1px solid #ddd" }}
                    />
                    <div style={{ display: "flex", gap: "8px" }}>
                      <select
                        value={replyStatus}
                        onChange={(e) => setReplyStatus(e.target.value)}
                        style={{ padding: "8px", borderRadius: "8px", border: "1px solid #ddd" }}
                      >
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="CLOSED">Closed</option>
                      </select>
                      <button
                        type="submit"
                        disabled={sending}
                        style={{ flex: 1, border: "none", borderRadius: "8px", background: "#22c55e", color: "#fff", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                      >
                        <Send size={14} /> {sending ? "Sending..." : "Send Reply"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTicketId(null)}
                        style={{ border: "none", borderRadius: "8px", padding: "8px 12px", background: "#eee" }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTicketId(t.id);
                      setReplyText(t.response || "");
                    }}
                    style={{ marginTop: "10px", width: "100%", padding: "8px", background: "#FDE10F", border: "none", borderRadius: "8px", fontWeight: "700" }}
                  >
                    {t.response ? "Update Reply" : "Reply to Ticket"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default SupportTickets;
