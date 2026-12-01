import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usersApi } from "../../api/client";
import DefaultSealIcon from "../../components/DefaultSealIcon";
import FoldedMapLocationIcon from "../../components/FoldedMapLocationIcon";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";

function Addresses() {
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const [label, setLabel] = useState("Home");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Nagercoil");
  const [postalCode, setPostalCode] = useState("629001");
  const [isDefault] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState(null);

  const fetchAddresses = async () => {
    setLoading(true);
    try {
      const list = await usersApi.getAddresses();
      setAddresses(list || []);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await usersApi.addAddress({
        label,
        street,
        area,
        city,
        postalCode,
        isDefault,
      });
      setShowAddForm(false);
      setStreet("");
      setArea("");
      await fetchAddresses();
    } catch (err) {
      alert(err.message || "Failed to add address");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (confirm("Delete this address?")) {
      try {
        await usersApi.deleteAddress(id);
        setAddresses((prev) => prev.filter((a) => a.id !== id));
      } catch (e) {
        alert(e.message);
      }
    }
  };

  const handleSetDefault = async (id) => {
    setSettingDefaultId(id);
    try {
      await usersApi.setDefaultAddress(id);
      await fetchAddresses();
    } catch (e) {
      alert(e.message);
    } finally {
      setSettingDefaultId(null);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Saved Addresses</h1>
          <p>Manage pickup and delivery locations</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <button
          className="continue-btn"
          style={{ marginBottom: "16px", background: "#FDE10F", color: "#171717" }}
          onClick={() => setShowAddForm(!showAddForm)}
        >
          <Plus size={20} />
          {showAddForm ? "Cancel" : "Add New Address"}
        </button>

        {showAddForm && (
          <form className="form-card" onSubmit={handleAdd} style={{ marginBottom: "20px" }}>
            <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>New Address</h2>

            <label className="field-label">Label (e.g. Home, Office)</label>
            <input
              type="text"
              className="auth-input"
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />

            <label className="field-label">Street / House Number</label>
            <input
              type="text"
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
              placeholder="e.g. 42 South Car Street"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              required
            />

            <label className="field-label">Area / Locality</label>
            <input
              type="text"
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
              placeholder="e.g. Parvathipuram"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              required
            />

            <label className="field-label">Postal Code</label>
            <input
              type="text"
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "16px" }}
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              required
            />

            <button className="continue-btn" type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Address"}
            </button>
          </form>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={30} />
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={`saved-address-card ${addr.isDefault ? "is-default" : ""}`}
              >
                <div className="saved-address-copy">
                  <div className="saved-address-title">
                    <FoldedMapLocationIcon width={24} height={22} />
                    <strong>{addr.label}</strong>
                    {addr.isDefault && (
                      <span className="default-address-badge">
                        <DefaultSealIcon size={15} fill="#15803d" />
                        Default
                      </span>
                    )}
                  </div>
                  <p className="saved-address-street">
                    {addr.street}, {addr.area}
                  </p>
                  <small className="saved-address-city">
                    {addr.city}, {addr.state} - {addr.postalCode}
                  </small>
                </div>

                <div className="saved-address-actions">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      className="address-default-btn"
                      onClick={() => handleSetDefault(addr.id)}
                      disabled={settingDefaultId === addr.id}
                      title="Make default address"
                      aria-label={`Set ${addr.label} as default address`}
                    >
                      {settingDefaultId === addr.id ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <DefaultSealIcon size={24} />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    className="address-delete-btn"
                    onClick={() => handleDelete(addr.id)}
                    title="Delete address"
                    aria-label={`Delete ${addr.label} address`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <PageHelpButton />
    </div>
  );
}

export default Addresses;
