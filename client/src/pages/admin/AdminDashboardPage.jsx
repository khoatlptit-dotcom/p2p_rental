import { Link } from 'react-router-dom';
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
      <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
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
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Dashboard thống kê nền tảng
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Tổng hợp doanh thu hoa hồng 10%, đơn thuê theo tháng và top sản phẩm theo thời gian thực trên nền tảng đám mây P2P Rental
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Doanh thu hoa hồng (10%)
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatCurrencyVND(summary.totalPlatformRevenue || 0)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đơn thuê hoàn tất
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {summary.totalCompletedBookings || 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Món đồ chờ duyệt
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-amber-600 tabular-nums dark:text-amber-400">
            {summary.pendingItemsCount || 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tranh chấp đang mở
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
            {summary.openReportsCount || 0}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Doanh thu hoa hồng & Số đơn theo tháng
        </h2>
        {monthlyRevenue.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Chưa có dữ liệu đơn hoàn tất theo tháng.
          </p>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="flex h-48 items-end gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              {monthlyRevenue.map((entry) => {
                const heightPct = Math.max(
                  10,
                  Math.round(((entry.platformRevenue || 0) / maxMonthlyRevenue) * 100)
                );
                return (
                  <div
                    key={entry.label}
                    className="flex flex-1 flex-col items-center justify-end gap-2 h-full"
                  >
                    <span className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                      {formatCompactVND(entry.platformRevenue)}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-14 rounded-t-md bg-emerald-600 transition-all dark:bg-emerald-500"
                      title={`${entry.label}: ${formatCurrencyVND(entry.platformRevenue)} (${entry.bookingCount} đơn)`}
                    />
                    <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {entry.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Tháng</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Số đơn hoàn tất</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Tổng tiền thuê</th>
                    <th className="py-2.5 pl-4 text-right font-semibold">Hoa hồng 10%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {monthlyRevenue.map((entry) => (
                    <tr key={entry.label}>
                      <td className="py-2.5 pr-4 font-medium tabular-nums">{entry.label}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{entry.bookingCount}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">
                        {formatCurrencyVND(entry.rentalVolume)}
                      </td>
                      <td className="py-2.5 pl-4 text-right font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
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
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Top 5 món cho thuê nhiều nhất
          </h2>
          {topItems.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Chưa có dữ liệu.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {topItems.map((item) => (
                <li key={item.itemId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      to={`/items/${item.itemId}`}
                      className="block truncate text-sm font-semibold text-slate-900 hover:text-emerald-600 dark:text-white"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {CATEGORY_LABELS[item.category] || 'Khác'} · {formatCurrencyVND(item.pricePerDay)}/ngày
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                      {item.bookingCount} lượt
                    </p>
                    <p className="text-xs text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatCurrencyVND(item.totalRentalVolume)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Top chủ đồ uy tín nhất
          </h2>
          {topOwners.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Chưa có dữ liệu.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {topOwners.map((owner) => (
                <li key={owner._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      to={`/users/${owner._id}`}
                      className="block truncate text-sm font-semibold text-slate-900 hover:text-emerald-600 dark:text-white"
                    >
                      {owner.name}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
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
