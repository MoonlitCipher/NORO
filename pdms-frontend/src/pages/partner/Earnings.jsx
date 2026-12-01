import { useState, useEffect } from "react";
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wallet,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { earningsApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import payoutTransferImg from "../../components/theme/payout-wallet-transfer.svg";
import "../../components/CancelOrderModal.css";

function Earnings() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [payoutError, setPayoutError] = useState("");
  const [payoutModal, setPayoutModal] = useState(null);

  const fetchEarnings = async () => {
    setLoading(true);
    try {
      const res = await earningsApi.getMyEarnings();
      setData(res);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const handleRequestPayout = async () => {
    setPayoutError("");
    if (!data?.pendingSettlementPaise || data.pendingSettlementPaise <= 0) {
      setPayoutError("No pending credited earnings available for payout.");
      return;
    }

    const requestedAmount = data.pendingSettlementRupees;
    setRequesting(true);
    try {
      await earningsApi.requestSettlement();
      await fetchEarnings();
      setPayoutModal({
        amount: requestedAmount,
        account: data?.bankAccount || "•••• •••• 5012",
        ifsc: data?.ifsc || "HDFC0001234",
      });
    } catch (e) {
      setPayoutError(e.message || "Failed to submit payout request");
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/partner")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Earnings & Wallet</h1>
          <p>NORO Partner Commission</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {payoutError && (
          <div className="noro-banner-alert is-error" role="alert">
            <AlertCircle size={17} />
            <span>{payoutError}</span>
          </div>
        )}

        {/* TOTAL EARNINGS CARD */}
        <section className="noro-payout-shimmer noro-anim-card" style={{ animationDelay: "0ms" }}>
          <span style={{ fontSize: "13px", color: "#FDE10F", textTransform: "uppercase", letterSpacing: "1px", display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <Wallet size={14} /> Total Lifetime Earnings
          </span>
          <h2 style={{ fontSize: "34px", margin: "8px 0" }}>
            ₹{data?.totalEarnedRupees || 0}
          </h2>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginTop: "16px", paddingTop: "12px", borderTop: "1px solid #444" }}>
            <div>
              <small style={{ color: "#aaa" }}>Available for Payout</small>
              <p style={{ margin: "2px 0", fontSize: "20px", fontWeight: "bold", color: "#22c55e" }}>
                ₹{data?.pendingSettlementRupees || 0}
              </p>
            </div>

            <button
              type="button"
              onClick={handleRequestPayout}
              disabled={requesting || (data?.pendingSettlementPaise || 0) <= 0}
              style={{
                background: "#FDE10F",
                color: "#171717",
                border: "none",
                borderRadius: "10px",
                padding: "10px 18px",
                fontWeight: "800",
                fontSize: "13px",
                cursor: requesting || (data?.pendingSettlementPaise || 0) <= 0 ? "not-allowed" : "pointer",
                opacity: (data?.pendingSettlementPaise || 0) <= 0 ? 0.65 : 1,
                alignSelf: "center",
              }}
            >
              {requesting ? "Requesting..." : "Request Payout"}
            </button>
          </div>
        </section>

        {/* BANK ACCOUNT */}
        <section className="form-card noro-anim-card" style={{ marginBottom: "16px", animationDelay: "80ms" }}>
          <div className="card-heading">
            <div className="card-heading-icon">
              <CreditCard size={21} />
            </div>
            <div>
              <h2>Registered Payout Account</h2>
              <p>Direct bank deposit</p>
            </div>
          </div>

          <p style={{ margin: "4px 0", fontSize: "14px" }}>
            <b>Account:</b> {data?.bankAccount || "•••• •••• 5012"}
          </p>
          <p style={{ margin: "4px 0", fontSize: "14px", color: "#666" }}>
            <b>IFSC:</b> {data?.ifsc || "HDFC0001234"}
          </p>
        </section>

        {/* RECENT EARNINGS LIST */}
        <section className="form-card noro-anim-card" style={{ animationDelay: "140ms" }}>
          <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Delivery Earnings Breakdown</h2>

          {loading ? (
            <div style={{ textAlign: "center", padding: "20px" }}>
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : (data?.earnings || []).length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {data.earnings.map((e, idx) => (
                <div
                  key={e.id}
                  className="noro-anim-card"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    padding: "10px 0",
                    borderBottom: "1px solid #eee",
                    animationDelay: `${Math.min(160 + idx * 50, 380)}ms`,
                  }}
                >
                  <div>
                    <strong>{e.order?.trackingNumber || "Order Delivery"}</strong>
                    <br />
                    <small style={{ color: "#777" }}>
                      Gross: ₹{e.grossAmountPaise / 100} • Comm: -₹{e.commissionPaise / 100}
                    </small>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong style={{ color: "#16a34a" }}>+₹{e.netAmountPaise / 100}</strong>
                    <br />
                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: "700",
                        padding: "2px 7px",
                        borderRadius: "999px",
                        background: e.status === "PAID" ? "#dcfce7" : "#fef9c3",
                        color: e.status === "PAID" ? "#166534" : "#854d0e",
                      }}
                    >
                      {e.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "#777", fontSize: "14px" }}>No earnings recorded yet.</p>
          )}
        </section>
      </main>
      <PageHelpButton />

      {payoutModal && (
        <div
          className="cancel-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payout-modal-title"
          onClick={() => setPayoutModal(null)}
        >
          <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cancel-cartoon-stage">
              <img
                src={payoutTransferImg}
                width={250}
                height={163}
                alt="Animated wallet payout bank transfer"
                className="cancel-cartoon-svg"
              />
            </div>

            <div className="cancel-modal-body cancel-success-body">
              <div className="cancel-modal-header">
                <span className="support-ticket-pill">
                  <CheckCircle2 size={14} />
                  Payout ₹{payoutModal.amount} Submitted
                </span>
                <h2 id="payout-modal-title">Transfer Initiated!</h2>
                <p>
                  Funds will be transferred to account{" "}
                  <strong>{payoutModal.account}</strong> ({payoutModal.ifsc}).
                </p>
              </div>

              <button
                type="button"
                className="cancel-done-btn"
                onClick={() => setPayoutModal(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Earnings;
