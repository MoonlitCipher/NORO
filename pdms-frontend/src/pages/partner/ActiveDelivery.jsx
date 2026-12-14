import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Truck,
  MapPin,
  Phone,
  Package,
  CheckCircle,
  Loader2,
  Camera,
  Radio,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi, trackingApi, uploadsApi } from "../../api/client";
import { useTrackingSocket } from "../../hooks/useTrackingSocket";

function ActiveDelivery() {
  const navigate = useNavigate();
  const [activeJob, setActiveJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const [proofNotes, setProofNotes] = useState("Handed over to recipient");
  const [proofFile, setProofFile] = useState(null);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [lastGpsSent, setLastGpsSent] = useState(null);
  const watchIdRef = useRef(null);

  const { connectionStatus, broadcastLocation } = useTrackingSocket(
    activeJob?.id || null,
    undefined,
    activeJob?.trackingNumber,
  );

  const loadJob = async () => {
    setLoading(true);
    try {
      const job = await partnerApi.getActiveJob();
      setActiveJob(job);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, []);

  // Broadcast partner GPS coordinates while active toggle is enabled
  useEffect(() => {
    if (!gpsEnabled || !activeJob?.id || !navigator.geolocation) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    const sendCoords = (pos) => {
      const { latitude, longitude, speed, heading } = pos.coords;
      const sentViaSocket = broadcastLocation(
        latitude,
        longitude,
        speed || 0,
        heading || 0,
      );
      if (!sentViaSocket) {
        trackingApi
          .recordLocation(activeJob.id, {
            latitude,
            longitude,
            speed: speed || 0,
            heading: heading || 0,
          })
          .catch(() => undefined);
      } else {
        partnerApi.updateLocation(latitude, longitude).catch(() => undefined);
      }
      setLastGpsSent({ latitude, longitude, at: new Date().toLocaleTimeString() });
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      sendCoords,
      (err) => console.warn("GPS watch error:", err.message),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [gpsEnabled, activeJob?.id, broadcastLocation]);

  const runAction = async (fn, successMsg) => {
    setActing(true);
    try {
      await fn();
      if (successMsg) alert(successMsg);
      await loadJob();
    } catch (e) {
      alert(e.message || "Action failed");
    } finally {
      setActing(false);
    }
  };

  const handleDeliver = async (e) => {
    e.preventDefault();
    setActing(true);
    try {
      let proofUrl;
      if (proofFile) {
        const uploaded = await uploadsApi.upload(proofFile, "pod");
        proofUrl = uploaded.url;
      }

      await partnerApi.completeDelivery(activeJob.id, {
        ...(proofUrl ? { proofUrl } : {}),
        notes: proofNotes.trim() || "Handed over to recipient",
      });
      setGpsEnabled(false);
      alert("Delivery completed successfully! Earning credited to your wallet.");
      navigate("/partner/earnings");
    } catch (err) {
      alert(err.message || "Failed to complete delivery");
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="app" style={{ textAlign: "center", padding: "60px" }}>
        <Loader2 className="animate-spin" size={32} style={{ margin: "0 auto 10px" }} />
        <p>Loading active delivery...</p>
      </div>
    );
  }

  if (!activeJob) {
    return (
      <div className="app">
        <header className="page-header">
          <button className="back-btn" onClick={() => navigate("/partner")}>
            <ArrowLeft size={21} />
          </button>
          <div>
            <h1>Active Delivery</h1>
            <p>Task status</p>
          </div>
        </header>

        <main className="form-page" style={{ padding: "40px 20px", textAlign: "center" }}>
          <Package size={48} color="#888" style={{ margin: "0 auto 12px" }} />
          <h3>No Active Delivery</h3>
          <p style={{ color: "#666", marginBottom: "20px" }}>
            You do not currently have any deliveries in progress.
          </p>
          <button className="continue-btn" onClick={() => navigate("/partner/requests")}>
            Browse Available Jobs
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/partner")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Active Delivery</h1>
          <p>{activeJob.trackingNumber}</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <div className="details-status-card" style={{ marginBottom: "16px" }}>
          <div className="details-status-icon"><Truck size={26} /></div>
          <div className="details-status-content">
            <strong>{activeJob.status.replaceAll("_", " ")}</strong>
            <span>Active Assignment</span>
          </div>
          <span className="details-live-badge">LIVE</span>
        </div>

        {/* LIVE GPS BROADCAST CONTROL */}
        <section className="form-card" style={{ marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: "700", fontSize: "14px" }}>
              <Radio size={16} color={gpsEnabled ? "#16a34a" : "#888"} />
              <span>Live GPS Sharing ({connectionStatus})</span>
            </div>
            <small style={{ color: "#666" }}>
              {lastGpsSent
                ? `Last sent: ${lastGpsSent.latitude.toFixed(4)}, ${lastGpsSent.longitude.toFixed(4)} at ${lastGpsSent.at}`
                : "Share real-time location with customer & operations"}
            </small>
          </div>
          <button
            type="button"
            onClick={() => setGpsEnabled((v) => !v)}
            style={{
              padding: "8px 14px",
              borderRadius: "20px",
              border: "none",
              background: gpsEnabled ? "#16a34a" : "#e5e7eb",
              color: gpsEnabled ? "#fff" : "#111",
              fontWeight: "700",
              fontSize: "12px",
            }}
          >
            {gpsEnabled ? "Sharing ON" : "Start GPS"}
          </button>
        </section>

        {/* ROUTE */}
        <section className="form-card" style={{ marginBottom: "16px" }}>
          <div className="card-heading">
            <div className="card-heading-icon"><MapPin size={21} /></div>
            <div>
              <h2>Route Details</h2>
              <p>Follow delivery addresses</p>
            </div>
          </div>

          <div style={{ marginBottom: "12px", borderLeft: "2px dashed #ddd", paddingLeft: "14px", marginLeft: "6px" }}>
            <div style={{ marginBottom: "16px" }}>
              <small style={{ color: "#D4030B", fontWeight: "bold" }}>PICKUP</small>
              <p style={{ margin: "2px 0", fontWeight: "600" }}>{activeJob.pickupAddress}</p>
              <small style={{ color: "#666" }}>
                Contact: {activeJob.pickupContactName} • {activeJob.pickupContactPhone}
              </small>
            </div>
            <div>
              <small style={{ color: "#22c55e", fontWeight: "bold" }}>DESTINATION</small>
              <p style={{ margin: "2px 0", fontWeight: "600" }}>{activeJob.dropAddress}</p>
              <small style={{ color: "#666" }}>
                Contact: {activeJob.dropContactName} • {activeJob.dropContactPhone}
              </small>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
            <button
              type="button"
              onClick={() => window.open(`tel:${activeJob.pickupContactPhone}`)}
              style={{ flex: 1, padding: "8px", borderRadius: "8px", border: "1px solid #ddd", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
            >
              <Phone size={16} /> Call Sender
            </button>
            <button
              type="button"
              onClick={() => window.open(`tel:${activeJob.dropContactPhone}`)}
              style={{ flex: 1, padding: "8px", borderRadius: "8px", border: "1px solid #ddd", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
            >
              <Phone size={16} /> Call Receiver
            </button>
          </div>
        </section>

        {/* PARCEL */}
        <section className="form-card" style={{ marginBottom: "20px" }}>
          <div className="card-heading">
            <div className="card-heading-icon"><Package size={21} /></div>
            <div>
              <h2>Parcel Details</h2>
              <p>{activeJob.packageType} • {activeJob.packageWeightKg} KG</p>
            </div>
          </div>

          {activeJob.specialInstructions && (
            <p style={{ background: "#fffbeb", padding: "10px", borderRadius: "8px", color: "#b45309", fontSize: "13px" }}>
              <b>Note:</b> {activeJob.specialInstructions}
            </p>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "10px", fontWeight: "bold" }}>
            <span>Earning on Delivery:</span>
            <span style={{ color: "#16a34a" }}>₹{(activeJob.fareTotalPaise * 0.8) / 100}</span>
          </div>
        </section>

        {/* STATE MACHINE ACTIONS */}
        {activeJob.status === "ASSIGNED" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <button
              type="button"
              className="continue-btn"
              style={{ background: "#171717", color: "#fff" }}
              disabled={acting}
              onClick={() => runAction(() => partnerApi.startPickup(activeJob.id), "En route to pickup!")}
            >
              {acting ? "Updating..." : "Heading to Pickup"}
            </button>
            <button
              type="button"
              className="continue-btn"
              style={{ background: "#FDE10F", color: "#171717", fontWeight: "bold" }}
              disabled={acting}
              onClick={() => runAction(() => partnerApi.pickupOrder(activeJob.id), "Pickup confirmed!")}
            >
              {acting ? "Confirming..." : "Confirm Parcel Pickup"}
            </button>
          </div>
        )}

        {activeJob.status === "PICKUP_IN_PROGRESS" && (
          <button
            type="button"
            className="continue-btn"
            style={{ background: "#FDE10F", color: "#171717", fontWeight: "bold" }}
            disabled={acting}
            onClick={() => runAction(() => partnerApi.pickupOrder(activeJob.id), "Pickup confirmed!")}
          >
            {acting ? "Confirming..." : "Confirm Parcel Pickup"}
          </button>
        )}

        {activeJob.status === "PICKED_UP" && (
          <button
            type="button"
            className="continue-btn"
            style={{ background: "#D4030B", color: "#fff" }}
            disabled={acting}
            onClick={() => runAction(() => partnerApi.inTransitOrder(activeJob.id), "In transit update broadcasted!")}
          >
            {acting ? "Updating..." : "Start Delivery (In Transit)"}
          </button>
        )}

        {activeJob.status === "IN_TRANSIT" && (
          <button
            type="button"
            className="continue-btn"
            style={{ background: "#f59e0b", color: "#171717", fontWeight: "bold", marginBottom: "14px" }}
            disabled={acting}
            onClick={() => runAction(() => partnerApi.outForDelivery(activeJob.id), "Marked Out for Delivery!")}
          >
            {acting ? "Updating..." : "Mark Out for Delivery"}
          </button>
        )}

        {["IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(activeJob.status) && (
          <form className="form-card" onSubmit={handleDeliver}>
            <h2 style={{ fontSize: "16px", marginBottom: "10px" }}>Proof of Delivery (POD)</h2>

            <label className="field-label">Upload Delivery Photo / Signature</label>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 12px",
                border: "1px dashed #ccc",
                borderRadius: "10px",
                marginBottom: "12px",
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              <Camera size={18} />
              <span>{proofFile ? proofFile.name : "Choose or capture photo (optional)"}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: "none" }}
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
              />
            </label>

            <label className="field-label">Delivery Notes</label>
            <input
              type="text"
              value={proofNotes}
              onChange={(e) => setProofNotes(e.target.value)}
              required
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
            />

            <button
              className="continue-btn"
              type="submit"
              style={{ background: "#22c55e", color: "#fff" }}
              disabled={acting}
            >
              <CheckCircle size={20} />
              {acting ? "Completing..." : "Complete Delivery & POD"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default ActiveDelivery;
