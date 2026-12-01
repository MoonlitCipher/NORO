import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, RefreshCw, Sliders } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { pricingApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import NoroActionModal from "../../components/NoroActionModal";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function Pricing() {
  const navigate = useNavigate();
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [savedRuleModal, setSavedRuleModal] = useState(null);

  const fetchRules = async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const list = await pricingApi.getRules();
      setRules(list || []);
    } catch (e) {
      setErrorBanner(e.message || "Could not load pricing rules.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const summary = useMemo(
    () => ({
      total: rules.length,
      express: rules.filter((r) => r.deliverySpeed === "EXPRESS").length,
      standard: rules.filter((r) => r.deliverySpeed === "STANDARD").length,
    }),
    [rules],
  );

  const handleStartEdit = (rule) => {
    setErrorBanner("");
    setEditingId(rule.id);
    setEditForm({
      baseFareRupees: rule.baseFarePaise / 100,
      perKmRupees: rule.perKmPaise / 100,
      perKgRupees: rule.perKgPaise / 100,
      minFareRupees: rule.minFarePaise / 100,
    });
  };

  const handleSave = async (rule) => {
    setSaving(true);
    setErrorBanner("");
    try {
      await pricingApi.updateRule(rule.id, {
        baseFarePaise: Math.round(Number(editForm.baseFareRupees) * 100),
        perKmPaise: Math.round(Number(editForm.perKmRupees) * 100),
        perKgPaise: Math.round(Number(editForm.perKgRupees) * 100),
        minFarePaise: Math.round(Number(editForm.minFareRupees) * 100),
      });
      setEditingId(null);
      await fetchRules();
      setSavedRuleModal({
        name: rule.name,
        baseFare: editForm.baseFareRupees,
        perKm: editForm.perKmRupees,
      });
    } catch (e) {
      setErrorBanner(e.message || "Failed to update pricing rule.");
    } finally {
      setSaving(false);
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
            <h1>Pricing Configuration</h1>
            <p>Rate calculation rules &amp; vehicle tiers</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={fetchRules}
            aria-label="Refresh rules"
            title="Refresh rules"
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
                Dynamic Fare Engine
              </strong>
              <span style={{ fontSize: "12px", color: "#6b6355" }}>
                Adjust vehicle base fares, distance &amp; weight slabs
              </span>
            </div>
          </div>
          <Sliders size={22} color="#7c3aed" style={{ flexShrink: 0 }} />
        </section>

        <section className="noro-partner-stat-grid noro-anim-card" style={{ animationDelay: "40ms" }}>
          <div className="noro-partner-stat-tile">
            <span>Active Tiers</span>
            <strong>{summary.total}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Express</span>
            <strong style={{ color: "#d4030b" }}>{summary.express}</strong>
          </div>
          <div className="noro-partner-stat-tile">
            <span>Standard</span>
            <strong style={{ color: "#16a34a" }}>{summary.standard}</strong>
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
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {rules.map((rule, idx) => {
              const isEditing = editingId === rule.id;
              return (
                <div
                  key={rule.id}
                  className="form-card noro-anim-card"
                  style={{ padding: "16px", animationDelay: `${Math.min((idx + 1) * 60, 360)}ms` }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "16px" }}>{rule.name}</strong>
                    <span
                      style={{
                        fontSize: "11.5px",
                        fontWeight: "700",
                        background: "#f3f4f6",
                        border: "1px solid #e5e7eb",
                        padding: "3px 10px",
                        borderRadius: "999px",
                      }}
                    >
                      {rule.vehicleType} • {rule.deliverySpeed}
                    </span>
                  </div>

                  {isEditing ? (
                    <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <label style={{ fontSize: "12px", color: "#666", fontWeight: "600" }}>Base Fare (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #d6d3d1" }}
                        value={editForm.baseFareRupees}
                        onChange={(e) => setEditForm({ ...editForm, baseFareRupees: e.target.value })}
                      />

                      <label style={{ fontSize: "12px", color: "#666", fontWeight: "600" }}>Rate per KM (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #d6d3d1" }}
                        value={editForm.perKmRupees}
                        onChange={(e) => setEditForm({ ...editForm, perKmRupees: e.target.value })}
                      />

                      <label style={{ fontSize: "12px", color: "#666", fontWeight: "600" }}>Rate per KG (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #d6d3d1" }}
                        value={editForm.perKgRupees}
                        onChange={(e) => setEditForm({ ...editForm, perKgRupees: e.target.value })}
                      />

                      <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                        <button
                          type="button"
                          onClick={() => handleSave(rule)}
                          disabled={saving}
                          style={{
                            flex: 1,
                            padding: "10px",
                            background: "#16a34a",
                            color: "#fff",
                            border: "none",
                            borderRadius: "8px",
                            fontWeight: "bold",
                            cursor: saving ? "not-allowed" : "pointer",
                          }}
                        >
                          {saving ? "Saving..." : "Save Changes"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          style={{ padding: "10px 16px", background: "#f3f4f6", color: "#374151", border: "none", borderRadius: "8px", fontWeight: "600" }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "13px", color: "#555", margin: "10px 0" }}>
                        <div>Base Fare: <b>₹{rule.baseFarePaise / 100}</b></div>
                        <div>Base Distance: <b>{rule.baseDistanceKm} KM</b></div>
                        <div>Per KM: <b>₹{rule.perKmPaise / 100}</b></div>
                        <div>Per KG: <b>₹{rule.perKgPaise / 100}</b></div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(rule)}
                        style={{
                          width: "100%",
                          padding: "10px",
                          background: "#FDE10F",
                          color: "#171717",
                          border: "none",
                          borderRadius: "10px",
                          fontWeight: "bold",
                          cursor: "pointer",
                          marginTop: "6px",
                        }}
                      >
                        Edit Rule
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
      <PageHelpButton />

      <NoroActionModal
        isOpen={Boolean(savedRuleModal)}
        mode="result"
        scene="paymentSuccess"
        pillVariant="success"
        pillText="Rate Updated"
        title="Pricing Rule Updated!"
        description={`${savedRuleModal?.name || "Fare rule"} saved with ₹${savedRuleModal?.baseFare || 0} base fare and ₹${savedRuleModal?.perKm || 0}/km rate.`}
        confirmLabel="Done"
        confirmVariant="green"
        onConfirm={() => setSavedRuleModal(null)}
        onClose={() => setSavedRuleModal(null)}
      />
    </div>
  );
}

export default Pricing;
