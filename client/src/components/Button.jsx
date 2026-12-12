import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'liquid-btn-primary liquid-sheen text-white hover:-translate-y-px focus-visible:ring-emerald-500 disabled:opacity-60',
  secondary:
    'liquid-sheen bg-slate-900/95 text-white shadow-sm hover:bg-slate-800 hover:-translate-y-px hover:shadow-md dark:bg-white/90 dark:text-slate-900 dark:hover:bg-white focus-visible:ring-slate-500',
  outline:
    'liquid-glass-subtle liquid-sheen text-slate-800 hover:-translate-y-px hover:border-emerald-500/60 hover:text-emerald-900 dark:text-slate-100 dark:hover:border-emerald-400/50 dark:hover:text-emerald-200 focus-visible:ring-slate-400',
  danger:
    'liquid-sheen bg-gradient-to-b from-rose-600 to-rose-700 text-white border border-rose-300/30 shadow-sm shadow-rose-950/20 hover:from-rose-500 hover:to-rose-700 hover:-translate-y-px hover:shadow-md focus-visible:ring-rose-500 disabled:opacity-60',
  ghost:
    'bg-transparent text-slate-700 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white focus-visible:ring-slate-400',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

const Button = ({
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
    {...rest}
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {children}
  </button>
);

export default Button;
