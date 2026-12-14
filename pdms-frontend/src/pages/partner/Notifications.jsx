import { useEffect, useState } from "react";
import { ArrowLeft, Bell, CheckCheck, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { notificationsApi } from "../../api/client";

function PartnerNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await notificationsApi.getAll();
      setNotifications(list || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAll = async () => {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button className="back-btn" onClick={() => navigate("/partner")}>
            <ArrowLeft size={21} />
          </button>
          <div>
            <h1>Partner Notifications</h1>
            <p>Dispatch offers & KYC updates</p>
          </div>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={handleMarkAll}
            style={{ background: "#FDE10F", border: "none", borderRadius: "8px", padding: "6px 12px", fontWeight: "700", fontSize: "12px" }}
          >
            Mark All Read
          </button>
        )}
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="form-card" style={{ textAlign: "center", padding: "36px" }}>
            <CheckCheck size={36} color="#16a34a" style={{ margin: "0 auto 8px" }} />
            <p style={{ margin: 0, color: "#666" }}>You are all caught up.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                className="form-card"
                onClick={async () => {
                  if (!n.isRead) {
                    await notificationsApi.markRead(n.id).catch(() => undefined);
                    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
                  }
                  if (n.metadata?.orderId) navigate("/partner/requests");
                }}
                style={{ cursor: "pointer", borderLeft: n.isRead ? "4px solid #e5e7eb" : "4px solid #D4030B" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Bell size={15} /> {n.title}
                  </strong>
                  <small style={{ color: "#888" }}>{new Date(n.createdAt).toLocaleString()}</small>
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#555" }}>{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default PartnerNotifications;
