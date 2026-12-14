import { useCallback, useState, useEffect } from "react";
import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  Truck,
  Headphones,
  Loader2,
  AlertCircle,
  FileText,
  Star,
  Navigation,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ordersApi } from "../../api/client";
import "./OrderDetails.css";

function OrderDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      let res;
      if (id && id.startsWith("PDMS-")) {
        res = await ordersApi.track(id);
      } else if (id) {
        res = await ordersApi.getById(id);
      } else {
        throw new Error("Order ID is missing");
      }
      setOrder(res);
    } catch (err) {
      console.error("Failed to load order details", err);
      setError(err.message || "Could not load order details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancel = async () => {
    const reason = prompt("Please provide a reason for cancellation:");
    if (!reason?.trim()) return;

    setCancelling(true);
    try {
      await ordersApi.cancel(order.id, reason.trim());
      await fetchOrder();
    } catch (err) {
      alert(err.message || "Could not cancel order.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="app" style={{ textAlign: "center", padding: "60px 20px" }}>
        <Loader2 className="animate-spin" size={36} color="#D4030B" style={{ margin: "0 auto 12px" }} />
        <p>Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="app">
        <header className="page-header">
          <button className="back-btn" onClick={() => navigate("/customer/orders")}>
            <ArrowLeft size={21} />
          </button>
          <div>
            <h1>Order Details</h1>
            <p>Unavailable</p>
          </div>
        </header>
        <main className="order-details-page" style={{ textAlign: "center", padding: "40px 20px" }}>
          <AlertCircle size={40} color="#b91c1c" style={{ margin: "0 auto 12px" }} />
          <p style={{ color: "#b91c1c", fontWeight: "600" }}>{error || "Order not found."}</p>
          <button className="continue-btn" onClick={() => navigate("/customer/orders")}>
            Back to Orders
          </button>
        </main>
      </div>
    );
  }

  const isCancellable = ["PLACED", "ASSIGNED", "PICKUP_IN_PROGRESS"].includes(order.status);
  const isTrackable = !["DELIVERED", "CANCELLED"].includes(order.status);

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer/orders")}>
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Order Details</h1>
          <p>{order.trackingNumber}</p>
        </div>
      </header>

      <main className="order-details-page">
        <div className="details-status-card">
          <div className="details-status-icon">
            <Truck size={26} />
          </div>
          <div className="details-status-content">
            <strong>{order.status.replaceAll("_", " ")}</strong>
            <span>
              {order.status === "DELIVERED"
                ? "Delivered successfully"
                : order.status === "CANCELLED"
                  ? "This order was cancelled"
                  : "Your parcel is on the way"}
            </span>
          </div>
          {["IN_TRANSIT", "OUT_FOR_DELIVERY", "PICKUP_IN_PROGRESS"].includes(order.status) && (
            <span className="details-live-badge">LIVE</span>
          )}
        </div>

        {/* ROUTE */}
        <section className="details-card">
          <div className="details-card-heading">
            <div className="details-heading-icon"><MapPin size={18} /></div>
            <h2>Delivery Route</h2>
          </div>

          <div className="order-route">
            <div className="order-route-item">
              <div className="order-route-marker pickup-marker"><MapPin size={17} /></div>
              <div className="order-route-content">
                <small>Pickup Location</small>
                <strong>{order.pickupAddress}</strong>
              </div>
            </div>
            <div className="order-route-line"></div>
            <div className="order-route-item">
              <div className="order-route-marker destination-marker"><MapPin size={17} /></div>
              <div className="order-route-content">
                <small>Delivery Location</small>
                <strong>{order.dropAddress}</strong>
              </div>
            </div>
          </div>
        </section>

        {/* PACKAGE */}
        <section className="details-card">
          <div className="details-card-heading">
            <div className="details-heading-icon"><Package size={18} /></div>
            <h2>Package Details</h2>
          </div>

          <div className="details-grid">
            <div>
              <span>Package Type</span>
              <strong>{order.packageType}</strong>
            </div>
            <div>
              <span>Weight</span>
              <strong>{order.packageWeightKg} KG</strong>
            </div>
            <div>
              <span>Vehicle & Speed</span>
              <strong>{order.vehicleType || "BIKE"} • {order.deliverySpeed}</strong>
            </div>
            <div>
              <span>Estimated Duration</span>
              <strong>{order.estimatedDurationMins || 20} mins</strong>
            </div>
          </div>
        </section>

        {/* PAYMENT BREAKDOWN */}
        <section className="details-card">
          <div className="details-card-heading">
            <div className="details-heading-icon"><CreditCard size={18} /></div>
            <h2>Payment Breakdown</h2>
          </div>

          <div className="fare-row">
            <span>Base Fare</span>
            <strong>₹{(order.fareBasePaise || 0) / 100}</strong>
          </div>
          <div className="fare-row">
            <span>Distance Charge</span>
            <strong>₹{(order.fareDistancePaise || 0) / 100}</strong>
          </div>
          {(order.fareWeightPaise || 0) > 0 && (
            <div className="fare-row">
              <span>Weight Surcharge</span>
              <strong>₹{order.fareWeightPaise / 100}</strong>
            </div>
          )}
          {(order.fareSpeedPaise || 0) > 0 && (
            <div className="fare-row">
              <span>Express Surcharge</span>
              <strong>₹{order.fareSpeedPaise / 100}</strong>
            </div>
          )}
          <div className="fare-divider"></div>
          <div className="fare-total">
            <span>Total Fare</span>
            <strong>₹{(order.fareTotalPaise || 0) / 100}</strong>
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
          {isTrackable && (
            <button
              type="button"
              onClick={() => navigate(`/customer/track?id=${order.trackingNumber}`)}
              style={{ padding: "12px", borderRadius: "12px", border: "1px solid #ddd", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontWeight: "600" }}
            >
              <Navigation size={16} /> Track Live
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(`/customer/invoice/${order.id}`)}
            style={{ padding: "12px", borderRadius: "12px", border: "1px solid #ddd", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontWeight: "600" }}
          >
            <FileText size={16} /> Invoice
          </button>

          {order.status === "DELIVERED" && !order.review && (
            <button
              type="button"
              onClick={() => navigate(`/customer/review/${order.id}`)}
              style={{ padding: "12px", borderRadius: "12px", border: "none", background: "#FDE10F", color: "#171717", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontWeight: "700" }}
            >
              <Star size={16} /> Rate Delivery
            </button>
          )}
        </div>

        {order.review && (
          <section className="details-card">
            <div className="details-card-heading">
              <div className="details-heading-icon"><Star size={18} /></div>
              <h2>Your Rating: {order.review.rating}/5</h2>
            </div>
            {order.review.comment && <p style={{ margin: 0, color: "#444" }}>{order.review.comment}</p>}
          </section>
        )}

        {isCancellable && (
          <button
            type="button"
            style={{
              width: "100%",
              padding: "12px",
              background: "#fee2e2",
              color: "#b91c1c",
              border: "1px solid #f87171",
              borderRadius: "12px",
              fontWeight: "600",
              cursor: "pointer",
              marginBottom: "14px",
            }}
            disabled={cancelling}
            onClick={handleCancel}
          >
            {cancelling ? "Processing..." : "Cancel Booking"}
          </button>
        )}

        <button
          className="help-btn"
          onClick={() => navigate(`/customer/support?orderId=${order.id}`)}
        >
          <Headphones size={18} />
          Need Help with this Order?
        </button>
      </main>
    </div>
  );
}

export default OrderDetails;
