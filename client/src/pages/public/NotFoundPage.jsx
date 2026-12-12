import { Link } from 'react-router-dom';
import Button from '../../components/Button';

const NotFoundPage = () => (
  <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
    <p className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">404</p>
    <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
      Không tìm thấy trang
    </h1>
    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
      Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
    </p>
    <div className="mt-6">
      <Link to="/">
        <Button>Quay về trang chủ</Button>
      </Link>
    </div>
  </div>
);

export default NotFoundPage;
