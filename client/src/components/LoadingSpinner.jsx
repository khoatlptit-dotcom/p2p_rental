import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Đang tải dữ liệu...', className = '' }) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 py-12 text-[var(--sub)] ${className}`}
    role="status"
  >
    <div className="console-key h-12 w-12">
      <Loader2 className="h-6 w-6 animate-spin text-[var(--esp)]" />
    </div>
    {label && <span className="text-sm font-bold">{label}</span>}
  </div>
);

export default LoadingSpinner;
