const VARIANT_CLASSES = {
  primary:
    'bg-light-primary-container text-light-on-primary-container hover:bg-light-primary shadow-sm',
  secondary:
    'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low',
  ghost:
    'bg-transparent text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface',
  danger: 'bg-light-error text-light-on-error hover:opacity-90 shadow-sm',
  'dark-primary':
    'bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet shadow-sm',
  'dark-secondary':
    'bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container-high',
  'dark-ghost':
    'bg-transparent text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-label-md gap-gutter-xs',
  md: 'px-gutter-md py-2 text-label-lg gap-gutter-sm',
  lg: 'px-gutter-lg py-3 text-label-lg gap-gutter-sm',
  icon: 'p-2 text-label-lg',
};

/**
 * Reusable MagicCue button matching Stitch button variants and 120ms transitions.
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center rounded font-label transition-colors duration-state-change ease-state-change disabled:opacity-50 disabled:cursor-not-allowed ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          aria-hidden="true"
        />
      ) : (
        icon && (
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {icon}
          </span>
        )
      )}
      {children}
      {!loading && iconRight && (
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {iconRight}
        </span>
      )}
    </button>
  );
}
