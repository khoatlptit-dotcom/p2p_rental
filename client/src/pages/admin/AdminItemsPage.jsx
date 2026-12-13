import { Check, CheckSquare, X } from 'lucide-react';
import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import HexBadge from '../../components/HexBadge';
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
      <div className="flex items-center gap-3.5">
        <HexBadge className="h-14 w-12">
          <CheckSquare className="h-5 w-5" aria-hidden="true" />
        </HexBadge>
        <div>
          <p className="console-pale text-xs font-black uppercase tracking-[0.18em]">
            MODERATION · ITEMS
          </p>
          <h1 className="console-title font-display text-2xl font-black sm:text-3xl">
            Kiểm duyệt món đồ mới
          </h1>
          <p className="console-sub mt-0.5 text-sm font-medium">
            Duyệt món hợp lệ lên sàn hoặc từ chối kèm lý do cho chủ đồ chỉnh sửa
          </p>
        </div>
      </div>

      <div className="console-card grid grid-cols-1 gap-4 rounded-[24px] p-5 sm:grid-cols-2">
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
        <div className="console-card rounded-2xl border-rose-300 px-4 py-3 text-sm font-bold text-rose-700">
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
                className="console-card flex flex-col justify-between gap-4 rounded-[24px] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-[var(--disc)] shadow-xs">
                    {item.images?.[0] && (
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
                      <span className="console-pill px-2 py-0.5 text-[10px] uppercase">
                        {CATEGORY_LABELS[item.category] || 'Khác'}
                      </span>
                      <span className="text-xs font-semibold console-muted">
                        {item.location}
                      </span>
                    </div>
                    <h2 className="font-display text-base font-black text-[var(--keyInk)]">
                      <Link to={`/items/${item._id}`} className="hover:text-[var(--burnt)]">
                        {item.title}
                      </Link>
                    </h2>
                    <p className="text-xs font-medium console-muted tabular-nums">
                      Chủ đồ: <strong className="text-[var(--keyInk)]">{item.ownerId?.name}</strong> ({item.ownerId?.email}) ·{' '}
                      <strong className="text-[var(--burnt)]">{formatCurrencyVND(item.pricePerDay)}/ngày</strong> · Cọc{' '}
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
          <p className="text-sm font-medium console-muted">
            Món đồ: <strong className="font-black text-[var(--keyInk)]">{rejectModalItem?.title}</strong>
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
            <Button variant="secondary" onClick={() => setRejectModalItem(null)}>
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
