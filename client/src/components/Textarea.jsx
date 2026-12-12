const Textarea = ({
  id,
  label,
  value,
  onChange,
  placeholder = '',
  rows = 4,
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
    <textarea
      id={id}
      rows={rows}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      aria-invalid={Boolean(error)}
      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
        error
          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
          : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600/20 dark:border-slate-700 dark:focus:border-emerald-500'
      } ${className}`}
      {...rest}
    />
    {error && (
      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
    )}
  </div>
);

export default Textarea;
