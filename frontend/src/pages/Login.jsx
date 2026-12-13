import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import BrandMark from '../components/layout/BrandMark.jsx';
import useAuth from '../hooks/useAuth.js';

const GOOGLE_GSI_SRC = 'https://accounts.google.com/gsi/client';

/**
 * Google OAuth login page matching design/screens/authentication/code.html.
 */
export default function Login() {
  const { isAuthenticated, loading: authLoading, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const googleButtonRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [gsiReady, setGsiReady] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/dashboard';
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const handleGoogleCredential = useCallback(
    async (response) => {
      if (!response?.credential) {
        setErrorMessage('Google sign-in did not return a credential. Please try again.');
        return;
      }

      setSubmitting(true);
      setErrorMessage('');

      try {
        await loginWithGoogle(response.credential);
        navigate(redirectTo, { replace: true });
      } catch (err) {
        setErrorMessage(err?.message || 'Unable to sign in with Google. Please try again.');
      } finally {
        setSubmitting(false);
      }
    },
    [loginWithGoogle, navigate, redirectTo]
  );

  useEffect(() => {
    if (!googleClientId || isAuthenticated) {
      return undefined;
    }

    let active = true;

    const initializeGsi = () => {
      if (!active || !window.google?.accounts?.id || !googleButtonRef.current) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleCredential,
        auto_select: false,
      });

      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 360,
      });

      setGsiReady(true);
    };

    if (window.google?.accounts?.id) {
      initializeGsi();
      return () => {
        active = false;
      };
    }

    let script = document.querySelector(`script[src="${GOOGLE_GSI_SRC}"]`);
    const onLoad = () => initializeGsi();
    const onError = () => {
      if (active) {
        setErrorMessage('Failed to load Google Sign-In. Please check your connection.');
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.src = GOOGLE_GSI_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    return () => {
      active = false;
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };
  }, [googleClientId, handleGoogleCredential, isAuthenticated]);

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Auth Column */}
      <main className="lg:col-span-6 flex flex-col justify-between p-gutter-lg md:p-gutter-xl bg-light-surface-container-lowest border-r border-light-outline-variant">
        {/* Brand Header */}
        <header className="flex items-center justify-between">
          <BrandMark to="/" />
          <Link
            to="/"
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
          >
            Back to home
          </Link>
        </header>

        {/* Centered Auth Card */}
        <div className="w-full max-w-md mx-auto py-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Create. Edit. Transform. Instantly.
            </span>
            <h1 className="font-headline text-display-md-mobile md:text-headline-lg text-light-on-surface">
              Welcome to MagicCue
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Sign in with your Google account to access your AI image editor, cloud projects, and
              processing history.
            </p>
          </div>

          <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            {!googleClientId && (
              <div
                role="alert"
                className="p-3 rounded bg-light-error-container border border-light-error/30 font-body text-body-sm text-light-on-error-container"
              >
                Google Sign-In is not configured (`VITE_GOOGLE_CLIENT_ID` is missing).
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="p-3 rounded bg-light-error-container border border-light-error/30 font-body text-body-sm text-light-on-error-container"
              >
                {errorMessage}
              </div>
            )}

            {/* Google Identity Services Button Mount */}
            <div id="googleAuthBtn" className="w-full flex flex-col items-center gap-gutter-sm">
              <div
                ref={googleButtonRef}
                className={`w-full flex justify-center min-h-[44px] ${
                  submitting ? 'opacity-60 pointer-events-none' : ''
                }`}
              />
              {googleClientId && !gsiReady && !errorMessage && (
                <button
                  type="button"
                  disabled
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant font-label text-label-lg opacity-70 cursor-wait"
                >
                  Loading Google Sign-In...
                </button>
              )}
            </div>

            {submitting && (
              <p
                id="authFeedback"
                className="font-label text-label-md text-light-primary text-center"
              >
                Signing you in to MagicCue...
              </p>
            )}

            <div className="flex items-center justify-center gap-gutter-md pt-gutter-xs text-light-on-surface-variant">
              <span className="inline-flex items-center gap-1 font-body text-body-sm">
                <span
                  className="material-symbols-outlined text-[16px] text-light-primary"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <span>OAuth 2.0 secured</span>
              </span>
              <span className="inline-flex items-center gap-1 font-body text-body-sm">
                <span
                  className="material-symbols-outlined text-[16px] text-light-primary"
                  aria-hidden="true"
                >
                  bolt
                </span>
                <span>Free credits included</span>
              </span>
            </div>
          </div>

          <p className="font-body text-body-sm text-light-on-surface-variant text-center text-pretty">
            By continuing, you agree to MagicCue&apos;s{' '}
            <a href="#terms" className="text-light-primary hover:underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="#privacy" className="text-light-primary hover:underline">
              Privacy Policy
            </a>
            .
          </p>
        </div>

        {/* Footer */}
        <footer className="font-body text-body-sm text-light-on-surface-variant">
          © 2026 MagicCue. All rights reserved.
        </footer>
      </main>

      {/* Right Visual Preview Column */}
      <aside className="hidden lg:flex lg:col-span-6 bg-deep-charcoal text-dark-on-surface p-gutter-xl flex-col justify-center items-center">
        <div className="w-full max-w-lg flex flex-col gap-gutter-lg">
          <div className="bg-dark-surface-container border border-dark-outline-variant rounded-lg p-gutter-md shadow-lg">
            <div className="flex items-center justify-between pb-gutter-sm mb-gutter-sm border-b border-dark-outline-variant">
              <span className="font-mono text-mono-sm text-dark-on-surface-variant">
                Studio_Sneaker_Cutout.png
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-md">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  auto_fix_high
                </span>
                <span>Background Removed</span>
              </span>
            </div>
            <div className="aspect-[4/3] rounded-md overflow-hidden border border-dark-outline-variant checkerboard-light flex items-center justify-center p-gutter-lg">
              <div className="flex flex-col items-center gap-gutter-sm text-center">
                <span className="w-20 h-20 rounded-2xl bg-gradient-to-br from-electric-violet to-accent-blue text-dark-on-primary-container inline-flex items-center justify-center shadow-lg">
                  <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                    auto_fix_high
                  </span>
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface bg-light-surface-container-lowest/90 px-3 py-1 rounded-full border border-light-outline-variant">
                  Transparent PNG • 1200 × 900
                </span>
              </div>
            </div>
          </div>
          <p className="font-body text-body-md text-dark-on-surface-variant text-center text-pretty">
            AI Background Removal, Smart Resize, Compression &amp; Filters — all in one
            non-destructive studio.
          </p>
        </div>
      </aside>
    </div>
  );
}
