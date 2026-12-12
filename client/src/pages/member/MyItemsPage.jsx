import { Edit3, EyeOff, Plus, Send, Trash2 } from 'lucide-react';
import { useCallback, useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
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
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Đồ của tôi
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Quản lý danh sách thiết bị đang đăng, chỉnh sửa giá, ảnh và trạng thái hiển thị
          </p>
        </div>
        <Button onClick={() => navigate('/my-items/new')}>
          <Plus className="h-4 w-4" />
          Đăng món mới
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === tab.value
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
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
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                        Không ảnh
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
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
                    <p className="text-sm text-slate-600 tabular-nums dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">
                        {formatCurrencyVND(item.pricePerDay)}
                      </strong>
                      /ngày · Cọc {formatCurrencyVND(item.depositAmount)} · {item.rentCount || 0} lượt thuê
                    </p>
                    {item.status === 'rejected' && item.adminNote && (
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        Lý do từ chối: {item.adminNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/my-items/${item._id}/edit`)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Sửa
                  </Button>

                  {item.status === 'approved' && (
                    <Button
                      variant="outline"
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
                      variant="outline"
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
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Bạn có chắc chắn muốn xóa{' '}
          <strong className="text-slate-900 dark:text-white">{deleteTarget?.title}</strong>? Hành động này không thể hoàn tác.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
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
