import { Link } from 'react-router-dom';
import HexBadge from './HexBadge';

const Footer = () => (
  <footer className="mt-12 border-t border-white/40 bg-[color-mix(in_srgb,var(--bgDeep)_22%,transparent)] backdrop-blur-md">
    <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
      <div className="flex items-center gap-3">
        <HexBadge className="h-10 w-9">
          <span className="text-[10px] font-black tracking-tight">P2P</span>
        </HexBadge>
        <div>
          <p className="font-display text-base font-black tracking-tight text-[var(--ink)]">
            P2P Rental
          </p>
          <p className="mt-0.5 text-xs font-medium text-[var(--sub)]">
            Nền tảng cho thuê đồ cá nhân theo ngày minh bạch &amp; bảo vệ tiền cọc tại Việt Nam.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
        <Link
          to="/items"
          className="console-topnav-glass rounded-full px-3.5 py-1.5 text-[var(--ink)] transition-colors hover:bg-white/80 hover:text-[var(--keyInk)]"
        >
          Thuê đồ
        </Link>
        <Link
          to="/my-items/new"
          className="console-topnav-glass rounded-full px-3.5 py-1.5 text-[var(--ink)] transition-colors hover:bg-white/80 hover:text-[var(--keyInk)]"
        >
          Cho thuê đồ
        </Link>
        <Link
          to="/bookings"
          className="console-topnav-glass rounded-full px-3.5 py-1.5 text-[var(--ink)] transition-colors hover:bg-white/80 hover:text-[var(--keyInk)]"
        >
          Quản lý đơn
        </Link>
        <span className="console-pill px-3 py-1.5 text-[11px]">
          © {new Date().getFullYear()} P2P Rental
        </span>
      </div>
    </div>
  </footer>
);

export default Footer;
