import { Link } from 'react-router-dom';

/**
 * Shared MagicCue brand mark with Electric Violet -> Accent Blue gradient icon.
 */
export default function BrandMark({ to = '/', theme = 'light', compact = false }) {
  const isDark = theme === 'dark';

  return (
    <Link to={to} className="inline-flex items-center gap-gutter-sm shrink-0">
      <span
        className={`${
          compact ? 'w-7 h-7' : 'w-8 h-8'
        } rounded bg-gradient-to-br from-electric-violet to-accent-blue text-light-on-primary-container inline-flex items-center justify-center shadow-sm`}
      >
        <span
          className={`material-symbols-outlined ${compact ? 'text-[16px]' : 'text-[20px]'}`}
          aria-hidden="true"
        >
          auto_fix_high
        </span>
      </span>
      <span
        className={`font-headline ${compact ? 'text-title-md' : 'text-title-lg'} tracking-tight ${
          isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
        }`}
      >
        MagicCue
      </span>
    </Link>
  );
}
