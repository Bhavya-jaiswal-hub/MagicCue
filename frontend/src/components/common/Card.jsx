const SURFACE_CLASSES = {
  light:
    'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface',
  'light-muted': 'bg-light-surface border border-light-outline-variant text-light-on-surface',
  dark: 'bg-dark-surface border border-dark-outline-variant text-dark-on-surface',
  'dark-elevated':
    'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface',
};

const PADDING_CLASSES = {
  none: '',
  sm: 'p-gutter-sm',
  md: 'p-gutter-md',
  lg: 'p-gutter-lg',
};

/**
 * Surface container card matching Stitch light and dark surface tokens.
 */
export default function Card({
  children,
  surface = 'light',
  padding = 'md',
  hoverable = false,
  className = '',
  as: Component = 'div',
  ...props
}) {
  const surfaceClass = SURFACE_CLASSES[surface] || SURFACE_CLASSES.light;
  const paddingClass = PADDING_CLASSES[padding] ?? PADDING_CLASSES.md;
  const hoverClass = hoverable
    ? 'transition-all duration-state-change ease-state-change hover:border-electric-violet/60 hover:shadow-md'
    : '';

  return (
    <Component
      className={`rounded-md shadow-sm ${surfaceClass} ${paddingClass} ${hoverClass} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
