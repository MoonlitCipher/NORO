import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_SERVER_URL = import.meta.env.VITE_WS_URL || window.location.origin;

/**
 * useTrackingSocket - Hook for real-time parcel and partner GPS tracking
 * @param {string} orderId - The unique order ID to track
 * @param {string} token - Optional JWT authorization token
 */
export function useTrackingSocket(orderId, token, trackingNumber) {
  const socketRef = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [liveLocation, setLiveLocation] = useState(null);
  const [lastEvent, setLastEvent] = useState(null);
  const [error, setError] = useState(null);

  // Broadcast partner location (for active delivery partner)
  const broadcastLocation = useCallback((latitude, longitude, speed = 0, heading = 0) => {
    if (!socketRef.current || !socketRef.current.connected) {
      return false;
    }

    socketRef.current.emit('update_location', {
      orderId,
      latitude,
      longitude,
      speed,
      heading,
    });
    return true;
  }, [orderId]);

  useEffect(() => {
    if (!orderId) {
      setConnectionStatus('disconnected');
      return;
    }

    const authToken = token || localStorage.getItem('noro_access_token') || localStorage.getItem('nextus_access_token');

    const socket = io(`${SOCKET_SERVER_URL}/tracking`, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      auth: {
        token: authToken,
      },
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnectionStatus('connected');
      setError(null);
      // Join order room
      socket.emit('join_order', { orderId, ...(trackingNumber ? { trackingNumber } : {}) }, (res) => {
        if (res?.error) {
          setError(res.error);
        }
      });
    });

    socket.on('connect_error', (err) => {
      setConnectionStatus('error');
      setError(err?.message || 'Connection to tracking gateway failed');
    });

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    socket.on('location_update', (data) => {
      if (data && data.orderId === orderId) {
        setLiveLocation({
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
          recordedAt: data.recordedAt || new Date().toISOString(),
          isStale: false,
        });
      }
    });

    socket.on('order_status_update', (data) => {
      if (data && data.orderId === orderId) {
        setLastEvent(data);
      }
    });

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
      if (socket) {
        socket.disconnect();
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
