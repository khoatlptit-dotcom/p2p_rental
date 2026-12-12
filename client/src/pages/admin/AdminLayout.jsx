import { BarChart3, CheckSquare, ShieldAlert } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';

const adminLinkClass = ({ isActive }) =>
  `flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
    isActive
      ? 'bg-emerald-600 text-white'
      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`;

const AdminLayout = () => (
  <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <div className="flex flex-col gap-6 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-60">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <p className="mb-2 px-3 pt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Khu vực quản trị
          </p>
          <nav aria-label="Điều hướng Admin" className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
            <NavLink to="/admin/dashboard" className={adminLinkClass}>
              <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Thống kê doanh thu
            </NavLink>
            <NavLink to="/admin/items" className={adminLinkClass}>
              <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
              Kiểm duyệt món đồ
            </NavLink>
            <NavLink to="/admin/reports" className={adminLinkClass}>
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Tranh chấp & Tài khoản
            </NavLink>
          </nav>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  </div>
);

export default AdminLayout;
