import { Menu, Moon, Sun, X } from 'lucide-react';
import { useContext, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ThemeContext } from '../contexts/ThemeContext';
import useAuth from '../hooks/useAuth';
import Button from './Button';
import PWAInstallButton from './PWAInstallButton';

const navLinkClass = ({ isActive }) =>
  `nav-link-editorial text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
    isActive
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
  }`;

const Header = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md shadow-2xs dark:border-slate-800/80 dark:bg-slate-950/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        <Link
          to="/"
          className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 transition-colors hover:text-emerald-700 dark:text-white dark:hover:text-emerald-400"
        >
          P2P Rental
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-6 md:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            Trang chủ
          </NavLink>
          <NavLink to="/items" className={navLinkClass}>
            Khám phá đồ
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/my-items" className={navLinkClass}>
                Đồ của tôi
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                Đơn thuê
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin/dashboard" className={navLinkClass}>
              Quản trị
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <Link
                to={`/users/${user._id || user.id}`}
                className="max-w-32 truncate text-sm font-medium text-slate-700 hover:text-emerald-600 dark:text-slate-200"
              >
                {user.name}
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Đăng xuất
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:text-white"
              >
                Đăng nhập
              </Link>
              <Button size="sm" onClick={() => navigate('/register')}>
                Đăng ký
              </Button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-800 dark:text-slate-300 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Mở menu điều hướng"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 dark:border-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <nav aria-label="Menu di động" className="flex flex-col gap-3">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
              Trang chủ
            </NavLink>
            <NavLink to="/items" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
              Khám phá đồ
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/my-items"
                  className={navLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Đồ của tôi
                </NavLink>
                <NavLink
                  to="/bookings"
                  className={navLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Đơn thuê
                </NavLink>
                {isAdmin && (
                  <NavLink
                    to="/admin/dashboard"
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Quản trị Admin
                  </NavLink>
                )}
                <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {user?.name}
                  </span>
                  <Button variant="outline" size="sm" onClick={handleLogout}>
                    Đăng xuất
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                >
                  Đăng nhập
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/register');
                  }}
                >
                  Đăng ký
                </Button>
              </div>
            )}
            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
