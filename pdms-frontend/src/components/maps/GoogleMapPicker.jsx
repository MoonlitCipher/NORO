import { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, Navigation, Compass, Loader2 } from 'lucide-react';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const DEFAULT_CENTER = { lat: 8.1883, lng: 77.4119 };

/**
 * GoogleMapPicker — Reusable Google Maps Platform Interactive Picker & Live Viewer
 * Features:
 * - Google Maps JavaScript API interactive rendering
 * - Dual markers: Pickup (Green) & Drop (Red), plus optional live partner marker
 * - Map drag & click pin placement with ref-safe mode switching
 * - Google Places Autocomplete integration for pickup/drop inputs
 * - HTML5 Geolocation detection
 * - DirectionsService route visualization
 * - Graceful fallback view when API key is unconfigured in development
 */
export function GoogleMapPicker({
  pickupLocation,
  dropLocation,
  liveLocation,
  onPickupChange,
  onDropChange,
  onRouteCalculated,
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

  const [activeSelectionMode, setActiveSelectionMode] = useState('pickup'); // 'pickup' | 'drop'
  const activeModeRef = useRef(activeSelectionMode);
  const onPickupChangeRef = useRef(onPickupChange);
  const onDropChangeRef = useRef(onDropChange);
  const onRouteCalculatedRef = useRef(onRouteCalculated);

  useEffect(() => {
    activeModeRef.current = activeSelectionMode;
  }, [activeSelectionMode]);

  useEffect(() => {
    onPickupChangeRef.current = onPickupChange;
  }, [onPickupChange]);

  useEffect(() => {
    onDropChangeRef.current = onDropChange;
  }, [onDropChange]);

  useEffect(() => {
    onRouteCalculatedRef.current = onRouteCalculated;
  }, [onRouteCalculated]);

  const [loading, setLoading] = useState(true);
  const [geoLocating, setGeoLocating] = useState(false);
  const [mapsApiLoaded, setMapsApiLoaded] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Load Google Maps JavaScript API script dynamically
  useEffect(() => {
    if (window.google?.maps) {
      setMapsApiLoaded(true);
      setLoading(false);
      return;
    }

    if (!GOOGLE_MAPS_KEY || GOOGLE_MAPS_KEY.includes('Placeholder')) {
      setLoading(false);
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
  }, []);

  const reverseGeocodeOrFallback = useCallback((lat, lng, explicitAddress, setter) => {
    if (explicitAddress) {
      setter?.({ lat, lng, address: explicitAddress });
      return;
    }
    if (window.google?.maps?.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        const formatted =
          status === 'OK' && results?.[0]?.formatted_address
            ? results[0].formatted_address
            : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        setter?.({ lat, lng, address: formatted });
      });
    } else {
      setter?.({ lat, lng, address: `${lat.toFixed(4)}, ${lng.toFixed(4)}` });
    }
  }, []);

  const handleSelectPickup = useCallback(
    (lat, lng, address) => {
      reverseGeocodeOrFallback(lat, lng, address, onPickupChangeRef.current);
    },
    [reverseGeocodeOrFallback],
  );

  const handleSelectDrop = useCallback(
    (lat, lng, address) => {
      reverseGeocodeOrFallback(lat, lng, address, onDropChangeRef.current);
    },
    [reverseGeocodeOrFallback],
  );

  // Initialize Map once API loads
  useEffect(() => {
    if (!mapsApiLoaded || !mapContainerRef.current || mapInstanceRef.current) return;

    try {
      const map = new window.google.maps.Map(mapContainerRef.current, {
        center: pickupLocation?.lat
          ? { lat: pickupLocation.lat, lng: pickupLocation.lng }
          : DEFAULT_CENTER,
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

      directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
        map,
        suppressMarkers: true,
        polylineOptions: { strokeColor: '#ed1c24', strokeWeight: 4 },
      });

      if (!readOnly) {
        map.addListener('click', (e) => {
          const lat = e.latLng.lat();
          const lng = e.latLng.lng();

          if (activeModeRef.current === 'pickup') {
            handleSelectPickup(lat, lng);
          } else {
            handleSelectDrop(lat, lng);
          }
        });
      }
    } catch (e) {
      console.warn('Google Maps initialization error', e);
      setApiError('Failed to initialize Google Maps view');
    }
  }, [mapsApiLoaded, readOnly, handleSelectPickup, handleSelectDrop, pickupLocation?.lat, pickupLocation?.lng]);

  // Attach Places Autocomplete to external input refs if available
  useEffect(() => {
    if (!mapsApiLoaded || readOnly || !window.google?.maps?.places?.Autocomplete) return;

    const listeners = [];
    if (pickupInputRef?.current) {
      const ac = new window.google.maps.places.Autocomplete(pickupInputRef.current, {
        fields: ['formatted_address', 'geometry', 'name'],
        componentRestrictions: { country: 'in' },
      });
      const listener = ac.addListener('place_changed', () => {
        const place = ac.getPlace();
        if (place?.geometry?.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          handleSelectPickup(lat, lng, place.formatted_address || place.name);
          mapInstanceRef.current?.panTo({ lat, lng });
        }
      });
      listeners.push(listener);
    }

    if (dropInputRef?.current) {
      const ac = new window.google.maps.places.Autocomplete(dropInputRef.current, {
        fields: ['formatted_address', 'geometry', 'name'],
        componentRestrictions: { country: 'in' },
      });
      const listener = ac.addListener('place_changed', () => {
        const place = ac.getPlace();
        if (place?.geometry?.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          handleSelectDrop(lat, lng, place.formatted_address || place.name);
          mapInstanceRef.current?.panTo({ lat, lng });
        }
      });
      listeners.push(listener);
    }

    return () => {
      listeners.forEach((l) => window.google?.maps?.event?.removeListener?.(l));
    };
  }, [mapsApiLoaded, readOnly, pickupInputRef, dropInputRef, handleSelectPickup, handleSelectDrop]);

  // Sync pickup and drop markers with props
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google?.maps) return;

    if (pickupLocation?.lat && pickupLocation?.lng) {
      const pos = { lat: pickupLocation.lat, lng: pickupLocation.lng };
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = new window.google.maps.Marker({
          position: pos,
          map: mapInstanceRef.current,
          title: 'Pickup Location',
          icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
          draggable: !readOnly,
        });
        if (!readOnly) {
          pickupMarkerRef.current.addListener('dragend', (e) => {
            handleSelectPickup(e.latLng.lat(), e.latLng.lng());
          });
        }
      } else {
        pickupMarkerRef.current.setPosition(pos);
      }
    }

    if (dropLocation?.lat && dropLocation?.lng) {
      const pos = { lat: dropLocation.lat, lng: dropLocation.lng };
      if (!dropMarkerRef.current) {
        dropMarkerRef.current = new window.google.maps.Marker({
          position: pos,
          map: mapInstanceRef.current,
          title: 'Destination Location',
          icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
          draggable: !readOnly,
        });
        if (!readOnly) {
          dropMarkerRef.current.addListener('dragend', (e) => {
            handleSelectDrop(e.latLng.lat(), e.latLng.lng());
          });
        }
      } else {
        dropMarkerRef.current.setPosition(pos);
      }
    }
  }, [
    mapsApiLoaded,
    pickupLocation?.lat,
    pickupLocation?.lng,
    dropLocation?.lat,
    dropLocation?.lng,
    readOnly,
    handleSelectPickup,
    handleSelectDrop,
  ]);

  // Sync live partner GPS marker if provided
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google?.maps || !liveLocation?.latitude || !liveLocation?.longitude) {
      return;
    }
    const pos = { lat: liveLocation.latitude, lng: liveLocation.longitude };
    if (!liveMarkerRef.current) {
      liveMarkerRef.current = new window.google.maps.Marker({
        position: pos,
        map: mapInstanceRef.current,
        title: 'Delivery Partner Live Position',
        icon: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
      });
    } else {
      liveMarkerRef.current.setPosition(pos);
    }
    mapInstanceRef.current.panTo(pos);
  }, [mapsApiLoaded, liveLocation?.latitude, liveLocation?.longitude]);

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
            const route = result.routes[0]?.legs?.[0];
            if (route && onRouteCalculatedRef.current) {
              onRouteCalculatedRef.current({
                distanceKm: parseFloat((route.distance.value / 1000).toFixed(2)),
                durationMins: Math.ceil(route.duration.value / 60),
              });
            }
          }
        },
      );
    }
  }, [
    mapsApiLoaded,
    pickupLocation?.lat,
    pickupLocation?.lng,
    dropLocation?.lat,
    dropLocation?.lng,
  ]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoLocating(false);
        const { latitude, longitude } = position.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo({ lat: latitude, lng: longitude });
          mapInstanceRef.current.setZoom(15);
        }
        if (activeModeRef.current === 'pickup') {
          handleSelectPickup(latitude, longitude);
        } else {
          handleSelectDrop(latitude, longitude);
        }
      },
      (err) => {
        setGeoLocating(false);
        alert(`Location permission denied or unavailable: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div style={{ position: 'relative', width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid #333' }}>
      {!readOnly && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '10px 14px',
            background: '#1c1c1c',
            borderBottom: '1px solid #2a2a2a',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
                cursor: 'pointer',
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
                cursor: 'pointer',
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
              opacity: geoLocating ? 0.7 : 1,
            }}
          >
            {geoLocating ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />}
            GPS
          </button>
        </div>
      )}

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
          position: 'relative',
        }}
      >
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#888' }}>
            <Loader2 size={18} className="spin" /> Loading Google Maps Platform...
          </div>
        )}

        {!loading && !mapsApiLoaded && (
          <div style={{ padding: '20px', textAlign: 'center', color: '#ccc' }}>
            <Compass size={32} color="#ffd21f" style={{ marginBottom: '8px' }} />
            <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '600' }}>
              {apiError || 'Google Maps Interactive Routing'}
            </p>
            <p style={{ margin: 0, fontSize: '12px', color: '#777' }}>
              Set <code style={{ color: '#ffd21f' }}>VITE_GOOGLE_MAPS_API_KEY</code> for live Google Maps tiles.
            </p>
            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '11px', flexWrap: 'wrap' }}>
              <span style={{ color: '#ffd21f' }}>
                Pickup: {pickupLocation?.lat ? `${pickupLocation.lat.toFixed(4)}, ${pickupLocation.lng.toFixed(4)}` : 'Not set'}
              </span>
              <span style={{ color: '#ed1c24' }}>
                Drop: {dropLocation?.lat ? `${dropLocation.lat.toFixed(4)}, ${dropLocation.lng.toFixed(4)}` : 'Not set'}
              </span>
              {liveLocation?.latitude && (
                <span style={{ color: '#22c55e' }}>
                  Partner GPS: {liveLocation.latitude.toFixed(4)}, {liveLocation.longitude.toFixed(4)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GoogleMapPicker;
