import { useEffect, useState } from "react";
import { ArrowLeft, CreditCard, Loader2, LogOut, Star, Truck, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authApi, partnerApi } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

function PartnerProfile() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [savingBank, setSavingBank] = useState(false);

  const [vehicleType, setVehicleType] = useState("BIKE");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [plateNumber, setPlateNumber] = useState("");
  const [addingVehicle, setAddingVehicle] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await partnerApi.getProfile();
      setProfile(res);
      setBankAccountNumber(res.bankAccountNumber || "");
      setBankIfsc(res.bankIfsc || "");
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveBank = async (e) => {
    e.preventDefault();
    setSavingBank(true);
    try {
      await partnerApi.updateBankDetails({
        bankAccountNumber: bankAccountNumber.trim(),
        bankIfsc: bankIfsc.trim().toUpperCase(),
      });
      alert("Bank details updated successfully.");
      await loadProfile();
    } catch (err) {
      alert(err.message || "Could not update bank details.");
    } finally {
      setSavingBank(false);
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    setAddingVehicle(true);
    try {
      await partnerApi.addVehicle({
        vehicleType,
        make: make.trim(),
        model: model.trim(),
        year: Number(year),
        plateNumber: plateNumber.trim().toUpperCase(),
      });
      setMake("");
      setModel("");
      setPlateNumber("");
      alert("Vehicle added!");
      await loadProfile();
    } catch (err) {
      alert(err.message || "Failed to add vehicle.");
    } finally {
      setAddingVehicle(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      alert("Password updated.");
    } catch (err) {
      alert(err.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (confirm("Sign out of partner portal?")) {
      await logout();
      navigate("/partner/login");
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/partner")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Partner Profile</h1>
          <p>Payout bank, vehicles & security</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : (
          <>
            <section className="form-card" style={{ marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div className="profile-avatar"><User size={28} /></div>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: "17px" }}>{profile?.user?.name}</strong>
                  <div style={{ fontSize: "13px", color: "#666" }}>{profile?.user?.phone} • {profile?.user?.email}</div>
                  <div style={{ fontSize: "12px", color: "#555", display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                    <Star size={13} color="#f59e0b" /> {profile?.rating ?? 5.0} · {profile?.totalDeliveries ?? 0} deliveries · KYC: {profile?.kycStatus}
                  </div>
                </div>
              </div>
            </section>

            <form className="form-card" onSubmit={handleSaveBank} style={{ marginBottom: "16px" }}>
              <div className="card-heading">
                <div className="card-heading-icon"><CreditCard size={20} /></div>
                <div>
                  <h2>Payout Bank Account</h2>
                  <p>Used for partner settlement transfers</p>
                </div>
              </div>

              <label className="field-label">Account Number</label>
              <input
                type="text"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="918273645012"
                required
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "10px" }}
              />

              <label className="field-label">IFSC Code</label>
              <input
                type="text"
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                placeholder="HDFC0001234"
                required
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "12px" }}
              />

              <button className="continue-btn" type="submit" disabled={savingBank}>
                {savingBank ? "Saving..." : "Save Bank Details"}
              </button>
            </form>

            <section className="form-card" style={{ marginBottom: "16px" }}>
              <div className="card-heading">
                <div className="card-heading-icon"><Truck size={20} /></div>
                <div>
                  <h2>Registered Vehicles</h2>
                  <p>{profile?.vehicles?.length || 0} vehicle(s)</p>
                </div>
              </div>

              {(profile?.vehicles || []).map((v) => (
                <div key={v.id} style={{ padding: "8px 0", borderBottom: "1px solid #eee", fontSize: "13px", display: "flex", justifyContent: "space-between" }}>
                  <span><b>{v.make} {v.model}</b> ({v.year}) · {v.vehicleType}</span>
                  <span>{v.plateNumber}</span>
                </div>
              ))}

              <form onSubmit={handleAddVehicle} style={{ marginTop: "12px", display: "grid", gap: "8px" }}>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  style={{ padding: "9px", borderRadius: "8px", border: "1px solid #ddd" }}
                >
                  <option value="BIKE">Bike</option>
                  <option value="SCOOTER">Scooter</option>
                  <option value="VAN">Van</option>
                </select>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="Make (e.g. Honda)"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    required
                    style={{ padding: "9px", borderRadius: "8px", border: "1px solid #ddd" }}
                  />
                  <input
                    type="text"
                    placeholder="Model (e.g. Activa)"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    required
                    style={{ padding: "9px", borderRadius: "8px", border: "1px solid #ddd" }}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "8px" }}>
                  <input
                    type="number"
                    placeholder="Year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    required
                    style={{ padding: "9px", borderRadius: "8px", border: "1px solid #ddd" }}
                  />
                  <input
                    type="text"
                    placeholder="Plate (e.g. TN-74-XY-1234)"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    required
                    style={{ padding: "9px", borderRadius: "8px", border: "1px solid #ddd" }}
                  />
                </div>
                <button className="continue-btn" type="submit" disabled={addingVehicle}>
                  {addingVehicle ? "Adding..." : "Add Vehicle"}
                </button>
              </form>
            </section>

            <form className="form-card" onSubmit={handleChangePassword} style={{ marginBottom: "16px" }}>
              <h2 style={{ fontSize: "16px", marginBottom: "10px" }}>Change Password</h2>
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "8px" }}
              />
              <input
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "10px" }}
              />
              <button className="continue-btn" type="submit" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                width: "100%",
                padding: "12px",
                background: "#fee2e2",
                color: "#b91c1c",
                border: "none",
                borderRadius: "12px",
                fontWeight: "700",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <LogOut size={18} /> Sign Out
            </button>
          </>
        )}
      </main>
    </div>
  );
}

export default PartnerProfile;
