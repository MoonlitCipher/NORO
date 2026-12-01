import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Truck,
  Phone,
  Package,
  CheckCircle,
  CheckCircle2,
  Loader2,
  Camera,
  X,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi } from "../../api/client";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import OrderStatusStamp from "../../components/OrderStatusStamp";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import podCompleteImg from "../../components/theme/pod-deliver-complete.svg";
import "../../components/CancelOrderModal.css";

/** Downscale an optional POD image on an offscreen canvas so payloads stay tiny and crisp. */
function compressOptionalPhoto(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.68));
        } else {
          resolve(typeof reader.result === "string" ? reader.result : "");
        }
      };
      img.onerror = () => resolve("");
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function ActiveDelivery() {
  const navigate = useNavigate();
  const [activeJob, setActiveJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Proof of Delivery (POD) animated modal state (photo optional)
  const [podOpen, setPodOpen] = useState(false);
  const [proofNotes, setProofNotes] = useState("Handed over to customer");
  const [proofPhoto, setProofPhoto] = useState("");
  const [proofPhotoName, setProofPhotoName] = useState("");
  const [podDone, setPodDone] = useState(false);
  const [podError, setPodError] = useState("");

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

  const handlePickup = async () => {
    setActing(true);
    setFeedback(null);
    try {
      await partnerApi.pickupOrder(activeJob.id);
      setFeedback({ type: "success", text: "Pickup confirmed! Ready to start transit." });
      await loadJob();
    } catch (e) {
      setFeedback({ type: "error", text: e.message || "Failed to confirm pickup" });
    } finally {
      setActing(false);
    }
  };

  const handleInTransit = async () => {
    setActing(true);
    setFeedback(null);
    try {
      await partnerApi.inTransitOrder(activeJob.id);
      setFeedback({ type: "success", text: "Delivery status updated to In Transit!" });
      await loadJob();
    } catch (e) {
      setFeedback({ type: "error", text: e.message || "Failed to update delivery status" });
    } finally {
      setActing(false);
    }
  };

  const openPodModal = () => {
    setProofNotes("Handed over to customer");
    setProofPhoto("");
    setProofPhotoName("");
    setPodDone(false);
    setPodError("");
    setPodOpen(true);
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofPhotoName(file.name);
    const dataUrl = await compressOptionalPhoto(file);
    if (dataUrl) {
      setProofPhoto(dataUrl);
    } else {
      setPodError("Could not read selected image. You can still submit without a photo.");
    }
  };

  const handleDeliverSubmit = async (e) => {
    e.preventDefault();
    const cleanedNotes = proofNotes.trim() || "Handed over to customer";
    setActing(true);
    setPodError("");
    try {
      const payload = { notes: cleanedNotes };
      if (proofPhoto) {
        payload.proofUrl = proofPhoto;
      }
      await partnerApi.completeDelivery(activeJob.id, payload);
      setPodDone(true);
    } catch (err) {
      setPodError(err.message || "Could not complete delivery. Please try again.");
    } finally {
      setActing(false);
    }
  };

  const stepIndex = !activeJob
    ? 0
    : activeJob.status === "ASSIGNED" || activeJob.status === "PICKUP_IN_PROGRESS"
    ? 0
    : activeJob.status === "PICKED_UP"
    ? 1
    : 2;

  if (loading) {
    return (
      <div className="app" style={{ textAlign: "center", padding: "48px 20px" }}>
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
          <NoroHomeLogo className="page-header-logo" />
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
        <PageHelpButton />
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
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {feedback && (
          <div className={`noro-banner-alert ${feedback.type === "error" ? "is-error" : "is-success"}`} role="status">
            {feedback.type === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* ANIMATED PROGRESS STEPS */}
        <div className="noro-progress-rail noro-anim-card" style={{ animationDelay: "0ms" }}>
          {[
            { num: 1, label: "Collect Parcel" },
            { num: 2, label: "Start Transit" },
            { num: 3, label: "Verify & POD" },
          ].map((item, idx) => (
            <div
              key={item.num}
              className={`noro-progress-step ${idx < stepIndex ? "is-done" : idx === stepIndex ? "is-active" : ""}`}
            >
              <span className="noro-step-dot">{idx < stepIndex ? "✓" : item.num}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* STATUS CARD */}
        <div className="details-status-card noro-anim-card" style={{ marginBottom: "16px", animationDelay: "60ms" }}>
          <div className="details-status-icon">
            <Truck size={26} />
          </div>
          <div className="details-status-content">
            <strong>{activeJob.status.replace(/_/g, " ")}</strong>
            <span>Active Assignment</span>
          </div>
          <OrderStatusStamp status={activeJob.status} size={62} bgFill="#fffdf2" />
        </div>

        {/* ROUTE */}
        <section className="form-card noro-anim-card" style={{ marginBottom: "16px", animationDelay: "120ms" }}>
          <div className="card-heading">
            <div className="card-heading-icon">
              <FoldedMapLocationIcon width={25} height={23} />
            </div>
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
              onClick={() => window.open(`tel:${activeJob.pickupContactPhone}`)}
              style={{
                flex: 1,
                padding: "8px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                background: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <Phone size={16} /> Call Sender
            </button>
            <button
              onClick={() => window.open(`tel:${activeJob.dropContactPhone}`)}
              style={{
                flex: 1,
                padding: "8px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                background: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <Phone size={16} /> Call Receiver
            </button>
          </div>
        </section>

        {/* PACKAGE DETAILS */}
        <section className="form-card" style={{ marginBottom: "20px" }}>
          <div className="card-heading">
            <div className="card-heading-icon">
              <Package size={21} />
            </div>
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

        {/* ACTION BUTTONS BASED ON STATE */}
        {activeJob.status === "ASSIGNED" && (
          <button
            className="continue-btn"
            style={{ background: "#FDE10F", color: "#171717", fontWeight: "bold" }}
            disabled={acting}
            onClick={handlePickup}
          >
            {acting ? "Confirming..." : "Confirm Parcel Pickup"}
          </button>
        )}

        {activeJob.status === "PICKED_UP" && (
          <button
            className="continue-btn"
            style={{ background: "#D4030B", color: "#fff" }}
            disabled={acting}
            onClick={handleInTransit}
          >
            {acting ? "Updating..." : "Start Delivery (In Transit)"}
          </button>
        )}

        {["IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(activeJob.status) && (
          <button
            type="button"
            className="continue-btn noro-anim-card"
            style={{ background: "#22c55e", color: "#fff", animationDelay: "180ms" }}
            disabled={acting}
            onClick={openPodModal}
          >
            <CheckCircle size={20} />
            Complete Delivery & POD
          </button>
        )}
      </main>
      <PageHelpButton order={activeJob} />

      {podOpen && (
        <div
          className="cancel-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pod-modal-title"
          onClick={() => (!acting && !podDone ? setPodOpen(false) : undefined)}
        >
          <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
            {!podDone && (
              <button
                type="button"
                className="cancel-modal-close"
                aria-label="Close proof of delivery dialog"
                onClick={() => setPodOpen(false)}
                disabled={acting}
              >
                <X size={18} />
              </button>
            )}

            <div className="cancel-cartoon-stage">
              <img
                src={podCompleteImg}
                width={250}
                height={163}
                alt="Animated Proof of Delivery verification badge"
                className="cancel-cartoon-svg"
              />
            </div>

            {!podDone ? (
              <form className="cancel-modal-body" onSubmit={handleDeliverSubmit}>
                <div className="cancel-modal-header">
                  <span className="cancel-order-pill">
                    <Package size={13} />
                    {activeJob.trackingNumber}
                  </span>
                  <h2 id="pod-modal-title">Proof of Delivery</h2>
                  <p>Confirm parcel handover notes. Adding a delivery photo is optional.</p>
                </div>

                <div className="cancel-input-group">
                  <label htmlFor="pod-notes-input">Handover notes</label>
                  <textarea
                    id="pod-notes-input"
                    rows={2}
                    value={proofNotes}
                    onChange={(e) => setProofNotes(e.target.value)}
                    placeholder="Handed over directly to recipient..."
                    disabled={acting}
                    required
                  />
                </div>

                <div className="noro-photo-upload-box">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", fontWeight: "700", color: "#44403c" }}>
                    <span>Delivery Photo</span>
                    <span style={{ color: "#78716c", fontWeight: "600" }}>(Optional)</span>
                  </div>

                  {proofPhoto ? (
                    <div className="noro-photo-preview-wrap">
                      <img src={proofPhoto} alt={proofPhotoName || "Proof of delivery preview"} />
                      <button
                        type="button"
                        className="noro-photo-remove-btn"
                        onClick={() => {
                          setProofPhoto("");
                          setProofPhotoName("");
                        }}
                      >
                        Remove photo
                      </button>
                    </div>
                  ) : (
                    <label className="noro-photo-upload-trigger">
                      <Camera size={16} />
                      <span>Upload or Take Photo (Optional)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoSelect}
                        style={{ display: "none" }}
                        disabled={acting}
                      />
                    </label>
                  )}
                </div>

                {podError && (
                  <p className="cancel-error-msg" role="alert">
                    <AlertCircle size={15} /> {podError}
                  </p>
                )}

                <div className="cancel-modal-actions">
                  <button
                    type="button"
                    className="cancel-keep-btn"
                    onClick={() => setPodOpen(false)}
                    disabled={acting}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="cancel-done-btn"
                    style={{ background: "#16a34a" }}
                    disabled={acting}
                  >
                    {acting ? "Completing..." : "Complete Delivery"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="cancel-modal-body cancel-success-body">
                <div className="cancel-modal-header">
                  <span className="support-ticket-pill">
                    <CheckCircle2 size={14} />
                    +₹{((activeJob.fareTotalPaise || 0) * 0.8) / 100} Credited
                  </span>
                  <h2 id="pod-modal-title">Delivery Completed!</h2>
                  <p>
                    <strong>{activeJob.trackingNumber}</strong> has been marked delivered and your
                    earnings have been credited.
                  </p>
                </div>

                <button
                  type="button"
                  className="cancel-done-btn"
                  onClick={() => navigate("/partner/earnings")}
                >
                  View Earnings & Wallet
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ActiveDelivery;
