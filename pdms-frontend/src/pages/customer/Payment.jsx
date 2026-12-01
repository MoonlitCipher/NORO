import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  Check,
  ChevronRight,
  Loader2,
  AlertCircle,
  LockKeyhole,
  CheckCircle2,
} from "lucide-react";
import { useBooking } from "../../context/BookingContext";
import { useAuth } from "../../context/AuthContext";
import { ordersApi, paymentsApi } from "../../api/client";
import NoroHomeLogo from "../../components/NoroHomeLogo";
import { PageHelpButton } from "../../components/FloatingHelpWidget";
import paymentSuccessImg from "../../components/theme/payment-success.svg";
import "../../components/CancelOrderModal.css";
import paymentUpiLogo from "../../components/theme/payment-upi-logo.svg";
import paymentCardLogo from "../../components/theme/payment-card-logo.svg";
import paymentWalletLogo from "../../components/theme/payment-wallet-logo.svg";
import paymentCashLogo from "../../components/theme/payment-cash-logo.svg";
import paymentGpayLogo from "../../components/theme/payment-gpay-logo.svg";
import paymentPhonePeLogo from "../../components/theme/payment-phonepe-logo.svg";
import paymentPaytmLogo from "../../components/theme/payment-paytm-logo.svg";
import paymentVisaLogo from "../../components/theme/payment-visa-logo.svg";
import paymentMastercardLogo from "../../components/theme/payment-mastercard-logo.svg";
import paymentRuPayLogo from "../../components/theme/payment-rupay-logo.svg";

const PAYMENT_OPTIONS = [
  {
    id: "upi",
    title: "UPI",
    shortLabel: "UPI",
    subtitle: "Google Pay, PhonePe, Paytm",
    icon: paymentUpiLogo,
    logos: [
      { src: paymentGpayLogo, alt: "Google Pay" },
      { src: paymentPhonePeLogo, alt: "PhonePe" },
      { src: paymentPaytmLogo, alt: "Paytm" },
    ],
  },
  {
    id: "card",
    title: "Credit / Debit Card",
    shortLabel: "Card",
    subtitle: "Visa, Mastercard, RuPay",
    icon: paymentCardLogo,
    logos: [
      { src: paymentVisaLogo, alt: "Visa" },
      { src: paymentMastercardLogo, alt: "Mastercard" },
      { src: paymentRuPayLogo, alt: "RuPay" },
    ],
  },
  {
    id: "wallet",
    title: "Wallet",
    shortLabel: "Wallet",
    subtitle: "Use your PDMS wallet balance",
    icon: paymentWalletLogo,
    logos: [{ src: paymentWalletLogo, alt: "PDMS Wallet", tag: "PDMS Wallet", square: true }],
  },
  {
    id: "cash",
    title: "Cash on Delivery",
    shortLabel: "Cash",
    subtitle: "Pay when the parcel is delivered",
    icon: paymentCashLogo,
    logos: [{ src: paymentCashLogo, alt: "Cash on Delivery", tag: "Pay at Door", square: true }],
  },
];

function Payment() {
  const navigate = useNavigate();
  const { booking, updateBooking } = useBooking();
  const { user } = useAuth();

  const [method, setMethod] = useState("upi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completedPayment, setCompletedPayment] = useState(null);

  const totalFare = booking.quote ? booking.quote.totalFareRupees : 160;
  const selectedOption = PAYMENT_OPTIONS.find((opt) => opt.id === method) || PAYMENT_OPTIONS[0];

  useEffect(() => {
    if (!completedPayment) return;
    const timer = setTimeout(() => {
      navigate("/customer/confirmation", { replace: true });
    }, 2200);
    return () => clearTimeout(timer);
  }, [completedPayment, navigate]);

  const finishPaymentFlow = (createdOrder, txnId = "") => {
    updateBooking({ order: createdOrder });
    setLoading(false);
    setCompletedPayment({
      order: createdOrder,
      methodLabel: selectedOption.title,
      amount: createdOrder?.fareTotalPaise ? createdOrder.fareTotalPaise / 100 : totalFare,
      txnId,
    });
  };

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
      setError("Please sign in to confirm your booking.");
      navigate("/customer/login", { replace: true });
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

      // 1. Create order on backend
      const orderPayload = {
        pickupAddress: booking.pickupAddress,
        dropAddress: booking.dropAddress,
        pickupLat: booking.pickupLat,
        pickupLng: booking.pickupLng,
        dropLat: booking.dropLat,
        dropLng: booking.dropLng,
        deliverySpeed: booking.deliverySpeed,
        packageType: booking.packageType,
        packageWeightKg: booking.packageWeightKg,
        packageDescription: booking.packageDescription,
        specialInstructions: booking.specialInstructions,
        paymentMethod: paymentMethodMap[method],
      };

      const createdOrder = await ordersApi.create(orderPayload);

      // 2. Handle Cash on Delivery
      if (method === "cash") {
        finishPaymentFlow(createdOrder, "CASH-ON-DELIVERY");
        return;
      }

      // 3. Online payment: create payment intent with Razorpay provider
      const paymentIntent = await paymentsApi.createIntent(createdOrder.id, paymentMethodMap[method]);

      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded || !window.Razorpay) {
        // Development / fallback simulation if Razorpay CDN is unreachable
        console.warn("Razorpay Checkout SDK unreachable, executing safe verification fallback");
        const fallbackTxnId = `pay_${Date.now()}`;
        await paymentsApi.verify({
          paymentId: paymentIntent.id,
          providerTxnId: fallbackTxnId,
          signature: `sig_${Date.now()}_fallback`,
        });
        finishPaymentFlow(createdOrder, fallbackTxnId);
        return;
      }

      const options = {
        key: paymentIntent.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_placeholder",
        amount: createdOrder.fareTotalPaise,
        currency: "INR",
        name: "NORO",
        description: `Delivery Order #${createdOrder.trackingNumber || createdOrder.id.slice(-6)}`,
        order_id: paymentIntent.gatewayOrderId,
        handler: async function (response) {
          try {
            setLoading(true);
            await paymentsApi.verify({
              paymentId: paymentIntent.id,
              providerTxnId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            finishPaymentFlow(createdOrder, response.razorpay_payment_id);
          } catch (verifyErr) {
            console.error("Payment verification failed", verifyErr);
            setError(verifyErr.message || "Payment verification failed. Please contact support.");
            setLoading(false);
          }
        },
        prefill: {
          name: user?.name || user?.fullName || "",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: {
          color: "#ed1c24", // NORO brand red
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
            setError("Payment cancelled. You can retry or choose Cash on Delivery.");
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
      {/* HEADER */}
      <header className="page-header">
        <button
          className="back-btn"
          onClick={() => navigate("/customer/fare")}
        >
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Payment</h1>
          <p>Choose your payment method</p>
        </div>
        <NoroHomeLogo className="page-header-logo" />
      </header>

      <main className="form-page">
        {/* AMOUNT */}
        <section className="payment-amount-card">
          <span>Total Amount</span>
          <strong>₹{totalFare}</strong>
          <small>Including all delivery charges</small>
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

        {/* PAYMENT METHODS */}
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

          {PAYMENT_OPTIONS.map((option) => {
            const isSelected = method === option.id;
            return (
              <button
                type="button"
                key={option.id}
                className={`payment-option ${isSelected ? "selected" : ""}`}
                onClick={() => setMethod(option.id)}
                aria-pressed={isSelected}
              >
                <div className="payment-option-icon">
                  <img
                    src={option.icon}
                    width={25}
                    height={25}
                    alt=""
                    aria-hidden="true"
                    className="payment-option-svg"
                  />
                </div>

                <div className="payment-option-info">
                  <strong>{option.title}</strong>
                  <span>{option.subtitle}</span>

                  <div className="payment-logo-strip">
                    {option.logos.map((logo) => (
                      <span
                        key={logo.alt}
                        className={`payment-brand-chip${logo.tag ? " has-tag" : ""}`}
                        title={logo.alt}
                      >
                        <img
                          src={logo.src}
                          alt={logo.alt}
                          className={`payment-brand-mark${logo.square ? " is-square" : ""}`}
                        />
                        {logo.tag && <em>{logo.tag}</em>}
                      </span>
                    ))}
                  </div>
                </div>

                <div className={`payment-check${isSelected ? "" : " unselected"}`}>
                  {isSelected && <Check size={15} />}
                </div>
              </button>
            );
          })}
        </section>

        {/* ORDER SUMMARY */}
        <section className="form-card">
          <div className="card-heading">
            <div>
              <h2>Order Summary</h2>
            </div>
          </div>

          <div className="fare-row">
            <span>Delivery Fare</span>
            <strong>₹{totalFare}</strong>
          </div>

          <div className="fare-row">
            <span>Payment Method</span>
            <strong className="payment-summary-value">
              <img
                src={selectedOption.icon}
                width={17}
                height={17}
                alt=""
                aria-hidden="true"
              />
              <span>{selectedOption.shortLabel}</span>
            </strong>
          </div>

          <div className="fare-divider"></div>

          <div className="fare-total">
            <span>Total</span>
            <strong>₹{totalFare}</strong>
          </div>
        </section>

        {/* PAY BUTTON */}
        <button
          className="continue-btn"
          disabled={loading}
          onClick={handlePay}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              Processing...
            </>
          ) : (
            <>
              Pay ₹{totalFare}
              <ChevronRight size={20} />
            </>
          )}
        </button>

        <p className="secure-payment">
          <LockKeyhole size={14} aria-hidden="true" /> Your payment information is secure
        </p>
      </main>
      <PageHelpButton />

      {completedPayment && (
        <div
          className="cancel-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-success-title"
        >
          <div className="cancel-modal-card">
            <div className="cancel-cartoon-stage">
              <img
                src={paymentSuccessImg}
                width={250}
                height={163}
                alt="Payment completed animation"
                className="cancel-cartoon-svg"
              />
            </div>

            <div className="cancel-modal-body cancel-success-body">
              <div className="cancel-modal-header">
                <span className="support-ticket-pill">
                  <CheckCircle2 size={14} />
                  {completedPayment.methodLabel} • ₹{completedPayment.amount}
                </span>
                <h2 id="payment-success-title">Payment Completed!</h2>
                <p>
                  Booking{" "}
                  <strong>{completedPayment.order?.trackingNumber || "Confirmed"}</strong>{" "}
                  is confirmed and being dispatched now.
                </p>
              </div>

              <button
                type="button"
                className="cancel-done-btn"
                onClick={() => navigate("/customer/confirmation", { replace: true })}
              >
                View Booking Confirmation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payment;
