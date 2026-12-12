import { PackageOpen } from 'lucide-react';

const EmptyState = ({
  icon: Icon = PackageOpen,
  title = 'Chưa có dữ liệu',
  description = 'Hiện chưa có mục nào phù hợp để hiển thị.',
  action = null,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/60">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
      {title}
    </h3>
    <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
      {description}
    </p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
