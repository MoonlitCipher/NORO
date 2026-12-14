import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Star, AlertCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ordersApi } from "../../api/client";

function Review() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    ordersApi
      .getById(id)
      .then((res) => {
        setOrder(res);
        if (res?.review) {
          setSubmitted(true);
          setRating(res.review.rating);
          setComment(res.review.comment || "");
        }
      })
      .catch((err) => setError(err.message || "Could not load delivery details."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) return;
    setSubmitting(true);
    setError("");
    try {
      await ordersApi.submitReview(id, { rating, comment });
      setSubmitted(true);
      setTimeout(() => navigate(`/customer/order/${id}`, { replace: true }), 1200);
    } catch (err) {
      setError(err.message || "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const partnerName = order?.partner?.user?.name || "your delivery partner";

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate(`/customer/order/${id}`)}>
          <ArrowLeft size={21} />
        </button>
        <div>
          <h1>Rate Your Delivery</h1>
          <p>{order?.trackingNumber || "Feedback"}</p>
        </div>
      </header>

      <main className="form-page" style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : error ? (
          <div className="form-card" style={{ textAlign: "center", padding: "24px", color: "#b91c1c" }}>
            <AlertCircle size={32} style={{ margin: "0 auto 8px" }} />
            <p>{error}</p>
          </div>
        ) : submitted ? (
          <div className="form-card" style={{ textAlign: "center", padding: "32px" }}>
            <CheckCircle2 size={44} color="#16a34a" style={{ margin: "0 auto 10px" }} />
            <h2>Thank you for rating {partnerName}!</h2>
            <p style={{ color: "#666" }}>Your rating ({rating}/5) has been recorded.</p>
          </div>
        ) : (
          <form className="form-card" onSubmit={handleSubmit} style={{ textAlign: "center" }}>
            <h2 style={{ marginBottom: "6px" }}>How was your delivery with {partnerName}?</h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "18px" }}>
              Your feedback improves NORO delivery quality.
            </p>

            <div style={{ display: "flex", justifyContent: "center", gap: "10px", marginBottom: "18px" }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star`}
                  onClick={() => setRating(n)}
                  style={{
                    background: "none",
                    border: "none",
                    color: n <= rating ? "#f59e0b" : "#d1d5db",
                    padding: "4px",
                  }}
                >
                  <Star size={34} fill="currentColor" />
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share feedback about pickup or drop-off (optional)"
              style={{ width: "100%", padding: "10px", borderRadius: "10px", border: "1px solid #ddd", marginBottom: "14px" }}
            />

            <button className="continue-btn" type="submit" disabled={!rating || submitting}>
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default Review;
