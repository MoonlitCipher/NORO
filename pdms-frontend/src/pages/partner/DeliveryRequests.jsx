import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Package,
  MapPin,
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi, dispatchApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import { formatDuration } from "../../utils/formatDuration";
import jobClaimedImg from "../../components/theme/partner-job-claimed.svg";
import "../../components/CancelOrderModal.css";

function DeliveryRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);
  const [claimError, setClaimError] = useState("");
  const [claimedJob, setClaimedJob] = useState(null);

  const fetchJobs = async () => {
    setLoading(true);
    setClaimError("");
    try {
      const list = await partnerApi.getAvailableJobs();
      setRequests(list || []);
    } catch (e) {
      console.warn("Failed to load available jobs", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleAccept = async (job) => {
    setClaimingId(job.id);
    setClaimError("");
    try {
      await dispatchApi.acceptJob(job.id);
      setClaimedJob(job);
    } catch (err) {
      setClaimError(err.message || "Failed to claim job. It may have been taken by another partner.");
      await fetchJobs();
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <button className="back-btn" onClick={() => navigate("/partner")}>
            <ArrowLeft size={21} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>Available Delivery Jobs</h1>
            <p>Pick up nearby customer parcels</p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={fetchJobs}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
            title="Refresh jobs"
            aria-label="Refresh jobs"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <section className="noro-partner-hero-strip noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div className="noro-partner-hero-copy">
            <strong style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
              <span className="noro-live-beacon" style={{ color: "#16a34a" }} aria-hidden="true" />
              Live Dispatch Radar
            </strong>
            <small>
              {loading
                ? "Scanning for open delivery requests..."
                : `${requests.length} ${requests.length === 1 ? "job" : "jobs"} ready to claim in your area`}
            </small>
          </div>
          <Sparkles size={20} color="#d4030b" />
        </section>

        {claimError && (
          <div className="noro-banner-alert is-error" role="alert">
            <AlertCircle size={17} />
            <span>{claimError}</span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} style={{ margin: "0 auto 10px" }} />
            <p>Finding available delivery jobs...</p>
          </div>
        ) : requests.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {requests.map((job, idx) => (
              <div
                key={job.id}
                className="noro-job-card noro-anim-card"
                style={{ animationDelay: `${Math.min(idx * 65, 320)}ms` }}
              >
                <div className="noro-job-card-head" style={{ marginBottom: "10px" }}>
                  <strong style={{ fontSize: "16px", color: "#171717" }}>{job.trackingNumber}</strong>
                  <span style={{ fontSize: "16px", fontWeight: "800", color: "#16a34a" }}>
                    ₹{((job.fareTotalPaise || 0) / 100).toFixed(2).replace(/\.00$/, "")}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "12px" }}>
                  <div className="noro-job-route-row">
                    <MapPin size={16} color="#D4030B" style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span><b>Pickup:</b> {job.pickupAddress}</span>
                  </div>
                  <div className="noro-job-route-row">
                    <MapPin size={16} color="#22c55e" style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span><b>Destination:</b> {job.dropAddress}</span>
                  </div>
                </div>

                <div
                  className="noro-job-meta-row"
                  style={{ fontSize: "12px", color: "#666", marginBottom: "14px", paddingTop: "8px", borderTop: "1px dashed #ece7dc" }}
                >
                  <span>{String(job.packageType || "SMALL_PARCEL").replace(/_/g, " ")} ({job.packageWeightKg || 1} KG)</span>
                  <span style={{ fontWeight: "700", color: "#374151" }}>
                    {job.deliverySpeed || "EXPRESS"} • ~{formatDuration(job.estimatedDurationMins, 20)}
                  </span>
                </div>

                <button
                  type="button"
                  className="continue-btn"
                  style={{ background: "#FDE10F", color: "#171717", fontWeight: "800" }}
                  disabled={claimingId === job.id}
                  onClick={() => handleAccept(job)}
                >
                  {claimingId === job.id ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Claiming Job...
                    </>
                  ) : (
                    "Accept Job"
                  )}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="noro-anim-card" style={{ textAlign: "center", padding: "40px 20px", background: "#fff", borderRadius: "16px", border: "1px solid #ece7dc" }}>
            <Package size={44} color="#888" style={{ margin: "0 auto 12px" }} />
            <h3 style={{ margin: "4px 0" }}>No Open Requests</h3>
            <p style={{ color: "#777", fontSize: "14px" }}>
              All parcels in your region are currently assigned or completed. Check back in a few minutes!
            </p>
          </div>
        )}
      </main>
      <PageHelpButton />

      {claimedJob && (
        <div
          className="cancel-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-claimed-title"
          onClick={() => navigate("/partner/active")}
        >
          <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cancel-cartoon-stage">
              <img
                src={jobClaimedImg}
                width={250}
                height={163}
                alt="Animated NORO scooter courier celebrating claimed job"
                className="cancel-cartoon-svg"
              />
            </div>

            <div className="cancel-modal-body cancel-success-body">
              <div className="cancel-modal-header">
                <span className="support-ticket-pill">
                  <CheckCircle2 size={14} />
                  {claimedJob.trackingNumber} Assigned
                </span>
                <h2 id="job-claimed-title">Job Claimed Successfully!</h2>
                <p>
                  You are now assigned to deliver{" "}
                  <strong>{claimedJob.trackingNumber}</strong> (Est. earning ₹
                  {(((claimedJob.fareTotalPaise || 0) * 0.8) / 100).toFixed(0)}).
                </p>
              </div>

              <button
                type="button"
                className="cancel-done-btn"
                onClick={() => navigate("/partner/active")}
              >
                Open Active Delivery
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DeliveryRequests;
