import { Edit3, EyeOff, Package, Plus, Send, Trash2 } from 'lucide-react';
import { useCallback, useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import HexBadge from '../../components/HexBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { ToastContext } from '../../contexts/ToastContext';
import useAuth from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import api, { extractErrorMessage } from '../../services/api';
import { CATEGORY_LABELS, ITEM_STATUS_LABELS } from '../../utils/constants';
import { resolveAssetUrl } from '../../utils/dateHelpers';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'approved', label: 'Đang cho thuê' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'draft', label: 'Bản nháp' },
  { value: 'hidden', label: 'Tạm ẩn' },
  { value: 'rejected', label: 'Bị từ chối' },
];

const MyItemsPage = () => {
  const { token } = useAuth();
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState('');

  const { data, loading, error, refetch } = useFetch(
    async (signal) => {
      const params = statusFilter ? { status: statusFilter } : {};
      const res = await api.get('/items/my-items', { params, signal });
      return res.data.data;
    },
    [token, statusFilter]
  );

  const handleStatusChange = useCallback(
    async (itemId, nextStatus) => {
      setActionLoadingId(itemId);
      try {
        const res = await api.patch(`/items/${itemId}/status`, { status: nextStatus });
        showToast(res.data.message || 'Đã cập nhật trạng thái', 'success');
        refetch();
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setActionLoadingId('');
      }
    },
    [showToast, refetch]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionLoadingId(deleteTarget._id);
    try {
      await api.delete(`/items/${deleteTarget._id}`);
      showToast('Đã xóa món đồ', 'success');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setActionLoadingId('');
    }
  };

  const items = data?.items || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <HexBadge className="h-14 w-12">
            <Package className="h-5 w-5" aria-hidden="true" />
          </HexBadge>
          <div>
            <p className="console-pale text-xs font-black uppercase tracking-[0.18em]">
              GARAGE · INVENTORY
            </p>
            <h1 className="console-title font-display text-2xl font-black sm:text-3xl">
              Đồ của tôi
            </h1>
            <p className="console-sub mt-0.5 text-sm font-medium">
              Quản lý danh sách thiết bị đang đăng, chỉnh sửa giá, ảnh và trạng thái hiển thị
            </p>
          </div>
        </div>
        <Button onClick={() => navigate('/my-items/new')}>
          <Plus className="h-4 w-4" />
          Đăng món mới
        </Button>
      </div>

      <div className="console-seg mb-6 flex-wrap rounded-2xl sm:rounded-full">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`px-3.5 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
              statusFilter === tab.value
                ? 'console-seg-btn console-seg-btn-active'
                : 'console-seg-btn'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="console-card mb-6 rounded-2xl border-rose-300 px-4 py-3 text-sm font-bold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách đồ của bạn..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="Bạn chưa có món đồ nào"
          description="Đăng thiết bị ít dùng để kiếm thêm thu nhập thụ động mỗi ngày."
          action={
            <Button onClick={() => navigate('/my-items/new')}>
              <Plus className="h-4 w-4" />
              Đăng món đầu tiên
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const statusMeta = ITEM_STATUS_LABELS[item.status] || ITEM_STATUS_LABELS.pending;
            const thumb = item.images?.[0] ? resolveAssetUrl(item.images[0]) : '';

            return (
              <article
                key={item._id}
                className="console-card flex flex-col justify-between gap-4 rounded-[24px] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-[var(--disc)] shadow-xs">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold console-muted">
                        Không ảnh
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                      <span className="console-pill px-2.5 py-0.5 text-[10px] uppercase">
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
                    <p className="text-sm font-medium console-muted tabular-nums">
                      <strong className="font-black text-[var(--burnt)]">
                        {formatCurrencyVND(item.pricePerDay)}
                      </strong>
                      /ngày · Cọc {formatCurrencyVND(item.depositAmount)} · {item.rentCount || 0} lượt thuê
                    </p>
                    {item.status === 'rejected' && item.adminNote && (
                      <p className="text-xs font-bold text-rose-600">
                        Lý do từ chối: {item.adminNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/my-items/${item._id}/edit`)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Sửa
                  </Button>

                  {item.status === 'approved' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={actionLoadingId === item._id}
                      onClick={() => handleStatusChange(item._id, 'hidden')}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Tạm ẩn
                    </Button>
                  )}

                  {(item.status === 'draft' || item.status === 'hidden') && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={actionLoadingId === item._id}
                      onClick={() => handleStatusChange(item._id, 'pending')}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Gửi duyệt
                    </Button>
                  )}

                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Xác nhận xóa món đồ"
      >
        <p className="text-sm font-medium console-muted">
          Bạn có chắc chắn muốn xóa{' '}
          <strong className="font-black text-[var(--keyInk)]">{deleteTarget?.title}</strong>? Hành động này không thể hoàn tác.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Hủy
          </Button>
          <Button
            variant="danger"
            loading={actionLoadingId === deleteTarget?._id}
            onClick={handleConfirmDelete}
          >
            Xác nhận xóa
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default MyItemsPage;
