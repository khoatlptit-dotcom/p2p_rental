import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'console-btn-primary liquid-sheen focus-visible:ring-[var(--tip)] disabled:opacity-60',
  secondary:
    'console-btn-secondary liquid-sheen focus-visible:ring-[var(--esp)]',
  outline:
    'console-btn-outline liquid-sheen focus-visible:ring-[var(--esp)]',
  danger:
    'liquid-sheen bg-gradient-to-b from-rose-600 to-rose-700 text-white border-2 border-rose-300/40 shadow-sm shadow-rose-950/20 hover:from-rose-500 hover:to-rose-700 hover:-translate-y-px hover:shadow-md focus-visible:ring-rose-500 disabled:opacity-60',
  ghost:
    'bg-transparent text-current hover:bg-white/60 hover:text-[var(--keyInk)] focus-visible:ring-[var(--esp)]',
};

const SIZE_CLASSES = {
  sm: 'px-3.5 py-1.5 text-xs',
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
    className={`inline-flex items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
    {...rest}
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {children}
  </button>
);

export default Button;
