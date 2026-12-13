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
        className="block text-sm font-bold text-current"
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
      className={`console-input w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${
        error ? 'border-rose-500 focus:border-rose-500' : ''
      } ${className}`}
      {...rest}
    />
    {error && (
      <p className="text-xs font-bold text-rose-600">{error}</p>
    )}
  </div>
);

export default Textarea;
