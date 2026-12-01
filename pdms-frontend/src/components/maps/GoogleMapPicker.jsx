import { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, Navigation, Compass, AlertTriangle, Loader2 } from 'lucide-react';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const DEFAULT_CENTER = { lat: 8.1883, lng: 77.4119 };

function createMapPinDataUrl(fillColor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42"><path d="M16 1C8.27 1 2 7.27 2 15c0 10.5 14 25.5 14 25.5S30 25.5 30 15C30 7.27 23.73 1 16 1z" fill="${fillColor}" stroke="#171717" stroke-width="2"/><circle cx="16" cy="15" r="5.5" fill="#ffffff"/></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const PICKUP_PIN_ICON = createMapPinDataUrl('#16a34a');
const DROP_PIN_ICON = createMapPinDataUrl('#D4030B');

/**
 * GoogleMapPicker — Reusable Google Maps Platform Interactive Picker
 * Features:
 * - Google Maps JavaScript API interactive rendering
 * - Dual markers: Pickup (Green/Yellow) & Drop (Red)
 * - Map drag & click pin placement
 * - HTML5 Geolocation detection
 * - DirectionsService route visualization
 * - Fallback mode when API key is unconfigured in development
 */
export function GoogleMapPicker({
  pickupLocation,
  dropLocation,
  onPickupChange,
  onDropChange,
  onRouteCalculated,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const dropMarkerRef = useRef(null);
  const directionsRendererRef = useRef(null);

  const [activeSelectionMode, setActiveSelectionMode] = useState('pickup'); // 'pickup' | 'drop'
  const [loading, setLoading] = useState(true);
  const [geoLocating, setGeoLocating] = useState(false);
  const [mapsApiLoaded, setMapsApiLoaded] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [geoError, setGeoError] = useState("");

  const activeModeRef = useRef(activeSelectionMode);
  const onPickupChangeRef = useRef(onPickupChange);
  const onDropChangeRef = useRef(onDropChange);
  const initialCenterRef = useRef(
    pickupLocation?.lat
      ? { lat: pickupLocation.lat, lng: pickupLocation.lng }
      : DEFAULT_CENTER
  );

  useEffect(() => {
    activeModeRef.current = activeSelectionMode;
    onPickupChangeRef.current = onPickupChange;
    onDropChangeRef.current = onDropChange;
  }, [activeSelectionMode, onPickupChange, onDropChange]);

  // Handle Pickup Marker
  const handleSelectPickup = useCallback((lat, lng, address) => {
    onPickupChangeRef.current({
      lat,
      lng,
      address: address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    });

    if (mapInstanceRef.current && window.google?.maps) {
      if (!pickupMarkerRef.current) {
        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map: mapInstanceRef.current,
          title: 'Pickup Location',
          icon: PICKUP_PIN_ICON,
          draggable: true,
        });
        pickupMarkerRef.current = marker;

        marker.addListener('dragend', (e) => {
          const nextLat = e.latLng.lat();
          const nextLng = e.latLng.lng();
          onPickupChangeRef.current({
            lat: nextLat,
            lng: nextLng,
            address: `${nextLat.toFixed(4)}, ${nextLng.toFixed(4)}`,
          });
        });
      } else {
        pickupMarkerRef.current.setPosition({ lat, lng });
      }
    }
  }, []);

  // Handle Drop Marker
  const handleSelectDrop = useCallback((lat, lng, address) => {
    onDropChangeRef.current({
      lat,
      lng,
      address: address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    });

    if (mapInstanceRef.current && window.google?.maps) {
      if (!dropMarkerRef.current) {
        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map: mapInstanceRef.current,
          title: 'Destination Location',
          icon: DROP_PIN_ICON,
          draggable: true,
        });
        dropMarkerRef.current = marker;

        marker.addListener('dragend', (e) => {
          const nextLat = e.latLng.lat();
          const nextLng = e.latLng.lng();
          onDropChangeRef.current({
            lat: nextLat,
            lng: nextLng,
            address: `${nextLat.toFixed(4)}, ${nextLng.toFixed(4)}`,
          });
        });
      } else {
        dropMarkerRef.current.setPosition({ lat, lng });
      }
    }
  }, []);

  // Load Google Maps JavaScript API script dynamically
  useEffect(() => {
    if (window.google?.maps) {
      setMapsApiLoaded(true);
      setLoading(false);
      return;
    }

    if (!GOOGLE_MAPS_KEY || GOOGLE_MAPS_KEY.includes('Placeholder')) {
      // API key not configured; run in graceful simulated visual mode
      setLoading(false);
      return;
    }

    const scriptId = 'google-maps-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=places,routes`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setMapsApiLoaded(true);
        setLoading(false);
      };
      script.onerror = () => {
        setApiError('Unable to load Google Maps Platform script');
        setLoading(false);
      };
      document.head.appendChild(script);
    }
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapsApiLoaded || !mapContainerRef.current || mapInstanceRef.current) return;

    try {
      const map = new window.google.maps.Map(mapContainerRef.current, {
        center: initialCenterRef.current,
        zoom: 14,
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false,
        styles: [
          { featureType: 'poi', stylers: [{ visibility: 'off' }] },
          { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
        ],
      });

      mapInstanceRef.current = map;

      // Directions renderer
      const renderer = new window.google.maps.DirectionsRenderer({
        map,
        suppressMarkers: true,
        polylineOptions: { strokeColor: '#ed1c24', strokeWeight: 4 },
      });
      directionsRendererRef.current = renderer;

      // Click to place active pin
      map.addListener('click', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();

        if (activeModeRef.current === 'pickup') {
          handleSelectPickup(lat, lng);
        } else {
          handleSelectDrop(lat, lng);
        }
      });
    } catch (e) {
      console.warn('Google Maps initialization error', e);
      setApiError('Failed to initialize Google Maps view');
    }
  }, [mapsApiLoaded, handleSelectPickup, handleSelectDrop]);

  // Route calculation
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
            const route = result.routes[0].legs[0];
            if (onRouteCalculated) {
              onRouteCalculated({
                distanceKm: parseFloat((route.distance.value / 1000).toFixed(2)),
                durationMins: Math.ceil(route.duration.value / 60),
              });
            }
          }
        }
      );
    }
  }, [pickupLocation?.lat, pickupLocation?.lng, dropLocation?.lat, dropLocation?.lng, onRouteCalculated]);

  // Use current GPS location
  const handleUseCurrentLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoLocating(false);
        setGeoError('');
        const { latitude, longitude } = position.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo({ lat: latitude, lng: longitude });
          mapInstanceRef.current.setZoom(15);
        }
        if (activeSelectionMode === 'pickup') {
          handleSelectPickup(latitude, longitude, 'Current GPS Location');
        } else {
          handleSelectDrop(latitude, longitude, 'Selected Destination Pin');
        }
      },
      (err) => {
        setGeoLocating(false);
        setGeoError(`Location unavailable: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div style={{ position: 'relative', width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid #333' }}>
      {/* MAP CONTROLS HEADER */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px',
        padding: '10px 14px',
        background: '#1c1c1c',
        borderBottom: '1px solid #2a2a2a'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setActiveSelectionMode('pickup')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '600',
              border: activeSelectionMode === 'pickup' ? '1px solid #ffd21f' : '1px solid #333',
              background: activeSelectionMode === 'pickup' ? '#2b2611' : '#141414',
              color: activeSelectionMode === 'pickup' ? '#ffd21f' : '#aaa',
              cursor: 'pointer'
            }}
          >
            <MapPin size={14} color="#ffd21f" />
            Pick on Map: Pickup
          </button>

          <button
            type="button"
            onClick={() => setActiveSelectionMode('drop')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '600',
              border: activeSelectionMode === 'drop' ? '1px solid #ed1c24' : '1px solid #333',
              background: activeSelectionMode === 'drop' ? '#2e1213' : '#141414',
              color: activeSelectionMode === 'drop' ? '#ed1c24' : '#aaa',
              cursor: 'pointer'
            }}
          >
            <MapPin size={14} color="#ed1c24" />
            Pick on Map: Destination
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={geoLocating}
          title="Use my current GPS position"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600',
            background: '#ed1c24',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            opacity: geoLocating ? 0.7 : 1
          }}
        >
          {geoLocating ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />}
          GPS
        </button>
      </div>

      {geoError && (
        <div
          role="alert"
          style={{
            padding: '8px 14px',
            background: '#450a0a',
            color: '#fecaca',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            borderBottom: '1px solid #7f1d1d',
          }}
        >
          <AlertTriangle size={14} style={{ flexShrink: 0 }} />
          <span>{geoError}</span>
        </div>
      )}

      {/* MAP CANVAS CONTAINER */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: '240px',
          background: '#151515',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}
      >
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#888' }}>
            <Loader2 size={18} className="spin" /> Loading Google Maps Platform...
          </div>
        )}

        {!loading && !mapsApiLoaded && (
          <div style={{ padding: '20px', textAlign: 'center', color: '#ccc' }}>
            {apiError ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#fca5a5', fontSize: '12px', marginBottom: '8px' }}>
                <AlertTriangle size={15} />
                <span>{apiError}</span>
              </div>
            ) : (
              <Compass size={32} color="#ffd21f" style={{ marginBottom: '8px' }} />
            )}
            <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '600' }}>Google Maps Interactive Routing</p>
            <p style={{ margin: 0, fontSize: '12px', color: '#777' }}>
              Set <code style={{ color: '#ffd21f' }}>VITE_GOOGLE_MAPS_API_KEY</code> for live Google Maps tiles.
            </p>
            <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '16px', fontSize: '11px' }}>
              <span style={{ color: '#ffd21f' }}>Pickup: {pickupLocation?.lat ? `${pickupLocation.lat.toFixed(3)}, ${pickupLocation.lng.toFixed(3)}` : 'Set via route'}</span>
              <span style={{ color: '#ed1c24' }}>Drop: {dropLocation?.lat ? `${dropLocation.lat.toFixed(3)}, ${dropLocation.lng.toFixed(3)}` : 'Set via route'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GoogleMapPicker;
