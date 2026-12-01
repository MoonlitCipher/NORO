import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Truck,
  CheckCircle,
  XCircle,
  Loader2,
  Package,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ordersApi } from "../../api/client";
import DeliveredStampBadge from "../../components/DeliveredStampBadge";
import CancelledStampBadge from "../../components/CancelledStampBadge";
import OrderStatusStamp, { InTransitStampBadge } from "../../components/OrderStatusStamp";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

const FILTER_LABELS = {
  all: "All Orders",
  active: "Active Orders",
  delivered: "Delivered Orders",
  cancelled: "Cancelled Orders",
};

const ACTIVE_STATUSES = [
  "PLACED",
  "ASSIGNED",
  "PICKUP_IN_PROGRESS",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
];

function formatOrderStatus(status) {
  switch (status) {
    case "PLACED":
      return "Order Placed";
    case "ASSIGNED":
      return "Partner Assigned";
    case "PICKUP_IN_PROGRESS":
      return "Picking Up";
    case "PICKED_UP":
      return "Picked Up";
    case "OUT_FOR_DELIVERY":
      return "Out for Delivery";
    case "DELIVERED":
      return "Delivered";
    case "CANCELLED":
      return "Cancelled";
    case "IN_TRANSIT":
    default:
      return "In Transit";
  }
}

function formatRupees(paise = 0) {
  const amount = Number(paise || 0) / 100;
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function shortArea(address = "") {
  return address.split(",")[0].trim() || "—";
}

function Orders() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      setLoading(true);
      try {
        const res = await ordersApi.list();
        setOrders(res?.orders || []);
      } catch (err) {
        console.error("Failed to load orders", err);
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, []);

  const filteredOrders = orders.filter((order) => {
    if (filter === "all") return true;
    if (filter === "active") return ACTIVE_STATUSES.includes(order.status);
    if (filter === "delivered") return order.status === "DELIVERED";
    if (filter === "cancelled") return order.status === "CANCELLED";
    return true;
  });

  const renderStatusVisual = (status) => (
    <OrderStatusStamp
      status={status}
      size={62}
      bgFill="#ffffff"
      label={formatOrderStatus(status)}
    />
  );

  const renderLeadingIcon = (status) => {
    if (status === "DELIVERED") return <CheckCircle size={22} />;
    if (status === "CANCELLED") return <XCircle size={22} />;
    return <Truck size={22} />;
  };

  return (
    <div className="app">
      {/* HEADER */}
      <header className="page-header">
        <button
          className="back-btn"
          onClick={() => navigate("/customer")}
        >
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>My Orders</h1>
          <p>View and manage your deliveries</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="orders-page">
        {/* FILTERS */}
        <div className="order-filters">
          <button
            className={`filter-btn ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All
          </button>

          <button
            className={`filter-btn ${filter === "active" ? "active" : ""}`}
            onClick={() => setFilter("active")}
          >
            <InTransitStampBadge
              size={18}
              color={filter === "active" ? "#ffffff" : "#1d4ed8"}
              label="Active"
            />
            Active
          </button>

          <button
            className={`filter-btn ${filter === "delivered" ? "active" : ""}`}
            onClick={() => setFilter("delivered")}
          >
            <DeliveredStampBadge
              size={18}
              color={filter === "delivered" ? "#ffffff" : "#15803d"}
              bgFill={filter === "delivered" ? "#D4030B" : "#ffffff"}
              label="Delivered"
            />
            Delivered
          </button>

          <button
            className={`filter-btn ${filter === "cancelled" ? "active" : ""}`}
            onClick={() => setFilter("cancelled")}
          >
            <CancelledStampBadge
              size={18}
              color={filter === "cancelled" ? "#ffffff" : "#dc2626"}
              label="Cancelled"
            />
            Cancelled
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
            <Loader2 className="animate-spin" size={32} style={{ display: "inline-block", marginBottom: "12px" }} />
            <p>Loading your orders...</p>
          </div>
        ) : filteredOrders.length > 0 ? (
          <section className="order-section">
            <h2>{FILTER_LABELS[filter]} ({filteredOrders.length})</h2>

            <div className="orders-list">
              {filteredOrders.map((order) => {
                const statusClass =
                  order.status === "DELIVERED"
                    ? "delivered-order"
                    : order.status === "CANCELLED"
                    ? "cancelled-order"
                    : "active-order";

                return (
                  <article
                    key={order.id}
                    className={`order-card ${statusClass}`}
                    onClick={() => navigate(`/customer/order/${order.id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        navigate(`/customer/order/${order.id}`);
                      }
                    }}
                  >
                    <div className="order-card-top">
                      <div className="order-card-left">
                        <div className="order-icon">
                          {renderLeadingIcon(order.status)}
                        </div>

                        <div className="order-main-info">
                          <strong className="order-tracking-id">
                            {order.trackingNumber}
                          </strong>
                          <div className="order-route-text">
                            <span>{shortArea(order.pickupAddress)}</span>
                            <span className="route-arrow" aria-hidden="true">
                              →
                            </span>
                            <span>{shortArea(order.dropAddress)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="order-card-right">
                        {renderStatusVisual(order.status)}
                        <ChevronRight size={20} className="order-chevron" />
                      </div>
                    </div>

                    <div className="order-timeline-info">
                      <div className="order-meta-left">
                        <span className="order-date-text">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <span className="order-meta-sep" aria-hidden="true">
                          •
                        </span>
                        <span
                          className={`order-speed-badge ${
                            order.deliverySpeed === "EXPRESS" ? "express" : "standard"
                          }`}
                        >
                          {order.deliverySpeed === "EXPRESS"
                            ? "Express Delivery"
                            : "Standard Delivery"}
                        </span>
                      </div>

                      <strong className="order-fare">
                        {formatRupees(order.fareTotalPaise)}
                      </strong>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : (
          <div style={{
            background: "#ffffff",
            padding: "36px 20px",
            borderRadius: "16px",
            textAlign: "center",
            marginTop: "20px",
          }}>
            <Package size={44} color="#999" style={{ margin: "0 auto 12px" }} />
            <strong style={{ fontSize: "16px", display: "block", marginBottom: "6px" }}>No orders found</strong>
            <p style={{ color: "#777", fontSize: "14px", marginBottom: "16px" }}>
              You don't have any orders under "{filter}".
            </p>
            <button
              className="primary-btn"
              style={{ width: "auto", display: "inline-flex", padding: "10px 24px" }}
              onClick={() => navigate("/customer/book")}
            >
              Book Delivery
            </button>
          </div>
        )}
      </main>
      <PageHelpButton />
    </div>
  );
}

export default Orders;