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
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
            Thỏa thuận giờ nhận đồ & kiểm tra phụ kiện
          </span>
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              connected
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Trực tuyến (WS)' : 'Kết nối HTTP'}
          </span>
        </div>

        <div className="h-72 overflow-y-auto rounded-xl border border-slate-200 bg-stone-50 p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-950">
          {loading ? (
            <p className="py-10 text-center text-xs text-slate-500">Đang tải lịch sử tin nhắn...</p>
          ) : messages.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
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
                  <span className="mb-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {isMine ? 'Bạn' : msg.senderName}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-xl px-3.5 py-2 text-sm ${
                      isMine
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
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
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
