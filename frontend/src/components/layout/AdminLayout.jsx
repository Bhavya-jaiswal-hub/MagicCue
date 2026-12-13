import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandMark from './BrandMark.jsx';

const ADMIN_NAV_ITEMS = [
  { label: 'Overview', icon: 'monitoring', href: '#overview' },
  { label: 'User Management', icon: 'group', href: '#users' },
  { label: 'Processing Logs', icon: 'bolt', href: '#operations' },
  { label: 'Payment Records', icon: 'payments', href: '#payments' },
];

/**
 * Admin operations shell matching admin/code.html (dark sidebar + light workspace).
 */
export default function AdminLayout({ children, activeSection = '#overview' }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sidebarContent = (
    <>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between px-2 py-1">
          <BrandMark to="/admin" theme="dark" />
          <span className="px-2 py-0.5 rounded bg-dark-secondary-container text-dark-on-secondary-container font-mono text-mono-sm">
            ADMIN
          </span>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Admin navigation">
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = activeSection === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-gutter-sm px-3 py-2 rounded font-label text-label-lg transition-colors duration-state-change ${
                  active
                    ? 'bg-dark-secondary-container text-dark-on-secondary-container'
                    : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </div>

      <div className="pt-gutter-md border-t border-dark-outline-variant">
        <Link
          to="/dashboard"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-gutter-sm px-3 py-2 rounded text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface font-label text-label-md transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to User App</span>
        </Link>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Desktop Dark Admin Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-deep-charcoal text-dark-on-surface border-r border-dark-outline-variant justify-between p-gutter-md overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Dark Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-deep-charcoal text-dark-on-surface border-b border-dark-outline-variant px-gutter-md h-14 flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin navigation"
            className="p-1.5 rounded text-dark-on-surface-variant hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              menu
            </span>
          </button>
          <BrandMark to="/admin" theme="dark" compact />
        </div>
        <span className="px-2 py-0.5 rounded bg-dark-secondary-container text-dark-on-secondary-container font-mono text-mono-sm">
          ADMIN
        </span>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-almost-black/60"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-deep-charcoal text-dark-on-surface border-r border-dark-outline-variant flex flex-col justify-between p-gutter-md overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Admin Workspace */}
      <main className="flex-1 p-gutter-md md:p-gutter-xl max-w-7xl mx-auto w-full flex flex-col gap-gutter-xl">
        {children}
      </main>
    </div>
  );
}
