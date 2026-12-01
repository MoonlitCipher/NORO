import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, RefreshCw, ShieldCheck, ShieldX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

const REJECT_QUICK_REASONS = [
  "Blurry or unreadable ID photo",
  "Driving license number mismatch",
  "Expired vehicle RC document",
  "Incomplete or unclear KYC details",
];

function Partners() {
  const navigate = useNavigate();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [errorBanner, setErrorBanner] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [feedbackModal, setFeedbackModal] = useState(null);

  const fetchPartners = async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const list = await adminApi.getPartners();
      setPartners(list || []);
    } catch (e) {
      setErrorBanner(e.message || "Could not load registered delivery partners.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const stats = useMemo(
    () =>
      partners.reduce(
        (acc, p) => {
          if (p.kycStatus === "APPROVED") acc.approved += 1;
          else if (p.kycStatus === "REJECTED") acc.rejected += 1;
          else acc.pending += 1;
          return acc;
        },
        { approved: 0, pending: 0, rejected: 0 },
      ),
    [partners],
  );

  const performKycUpdate = async (partner, status, reason) => {
    setUpdatingId(partner.id);
    setErrorBanner("");
    try {
      await adminApi.updateKyc(partner.id, status, reason);
      setRejectTarget(null);
      await fetchPartners();
      setFeedbackModal({
        approved: status === "APPROVED",
        partnerName: partner.user?.name || "Delivery Partner",
        status,
        reason,
      });
    } catch (err) {
      setErrorBanner(err.message || "Failed to update partner KYC status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="app">
      <header className="page-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <button className="back-btn" onClick={() => navigate("/admin")}>
            <ArrowLeft size={21} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>Delivery Partners</h1>
            <p>KYC Verification &amp; Fleet Management</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={fetchPartners}
            aria-label="Refresh partners"
            title="Refresh partners"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#171717" }}
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <NoroHomeLogo className="page-header-logo" />
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <section className="noro-partner-hero-strip noro-anim-card" style={{ animationDelay: "0ms" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            <span className="noro-live-beacon" />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: "14px", color: "#171717" }}>
                Partner Compliance Console
              </strong>
              <span style={{ fontSize: "12px", color: "#6b6355" }}>
                Review driver documents &amp; approve onboarding
              </span>
            </div>
          </div>
          <ShieldCheck size={24} color="#16a34a" style={{ flexShrink: 0 }} />
        </section>

        <section className="noro-partner-stat-grid noro-anim-card" style={{ animationDelay: "40ms" }}>
          <div className="noro-partner-stat-tile">
            <span>Approved</span>
            <strong style={{ color: "#16a34a" }}>{stats.approved}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Pending</span>
            <strong style={{ color: "#d97706" }}>{stats.pending}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Rejected</span>
            <strong style={{ color: "#dc2626" }}>{stats.rejected}</strong>
          </div>
        </section>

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
              marginBottom: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorBanner}</span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : partners.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {partners.map((p, idx) => (
              <div
                key={p.id}
                className="form-card noro-anim-card"
                style={{ padding: "16px", animationDelay: `${Math.min((idx + 1) * 65, 360)}ms` }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "16px", color: "#171717" }}>{p.user?.name}</strong>
                    <br />
                    <small style={{ color: "#666", wordBreak: "break-word" }}>
                      {p.user?.phone} • {p.user?.email || "No email"}
                    </small>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: p.kycStatus === "APPROVED" ? "#dcfce7" : p.kycStatus === "REJECTED" ? "#fee2e2" : "#fef3c7",
                      color: p.kycStatus === "APPROVED" ? "#166534" : p.kycStatus === "REJECTED" ? "#991b1b" : "#92400e",
                      fontWeight: "800",
                    }}
                  >
                    {p.kycStatus}
                  </span>
                </div>

                <div style={{ background: "#faf8f3", border: "1px solid #efe9dc", padding: "9px 12px", borderRadius: "10px", margin: "8px 0", fontSize: "13px" }}>
                  <b>Registered Vehicle:</b>{" "}
                  {p.vehicles?.length > 0
                    ? `${p.vehicles[0].make} ${p.vehicles[0].model} (${p.vehicles[0].plateNumber})`
                    : "None added"}
                </div>

                <div style={{ margin: "8px 0", fontSize: "13px" }}>
                  <b>Documents ({p.documents?.length || 0}):</b>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                    {(p.documents || []).map((d) => (
                      <span
                        key={d.id}
                        style={{
                          background: "#f3f4f6",
                          border: "1px solid #e5e7eb",
                          padding: "3px 9px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: "600",
                        }}
                      >
                        {d.docType.replace(/_/g, " ")}: {d.documentNumber}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
                  {p.kycStatus !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => performKycUpdate(p, "APPROVED")}
                      disabled={updatingId === p.id}
                      style={{
                        flex: "1 1 130px",
                        padding: "10px 12px",
                        background: "#16a34a",
                        color: "#fff",
                        border: "none",
                        borderRadius: "10px",
                        fontWeight: "700",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        cursor: updatingId === p.id ? "not-allowed" : "pointer",
                        opacity: updatingId === p.id ? 0.7 : 1,
                      }}
                    >
                      <CheckCircle2 size={16} />
                      {updatingId === p.id ? "Updating..." : "Approve KYC"}
                    </button>
                  )}
                  {p.kycStatus !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => setRejectTarget(p)}
                      disabled={updatingId === p.id}
                      style={{
                        flex: "1 1 130px",
                        padding: "10px 12px",
                        background: "#dc2626",
                        color: "#fff",
                        border: "none",
                        borderRadius: "10px",
                        fontWeight: "700",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        cursor: updatingId === p.id ? "not-allowed" : "pointer",
                        opacity: updatingId === p.id ? 0.7 : 1,
                      }}
                    >
                      <ShieldX size={16} />
                      Reject KYC
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="form-card noro-anim-card" style={{ textAlign: "center", padding: "36px 20px" }}>
            <ShieldCheck size={36} color="#9ca3af" style={{ margin: "0 auto 10px" }} />
            <h3 style={{ margin: "0 0 6px" }}>No partners registered</h3>
            <p style={{ margin: 0, color: "#6b7280", fontSize: "13px" }}>
              Newly onboarded delivery partners will appear here for KYC review.
            </p>
          </div>
        )}
      </main>
      <PageHelpButton />

      <NoroActionModal
        isOpen={Boolean(rejectTarget)}
        mode="prompt"
        scene="kycRejected"
        pillVariant="danger"
        pillText={rejectTarget?.user?.phone || "KYC Verification"}
        title={`Reject KYC for ${rejectTarget?.user?.name || "Partner"}?`}
        description="Provide a clear reason so the partner knows which document to update."
        quickChips={REJECT_QUICK_REASONS}
        inputLabel="Rejection reason"
        inputPlaceholder="Explain what needs correction..."
        confirmLabel="Confirm Reject"
        loading={Boolean(rejectTarget && updatingId === rejectTarget.id)}
        onConfirm={(reason) => performKycUpdate(rejectTarget, "REJECTED", reason)}
        onClose={() => {
          if (!updatingId) setRejectTarget(null);
        }}
      />

      <NoroActionModal
        isOpen={Boolean(feedbackModal)}
        mode="result"
        scene={feedbackModal?.approved ? "kycVerified" : "kycRejected"}
        pillVariant={feedbackModal?.approved ? "success" : "danger"}
        pillText={feedbackModal?.status}
        title={feedbackModal?.approved ? "Partner KYC Approved!" : "Partner KYC Rejected"}
        description={
          feedbackModal?.approved
            ? `${feedbackModal.partnerName} is now verified and cleared to accept NORO deliveries.`
            : `${feedbackModal?.partnerName}'s KYC has been marked REJECTED (${feedbackModal?.reason || "reason saved"}).`
        }
        confirmLabel="Done"
        confirmVariant={feedbackModal?.approved ? "green" : "primary"}
        onConfirm={() => setFeedbackModal(null)}
        onClose={() => setFeedbackModal(null)}
      />
    </div>
  );
}

export default Partners;
