/**
 * Loading skeleton placeholder supporting light and dark surfaces.
 */
export default function Skeleton({ variant = 'rect', theme = 'light', className = '', lines = 3 }) {
  const bgClass =
    theme === 'dark' ? 'bg-dark-surface-container-high' : 'bg-light-surface-container';

  if (variant === 'circle') {
    return (
      <div className={`rounded-full animate-pulse ${bgClass} ${className}`} aria-hidden="true" />
    );
  }

  if (variant === 'text') {
    return (
      <div className={`flex flex-col gap-gutter-xs ${className}`} aria-hidden="true">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={`h-3.5 rounded animate-pulse ${bgClass} ${
              idx === lines - 1 ? 'w-2/3' : 'w-full'
            }`}
          />
        ))}
      </div>
    );
  }

  return <div className={`rounded-md animate-pulse ${bgClass} ${className}`} aria-hidden="true" />;
}
