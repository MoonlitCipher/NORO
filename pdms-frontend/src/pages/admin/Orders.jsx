import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Clock3, Loader2, Package, RefreshCw, Search, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi, dispatchApi, ordersApi } from "../../api/client";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { formatDuration } from "../../utils/formatDuration";

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [assigningOrderId, setAssigningOrderId] = useState(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [assignedModal, setAssignedModal] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const [ordRes, partList] = await Promise.all([
        ordersApi.list({ search: search || undefined }),
        adminApi.getPartners(),
      ]);
      setOrders(ordRes?.orders || []);
      setPartners(partList || []);
    } catch (e) {
      setErrorBanner(e.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(
    () =>
      orders.reduce(
        (acc, ord) => {
          acc.total += 1;
          if (!ord.partner && ord.status === "PLACED") acc.unassigned += 1;
          if (["ASSIGNED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(ord.status)) acc.active += 1;
          return acc;
        },
        { total: 0, active: 0, unassigned: 0 },
      ),
    [orders],
  );

  const handleManualAssign = async (ord) => {
    if (!selectedPartnerId) {
      setErrorBanner("Please select an approved delivery partner first.");
      return;
    }

    setAssigning(true);
    setErrorBanner("");
    const chosenPartner = partners.find((p) => p.id === selectedPartnerId);
    try {
      await dispatchApi.assignPartner(ord.id, selectedPartnerId);
      setAssigningOrderId(null);
      setSelectedPartnerId("");
      await loadData();
      setAssignedModal({
        trackingNumber: ord.trackingNumber,
        partnerName: chosenPartner?.user?.name || "Selected Partner",
      });
    } catch (e) {
      setErrorBanner(e.message || "Failed to assign partner.");
    } finally {
      setAssigning(false);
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
            <h1>Order Management</h1>
            <p>System-wide parcel orders &amp; dispatch</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={loadData}
            aria-label="Refresh orders"
            title="Refresh orders"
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
                Live Dispatch Desk
              </strong>
              <span style={{ fontSize: "12px", color: "#6b6355" }}>
                Monitor shipments &amp; assign nearby partners
              </span>
            </div>
          </div>
          <Package size={24} color="#d4030b" style={{ flexShrink: 0 }} />
        </section>

        <section className="noro-partner-stat-grid noro-anim-card" style={{ animationDelay: "40ms" }}>
          <div className="noro-partner-stat-tile">
            <span>Orders</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>In Transit</span>
            <strong style={{ color: "#2563eb" }}>{stats.active}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Unassigned</span>
            <strong style={{ color: "#d4030b" }}>{stats.unassigned}</strong>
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

        <div
          className="auth-input noro-anim-card"
          style={{
            animationDelay: "60ms",
            marginBottom: "16px",
            background: "#fff",
            padding: "8px 12px",
            borderRadius: "12px",
            border: "1px solid #e7e1d4",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Search size={18} color="#888" />
          <input
            type="text"
            placeholder="Search tracking number or address..."
            style={{ border: "none", outline: "none", width: "100%", background: "transparent" }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : orders.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {orders.map((ord, idx) => (
              <div
                key={ord.id}
                className="form-card noro-anim-card"
                style={{ padding: "16px", animationDelay: `${Math.min((idx + 1) * 55, 340)}ms` }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "16px", display: "block" }}>{ord.trackingNumber}</strong>
                    <small style={{ color: "#78716c", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <Clock3 size={12} /> Est. {formatDuration(ord.estimatedDurationMins)}
                    </small>
                  </div>
                  <OrderStatusStamp status={ord.status} size={50} bgFill="#ffffff" />
                </div>

                <p style={{ margin: "4px 0", fontSize: "14px", color: "#444" }}>
                  <b>Route:</b> {ord.pickupAddress.split(",")[0]} → {ord.dropAddress.split(",")[0]}
                </p>

                <div style={{ fontSize: "13px", color: "#666", margin: "6px 0" }}>
                  Customer: <b>{ord.customer?.name}</b> ({ord.customer?.phone}) <br />
                  Assigned Partner:{" "}
                  {ord.partner ? (
                    <b style={{ color: "#16a34a" }}>{ord.partner.user?.name}</b>
                  ) : (
                    <b style={{ color: "#ef4444" }}>Unassigned</b>
                  )}
                </div>

                {!ord.partner && ord.status === "PLACED" && (
                  <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid #eee" }}>
                    {assigningOrderId === ord.id ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        <select
                          style={{ flex: "1 1 180px", minWidth: 0, padding: "9px 10px", borderRadius: "10px", border: "1px solid #d6d3d1" }}
                          value={selectedPartnerId}
                          onChange={(e) => {
                            setSelectedPartnerId(e.target.value);
                            if (e.target.value) setErrorBanner("");
                          }}
                        >
                          <option value="">Select Partner...</option>
                          {partners
                            .filter((p) => p.kycStatus === "APPROVED")
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.user?.name} ({p.isAvailable ? "Online" : "Offline"})
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleManualAssign(ord)}
                          disabled={assigning}
                          style={{
                            background: "#16a34a",
                            color: "#fff",
                            border: "none",
                            padding: "9px 14px",
                            borderRadius: "10px",
                            fontWeight: "700",
                            cursor: assigning ? "not-allowed" : "pointer",
                          }}
                        >
                          {assigning ? "Assigning..." : "Assign"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAssigningOrderId(null);
                            setSelectedPartnerId("");
                          }}
                          style={{
                            background: "#f3f4f6",
                            color: "#374151",
                            border: "none",
                            padding: "9px 12px",
                            borderRadius: "10px",
                            fontWeight: "600",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAssigningOrderId(ord.id);
                          setSelectedPartnerId("");
                          setErrorBanner("");
                        }}
                        style={{
                          width: "100%",
                          padding: "10px",
                          background: "#FDE10F",
                          color: "#171717",
                          border: "none",
                          borderRadius: "10px",
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "7px",
                          cursor: "pointer",
                        }}
                      >
                        <UserPlus size={16} />
                        Manually Assign Partner
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="form-card noro-anim-card" style={{ textAlign: "center", padding: "36px 20px" }}>
            <Package size={36} color="#9ca3af" style={{ margin: "0 auto 10px" }} />
            <p style={{ margin: 0, color: "#6b7280", fontSize: "14px" }}>No orders found matching search.</p>
          </div>
        )}
      </main>
      <PageHelpButton />

      <NoroActionModal
        isOpen={Boolean(assignedModal)}
        mode="result"
        scene="jobClaimed"
        pillVariant="order"
        pillText={assignedModal?.trackingNumber}
        title="Partner Dispatched!"
        description={`${assignedModal?.partnerName || "Partner"} has been assigned to ${assignedModal?.trackingNumber || "this delivery"} and notified immediately.`}
        confirmLabel="Done"
        onConfirm={() => setAssignedModal(null)}
        onClose={() => setAssignedModal(null)}
      />
    </div>
  );
}

export default Orders;
