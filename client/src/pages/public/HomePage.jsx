import { ArrowRight, Camera, Compass, MapPin, Search, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import ItemGrid from '../../components/ItemGrid';
import Pagination from '../../components/Pagination';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';
import { setFilters } from '../../store/filtersSlice';
import { ITEM_CATEGORY_OPTIONS } from '../../utils/constants';

const HERO_SHOWCASE_IMAGE = '/src/assets/images/hero_gear_showcase_1797047684432.jpg';

const TRUST_HIGHLIGHTS = [
  { metric: '20+', label: 'Thiết bị cộng đồng đã kiểm duyệt' },
  { metric: '100%', label: 'Tiền cọc bảo vệ qua VietQR' },
  { metric: '0đ', label: 'Phí đăng tin & trung gian ẩn' },
  { metric: '24/7', label: 'Chat trực tiếp & hợp đồng điện tử' },
];

const HomePage = () => {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [page, setPage] = useState(1);
  const searchInputRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const { data, loading, error } = useFetch(
    async (signal) => {
      const res = await api.get('/items', {
        params: { limit: 6, page, sort: 'popular' },
        signal,
      });
      return res.data.data;
    },
    [page]
  );

  const handleQuickSearch = (e) => {
    e.preventDefault();
    dispatch(setFilters({ q: searchKeyword.trim() }));
    navigate('/items');
  };

  const handleCategoryClick = (categoryValue) => {
    dispatch(setFilters({ category: categoryValue }));
    navigate('/items');
  };

  return (
    <div>
      <section className="hero-editorial-surface border-b border-white/60 dark:border-white/10">
        <div
          aria-hidden="true"
          className="liquid-orb-primary pointer-events-none absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/20"
        />
        <div
          aria-hidden="true"
          className="liquid-orb-secondary pointer-events-none absolute -bottom-24 left-[4%] h-72 w-72 rounded-full bg-sky-300/20 blur-3xl dark:bg-sky-500/15"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-7"
            >
              <p className="text-sm font-semibold tracking-wide text-emerald-800 dark:text-emerald-400">
                Nền tảng cho thuê đồ P2P minh bạch tại Việt Nam
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                Thuê đồ chất lượng từ cộng đồng, an tâm với tiền cọc bảo vệ
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300">
                Thay vì mua mới những thiết bị chỉ dùng vài ngày như máy ảnh, lều cắm trại, nhạc cụ hay dụng cụ DIY, bạn có thể thuê trực tiếp từ chủ đồ uy tín với bản đồ khu vực, nhắn tin thời gian thực, thanh toán cọc VietQR và hợp đồng điện tử.
              </p>

              <form
                onSubmit={handleQuickSearch}
                className="liquid-glass-strong mt-7 flex flex-col gap-2.5 rounded-2xl p-2 sm:flex-row sm:items-center"
                role="search"
                aria-label="Tìm kiếm đồ cho thuê nhanh"
              >
                <div className="relative flex-1">
                  <label htmlFor="hero-search" className="sr-only">
                    Tìm kiếm tên thiết bị hoặc món đồ
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="hero-search"
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="Tìm Sony A7 III, lều cắm trại, đàn guitar, vali..."
                    className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400"
                  />
                </div>
                <Button type="submit" size="md" className="sm:px-5 sm:py-2.5">
                  Tìm kiếm ngay
                </Button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  to="/items?view=map"
                  className="liquid-glass-subtle liquid-sheen inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium text-slate-800 transition-all duration-150 hover:-translate-y-px hover:border-emerald-500/60 hover:text-emerald-900 whitespace-nowrap shrink-0 dark:text-slate-100 dark:hover:border-emerald-400/50 dark:hover:text-emerald-200"
                >
                  <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Bản đồ khu vực
                </Link>
                <Link
                  to="/my-items/new"
                  className="liquid-glass-subtle liquid-sheen inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-slate-800 transition-all duration-150 hover:-translate-y-px hover:border-emerald-500/60 hover:text-emerald-900 whitespace-nowrap shrink-0 dark:text-slate-100 dark:hover:border-emerald-400/50 dark:hover:text-emerald-200"
                >
                  Đăng đồ cho thuê
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                {ITEM_CATEGORY_OPTIONS.filter((c) => c.value).map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => handleCategoryClick(cat.value)}
                    className="liquid-glass-subtle rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:-translate-y-px hover:border-emerald-500/60 hover:text-emerald-800 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <div className="liquid-glass relative h-full min-h-[290px] overflow-hidden rounded-3xl p-2">
                <div className="relative h-full w-full overflow-hidden rounded-2xl bg-stone-100 dark:bg-slate-900">
                  <img
                    src={HERO_SHOWCASE_IMAGE}
                    alt="Thiết bị nhiếp ảnh, nhạc cụ, đèn dã ngoại và hành lý cho thuê trên P2P Rental"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover lg:h-full"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent"
                  />
                  <div className="liquid-glass-media-plate absolute inset-x-3 bottom-3 rounded-xl px-4 py-3 text-white">
                    <p className="text-xs font-semibold text-emerald-300">
                      Máy ảnh · Nhạc cụ · Dã ngoại · Hành lý
                    </p>
                    <p className="mt-1 font-display text-base font-bold leading-snug text-white">
                      Sẵn sàng đặt lịch theo ngày tại TP.HCM, Hà Nội &amp; Đà Nẵng
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="liquid-glass mt-10 grid grid-cols-2 gap-6 rounded-2xl px-6 py-5 lg:grid-cols-4">
            {TRUST_HIGHLIGHTS.map((item) => (
              <div key={item.label} className="space-y-1">
                <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {item.metric}
                </p>
                <p className="text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-300">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Món đồ nổi bật
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Các thiết bị được thuê nhiều và đánh giá cao từ cộng đồng
            </p>
          </div>
          <Link
            to="/items"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            Xem tất cả danh mục
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 backdrop-blur-sm dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <ItemGrid items={data?.items || []} loading={loading} />

        <Pagination
          page={data?.pagination?.page || page}
          totalPages={data?.pagination?.totalPages || 1}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </section>

      <section className="section-subtle-wash border-t border-white/60 dark:border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Quy trình thuê đồ an toàn 3 bước
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Bảo vệ quyền lợi cả chủ đồ lẫn người thuê từ lúc giữ lịch đến khi hoàn trả.
            </p>
          </div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3"
          >
            <article className="liquid-glass card-interactive rounded-2xl p-6 hover:-translate-y-1 hover:border-emerald-500/50">
              <div className="mb-4 flex items-center justify-between">
                <div className="liquid-glass-subtle inline-flex h-11 w-11 items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-400">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-display text-2xl font-bold text-slate-300 tabular-nums dark:text-slate-700">
                  01
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Chọn ngày trống &amp; Giữ cọc VietQR
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Kiểm tra lịch trống theo thời gian thực, định vị điểm nhận đồ trên bản đồ và thanh toán cọc qua mã QR ngân hàng.
              </p>
            </article>

            <article className="liquid-glass card-interactive rounded-2xl p-6 hover:-translate-y-1 hover:border-emerald-500/50">
              <div className="mb-4 flex items-center justify-between">
                <div className="liquid-glass-subtle inline-flex h-11 w-11 items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-400">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-display text-2xl font-bold text-slate-300 tabular-nums dark:text-slate-700">
                  02
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Bàn giao có ảnh &amp; Hợp đồng điện tử
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Chủ đồ và người thuê trao đổi trực tiếp qua chat thời gian thực, ký nhận bằng ảnh tình trạng và lưu hợp đồng điện tử.
              </p>
            </article>

            <article className="liquid-glass card-interactive rounded-2xl p-6 hover:-translate-y-1 hover:border-emerald-500/50">
              <div className="mb-4 flex items-center justify-between">
                <div className="liquid-glass-subtle inline-flex h-11 w-11 items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-display text-2xl font-bold text-slate-300 tabular-nums dark:text-slate-700">
                  03
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Xác nhận trả &amp; Đánh giá hai chiều
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Khi cả hai xác nhận trả đồ nguyên vẹn, cọc được hoàn lại và đôi bên đánh giá uy tín lẫn nhau. Tranh chấp có Admin &amp; AI phân xử.
              </p>
            </article>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
