import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
} from 'lucide-react';

const TONE_MAP = {
  success: {
    cls: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    Icon: CheckCircle2,
  },
  warning: {
    cls: 'border-amber-300 bg-amber-50 text-amber-900',
    Icon: Clock,
  },
  danger: {
    cls: 'border-rose-300 bg-rose-50 text-rose-900',
    Icon: XCircle,
  },
  info: {
    cls: 'border-sky-300 bg-sky-50 text-sky-900',
    Icon: Info,
  },
  accent: {
    cls: 'border-[var(--tip)]/50 bg-[var(--disc)] text-[var(--keyInk)]',
    Icon: AlertTriangle,
  },
  neutral: {
    cls: 'border-black/15 bg-white text-[var(--keyInk)]',
    Icon: Info,
  },
};

const StatusBadge = ({ label, tone = 'neutral' }) => {
  const { cls, Icon } = TONE_MAP[tone] || TONE_MAP.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 shadow-2xs ${cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusBadge;
