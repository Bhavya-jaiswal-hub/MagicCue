import { useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import BrandMark from './BrandMark.jsx';

/**
 * Public marketing & pricing shell matching landing-page/code.html.
 */
export default function PublicLayout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="sticky top-0 z-40 bg-light-surface-container-lowest/95 backdrop-blur-sm border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
          <BrandMark to="/" />

          <nav className="hidden md:flex items-center gap-gutter-lg" aria-label="Primary">
            <a
              href="/#features"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              How It Works
            </a>
            <Link
              to="/pricing"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change shadow-sm font-label text-label-lg"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center justify-center px-gutter-md py-2 rounded font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  Login
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change shadow-sm font-label text-label-lg"
                >
                  Get Started
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
            <a
              href="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded font-label text-label-lg text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded font-label text-label-lg text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              How It Works
            </a>
            <Link
              to="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded font-label text-label-lg text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              Pricing
            </Link>
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded font-label text-label-lg text-light-primary hover:bg-light-surface-container-low"
              >
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
              >
                Login
              </Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-deep-charcoal text-dark-on-surface py-gutter-xl px-gutter-md md:px-page-margin border-t border-dark-outline-variant">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-7 h-7 rounded bg-gradient-to-br from-electric-violet to-accent-blue text-light-on-primary-container inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  auto_fix_high
                </span>
              </span>
              <span className="font-headline text-title-md text-dark-on-surface">MagicCue</span>
            </div>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Create. Edit. Transform. Instantly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-lg font-body text-body-sm text-dark-on-surface-variant">
            <a href="/#features" className="hover:text-dark-on-surface transition-colors">
              Features
            </a>
            <a href="/#pricing" className="hover:text-dark-on-surface transition-colors">
              Pricing
            </a>
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="hover:text-dark-on-surface transition-colors"
            >
              {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
