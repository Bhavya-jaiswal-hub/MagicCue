import { Link } from 'react-router-dom';
import { DASHBOARD_TOOLS } from '../../utils/tools.js';

/**
 * 5 interactive Quick Tools cards wired to /dashboard?tool=<toolKey> per DISC-04.
 */
export default function QuickToolsGrid({ selectedToolKey = null, onSelectTool }) {
  return (
    <section aria-label="Quick tools">
      <div className="flex items-center justify-between mb-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface">Quick Tools</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
        {DASHBOARD_TOOLS.map((tool) => {
          const isActive = selectedToolKey === tool.key;
          return (
            <Link
              key={tool.key}
              to={`/dashboard?tool=${tool.key}`}
              onClick={() => onSelectTool?.(tool.key)}
              className={`rounded-md p-gutter-md transition-all duration-state-change flex flex-col gap-gutter-sm h-full border ${
                isActive
                  ? 'bg-light-secondary-container/40 border-electric-violet shadow-sm'
                  : 'bg-light-surface-container-lowest border-light-outline-variant hover:border-electric-violet hover:shadow-sm'
              }`}
            >
              <span className="w-9 h-9 rounded bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {tool.icon}
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-light-on-surface">{tool.title}</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  {tool.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
