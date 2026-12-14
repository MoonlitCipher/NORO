import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2, Search, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../api/client";

function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async (q) => {
    setLoading(true);
    try {
      const list = await adminApi.getCustomers(q);
      setCustomers(list || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(search);
  }, [load, search]);

  const handleToggleStatus = async (customer) => {
    const nextStatus = customer.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    if (!confirm(`Set ${customer.name} status to ${nextStatus}?`)) return;
    setUpdatingId(customer.id);
    try {
      await adminApi.updateUserStatus(customer.id, nextStatus);
      await load(search);
    } catch (err) {
      alert(err.message || "Failed to update user status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/admin")}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Customers</h1>
          <p>Registered customer accounts & access control</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        <div className="auth-input" style={{ marginBottom: "16px", background: "#fff", padding: "8px 12px", borderRadius: "10px", display: "flex", alignItems: "center", gap: "8px" }}>
          <Search size={18} color="#888" />
          <input
            type="text"
            placeholder="Search name, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: "none", outline: "none", width: "100%" }}
          />
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : customers.length === 0 ? (
          <div className="form-card" style={{ textAlign: "center", padding: "32px" }}>
            <User size={32} color="#888" style={{ margin: "0 auto 8px" }} />
            <p style={{ margin: 0, color: "#666" }}>No customers found.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {customers.map((c) => (
              <div key={c.id} className="form-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                <div>
                  <strong>{c.name}</strong>
                  <div style={{ fontSize: "13px", color: "#555" }}>{c.phone} • {c.email || "No email"}</div>
                  <small style={{ color: "#777" }}>
                    Orders: {c._count?.ordersAsCustomer ?? 0} · Joined {new Date(c.createdAt).toLocaleDateString()}
                  </small>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      background: c.status === "ACTIVE" ? "#dcfce7" : "#fee2e2",
                      color: c.status === "ACTIVE" ? "#166534" : "#991b1b",
                    }}
                  >
                    {c.status}
                  </span>
                  <button
                    type="button"
                    disabled={updatingId === c.id}
                    onClick={() => handleToggleStatus(c)}
                    style={{
                      border: "none",
                      borderRadius: "8px",
                      padding: "6px 10px",
                      fontWeight: "700",
                      fontSize: "12px",
                      background: c.status === "ACTIVE" ? "#fee2e2" : "#dcfce7",
                      color: c.status === "ACTIVE" ? "#991b1b" : "#166534",
                    }}
                  >
                    {c.status === "ACTIVE" ? "Suspend" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Customers;
