import { Lock, ShieldAlert, ShieldCheck, Sparkles, Unlock } from 'lucide-react';
import { useContext, useState } from 'react';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import HexBadge from '../../components/HexBadge';
import Input from '../../components/Input';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Textarea from '../../components/Textarea';
import { ToastContext } from '../../contexts/ToastContext';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import api, { extractErrorMessage } from '../../services/api';
import {
  REPORT_REASON_LABELS,
  RESOLUTION_ACTION_LABELS,
} from '../../utils/constants';
import { formatDateVN, resolveAssetUrl } from '../../utils/dateHelpers';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const AdminReportsPage = () => {
  const { token } = useAuth();
  const { showToast } = useContext(ToastContext);

  const [activeTab, setActiveTab] = useState('reports');
  const [reportStatus, setReportStatus] = useState('open');
  const [resolveModalReport, setResolveModalReport] = useState(null);
  const [resolutionAction, setResolutionAction] = useState('refund_deposit');
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aiAnalyzingId, setAiAnalyzingId] = useState(null);
  const [aiAnalyses, setAiAnalyses] = useState({});

  const [userSearch, setUserSearch] = useState('');
  const debouncedUserSearch = useDebounce(userSearch, 400);

  const {
    data: reportsData,
    loading: reportsLoading,
    refetch: refetchReports,
  } = useFetch(
    async (signal) => {
      const params = {};
      if (reportStatus) params.status = reportStatus;
      const res = await api.get('/admin/reports', { params, signal });
      return res.data.data;
    },
    [token, reportStatus]
  );

  const {
    data: usersData,
    loading: usersLoading,
    refetch: refetchUsers,
  } = useFetch(
    async (signal) => {
      const params = {};
      if (debouncedUserSearch.trim()) params.q = debouncedUserSearch.trim();
      const res = await api.get('/admin/users', { params, signal });
      return res.data.data;
    },
    [token, debouncedUserSearch]
  );

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolveModalReport) return;
    if (adminNote.trim().length < 5) {
      showToast('Vui lòng nhập ghi chú kết luận tối thiểu 5 ký tự', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.patch(`/admin/reports/${resolveModalReport._id}/resolve`, {
        resolutionAction,
        adminNote: adminNote.trim(),
      });
      showToast(res.data.message, 'success');
      setResolveModalReport(null);
      setAdminNote('');
      refetchReports();
      refetchUsers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xử lý tranh chấp'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLock = async (targetUser) => {
    setSubmitting(true);
    try {
      const res = await api.patch(`/admin/users/${targetUser._id}/lock`, {
        isLocked: !targetUser.isLocked,
      });
      showToast(res.data.message, 'success');
      refetchUsers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể cập nhật trạng thái tài khoản'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzeDispute = async (report) => {
    setAiAnalyzingId(report._id);
    try {
      const res = await api.post('/ai/analyze-dispute', { reportId: report._id });
      const analysis = res.data?.data?.analysis;
      if (analysis) {
        setAiAnalyses((prev) => ({ ...prev, [report._id]: analysis }));
        showToast('Gemini AI đã phân tích xong hồ sơ tranh chấp', 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể phân tích tranh chấp bằng Gemini AI'), 'error');
    } finally {
      setAiAnalyzingId(null);
    }
  };

  const applyAiSuggestion = (report) => {
    const analysis = aiAnalyses[report._id];
    if (!analysis) return;
    setResolutionAction(analysis.recommendedAction || 'refund_deposit');
    setAdminNote(analysis.suggestedAdminNote || '');
    setResolveModalReport(report);
  };

  const reports = reportsData?.reports || [];
  const users = usersData?.users || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3.5">
        <HexBadge className="h-14 w-12">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </HexBadge>
        <div>
          <p className="console-pale text-xs font-black uppercase tracking-[0.18em]">
            DISPUTES &amp; USERS
          </p>
          <h1 className="console-title font-display text-2xl font-black sm:text-3xl">
            Xử lý tranh chấp &amp; Quản lý tài khoản
          </h1>
          <p className="console-sub mt-0.5 text-sm font-medium">
            Phân xử khiếu nại hoàn cọc/phạt cọc và khóa các tài khoản vi phạm chính sách
          </p>
        </div>
      </div>

      <div className="console-seg">
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 text-sm cursor-pointer ${
            activeTab === 'reports'
              ? 'console-seg-btn console-seg-btn-active'
              : 'console-seg-btn'
          }`}
        >
          Khiếu nại tranh chấp
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 text-sm cursor-pointer ${
            activeTab === 'users'
              ? 'console-seg-btn console-seg-btn-active'
              : 'console-seg-btn'
          }`}
        >
          Quản lý tài khoản
        </button>
      </div>

      {activeTab === 'reports' ? (
        <div className="space-y-4">
          <div className="w-60">
            <Select
              id="admin-report-status"
              value={reportStatus}
              onChange={(e) => setReportStatus(e.target.value)}
              options={[
                { value: 'open', label: 'Đang chờ xử lý (Open)' },
                { value: 'resolved', label: 'Đã xử lý (Resolved)' },
                { value: '', label: 'Tất cả báo cáo' },
              ]}
            />
          </div>

          {reportsLoading ? (
            <LoadingSpinner label="Đang tải danh sách tranh chấp..." />
          ) : reports.length === 0 ? (
            <EmptyState
              title="Không có báo cáo tranh chấp"
              description="Hiện không có khiếu nại nào ở trạng thái đã chọn."
            />
          ) : (
            <div className="space-y-4">
              {reports.map((rep) => (
                <article
                  key={rep._id}
                  className="console-card rounded-[24px] p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={rep.status === 'open' ? 'Chờ xử lý' : 'Đã xử lý'}
                          tone={rep.status === 'open' ? 'danger' : 'success'}
                        />
                        <span className="console-pill px-2.5 py-0.5 text-[11px]">
                          {REPORT_REASON_LABELS[rep.reasonType] || rep.reasonType}
                        </span>
                        <span className="text-xs font-semibold console-muted tabular-nums">
                          {formatDateVN(rep.createdAt)}
                        </span>
                      </div>

                      <h2 className="font-display text-base font-black text-[var(--keyInk)]">
                        {rep.bookingId?.itemId?.title || 'Đơn thuê liên quan'}
                      </h2>

                      <p className="text-xs font-medium console-muted">
                        Người báo cáo: <strong className="text-[var(--keyInk)]">{rep.reporterId?.name}</strong> · Đối tượng:{' '}
                        <strong className="text-[var(--keyInk)]">{rep.reportedUserId?.name}</strong> · Tiền cọc:{' '}
                        <strong className="text-[var(--burnt)] tabular-nums">
                          {formatCurrencyVND(rep.bookingId?.depositAmount || 0)}
                        </strong>
                      </p>

                      <p className="text-sm font-medium text-[var(--keyInk)]/90">{rep.reason}</p>

                      {rep.evidence?.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {rep.evidence.map((img) => (
                            <img
                              key={img}
                              src={resolveAssetUrl(img)}
                              alt="Ảnh bằng chứng"
                              referrerPolicy="no-referrer"
                              className="h-14 w-14 rounded-xl border-2 border-white object-cover shadow-2xs"
                            />
                          ))}
                        </div>
                      )}

                      {rep.status === 'resolved' && (
                        <div className="console-subcard rounded-2xl p-3 text-xs font-medium text-[var(--keyInk)]">
                          <strong>Kết luận:</strong>{' '}
                          {RESOLUTION_ACTION_LABELS[rep.resolutionAction]} — {rep.adminNote}
                        </div>
                      )}

                      {aiAnalyses[rep._id] && (
                        <div className="console-subcard mt-3 rounded-2xl p-4 text-xs text-[var(--keyInk)]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-extrabold text-[var(--keyInk)]">
                              <Sparkles className="h-3.5 w-3.5 text-[var(--burnt)]" aria-hidden="true" />
                              Gợi ý phân xử từ Gemini AI (Độ tin cậy: {aiAnalyses[rep._id].confidence})
                            </span>
                            <span className="console-pill px-2.5 py-0.5 text-[11px]">
                              {RESOLUTION_ACTION_LABELS[aiAnalyses[rep._id].recommendedAction] || aiAnalyses[rep._id].recommendedAction}
                            </span>
                          </div>
                          <p className="mt-1.5 font-bold">{aiAnalyses[rep._id].summary}</p>
                          <p className="mt-1 console-muted">
                            {aiAnalyses[rep._id].reasoning}
                          </p>
                          {rep.status === 'open' && (
                            <div className="mt-2.5">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => applyAiSuggestion(rep)}
                              >
                                Áp dụng gợi ý vào quyết định xử lý
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {rep.status === 'open' && (
                      <div className="flex flex-col gap-2 shrink-0 sm:items-end">
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={aiAnalyzingId === rep._id}
                          onClick={() => handleAnalyzeDispute(rep)}
                        >
                          <Sparkles className="h-4 w-4 text-[var(--burnt)]" />
                          AI Phân tích tranh chấp (Gemini)
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            setResolutionAction('refund_deposit');
                            setAdminNote('');
                            setResolveModalReport(rep);
                          }}
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Xử lý tranh chấp
                        </Button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-w-sm">
            <Input
              id="admin-user-search"
              label="Tìm thành viên theo tên hoặc email"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="user1@demo.com..."
            />
          </div>

          {usersLoading ? (
            <LoadingSpinner label="Đang tải danh sách thành viên..." />
          ) : (
            <div className="console-card overflow-x-auto rounded-[24px]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-black/10 text-xs font-extrabold uppercase console-muted">
                    <th className="px-4 py-3">Thành viên</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Uy tín</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-[var(--keyInk)]">{u.name}</p>
                        <p className="text-xs font-medium console-muted">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-extrabold uppercase console-muted">
                        {u.role}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold tabular-nums">
                        {Number(u.ratingAvg || 0).toFixed(1)} ({u.ratingCount || 0})
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={u.isLocked ? 'Đã khóa' : 'Hoạt động'}
                          tone={u.isLocked ? 'danger' : 'success'}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.role !== 'admin' && (
                          <Button
                            variant={u.isLocked ? 'secondary' : 'danger'}
                            size="sm"
                            loading={submitting}
                            onClick={() => handleToggleLock(u)}
                          >
                            {u.isLocked ? (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                Mở khóa
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                Khóa
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(resolveModalReport)}
        onClose={() => setResolveModalReport(null)}
        title="Quyết định xử lý tranh chấp"
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          <Select
            id="resolve-action"
            label="Phương án phân xử"
            value={resolutionAction}
            onChange={(e) => setResolutionAction(e.target.value)}
            options={[
              { value: 'refund_deposit', label: 'Hoàn tiền cọc cho người thuê' },
              { value: 'forfeit_deposit', label: 'Phạt cọc bồi thường cho chủ đồ' },
              { value: 'lock_user', label: 'Khóa tài khoản vi phạm & hoàn cọc' },
            ]}
            required
          />
          <Textarea
            id="resolve-admin-note"
            label="Ghi chú kết luận"
            rows={4}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Nêu rõ căn cứ xử lý từ ảnh bàn giao/trả đồ..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResolveModalReport(null)}>
              Hủy
            </Button>
            <Button type="submit" loading={submitting}>
              Hoàn tất xử lý
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminReportsPage;
