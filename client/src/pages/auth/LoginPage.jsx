import { KeyRound } from 'lucide-react';
import { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import HexBadge from '../../components/HexBadge';
import Input from '../../components/Input';
import { ToastContext } from '../../contexts/ToastContext';
import useAuth from '../../hooks/useAuth';

const LoginPage = () => {
  const { login, loginWithGoogle, loading } = useAuth();
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Vui lòng nhập email';
    } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      nextErrors.email = 'Email không hợp lệ';
    }
    if (!password) {
      nextErrors.password = 'Vui lòng nhập mật khẩu';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      const result = await login({ email: email.trim(), password });
      showToast(`Chào mừng ${result.user.name} quay trở lại!`, 'success');
      const target =
        location.state?.from?.pathname ||
        (result.user.role === 'admin' ? '/admin/dashboard' : '/');
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Đăng nhập thất bại');
    }
  };

  const handleGoogleSignIn = async () => {
    setServerError('');
    try {
      const result = await loginWithGoogle();
      showToast(`Chào mừng ${result.user.name} đã kết nối tài khoản Google!`, 'success');
      const target =
        location.state?.from?.pathname ||
        (result.user.role === 'admin' ? '/admin/dashboard' : '/');
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Không thể đăng nhập bằng Google');
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('123456');
    setErrors({});
    setServerError('');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="console-card rounded-[30px] p-6 sm:p-8">
        <div className="flex items-center gap-3.5">
          <HexBadge className="h-14 w-12">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </HexBadge>
          <div>
            <span className="console-pill px-2.5 py-0.5 text-[10px] uppercase">GOLD ACCESS</span>
            <h1 className="mt-1 font-display text-2xl font-black text-[var(--keyInk)]">
              Đăng nhập
            </h1>
          </div>
        </div>
        <p className="mt-3 text-sm font-medium console-muted">
          Đăng nhập để đặt thuê đồ, quản lý sản phẩm và theo dõi đơn thuê
        </p>

        {serverError && (
          <div className="mt-4 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm font-bold text-rose-700">
            {serverError}
          </div>
        )}

        <div className="mt-5">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="console-btn-secondary liquid-sheen flex w-full items-center justify-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Tiếp tục bằng Google (Firebase Auth)
          </button>

          <div className="my-5 flex items-center gap-3 text-xs font-bold console-muted">
            <span className="h-px flex-1 bg-black/10" />
            <span>hoặc đăng nhập email</span>
            <span className="h-px flex-1 bg-black/10" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            id="login-email"
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            error={errors.email}
            required
          />

          <Input
            id="login-password"
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu"
            error={errors.password}
            required
          />

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Đăng nhập
          </Button>
        </form>

        <div className="console-subcard mt-6 rounded-2xl p-4">
          <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider console-muted">
            Tài khoản trải nghiệm nhanh:
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fillDemoAccount('user1@demo.com')}
            >
              Thành viên 1
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fillDemoAccount('user2@demo.com')}
            >
              Thành viên 2
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fillDemoAccount('admin@demo.com')}
            >
              Admin Demo
            </Button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm font-medium console-muted">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-extrabold text-[var(--burnt)] hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
