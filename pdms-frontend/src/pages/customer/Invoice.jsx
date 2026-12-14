import { useEffect, useState } from "react";
import { ArrowLeft, FileText, Loader2, LockKeyhole, AlertCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ordersApi } from "../../api/client";

function Invoice() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    ordersApi
      .getById(id)
      .then((res) => setOrder(res))
      .catch((err) => setError(err.message || "Could not load invoice."))
      .finally(() => setLoading(false));
  }, [id]);

  const latestPayment = order?.payments?.[0];

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate(`/customer/order/${id}`)}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Delivery Invoice</h1>
          <p>{order?.trackingNumber || "Tax Summary"}</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : error || !order ? (
          <div className="form-card" style={{ textAlign: "center", padding: "24px", color: "#b91c1c" }}>
            <AlertCircle size={32} style={{ margin: "0 auto 8px" }} />
            <p>{error || "Invoice unavailable."}</p>
          </div>
        ) : (
          <article className="form-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div>
                <strong style={{ fontSize: "18px" }}>NORO PDMS</strong>
                <div style={{ fontSize: "12px", color: "#666" }}>
                  Invoice #INV-{order.trackingNumber}
                </div>
              </div>
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "700",
                  background: latestPayment?.status === "SUCCESS" ? "#dcfce7" : "#fef3c7",
                  color: latestPayment?.status === "SUCCESS" ? "#166534" : "#92400e",
                }}
              >
                {latestPayment?.status || "PENDING"}
              </span>
            </div>

            <div style={{ fontSize: "13px", color: "#444", marginBottom: "14px", borderBottom: "1px solid #eee", paddingBottom: "12px" }}>
              <div><b>Date:</b> {new Date(order.createdAt).toLocaleString("en-IN")}</div>
              <div><b>Pickup:</b> {order.pickupAddress}</div>
              <div><b>Destination:</b> {order.dropAddress}</div>
              <div><b>Distance:</b> {order.distanceKm} km ({order.vehicleType || "BIKE"} · {order.deliverySpeed})</div>
            </div>

            <div className="fare-row">
              <span>Base Fare</span>
              <strong>₹{(order.fareBasePaise || 0) / 100}</strong>
            </div>
            <div className="fare-row">
              <span>Distance Charge</span>
              <strong>₹{(order.fareDistancePaise || 0) / 100}</strong>
            </div>
            {(order.fareWeightPaise || 0) > 0 && (
              <div className="fare-row">
                <span>Weight Surcharge ({order.packageWeightKg} kg)</span>
                <strong>₹{order.fareWeightPaise / 100}</strong>
              </div>
            )}
            {(order.fareSpeedPaise || 0) > 0 && (
              <div className="fare-row">
                <span>Express Surcharge</span>
                <strong>₹{order.fareSpeedPaise / 100}</strong>
              </div>
            )}
            <div className="fare-divider"></div>
            <div className="fare-total">
              <span>Total</span>
              <strong>₹{(order.fareTotalPaise || 0) / 100}</strong>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#666", margin: "14px 0" }}>
              <LockKeyhole size={14} />
              <span>
                Method: {latestPayment?.method || "N/A"} · Ref: {latestPayment?.providerTxnId || order.trackingNumber}
              </span>
            </div>

            <button className="continue-btn" type="button" onClick={() => window.print()}>
              <FileText size={18} /> Print / Save Invoice
            </button>
          </article>
        )}
      </main>
    </div>
  );
}

export default Invoice;
