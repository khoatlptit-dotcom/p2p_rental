import { useCallback, useEffect, useRef, useState } from 'react';
import useAuth from './useAuth';

export default function useRealtimeSocket({ roomId = null, onMessage = null, onBookingUpdate = null } = {}) {
  const { token, isAuthenticated } = useAuth();
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);

  const onMessageRef = useRef(onMessage);
  const onBookingUpdateRef = useRef(onBookingUpdate);
  onMessageRef.current = onMessage;
  onBookingUpdateRef.current = onBookingUpdate;

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setConnected(false);
      return undefined;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      setConnected(true);
      if (roomId) {
        socket.send(JSON.stringify({ type: 'join', roomId }));
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'chat:message' && data.message) {
          onMessageRef.current?.(data.message);
        } else if (data.type === 'booking:updated') {
          onBookingUpdateRef.current?.(data);
        }
      } catch {
        // Ignore malformed messages
      }
    };

    socket.onclose = () => {
      setConnected(false);
    };

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        if (roomId) {
          socket.send(JSON.stringify({ type: 'leave', roomId }));
        }
        socket.close();
      } else if (socket.readyState === WebSocket.CONNECTING) {
        socket.addEventListener(
          'open',
          () => {
            socket.close();
          },
          { once: true }
        );
      }
      wsRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, token, roomId]);

  const sendChatMessage = useCallback(
    (targetRoomId, text) => {
      const socket = wsRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            type: 'chat:send',
            roomId: targetRoomId,
            text,
          })
        );
        return true;
      }
      return false;
    },
    []
  );

  return { connected, sendChatMessage };
}
