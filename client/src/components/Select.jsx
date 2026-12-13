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
        className="block text-sm font-bold text-current"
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
      className={`console-input w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${
        error ? 'border-rose-500 focus:border-rose-500' : ''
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
      <p className="text-xs font-bold text-rose-600">{error}</p>
    )}
  </div>
);

export default Select;
