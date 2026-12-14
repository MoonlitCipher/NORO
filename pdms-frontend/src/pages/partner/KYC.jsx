import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ShieldCheck,
  Upload,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { partnerApi, uploadsApi } from "../../api/client";

function KYC() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [docType, setDocType] = useState("DRIVING_LICENSE");
  const [documentNumber, setDocumentNumber] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await partnerApi.getProfile();
      setProfile(res);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert("Please select a document image or PDF to upload.");
      return;
    }

    setSubmitting(true);
    try {
      const uploaded = await uploadsApi.upload(selectedFile, "kyc");
      await partnerApi.submitDocument({
        docType,
        documentNumber: documentNumber.trim(),
        fileUrl: uploaded.url,
      });
      alert("Document uploaded and submitted for verification!");
      setDocumentNumber("");
      setSelectedFile(null);
      await loadProfile();
    } catch (err) {
      alert(err.message || "Failed to submit document");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/partner")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>KYC & Verification</h1>
          <p>Partner compliance documents</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <div className="form-card" style={{ marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ShieldCheck size={28} color={profile?.kycStatus === "APPROVED" ? "#16a34a" : "#d97706"} />
            <div>
              <h2 style={{ fontSize: "16px", margin: 0 }}>
                Verification Status: <b>{profile?.kycStatus || "PENDING"}</b>
              </h2>
              <small style={{ color: "#666" }}>
                {profile?.kycStatus === "APPROVED"
                  ? "Your account is fully verified for deliveries"
                  : "Submit required government ID, vehicle RC, and driving license for activation"}
              </small>
            </div>
          </div>
        </div>

        <form className="form-card" onSubmit={handleSubmit} style={{ marginBottom: "20px" }}>
          <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Submit Document</h2>

          <label className="field-label">Document Type</label>
          <select
            className="form-select"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #ddd", marginBottom: "14px" }}
          >
            <option value="DRIVING_LICENSE">Driving License (DL)</option>
            <option value="ID_PROOF">Government ID (Aadhaar / Passport)</option>
            <option value="VEHICLE_RC">Vehicle Registration Certificate (RC)</option>
          </select>

          <label className="field-label">Document Number</label>
          <input
            type="text"
            style={{ width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #ddd", marginBottom: "14px" }}
            placeholder="e.g. DL-TN-2023001234"
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
            required
          />

          <label className="field-label">Document File (JPEG, PNG, WEBP, or PDF)</label>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px",
              border: "1px dashed #ccc",
              borderRadius: "10px",
              marginBottom: "16px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            <Upload size={18} />
            <span>{selectedFile ? selectedFile.name : "Select document file (max 5 MB)"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              style={{ display: "none" }}
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
          </label>

          <button className="continue-btn" type="submit" disabled={submitting}>
            {submitting ? "Uploading..." : "Upload & Submit for Verification"}
          </button>
        </form>

        <section className="form-card">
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
                    padding: "10px 0",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  <div>
                    <strong>{doc.docType.replaceAll("_", " ")}</strong>
                    <br />
                    <small style={{ color: "#666" }}>{doc.documentNumber}</small>
                    {doc.rejectionReason && (
                      <div style={{ color: "#b91c1c", fontSize: "12px" }}>
                        Reason: {doc.rejectionReason}
                      </div>
                    )}
                    {doc.fileUrl && (
                      <div>
                        <a
                          href={uploadsApi.resolveUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: "12px", color: "#2563eb", display: "inline-flex", alignItems: "center", gap: "4px" }}
                        >
                          View Uploaded File <ExternalLink size={11} />
                        </a>
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      background:
                        doc.verificationStatus === "VERIFIED"
                          ? "#dcfce7"
                          : doc.verificationStatus === "REJECTED"
                            ? "#fee2e2"
                            : "#fef3c7",
                      color:
                        doc.verificationStatus === "VERIFIED"
                          ? "#166534"
                          : doc.verificationStatus === "REJECTED"
                            ? "#991b1b"
                            : "#92400e",
                      fontWeight: "bold",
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
    </div>
  );
}

export default KYC;
