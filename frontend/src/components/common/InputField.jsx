import { useId } from 'react';

/**
 * Accessible form input supporting light and dark Studio themes.
 */
export default function InputField({
  label,
  error,
  helperText,
  theme = 'light',
  mono = false,
  className = '',
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const isDark = theme === 'dark';

  const labelClass = isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface';
  const inputBaseClass = isDark
    ? 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface placeholder:text-dark-outline'
    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface placeholder:text-light-outline';
  const errorBorderClass = error
    ? isDark
      ? 'border-dark-error'
      : 'border-light-error'
    : 'focus:border-electric-violet';
  const fontClass = mono ? 'font-mono tabular-nums text-mono-sm' : 'font-body text-body-md';

  return (
    <div className="flex flex-col gap-gutter-xs w-full">
      {label && (
        <label htmlFor={inputId} className={`font-label text-label-md ${labelClass}`}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded border px-3 py-2 transition-colors duration-state-change ease-state-change disabled:opacity-60 disabled:cursor-not-allowed ${inputBaseClass} ${errorBorderClass} ${fontClass} ${className}`}
        {...props}
      />
      {error ? (
        <p className={`font-body text-body-sm ${isDark ? 'text-dark-error' : 'text-light-error'}`}>
          {error}
        </p>
      ) : (
        helperText && (
          <p
            className={`font-body text-body-sm ${isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'}`}
          >
            {helperText}
          </p>
        )
      )}
    </div>
  );
}
