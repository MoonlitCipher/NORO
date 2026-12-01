import { useState, useEffect } from "react";
import {
  Truck,
  Power,
  Package,
  Clock3,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi, earningsApi } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import LiveTrackTruckIcon from "../../components/LiveTrackTruckIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function PartnerHome() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [availableCount, setAvailableCount] = useState(0);
  const [earnings, setEarnings] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [statusError, setStatusError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [prof, active, available, earn] = await Promise.all([
          partnerApi.getProfile().catch(() => null),
          partnerApi.getActiveJob().catch(() => null),
          partnerApi.getAvailableJobs().catch(() => []),
          earningsApi.getMyEarnings().catch(() => null),
        ]);

        if (prof) {
          setProfile(prof);
          setIsOnline(prof.isAvailable);
        }
        setActiveJob(active);
        setAvailableCount(available?.length || 0);
        setEarnings(earn);
      } catch (e) {
        console.warn("Failed to load partner dashboard data", e);
      }
    }

    loadData();
  }, []);

  const handleToggleOnline = async () => {
    setToggling(true);
    setStatusError("");
    try {
      const nextStatus = !isOnline;
      await partnerApi.updateAvailability(nextStatus);
      setIsOnline(nextStatus);
    } catch (err) {
      setStatusError(err.message || "Failed to update availability");
    } finally {
      setToggling(false);
    }
  };

  const partnerName = profile?.user?.name || user?.name || "Raj Kumar";
  const primaryVehicle = profile?.vehicles?.[0];

  return (
    <div className="app">
      {/* HEADER */}
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Partner Dashboard</h1>
          <p>Welcome, {partnerName}</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            className="noro-partner-status-pill"
            onClick={handleToggleOnline}
            disabled={toggling}
            style={{
              background: isOnline ? "#16a34a" : "#dc2626",
            }}
          >
            <span className="noro-live-beacon" aria-hidden="true" />
            <Power size={15} />
            <span>{toggling ? "Updating..." : isOnline ? "ONLINE" : "OFFLINE"}</span>
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {statusError && (
          <div className="noro-banner-alert is-error" role="alert">
            <AlertCircle size={17} />
            <span>{statusError}</span>
          </div>
        )}

        {/* FLEET STATUS STRIP */}
        <section className="noro-partner-hero-strip noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div className="noro-partner-hero-copy">
            <strong>
              {isOnline ? "On Duty • Dispatch Radar Active" : "Off Duty • Switch Online Anytime"}
            </strong>
            <small>
              {primaryVehicle
                ? `${primaryVehicle.make} ${primaryVehicle.model} · ${primaryVehicle.plateNumber}`
                : "Nagercoil Delivery Zone · Instant Job Matching"}
            </small>
          </div>
          <LiveTrackTruckIcon width={52} height={32} />
        </section>

        {/* ANIMATED METRICS STRIP */}
        <section className="noro-partner-stat-grid noro-anim-card" style={{ animationDelay: "60ms" }}>
          <div className="noro-partner-stat-tile">
            <span>Deliveries</span>
            <strong>{profile?.totalDeliveries ?? 0}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Rating</span>
            <strong>★ {(profile?.rating ?? 5.0).toFixed(1)}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Open Jobs</span>
            <strong style={{ color: availableCount > 0 ? "#d4030b" : "#171717" }}>
              {availableCount}
            </strong>
          </div>
        </section>

        {/* KYC STATUS BADGE IF NOT APPROVED */}
        {profile?.kycStatus !== "APPROVED" && (
          <div
            className="noro-anim-card"
            style={{
              background: "#fef3c7",
              color: "#92400e",
              padding: "12px 16px",
              borderRadius: "14px",
              border: "1px solid #fde68a",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "16px",
              animationDelay: "90ms",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldCheck size={20} />
              <span>KYC Status: <b>{profile?.kycStatus || "PENDING"}</b></span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/partner/kyc")}
              style={{
                background: "#d97706",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              Upload Docs
            </button>
          </div>
        )}

        {/* ACTIVE DELIVERY BANNER */}
        {activeJob ? (
          <section
            className="form-card noro-anim-card"
            style={{
              borderLeft: "5px solid #D4030B",
              cursor: "pointer",
              animationDelay: "120ms",
            }}
            onClick={() => navigate("/partner/active")}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: "bold", color: "#D4030B", textTransform: "uppercase", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                <span className="noro-live-beacon" aria-hidden="true" />
                Active Delivery Task
              </span>
              <OrderStatusStamp status={activeJob.status} size={52} bgFill="#ffffff" />
            </div>

            <h2 style={{ fontSize: "17px", margin: "4px 0" }}>{activeJob.trackingNumber}</h2>
            <p style={{ color: "#555", fontSize: "14px", margin: "6px 0", lineHeight: 1.5 }}>
              <b>Pickup:</b> {activeJob.pickupAddress.split(",")[0]} <br />
              <b>Drop:</b> {activeJob.dropAddress.split(",")[0]}
            </p>

            <button
              type="button"
              className="continue-btn"
              style={{ marginTop: "12px", padding: "10px" }}
              onClick={(e) => {
                e.stopPropagation();
                navigate("/partner/active");
              }}
            >
              Open Active Task
              <ChevronRight size={18} />
            </button>
          </section>
        ) : (
          <section className="form-card noro-anim-card" style={{ textAlign: "center", padding: "22px", animationDelay: "120ms" }}>
            <Truck size={36} color="#FDE10F" style={{ margin: "0 auto 8px" }} />
            <h3 style={{ margin: "4px 0" }}>No Active Task</h3>
            <p style={{ color: "#777", fontSize: "14px", marginBottom: "14px" }}>
              {isOnline
                ? `${availableCount} delivery jobs are waiting in your area`
                : "You are currently offline. Go online to receive delivery requests."}
            </p>
            {isOnline && (
              <button
                type="button"
                className="continue-btn"
                onClick={() => navigate("/partner/requests")}
              >
                View Available Jobs ({availableCount})
              </button>
            )}
          </section>
        )}

        {/* EARNINGS SUMMARY */}
        <section
          className="noro-payout-shimmer noro-anim-card"
          style={{ cursor: "pointer", marginTop: "16px", marginBottom: 0, animationDelay: "160ms" }}
          onClick={() => navigate("/partner/earnings")}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ color: "#fde10f", fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Total Earnings
              </span>
              <h2 style={{ fontSize: "28px", color: "#ffffff", margin: "4px 0" }}>
                ₹{earnings ? earnings.totalEarnedRupees : 0}
              </h2>
              <small style={{ color: "#86efac", fontWeight: "600" }}>
                Pending Payout: ₹{earnings ? earnings.pendingSettlementRupees : 0}
              </small>
            </div>
            <ChevronRight size={22} color="#fde10f" />
          </div>
        </section>

        {/* QUICK MENU */}
        <div className="noro-partner-quick-grid noro-anim-card" style={{ animationDelay: "200ms" }}>
          <div
            className="noro-partner-quick-card"
            onClick={() => navigate("/partner/requests")}
          >
            <Package size={28} color="#d4a700" style={{ margin: "0 auto 8px" }} />
            <strong style={{ display: "block" }}>Job Requests</strong>
            <small style={{ color: "#666" }}>{availableCount} available</small>
          </div>

          <div
            className="noro-partner-quick-card"
            onClick={() => navigate("/partner/history")}
          >
            <Clock3 size={28} color="#D4030B" style={{ margin: "0 auto 8px" }} />
            <strong style={{ display: "block" }}>Delivery History</strong>
            <small style={{ color: "#666" }}>Past deliveries</small>
          </div>
        </div>
      </main>
      <PageHelpButton />
    </div>
  );
}

export default PartnerHome;
