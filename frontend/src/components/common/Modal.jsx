import { useEffect } from 'react';

/**
 * Accessible modal dialog with Escape key & backdrop dismissal.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  theme = 'light',
  maxWidth = 'max-w-md',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const surfaceClass = isDark
    ? 'bg-dark-surface border-dark-outline-variant text-dark-on-surface'
    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface';
  const mutedTextClass = isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant';
  const borderClass = isDark ? 'border-dark-outline-variant' : 'border-light-outline-variant';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-almost-black/60 backdrop-blur-sm transition-opacity duration-surface-enter ease-surface-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} rounded-lg border shadow-xl ${surfaceClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || onClose) && (
          <div
            className={`flex items-start justify-between gap-gutter-md p-gutter-lg border-b ${borderClass}`}
          >
            <div>
              {title && (
                <h2 id="modal-title" className="font-headline text-title-lg">
                  {title}
                </h2>
              )}
              {description && (
                <p className={`font-body text-body-md mt-1 ${mutedTextClass}`}>{description}</p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className={`p-1 rounded transition-colors duration-state-change ${
                  isDark
                    ? 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
        )}

        <div className="p-gutter-lg">{children}</div>

        {footer && (
          <div
            className={`flex items-center justify-end gap-gutter-sm px-gutter-lg py-gutter-md border-t ${borderClass}`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
