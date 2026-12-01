import { useState, useEffect } from "react";
import {
  ChevronRight,
  Package,
  Search,
  ClipboardList,
  Truck,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ordersApi, notificationsApi } from "../../api/client";
import LiveTrackTruckIcon from "../../components/LiveTrackTruckIcon";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import AnimatedBellIcon from "../../components/AnimatedBellIcon";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import deliveryPhotoImg from "../../components/theme/delivery-photo.jpg";

function CustomerHome() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeOrder, setActiveOrder] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        // Fetch active orders
        const ordersRes = await ordersApi.list({ limit: 5 });
        const list = ordersRes?.orders || [];
        const active = list.find((o) =>
          ["PLACED", "ASSIGNED", "PICKUP_IN_PROGRESS", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(o.status),
        );
        setActiveOrder(active || null);

        // Fetch notifications count
        const notifs = await notificationsApi.getAll();
        const unread = (notifs || []).filter((n) => !n.isRead).length;
        setUnreadNotifications(unread);
      } catch (err) {
        console.warn("Error fetching dashboard data", err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const formatStatus = (status) => {
    switch (status) {
      case "PLACED":
        return "Booking Placed";
      case "ASSIGNED":
        return "Partner Assigned";
      case "PICKUP_IN_PROGRESS":
        return "Pickup in Progress";
      case "PICKED_UP":
        return "Picked Up";
      case "IN_TRANSIT":
        return "In Transit";
      case "OUT_FOR_DELIVERY":
        return "Out for Delivery";
      default:
        return status;
    }
  };

  return (
    <div className="app">
      {/* HEADER */}
      <header className="top-header">
        <div className="brand-row">
          <NoroHomeLogo className="brand-logo" />

          <div>
            <h1>NORO</h1>
            <p>Delivery made easy</p>
          </div>
        </div>

        <div className="location">
          <FoldedMapLocationIcon width={30} height={27} />
          <span>Nagercoil</span>
          <ChevronRight size={18} />
        </div>

        <button
          type="button"
          className="notification-btn"
          aria-label="Notifications"
          onClick={() => navigate("/customer/notifications")}
        >
          <AnimatedBellIcon size={34} />
          {unreadNotifications > 0 && <span></span>}
        </button>
      </header>

      {/* SEARCH */}
      <div className="search-box">
        <Search size={23} />
        <input
          type="text"
          placeholder="Where are you sending today?"
          onClick={() => navigate("/customer/book")}
          readOnly
        />
      </div>

      <main>
        {/* HERO BANNER */}
        <section className="hero-banner">
          <div className="hero-content">
            <p className="hero-small">FAST & SAFE</p>

            <h2>
              Parcel Delivery
              <br />
              <span>At Your Door</span>
            </h2>

            <p className="hero-description">
              Quick pickup • Safe delivery • Live tracking
            </p>

            <button
              className="primary-btn"
              onClick={() => navigate("/customer/book")}
            >
              Book Delivery
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="hero-graphic">
            <img className="hero-delivery-photo" src={deliveryPhotoImg} alt="Delivery partner holding a parcel" />
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <section className="section">
          <div className="section-title">
            <h3>Quick Actions</h3>
          </div>

          <div className="quick-actions">
            {/* BOOK PARCEL */}
            <div
              className="quick-item"
              onClick={() => navigate("/customer/book")}
            >
              <div className="quick-icon">
                <Package />
              </div>
              <span>Book Parcel</span>
            </div>

            {/* TRACK PARCEL */}
            <div
              className="quick-item"
              onClick={() =>
                navigate(
                  activeOrder
                    ? `/customer/track?id=${activeOrder.trackingNumber}`
                    : "/customer/track",
                )
              }
            >
              <div className="quick-icon">
                <LiveTrackTruckIcon width={32} height={20} />
              </div>
              <span>Track Parcel</span>
            </div>

            {/* MY ORDERS */}
            <div
              className="quick-item"
              onClick={() => navigate("/customer/orders")}
            >
              <div className="quick-icon">
                <ClipboardList />
              </div>
              <span>My Orders</span>
            </div>

            {/* ADDRESSES */}
            <div
              className="quick-item"
              onClick={() => navigate("/customer/addresses")}
            >
              <div className="quick-icon">
                <FoldedMapLocationIcon width={26} height={24} />
              </div>
              <span>Addresses</span>
            </div>
          </div>
        </section>

        {/* ACTIVE DELIVERY */}
        <section className="section">
          <div className="section-heading">
            <h3>Active Delivery</h3>
            {activeOrder && <span className="live-status">● LIVE</span>}
          </div>

          {activeOrder ? (
            <div
              className="active-card"
              onClick={() => navigate(`/customer/order/${activeOrder.id}`)}
              style={{ cursor: "pointer" }}
            >
              <div className="active-top">
                <div className="delivery-id">
                  <div className="small-icon">
                    <Truck size={20} />
                  </div>

                  <div>
                    <strong>{activeOrder.trackingNumber}</strong>
                    <span>
                      {activeOrder.deliverySpeed === "EXPRESS"
                        ? "Express Delivery"
                        : "Standard Delivery"}
                    </span>
                  </div>
                </div>

                <OrderStatusStamp
                  status={activeOrder.status}
                  size={56}
                  bgFill="#ffffff"
                  label={formatStatus(activeOrder.status)}
                />
              </div>

              <div className="delivery-route">
                <div className="route-point">
                  <span className="route-dot pickup"></span>
                  <div>
                    <small>Pickup</small>
                    <strong>
                      {activeOrder.pickupAddress.split(",")[0] || "Parvathipuram"}
                    </strong>
                  </div>
                </div>

                <div className="route-connector"></div>

                <div className="route-point">
                  <span className="route-dot destination"></span>
                  <div>
                    <small>Destination</small>
                    <strong>
                      {activeOrder.dropAddress.split(",")[0] || "Nagercoil"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="active-footer">
                <div className="arrival">
                  <Clock3 size={18} />
                  <span>
                    Est. {activeOrder.estimatedDurationMins || 20} mins
                  </span>
                </div>

                <button
                  type="button"
                  className="track-link-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/customer/track?id=${activeOrder.trackingNumber}`);
                  }}
                >
                  <LiveTrackTruckIcon width={48} height={29} />
                  <span>Track Live</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                background: "#ffffff",
                padding: "24px",
                borderRadius: "16px",
                textAlign: "center",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <Package size={40} color="#FDE10F" style={{ margin: "0 auto 12px" }} />
              <strong style={{ display: "block", marginBottom: "6px" }}>No Active Delivery</strong>
              <p style={{ color: "#777", fontSize: "14px", marginBottom: "16px" }}>
                Ready to send a parcel across town? Book in 3 simple steps.
              </p>
              <button
                className="primary-btn"
                style={{ width: "auto", display: "inline-flex", padding: "10px 24px" }}
                onClick={() => navigate("/customer/book")}
              >
                Send a Parcel
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </section>
      </main>
      <PageHelpButton order={activeOrder} />
    </div>
  );
}

export default CustomerHome;
