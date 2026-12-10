export default function FormField({ label, id, error, as = 'input', children, ...rest }) {
  const common = {
    id,
    className: `input ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
    ...rest,
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      {as === 'select' ? (
        <select {...common}>{children}</select>
      ) : as === 'textarea' ? (
        <textarea {...common} />
      ) : (
        <input {...common} />
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
