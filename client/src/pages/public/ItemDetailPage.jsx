import { ArrowLeft, MapPin, MessageCircle, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BookingChatDrawer from '../../components/BookingChatDrawer';
import BookingDateRange from '../../components/BookingDateRange';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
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
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại danh sách đồ
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <ItemGallery images={item.images} title={item.title} />

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Mô tả chi tiết & Phụ kiện đi kèm
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {item.description}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Khu vực giao nhận trực tiếp
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {item.location}
              </span>
            </div>
            <PickupMap items={[item]} heightClass="h-60" zoom={13} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Đánh giá từ người thuê ({reviews.length})
              </h2>
              <RatingStars rating={item.ratingAvg} count={item.ratingCount} />
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Chưa có đánh giá nào cho món đồ này.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {reviews.map((rev) => (
                  <li key={rev._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {rev.reviewerId?.name || 'Thành viên'}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDateVN(rev.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1">
                      <RatingStars rating={rev.rating} count={null} />
                    </div>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {rev.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {CATEGORY_LABELS[item.category] || 'Khác'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.location}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{item.rentCount || 0} lượt thuê</span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {item.title}
              </h1>

              <div className="mt-2 flex items-center justify-between">
                <RatingStars rating={item.ratingAvg} count={item.ratingCount} />
                <p className="font-display text-xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {formatCurrencyVND(item.pricePerDay)}
                  <span className="text-xs font-normal text-slate-500"> / ngày</span>
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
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
                variant="outline"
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

            <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                Tiền cọc được bảo vệ cho tới khi cả hai bên xác nhận hoàn tất trả đồ. Nếu có sự cố, Admin sẽ hỗ trợ xử lý tranh chấp.
              </span>
            </div>

            {owner && (
              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <Link
                  to={`/users/${owner._id}`}
                  className="flex items-center justify-between gap-3 rounded-lg p-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-3">
                    {owner.avatar ? (
                      <img
                        src={resolveAssetUrl(owner.avatar)}
                        alt={owner.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <UserIcon className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {owner.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {owner.address || 'Thành viên xác thực'}
                      </p>
                    </div>
                  </div>
                  <RatingStars rating={owner.ratingAvg} count={owner.ratingCount} />
                </Link>

                {!isOwnItem && (
                  <Button
                    variant="outline"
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
