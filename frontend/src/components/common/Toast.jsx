const TOAST_STYLES = {
  success: {
    container: 'bg-light-surface-container-lowest border-success/40 text-light-on-surface',
    icon: 'check_circle',
    iconColor: 'text-success',
  },
  error: {
    container: 'bg-light-surface-container-lowest border-light-error/40 text-light-on-surface',
    icon: 'error',
    iconColor: 'text-light-error',
  },
  warning: {
    container: 'bg-light-surface-container-lowest border-warning/40 text-light-on-surface',
    icon: 'warning',
    iconColor: 'text-warning',
  },
  info: {
    container: 'bg-light-surface-container-lowest border-electric-violet/40 text-light-on-surface',
    icon: 'info',
    iconColor: 'text-electric-violet',
  },
};

/**
 * Ephemeral toast notification item.
 */
export function Toast({ id, type = 'info', title, message, onDismiss }) {
  const style = TOAST_STYLES[type] || TOAST_STYLES.info;

  return (
    <div
      role="status"
      className={`flex items-start gap-gutter-sm p-gutter-md rounded-md border shadow-lg max-w-sm w-full transition-all duration-surface-enter ease-surface-enter ${style.container}`}
    >
      <span
        className={`material-symbols-outlined text-[20px] shrink-0 ${style.iconColor}`}
        aria-hidden="true"
      >
        {style.icon}
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-label text-label-lg">{title}</p>}
        {message && (
          <p className="font-body text-body-sm text-light-on-surface-variant">{message}</p>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={() => onDismiss(id)}
          aria-label="Dismiss notification"
          className="text-light-on-surface-variant hover:text-light-on-surface p-0.5 rounded"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            close
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Fixed top-right toast stack container.
 */
export function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-gutter-md right-gutter-md z-50 flex flex-col gap-gutter-sm pointer-events-none"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast {...toast} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}

export default Toast;
