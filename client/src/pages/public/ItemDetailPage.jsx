import {
  ArrowLeft,
  FileText,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BookingChatDrawer from '../../components/BookingChatDrawer';
import BookingDateRange from '../../components/BookingDateRange';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import HexBadge from '../../components/HexBadge';
import ItemGallery from '../../components/ItemGallery';
import LoadingSpinner from '../../components/LoadingSpinner';
import PickupMap from '../../components/PickupMap';
import PriceBreakdown from '../../components/PriceBreakdown';
import RatingStars from '../../components/RatingStars';
import useAuth from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';
import { initBookingDraft } from '../../store/bookingDraftSlice';
import { CATEGORY_LABELS } from '../../utils/constants';
import {
  addDaysToDateInput,
  formatDateVN,
  hasRangeOverlap,
  resolveAssetUrl,
  toDateInputValue,
} from '../../utils/dateHelpers';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const ItemDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useAuth();

  const [startDate, setStartDate] = useState(() => addDaysToDateInput(toDateInputValue(), 1));
  const [endDate, setEndDate] = useState(() => addDaysToDateInput(toDateInputValue(), 3));
  const [dateError, setDateError] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

  const { data, loading, error } = useFetch(
    async (signal) => {
      const res = await api.get(`/items/${id}`, { signal });
      return res.data.data;
    },
    [id]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <LoadingSpinner label="Đang tải thông tin món đồ..." />
      </div>
    );
  }

  if (error || !data?.item) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <EmptyState
          title="Không tìm thấy món đồ"
          description={error || 'Món đồ có thể đã bị gỡ hoặc không tồn tại.'}
          action={
            <Button onClick={() => navigate('/items')}>Quay lại danh sách</Button>
          }
        />
      </div>
    );
  }

  const { item, blockedRanges = [], reviews = [] } = data;
  const owner = item.ownerId;
  const isOwnItem = Boolean(user && owner && (owner._id || owner) === (user._id || user.id));

  const handleProceedToBooking = () => {
    setDateError('');
    if (!startDate || !endDate) {
      setDateError('Vui lòng chọn đầy đủ ngày nhận và ngày trả đồ');
      return;
    }
    if (endDate < startDate) {
      setDateError('Ngày trả đồ phải lớn hơn hoặc bằng ngày nhận đồ');
      return;
    }
    if (hasRangeOverlap(startDate, endDate, blockedRanges)) {
      setDateError('Khoảng ngày bạn chọn trùng với lịch đã có người đặt');
      return;
    }

    dispatch(initBookingDraft({ item, startDate, endDate }));

    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/bookings/checkout' } } });
      return;
    }

    navigate('/bookings/checkout');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        to="/items"
        className="console-topnav-glass mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold text-[var(--ink)] transition-colors hover:bg-white/80 hover:text-[var(--keyInk)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại danh sách đồ
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-7 lg:col-span-7">
          <ItemGallery images={item.images} title={item.title} />

          <section className="console-card rounded-[26px] p-6">
            <div className="flex items-center gap-3">
              <HexBadge className="h-11 w-10">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </HexBadge>
              <h2 className="font-display text-lg font-black text-[var(--keyInk)]">
                Mô tả chi tiết &amp; Phụ kiện đi kèm
              </h2>
            </div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--keyInk)]/90">
              {item.description}
            </p>
          </section>

          <section className="console-card rounded-[26px] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <HexBadge className="h-11 w-10">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </HexBadge>
                <h2 className="font-display text-lg font-black text-[var(--keyInk)]">
                  Khu vực giao nhận trực tiếp
                </h2>
              </div>
              <span className="console-pill px-3 py-1 text-xs">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {item.location}
              </span>
            </div>
            <PickupMap items={[item]} heightClass="h-60" zoom={13} />
          </section>

          <section className="console-card rounded-[26px] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <HexBadge className="h-11 w-10">
                  <Star className="h-4 w-4" aria-hidden="true" />
                </HexBadge>
                <h2 className="font-display text-lg font-black text-[var(--keyInk)]">
                  Đánh giá từ người thuê ({reviews.length})
                </h2>
              </div>
              <RatingStars rating={item.ratingAvg} count={item.ratingCount} />
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm font-medium console-muted">
                Chưa có đánh giá nào cho món đồ này.
              </p>
            ) : (
              <ul className="divide-y divide-black/10">
                {reviews.map((rev) => (
                  <li key={rev._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-extrabold text-[var(--keyInk)]">
                        {rev.reviewerId?.name || 'Thành viên'}
                      </span>
                      <span className="text-xs font-semibold console-muted tabular-nums">
                        {formatDateVN(rev.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1">
                      <RatingStars rating={rev.rating} count={null} />
                    </div>
                    <p className="mt-2 text-sm text-[var(--keyInk)]/90">
                      {rev.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="console-card sticky top-24 space-y-5 rounded-[28px] p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="console-pill px-2.5 py-0.5 text-[11px] uppercase">
                  {CATEGORY_LABELS[item.category] || 'Khác'}
                </span>
                <span className="inline-flex items-center gap-1 font-bold console-muted">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.location}
                </span>
                <span aria-hidden="true" className="console-muted">·</span>
                <span className="font-bold console-muted tabular-nums">
                  {item.rentCount || 0} lượt thuê
                </span>
              </div>

              <h1 className="mt-2.5 font-display text-2xl font-black text-[var(--keyInk)]">
                {item.title}
              </h1>

              <div className="mt-2.5 flex items-center justify-between">
                <RatingStars rating={item.ratingAvg} count={item.ratingCount} />
                <p className="font-display text-2xl font-black text-[var(--burnt)] tabular-nums">
                  {formatCurrencyVND(item.pricePerDay)}
                  <span className="text-xs font-semibold console-muted"> / ngày</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="console-subcard flex items-center gap-2.5 rounded-2xl p-3">
                <HexBadge className="h-10 w-9">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                </HexBadge>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider console-muted">
                    Nhận trực tiếp
                  </p>
                  <p className="truncate text-xs font-extrabold text-[var(--keyInk)]">
                    {item.location}
                  </p>
                </div>
              </div>
              <div className="console-subcard flex items-center gap-2.5 rounded-2xl p-3">
                <HexBadge className="h-10 w-9">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                </HexBadge>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider console-muted">
                    Cọc Escrow
                  </p>
                  <p className="truncate text-xs font-extrabold text-[var(--keyInk)] tabular-nums">
                    {formatCurrencyVND(item.depositAmount)}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-black/10 pt-4">
              <BookingDateRange
                startDate={startDate}
                endDate={endDate}
                onStartChange={setStartDate}
                onEndChange={setEndDate}
                blockedRanges={blockedRanges}
                error={dateError}
              />
            </div>

            <PriceBreakdown
              startDate={startDate}
              endDate={endDate}
              pricePerDay={item.pricePerDay}
              depositAmount={item.depositAmount}
            />

            {isOwnItem ? (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => navigate(`/my-items/${item._id}/edit`)}
              >
                Đây là món của bạn · Chỉnh sửa
              </Button>
            ) : (
              <Button
                size="lg"
                className="w-full"
                disabled={item.status !== 'approved'}
                onClick={handleProceedToBooking}
              >
                {item.status === 'approved'
                  ? 'Đặt thuê ngay (Giữ chỗ 10 phút)'
                  : 'Món đồ hiện tạm ngừng cho thuê'}
              </Button>
            )}

            <div className="console-subcard flex items-start gap-2.5 rounded-2xl p-3.5 text-xs">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--burnt)]" aria-hidden="true" />
              <span className="font-medium console-muted">
                Tiền cọc được bảo vệ cho tới khi cả hai bên xác nhận hoàn tất trả đồ. Nếu có sự cố, Admin sẽ hỗ trợ xử lý tranh chấp.
              </span>
            </div>

            {owner && (
              <div className="space-y-3 border-t border-black/10 pt-4">
                <Link
                  to={`/users/${owner._id}`}
                  className="console-subcard flex items-center justify-between gap-3 rounded-2xl p-3 transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3">
                    {owner.avatar ? (
                      <img
                        src={resolveAssetUrl(owner.avatar)}
                        alt={owner.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-full border-2 border-white object-cover shadow-xs"
                      />
                    ) : (
                      <HexBadge className="h-10 w-9">
                        <UserIcon className="h-4 w-4" />
                      </HexBadge>
                    )}
                    <div>
                      <p className="text-sm font-extrabold text-[var(--keyInk)]">
                        {owner.name}
                      </p>
                      <p className="text-xs font-medium console-muted">
                        {owner.address || 'Thành viên xác thực'}
                      </p>
                    </div>
                  </div>
                  <RatingStars rating={owner.ratingAvg} count={owner.ratingCount} />
                </Link>

                {!isOwnItem && (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      if (!isAuthenticated) {
                        navigate('/login', { state: { from: { pathname: `/items/${item._id}` } } });
                        return;
                      }
                      setChatOpen(true);
                    }}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Nhắn tin hỏi chủ đồ trực tiếp
                  </Button>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <BookingChatDrawer
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        roomId={`item:${item._id}`}
        title={`Hỏi chủ đồ · ${item.title}`}
      />
    </div>
  );
};

export default ItemDetailPage;
