import { useState } from 'react';
import { useEditor } from '../../context/EditorContext.jsx';

export default function VersionStrip() {
  const { versions, activeVersion, switchActiveVersion, processing } = useEditor();
  const [collapsed, setCollapsed] = useState(false);

  if (!versions.length) return null;

  return (
    <div className="pt-gutter-md border-t border-dark-outline-variant flex flex-col gap-gutter-xs">
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="w-full flex items-center justify-between text-left text-dark-on-surface-variant hover:text-dark-on-surface"
      >
        <span className="font-label text-label-md">Versions ({versions.length})</span>
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {collapsed ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {!collapsed && (
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {versions.map((ver) => {
            const isActive = ver._id === activeVersion?._id;
            return (
              <button
                key={ver._id}
                type="button"
                disabled={processing.active}
                onClick={() => switchActiveVersion(ver._id)}
                title={`v${ver.versionNumber} — ${ver.label}`}
                className={`group shrink-0 w-14 flex flex-col items-center gap-1 rounded p-1 border transition-colors ${
                  isActive
                    ? 'border-electric-violet bg-dark-secondary-container'
                    : 'border-dark-outline-variant bg-dark-surface-container hover:border-electric-violet/60'
                }`}
              >
                <div className="w-12 h-9 rounded overflow-hidden checkerboard-dark">
                  <img
                    src={ver.cloudinaryUrl}
                    alt={`v${ver.versionNumber}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-mono text-[10px] text-dark-on-surface truncate w-full text-center">
                  v{ver.versionNumber}
                  {ver.isOriginal ? ' Orig' : ''}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
