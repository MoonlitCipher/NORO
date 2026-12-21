import { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, Navigation, Compass, Loader2 } from 'lucide-react';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const DEFAULT_CENTER = { lat: 8.1883, lng: 77.4119 }; // Nagercoil, Kanniyakumari

export function GoogleMapPicker({
  pickupLocation,
  dropLocation,
  liveLocation,
  onPickupChange,
  onDropChange,
  onRouteCalculated,
  onPriceCalculated,
  pickupInputRef,
  dropInputRef,
  readOnly = false,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const dropMarkerRef = useRef(null);
  const liveMarkerRef = useRef(null);
  const directionsRendererRef = useRef(null);

  const [activeSelectionMode, setActiveSelectionMode] = useState('pickup');
  const activeModeRef = useRef(activeSelectionMode);
  const onPickupChangeRef = useRef(onPickupChange);
  const onDropChangeRef = useRef(onDropChange);
  const onRouteCalculatedRef = useRef(onRouteCalculated);
  const onPriceCalculatedRef = useRef(onPriceCalculated);

  useEffect(() => { activeModeRef.current = activeSelectionMode; }, [activeSelectionMode]);
  useEffect(() => { onPickupChangeRef.current = onPickupChange; }, [onPickupChange]);
  useEffect(() => { onDropChangeRef.current = onDropChange; }, [onDropChange]);
  useEffect(() => { onRouteCalculatedRef.current = onRouteCalculated; }, [onRouteCalculated]);
  useEffect(() => { onPriceCalculatedRef.current = onPriceCalculated; }, [onPriceCalculated]);

  const [loading, setLoading] = useState(true);
  const [geoLocating, setGeoLocating] = useState(false);
  const [mapsApiLoaded, setMapsApiLoaded] = useState(false);
  const [apiError, setApiError] = useState(null);

  const [displayedPrice, setDisplayedPrice] = useState(null);
  const [priceLoading, setPriceLoading] = useState(false);

  // Load Google Maps JS API
  useEffect(() => {
    if (window.google?.maps) {
      setMapsApiLoaded(true);
      setLoading(false);
      if (!priceLoading && pickupLocation?.lat && dropLocation?.lat && onPriceCalculatedRef.current) {
        calculatePriceFromRoute();
      }
      return;
    }

    if (!GOOGLE_MAPS_KEY || GOOGLE_MAPS_KEY.includes('Placeholder')) {
      setLoading(false);
      if (!priceLoading && pickupLocation?.lat && dropLocation?.lat && onPriceCalculatedRef.current) {
        fallbackPriceCalculation();
      }
      return;
    }

    const scriptId = 'google-maps-script';
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=places,routes`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const handleLoad = () => {
      setMapsApiLoaded(true);
      setLoading(false);
      if (!priceLoading && pickupLocation?.lat && dropLocation?.lat && onPriceCalculatedRef.current) {
        calculatePriceFromRoute();
      }
    };
    const handleErr = () => {
      setApiError('Unable to load Google Maps Platform script');
      setLoading(false);
    };

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleErr);
    return () => {
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleErr);
    };
  }, [GOOGLE_MAPS_KEY, pickupLocation?.lat, dropLocation?.lat, priceLoading, onPriceCalculatedRef.current]);

  // Calculate price using backend API or fallback formula
  const calculatePriceFromRoute = useCallback(async () => {
    if (!onPriceCalculatedRef.current || priceLoading) return;
    setPriceLoading(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
      const response = await fetch(`${apiBase}/api/v1/pricing/quote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pickupLat: pickupLocation?.lat,
          pickupLng: pickupLocation?.lng,
          dropLat: dropLocation?.lat,
          dropLng: dropLocation?.lng,
          vehicleType: 'BIKE',
          deliverySpeed: 'STANDARD',
          packageWeightKg: 1.0,
          packageType: 'SMALL_PARCEL',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const { distanceKm, totalFareRupees, formulaPrice } = data || {};
        const priceInr = totalFareRupees || formulaPrice || 0;

        setDisplayedPrice({
          distance: distanceKm ? `${Math.round(distanceKm)} km` : 'Calculating...',
          price: priceInr ? `${priceInr} INR` : 'Price unavailable',
          method: formulaPrice ? 'Formula-based' : 'API-service',
        });

        if (onPriceCalculatedRef.current) {
          onPriceCalculatedRef.current({
            distanceKm: distanceKm || 0,
            priceInr,
            distanceString: distanceKm ? `${distanceKm.toFixed(2)} km` : 'N/A',
            priceString: priceInr ? `₹${priceInr}` : 'N/A',
            calculationMethod: formulaPrice ? 'your-formula' : 'api-service',
          });
        }
      } else {
        await fallbackPriceCalculation();
      }
    } catch (error) {
      console.error('Price calculation failed', error);
      await fallbackPriceCalculation();
    }
  }, [priceLoading, pickupLocation?.lat, dropLocation?.lat, onPriceCalculatedRef.current]);

  const fallbackPriceCalculation = useCallback(() => {
    if (!pickupLocation?.lat || !dropLocation?.lat) return;

    const R = 6371;
    const dLat = (dropLocation.lat - pickupLocation.lat) * (Math.PI / 180);
    const dLon = (dropLocation.lng - pickupLocation.lng) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(pickupLocation.lat * (Math.PI / 180)) *
        Math.cos(dropLocation.lat * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceKm = Math.max(1.0, Math.round(R * c * 10) / 10);

    let price = 0;
    if (distanceKm <= 3) {
      price = Math.round(distanceKm * 25);
    } else {
      const firstKmPrice = 3 * 25;
      const extraKm = distanceKm - 3;
      price = 75 + Math.round(extraKm * 15);
    }

    setDisplayedPrice({
      distance: `${distanceKm} km`,
      price: `${price} INR`,
      method: 'haversine-fallback',
    });

    if (onPriceCalculatedRef.current) {
      onPriceCalculatedRef.current({
        distanceKm,
        priceInr: price,
        distanceString: `${distanceKm.toFixed(2)} km`,
        priceString: `₹${price}`,
        calculationMethod: 'haversine-fallback',
      });
    }
    setPriceLoading(false);
  }, [pickupLocation?.lat, dropLocation?.lat, onPriceCalculatedRef.current]);

  // Attach Places Autocomplete
  useEffect(() => {
    if (!mapsApiLoaded || readOnly || !window.google?.maps?.places?.Autocomplete) return;

    const listeners = [];
    if (pickupInputRef?.current) {
      const ac = new window.google.maps.places.Autocomplete(pickupInputRef.current, {
        fields: ['formatted_address', 'geometry', 'name'],
        componentRestrictions: { country: 'in' },
      });
      ac.addListener('place_changed', () => {
        const place = ac.getPlace();
        if (place?.geometry?.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          handleSelectPickup(lat, lng, place.formatted_address || place.name);
          mapInstanceRef.current?.panTo({ lat, lng });
        }
      });
      listeners.push(ac);
    }
    if (dropInputRef?.current) {
      const ac = new window.google.maps.places.Autocomplete(dropInputRef.current, {
        fields: ['formatted_address', 'geometry', 'name'],
        componentRestrictions: { country: 'in' },
      });
      ac.addListener('place_changed', () => {
        const place = ac.getPlace();
        if (place?.geometry?.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          handleSelectDrop(lat, lng, place.formatted_address || place.name);
          mapInstanceRef.current?.panTo({ lat, lng });
        }
      });
      listeners.push(ac);
    }
    return () => listeners.forEach(l => window.google?.maps?.event?.removeListener?.(l));
  }, [mapsApiLoaded, readOnly, pickupInputRef, dropInputRef]);

  // Sync markers with props
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google?.maps) return;

    if (pickupLocation?.lat && pickupLocation?.lng) {
      const pos = { lat: pickupLocation.lat, lng: pickupLocation.lng };
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = new window.google.maps.Marker({
          position: pos, map: mapInstanceRef.current,
          title: 'Pickup', icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
          draggable: !readOnly,
        });
        if (!readOnly) {
          pickupMarkerRef.current.addListener('dragend', (e) =>
            handleSelectPickup(e.latLng.lat(), e.latLng.lng()));
        }
      } else { pickupMarkerRef.current.setPosition(pos); }
    }

    if (dropLocation?.lat && dropLocation?.lng) {
      const pos = { lat: dropLocation.lat, lng: dropLocation.lng };
      if (!dropMarkerRef.current) {
        dropMarkerRef.current = new window.google.maps.Marker({
          position: pos, map: mapInstanceRef.current,
          title: 'Destination', icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
          draggable: !readOnly,
        });
        if (!readOnly) {
          dropMarkerRef.current.addListener('dragend', (e) =>
            handleSelectDrop(e.latLng.lat(), e.latLng.lng()));
        }
      } else { dropMarkerRef.current.setPosition(pos); }
    }
  }, [mapsApiLoaded, pickupLocation?.lat, pickupLocation?.lng, dropLocation?.lat, dropLocation?.lng, readOnly]);

  // Live partner GPS marker
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google?.maps || !liveLocation?.latitude || !liveLocation?.longitude) return;
    const pos = { lat: liveLocation.latitude, lng: liveLocation.longitude };
    if (!liveMarkerRef.current) {
      liveMarkerRef.current = new window.google.maps.Marker({
        position: pos, map: mapInstanceRef.current,
        title: 'Partner GPS', icon: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
      });
    } else { liveMarkerRef.current.setPosition(pos); }
    mapInstanceRef.current.panTo(pos);
  }, [mapsApiLoaded, liveLocation?.latitude, liveLocation?.longitude]);

  // Route + price calculation
  useEffect(() => {
    if (!pickupLocation?.lat || !dropLocation?.lat) return;

    if (window.google?.maps?.DirectionsService && directionsRendererRef.current) {
      const directionsService = new window.google.maps.DirectionsService();
      directionsService.route(
        {
          origin: { lat: pickupLocation.lat, lng: pickupLocation.lng },
          destination: { lat: dropLocation.lat, lng: dropLocation.lng },
          travelMode: window.google.maps.TravelMode.DRIVING,
        },
        (result, status) => {
          if (status === window.google.maps.DirectionsStatus.OK) {
            directionsRendererRef.current.setDirections(result);
            const route = result.routes[0]?.legs?.[0];
            if (route && onRouteCalculatedRef.current) {
              onRouteCalculatedRef.current({
                distanceKm: parseFloat((route.distance.value / 1000).toFixed(2)),
                durationMins: Math.ceil(route.duration.value / 60),
              });
            }
            if (!priceLoading && onPriceCalculatedRef.current) {
              calculatePriceFromRoute();
            }
          }
        },
      );
    } else if (onPriceCalculatedRef.current && !priceLoading) {
      fallbackPriceCalculation();
    }
  }, [
    mapsApiLoaded, pickupLocation?.lat, pickupLocation?.lng,
    dropLocation?.lat, dropLocation?.lng, priceLoading,
    onRouteCalculatedRef.current, onPriceCalculatedRef.current,
  ]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) { alert('Geolocation not supported'); return; }
    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLocating(false);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          mapInstanceRef.current.setZoom(15);
        }
        if (activeModeRef.current === 'pickup') handleSelectPickup(pos.coords.latitude, pos.coords.longitude);
        else handleSelectDrop(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => { setGeoLocating(false); alert(`Location error: ${err.message}`); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Price display section
  const priceNode = displayedPrice ? (
    <div key="price" style={{
      padding: '8px 12px', background: '#1a1a2e', borderBottom: '1px solid #2a2a3e',
      marginTop: '8px', borderRadius: '0 0 8px 8px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <MapPin size={12} color="#ffd21f" /> <span style={{ fontWeight: '600', color: '#ffd21f' }}>
          {displayedPrice.distance}</span>
        <span style={{ fontWeight: '500', color: '#22c55e', marginLeft: 'auto', minWidth: '60px', textAlign: 'right' }}>
          {displayedPrice.price}</span>
        <span style={{ fontSize: '11px', color: '#888', marginLeft: '6px' }}>
          {displayedPrice.method}</span>
      </div>
    </div>
  ) : (
    <div key="price-placeholder" style={{
      padding: '8px 12px', background: '#1a1a2e', borderBottom: '1px solid #2a2a3e',
      marginTop: '8px', borderRadius: '0 0 8px 8x', color: '#666', fontSize: '12px',
    }}>
      <span style={{ opacity: 0.8 }}>Set pickup & drop to calculate price</span>
    </div>
  );

  return (
    <div style={{ position: 'relative', width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid #333' }}>
      {!readOnly && (
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexWrap: 'wrap', gap: '8px', padding: '10px 14px', background: '#1c1c1c',
          borderBottom: '1px solid #2a2a2a',
        }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button" onClick={() => setActiveSelectionMode('pickup')}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px',
                borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                border: activeSelectionMode === 'pickup' ? '1px solid #ffd21f' : '1px solid #333',
                background: activeSelectionMode === 'pickup' ? '#2b2611' : '#141414',
                color: activeSelectionMode === 'pickup' ? '#ffd21f' : '#aaa', cursor: 'pointer',
              }}>
              <MapPin size={14} color="#ffd21f" /> Pickup
            </button>
            <button
              type="button" onClick={() => setActiveSelectionMode('drop')}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px',
                borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                border: activeSelectionMode === 'drop' ? '1px solid #ed1c24' : '1px solid #333',
                background: activeSelectionMode === 'drop' ? '#2e1213' : '#141414',
                color: activeSelectionMode === 'drop' ? '#ed1c24' : '#aaa', cursor: 'pointer',
              }}>
              <MapPin size={14} color="#ed1c24" /> Destination
            </button>
          </div>
          <button
            type="button" onClick={handleUseCurrentLocation}
            disabled={geoLocating} title="Use GPS position"
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px',
              borderRadius: '20px', fontSize: '12px', fontWeight: '600',
              background: '#ed1c24', color: '#fff', border: 'none',
              cursor: 'pointer', opacity: geoLocating ? 0.7 : 1,
            }}>
            {geoLocating ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />} GPS
          </button>
        </div>
      )}

      <div ref={mapContainerRef} style={{
        width: '100%', height: '240px', background: '#151515',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        position: 'relative',
      }}>
        {loading && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#888' }}>
          <Loader2 size={18} className="spin" /> Loading Google Maps...
        </div>}

        {priceNode}

        <div ref={mapContainerRef} style={{
          width: '100%', height: '240px', background: '#151515',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative',
        }}>
          {loading && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#888' }}>
            <Loader2 size={18} className="spin" /> Loading Google Maps...
          </div>}

          {!loading && !mapsApiLoaded && (
            <div style={{ padding: '20px', textAlign: 'center', color: '#ccc' }}>
              <Compass size={32} color="#ffd21f" style={{ marginBottom: '8px' }} />
              <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '600' }}>
                {apiError || 'Google Maps Routing'}
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#777' }}>
                Set <code>VITE_GOOGLE_MAPS_API_KEY</code> for live tiles.
              </p>
              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '11px', flexWrap: 'wrap' }}>
                <span color="#ffd21f">
                  Pickup: {pickupLocation?.lat ? `${pickupLocation.lat.toFixed(4)}, ${pickupLocation.lng.toFixed(4)}` : 'Not set'}
                </span>
                <span color="#ed1c24">
                  Drop: {dropLocation?.lat ? `${dropLocation.lat.toFixed(4)}, ${dropLocation.lng.toFixed(4)}` : 'Not set'}
                </span>
                {liveLocation?.latitude && (
                  <span color="#22c55e">Partner GPS: {liveLocation.latitude.toFixed(4)}, {liveLocation.longitude.toFixed(4)}</span>
                )}
              </div>
            </div>
          )}

          <div ref={mapContainerRef} style={{
            width: '100%', height: '240px', background: '#151515',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative',
          }}>
            {loading && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#888' }}>
              <Loader2 size={18} className="spin" /> Loading Google Maps...
            </div>}

            {!loading && !mapsApiLoaded && (
              <div style={{ padding: '20px', textAlign: 'center', color: '#ccc' }}>
                <Compass size={32} color="#ffd21f" style={{ marginBottom: '8px' }} />
                <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '600' }}>
                  {apiError || 'Google Maps Routing'}
                </p>
                <p style={{ margin: 0, fontSize: '12px', color: '#777' }}>
                  Set <code>VITE_GOOGLE_MAPS_API_KEY</code> for live tiles.
                </p>
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '11px', flexWrap: 'wrap' }}>
                  <span color="#ffd21f">
                    Pickup: {pickupLocation?.lat ? `${pickupLocation.lat.toFixed(4)}, ${pickupLocation.lng.toFixed(4)}` : 'Not set'}
                  </span>
                  <span color="#ed1c24">
                    Drop: {dropLocation?.lat ? `${dropLocation.lat.toFixed(4)}, ${dropLocation.lng.toFixed(4)}` : 'Not set'}
                  </span>
                  {liveLocation?.latitude && (
                    <span color="#22c55e">Partner GPS: {liveLocation.latitude.toFixed(4)}, {liveLocation.longitude.toFixed(4)}</span>
                  )}
                </div>
              </div>
            )>

            <div ref={mapContainerRef} style={{
              width: '100%', height: '240px', background: '#151515',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative',
            }}>
              {loading && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#888' }}>
                <Loader2 size={18} className="spin" /> Loading Google Maps...
              </div>}

              {!loading && !mapsApiLoaded && (
                <div style={{ padding: '20px', textAlign: 'center', color: '#ccc' }}>
                  <Compass size={32} color="#ffd21f" style={{ marginBottom: '8px' }} />
                  <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '600' }}>
                    {apiError || 'Google Maps Routing'}
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#777' }}>
                    Set <code>VITE_GOOGLE_MAPS_API_KEY</code> for live tiles.
                  </p>
                  <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '11px', flexWrap: 'wrap' }}>
                    <span color="#ffd21f">
                      Pickup: {pickupLocation?.lat ? `${pickupLocation.lat.toFixed(4)}, ${pickupLocation.lng.toFixed(4)}` : 'Not set'}
                    </span>
                    <span color="#ed1c24">
                      Drop: {dropLocation?.lat ? `${dropLocation.lat.toFixed(4)}, ${dropLocation.lng.toFixed(4)}` : 'Not set'}
                    </span>
                    {liveLocation?.latitude && (
                      <span color="#22c55e">Partner GPS: {liveLocation.latitude.toFixed(4)}, {liveLocation.longitude.toFixed(4)}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GoogleMapPicker;