import { AlertTriangle, Camera, Check, CreditCard, FileText, MessageCircle, Star, X } from 'lucide-react';
import { useCallback, useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import BookingChatDrawer from '../../components/BookingChatDrawer';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import RatingStars from '../../components/RatingStars';
import RentalContractModal from '../../components/RentalContractModal';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Textarea from '../../components/Textarea';
import VietQRModal from '../../components/VietQRModal';
import { ToastContext } from '../../contexts/ToastContext';
import useAuth from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import useRealtimeSocket from '../../hooks/useRealtimeSocket';
import api, { extractErrorMessage } from '../../services/api';
import {
  BOOKING_STATUS_LABELS,
  REPORT_REASON_LABELS,
} from '../../utils/constants';
import { formatDateVN, resolveAssetUrl } from '../../utils/dateHelpers';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const MyBookingsPage = () => {
  const { token, user } = useAuth();
  const { showToast } = useContext(ToastContext);

  const [roleTab, setRoleTab] = useState('renter'); // renter | owner
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState(false);

  // Modal states
  const [photoModal, setPhotoModal] = useState(null); // { bookingId, mode: 'handover' | 'return' }
  const [photoFiles, setPhotoFiles] = useState([]);
  const [reviewModal, setReviewModal] = useState(null); // booking
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reportModal, setReportModal] = useState(null); // booking
  const [reportReasonType, setReportReasonType] = useState('damage');
  const [reportReason, setReportReason] = useState('');
  const [reportFiles, setReportFiles] = useState([]);
  const [vietqrBooking, setVietqrBooking] = useState(null);
  const [contractBooking, setContractBooking] = useState(null);
  const [chatBooking, setChatBooking] = useState(null);

  const { data, loading, error, refetch } = useFetch(
    async (signal) => {
      const params = {
        type: roleTab,
        page,
        limit: 10,
      };
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/bookings', { params, signal });
      return res.data.data;
    },
    [token, roleTab, statusFilter, page]
  );

  const handleRealtimeBookingUpdate = useCallback(
    (evt) => {
      if (evt?.message) {
        showToast(evt.message, 'info');
      }
      refetch();
    },
    [showToast, refetch]
  );

  useRealtimeSocket({ onBookingUpdate: handleRealtimeBookingUpdate });

  const runSimpleAction = useCallback(
    async (bookingId, endpoint, bodyPayload = null) => {
      setActionLoading(true);
      try {
        const res = await api.patch(`/bookings/${bookingId}/${endpoint}`, bodyPayload || {});
        showToast(res.data.message || 'Cập nhật đơn thuê thành công', 'success');
        refetch();
      } catch (err) {
        showToast(extractErrorMessage(err, 'Thao tác thất bại'), 'error');
      } finally {
        setActionLoading(false);
      }
    },
    [showToast, refetch]
  );

  const handlePhotoSubmit = async (e) => {
    e.preventDefault();
    if (!photoModal) return;
    setActionLoading(true);
    try {
      const formData = new FormData();
      photoFiles.forEach((f) => formData.append('images', f));
      const res = await api.patch(
        `/bookings/${photoModal.bookingId}/${photoModal.mode}`,
        formData
      );
      showToast(res.data.message, 'success');
      setPhotoModal(null);
      setPhotoFiles([]);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xác nhận'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    if (reviewComment.trim().length < 5) {
      showToast('Nhận xét cần tối thiểu 5 ký tự', 'error');
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post('/reviews', {
        bookingId: reviewModal._id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      showToast(res.data.message || 'Đã gửi đánh giá', 'success');
      setReviewModal(null);
      setReviewComment('');
      setReviewRating(5);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể gửi đánh giá'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportModal) return;
    if (reportReason.trim().length < 10) {
      showToast('Vui lòng mô tả tranh chấp ít nhất 10 ký tự', 'error');
      return;
    }
    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('bookingId', reportModal._id);
      formData.append('reasonType', reportReasonType);
      formData.append('reason', reportReason.trim());
      reportFiles.forEach((f) => formData.append('evidence', f));

      const res = await api.post('/reports', formData);
      showToast(res.data.message, 'success');
      setReportModal(null);
      setReportReason('');
      setReportFiles([]);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể gửi báo cáo'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const bookings = data?.bookings || [];
  const currentUserId = user?._id || user?.id;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Quản lý đơn thuê
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Theo dõi yêu cầu thuê, duyệt lịch, bàn giao bằng ảnh, đánh giá và xử lý sự cố
          </p>
        </div>

        <div className="w-56">
          <Select
            id="booking-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'Tất cả trạng thái' },
              ...Object.entries(BOOKING_STATUS_LABELS).map(([k, v]) => ({
                value: k,
                label: v.label,
              })),
            ]}
          />
        </div>
      </div>

      <div className="mb-6 inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setRoleTab('renter');
            setPage(1);
          }}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            roleTab === 'renter'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          Món tôi đi thuê
        </button>
        <button
          type="button"
          onClick={() => {
            setRoleTab('owner');
            setPage(1);
          }}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            roleTab === 'owner'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          Món tôi cho thuê
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Đang tải lịch sử đơn thuê..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="Chưa có đơn thuê nào"
          description={
            roleTab === 'renter'
              ? 'Bạn chưa gửi yêu cầu thuê món đồ nào.'
              : 'Chưa có ai đặt thuê các món đồ của bạn.'
          }
          action={
            <Link to="/items">
              <Button>Khám phá đồ cho thuê</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const statusMeta =
              BOOKING_STATUS_LABELS[booking.status] || BOOKING_STATUS_LABELS.PENDING;
            const isRenter = (booking.renterId?._id || booking.renterId) === currentUserId;
            const isOwner = (booking.ownerId?._id || booking.ownerId) === currentUserId;
            const counterparty = isRenter ? booking.ownerId : booking.renterId;
            const item = booking.itemId;

            return (
              <article
                key={booking._id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="flex items-start gap-4">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                      {item?.images?.[0] && (
                        <img
                          src={resolveAssetUrl(item.images[0])}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {booking.depositPaid ? 'Đã thanh toán cọc' : 'Chưa thanh toán cọc'}
                        </span>
                      </div>

                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        <Link to={`/items/${item?._id}`} className="hover:text-emerald-600">
                          {item?.title || 'Món đồ'}
                        </Link>
                      </h2>

                      <p className="text-sm text-slate-600 tabular-nums dark:text-slate-300">
                        {formatDateVN(booking.startDate)} – {formatDateVN(booking.endDate)} ({booking.rentalDays} ngày)
                        {' · '}
                        Tổng:{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {formatCurrencyVND(booking.totalAmount)}
                        </strong>{' '}
                        (Cọc {formatCurrencyVND(booking.depositAmount)})
                      </p>

                      {counterparty && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {isRenter ? 'Chủ đồ:' : 'Người thuê:'}{' '}
                          <Link
                            to={`/users/${counterparty._id}`}
                            className="font-medium text-slate-700 hover:underline dark:text-slate-200"
                          >
                            {counterparty.name}
                          </Link>
                          {counterparty.phone ? ` · SĐT: ${counterparty.phone}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isRenter &&
                      ['PENDING', 'APPROVED'].includes(booking.status) &&
                      !booking.depositPaid && (
                        <Button
                          size="sm"
                          loading={actionLoading}
                          onClick={() => setVietqrBooking(booking)}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Thanh toán cọc VietQR
                        </Button>
                      )}

                    {isRenter && booking.status === 'PENDING' && (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={actionLoading}
                        onClick={() => runSimpleAction(booking._id, 'cancel', {})}
                      >
                        <X className="h-3.5 w-3.5" />
                        Hủy đơn
                      </Button>
                    )}

                    {isOwner && booking.status === 'PENDING' && (
                      <>
                        <Button
                          size="sm"
                          loading={actionLoading}
                          onClick={() => runSimpleAction(booking._id, 'approve')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Duyệt đơn
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={actionLoading}
                          onClick={() => runSimpleAction(booking._id, 'reject', {})}
                        >
                          <X className="h-3.5 w-3.5" />
                          Từ chối
                        </Button>
                      </>
                    )}

                    {booking.status === 'APPROVED' && booking.depositPaid && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setPhotoFiles([]);
                          setPhotoModal({ bookingId: booking._id, mode: 'handover' });
                        }}
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Xác nhận bàn giao
                      </Button>
                    )}

                    {['HANDED_OVER', 'RETURNED'].includes(booking.status) && (
                      <Button
                        size="sm"
                        disabled={
                          (isOwner && booking.ownerConfirmedReturn) ||
                          (isRenter && booking.renterConfirmedReturn)
                        }
                        onClick={() => {
                          setPhotoFiles([]);
                          setPhotoModal({ bookingId: booking._id, mode: 'return' });
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {(isOwner && booking.ownerConfirmedReturn) ||
                        (isRenter && booking.renterConfirmedReturn)
                          ? 'Đã xác nhận trả'
                          : 'Xác nhận trả đồ'}
                      </Button>
                    )}

                    {booking.status === 'COMPLETED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setReviewRating(5);
                          setReviewComment('');
                          setReviewModal(booking);
                        }}
                      >
                        <Star className="h-3.5 w-3.5" />
                        Đánh giá
                      </Button>
                    )}

                    {['APPROVED', 'HANDED_OVER', 'RETURNED'].includes(booking.status) && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setReportReasonType('damage');
                          setReportReason('');
                          setReportFiles([]);
                          setReportModal(booking);
                        }}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Báo tranh chấp
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setChatBooking(booking)}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Nhắn tin
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setContractBooking(booking)}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Hợp đồng điện tử
                    </Button>
                  </div>
                </div>

                {(booking.handoverImages?.length > 0 || booking.returnImages?.length > 0) && (
                  <div className="mt-4 flex flex-wrap gap-6 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {booking.handoverImages?.length > 0 && (
                      <div>
                        <p className="mb-1.5 font-medium">Ảnh lúc bàn giao:</p>
                        <div className="flex gap-2">
                          {booking.handoverImages.map((img) => (
                            <img
                              key={img}
                              src={resolveAssetUrl(img)}
                              alt="Ảnh bàn giao"
                              referrerPolicy="no-referrer"
                              className="h-12 w-12 rounded object-cover"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {booking.returnImages?.length > 0 && (
                      <div>
                        <p className="mb-1.5 font-medium">Ảnh lúc trả đồ:</p>
                        <div className="flex gap-2">
                          {booking.returnImages.map((img) => (
                            <img
                              key={img}
                              src={resolveAssetUrl(img)}
                              alt="Ảnh trả đồ"
                              referrerPolicy="no-referrer"
                              className="h-12 w-12 rounded object-cover"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        page={data?.pagination?.page || page}
        totalPages={data?.pagination?.totalPages || 1}
        onPageChange={(nextPage) => setPage(nextPage)}
      />

      <Modal
        isOpen={Boolean(photoModal)}
        onClose={() => setPhotoModal(null)}
        title={
          photoModal?.mode === 'handover'
            ? 'Xác nhận bàn giao đồ'
            : 'Xác nhận trả đồ'
        }
      >
        <form onSubmit={handlePhotoSubmit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Đính kèm ảnh tình trạng hiện tại của món đồ (tối đa 6 ảnh, ≤ 3MB/ảnh) để làm bằng chứng đối chiếu.
          </p>
          <div>
            <label
              htmlFor="booking-evidence-files"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Chọn ảnh tình trạng
            </label>
            <input
              id="booking-evidence-files"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setPhotoFiles(Array.from(e.target.files || []).slice(0, 6))}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-700 dark:text-slate-300"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setPhotoModal(null)}>
              Hủy
            </Button>
            <Button type="submit" loading={actionLoading}>
              Xác nhận
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title="Đánh giá giao dịch"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              Chọn số sao hài lòng
            </p>
            <RatingStars
              interactive
              rating={reviewRating}
              onChange={setReviewRating}
              size="lg"
            />
          </div>
          <Textarea
            id="review-comment"
            label="Nhận xét chi tiết"
            rows={4}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Chia sẻ trải nghiệm về chất lượng đồ và thái độ giao dịch..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewModal(null)}>
              Đóng
            </Button>
            <Button type="submit" loading={actionLoading}>
              Gửi đánh giá
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(reportModal)}
        onClose={() => setReportModal(null)}
        title="Báo cáo tranh chấp cho Admin"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <Select
            id="report-reason-type"
            label="Loại sự cố"
            value={reportReasonType}
            onChange={(e) => setReportReasonType(e.target.value)}
            options={Object.entries(REPORT_REASON_LABELS).map(([k, v]) => ({
              value: k,
              label: v,
            }))}
            required
          />
          <Textarea
            id="report-reason"
            label="Mô tả chi tiết vấn đề"
            rows={4}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Mô tả rõ thiệt hại, sai lệch hoặc vấn đề phát sinh..."
            required
          />
          <div>
            <label
              htmlFor="report-evidence"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Ảnh bằng chứng (tối đa 6 ảnh)
            </label>
            <input
              id="report-evidence"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setReportFiles(Array.from(e.target.files || []).slice(0, 6))}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-rose-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-rose-700 dark:text-slate-300"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReportModal(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="danger" loading={actionLoading}>
              Gửi tranh chấp
            </Button>
          </div>
        </form>
      </Modal>

      <VietQRModal
        isOpen={Boolean(vietqrBooking)}
        onClose={() => setVietqrBooking(null)}
        bookingId={vietqrBooking?._id}
        itemTitle={vietqrBooking?.itemId?.title}
        amount={vietqrBooking?.depositAmount || 0}
        loading={actionLoading}
        onConfirmPaid={async () => {
          if (!vietqrBooking) return;
          await runSimpleAction(vietqrBooking._id, 'pay-deposit');
          setVietqrBooking(null);
        }}
      />

      <RentalContractModal
        isOpen={Boolean(contractBooking)}
        onClose={() => setContractBooking(null)}
        booking={contractBooking}
      />

      <BookingChatDrawer
        isOpen={Boolean(chatBooking)}
        onClose={() => setChatBooking(null)}
        roomId={chatBooking ? `booking:${chatBooking._id}` : null}
        bookingId={chatBooking?._id}
        title={
          chatBooking?.itemId?.title
            ? `Trao đổi đơn: ${chatBooking.itemId.title}`
            : 'Trao đổi trực tiếp'
        }
      />
    </div>
  );
};

export default MyBookingsPage;
