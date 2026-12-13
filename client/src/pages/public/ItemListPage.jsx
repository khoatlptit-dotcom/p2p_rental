import { Compass, LayoutGrid, Map as MapIcon, RotateCcw, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import HexBadge from '../../components/HexBadge';
import Input from '../../components/Input';
import ItemGrid from '../../components/ItemGrid';
import Pagination from '../../components/Pagination';
import PickupMap from '../../components/PickupMap';
import Select from '../../components/Select';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';
import { resetFilters, setFilter, setPage } from '../../store/filtersSlice';
import { ITEM_CATEGORY_OPTIONS } from '../../utils/constants';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'popular', label: 'Thuê nhiều nhất' },
  { value: 'rating', label: 'Đánh giá cao' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
];

const ItemListPage = () => {
  const filters = useSelector((state) => state.filters);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [keywordInput, setKeywordInput] = useState(filters.q);
  const [viewMode, setViewMode] = useState(
    searchParams.get('view') === 'map' ? 'map' : 'grid'
  );
  const debouncedKeyword = useDebounce(keywordInput, 400);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (debouncedKeyword !== filters.q) {
      dispatch(setFilter({ key: 'q', value: debouncedKeyword }));
    }
  }, [debouncedKeyword, filters.q, dispatch]);

  useEffect(() => {
    setKeywordInput(filters.q);
  }, [filters.q]);

  const { data, loading, error } = useFetch(
    async (signal) => {
      const params = {
        sort: filters.sort || 'newest',
        page: filters.page || 1,
        limit: filters.limit || 12,
      };
      if (filters.q) params.q = filters.q;
      if (filters.category) params.category = filters.category;
      if (filters.location) params.location = filters.location;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.startDate && filters.endDate) {
        params.startDate = filters.startDate;
        params.endDate = filters.endDate;
      }

      const res = await api.get('/items', { params, signal });
      return res.data.data;
    },
    [
      filters.q,
      filters.category,
      filters.location,
      filters.minPrice,
      filters.maxPrice,
      filters.startDate,
      filters.endDate,
      filters.sort,
      filters.page,
      filters.limit,
    ]
  );

  const handleFieldChange = useCallback(
    (key, value) => {
      dispatch(setFilter({ key, value }));
    },
    [dispatch]
  );

  const handleReset = useCallback(() => {
    setKeywordInput('');
    dispatch(resetFilters());
    searchInputRef.current?.focus();
  }, [dispatch]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <HexBadge className="h-14 w-12">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </HexBadge>
          <div>
            <p className="console-pale text-xs font-black uppercase tracking-[0.18em]">
              P2P RENTAL · CATALOG
            </p>
            <h1 className="console-title font-display text-2xl font-black sm:text-3xl">
              Khám phá đồ cho thuê
            </h1>
            <p className="console-sub mt-0.5 text-sm font-medium">
              Tìm kiếm theo tên, danh mục, địa điểm, khoảng giá và xem vị trí trên bản đồ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="console-seg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer ${
                viewMode === 'grid'
                  ? 'console-seg-btn console-seg-btn-active'
                  : 'console-seg-btn'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Danh sách
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer ${
                viewMode === 'map'
                  ? 'console-seg-btn console-seg-btn-active'
                  : 'console-seg-btn'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Bản đồ
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại bộ lọc
          </Button>
        </div>
      </div>

      <section
        aria-label="Bộ lọc tìm kiếm"
        className="console-card mb-8 rounded-[26px] p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Input
              id="filter-search"
              label="Từ khóa"
              inputRef={searchInputRef}
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="Tên máy ảnh, lều, loa..."
            />
          </div>

          <Select
            id="filter-category"
            label="Danh mục"
            value={filters.category}
            onChange={(e) => handleFieldChange('category', e.target.value)}
            options={ITEM_CATEGORY_OPTIONS}
          />

          <Input
            id="filter-location"
            label="Khu vực / Địa điểm"
            value={filters.location}
            onChange={(e) => handleFieldChange('location', e.target.value)}
            placeholder="TP.HCM, Hà Nội, Đà Nẵng..."
          />

          <Select
            id="filter-sort"
            label="Sắp xếp"
            value={filters.sort}
            onChange={(e) => handleFieldChange('sort', e.target.value)}
            options={SORT_OPTIONS}
          />

          <Input
            id="filter-min-price"
            label="Giá tối thiểu / ngày (đ)"
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(e) => handleFieldChange('minPrice', e.target.value)}
            placeholder="Ví dụ: 50000"
          />

          <Input
            id="filter-max-price"
            label="Giá tối đa / ngày (đ)"
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => handleFieldChange('maxPrice', e.target.value)}
            placeholder="Ví dụ: 300000"
          />

          <Input
            id="filter-start-date"
            label="Còn trống từ ngày"
            type="date"
            value={filters.startDate}
            onChange={(e) => handleFieldChange('startDate', e.target.value)}
          />

          <Input
            id="filter-end-date"
            label="Đến ngày"
            type="date"
            min={filters.startDate || undefined}
            value={filters.endDate}
            onChange={(e) => handleFieldChange('endDate', e.target.value)}
          />
        </div>
      </section>

      {error && (
        <div className="console-card mb-6 rounded-2xl border-rose-300 px-4 py-3 text-sm font-bold text-rose-700">
          {error}
        </div>
      )}

      <div className="mb-5 flex items-center justify-between">
        <div className="console-topnav-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold text-[var(--ink)]">
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>Tìm thấy</span>
          <span className="console-pill px-2.5 py-0.5 text-xs tabular-nums">
            {data?.pagination?.total ?? 0}
          </span>
          <span>món đồ phù hợp</span>
        </div>
      </div>

      {viewMode === 'map' ? (
        <div className="mb-6">
          <PickupMap
            items={data?.items || []}
            heightClass="h-[460px]"
            onSelectItem={(selected) => navigate(`/items/${selected._id}`)}
          />
        </div>
      ) : (
        <ItemGrid
          items={data?.items || []}
          loading={loading}
          emptyAction={
            <Button variant="outline" size="sm" onClick={handleReset}>
              Xóa bộ lọc hiện tại
            </Button>
          }
        />
      )}

      <Pagination
        page={data?.pagination?.page || filters.page}
        totalPages={data?.pagination?.totalPages || 1}
        onPageChange={(nextPage) => dispatch(setPage(nextPage))}
      />
    </div>
  );
};

export default ItemListPage;
