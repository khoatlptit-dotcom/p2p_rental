import type http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

export interface RealtimeChatMessage {
  _id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface AuthenticatedSocket extends WebSocket {
  userId?: string;
  userName?: string;
  rooms?: Set<string>;
}

interface HubController {
  broadcastToRoom: (roomId: string, event: Record<string, unknown>) => void;
  broadcastToUsers: (userIds: string[], event: Record<string, unknown>) => void;
}

export const attachRealtimeHub = (
  httpServer: http.Server,
  resolveUserFromToken: (token: string) => { id: string; name: string } | null,
  onPersistChatMessage: (
    roomId: string,
    sender: { id: string; name: string },
    text: string
  ) => RealtimeChatMessage | null
): HubController => {
  const wss = new WebSocketServer({ noServer: true });
  const clients = new Set<AuthenticatedSocket>();

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const pathname = new URL(req.url || '/', 'http://localhost').pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      // Bỏ qua nếu URL không hợp lệ, không chặn các WebSocket upgrade khác (như Vite HMR)
    }
  });

  const sendJson = (ws: WebSocket, payload: Record<string, unknown>) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastToRoom = (roomId: string, event: Record<string, unknown>) => {
    for (const client of clients) {
      if (client.rooms?.has(roomId)) {
        sendJson(client, event);
      }
    }
  };

  const broadcastToUsers = (userIds: string[], event: Record<string, unknown>) => {
    const targetSet = new Set(userIds.filter(Boolean));
    for (const client of clients) {
      if (client.userId && targetSet.has(client.userId)) {
        sendJson(client, event);
      }
    }
  };

  wss.on('connection', (ws: AuthenticatedSocket, req) => {
    clients.add(ws);
    ws.rooms = new Set();

    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token') || '';
      if (token) {
        const user = resolveUserFromToken(token);
        if (user) {
          ws.userId = user.id;
          ws.userName = user.name;
        }
      }
    } catch {
      // ignore invalid URL
    }

    sendJson(ws, {
      type: 'connected',
      authenticated: Boolean(ws.userId),
      timestamp: new Date().toISOString(),
    });

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(String(raw)) as {
          type?: string;
          token?: string;
          roomId?: string;
          text?: string;
        };

        if (data.type === 'auth' && data.token) {
          const user = resolveUserFromToken(data.token);
          if (user) {
            ws.userId = user.id;
            ws.userName = user.name;
            sendJson(ws, { type: 'authenticated', userId: user.id });
          }
          return;
        }

        if (data.type === 'join' && data.roomId) {
          ws.rooms?.add(String(data.roomId));
          sendJson(ws, { type: 'joined', roomId: String(data.roomId) });
          return;
        }

        if (data.type === 'leave' && data.roomId) {
          ws.rooms?.delete(String(data.roomId));
          return;
        }

        if (data.type === 'chat:send' && data.roomId && data.text) {
          if (!ws.userId || !ws.userName) {
            sendJson(ws, { type: 'error', message: 'Vui lòng đăng nhập để nhắn tin trực tiếp' });
            return;
          }
          const cleanText = String(data.text).trim().slice(0, 1500);
          if (!cleanText) return;
          const saved = onPersistChatMessage(
            String(data.roomId),
            { id: ws.userId, name: ws.userName },
            cleanText
          );
          if (saved) {
            ws.rooms?.add(String(data.roomId));
            broadcastToRoom(String(data.roomId), {
              type: 'chat:message',
              message: saved,
            });
          }
        }
      } catch {
        // Bỏ qua thông điệp JSON không hợp lệ
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  return { broadcastToRoom, broadcastToUsers };
};
