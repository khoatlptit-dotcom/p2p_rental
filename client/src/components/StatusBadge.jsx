import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
} from 'lucide-react';

const TONE_MAP = {
  success: {
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
    Icon: CheckCircle2,
  },
  warning: {
    cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
    Icon: Clock,
  },
  danger: {
    cls: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300',
    Icon: XCircle,
  },
  info: {
    cls: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300',
    Icon: Info,
  },
  accent: {
    cls: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300',
    Icon: AlertTriangle,
  },
  neutral: {
    cls: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    Icon: Info,
  },
};

const StatusBadge = ({ label, tone = 'neutral' }) => {
  const { cls, Icon } = TONE_MAP[tone] || TONE_MAP.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusBadge;
