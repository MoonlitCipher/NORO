import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function KYC() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [docType, setDocType] = useState("DRIVING_LICENSE");
  const [documentNumber, setDocumentNumber] = useState("");
  const [fileUrl] = useState("/uploads/docs/license-sample.jpg");
  const [errorBanner, setErrorBanner] = useState("");
  const [submittedModal, setSubmittedModal] = useState(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const res = await partnerApi.getProfile();
      setProfile(res);
    } catch (e) {
      setErrorBanner(e.message || "Could not load KYC verification profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!documentNumber.trim()) return;
    setSubmitting(true);
    setErrorBanner("");
    try {
      const cleanNumber = documentNumber.trim();
      await partnerApi.submitDocument({
        docType,
        documentNumber: cleanNumber,
        fileUrl,
      });
      setDocumentNumber("");
      await loadProfile();
      setSubmittedModal({
        docType: docType.replace(/_/g, " "),
        documentNumber: cleanNumber,
      });
    } catch (err) {
      setErrorBanner(err.message || "Failed to submit document.");
    } finally {
      setSubmitting(false);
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
            <h1>KYC &amp; Verification</h1>
            <p>Partner compliance documents</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={loadProfile}
            aria-label="Refresh KYC status"
            title="Refresh KYC status"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <div className="form-card noro-anim-card" style={{ marginBottom: "16px", animationDelay: "0ms" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <ShieldCheck size={28} color={profile?.kycStatus === "APPROVED" ? "#16a34a" : "#d97706"} style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: "16px", margin: 0 }}>
                Verification Status: <b>{profile?.kycStatus || "PENDING"}</b>
              </h2>
              <small style={{ color: "#666" }}>
                {profile?.kycStatus === "APPROVED"
                  ? "Your account is fully verified for deliveries"
                  : "Submit required government ID and driving license for activation"}
              </small>
            </div>
          </div>
        </div>

        {errorBanner && (
          <div
            role="alert"
            className="noro-anim-card"
            style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: "11px 14px",
              borderRadius: "12px",
              fontSize: "13px",
              fontWeight: "600",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorBanner}</span>
          </div>
        )}

        <form className="form-card noro-anim-card" onSubmit={handleSubmit} style={{ marginBottom: "20px", animationDelay: "60ms" }}>
          <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Submit Document</h2>

          <label className="field-label">Document Type</label>
          <select
            className="form-select"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #d6d3d1", marginBottom: "14px" }}
          >
            <option value="DRIVING_LICENSE">Driving License (DL)</option>
            <option value="ID_PROOF">Government ID (Aadhaar / Passport)</option>
            <option value="VEHICLE_RC">Vehicle Registration Certificate (RC)</option>
          </select>

          <label className="field-label">Document Number</label>
          <input
            type="text"
            style={{ width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #d6d3d1", marginBottom: "16px" }}
            placeholder="e.g. DL-TN-2023001234"
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
            required
          />

          <button className="continue-btn" type="submit" disabled={submitting}>
            {submitting ? "Uploading..." : "Submit for Verification"}
          </button>
        </form>

        <section className="form-card noro-anim-card" style={{ animationDelay: "120ms" }}>
          <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Submitted Documents</h2>

          {loading ? (
            <div style={{ textAlign: "center", padding: "20px" }}>
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : (profile?.documents || []).length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {profile.documents.map((doc) => (
                <div
                  key={doc.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    padding: "10px 0",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong>{doc.docType.replace(/_/g, " ")}</strong>
                    <br />
                    <small style={{ color: "#666", wordBreak: "break-word" }}>{doc.documentNumber}</small>
                  </div>
                  <span
                    style={{
                      fontSize: "11.5px",
                      padding: "4px 9px",
                      borderRadius: "999px",
                      background: doc.verificationStatus === "VERIFIED" ? "#dcfce7" : "#fef3c7",
                      color: doc.verificationStatus === "VERIFIED" ? "#166534" : "#92400e",
                      fontWeight: "800",
                      flexShrink: 0,
                    }}
                  >
                    {doc.verificationStatus}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "#777", fontSize: "14px" }}>No documents uploaded yet.</p>
          )}
        </section>
      </main>
      <PageHelpButton />

      <NoroActionModal
        isOpen={Boolean(submittedModal)}
        mode="result"
        scene="kycVerified"
        pillVariant="success"
        pillText="KYC Review Queued"
        title="Document Submitted!"
        description={`Your ${submittedModal?.docType || "KYC document"} (${submittedModal?.documentNumber || ""}) has been uploaded for NORO operations verification.`}
        confirmLabel="Done"
        confirmVariant="green"
        onConfirm={() => setSubmittedModal(null)}
        onClose={() => setSubmittedModal(null)}
      />
    </div>
  );
}

export default KYC;
