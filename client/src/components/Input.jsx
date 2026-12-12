const Input = ({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  error = '',
  helperText = '',
  required = false,
  inputRef = null,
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
    <input
      ref={inputRef}
      id={id}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 transition-all duration-150 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
        error
          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
          : 'border-slate-300 hover:border-slate-400 focus:border-emerald-600 focus:ring-emerald-600/20 dark:border-slate-700 dark:hover:border-slate-600 dark:focus:border-emerald-500'
      } ${className}`}
      {...rest}
    />
    {error && (
      <p id={`${id}-error`} className="text-xs font-medium text-rose-600 dark:text-rose-400">
        {error}
      </p>
    )}
    {!error && helperText && (
      <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
    )}
  </div>
);

export default Input;
