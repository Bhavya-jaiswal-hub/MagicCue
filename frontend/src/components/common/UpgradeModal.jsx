import { Link } from 'react-router-dom';
import Modal from './Modal.jsx';

/**
 * Reusable Upgrade Modal triggered when any API returns 402 QUOTA_EXCEEDED.
 */
export default function UpgradeModal({
  isOpen,
  onClose,
  message = 'You have reached the usage limit on your current plan.',
  theme = 'light',
}) {
  const isDark = theme === 'dark';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      theme={theme}
      title="Plan Limit Reached"
      description={message}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={
              isDark
                ? 'px-4 py-2 rounded border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high font-label text-label-md'
                : 'px-4 py-2 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md'
            }
          >
            Close
          </button>
          <Link
            to="/pricing"
            onClick={onClose}
            className={
              isDark
                ? 'px-4 py-2 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-md'
                : 'px-4 py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary font-label text-label-md shadow-sm'
            }
          >
            Upgrade Plan
          </Link>
        </>
      }
    >
      <p
        className={
          isDark
            ? 'font-body text-body-sm text-dark-on-surface-variant'
            : 'font-body text-body-sm text-light-on-surface-variant'
        }
      >
        Upgrade to a higher tier in INR (₹) for more AI background removal credits, standard
        operations, and cloud project storage. Your existing projects remain safely stored.
      </p>
    </Modal>
  );
}
