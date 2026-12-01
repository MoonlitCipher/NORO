import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, CreditCard, Loader2, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { earningsApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function Settlements() {
  const navigate = useNavigate();
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [errorBanner, setErrorBanner] = useState("");
  const [paidModal, setPaidModal] = useState(null);

  const fetchSettlements = async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const list = await earningsApi.getAllSettlements();
      setSettlements(list || []);
    } catch (e) {
      setErrorBanner(e.message || "Could not load settlement requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  const stats = useMemo(
    () =>
      settlements.reduce(
        (acc, s) => {
          if (s.status === "COMPLETED") {
            acc.completed += 1;
            acc.paidRupees += s.amountPaise / 100;
          } else {
            acc.pending += 1;
          }
          return acc;
        },
        { pending: 0, completed: 0, paidRupees: 0 },
      ),
    [settlements],
  );

  const handleProcess = async (s) => {
    setProcessingId(s.id);
    setErrorBanner("");
    try {
      await earningsApi.processSettlement(s.id);
      await fetchSettlements();
      setPaidModal({
        partnerName: s.partner?.user?.name || "Partner",
        amountRupees: s.amountPaise / 100,
      });
    } catch (e) {
      setErrorBanner(e.message || "Failed to process settlement.");
    } finally {
      setProcessingId(null);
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
            <h1>Partner Settlements</h1>
            <p>Bank payouts &amp; commission disbursement</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={fetchSettlements}
            aria-label="Refresh settlements"
            title="Refresh settlements"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <section className="noro-partner-stat-grid noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div className="noro-partner-stat-tile">
            <span>Pending</span>
            <strong style={{ color: "#d97706" }}>{stats.pending}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Completed</span>
            <strong style={{ color: "#16a34a" }}>{stats.completed}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Disbursed</span>
            <strong>₹{stats.paidRupees}</strong>
          </div>
        </section>

        {errorBanner && (
          <div
            role="alert"
            className="noro-anim-card"
            style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: "11px 14px",
              borderRadius: "12px",
              fontSize: "13px",
              fontWeight: "600",
              marginBottom: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorBanner}</span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : settlements.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {settlements.map((s, idx) => (
              <div
                key={s.id}
                className="form-card noro-anim-card"
                style={{ padding: "16px", animationDelay: `${Math.min((idx + 1) * 55, 340)}ms` }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", gap: "10px" }}>
                  <div style={{ minWidth: 0 }}>
                    <strong>{s.partner?.user?.name || "Partner"}</strong>
                    <br />
                    <small style={{ color: "#666" }}>Ref: {s.referenceNumber || s.id.slice(0, 8)}</small>
                  </div>
                  <strong style={{ fontSize: "18px", color: "#16a34a", flexShrink: 0 }}>
                    ₹{s.amountPaise / 100}
                  </strong>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginTop: "10px" }}>
                  <span
                    style={{
                      fontSize: "11.5px",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: s.status === "COMPLETED" ? "#dcfce7" : "#fef3c7",
                      color: s.status === "COMPLETED" ? "#166534" : "#92400e",
                      fontWeight: "800",
                    }}
                  >
                    {s.status}
                  </span>

                  {s.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => handleProcess(s)}
                      disabled={processingId === s.id}
                      style={{
                        padding: "8px 14px",
                        background: "#16a34a",
                        color: "#fff",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: "bold",
                        cursor: processingId === s.id ? "not-allowed" : "pointer",
                      }}
                    >
                      {processingId === s.id ? "Processing..." : "Approve & Pay"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="form-card noro-anim-card" style={{ textAlign: "center", padding: "40px 20px" }}>
            <CreditCard size={40} color="#888" style={{ margin: "0 auto 12px" }} />
            <h3>No Settlements Pending</h3>
            <p style={{ color: "#666" }}>Payout requests will show up here.</p>
          </div>
        )}
      </main>
      <PageHelpButton />

      <NoroActionModal
        isOpen={Boolean(paidModal)}
        mode="result"
        scene="payoutTransfer"
        pillVariant="success"
        pillText="Settlement Completed"
        title="Payout Processed!"
        description={`Disbursed ₹${paidModal?.amountRupees || 0} to ${paidModal?.partnerName || "the partner"}'s registered bank account.`}
        confirmLabel="Done"
        confirmVariant="green"
        onConfirm={() => setPaidModal(null)}
        onClose={() => setPaidModal(null)}
      />
    </div>
  );
}

export default Settlements;
