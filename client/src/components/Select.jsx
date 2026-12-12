const Select = ({
  id,
  label,
  value,
  onChange,
  options = [],
  error = '',
  required = false,
  className = '',
  ...rest
}) => (
  <div className="space-y-1.5">
    {label && (
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-700 dark:text-slate-200"
      >
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>
    )}
    <select
      id={id}
      value={value}
      onChange={onChange}
      aria-invalid={Boolean(error)}
      className={`w-full rounded-xl border bg-white/75 px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs backdrop-blur-md transition-all duration-150 focus:bg-white/95 focus:outline-none focus:ring-2 dark:bg-slate-900/65 dark:text-slate-100 dark:focus:bg-slate-900/90 ${
        error
          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
          : 'border-slate-300/80 hover:border-slate-400 focus:border-emerald-600 focus:ring-emerald-600/20 dark:border-white/15 dark:hover:border-white/25 dark:focus:border-emerald-500'
      } ${className}`}
      {...rest}
    >
      {options.map((opt) => (
        <option key={String(opt.value)} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    {error && (
      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
    )}
  </div>
);

export default Select;
