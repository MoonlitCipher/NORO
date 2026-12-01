import { useState, useEffect } from "react";
import {
  ArrowLeft,
  MapPin,
  Package,
  Truck,
  Phone,
  MessageCircle,
  Check,
  Clock3,
  Star,
  Radio,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { ordersApi } from "../../api/client";
import { useTrackingSocket } from "../../hooks/useTrackingSocket";
import DeliveredStampBadge from "../../components/DeliveredStampBadge";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { formatDuration } from "../../utils/formatDuration";

function TrackDelivery() {
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const paramId = queryParams.get("id") || "PDMS-10246";

  const [order, setOrder] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);

  const { connectionStatus, liveLocation } = useTrackingSocket(order?.id || paramId);

  useEffect(() => {
    async function loadTracking() {
      try {
        const data = await ordersApi.track(paramId);
        setOrder(data);
      } catch (err) {
        console.warn("Could not track order directly, loading demo data", err);
      }
    }

    loadTracking();
  }, [paramId]);

  const trackingData = order || {
    trackingNumber: paramId,
    status: "IN_TRANSIT",
    pickupAddress: "Parvathipuram, Nagercoil",
    dropAddress: "Tower Junction, Nagercoil",
    estimatedDurationMins: 18,
    partner: {
      user: { name: "Raj Kumar", phone: "9876500002" },
      rating: 4.8,
      totalDeliveries: 326,
    },
    events: [
      {
        title: "Booking Confirmed",
        createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      },
      {
        title: "Pickup Completed",
        createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      },
      {
        title: "Parcel In Transit",
        createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      },
    ],
  };

  const partnerName = trackingData.partner?.user?.name || "Raj Kumar";
  const partnerPhone = trackingData.partner?.user?.phone || "+91 98765 00002";
  const partnerRating = trackingData.partner?.rating || 4.8;
  const partnerDeliveries = trackingData.partner?.totalDeliveries || 326;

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
          <h1>Track Delivery</h1>
          <p>Follow your parcel in real time</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="tracking-page">
        {/* ORDER STATUS */}
        <section className="tracking-status-card">
          <div className="tracking-status-top">
            <div>
              <span>Booking ID</span>
              <strong>{trackingData.trackingNumber}</strong>
            </div>

            <OrderStatusStamp
              status={trackingData.status}
              size={64}
              bgFill="#ffffff"
            />
          </div>

          <div className="tracking-route-text">
            <div>
              <small>From</small>
              <strong>{trackingData.pickupAddress.split(",")[0]}</strong>
            </div>

            <span>→</span>

            <div>
              <small>To</small>
              <strong>{trackingData.dropAddress.split(",")[0]}</strong>
            </div>
          </div>
        </section>

        {/* MAP */}
        <section className="tracking-map">
          <div className="map-grid"></div>
          <div className="map-route"></div>

          <div className="map-pin pickup-map-pin">
            <MapPin size={20} />
          </div>

          <div className="delivery-vehicle">
            <Truck size={25} />
          </div>

          <div className="map-pin destination-map-pin">
            <MapPin size={20} />
          </div>

          <div className="map-label pickup-label">Pickup</div>
          <div className="map-label destination-label">Destination</div>
        </section>

        {/* ETA */}
        <section className="eta-card">
          <div className="eta-icon">
            <Clock3 size={24} />
          </div>

          <div>
            <span>Estimated Arrival</span>
            <strong>{formatDuration(trackingData.estimatedDurationMins, 18)}</strong>
          </div>

          <div className="eta-live" style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
            <Radio size={14} />
            {connectionStatus === "connected"
              ? liveLocation
                ? `GPS: ${liveLocation.latitude.toFixed(4)}, ${liveLocation.longitude.toFixed(4)}`
                : "LIVE TRACKING"
              : "CONNECTING..."}
          </div>
        </section>

        {/* DELIVERY PARTNER */}
        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <Truck size={21} />
            </div>

            <div>
              <h2>Delivery Partner</h2>
              <p>Your parcel is currently with the partner</p>
            </div>
          </div>

          <div className="partner-card">
            <div className="partner-avatar">
              {partnerName.split(" ").map((n) => n[0]).join("")}
            </div>

            <div className="partner-details">
              <strong>{partnerName}</strong>
              <span>PDMS Delivery Partner</span>
              <small><Star size={13} aria-hidden="true" /> {partnerRating} • {partnerDeliveries} deliveries</small>
            </div>
          </div>

          <div className="partner-actions">
            <button onClick={() => window.open(`tel:${partnerPhone}`)}>
              <Phone size={18} />
              Call
            </button>

            <button type="button" onClick={() => setChatOpen(true)}>
              <MessageCircle size={18} />
              Message
            </button>
          </div>
        </section>

        {/* DELIVERY TIMELINE */}
        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <Package size={21} />
            </div>

            <div>
              <h2>Delivery Status</h2>
              <p>Current delivery progress</p>
            </div>
          </div>

          <div className="tracking-timeline">
            {(trackingData.events || []).map((ev, idx) => {
              const evKey = String(ev.status || "").toUpperCase();
              const evTitle = String(ev.title || "");
              const stampStatus =
                evKey === "DELIVERED" || /delivered/i.test(evTitle)
                  ? "DELIVERED"
                  : evKey === "CANCELLED" || /canceled|cancelled/i.test(evTitle)
                    ? "CANCELLED"
                    : evKey === "PLACED" || /placed|booked/i.test(evTitle)
                      ? "PLACED"
                      : evKey === "IN_TRANSIT" ||
                        evKey === "OUT_FOR_DELIVERY" ||
                        evKey === "PICKED_UP" ||
                        /transit|picked up|out for delivery/i.test(evTitle)
                        ? "IN_TRANSIT"
                        : null;
              return (
                <div
                  key={ev.id || idx}
                  className={`timeline-item completed ${stampStatus ? "timeline-delivered-row" : ""
                    }`}
                >
                  <div className="timeline-icon">
                    <Check size={16} />
                  </div>

                  <div className="timeline-copy">
                    <strong>{ev.title}</strong>
                    <span>
                      {new Date(ev.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {stampStatus && (
                    <div className="timeline-stamp-slot">
                      <OrderStatusStamp status={stampStatus} size={54} bgFill="#ffffff" />
                    </div>
                  )}
                </div>
              );
            })}

            {trackingData.status !== "DELIVERED" && trackingData.status !== "CANCELLED" && (
              <div className="timeline-item timeline-delivered-row pending-delivered-row">
                <div className="timeline-icon">
                  <MapPin size={16} />
                </div>

                <div className="timeline-copy">
                  <strong>Delivered</strong>
                  <span>Estimated {formatDuration(trackingData.estimatedDurationMins, 18)}</span>
                </div>

                <div className="timeline-stamp-slot">
                  <DeliveredStampBadge size={54} bgFill="#ffffff" label="Delivered" />
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <PageHelpButton order={trackingData} />

      <NoroActionModal
        isOpen={chatOpen}
        mode="result"
        scene="supportSent"
        pillVariant="order"
        pillText={partnerName}
        title="NORO Partner Channel"
        description={`You can reach ${partnerName} directly by phone (${partnerPhone}) or open Help & Support for live operations coordination.`}
        confirmLabel="Got It"
        onConfirm={() => setChatOpen(false)}
        onClose={() => setChatOpen(false)}
      />
    </div>
  );
}

export default TrackDelivery;
