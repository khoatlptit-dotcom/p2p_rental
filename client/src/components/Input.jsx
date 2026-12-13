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
        className="block text-sm font-bold text-current"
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
      className={`console-input w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${
        error ? 'border-rose-500 focus:border-rose-500' : ''
      } ${className}`}
      {...rest}
    />
    {error && (
      <p id={`${id}-error`} className="text-xs font-bold text-rose-600">
        {error}
      </p>
    )}
    {!error && helperText && (
      <p className="text-xs opacity-75">{helperText}</p>
    )}
  </div>
);

export default Input;
