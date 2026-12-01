import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Clock3, Loader2, RefreshCw, Truck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../api/client";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import LiveTrackTruckIcon from "../../components/LiveTrackTruckIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { formatDuration } from "../../utils/formatDuration";

function LiveTracking() {
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadActive = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminApi.getLiveTracking();
      setDeliveries(list || []);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActive();
  }, [loadActive]);

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <button className="back-btn" onClick={() => navigate("/admin")}>
            <ArrowLeft size={21} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>Live Operations Map</h1>
            <p>Fleet tracking &amp; real-time delivery status</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={loadActive}
            aria-label="Refresh fleet"
            title="Refresh fleet"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <section className="noro-partner-hero-strip noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            <span className="noro-live-beacon" />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: "14px", color: "#171717" }}>
                Live Fleet Telemetry ({deliveries.length} active)
              </strong>
              <span style={{ fontSize: "12px", color: "#6b6355" }}>
                Real-time rider coordinates &amp; active routes
              </span>
            </div>
          </div>
          <LiveTrackTruckIcon width={46} height={26} />
        </section>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : deliveries.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {deliveries.map((del, idx) => {
              const latestLoc = del.trackingPoints?.[0];
              return (
                <div
                  key={del.id}
                  className="form-card noro-anim-card"
                  style={{ padding: "16px", animationDelay: `${Math.min((idx + 1) * 60, 340)}ms` }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", gap: "8px" }}>
                    <strong style={{ fontSize: "16px" }}>{del.trackingNumber}</strong>
                    <span className="details-live-badge">● LIVE</span>
                  </div>

                  <p style={{ margin: "4px 0", fontSize: "14px", color: "#444" }}>
                    <b>Current Status:</b> {del.status.replace(/_/g, " ")}
                  </p>

                  <div style={{ fontSize: "13px", color: "#555", margin: "6px 0" }}>
                    Partner: <b>{del.partner?.user?.name || "Assigned Partner"}</b> ({del.partner?.vehicles?.[0]?.plateNumber || "Bike"}) <br />
                    Customer: <b>{del.customer?.name}</b> ({del.customer?.phone}) <br />
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "3px", color: "#78716c" }}>
                      <Clock3 size={12} /> Est. {formatDuration(del.estimatedDurationMins)}
                    </span>
                  </div>

                  {latestLoc && (
                    <div style={{ background: "#f0fdf4", padding: "8px 12px", borderRadius: "8px", margin: "8px 0", fontSize: "12px", color: "#166534", display: "flex", alignItems: "center", gap: "6px" }}>
                      <FoldedMapLocationIcon width={20} height={18} />
                      <span>Last GPS: {latestLoc.latitude.toFixed(4)}, {latestLoc.longitude.toFixed(4)} ({latestLoc.speed || 0} km/h)</span>
                    </div>
                  )}

                  <button
                    type="button"
                    className="continue-btn"
                    style={{ marginTop: "8px", padding: "8px" }}
                    onClick={() => navigate(`/customer/track?id=${del.trackingNumber}`)}
                  >
                    <span
                      style={{
                        background: "#ffffff",
                        borderRadius: "999px",
                        padding: "2px 8px",
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      <LiveTrackTruckIcon width={34} height={20} />
                    </span>
                    Open Live Timeline
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="form-card noro-anim-card" style={{ textAlign: "center", padding: "40px 20px" }}>
            <Truck size={40} color="#888" style={{ margin: "0 auto 12px" }} />
            <h3>No Deliveries in Transit</h3>
            <p style={{ color: "#666" }}>Currently there are no parcels on the road.</p>
          </div>
        )}
      </main>
      <PageHelpButton />
    </div>
  );
}

export default LiveTracking;
