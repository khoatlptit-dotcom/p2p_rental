import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ToastContext } from '../../contexts/ToastContext';
import useAuth from '../../hooks/useAuth';

const RegisterPage = () => {
  const { register, loginWithGoogle, loading } = useAuth();
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Họ tên phải có ít nhất 2 ký tự';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      nextErrors.email = 'Email không hợp lệ';
    }
    if (!form.password || form.password.length < 6) {
      nextErrors.password = 'Mật khẩu tối thiểu 6 ký tự';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Mật khẩu nhập lại không khớp';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
      });
      showToast('Đăng ký tài khoản thành công!', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Đăng ký thất bại');
    }
  };

  const handleGoogleSignUp = async () => {
    setServerError('');
    try {
      await loginWithGoogle();
      showToast('Kết nối tài khoản Google thành công!', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Không thể đăng ký bằng Google');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Đăng ký tài khoản
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Tham gia cộng đồng thuê và cho thuê đồ an toàn trên P2P Rental
        </p>

        {serverError && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
            {serverError}
          </div>
        )}

        <div className="mt-5">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignUp}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            Đăng ký nhanh bằng Google (Firebase)
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>hoặc tạo bằng email</span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            id="reg-name"
            label="Họ và tên"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="Nguyễn Văn A"
            error={errors.name}
            required
          />
          <Input
            id="reg-email"
            label="Email"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            placeholder="you@example.com"
            error={errors.email}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="reg-phone"
              label="Số điện thoại"
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="0901234567"
            />
            <Input
              id="reg-address"
              label="Khu vực"
              value={form.address}
              onChange={handleChange('address')}
              placeholder="Quận 1, TP.HCM"
            />
          </div>
          <Input
            id="reg-password"
            label="Mật khẩu"
            type="password"
            value={form.password}
            onChange={handleChange('password')}
            placeholder="Tối thiểu 6 ký tự"
            error={errors.password}
            required
          />
          <Input
            id="reg-confirm-password"
            label="Nhập lại mật khẩu"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            placeholder="Nhập lại mật khẩu"
            error={errors.confirmPassword}
            required
          />

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Tạo tài khoản
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
