import { useEffect, useRef, useState, useCallback } from 'react';

const SOCKET_SERVER_URL = import.meta.env.VITE_WS_URL || window.location.origin;

/**
 * useTrackingSocket - Hook for real-time parcel and partner GPS tracking
 * Uses native WebSocket (works on Cloudflare Pages, Render, etc.)
 * @param {string} orderId - The unique order ID to track
 * @param {string} token - Optional JWT authorization token
 * @param {string} trackingNumber - Optional tracking number
 */
export function useTrackingSocket(orderId, token, trackingNumber) {
  const socketRef = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [liveLocation, setLiveLocation] = useState(null);
  const [lastEvent, setLastEvent] = useState(null);
  const [error, setError] = useState(null);
  const [ws, setWs] = useState(null);

  // Broadcast partner location (for active delivery partner)
  const broadcastLocation = useCallback((latitude, longitude, speed = 0, heading = 0) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return false;
    }

    ws.send(JSON.stringify({
      type: 'update_location',
      orderId,
      latitude,
      longitude,
      speed,
      heading,
    }));
    return true;
  }, [orderId]);

  useEffect(() => {
    if (!orderId) {
      setConnectionStatus('disconnected');
      return;
    }

    const authToken = token || localStorage.getItem('noro_access_token') || localStorage.getItem('nextus_access_token');

    const ws = new WebSocket(`${SOCKET_SERVER_URL}/tracking?token=${authToken}`);

    setWs(ws);
    socketRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      setError(null);
      // Join order room
      ws.send(JSON.stringify({
        type: 'join_order',
        orderId,
        ...(trackingNumber ? { trackingNumber } : {}),
      }));
    };

    ws.onerror = (err) => {
      setConnectionStatus('error');
      setError('Connection to tracking gateway failed');
    };

    ws.onclose = () => {
      setConnectionStatus('disconnected');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'location_update' && data.orderId === orderId) {
        setLiveLocation({
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
          recordedAt: data.recordedAt || new Date().toISOString(),
          isStale: false,
        });
      }

      if (data.type === 'order_status_update' && data.orderId === orderId) {
        setLastEvent(data);
      }
    };

    // Stale location check interval (mark stale if no update in > 60 seconds)
    const staleInterval = setInterval(() => {
      setLiveLocation((prev) => {
        if (!prev) return prev;
        const diff = Date.now() - new Date(prev.recordedAt).getTime();
        if (diff > 60000 && !prev.isStale) {
          return { ...prev, isStale: true };
        }
        return prev;
      });
    }, 15000);

    return () => {
      clearInterval(staleInterval);
      if (ws) {
        ws.close();
      }
    };
  }, [orderId, token, trackingNumber]);

  return {
    connectionStatus,
    liveLocation,
    lastEvent,
    error,
    broadcastLocation,
  };
}