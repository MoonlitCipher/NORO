import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supportApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { readDemoTickets, saveDemoTickets } from "../../utils/supportTickets";
import "../../components/CancelOrderModal.css";

const QUICK_REPLIES = [
  "Partner contacted — parcel will arrive within the updated ETA.",
  "Issue reviewed with operations desk and resolved.",
  "Billing/fare adjustment verified and queued to your account.",
  "We are checking this live and will update you shortly.",
];

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "OPEN", label: "Open" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "RESOLVED", label: "Resolved" },
  { key: "CLOSED", label: "Closed" },
];

function getStatusBadgeStyle(status) {
  switch (status) {
    case "RESOLVED":
      return { background: "#dcfce7", color: "#166534" };
    case "CLOSED":
      return { background: "#f3f4f6", color: "#4b5563" };
    case "IN_PROGRESS":
      return { background: "#dbeafe", color: "#1d4ed8" };
    default:
      return { background: "#fee2e2", color: "#b91c1c" };
  }
}

function getPriorityBadgeStyle(priority) {
  switch (priority) {
    case "URGENT":
      return { background: "#7f1d1d", color: "#ffffff" };
    case "HIGH":
      return { background: "#ffedd5", color: "#c2410c" };
    case "LOW":
      return { background: "#f3f4f6", color: "#4b5563" };
    default:
      return { background: "#fef9c3", color: "#854d0e" };
  }
}

function AdminTickets() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [targetStatus, setTargetStatus] = useState("RESOLVED");
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const remote = await supportApi.getTickets();
      const local = readDemoTickets();
      setTickets([...(Array.isArray(remote) ? remote : []), ...local]);
    } catch (err) {
      console.warn("Could not fetch remote tickets, showing local submissions", err);
      setTickets(readDemoTickets());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const counts = useMemo(() => {
    return tickets.reduce(
      (acc, t) => {
        acc.total += 1;
        if (t.status === "OPEN") acc.open += 1;
        else if (t.status === "IN_PROGRESS") acc.inProgress += 1;
        else if (t.status === "RESOLVED" || t.status === "CLOSED") acc.solved += 1;
        return acc;
      },
      { total: 0, open: 0, inProgress: 0, solved: 0 },
    );
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        t.subject,
        t.message,
        t.response,
        t.user?.name,
        t.user?.phone,
        t.user?.role,
        t.order?.trackingNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [tickets, statusFilter, search]);

  const openReviewModal = (ticket) => {
    setActiveTicket(ticket);
    setReplyText(ticket.response || QUICK_REPLIES[1]);
    setTargetStatus(ticket.status === "CLOSED" ? "CLOSED" : "RESOLVED");
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSubmitting(true);
    setBanner(null);

    try {
      let updated;
      if (activeTicket.isLocalDemo) {
        updated = {
          ...activeTicket,
          response: replyText.trim(),
          status: targetStatus,
          respondedAt: new Date().toISOString(),
        };
        const nextLocal = readDemoTickets().map((item) =>
          item.id === activeTicket.id ? updated : item,
        );
        saveDemoTickets(nextLocal);
      } else {
        updated = await supportApi.replyTicket(activeTicket.id, {
          response: replyText.trim(),
          status: targetStatus,
        });
      }

      setTickets((prev) =>
        prev.map((item) => (item.id === activeTicket.id ? updated : item)),
      );
      setBanner({
        type: "success",
        text: `Ticket "${activeTicket.subject}" marked as ${targetStatus.replace(/_/g, " ")}.`,
      });
      setActiveTicket(null);
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Failed to update ticket status.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <button className="back-btn" onClick={() => navigate("/admin")}>
            <ArrowLeft size={21} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>Support Ticket Console</h1>
            <p>Review & solve customer and partner tickets</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={loadTickets}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
            aria-label="Refresh tickets"
            title="Refresh tickets"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {banner && (
          <div
            className={`noro-banner-alert ${banner.type === "error" ? "is-error" : "is-success"}`}
            role="status"
          >
            {banner.type === "error" ? <ShieldAlert size={17} /> : <CheckCircle2 size={17} />}
            <span>{banner.text}</span>
          </div>
        )}

        {/* TICKET SUMMARY COUNTERS */}
        <section className="noro-partner-stat-grid noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div className="noro-partner-stat-tile">
            <span>Open Tickets</span>
            <strong style={{ color: counts.open > 0 ? "#dc2626" : "#171717" }}>
              {counts.open}
            </strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>In Progress</span>
            <strong style={{ color: "#1d4ed8" }}>{counts.inProgress}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Resolved</span>
            <strong style={{ color: "#16a34a" }}>{counts.solved}</strong>
          </div>
        </section>

        {/* SEARCH & FILTERS */}
        <div
          className="auth-input"
          style={{
            marginBottom: "12px",
            background: "#fff",
            padding: "8px 12px",
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Search size={18} color="#888" />
          <input
            type="text"
            placeholder="Search by subject, customer/partner name, phone, or tracking ID..."
            style={{ border: "none", outline: "none", width: "100%" }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="tickets-filter-bar" role="tablist" aria-label="Ticket status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className={`tickets-filter-pill ${statusFilter === tab.key ? "is-active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TICKET LIST */}
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} style={{ margin: "0 auto 10px" }} />
            <p>Loading support tickets...</p>
          </div>
        ) : filteredTickets.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {filteredTickets.map((ticket, idx) => (
              <article
                key={ticket.id}
                className="ticket-console-card noro-anim-card"
                style={{ animationDelay: `${Math.min(idx * 55, 280)}ms` }}
              >
                <div className="ticket-console-head">
                  <div className="ticket-badge-row">
                    <span className="ticket-pill" style={getStatusBadgeStyle(ticket.status)}>
                      {ticket.status.replace(/_/g, " ")}
                    </span>
                    <span className="ticket-pill" style={getPriorityBadgeStyle(ticket.priority)}>
                      {ticket.priority || "MEDIUM"}
                    </span>
                    {ticket.order?.trackingNumber && (
                      <span
                        className="ticket-pill"
                        style={{ background: "#fff8d6", color: "#7d5c00" }}
                      >
                        {ticket.order.trackingNumber}
                      </span>
                    )}
                  </div>
                  <small style={{ color: "#78716c", fontSize: "11px" }}>
                    {new Date(ticket.createdAt).toLocaleString()}
                  </small>
                </div>

                <div>
                  <strong style={{ fontSize: "15.5px", color: "#171717", display: "block" }}>
                    {ticket.subject}
                  </strong>
                  <p style={{ margin: "5px 0 0", fontSize: "13.5px", color: "#44403c", lineHeight: 1.45 }}>
                    {ticket.message}
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px", fontSize: "12px", color: "#57534e" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    <UserCheck size={14} />
                    <b>{ticket.user?.name || "Customer"}</b> ({ticket.user?.role || "CUSTOMER"})
                    {ticket.user?.phone ? ` · ${ticket.user.phone}` : ""}
                  </span>
                </div>

                {ticket.response && (
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: "10px",
                      padding: "9px 12px",
                      fontSize: "12.5px",
                      color: "#166534",
                    }}
                  >
                    <b>Resolution Note:</b> {ticket.response}
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="continue-btn"
                    style={{
                      padding: "9px 16px",
                      width: "auto",
                      background:
                        ticket.status === "RESOLVED" || ticket.status === "CLOSED"
                          ? "#171717"
                          : "#d4030b",
                      color:
                        ticket.status === "RESOLVED" || ticket.status === "CLOSED"
                          ? "#fde10f"
                          : "#ffffff",
                      fontSize: "13px",
                    }}
                    onClick={() => openReviewModal(ticket)}
                  >
                    <MessageSquare size={15} />
                    {ticket.status === "RESOLVED" || ticket.status === "CLOSED"
                      ? "Update Resolution"
                      : "Review & Solve"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "40px 20px", background: "#fff", borderRadius: "16px", border: "1px solid #ece7dc" }}>
            <Clock3 size={40} color="#888" style={{ margin: "0 auto 10px" }} />
            <h3 style={{ margin: "4px 0" }}>No Tickets Found</h3>
            <p style={{ color: "#777", fontSize: "13.5px" }}>
              Customer and partner support requests will appear here for review.
            </p>
          </div>
        )}
      </main>
      <PageHelpButton />

      {activeTicket && (
        <div
          className="cancel-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-resolve-title"
          onClick={() => (!submitting ? setActiveTicket(null) : undefined)}
        >
          <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="cancel-modal-close"
              aria-label="Close ticket modal"
              onClick={() => setActiveTicket(null)}
              disabled={submitting}
            >
              <X size={18} />
            </button>

            <form className="cancel-modal-body" onSubmit={handleResolveSubmit}>
              <div className="cancel-modal-header">
                <span className="cancel-order-pill">
                  <MessageSquare size={13} />
                  {activeTicket.order?.trackingNumber || activeTicket.user?.role || "Support Ticket"}
                </span>
                <h2 id="ticket-resolve-title">{activeTicket.subject}</h2>
                <p>{activeTicket.message}</p>
              </div>

              <div className="cancel-reason-chips" role="group" aria-label="Quick responses">
                {QUICK_REPLIES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`cancel-reason-chip ${replyText === preset ? "selected" : ""}`}
                    onClick={() => setReplyText(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="cancel-input-group">
                <label htmlFor="ticket-status-select">Set ticket status</label>
                <select
                  id="ticket-status-select"
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #dfd8ca",
                    fontSize: "13px",
                    fontWeight: "700",
                    background: "#faf9f5",
                  }}
                >
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>

              <div className="cancel-input-group">
                <label htmlFor="ticket-reply-input">Resolution note to requester</label>
                <textarea
                  id="ticket-reply-input"
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your response or action taken..."
                  required
                />
              </div>

              <div className="cancel-modal-actions">
                <button
                  type="button"
                  className="cancel-keep-btn"
                  onClick={() => setActiveTicket(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cancel-done-btn"
                  style={{ background: "#16a34a", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                  disabled={submitting}
                >
                  <Send size={15} />
                  {submitting ? "Saving..." : "Submit Resolution"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminTickets;
