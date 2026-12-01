import { useState, useEffect } from "react";
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Truck,
  Headphones,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ordersApi } from "../../api/client";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import CancelOrderModal from "../../components/CancelOrderModal";
import OrderSupportModal from "../../components/OrderSupportModal";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { formatDuration } from "../../utils/formatDuration";
import animatedParcelBoxImg from "../../components/theme/animated-parcel-box.svg";
import "./OrderDetails.css";

function formatPackageField(value, fallback = "") {
  const raw = String(value || fallback).trim();
  if (!raw) return "";
  return raw
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function OrderDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [_error, setError] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true);
      setError("");
      try {
        let res;
        if (id && id.startsWith("PDMS-")) {
          res = await ordersApi.track(id);
        } else if (id) {
          res = await ordersApi.getById(id);
        } else {
          res = await ordersApi.track("PDMS-10246");
        }
        setOrder(res);
      } catch (err) {
        console.error("Failed to load order details", err);
        setError("Could not find order. Showing demo details.");
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [id]);

  const handleConfirmCancel = async (reason) => {
    const targetId = order?.id;
    if (!targetId) {
      throw new Error("Order record is unavailable right now. Please refresh.");
    }
    await ordersApi.cancel(targetId, reason);
    const updated = await ordersApi.getById(targetId);
    setOrder(updated);
  };

  if (loading) {
    return (
      <div className="app" style={{ textAlign: "center", padding: "60px 20px" }}>
        <Loader2 className="animate-spin" size={36} color="#D4030B" style={{ margin: "0 auto 12px" }} />
        <p>Loading order details...</p>
      </div>
    );
  }

  const orderData = order || {
    trackingNumber: "PDMS-10246",
    status: "IN_TRANSIT",
    pickupAddress: "Parvathipuram, Nagercoil",
    dropAddress: "Tower Junction, Court Road, Nagercoil",
    packageType: "SMALL_PARCEL",
    packageWeightKg: 1,
    fareBasePaise: 8000,
    fareDistancePaise: 5000,
    fareSpeedPaise: 3000,
    fareTotalPaise: 16000,
  };

  const isCancellable = ["PLACED", "ASSIGNED"].includes(orderData.status);

  return (
    <div className="app">
      {/* HEADER */}
      <header className="page-header">
        <button
          className="back-btn"
          onClick={() => navigate("/customer/orders")}
        >
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Order Details</h1>
          <p>{orderData.trackingNumber}</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="order-details-page">
        {/* STATUS */}
        <div className="details-status-card">
          <div className="details-status-icon">
            <Truck size={26} />
          </div>

          <div className="details-status-content">
            <strong>{orderData.status.replace(/_/g, " ")}</strong>
            <span>
              {orderData.status === "DELIVERED"
                ? "Delivered successfully"
                : orderData.status === "CANCELLED"
                ? "This order was cancelled"
                : "Your parcel is on the way"}
            </span>
          </div>

          <OrderStatusStamp
            status={orderData.status}
            size={68}
            bgFill="#fffdf2"
          />
        </div>

        {/* DELIVERY ROUTE */}
        <section className="details-card">
          <div className="details-card-heading">
            <div className="details-heading-icon">
              <FoldedMapLocationIcon width={24} height={22} />
            </div>
            <h2>Delivery Route</h2>
          </div>

          <div className="order-route">
            <div className="order-route-item">
              <div className="order-route-marker pickup-marker">
                <MapPin size={17} />
              </div>
              <div className="order-route-content">
                <small>Pickup Location</small>
                <strong>{orderData.pickupAddress}</strong>
              </div>
            </div>

            <div className="order-route-line"></div>

            <div className="order-route-item">
              <div className="order-route-marker destination-marker">
                <MapPin size={17} />
              </div>
              <div className="order-route-content">
                <small>Delivery Location</small>
                <strong>{orderData.dropAddress}</strong>
              </div>
            </div>
          </div>
        </section>

        {/* PACKAGE DETAILS */}
        <section className="details-card">
          <div className="details-card-heading">
            <div className="details-heading-icon">
              <img src={animatedParcelBoxImg} width={26} height={26} alt="" aria-hidden="true" />
            </div>
            <h2>Package Details</h2>
          </div>

          <div className="details-grid">
            <div>
              <span>Package Type</span>
              <strong>{formatPackageField(orderData.packageType, "Small Parcel")}</strong>
            </div>

            <div>
              <span>Weight</span>
              <strong>{orderData.packageWeightKg} KG</strong>
            </div>

            <div>
              <span>Delivery Speed</span>
              <strong>
                {orderData.deliverySpeed === "EXPRESS"
                  ? "Express Delivery"
                  : orderData.deliverySpeed === "STANDARD"
                  ? "Standard Delivery"
                  : formatPackageField(orderData.deliverySpeed, "Express Delivery")}
              </strong>
            </div>

            <div>
              <span>Estimated Duration</span>
              <strong>{formatDuration(orderData.estimatedDurationMins, 20)}</strong>
            </div>
          </div>
        </section>

        {/* PAYMENT BREAKDOWN */}
        <section className="details-card">
          <div className="details-card-heading">
            <div className="details-heading-icon">
              <CreditCard size={18} />
            </div>
            <h2>Payment Breakdown</h2>
          </div>

          <div className="fare-row">
            <span>Base Fare</span>
            <strong>₹{(orderData.fareBasePaise || 8000) / 100}</strong>
          </div>

          <div className="fare-row">
            <span>Distance Charge</span>
            <strong>₹{(orderData.fareDistancePaise || 5000) / 100}</strong>
          </div>

          {(orderData.fareSpeedPaise || 0) > 0 && (
            <div className="fare-row">
              <span>Express Surcharge</span>
              <strong>₹{orderData.fareSpeedPaise / 100}</strong>
            </div>
          )}

          <div className="fare-divider"></div>

          <div className="fare-total">
            <span>Total Paid</span>
            <strong>₹{(orderData.fareTotalPaise || 16000) / 100}</strong>
          </div>
        </section>

        {/* CANCEL ORDER ACTION IF ELIGIBLE */}
        {isCancellable && (
          <button
            type="button"
            style={{
              width: "100%",
              padding: "13px",
              background: "#fee2e2",
              color: "#b91c1c",
              border: "1px solid #f87171",
              borderRadius: "12px",
              fontWeight: "700",
              cursor: "pointer",
              marginBottom: "16px",
            }}
            onClick={() => setShowCancelModal(true)}
          >
            Cancel Booking
          </button>
        )}

        {/* SUPPORT */}
        <button
          type="button"
          className="help-btn"
          onClick={() => setShowSupportModal(true)}
        >
          <span className="help-btn-left">
            <span className="help-btn-icon" aria-hidden="true">
              <Headphones size={20} className="help-btn-headset" />
              <span className="help-btn-pulse" />
            </span>
            <span className="help-btn-copy">
              <strong>Need Help with this Order?</strong>
              <small>24/7 Live Support • Tap to chat with an agent</small>
            </span>
          </span>
          <span className="help-btn-cta">
            <span className="help-online-dot" aria-hidden="true" />
            Get Help
            <ChevronRight size={15} className="help-btn-arrow" />
          </span>
        </button>
      </main>

      <PageHelpButton order={orderData} />

      <CancelOrderModal
        isOpen={showCancelModal}
        order={orderData}
        onClose={() => setShowCancelModal(false)}
        onConfirmCancel={handleConfirmCancel}
      />

      <OrderSupportModal
        isOpen={showSupportModal}
        order={orderData}
        onClose={() => setShowSupportModal(false)}
      />
    </div>
  );
}

export default OrderDetails;