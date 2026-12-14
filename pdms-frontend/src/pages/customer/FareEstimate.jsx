import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  MapPin,
  Package,
  Truck,
  CreditCard,
  ChevronRight,
  Loader2,
  Check,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useBooking } from "../../context/BookingContext";
import { pricingApi } from "../../api/client";

function FareEstimate() {
  const navigate = useNavigate();
  const { booking, updateBooking } = useBooking();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quote, setQuote] = useState(booking.quote || null);

  const fetchQuote = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await pricingApi.getQuote({
        pickupAddress: booking.pickupAddress,
        dropAddress: booking.dropAddress,
        pickupLat: booking.pickupLat,
        pickupLng: booking.pickupLng,
        dropLat: booking.dropLat,
        dropLng: booking.dropLng,
        deliverySpeed: booking.deliverySpeed,
        vehicleType: booking.vehicleType || "BIKE",
        packageType: booking.packageType,
        packageWeightKg: booking.packageWeightKg,
      });

      setQuote(res);
      updateBooking({ quote: res });
    } catch (err) {
      console.error("Failed to fetch quote", err);
      setError(err.message || "Could not calculate quote from server. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [
    booking.pickupAddress,
    booking.dropAddress,
    booking.pickupLat,
    booking.pickupLng,
    booking.dropLat,
    booking.dropLng,
    booking.deliverySpeed,
    booking.vehicleType,
    booking.packageType,
    booking.packageWeightKg,
    updateBooking,
  ]);

  useEffect(() => {
    fetchQuote();
  }, [fetchQuote]);

  const baseFare = quote ? quote.baseFarePaise / 100 : 0;
  const distanceCharge = quote ? quote.distanceChargePaise / 100 : 0;
  const weightCharge = quote ? (quote.weightChargePaise || 0) / 100 : 0;
  const speedCharge = quote ? quote.speedChargePaise / 100 : 0;
  const totalFare = quote ? quote.totalFareRupees : 0;

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer/package")}>
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Fare Estimate</h1>
          <p>Review your delivery cost</p>
        </div>
      </header>

      <main className="form-page">
        <div className="booking-progress">
          <div className="progress-step completed">
            <span><Check size={14} aria-hidden="true" /></span>
            <p>Route</p>
          </div>
          <div className="progress-line active"></div>
          <div className="progress-step completed">
            <span><Check size={14} aria-hidden="true" /></span>
            <p>Package</p>
          </div>
          <div className="progress-line active"></div>
          <div className="progress-step active">
            <span>3</span>
            <p>Payment</p>
          </div>
        </div>

        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <MapPin size={21} />
            </div>
            <div>
              <h2>Delivery Route</h2>
              <p>Your selected pickup and destination</p>
            </div>
          </div>

          <div className="summary-route">
            <div className="summary-point">
              <span className="location-dot pickup-dot"></span>
              <div>
                <small>Pickup</small>
                <strong>{booking.pickupAddress.split(",")[0] || "Pickup"}</strong>
              </div>
            </div>
            <div className="summary-line"></div>
            <div className="summary-point">
              <span className="location-dot destination-dot"></span>
              <div>
                <small>Destination</small>
                <strong>{booking.dropAddress.split(",")[0] || "Destination"}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <Package size={21} />
            </div>
            <div>
              <h2>Package</h2>
              <p>Delivery package information</p>
            </div>
          </div>

          <div className="fare-info-row">
            <span>Package Type</span>
            <strong>
              {booking.packageType.replace("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
            </strong>
          </div>
          <div className="fare-info-row">
            <span>Weight</span>
            <strong>{booking.packageWeightKg} KG</strong>
          </div>
          <div className="fare-info-row">
            <span>Vehicle & Speed</span>
            <strong>{booking.vehicleType || "BIKE"} • {booking.deliverySpeed === "EXPRESS" ? "Express" : "Standard"}</strong>
          </div>
          {quote?.distanceKm && (
            <div className="fare-info-row">
              <span>Estimated Distance</span>
              <strong>{quote.distanceKm} KM</strong>
            </div>
          )}
        </section>

        <section className="fare-card">
          <div className="fare-title">
            <Truck size={22} />
            <h2>Fare Breakdown</h2>
          </div>

          {loading ? (
            <div style={{ padding: "20px", textAlign: "center", color: "#666" }}>
              <Loader2 className="animate-spin" size={24} style={{ display: "inline-block", marginBottom: "8px" }} />
              <p>Calculating live quote...</p>
            </div>
          ) : error ? (
            <div style={{ padding: "12px", background: "#fee2e2", color: "#b91c1c", borderRadius: "10px", fontSize: "13px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchQuote}
                style={{ display: "inline-flex", alignItems: "center", gap: "6px", border: "none", background: "#b91c1c", color: "#fff", borderRadius: "6px", padding: "6px 12px", fontSize: "12px" }}
              >
                <RefreshCw size={13} /> Retry Quote
              </button>
            </div>
          ) : (
            <>
              <div className="fare-row">
                <span>Base Fare</span>
                <strong>₹{baseFare}</strong>
              </div>
              <div className="fare-row">
                <span>Distance Charge</span>
                <strong>₹{distanceCharge}</strong>
              </div>
              {weightCharge > 0 && (
                <div className="fare-row">
                  <span>Weight Surcharge</span>
                  <strong>₹{weightCharge}</strong>
                </div>
              )}
              {speedCharge > 0 && (
                <div className="fare-row">
                  <span>Express Charge</span>
                  <strong>₹{speedCharge}</strong>
                </div>
              )}
              <div className="fare-divider"></div>
              <div className="fare-total">
                <span>Total Fare</span>
                <strong>₹{totalFare}</strong>
              </div>
            </>
          )}
        </section>

        <section
          className="payment-method-card"
          onClick={() => !loading && quote && navigate("/customer/payment")}
          style={{ cursor: loading || !quote ? "not-allowed" : "pointer" }}
        >
          <div className="payment-icon">
            <CreditCard size={22} />
          </div>
          <div>
            <strong>Payment</strong>
            <span>Choose payment method on next step</span>
          </div>
          <ChevronRight size={20} />
        </section>

        <button
          className="continue-btn"
          disabled={loading || !quote}
          onClick={() => navigate("/customer/payment")}
        >
          Proceed to Payment
          <ChevronRight size={20} />
        </button>
      </main>
    </div>
  );
}

export default FareEstimate;
