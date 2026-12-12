import EmptyState from './EmptyState';
import ItemCard from './ItemCard';

const ItemGrid = ({ items = [], loading = false, emptyAction = null }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((slot) => (
          <div
            key={slot}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="aspect-[4/3] animate-pulse bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-3 p-4">
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <EmptyState
        title="Không tìm thấy món đồ phù hợp"
        description="Thử thay đổi từ khóa tìm kiếm, danh mục hoặc khoảng ngày thuê khác."
        action={emptyAction}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <ItemCard key={item._id} item={item} />
      ))}
    </div>
  );
};

export default ItemGrid;
