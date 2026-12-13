const BADGE_CLASSES = {
  primary: 'bg-light-secondary-container text-light-on-secondary-container',
  success: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-700 border border-amber-500/20',
  error: 'bg-light-error-container text-light-on-error-container',
  neutral:
    'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant',
  'dark-primary': 'bg-dark-secondary-container text-dark-on-secondary-container',
  'dark-neutral':
    'bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant',
};

const DOT_CLASSES = {
  primary: 'bg-electric-violet',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-light-error',
  neutral: 'bg-light-outline',
  'dark-primary': 'bg-soft-purple',
  'dark-neutral': 'bg-dark-outline',
};

/**
 * Compact status/category pill matching Stitch badge tokens.
 */
export default function Badge({
  children,
  variant = 'neutral',
  dot = false,
  mono = false,
  className = '',
}) {
  const badgeClass = BADGE_CLASSES[variant] || BADGE_CLASSES.neutral;
  const dotClass = DOT_CLASSES[variant] || DOT_CLASSES.neutral;
  const textClass = mono ? 'font-mono text-mono-sm tabular-nums' : 'font-label text-label-md';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${badgeClass} ${textClass} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} aria-hidden="true" />}
      {children}
    </span>
  );
}
