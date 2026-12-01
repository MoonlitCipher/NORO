import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Package, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi } from "../../api/client";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function DeliveryHistory() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const list = await partnerApi.getHistory();
      setHistory(list || []);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const summary = useMemo(
    () =>
      history.reduce(
        (acc, order) => {
          acc.count += 1;
          acc.earnedRupees += (order.earnings?.[0]?.netAmountPaise || order.fareTotalPaise * 0.8) / 100;
          return acc;
        },
        { count: 0, earnedRupees: 0 },
      ),
    [history],
  );

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <button className="back-btn" onClick={() => navigate("/partner")}>
            <ArrowLeft size={21} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>Delivery History</h1>
            <p>Completed jobs archive</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={loadHistory}
            aria-label="Refresh history"
            title="Refresh history"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <section className="noro-partner-hero-strip noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#6b6355", textTransform: "uppercase" }}>
              Completed Archive
            </span>
            <strong style={{ display: "block", fontSize: "15px", color: "#171717", marginTop: "2px" }}>
              {summary.count} Deliveries Completed
            </strong>
          </div>
          <strong style={{ fontSize: "18px", color: "#16a34a" }}>+₹{summary.earnedRupees.toFixed(0)}</strong>
        </section>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : history.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {history.map((order, idx) => (
              <div
                key={order.id}
                className="form-card noro-anim-card"
                style={{ padding: "16px", animationDelay: `${Math.min((idx + 1) * 60, 340)}ms` }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", gap: "10px" }}>
                  <strong>{order.trackingNumber}</strong>
                  <OrderStatusStamp status={order.status} size={52} bgFill="#ffffff" />
                </div>

                <p style={{ fontSize: "14px", margin: "4px 0", color: "#444" }}>
                  {order.pickupAddress.split(",")[0]} → {order.dropAddress.split(",")[0]}
                </p>

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "10px", fontSize: "13px", color: "#666" }}>
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                  <strong style={{ color: "#16a34a" }}>
                    +₹{(order.earnings?.[0]?.netAmountPaise || order.fareTotalPaise * 0.8) / 100}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="form-card noro-anim-card" style={{ textAlign: "center", padding: "40px 20px" }}>
            <Package size={40} color="#888" style={{ margin: "0 auto 12px" }} />
            <h3>No Past Deliveries</h3>
            <p style={{ color: "#666" }}>Completed delivery jobs will appear here.</p>
          </div>
        )}
      </main>
      <PageHelpButton />
    </div>
  );
}

export default DeliveryHistory;
