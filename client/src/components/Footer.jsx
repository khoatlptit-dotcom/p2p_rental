import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="border-t border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">
    <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
      <div>
        <p className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
          P2P Rental
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Nền tảng kết nối cho thuê đồ dùng cá nhân theo ngày minh bạch và an toàn tại Việt Nam.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-400">
        <Link to="/items" className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400">
          Thuê đồ
        </Link>
        <Link to="/my-items/new" className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400">
          Cho thuê đồ
        </Link>
        <Link to="/bookings" className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400">
          Quản lý đơn
        </Link>
        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
        <span className="text-slate-500 dark:text-slate-400">© {new Date().getFullYear()} P2P Rental</span>
      </div>
    </div>
  </footer>
);

export default Footer;
