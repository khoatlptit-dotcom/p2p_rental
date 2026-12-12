import { Check, X } from 'lucide-react';
import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Textarea from '../../components/Textarea';
import { ToastContext } from '../../contexts/ToastContext';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import api, { extractErrorMessage } from '../../services/api';
import { CATEGORY_LABELS, ITEM_STATUS_LABELS } from '../../utils/constants';
import { resolveAssetUrl } from '../../utils/dateHelpers';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const AdminItemsPage = () => {
  const { token } = useAuth();
  const { showToast } = useContext(ToastContext);

  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchInput, setSearchInput] = useState('');
  const debouncedQuery = useDebounce(searchInput, 400);
  const [page, setPage] = useState(1);

  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, refetch } = useFetch(
    async (signal) => {
      const params = {
        page,
        limit: 12,
      };
      if (statusFilter) params.status = statusFilter;
      if (debouncedQuery.trim()) params.q = debouncedQuery.trim();

      const res = await api.get('/admin/items', { params, signal });
      return res.data.data;
    },
    [token, statusFilter, debouncedQuery, page]
  );

  const handleDecision = async (itemId, decision, adminNote = '') => {
    setSubmitting(true);
    try {
      const res = await api.patch(`/admin/items/${itemId}/review`, {
        decision,
        adminNote,
      });
      showToast(res.data.message, 'success');
      setRejectModalItem(null);
      setRejectReason('');
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Thao tác duyệt thất bại'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Kiểm duyệt món đồ mới
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Duyệt món hợp lệ lên sàn hoặc từ chối kèm lý do cho chủ đồ chỉnh sửa
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
        <Input
          id="admin-item-search"
          label="Tìm theo tên món"
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setPage(1);
          }}
          placeholder="Nhập từ khóa..."
        />
        <Select
          id="admin-item-status"
          label="Lọc theo trạng thái"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: 'pending', label: 'Chờ duyệt (Pending)' },
            { value: 'approved', label: 'Đã duyệt (Approved)' },
            { value: 'rejected', label: 'Bị từ chối (Rejected)' },
            { value: '', label: 'Tất cả trạng thái' },
          ]}
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách kiểm duyệt..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="Không có món đồ nào cần xử lý"
          description="Thử chọn bộ lọc trạng thái khác để xem toàn bộ danh sách."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const statusMeta = ITEM_STATUS_LABELS[item.status] || ITEM_STATUS_LABELS.pending;
            return (
              <article
                key={item._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    {item.images?.[0] && (
                      <img
                        src={resolveAssetUrl(item.images[0])}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {CATEGORY_LABELS[item.category] || 'Khác'} · {item.location}
                      </span>
                    </div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      <Link to={`/items/${item._id}`} className="hover:text-emerald-600">
                        {item.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      Chủ đồ: <strong>{item.ownerId?.name}</strong> ({item.ownerId?.email}) ·{' '}
                      {formatCurrencyVND(item.pricePerDay)}/ngày · Cọc{' '}
                      {formatCurrencyVND(item.depositAmount)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.status !== 'approved' && (
                    <Button
                      size="sm"
                      loading={submitting}
                      onClick={() => handleDecision(item._id, 'approved')}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Duyệt
                    </Button>
                  )}
                  {item.status !== 'rejected' && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setRejectReason('');
                        setRejectModalItem(item);
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                      Từ chối
                    </Button>
                  )}
                </div>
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
        isOpen={Boolean(rejectModalItem)}
        onClose={() => setRejectModalItem(null)}
        title="Từ chối duyệt món đồ"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleDecision(rejectModalItem._id, 'rejected', rejectReason.trim());
          }}
          className="space-y-4"
        >
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Món đồ: <strong className="text-slate-900 dark:text-white">{rejectModalItem?.title}</strong>
          </p>
          <Textarea
            id="reject-admin-note"
            label="Lý do từ chối (gửi cho chủ đồ)"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Ví dụ: Ảnh chụp sản phẩm bị mờ hoặc mô tả thiếu thông tin phụ kiện..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectModalItem(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="danger" loading={submitting}>
              Xác nhận từ chối
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminItemsPage;
