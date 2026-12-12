import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Đang tải dữ liệu...', className = '' }) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 py-12 text-slate-500 dark:text-slate-400 ${className}`}
    role="status"
  >
    <Loader2 className="h-7 w-7 animate-spin text-emerald-600 dark:text-emerald-400" />
    {label && <span className="text-sm font-medium">{label}</span>}
  </div>
);

export default LoadingSpinner;
