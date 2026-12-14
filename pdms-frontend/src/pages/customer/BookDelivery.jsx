import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  Package,
  Clock3,
  Truck,
  Check,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useBooking } from "../../context/BookingContext";
import { useAuth } from "../../context/AuthContext";
import { usersApi } from "../../api/client";
import GoogleMapPicker from "../../components/maps/GoogleMapPicker";

function BookDelivery() {
  const navigate = useNavigate();
  const { booking, updateBooking } = useBooking();
  const { user } = useAuth();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [validationError, setValidationError] = useState("");
  const pickupInputRef = useRef(null);
  const dropInputRef = useRef(null);

  useEffect(() => {
    usersApi
      .getAddresses()
      .then((list) => setSavedAddresses(list || []))
      .catch(() => setSavedAddresses([]));
  }, []);

  useEffect(() => {
    if (user && (!booking.pickupContactName || !booking.pickupContactPhone)) {
      updateBooking({
        pickupContactName: booking.pickupContactName || user.name || "",
        pickupContactPhone: booking.pickupContactPhone || user.phone || "",
      });
    }
  }, [user, booking.pickupContactName, booking.pickupContactPhone, updateBooking]);

  const applySavedAddress = (target, addr) => {
    const formatted = `${addr.street}, ${addr.area}, ${addr.city}`;
    if (target === "pickup") {
      updateBooking({
        pickupAddress: formatted,
        pickupLat: addr.latitude || booking.pickupLat,
        pickupLng: addr.longitude || booking.pickupLng,
        order: null,
      });
    } else {
      updateBooking({
        dropAddress: formatted,
        dropLat: addr.latitude || booking.dropLat,
        dropLng: addr.longitude || booking.dropLng,
        order: null,
      });
    }
  };

  const handleContinue = () => {
    if (!booking.pickupAddress?.trim() || !booking.dropAddress?.trim()) {
      setValidationError("Please enter both pickup and destination addresses.");
      return;
    }
    setValidationError("");
    navigate("/customer/package");
  };

  return (
    <div className="app">
      <header className="page-header">
        <button className="back-btn" onClick={() => navigate("/customer")}>
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1>Book Delivery</h1>
          <p>Send your parcel quickly and safely</p>
        </div>
      </header>

      <main className="form-page">
        <div className="booking-progress">
          <div className="progress-step active">
            <span>1</span>
            <p>Route</p>
          </div>
          <div className="progress-line"></div>
          <div className="progress-step">
            <span>2</span>
            <p>Package</p>
          </div>
          <div className="progress-line"></div>
          <div className="progress-step">
            <span>3</span>
            <p>Payment</p>
          </div>
        </div>

        {/* ROUTE CARD */}
        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <MapPin size={21} />
            </div>
            <div>
              <h2>Delivery Route</h2>
              <p>Where should we pick up and deliver?</p>
            </div>
          </div>

          {savedAddresses.length > 0 && (
            <div style={{ marginBottom: "12px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {savedAddresses.map((addr) => (
                <div key={addr.id} style={{ display: "flex", gap: "4px", alignItems: "center", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "4px 8px", fontSize: "12px" }}>
                  <strong>{addr.label}:</strong>
                  <button
                    type="button"
                    onClick={() => applySavedAddress("pickup", addr)}
                    style={{ border: "none", background: "#fef3c7", color: "#92400e", borderRadius: "4px", padding: "2px 6px", fontSize: "11px" }}
                  >
                    Set Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => applySavedAddress("drop", addr)}
                    style={{ border: "none", background: "#fee2e2", color: "#991b1b", borderRadius: "4px", padding: "2px 6px", fontSize: "11px" }}
                  >
                    Set Drop
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="location-input">
            <div className="location-dot pickup-dot"></div>
            <div>
              <label>Pickup Location</label>
              <input
                ref={pickupInputRef}
                type="text"
                placeholder="Enter pickup location"
                value={booking.pickupAddress}
                onChange={(e) => updateBooking({ pickupAddress: e.target.value, order: null })}
              />
            </div>
          </div>

          <div className="location-line"></div>

          <div className="location-input">
            <div className="location-dot destination-dot"></div>
            <div>
              <label>Destination</label>
              <input
                ref={dropInputRef}
                type="text"
                placeholder="Enter delivery destination"
                value={booking.dropAddress}
                onChange={(e) => updateBooking({ dropAddress: e.target.value, order: null })}
              />
            </div>
          </div>

          <div style={{ marginTop: "16px" }}>
            <GoogleMapPicker
              pickupLocation={{ lat: booking.pickupLat || 8.1883, lng: booking.pickupLng || 77.4119 }}
              dropLocation={{ lat: booking.dropLat || 8.1772, lng: booking.dropLng || 77.4331 }}
              pickupInputRef={pickupInputRef}
              dropInputRef={dropInputRef}
              onPickupChange={(loc) =>
                updateBooking({ pickupAddress: loc.address, pickupLat: loc.lat, pickupLng: loc.lng, order: null })
              }
              onDropChange={(loc) =>
                updateBooking({ dropAddress: loc.address, dropLat: loc.lat, dropLng: loc.lng, order: null })
              }
              onRouteCalculated={(route) =>
                updateBooking({ distanceKm: route.distanceKm, estimatedDurationMins: route.durationMins })
              }
            />
          </div>
        </section>

        {/* CONTACTS */}
        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <User size={21} />
            </div>
            <div>
              <h2>Sender & Recipient Details</h2>
              <p>Who should the delivery partner contact?</p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
            <div>
              <label className="field-label">Sender Name</label>
              <input
                type="text"
                placeholder="Sender name"
                value={booking.pickupContactName || ""}
                onChange={(e) => updateBooking({ pickupContactName: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}
              />
            </div>
            <div>
              <label className="field-label">Sender Phone</label>
              <input
                type="tel"
                placeholder="10-digit mobile"
                value={booking.pickupContactPhone || ""}
                onChange={(e) => updateBooking({ pickupContactPhone: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label className="field-label">Recipient Name</label>
              <input
                type="text"
                placeholder="Recipient name"
                value={booking.dropContactName || ""}
                onChange={(e) => updateBooking({ dropContactName: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}
              />
            </div>
            <div>
              <label className="field-label">Recipient Phone</label>
              <input
                type="tel"
                placeholder="10-digit mobile"
                value={booking.dropContactPhone || ""}
                onChange={(e) => updateBooking({ dropContactPhone: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}
              />
            </div>
          </div>
        </section>

        {/* VEHICLE & DELIVERY TYPE */}
        <section className="form-card">
          <div className="card-heading">
            <div className="card-heading-icon">
              <Truck size={21} />
            </div>
            <div>
              <h2>Vehicle & Speed</h2>
              <p>Choose vehicle tier and delivery speed</p>
            </div>
          </div>

          <label className="field-label">Vehicle Type</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "14px" }}>
            {[
              { id: "BIKE", label: "Bike" },
              { id: "SCOOTER", label: "Scooter" },
              { id: "VAN", label: "Cargo Van" },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => updateBooking({ vehicleType: v.id, order: null })}
                style={{
                  padding: "10px 8px",
                  borderRadius: "10px",
                  border: booking.vehicleType === v.id ? "2px solid #D4030B" : "1px solid #ddd",
                  background: booking.vehicleType === v.id ? "#fff5f5" : "#fff",
                  fontWeight: booking.vehicleType === v.id ? "700" : "500",
                }}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="delivery-options">
            <div
              className={`delivery-option ${booking.deliverySpeed === "EXPRESS" ? "selected" : ""}`}
              onClick={() => updateBooking({ deliverySpeed: "EXPRESS", order: null })}
            >
              <div className="option-icon">
                <Truck size={22} />
              </div>
              <div>
                <strong>Express</strong>
                <span>Fast delivery</span>
              </div>
              {booking.deliverySpeed === "EXPRESS" && (
                <div className="option-check"><Check size={14} aria-hidden="true" /></div>
              )}
            </div>

            <div
              className={`delivery-option ${booking.deliverySpeed === "STANDARD" ? "selected" : ""}`}
              onClick={() => updateBooking({ deliverySpeed: "STANDARD", order: null })}
            >
              <div className="option-icon">
                <Clock3 size={22} />
              </div>
              <div>
                <strong>Standard</strong>
                <span>Economical delivery</span>
              </div>
              {booking.deliverySpeed === "STANDARD" && (
                <div className="option-check"><Check size={14} aria-hidden="true" /></div>
              )}
            </div>
          </div>
        </section>

        {validationError && (
          <p style={{ color: "#b91c1c", fontSize: "13px", fontWeight: "600", marginBottom: "12px" }}>
            {validationError}
          </p>
        )}

        <section
          className="package-mini-card"
          onClick={handleContinue}
          style={{ cursor: "pointer" }}
        >
          <div className="package-mini-icon">
            <Package size={25} />
          </div>
          <div>
            <strong>Package Details</strong>
            <span>Add package information in the next step</span>
          </div>
          <ChevronRight size={20} />
        </section>

        <button className="continue-btn" onClick={handleContinue}>
          Continue
          <ChevronRight size={20} />
        </button>
      </main>
    </div>
  );
}

export default BookDelivery;
