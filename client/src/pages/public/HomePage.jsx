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
      <section className="hero-editorial-surface border-b border-slate-200/90 dark:border-slate-800">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-7"
            >
              <p className="text-sm font-semibold tracking-wide text-emerald-700 dark:text-emerald-400">
                Nền tảng cho thuê đồ P2P minh bạch tại Việt Nam
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                Thuê đồ chất lượng từ cộng đồng, an tâm với tiền cọc bảo vệ
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Thay vì mua mới những thiết bị chỉ dùng vài ngày như máy ảnh, lều cắm trại, nhạc cụ hay dụng cụ DIY, bạn có thể thuê trực tiếp từ chủ đồ uy tín với bản đồ khu vực, nhắn tin thời gian thực, thanh toán cọc VietQR và hợp đồng điện tử.
              </p>

              <form
                onSubmit={handleQuickSearch}
                className="mt-7 flex flex-col gap-2.5 rounded-xl border border-slate-200/90 bg-white/95 p-2 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/90"
                role="search"
                aria-label="Tìm kiếm đồ cho thuê nhanh"
              >
                <div className="relative flex-1">
                  <label htmlFor="hero-search" className="sr-only">
                    Tìm kiếm tên thiết bị hoặc món đồ
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="hero-search"
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="Tìm Sony A7 III, lều cắm trại, đàn guitar, vali..."
                    className="w-full rounded-lg bg-transparent py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
                  />
                </div>
                <Button type="submit" size="md" className="sm:px-5 sm:py-2.5">
                  Tìm kiếm ngay
                </Button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  to="/items?view=map"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-2xs transition-all duration-150 hover:border-emerald-500/60 hover:bg-emerald-50/40 hover:text-emerald-900 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-500/50 dark:hover:bg-slate-800"
                >
                  <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Bản đồ khu vực
                </Link>
                <Link
                  to="/my-items/new"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-2xs transition-all duration-150 hover:border-emerald-500/60 hover:bg-emerald-50/40 hover:text-emerald-900 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-500/50 dark:hover:bg-slate-800"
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
                    className="rounded-lg border border-slate-200/90 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all duration-150 hover:-translate-y-px hover:border-emerald-500/60 hover:bg-emerald-50/70 hover:text-emerald-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200/80 bg-stone-100 shadow-lg shadow-slate-900/8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
                <img
                  src={HERO_SHOWCASE_IMAGE}
                  alt="Thiết bị nhiếp ảnh, nhạc cụ, đèn dã ngoại và hành lý cho thuê trên P2P Rental"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover lg:h-full"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="text-xs font-semibold text-emerald-300">
                    Máy ảnh · Nhạc cụ · Dã ngoại · Hành lý
                  </p>
                  <p className="mt-1 font-display text-base font-bold leading-snug text-white">
                    Sẵn sàng đặt lịch theo ngày tại TP.HCM, Hà Nội &amp; Đà Nẵng
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-slate-200/80 pt-7 lg:grid-cols-4 dark:border-slate-800">
            {TRUST_HIGHLIGHTS.map((item) => (
              <div key={item.label} className="space-y-1">
                <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {item.metric}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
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
          <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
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

      <section className="section-subtle-wash border-t border-slate-200/80 dark:border-slate-800">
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
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3"
          >
            <article className="card-interactive rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/80 dark:text-emerald-400 dark:ring-emerald-800/60">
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

            <article className="card-interactive rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/80 dark:text-emerald-400 dark:ring-emerald-800/60">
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

            <article className="card-interactive rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/80 dark:text-emerald-400 dark:ring-emerald-800/60">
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
