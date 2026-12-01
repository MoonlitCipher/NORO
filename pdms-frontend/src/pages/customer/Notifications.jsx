import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Truck,
  CreditCard,
  ChevronRight,
  Loader2,
  CheckCheck,
  MessageSquare,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { notificationsApi } from "../../api/client";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import AnimatedBellIcon from "../../components/AnimatedBellIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function isTicketNotification(notif) {
  return (
    notif?.metadata?.kind === "TICKET_RESOLVED" ||
    Boolean(notif?.metadata?.ticketId) ||
    notif?.type === "SYSTEM"
  );
}

function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticketModal, setTicketModal] = useState(null);

  useEffect(() => {
    async function loadNotifs() {
      setLoading(true);
      try {
        const list = await notificationsApi.getAll();
        setNotifications(list || []);
      } catch (err) {
        console.error("Failed to load notifications", err);
      } finally {
        setLoading(false);
      }
    }
    loadNotifs();
  }, []);

  const handleClear = async () => {
    try {
      await notificationsApi.clearAll();
      setNotifications([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleItemClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationsApi.markRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)),
        );
      } catch (e) {
        console.warn(e);
      }
    }

    if (isTicketNotification(notif)) {
      setTicketModal({
        title: notif.metadata?.subject || notif.title,
        status: notif.metadata?.status || "RESOLVED",
        trackingNumber: notif.metadata?.trackingNumber,
        solution: notif.metadata?.response || notif.message,
      });
      return;
    }

    if (notif.metadata?.trackingNumber) {
      navigate(`/customer/track?id=${notif.metadata.trackingNumber}`);
    } else {
      navigate("/customer/orders");
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="app">
      <header className="page-header">
        <button
          className="back-btn"
          onClick={() => navigate("/customer")}
        >
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Notifications</h1>
          <p>Delivery &amp; support ticket updates</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="notifications-page">
        {/* TOP SUMMARY */}
        <div className="notification-summary noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div className="notification-summary-icon">
            <AnimatedBellIcon size={30} />
          </div>

          <div>
            <strong>Notifications</strong>
            <span>
              {unreadCount > 0 ? `You have ${unreadCount} new update${unreadCount > 1 ? "s" : ""}` : "All caught up"}
            </span>
          </div>

          {notifications.length > 0 && (
            <button className="clear-btn" onClick={handleClear}>
              Clear
            </button>
          )}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
            <Loader2 className="animate-spin" size={32} style={{ display: "inline-block", marginBottom: "12px" }} />
            <p>Loading notifications...</p>
          </div>
        ) : notifications.length > 0 ? (
          <section className="notification-group">
            <h2>Recent Updates</h2>

            {notifications.map((notif, idx) => {
              const ticketUpdate = isTicketNotification(notif);
              return (
                <div
                  key={notif.id}
                  className={`notification-item noro-anim-card ${!notif.isRead ? "unread" : ""}`}
                  onClick={() => handleItemClick(notif)}
                  style={{ cursor: "pointer", animationDelay: `${Math.min(idx * 50, 320)}ms` }}
                >
                  <div
                    className={`notification-item-icon ${
                      ticketUpdate ? "delivery" : notif.type === "PAYMENT" ? "payment" : "delivery"
                    }`}
                    style={ticketUpdate ? { background: "#dcfce7", color: "#15803d" } : undefined}
                  >
                    {ticketUpdate ? (
                      <MessageSquare size={20} />
                    ) : notif.type === "PAYMENT" ? (
                      <CreditCard size={21} />
                    ) : (
                      <Truck size={21} />
                    )}
                  </div>

                  <div className="notification-item-content">
                    <div className="notification-item-title">
                      <strong>{notif.title}</strong>
                      {!notif.isRead && <span className="new-dot"></span>}
                    </div>

                    <p>{ticketUpdate ? `Solution: ${notif.message}` : notif.message}</p>

                    <small>
                      {new Date(notif.createdAt).toLocaleDateString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "numeric",
                        month: "short",
                      })}
                    </small>
                  </div>

                  {/delivered/i.test(notif.title || "") ? (
                    <OrderStatusStamp status="DELIVERED" size={42} bgFill="#ffffff" label="Delivered" />
                  ) : /canceled|cancelled/i.test(notif.title || "") ? (
                    <OrderStatusStamp status="CANCELLED" size={42} bgFill="#ffffff" label="Cancelled" />
                  ) : /transit|picked up|out for delivery|dispatched/i.test(notif.title || "") ? (
                    <OrderStatusStamp status="IN_TRANSIT" size={42} bgFill="#ffffff" label="In Transit" />
                  ) : /placed|booked|confirmed/i.test(notif.title || "") ? (
                    <OrderStatusStamp status="PLACED" size={42} bgFill="#ffffff" label="Order Placed" />
                  ) : null}

                  <ChevronRight size={18} />
                </div>
              );
            })}
          </section>
        ) : (
          <div style={{
            background: "#ffffff",
            padding: "36px 20px",
            borderRadius: "16px",
            textAlign: "center",
            marginTop: "20px",
          }}>
            <CheckCheck size={40} color="#10b981" style={{ margin: "0 auto 12px" }} />
            <strong style={{ fontSize: "16px", display: "block", marginBottom: "6px" }}>No notifications</strong>
            <p style={{ color: "#777", fontSize: "14px" }}>
              You don't have any new alerts right now.
            </p>
          </div>
        )}
      </main>
      <PageHelpButton />

      <NoroActionModal
        isOpen={Boolean(ticketModal)}
        mode="result"
        scene="supportSent"
        pillVariant="success"
        pillText={`${ticketModal?.status || "RESOLVED"}${ticketModal?.trackingNumber ? ` · ${ticketModal.trackingNumber}` : ""}`}
        title={ticketModal?.title || "Support Ticket Resolution"}
        description={`Operations Solution: ${ticketModal?.solution || ""}`}
        confirmLabel="Done"
        confirmVariant="green"
        onConfirm={() => setTicketModal(null)}
        onClose={() => setTicketModal(null)}
      />
    </div>
  );
}

export default Notifications;
