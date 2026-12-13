import { MessageCircle, Send, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mirrorChatMessageToFirestore } from '../../../src/firebase';
import useAuth from '../hooks/useAuth';
import useRealtimeSocket from '../hooks/useRealtimeSocket';
import api from '../services/api';
import Button from './Button';
import Modal from './Modal';

const BookingChatDrawer = ({ isOpen, onClose, roomId, title, bookingId = null }) => {
  const { user, isAuthenticated } = useAuth();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const appendMessage = useCallback((incoming) => {
    setMessages((prev) => {
      if (prev.some((m) => m._id === incoming._id)) return prev;
      return [...prev, incoming];
    });
  }, []);

  const { connected, sendChatMessage } = useRealtimeSocket({
    roomId: isOpen ? roomId : null,
    onMessage: appendMessage,
  });

  useEffect(() => {
    if (!isOpen || !roomId || !isAuthenticated) return undefined;
    let cancelled = false;
    setLoading(true);
    api
      .get(`/chat/${encodeURIComponent(roomId)}`)
      .then((res) => {
        if (!cancelled) {
          setMessages(res.data?.data?.messages || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, roomId, isAuthenticated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || !roomId) return;

    setSending(true);
    setDraft('');
    try {
      const sentViaWs = sendChatMessage(roomId, clean);
      if (!sentViaWs) {
        const res = await api.post(`/chat/${encodeURIComponent(roomId)}`, { text: clean });
        if (res.data?.data?.message) {
          appendMessage(res.data.data.message);
        }
      }
      if (bookingId) {
        mirrorChatMessageToFirestore(bookingId, clean).catch(() => {});
      }
    } finally {
      setSending(false);
    }
  };

  const currentUid = user?._id || user?.id;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title || 'Trao đổi trực tiếp'} size="md">
      <div className="space-y-3">
        <div className="console-subcard flex items-center justify-between rounded-xl px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium console-muted">
            <MessageCircle className="h-3.5 w-3.5 text-[var(--burnt)]" />
            Thỏa thuận giờ nhận đồ &amp; kiểm tra phụ kiện
          </span>
          <span
            className={`inline-flex items-center gap-1 font-extrabold ${
              connected ? 'text-[var(--burnt)]' : 'console-muted'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Trực tuyến (WS)' : 'Kết nối HTTP'}
          </span>
        </div>

        <div className="h-72 overflow-y-auto rounded-2xl border-2 border-black/10 bg-[var(--disc)]/75 p-3 space-y-2.5">
          {loading ? (
            <p className="py-10 text-center text-xs console-muted">Đang tải lịch sử tin nhắn...</p>
          ) : messages.length === 0 ? (
            <p className="py-10 text-center text-xs console-muted">
              Chưa có tin nhắn nào. Hãy gửi lời chào để hẹn địa điểm giao nhận!
            </p>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUid;
              return (
                <div
                  key={msg._id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-0.5 text-[11px] font-bold console-muted">
                    {isMine ? 'Bạn' : msg.senderName}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm font-medium ${
                      isMine
                        ? 'bg-[var(--esp)] text-[var(--gold)] shadow-sm'
                        : 'border border-black/10 bg-white text-[var(--keyInk)]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <label htmlFor="realtime-chat-input" className="sr-only">
            Nhập tin nhắn
          </label>
          <input
            id="realtime-chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nhập tin nhắn trao đổi trực tiếp..."
            className="console-input flex-1 rounded-full px-4 py-2 text-sm focus:outline-none"
          />
          <Button type="submit" loading={sending} disabled={!draft.trim()}>
            <Send className="h-4 w-4" />
            Gửi
          </Button>
        </form>
      </div>
    </Modal>
  );
};

export default BookingChatDrawer;
