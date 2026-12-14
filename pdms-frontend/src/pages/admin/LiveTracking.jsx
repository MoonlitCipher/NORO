import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  MapPin,
  Truck,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../api/client";
import { useTrackingSocket } from "../../hooks/useTrackingSocket";
import GoogleMapPicker from "../../components/maps/GoogleMapPicker";

function LiveTracking() {
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const { liveLocation, connectionStatus } = useTrackingSocket(
    selectedOrder?.id || null,
    undefined,
    selectedOrder?.trackingNumber,
  );

  const loadActive = useCallback(async () => {
    try {
      const list = await adminApi.getLiveTracking();
      setDeliveries(list || []);
      if (list?.length && !selectedOrder) {
        setSelectedOrder(list[0]);
      }
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, [selectedOrder]);

  useEffect(() => {
    loadActive();
    const timer = setInterval(loadActive, 15000);
    return () => clearInterval(timer);
  }, [loadActive]);

  const activePoint =
    liveLocation ||
    (selectedOrder?.trackingPoints?.[0]
      ? {
          latitude: selectedOrder.trackingPoints[0].latitude,
          longitude: selectedOrder.trackingPoints[0].longitude,
        }
      : null);

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button className="back-btn" onClick={() => navigate("/admin")}>
            <ArrowLeft size={21} />
          </button>
          <div>
            <h1>Live Operations Map</h1>
            <p>Fleet tracking & real-time delivery status</p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadActive}
          style={{ background: "#fff", border: "1px solid #ddd", borderRadius: "10px", padding: "8px", display: "flex" }}
          title="Refresh fleet"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {selectedOrder && (
          <section className="form-card" style={{ marginBottom: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <strong>Live Map: {selectedOrder.trackingNumber}</strong>
              <span style={{ fontSize: "12px", color: "#16a34a", fontWeight: "700" }}>
                Socket: {connectionStatus}
              </span>
            </div>
            <GoogleMapPicker
              readOnly
              pickupLocation={selectedOrder.pickupLat ? { lat: selectedOrder.pickupLat, lng: selectedOrder.pickupLng } : undefined}
              dropLocation={selectedOrder.dropLat ? { lat: selectedOrder.dropLat, lng: selectedOrder.dropLng } : undefined}
              liveLocation={activePoint}
            />
          </section>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : deliveries.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {deliveries.map((del) => {
              const latestLoc =
                selectedOrder?.id === del.id && liveLocation
                  ? liveLocation
                  : del.trackingPoints?.[0];
              const isSelected = selectedOrder?.id === del.id;
              return (
                <div
                  key={del.id}
                  className="form-card"
                  onClick={() => setSelectedOrder(del)}
                  style={{
                    padding: "16px",
                    cursor: "pointer",
                    border: isSelected ? "2px solid #D4030B" : undefined,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "16px" }}>{del.trackingNumber}</strong>
                    <span className="details-live-badge">● LIVE</span>
                  </div>

                  <p style={{ margin: "4px 0", fontSize: "14px", color: "#444" }}>
                    <b>Current Status:</b> {del.status.replaceAll("_", " ")}
                  </p>

                  <div style={{ fontSize: "13px", color: "#555", margin: "6px 0" }}>
                    Partner: <b>{del.partner?.user?.name || "Assigned Partner"}</b> ({del.partner?.vehicles?.[0]?.plateNumber || "Bike"}) <br />
                    Customer: <b>{del.customer?.name}</b> ({del.customer?.phone})
                  </div>

                  {latestLoc && (
                    <div style={{ background: "#f0fdf4", padding: "8px 12px", borderRadius: "8px", margin: "8px 0", fontSize: "12px", color: "#166534" }}>
                      <MapPin size={14} style={{ verticalAlign: "middle", marginRight: 4 }} aria-hidden="true" />
                      Last GPS: {latestLoc.latitude.toFixed(4)}, {latestLoc.longitude.toFixed(4)} ({latestLoc.speed || 0} km/h)
                    </div>
                  )}

                  <button
                    className="continue-btn"
                    style={{ marginTop: "8px", padding: "8px" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/customer/track?id=${del.trackingNumber}`);
                    }}
                  >
                    Open Live Timeline
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "40px", background: "#fff", borderRadius: "16px" }}>
            <Truck size={40} color="#888" style={{ margin: "0 auto 12px" }} />
            <h3>No Deliveries in Transit</h3>
            <p style={{ color: "#666" }}>Currently there are no parcels on the road.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default LiveTracking;
