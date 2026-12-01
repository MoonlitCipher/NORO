import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MessageSquare,
  Package,
  Power,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { earningsApi, notificationsApi, partnerApi, supportApi } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import AnimatedBellIcon from "../../components/AnimatedBellIcon";
import LiveTrackTruckIcon from "../../components/LiveTrackTruckIcon";
import NoroActionModal from "../../components/NoroActionModal";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { formatDuration } from "../../utils/formatDuration";
import { isTicketOwnedByUser, readDemoTickets } from "../../utils/supportTickets";

function PartnerHome() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [activeJobs, setActiveJobs] = useState([]);
  const [availableCount, setAvailableCount] = useState(0);
  const [earnings, setEarnings] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [prof, activeList, available, earn, notifs, remoteTickets] = await Promise.all([
        partnerApi.getProfile().catch(() => null),
        partnerApi.getActiveJobs().catch(() => []),
        partnerApi.getAvailableJobs().catch(() => []),
        earningsApi.getMyEarnings().catch(() => null),
        notificationsApi.getAll().catch(() => []),
        supportApi.getTickets().catch(() => []),
      ]);

      if (prof) {
        setProfile(prof);
        setIsOnline(prof.isAvailable);
      }
      setActiveJobs(Array.isArray(activeList) ? activeList : activeList ? [activeList] : []);
      setAvailableCount(available?.length || 0);
      setEarnings(earn);
      setNotifications(Array.isArray(notifs) ? notifs : []);
      const localOwn = readDemoTickets().filter((t) => isTicketOwnedByUser(t, user));
      const partnerTickets = (Array.isArray(remoteTickets) ? remoteTickets : []).filter((t) =>
        isTicketOwnedByUser(t, user),
      );
      setTickets([...partnerTickets, ...localOwn]);
    } catch (e) {
      console.warn("Failed to load partner dashboard data", e);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const unreadNotifs = useMemo(
    () => notifications.filter((n) => !n.isRead),
    [notifications],
  );
  const resolvedTickets = useMemo(
    () => tickets.filter((t) => Boolean(t.response)),
    [tickets],
  );

  const openNotificationDetail = async (notif) => {
    setSelectedNotice({
      title: notif.title,
      pillText: notif.metadata?.status || "Update",
      trackingNumber: notif.metadata?.trackingNumber,
      body: notif.metadata?.response || notif.message,
      timestamp: notif.createdAt,
    });
    if (!notif.isRead && notif.id) {
      try {
        await notificationsApi.markRead(notif.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item)),
        );
      } catch {
        // ignore read error cleanly
      }
    }
  };

  const partnerName = profile?.user?.name || user?.name || "Raj Kumar";
  const primaryVehicle = profile?.vehicles?.[0];

  return (
    <div className="app">
      {/* HEADER */}
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ minWidth: 0 }}>
          <h1>Partner Dashboard</h1>
          <p>Welcome, {partnerName}</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setInboxOpen((prev) => !prev)}
            aria-label="Partner notifications and ticket solutions"
            title="Updates & Support Solutions"
            style={{
              position: "relative",
              background: "#fff",
              border: "1px solid rgba(23,23,23,0.12)",
              borderRadius: "999px",
              width: "36px",
              height: "36px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <AnimatedBellIcon size={21} />
            {unreadNotifs.length > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-4px",
                  right: "-4px",
                  minWidth: "18px",
                  height: "18px",
                  borderRadius: "999px",
                  background: "#D4030B",
                  color: "#fff",
                  fontSize: "10.5px",
                  fontWeight: "800",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 4px",
                }}
              >
                {unreadNotifs.length}
              </span>
            )}
          </button>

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

        {/* INBOX / SOLVED TICKET UPDATES DRAWER */}
        {(inboxOpen || unreadNotifs.length > 0) && (notifications.length > 0 || resolvedTickets.length > 0) && (
          <section
            className="form-card noro-anim-card"
            style={{
              marginBottom: "16px",
              padding: "14px",
              borderLeft: "4px solid #FDE10F",
              animationDelay: "0ms",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", gap: "8px" }}>
              <strong style={{ fontSize: "13.5px", display: "inline-flex", alignItems: "center", gap: "6px", color: "#171717" }}>
                <MessageSquare size={15} color="#D4030B" />
                Notifications &amp; Ticket Updates ({unreadNotifs.length} new)
              </strong>
              {unreadNotifs.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await notificationsApi.markAllRead().catch(() => {});
                    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                  }}
                  style={{
                    background: "#faf8f3",
                    border: "1px solid #e7e1d4",
                    borderRadius: "8px",
                    padding: "4px 9px",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  Mark all read
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {notifications.slice(0, inboxOpen ? 8 : 2).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openNotificationDetail(n)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "9px 11px",
                    borderRadius: "10px",
                    border: !n.isRead ? "1px solid #fde047" : "1px solid #ece7dc",
                    background: !n.isRead ? "#fffbeb" : "#faf9f5",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <strong style={{ fontSize: "12.5px", color: "#171717" }}>{n.title}</strong>
                    {!n.isRead && (
                      <span style={{ fontSize: "10px", fontWeight: "800", color: "#b91c1c" }}>NEW</span>
                    )}
                  </div>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#555" }}>{n.message}</p>
                </button>
              ))}

              {resolvedTickets.slice(0, 2).map((t) => (
                <div
                  key={`res-${t.id}`}
                  style={{
                    padding: "9px 11px",
                    borderRadius: "10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                    <strong style={{ fontSize: "12px", color: "#166534", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      <CheckCircle2 size={13} /> Ticket Solved: {t.subject}
                    </strong>
                    <span style={{ fontSize: "10px", fontWeight: "800", color: "#166534" }}>{t.status}</span>
                  </div>
                  <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#14532d" }}>{t.response}</p>
                </div>
              ))}
            </div>
          </section>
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

        {/* ALL ACCEPTED / ACTIVE DELIVERY TASKS */}
        {activeJobs.length > 0 ? (
          <section style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: "800", color: "#D4030B", textTransform: "uppercase", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                <span className="noro-live-beacon" aria-hidden="true" />
                Accepted &amp; Active Tasks ({activeJobs.length})
              </span>
              <button
                type="button"
                onClick={() => navigate("/partner/active")}
                style={{ background: "none", border: "none", color: "#D4030B", fontWeight: "700", fontSize: "12.5px", cursor: "pointer" }}
              >
                Manage All →
              </button>
            </div>

            {activeJobs.map((job, idx) => (
              <section
                key={job.id}
                className="form-card noro-anim-card"
                style={{
                  borderLeft: "5px solid #D4030B",
                  cursor: "pointer",
                  marginBottom: 0,
                  animationDelay: `${Math.min(120 + idx * 50, 320)}ms`,
                }}
                onClick={() => navigate(`/partner/active?id=${job.trackingNumber}`)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                  <div>
                    <h2 style={{ fontSize: "17px", margin: "0 0 2px" }}>{job.trackingNumber}</h2>
                    <small style={{ color: "#78716c", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <Clock3 size={12} /> Est. {formatDuration(job.estimatedDurationMins)}
                    </small>
                  </div>
                  <OrderStatusStamp status={job.status} size={52} bgFill="#ffffff" />
                </div>

                <p style={{ color: "#555", fontSize: "13.5px", margin: "6px 0", lineHeight: 1.5 }}>
                  <b>Pickup:</b> {job.pickupAddress.split(",")[0]} <br />
                  <b>Drop:</b> {job.dropAddress.split(",")[0]}
                </p>

                <button
                  type="button"
                  className="continue-btn"
                  style={{ marginTop: "10px", padding: "10px" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/partner/active?id=${job.trackingNumber}`);
                  }}
                >
                  Open {job.trackingNumber}
                  <ChevronRight size={18} />
                </button>
              </section>
            ))}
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

      <NoroActionModal
        isOpen={Boolean(selectedNotice)}
        mode="result"
        scene="supportSent"
        pillVariant="success"
        pillText={selectedNotice?.trackingNumber || selectedNotice?.pillText}
        title={selectedNotice?.title || "NORO Update"}
        description={selectedNotice?.body || ""}
        confirmLabel="Done"
        confirmVariant="green"
        onConfirm={() => setSelectedNotice(null)}
        onClose={() => setSelectedNotice(null)}
      />
    </div>
  );
}

export default PartnerHome;
