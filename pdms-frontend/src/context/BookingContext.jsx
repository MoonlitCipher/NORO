/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useState, useEffect } from 'react';

const defaultBooking = {
  pickupAddress: 'Parvathipuram, Nagercoil',
  dropAddress: 'Tower Junction, Nagercoil',
  pickupLat: 8.1883,
  pickupLng: 77.4119,
  dropLat: 8.1804,
  dropLng: 77.4334,
  pickupContactName: '',
  pickupContactPhone: '',
  dropContactName: '',
  dropContactPhone: '',
  vehicleType: 'BIKE',
  deliverySpeed: 'EXPRESS',
  packageType: 'SMALL_PARCEL',
  packageWeightKg: 1.0,
  packageDescription: '',
  specialInstructions: '',
  quote: null,
  order: null,
  paymentIdempotencyKey: null,
};

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [booking, setBooking] = useState(() => {
    try {
      const saved = sessionStorage.getItem('noro_booking') || sessionStorage.getItem('nextus_booking');
      return saved ? { ...defaultBooking, ...JSON.parse(saved) } : defaultBooking;
    } catch {
      return defaultBooking;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('noro_booking', JSON.stringify(booking));
    } catch (e) {
      console.error('Failed to save booking to sessionStorage', e);
    }
  }, [booking]);

  const updateBooking = useCallback((fields) => {
    setBooking((prev) => ({ ...prev, ...fields }));
  }, []);

  const resetBooking = useCallback(() => {
    setBooking(defaultBooking);
    sessionStorage.removeItem('noro_booking');
    sessionStorage.removeItem('nextus_booking');
  }, []);

  return (
    <BookingContext.Provider value={{ booking, updateBooking, resetBooking }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
}
