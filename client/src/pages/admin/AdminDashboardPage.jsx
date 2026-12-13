import { BarChart3, CheckCircle2, Clock, ShieldAlert, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import HexBadge from '../../components/HexBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import RatingStars from '../../components/RatingStars';
import useAuth from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';
import { CATEGORY_LABELS } from '../../utils/constants';
import { formatCompactVND, formatCurrencyVND } from '../../utils/formatCurrency';

const AdminDashboardPage = () => {
  const { token } = useAuth();

  const { data, loading, error } = useFetch(
    async (signal) => {
      const res = await api.get('/admin/dashboard', { signal });
      return res.data.data;
    },
    [token]
  );

  if (loading) {
    return <LoadingSpinner label="Đang tổng hợp dữ liệu nền tảng..." />;
  }

  if (error) {
    return (
      <div className="console-card rounded-2xl border-rose-300 px-4 py-3 text-sm font-bold text-rose-700">
        {error}
      </div>
    );
  }

  const summary = data?.summary || {};
  const monthlyRevenue = data?.monthlyRevenue || [];
  const topItems = data?.topItems || [];
  const topOwners = data?.topOwners || [];
  const maxMonthlyRevenue = Math.max(
    1,
    ...monthlyRevenue.map((entry) => entry.platformRevenue || 0)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3.5">
        <HexBadge className="h-14 w-12">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </HexBadge>
        <div>
          <p className="console-pale text-xs font-black uppercase tracking-[0.18em]">
            CONSOLE · ANALYTICS
          </p>
          <h1 className="console-title font-display text-2xl font-black sm:text-3xl">
            Dashboard thống kê nền tảng
          </h1>
          <p className="console-sub mt-0.5 text-sm font-medium">
            Tổng hợp doanh thu hoa hồng 10%, đơn thuê theo tháng và top sản phẩm theo thời gian thực
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="console-card rounded-[24px] p-4 xl:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider console-muted">
              Hoa hồng (10%)
            </p>
            <HexBadge className="h-9 w-8">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            </HexBadge>
          </div>
          <p className="mt-2 font-display text-xl xl:text-[21px] font-black text-[var(--burnt)] tabular-nums whitespace-nowrap">
            {formatCurrencyVND(summary.totalPlatformRevenue || 0)}
          </p>
        </div>

        <div className="console-card rounded-[24px] p-4 xl:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider console-muted">
              Đơn hoàn tất
            </p>
            <HexBadge className="h-9 w-8">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            </HexBadge>
          </div>
          <p className="mt-2 font-display text-xl xl:text-[21px] font-black text-[var(--keyInk)] tabular-nums whitespace-nowrap">
            {summary.totalCompletedBookings || 0}
          </p>
        </div>

        <div className="console-card rounded-[24px] p-4 xl:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider console-muted">
              Món chờ duyệt
            </p>
            <HexBadge className="h-9 w-8">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            </HexBadge>
          </div>
          <p className="mt-2 font-display text-xl xl:text-[21px] font-black text-amber-700 tabular-nums whitespace-nowrap">
            {summary.pendingItemsCount || 0}
          </p>
        </div>

        <div className="console-card rounded-[24px] p-4 xl:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider console-muted">
              Tranh chấp mở
            </p>
            <HexBadge className="h-9 w-8">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            </HexBadge>
          </div>
          <p className="mt-2 font-display text-xl xl:text-[21px] font-black text-rose-600 tabular-nums whitespace-nowrap">
            {summary.openReportsCount || 0}
          </p>
        </div>
      </div>

      <section className="console-card rounded-[26px] p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-black text-[var(--keyInk)]">
            Doanh thu hoa hồng &amp; Số đơn theo tháng
          </h2>
          <span className="console-pill px-2.5 py-0.5 text-[11px] uppercase">10% FEE</span>
        </div>

        {monthlyRevenue.length === 0 ? (
          <p className="mt-4 text-sm font-medium console-muted">
            Chưa có dữ liệu đơn hoàn tất theo tháng.
          </p>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="console-subcard flex h-52 items-end gap-3 rounded-2xl p-4 pb-3">
              {monthlyRevenue.map((entry) => {
                const heightPct = Math.max(
                  12,
                  Math.round(((entry.platformRevenue || 0) / maxMonthlyRevenue) * 100)
                );
                return (
                  <div
                    key={entry.label}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-xs font-extrabold text-[var(--keyInk)] tabular-nums">
                      {formatCompactVND(entry.platformRevenue)}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-14 rounded-t-xl border-t-4 border-[var(--tip)] bg-[var(--esp)] shadow-sm transition-all hover:brightness-110"
                      title={`${entry.label}: ${formatCurrencyVND(entry.platformRevenue)} (${entry.bookingCount} đơn)`}
                    />
                    <span className="text-xs font-bold console-muted tabular-nums">
                      {entry.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-black/10 text-xs font-extrabold uppercase console-muted">
                    <th className="py-2.5 pr-4">Tháng</th>
                    <th className="py-2.5 px-4 text-right">Số đơn hoàn tất</th>
                    <th className="py-2.5 px-4 text-right">Tổng tiền thuê</th>
                    <th className="py-2.5 pl-4 text-right">Hoa hồng 10%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {monthlyRevenue.map((entry) => (
                    <tr key={entry.label}>
                      <td className="py-2.5 pr-4 font-bold tabular-nums">{entry.label}</td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{entry.bookingCount}</td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                        {formatCurrencyVND(entry.rentalVolume)}
                      </td>
                      <td className="py-2.5 pl-4 text-right font-black text-[var(--burnt)] tabular-nums">
                        {formatCurrencyVND(entry.platformRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="console-card rounded-[26px] p-6">
          <h2 className="font-display text-lg font-black text-[var(--keyInk)]">
            Top 5 món cho thuê nhiều nhất
          </h2>
          {topItems.length === 0 ? (
            <p className="mt-3 text-sm console-muted">Chưa có dữ liệu.</p>
          ) : (
            <ul className="mt-4 divide-y divide-black/10">
              {topItems.map((item) => (
                <li key={item.itemId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      to={`/items/${item.itemId}`}
                      className="block truncate text-sm font-extrabold text-[var(--keyInk)] hover:text-[var(--burnt)]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs font-medium console-muted">
                      {CATEGORY_LABELS[item.category] || 'Khác'} · {formatCurrencyVND(item.pricePerDay)}/ngày
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-black text-[var(--keyInk)] tabular-nums">
                      {item.bookingCount} lượt
                    </p>
                    <p className="text-xs font-extrabold text-[var(--burnt)] tabular-nums">
                      {formatCurrencyVND(item.totalRentalVolume)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="console-card rounded-[26px] p-6">
          <h2 className="font-display text-lg font-black text-[var(--keyInk)]">
            Top chủ đồ uy tín nhất
          </h2>
          {topOwners.length === 0 ? (
            <p className="mt-3 text-sm console-muted">Chưa có dữ liệu.</p>
          ) : (
            <ul className="mt-4 divide-y divide-black/10">
              {topOwners.map((owner) => (
                <li key={owner._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      to={`/users/${owner._id}`}
                      className="block truncate text-sm font-extrabold text-[var(--keyInk)] hover:text-[var(--burnt)]"
                    >
                      {owner.name}
                    </Link>
                    <p className="text-xs font-medium console-muted">
                      {owner.address || 'Thành viên'}
                    </p>
                  </div>
                  <RatingStars rating={owner.ratingAvg} count={owner.ratingCount} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
