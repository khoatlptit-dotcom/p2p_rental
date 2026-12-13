import { ChevronDown, Menu, Palette, X } from 'lucide-react';
import { useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ThemeContext } from '../contexts/ThemeContext';
import { CONSOLE_THEMES, SHOWCASE_ITEMS } from '../data/arcadeShowcaseData';
import useAuth from '../hooks/useAuth';
import Button from './Button';
import HexBadge from './HexBadge';
import PWAInstallButton from './PWAInstallButton';

const pillNavClass = ({ isActive }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-bold whitespace-nowrap shrink-0 transition-all duration-150 ${
    isActive
      ? 'bg-[var(--esp)] text-[var(--gold)] shadow-sm'
      : 'text-[var(--ink)]/90 hover:bg-white/75 hover:text-[var(--keyInk)]'
  }`;

const drawerNavClass = ({ isActive }) =>
  `rounded-xl px-3.5 py-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
    isActive
      ? 'bg-[var(--esp)] text-[var(--gold)]'
      : 'text-[var(--keyInk)] hover:bg-[var(--disc)]'
  }`;

const Header = () => {
  const { consoleIndex, activePalette, activeTheme, setConsoleThemeIndex } = useContext(ThemeContext);
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!themeMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [themeMenuOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="liquid-glass-nav sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="group flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <HexBadge className="h-10 w-9 transition-transform duration-200 group-hover:scale-105">
            <span className="text-[11px] font-black tracking-tight">P2P</span>
          </HexBadge>
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-black tracking-tight text-[var(--ink)]">
              P2P Rental
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--sub)]">
              {activePalette?.colourway || 'Ember'} UI
            </span>
          </div>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="console-topnav-glass hidden items-center gap-1 rounded-full p-1 md:flex"
        >
          <NavLink to="/" end className={pillNavClass}>
            Trang chủ
          </NavLink>
          <NavLink to="/items" className={pillNavClass}>
            Khám phá đồ
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/my-items" className={pillNavClass}>
                Đồ của tôi
              </NavLink>
              <NavLink to="/bookings" className={pillNavClass}>
                Đơn thuê
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin/dashboard" className={pillNavClass}>
              Quản trị
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex shrink-0">
          <PWAInstallButton />

          <div ref={themeMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              aria-expanded={themeMenuOpen}
              aria-label="Chọn bảng màu giao diện"
              className="console-btn-outline inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${activeTheme?.bgA || '#EC8961'}, ${activeTheme?.tip || '#FF8A3C'})`,
                }}
                aria-hidden="true"
              />
              <span>{activePalette?.themeKey || 'Ember'}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
            </button>

            {themeMenuOpen && (
              <div className="console-card absolute right-0 mt-2.5 w-72 rounded-2xl p-3 z-50">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] console-muted">
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    12 Bảng màu Console
                  </span>
                  <span className="text-[11px] font-bold console-accent">
                    {consoleIndex + 1}/12
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SHOWCASE_ITEMS.map((item, idx) => {
                    const selected = idx === consoleIndex;
                    const itemTheme = CONSOLE_THEMES[item.themeKey] || CONSOLE_THEMES.Ember;
                    return (
                      <button
                        key={item.colourway}
                        type="button"
                        onClick={() => {
                          setConsoleThemeIndex(idx);
                          setThemeMenuOpen(false);
                        }}
                        className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'bg-[var(--esp)] text-[var(--gold)] shadow-sm'
                            : 'bg-[var(--disc)]/70 text-[var(--keyInk)] hover:bg-[var(--disc)]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/15 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${itemTheme.bgA}, ${itemTheme.tip})`,
                          }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.themeKey}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to={`/users/${user._id || user.id}`}
                className="console-topnav-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] transition-colors hover:bg-white/75 hover:text-[var(--keyInk)]"
              >
                <span className="console-pill px-1.5 py-0.5 text-[9px] uppercase">GOLD</span>
                <span className="max-w-28 truncate">{user.name}</span>
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Đăng xuất
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-full px-3.5 py-1.5 text-sm font-bold text-[var(--ink)] transition-colors hover:bg-white/65 hover:text-[var(--keyInk)] whitespace-nowrap shrink-0"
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
            onClick={() => setConsoleThemeIndex((consoleIndex + 1) % SHOWCASE_ITEMS.length)}
            aria-label={`Đổi bảng màu (hiện tại: ${activePalette?.themeKey})`}
            className="console-btn-outline inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            <span
              className="h-3 w-3 rounded-full border border-black/15 shrink-0"
              style={{
                background: `linear-gradient(135deg, ${activeTheme?.bgA || '#EC8961'}, ${activeTheme?.tip || '#FF8A3C'})`,
              }}
              aria-hidden="true"
            />
            <span>{activePalette?.themeKey}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Mở menu điều hướng"
            className="console-key h-9 w-9 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mx-3 mb-3 rounded-2xl console-card p-4 md:hidden">
          <nav aria-label="Menu di động" className="flex flex-col gap-1.5">
            <NavLink to="/" end className={drawerNavClass} onClick={() => setMobileMenuOpen(false)}>
              Trang chủ
            </NavLink>
            <NavLink to="/items" className={drawerNavClass} onClick={() => setMobileMenuOpen(false)}>
              Khám phá đồ
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/my-items"
                  className={drawerNavClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Đồ của tôi
                </NavLink>
                <NavLink
                  to="/bookings"
                  className={drawerNavClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Đơn thuê
                </NavLink>
                {isAdmin && (
                  <NavLink
                    to="/admin/dashboard"
                    className={drawerNavClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Quản trị Admin
                  </NavLink>
                )}
                <div className="mt-2 flex items-center justify-between border-t border-black/10 pt-3">
                  <Link
                    to={`/users/${user._id || user.id}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--keyInk)]"
                  >
                    <span className="console-pill px-1.5 py-0.5 text-[10px]">GOLD</span>
                    <span>{user?.name}</span>
                  </Link>
                  <Button variant="secondary" size="sm" onClick={handleLogout}>
                    Đăng xuất
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex items-center gap-2 border-t border-black/10 pt-3">
                <Button
                  variant="secondary"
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
