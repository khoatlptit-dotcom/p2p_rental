import { Clock, QrCode, ShieldCheck } from 'lucide-react';
import { useCallback, useContext, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import BookingDateRange from '../../components/BookingDateRange';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import HexBadge from '../../components/HexBadge';
import PriceBreakdown from '../../components/PriceBreakdown';
import Textarea from '../../components/Textarea';
import VietQRModal from '../../components/VietQRModal';
import { ToastContext } from '../../contexts/ToastContext';
import useCountdown from '../../hooks/useCountdown';
import api, { extractErrorMessage } from '../../services/api';
import {
  clearBookingDraft,
  updateDraftDates,
  updateDraftNote,
} from '../../store/bookingDraftSlice';
import { resolveAssetUrl } from '../../utils/dateHelpers';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const BookingCheckoutPage = () => {
  const draft = useSelector((state) => state.bookingDraft);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useContext(ToastContext);

  const [payDepositNow, setPayDepositNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [pendingBookingForQr, setPendingBookingForQr] = useState(null);

  const handleExpire = useCallback(() => {
    dispatch(clearBookingDraft());
    showToast('Đã hết thời gian giữ chỗ 10 phút. Vui lòng chọn lại lịch thuê.', 'error');
    navigate('/items', { replace: true });
  }, [dispatch, showToast, navigate]);

  const { formattedTime, secondsLeft } = useCountdown(600, {
    active: Boolean(draft.item),
    onExpire: handleExpire,
  });

  if (!draft.item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Chưa có đơn thuê nháp"
          description="Hãy chọn một món đồ bạn muốn thuê và bấm Đặt thuê ngay để giữ chỗ."
          action={<Button onClick={() => navigate('/items')}>Khám phá đồ cho thuê</Button>}
        />
      </div>
    );
  }

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!draft.startDate || !draft.endDate || draft.endDate < draft.startDate) {
      setSubmitError('Vui lòng chọn khoảng ngày nhận và trả đồ hợp lệ');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        itemId: draft.item._id,
        startDate: draft.startDate,
        endDate: draft.endDate,
        note: draft.note,
      });

      const createdBooking = res.data?.data?.booking;

      if (payDepositNow && createdBooking?._id) {
        setPendingBookingForQr(createdBooking);
        return;
      }

      dispatch(clearBookingDraft());
      showToast('Đã gửi yêu cầu thuê thành công!', 'success');
      navigate('/bookings');
    } catch (err) {
      setSubmitError(extractErrorMessage(err, 'Không thể tạo yêu cầu thuê'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmVietQrPaid = async () => {
    if (!pendingBookingForQr?._id) return;
    setSubmitting(true);
    try {
      await api.patch(`/bookings/${pendingBookingForQr._id}/pay-deposit`);
      dispatch(clearBookingDraft());
      setPendingBookingForQr(null);
      showToast('Đã tạo đơn & xác nhận thanh toán cọc qua VietQR!', 'success');
      navigate('/bookings');
    } catch (payErr) {
      showToast(
        extractErrorMessage(payErr, 'Tạo đơn thành công nhưng thanh toán cọc chưa hoàn tất'),
        'info'
      );
      dispatch(clearBookingDraft());
      setPendingBookingForQr(null);
      navigate('/bookings');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="console-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3 text-sm font-bold text-[var(--keyInk)]">
          <HexBadge className="h-9 w-8">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          </HexBadge>
          <span>
            Đang giữ chỗ tạm thời trong phiên đặt lịch. Vui lòng hoàn tất yêu cầu trước khi hết giờ.
          </span>
        </div>
        <span
          className={`console-pill px-3 py-1 font-mono text-sm tabular-nums ${
            secondsLeft <= 60 ? 'bg-rose-600 text-white' : ''
          }`}
        >
          {formattedTime}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmitBooking} className="space-y-6 lg:col-span-7">
          <div className="console-card rounded-[26px] p-6">
            <h1 className="font-display text-xl font-black text-[var(--keyInk)]">
              Xác nhận thông tin đặt thuê
            </h1>

            {submitError && (
              <div className="mt-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
                {submitError}
              </div>
            )}

            <div className="mt-5">
              <BookingDateRange
                startDate={draft.startDate}
                endDate={draft.endDate}
                onStartChange={(val) => dispatch(updateDraftDates({ startDate: val }))}
                onEndChange={(val) => dispatch(updateDraftDates({ endDate: val }))}
              />
            </div>

            <div className="mt-5">
              <Textarea
                id="checkout-note"
                label="Lời nhắn cho chủ đồ (thời gian/địa điểm gặp mặt)"
                rows={3}
                value={draft.note}
                onChange={(e) => dispatch(updateDraftNote(e.target.value))}
                placeholder="Ví dụ: Mình muốn nhận đồ lúc 9h sáng tại quán cà phê gần nhà bạn..."
              />
            </div>

            <div className="console-subcard mt-5 flex items-start gap-3 rounded-2xl p-4">
              <input
                id="checkout-pay-deposit"
                type="checkbox"
                checked={payDepositNow}
                onChange={(e) => setPayDepositNow(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-black/25 accent-[var(--esp)] cursor-pointer"
              />
              <label htmlFor="checkout-pay-deposit" className="text-sm text-[var(--keyInk)] cursor-pointer">
                <span className="inline-flex items-center gap-1.5 font-extrabold">
                  <QrCode className="h-4 w-4 text-[var(--burnt)]" aria-hidden="true" />
                  Thanh toán cọc ngay bằng mã VietQR
                </span>
                <span className="mt-0.5 block text-xs font-medium console-muted">
                  Số tiền cọc {formatCurrencyVND(draft.item.depositAmount)} sẽ tạo mã VietQR chuẩn NAPAS để quét ngay sau khi gửi yêu cầu.
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => {
                dispatch(clearBookingDraft());
                navigate(`/items/${draft.item._id}`);
              }}
            >
              Hủy giữ chỗ
            </Button>
            <Button type="submit" size="lg" loading={submitting}>
              Gửi yêu cầu thuê
            </Button>
          </div>
        </form>

        <aside className="lg:col-span-5">
          <div className="console-card space-y-4 rounded-[26px] p-6">
            <div className="flex items-center gap-3">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-[var(--disc)] shadow-xs">
                {draft.item.images?.[0] && (
                  <img
                    src={resolveAssetUrl(draft.item.images[0])}
                    alt={draft.item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div>
                <h2 className="line-clamp-2 font-display text-base font-black text-[var(--keyInk)]">
                  {draft.item.title}
                </h2>
                <p className="text-xs font-semibold console-muted">{draft.item.location}</p>
              </div>
            </div>

            <PriceBreakdown
              startDate={draft.startDate}
              endDate={draft.endDate}
              pricePerDay={draft.item.pricePerDay}
              depositAmount={draft.item.depositAmount}
            />

            <div className="console-subcard flex items-start gap-2 rounded-2xl p-3 text-xs font-medium console-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--burnt)]" aria-hidden="true" />
              <span>
                Tổng tiền cuối cùng luôn được máy chủ xác minh lại theo giá gốc tại thời điểm gửi yêu cầu.
              </span>
            </div>
          </div>
        </aside>
      </div>

      <VietQRModal
        isOpen={Boolean(pendingBookingForQr)}
        onClose={() => {
          dispatch(clearBookingDraft());
          setPendingBookingForQr(null);
          navigate('/bookings');
        }}
        bookingId={pendingBookingForQr?._id}
        itemTitle={draft.item.title}
        amount={draft.item.depositAmount}
        loading={submitting}
        onConfirmPaid={handleConfirmVietQrPaid}
      />
    </div>
  );
};

export default BookingCheckoutPage;
