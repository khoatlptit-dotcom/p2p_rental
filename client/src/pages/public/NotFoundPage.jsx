import { Link } from 'react-router-dom';
import Button from '../../components/Button';
import HexBadge from '../../components/HexBadge';

const NotFoundPage = () => (
  <div className="mx-auto flex max-w-xl px-4 py-20">
    <div className="console-card flex w-full flex-col items-center justify-center rounded-[30px] p-8 text-center sm:p-10">
      <HexBadge className="mb-4 h-20 w-18">
        <span className="font-display text-xl font-black">404</span>
      </HexBadge>
      <h1 className="font-display text-3xl font-black text-[var(--keyInk)]">
        Không tìm thấy trang
      </h1>
      <p className="mt-2 text-sm font-medium console-muted">
        Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
      </p>
      <div className="mt-6">
        <Link to="/">
          <Button size="lg">Quay về trang chủ</Button>
        </Link>
      </div>
    </div>
  </div>
);

export default NotFoundPage;
