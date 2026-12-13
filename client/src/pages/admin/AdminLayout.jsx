import { BarChart3, CheckSquare, ShieldAlert } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import HexBadge from '../../components/HexBadge';

const adminLinkClass = ({ isActive }) =>
  `flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
    isActive
      ? 'bg-[var(--esp)] text-[var(--gold)] shadow-sm'
      : 'text-[var(--keyInk)] hover:bg-[var(--disc)]'
  }`;

const AdminLayout = () => (
  <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <div className="flex flex-col gap-6 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-64">
        <div className="console-card sticky top-24 rounded-[26px] p-4">
          <div className="mb-3 flex items-center gap-2.5 px-1">
            <HexBadge className="h-9 w-8">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            </HexBadge>
            <div>
              <span className="console-pill px-2 py-0.5 text-[9px] uppercase">ADMIN</span>
              <p className="mt-0.5 text-xs font-extrabold uppercase tracking-wider console-muted">
                Khu vực quản trị
              </p>
            </div>
          </div>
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
              Tranh chấp &amp; Tài khoản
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
