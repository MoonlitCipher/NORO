import { useEffect, useState } from "react";
import { ArrowLeft, CreditCard, Loader2, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi, paymentsApi } from "../../api/client";

function Payments() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refundingId, setRefundingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminApi.getPayments();
      setPayments(list || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRefund = async (payment) => {
    const refundedSoFar = (payment.refunds || [])
      .filter((r) => r.status !== "FAILED")
      .reduce((sum, r) => sum + r.amountPaise, 0);
    const maxRupees = (payment.amountPaise - refundedSoFar) / 100;
    if (maxRupees <= 0) {
      alert("This payment has already been fully refunded.");
      return;
    }

    const amountStr = prompt(`Enter refund amount in ₹ (max ₹${maxRupees}):`, String(maxRupees));
    if (!amountStr) return;
    const amountPaise = Math.round(Number(amountStr) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100 || amountPaise > payment.amountPaise - refundedSoFar) {
      alert("Invalid refund amount.");
      return;
    }

    const reason = prompt("Enter refund reason:", "Operations refund");
    if (!reason?.trim()) return;

    setRefundingId(payment.id);
    try {
      await paymentsApi.refund({ paymentId: payment.id, amountPaise, reason: reason.trim() });
      alert("Refund processed successfully!");
      await load();
    } catch (err) {
      alert(err.message || "Refund failed");
    } finally {
      setRefundingId(null);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/admin")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Payments & Refunds</h1>
          <p>Transaction ledger & refund control</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : payments.length === 0 ? (
          <div className="form-card" style={{ textAlign: "center", padding: "32px" }}>
            <CreditCard size={32} color="#888" style={{ margin: "0 auto 8px" }} />
            <p style={{ margin: 0, color: "#666" }}>No payments recorded yet.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {payments.map((p) => {
              const refundedPaise = (p.refunds || [])
                .filter((r) => r.status !== "FAILED")
                .reduce((s, r) => s + r.amountPaise, 0);
              const canRefund = p.status === "SUCCESS" && refundedPaise < p.amountPaise;

              return (
                <div key={p.id} className="form-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <strong>{p.order?.trackingNumber || p.orderId}</strong>
                    <strong style={{ color: "#16a34a" }}>₹{p.amountPaise / 100}</strong>
                  </div>
                  <div style={{ fontSize: "13px", color: "#555" }}>
                    {p.order?.customer?.name} ({p.order?.customer?.phone}) · {p.method} · {p.provider}
                  </div>
                  <div style={{ fontSize: "12px", color: "#777", marginTop: "4px" }}>
                    Ref: {p.providerTxnId || "—"} · {new Date(p.createdAt).toLocaleString()}
                  </div>

                  {refundedPaise > 0 && (
                    <div style={{ fontSize: "12px", color: "#b91c1c", marginTop: "4px" }}>
                      Refunded: ₹{refundedPaise / 100}
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px" }}>
                    <span className="status-badge">{p.status}</span>
                    {canRefund && (
                      <button
                        type="button"
                        disabled={refundingId === p.id}
                        onClick={() => handleRefund(p)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          background: "#fee2e2",
                          color: "#b91c1c",
                          border: "none",
                          borderRadius: "8px",
                          padding: "6px 12px",
                          fontWeight: "700",
                          fontSize: "12px",
                        }}
                      >
                        <RotateCcw size={13} /> {refundingId === p.id ? "Refunding..." : "Issue Refund"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default Payments;
