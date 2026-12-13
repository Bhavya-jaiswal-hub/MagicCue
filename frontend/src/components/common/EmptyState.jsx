import Button from './Button.jsx';

/**
 * Empty state card matching Stitch projects/dashboard empty-state pattern.
 */
export default function EmptyState({
  icon = 'photo_library',
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  theme = 'light',
  className = '',
}) {
  const isDark = theme === 'dark';

  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-gutter-xl rounded-lg border border-dashed ${
        isDark
          ? 'bg-dark-surface border-dark-outline-variant text-dark-on-surface'
          : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
      } ${className}`}
    >
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center mb-gutter-md ${
          isDark
            ? 'bg-dark-secondary-container text-dark-on-secondary-container'
            : 'bg-light-secondary-container text-light-on-secondary-container'
        }`}
      >
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h3 className="font-headline text-title-lg">{title}</h3>
      {description && (
        <p
          className={`font-body text-body-md mt-1 max-w-md ${
            isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
          }`}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-gutter-lg">
          <Button
            variant={isDark ? 'dark-primary' : 'primary'}
            icon={actionIcon}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
