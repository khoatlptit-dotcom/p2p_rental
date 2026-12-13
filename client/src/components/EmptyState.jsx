import { PackageOpen } from 'lucide-react';
import HexBadge from './HexBadge';

const EmptyState = ({
  icon: Icon = PackageOpen,
  title = 'Chưa có dữ liệu',
  description = 'Hiện chưa có mục nào phù hợp để hiển thị.',
  action = null,
}) => (
  <div className="console-card flex flex-col items-center justify-center rounded-[26px] px-6 py-12 text-center">
    <HexBadge className="mb-3 h-14 w-12">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </HexBadge>
    <h3 className="font-display text-lg font-extrabold text-[var(--keyInk)]">
      {title}
    </h3>
    <p className="mt-1.5 max-w-md text-sm font-medium console-muted">
      {description}
    </p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
