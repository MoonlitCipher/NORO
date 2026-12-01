import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CreditCard,
  Loader2,
  MessageSquare,
  Package,
  RefreshCw,
  Sliders,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi, notificationsApi, supportApi } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import LiveTrackTruckIcon from "../../components/LiveTrackTruckIcon";
import AnimatedBellIcon from "../../components/AnimatedBellIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { readDemoTickets } from "../../utils/supportTickets";
import "./AdminDashboard.css";

function LiveFleetMapGlyph({ size = 19 }) {
  return <FoldedMapLocationIcon width={size + 6} height={size + 4} />;
}

function ActiveDeliveriesTruckGlyph({ size = 19 }) {
  return <LiveTrackTruckIcon width={size + 14} height={size + 2} />;
}

const modules = [
  {
    title: "Partner approvals",
    description: "Review driver documents and KYC status",
    icon: Users,
    href: "/admin/partners",
    tone: "amber",
  },
  {
    title: "Orders & dispatch",
    description: "Manage deliveries and assign partners",
    icon: Package,
    href: "/admin/orders",
    tone: "blue",
  },
  {
    title: "Live fleet",
    description: "View active deliveries and partner locations",
    icon: LiveFleetMapGlyph,
    href: "/admin/tracking",
    tone: "red",
  },
  {
    title: "Pricing rules",
    description: "Configure base fares and distance rates",
    icon: Sliders,
    href: "/admin/pricing",
    tone: "purple",
  },
  {
    title: "Settlements",
    description: "Review and process partner payouts",
    icon: CreditCard,
    href: "/admin/settlements",
    tone: "green",
  },
  {
    title: "Support tickets",
    description: "Review and solve customer & partner tickets",
    icon: MessageSquare,
    href: "/admin/tickets",
    tone: "amber",
  },
];

const numberFormat = new Intl.NumberFormat("en-IN");
const formatCount = (value) => numberFormat.format(Number(value) || 0);
const formatRupees = (value) =>
  `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;

function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dash, remoteTickets, remoteNotifs] = await Promise.all([
        adminApi.getDashboard(),
        supportApi.getTickets().catch(() => []),
        notificationsApi.getAll().catch(() => []),
      ]);
      setData(dash);
      const localTickets = readDemoTickets();
      setTickets([...(Array.isArray(remoteTickets) ? remoteTickets : []), ...localTickets]);
      setNotifications(Array.isArray(remoteNotifs) ? remoteNotifs : []);
    } catch (err) {
      console.warn("Failed to load admin metrics", err);
      setError("Dashboard data could not be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();
    const poll = setInterval(loadMetrics, 30000);
    return () => clearInterval(poll);
  }, [loadMetrics]);

  const openTickets = useMemo(
    () => tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS"),
    [tickets],
  );
  const unreadNotifs = useMemo(
    () => notifications.filter((n) => !n.isRead),
    [notifications],
  );
  const alertBadgeCount = unreadNotifs.length > 0 ? unreadNotifs.length : openTickets.length;

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead && notif.id) {
      await notificationsApi.markRead(notif.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)),
      );
    }
    setAlertsOpen(false);
    navigate("/admin/tickets");
  };

  const metrics = data?.metrics;
  const cards = [
    {
      label: "Total orders",
      value: metrics ? formatCount(metrics.totalOrders) : "—",
      detail: `${formatCount(metrics?.activeOrders)} currently active`,
      icon: Package,
      tone: "yellow",
    },
    {
      label: "Gross revenue",
      value: metrics ? formatRupees(metrics.grossRevenueRupees) : "—",
      detail: `${formatRupees(metrics?.platformCommissionRupees)} platform commission`,
      icon: ArrowUpRight,
      tone: "green",
    },
    {
      label: "Delivery partners",
      value: metrics ? formatCount(metrics.totalPartners) : "—",
      detail: `${formatCount(metrics?.onlinePartners)} online · ${formatCount(metrics?.pendingKycPartners)} KYC pending`,
      icon: Users,
      tone: "blue",
      href: "/admin/partners",
    },
    {
      label: "Active deliveries",
      value: metrics ? formatCount(metrics.activeOrders) : "—",
      detail: `${formatCount(metrics?.deliveredOrders)} delivered to date`,
      icon: ActiveDeliveriesTruckGlyph,
      tone: "red",
      href: "/admin/tracking",
    },
  ];

  return (
    <div className="app admin-dashboard">
      <header className="page-header admin-dashboard__header">
        <div>
          <span className="admin-dashboard__eyebrow">OPERATIONS</span>
          <h1>Admin dashboard</h1>
          <p>Monitor deliveries, partners and revenue.</p>
        </div>
        <div className="admin-dashboard__header-actions">
          <button
            type="button"
            className="admin-dashboard__bell-btn"
            aria-label="Ticket arrival notifications"
            title="Ticket arrival notifications"
            onClick={() => setAlertsOpen((prev) => !prev)}
          >
            <AnimatedBellIcon size={22} />
            {alertBadgeCount > 0 && (
              <span className="admin-dashboard__bell-badge">{alertBadgeCount}</span>
            )}
          </button>
          <span className="admin-dashboard__role">{user?.role || "ADMIN"}</span>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="admin-dashboard__main">
        {alertsOpen && (
          <section className="admin-dashboard__notif-panel noro-anim-card" aria-label="Incoming ticket notifications">
            <div className="admin-dashboard__notif-head">
              <strong style={{ fontSize: "14px", color: "#171717" }}>
                Ticket Alerts ({unreadNotifs.length} unread · {openTickets.length} active)
              </strong>
              <div style={{ display: "flex", gap: "8px" }}>
                {unreadNotifs.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await notificationsApi.markAllRead().catch(() => {});
                      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                    }}
                    style={{
                      border: "1px solid #e7e1d4",
                      background: "#fff",
                      borderRadius: "8px",
                      padding: "5px 10px",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAlertsOpen(false);
                    navigate("/admin/tickets");
                  }}
                  className="admin-dashboard__ticket-banner-btn"
                  style={{ padding: "5px 10px", fontSize: "11.5px" }}
                >
                  Open Console
                </button>
              </div>
            </div>

            {notifications.length > 0 ? (
              <div className="admin-dashboard__notif-list">
                {notifications.slice(0, 6).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`admin-dashboard__notif-item ${!n.isRead ? "is-unread" : ""}`}
                    onClick={() => handleOpenNotification(n)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                      <strong style={{ fontSize: "13px", color: "#171717" }}>{n.title}</strong>
                      {!n.isRead && (
                        <span style={{ fontSize: "10px", fontWeight: "800", color: "#d4030b" }}>NEW</span>
                      )}
                    </div>
                    <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#555" }}>{n.message}</p>
                  </button>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: "12.5px", color: "#666" }}>
                {openTickets.length > 0
                  ? `${openTickets.length} active ticket(s) waiting in Support Ticket Console.`
                  : "No ticket arrival notifications right now."}
              </p>
            )}
          </section>
        )}

        {openTickets.length > 0 && (
          <section className="admin-dashboard__ticket-banner noro-anim-card" role="status">
            <div className="admin-dashboard__ticket-banner-copy">
              <span className="noro-live-beacon" aria-hidden="true" />
              <div style={{ minWidth: 0 }}>
                <strong>
                  {openTickets.length} Support Ticket{openTickets.length > 1 ? "s" : ""} Arrived
                </strong>
                <small>
                  Latest: “{openTickets[0].subject}” from{" "}
                  {openTickets[0].user?.name || openTickets[0].user?.role || "Requester"}
                </small>
              </div>
            </div>
            <button
              type="button"
              className="admin-dashboard__ticket-banner-btn"
              onClick={() => navigate("/admin/tickets")}
            >
              Review &amp; Solve <ArrowUpRight size={15} />
            </button>
          </section>
        )}

        {error && (
          <div className="admin-dashboard__error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={loadMetrics} disabled={loading}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        )}

        <section className="admin-dashboard__metrics" aria-label="Key metrics" aria-busy={loading}>
          {cards.map(({ label, value, detail, icon: Icon, tone, href }) => {
            const content = (
              <>
                <div className={`admin-dashboard__metric-icon is-${tone}`}><Icon size={19} /></div>
                <span className="admin-dashboard__metric-label">{label}</span>
                <strong className="admin-dashboard__metric-value">
                  {loading && !metrics ? <Loader2 className="admin-dashboard__spinner" size={24} /> : value}
                </strong>
                <span className="admin-dashboard__metric-detail">{detail}</span>
              </>
            );

            return href ? (
              <button
                className="admin-dashboard__metric admin-dashboard__metric--link"
                key={label}
                type="button"
                onClick={() => navigate(href)}
              >
                {content}
              </button>
            ) : (
              <article className="admin-dashboard__metric" key={label}>{content}</article>
            );
          })}
        </section>

        <div className="admin-dashboard__content">
          <section className="admin-dashboard__panel admin-dashboard__modules">
            <div className="admin-dashboard__section-heading">
              <div>
                <span className="admin-dashboard__eyebrow">WORKSPACE</span>
                <h2>Management</h2>
              </div>
            </div>
            <nav className="admin-dashboard__module-list" aria-label="Management pages">
              {modules.map(({ title, description, icon: Icon, href, tone }) => (
                <button
                  className="admin-dashboard__module"
                  key={href}
                  type="button"
                  onClick={() => navigate(href)}
                >
                  <span className={`admin-dashboard__module-icon is-${tone}`}><Icon size={19} /></span>
                  <span className="admin-dashboard__module-copy">
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                  {href === "/admin/tickets" && openTickets.length > 0 && (
                    <span className="admin-dashboard__module-count">{openTickets.length}</span>
                  )}
                  <ArrowUpRight className="admin-dashboard__module-arrow" size={17} />
                </button>
              ))}
            </nav>
          </section>

          <section className="admin-dashboard__panel admin-dashboard__activity">
            <div className="admin-dashboard__section-heading">
              <div>
                <span className="admin-dashboard__eyebrow">LATEST UPDATES</span>
                <h2>Recent orders</h2>
              </div>
              <button className="admin-dashboard__text-link" type="button" onClick={() => navigate("/admin/orders")}>
                View all <ArrowUpRight size={15} />
              </button>
            </div>

            {loading ? (
              <div className="admin-dashboard__state"><Loader2 className="admin-dashboard__spinner" size={22} /> Loading orders…</div>
            ) : data?.recentOrders?.length ? (
              <div className="admin-dashboard__order-list">
                {data.recentOrders.map((order) => (
                  <article className="admin-dashboard__order" key={order.id}>
                    <span className="admin-dashboard__order-icon"><Package size={17} /></span>
                    <span className="admin-dashboard__order-copy">
                      <strong>{order.trackingNumber || "Order"}</strong>
                      <small>{order.customer?.name || "Customer"} · {formatRupees((order.fareTotalPaise || 0) / 100)}</small>
                    </span>
                    <OrderStatusStamp
                      status={order.status}
                      size={44}
                      bgFill="#fbfafa"
                    />
                  </article>
                ))}
              </div>
            ) : (
              <div className="admin-dashboard__state">{error ? "Recent orders are unavailable." : "No orders to show yet."}</div>
            )}
          </section>
        </div>
      </main>
      <PageHelpButton />
    </div>
  );
}

export default AdminDashboard;
