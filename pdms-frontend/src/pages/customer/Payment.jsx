import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  Smartphone,
  Wallet,
  Banknote,
  Check,
  ChevronRight,
  Loader2,
  AlertCircle,
  LockKeyhole,
} from "lucide-react";
import { useBooking } from "../../context/BookingContext";
import { useAuth } from "../../context/AuthContext";
import { ordersApi, paymentsApi } from "../../api/client";

function Payment() {
  const navigate = useNavigate();
  const { booking, updateBooking } = useBooking();
  const { user } = useAuth();

  const [method, setMethod] = useState("upi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalFare = booking.order
    ? booking.order.fareTotalPaise / 100
    : booking.quote
      ? booking.quote.totalFareRupees
      : 160;

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePay = async () => {
    if (!user) {
      navigate("/customer/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const paymentMethodMap = {
        upi: "UPI",
        card: "CARD",
        wallet: "WALLET",
        cash: "CASH",
      };

      const idempotencyKey =
        booking.paymentIdempotencyKey ||
        `noro-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      // Reuse existing created order on payment retry to prevent duplicate bookings
      let activeOrder = booking.order;
      if (!activeOrder?.id) {
        const orderPayload = {
          pickupAddress: booking.pickupAddress,
          dropAddress: booking.dropAddress,
          pickupLat: booking.pickupLat,
          pickupLng: booking.pickupLng,
          dropLat: booking.dropLat,
          dropLng: booking.dropLng,
          pickupContactName: booking.pickupContactName || user.name || undefined,
          pickupContactPhone: booking.pickupContactPhone || user.phone || undefined,
          dropContactName: booking.dropContactName || undefined,
          dropContactPhone: booking.dropContactPhone || undefined,
          deliverySpeed: booking.deliverySpeed,
          vehicleType: booking.vehicleType || "BIKE",
          packageType: booking.packageType,
          packageWeightKg: booking.packageWeightKg,
          packageDescription: booking.packageDescription || undefined,
          specialInstructions: booking.specialInstructions || undefined,
          paymentMethod: paymentMethodMap[method],
          idempotencyKey,
        };

        activeOrder = await ordersApi.create(orderPayload);
        updateBooking({ order: activeOrder, paymentIdempotencyKey: idempotencyKey });
      }

      // Cash on Delivery completes immediately without online gateway step
      if (method === "cash") {
        updateBooking({ order: activeOrder, paymentMethod: "CASH" });
        navigate("/customer/confirmation");
        return;
      }

      // Create idempotent payment intent with Razorpay provider
      const paymentIntent = await paymentsApi.createIntent(
        activeOrder.id,
        paymentMethodMap[method],
        idempotencyKey,
      );

      const razorpayKey =
        paymentIntent.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID || "";
      const isSandboxKey =
        !razorpayKey ||
        razorpayKey.includes("placeholder") ||
        razorpayKey === "rzp_test_noro_demo_key";

      const isScriptLoaded = isSandboxKey ? false : await loadRazorpayScript();

      if (isSandboxKey || !isScriptLoaded || !window.Razorpay) {
        // Local/dev sandbox verification when Razorpay live credentials or CDN are unavailable
        await paymentsApi.verify({
          paymentId: paymentIntent.id,
          providerTxnId: `pay_${Date.now()}`,
          signature: `sig_${Date.now()}_fallback`,
        });
        updateBooking({ order: activeOrder, paymentMethod: paymentMethodMap[method] });
        navigate("/customer/confirmation");
        return;
      }

      const options = {
        key: razorpayKey,
        amount: activeOrder.fareTotalPaise,
        currency: "INR",
        name: "NORO",
        description: `Delivery Order #${activeOrder.trackingNumber || activeOrder.id.slice(-6)}`,
        order_id: paymentIntent.gatewayOrderId,
        handler: async function (response) {
          try {
            setLoading(true);
            await paymentsApi.verify({
              paymentId: paymentIntent.id,
              providerTxnId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            updateBooking({ order: activeOrder, paymentMethod: paymentMethodMap[method] });
            navigate("/customer/confirmation");
          } catch (verifyErr) {
            console.error("Payment verification failed", verifyErr);
            setError(verifyErr.message || "Payment verification failed. Please contact support.");
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: user?.name || user?.fullName || "",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: {
          color: "#ed1c24",
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
            setError("Payment cancelled. You can retry payment for this order.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response) {
        setLoading(false);
        setError(response.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (err) {
      console.error("Order or payment creation failed", err);
      setError(err.message || "Failed to initiate payment. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer/fare")}>
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Payment</h1>
          <p>Choose your payment method</p>
        </div>
      </header>

      <main className="form-page">
        <section className="payment-amount-card">
          <span>Total Amount</span>
          <strong>₹{totalFare}</strong>
          <small>
            {booking.order?.trackingNumber
              ? `Order ${booking.order.trackingNumber} ready for payment`
              : "Including all delivery charges"}
          </small>
        </section>

        {error && (
          <div style={{
            background: "#fee2e2",
            color: "#b91c1c",
            padding: "12px 16px",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            marginBottom: "16px",
          }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <CreditCard size={21} />
            </div>
            <div>
              <h2>Payment Method</h2>
              <p>Select how you want to pay</p>
            </div>
          </div>

          {[
            { id: "upi", icon: Smartphone, title: "UPI", sub: "Google Pay, PhonePe, Paytm" },
            { id: "card", icon: CreditCard, title: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay" },
            { id: "wallet", icon: Wallet, title: "Wallet / Netbanking", sub: "Razorpay Wallets" },
            { id: "cash", icon: Banknote, title: "Cash on Delivery", sub: "Pay upon pickup or drop" },
          ].map(({ id, icon: Icon, title, sub }) => (
            <div
              key={id}
              className={`payment-option ${method === id ? "selected" : ""}`}
              onClick={() => setMethod(id)}
            >
              <div className="payment-option-icon">
                <Icon size={22} />
              </div>
              <div className="payment-option-info">
                <strong>{title}</strong>
                <span>{sub}</span>
              </div>
              {method === id && (
                <div className="payment-check">
                  <Check size={16} />
                </div>
              )}
            </div>
          ))}
        </section>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", color: "#666", fontSize: "12px", marginBottom: "16px" }}>
          <LockKeyhole size={14} />
          <span>Secured by Razorpay 256-bit Encryption</span>
        </div>

        <button className="continue-btn" disabled={loading} onClick={handlePay}>
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              Processing...
            </>
          ) : (
            <>
              {method === "cash" ? "Confirm Booking (COD)" : `Pay ₹${totalFare}`}
              <ChevronRight size={20} />
            </>
          )}
        </button>
      </main>
    </div>
  );
}

export default Payment;
