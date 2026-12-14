import { useEffect, useState } from "react";
import { ArrowLeft, BarChart3, Loader2, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../api/client";

function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminApi.getReports().catch(() => null),
      adminApi.getAuditLogs(1, 25).catch(() => ({ logs: [] })),
    ])
      .then(([rep, audit]) => {
        setReports(rep);
        setAuditLogs(audit?.logs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const totals = reports?.totals || {};

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/admin")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Reports & Audit Logs</h1>
          <p>Financial totals, breakdowns & security audit trail</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : (
          <>
            <section className="form-card" style={{ marginBottom: "16px" }}>
              <div className="card-heading">
                <div className="card-heading-icon"><BarChart3 size={20} /></div>
                <div>
                  <h2>Financial Summary</h2>
                  <p>Settled payments, refunds & commissions</p>
                </div>
              </div>
              <div className="fare-row">
                <span>Successful Payments</span>
                <strong>₹{(totals.successfulPaymentsPaise || 0) / 100}</strong>
              </div>
              <div className="fare-row">
                <span>Delivered Gross Revenue</span>
                <strong>₹{(totals.grossDeliveredPaise || 0) / 100}</strong>
              </div>
              <div className="fare-row">
                <span>Platform Commission (20%)</span>
                <strong>₹{(totals.platformCommissionPaise || 0) / 100}</strong>
              </div>
              <div className="fare-row">
                <span>Partner Net Earnings (80%)</span>
                <strong>₹{(totals.partnerNetPaise || 0) / 100}</strong>
              </div>
              <div className="fare-row">
                <span>Processed Refunds ({totals.refundCount || 0})</span>
                <strong style={{ color: "#b91c1c" }}>₹{(totals.refundedPaise || 0) / 100}</strong>
              </div>
            </section>

            <section className="form-card" style={{ marginBottom: "16px" }}>
              <h2 style={{ fontSize: "16px", marginBottom: "10px" }}>Orders by Status</h2>
              {(reports?.ordersByStatus || []).map((row) => (
                <div key={row.status} className="fare-row">
                  <span>{row.status} ({row.count})</span>
                  <strong>₹{(row.totalPaise || 0) / 100}</strong>
                </div>
              ))}
            </section>

            <section className="form-card">
              <div className="card-heading">
                <div className="card-heading-icon"><Shield size={20} /></div>
                <div>
                  <h2>Recent Audit Logs</h2>
                  <p>Last {auditLogs.length} sensitive system events</p>
                </div>
              </div>
              {auditLogs.length === 0 ? (
                <p style={{ color: "#666", fontSize: "13px" }}>No audit logs recorded yet.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {auditLogs.map((log) => (
                    <div key={log.id} style={{ borderBottom: "1px solid #eee", paddingBottom: "8px", fontSize: "12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <strong>{log.action}</strong>
                        <span style={{ color: "#888" }}>{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                      <div style={{ color: "#555" }}>
                        Entity: {log.entity} {log.entityId ? `(${log.entityId.slice(0, 8)}...)` : ""} · Actor: {log.actor?.name || "System"} ({log.actor?.role || "N/A"})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Reports;
