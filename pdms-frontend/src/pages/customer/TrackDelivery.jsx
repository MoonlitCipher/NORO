import { useState, useEffect } from "react";
import {
  ArrowLeft,
  MapPin,
  Package,
  Truck,
  Phone,
  Check,
  Clock3,
  Loader2,
  Star,
  Radio,
  AlertCircle,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { ordersApi } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useTrackingSocket } from "../../hooks/useTrackingSocket";
import GoogleMapPicker from "../../components/maps/GoogleMapPicker";

function TrackDelivery() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const queryParams = new URLSearchParams(location.search);
  const paramId = queryParams.get("id") || "";

  const [lookupInput, setLookupInput] = useState(paramId);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(paramId));
  const [error, setError] = useState("");

  const { connectionStatus, liveLocation, lastEvent } = useTrackingSocket(
    order?.id || null,
    undefined,
    order?.trackingNumber || paramId,
  );

  useEffect(() => {
    if (!paramId) {
      setLoading(false);
      return;
    }

    async function loadTracking() {
      setLoading(true);
      setError("");
      try {
        const publicData = await ordersApi.track(paramId);
        let merged = publicData;
        if (user && publicData?.id) {
          try {
            const full = await ordersApi.getById(publicData.id);
            merged = full;
          } catch {
            // Keep public tracking summary if current user is not order owner
          }
        }
        setOrder(merged);
      } catch (err) {
        setError(err.message || `Tracking ID ${paramId} was not found.`);
        setOrder(null);
      } finally {
        setLoading(false);
      }
    }

    loadTracking();
  }, [paramId, user]);

  useEffect(() => {
    if (lastEvent?.status) {
      setOrder((prev) => (prev ? { ...prev, status: lastEvent.status } : prev));
    }
  }, [lastEvent?.status]);

  const handleLookup = (e) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    navigate(`/customer/track?id=${encodeURIComponent(lookupInput.trim())}`);
  };

  const latestPoint = liveLocation || (order?.trackingPoints?.[0] ? {
    latitude: order.trackingPoints[0].latitude,
    longitude: order.trackingPoints[0].longitude,
  } : null);

  const partnerName = order?.partner?.user?.name || null;
  const partnerPhone = order?.partner?.user?.phone || null;
  const partnerRating = order?.partner?.rating;
  const partnerDeliveries = order?.partner?.totalDeliveries;

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate(user ? "/customer" : "/")}>
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Track Delivery</h1>
          <p>Follow your parcel in real time</p>
        </div>
      </header>

      <main className="tracking-page">
        <form onSubmit={handleLookup} style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Enter tracking number (e.g. PDMS-10246)"
            style={{ flex: 1, padding: "10px 12px", borderRadius: "10px", border: "1px solid #ddd" }}
          />
          <button
            type="submit"
            style={{ padding: "10px 16px", borderRadius: "10px", border: "none", background: "#D4030B", color: "#fff", fontWeight: "700" }}
          >
            Track
          </button>
        </form>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} color="#D4030B" style={{ margin: "0 auto 10px" }} />
            <p>Loading live tracking...</p>
          </div>
        ) : error ? (
          <div className="form-card" style={{ textAlign: "center", padding: "28px" }}>
            <AlertCircle size={36} color="#b91c1c" style={{ margin: "0 auto 8px" }} />
            <p style={{ color: "#b91c1c", fontWeight: "600", margin: 0 }}>{error}</p>
          </div>
        ) : !order ? (
          <div className="form-card" style={{ textAlign: "center", padding: "28px" }}>
            <Package size={36} color="#888" style={{ margin: "0 auto 8px" }} />
            <p style={{ color: "#666", margin: 0 }}>Enter a tracking ID above to view real-time parcel status.</p>
          </div>
        ) : (
          <>
            <section className="tracking-status-card">
              <div className="tracking-status-top">
                <div>
                  <span>Booking ID</span>
                  <strong>{order.trackingNumber}</strong>
                </div>
                <span className="status-badge">{order.status.replaceAll("_", " ")}</span>
              </div>

              <div className="tracking-route-text">
                <div>
                  <small>From</small>
                  <strong>{order.pickupAddress?.split(",")[0]}</strong>
                </div>
                <span>→</span>
                <div>
                  <small>To</small>
                  <strong>{order.dropAddress?.split(",")[0]}</strong>
                </div>
              </div>
            </section>

            <section style={{ marginBottom: "14px" }}>
              <GoogleMapPicker
                readOnly
                pickupLocation={order.pickupLat ? { lat: order.pickupLat, lng: order.pickupLng } : undefined}
                dropLocation={order.dropLat ? { lat: order.dropLat, lng: order.dropLng } : undefined}
                liveLocation={latestPoint}
              />
            </section>

            <section className="eta-card">
              <div className="eta-icon"><Clock3 size={24} /></div>
              <div>
                <span>Estimated Duration</span>
                <strong>{order.estimatedDurationMins || 18} minutes</strong>
              </div>
              <div className="eta-live" style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
                <Radio size={14} />
                {connectionStatus === "connected"
                  ? latestPoint
                    ? `GPS: ${latestPoint.latitude.toFixed(4)}, ${latestPoint.longitude.toFixed(4)}`
                    : "LIVE TRACKING"
                  : connectionStatus.toUpperCase()}
              </div>
            </section>

            {partnerName && (
              <section className="form-card">
                <div className="card-heading">
                  <div className="card-heading-icon"><Truck size={21} /></div>
                  <div>
                    <h2>Delivery Partner</h2>
                    <p>Assigned to your parcel</p>
                  </div>
                </div>

                <div className="partner-card">
                  <div className="partner-avatar">
                    {partnerName.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div className="partner-details">
                    <strong>{partnerName}</strong>
                    <span>NORO Delivery Partner</span>
                    {partnerRating !== undefined && (
                      <small>
                        <Star size={13} aria-hidden="true" /> {partnerRating} • {partnerDeliveries || 0} deliveries
                      </small>
                    )}
                  </div>
                </div>

                {partnerPhone && (
                  <div className="partner-actions">
                    <button onClick={() => window.open(`tel:${partnerPhone}`)}>
                      <Phone size={18} />
                      Call Partner
                    </button>
                  </div>
                )}
              </section>
            )}

            <section className="form-card">
              <div className="card-heading">
                <div className="card-heading-icon"><Package size={21} /></div>
                <div>
                  <h2>Delivery Status</h2>
                  <p>Live timeline milestones</p>
                </div>
              </div>

              <div className="tracking-timeline">
                {(order.events || []).map((ev, idx) => (
                  <div key={ev.id || idx} className="timeline-item completed">
                    <div className="timeline-icon"><Check size={16} /></div>
                    <div>
                      <strong>{ev.title}</strong>
                      <span>
                        {new Date(ev.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))}

                {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                  <div className="timeline-item">
                    <div className="timeline-icon"><MapPin size={16} /></div>
                    <div>
                      <strong>Delivered</strong>
                      <span>Estimated {order.estimatedDurationMins || 18} mins</span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default TrackDelivery;
