import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useEditor } from '../../context/EditorContext.jsx';

export default function StudioHeader() {
  const {
    project,
    activeVersion,
    originalVersion,
    saveStatus,
    canUndo,
    canRedo,
    handleUndo,
    handleRedo,
    renameProject,
    downloadVersion,
  } = useEditor();

  const [titleDraft, setTitleDraft] = useState(project?.name || '');
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setTitleDraft(project?.name || '');
  }, [project?.name]);

  useEffect(() => {
    if (!downloadMenuOpen) return undefined;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setDownloadMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [downloadMenuOpen]);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(project?.name || '');
      return;
    }
    if (trimmed !== project?.name) {
      renameProject(trimmed);
    }
  };

  const statusDotClass =
    saveStatus === 'saving'
      ? 'bg-warning animate-pulse'
      : saveStatus === 'error'
        ? 'bg-dark-error'
        : 'bg-success';

  const statusText =
    saveStatus === 'saving' ? 'Saving...' : saveStatus === 'error' ? 'Error' : 'Saved';

  return (
    <header className="h-14 bg-dark-surface border-b border-dark-outline-variant px-gutter-md flex items-center justify-between gap-gutter-sm sm:gap-gutter-md shrink-0">
      <div className="flex items-center gap-gutter-sm sm:gap-gutter-md min-w-0">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-gutter-xs px-2.5 py-1.5 rounded text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span className="hidden sm:inline font-label text-label-md">Back to Dashboard</span>
        </Link>

        <div className="h-5 w-px bg-dark-outline-variant hidden sm:block shrink-0" />

        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="w-6 h-6 rounded bg-gradient-to-br from-electric-violet to-accent-blue text-light-on-primary-container inline-flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              auto_fix_high
            </span>
          </span>
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              } else if (e.key === 'Escape') {
                setTitleDraft(project?.name || '');
                e.currentTarget.blur();
              }
            }}
            maxLength={100}
            aria-label="Project name"
            className="bg-transparent border border-transparent hover:border-dark-outline-variant focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet rounded px-2 py-1 font-title text-title-md text-dark-on-surface focus:outline-none w-32 sm:w-56 min-w-0"
          />
        </div>

        <span
          id="saveStatus"
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-dark-surface-container text-dark-on-surface-variant font-label text-label-md shrink-0"
        >
          <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
          <span>{statusText}</span>
        </span>
      </div>

      <div className="flex items-center gap-gutter-sm shrink-0">
        <div className="hidden sm:flex items-center gap-1 mr-gutter-xs">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo version change"
            className={`w-8 h-8 rounded border border-dark-outline-variant bg-dark-surface-container inline-flex items-center justify-center transition-colors ${
              canUndo
                ? 'text-dark-on-surface hover:bg-dark-surface-container-high'
                : 'text-dark-on-surface-variant opacity-50 cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              undo
            </span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo version change"
            className={`w-8 h-8 rounded border border-dark-outline-variant bg-dark-surface-container inline-flex items-center justify-center transition-colors ${
              canRedo
                ? 'text-dark-on-surface hover:bg-dark-surface-container-high'
                : 'text-dark-on-surface-variant opacity-50 cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              redo
            </span>
          </button>
        </div>

        <div className="relative" ref={menuRef}>
          <div className="inline-flex items-center rounded bg-dark-primary-container text-dark-on-primary-container shadow-sm overflow-hidden">
            <button
              type="button"
              id="topDownloadBtn"
              onClick={() => downloadVersion(activeVersion)}
              disabled={!activeVersion}
              className="inline-flex items-center justify-center gap-gutter-xs px-3 sm:px-gutter-md py-2 hover:bg-electric-violet transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              <span className="font-label text-label-lg">Download</span>
            </button>
            <button
              type="button"
              onClick={() => setDownloadMenuOpen((prev) => !prev)}
              aria-label="Download options"
              aria-expanded={downloadMenuOpen}
              className="px-1.5 py-2 border-l border-white/20 hover:bg-electric-violet transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                expand_more
              </span>
            </button>
          </div>

          {downloadMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-md bg-dark-surface-container border border-dark-outline-variant shadow-xl z-40 py-1">
              <button
                type="button"
                onClick={() => {
                  setDownloadMenuOpen(false);
                  downloadVersion(activeVersion);
                }}
                className="w-full px-3 py-2 text-left hover:bg-dark-surface-container-high flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-label text-label-md text-dark-on-surface">
                    Active Version (v{activeVersion?.versionNumber || 1})
                  </div>
                  <div className="font-mono text-mono-sm text-dark-on-surface-variant uppercase">
                    {activeVersion?.format || 'PNG'}
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-[16px] text-dark-primary"
                  aria-hidden="true"
                >
                  download
                </span>
              </button>
              {originalVersion && originalVersion._id !== activeVersion?._id && (
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    downloadVersion(originalVersion);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-dark-surface-container-high border-t border-dark-outline-variant flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-label text-label-md text-dark-on-surface">
                      Original (v{originalVersion.versionNumber})
                    </div>
                    <div className="font-mono text-mono-sm text-dark-on-surface-variant uppercase">
                      {originalVersion.format}
                    </div>
                  </div>
                  <span
                    className="material-symbols-outlined text-[16px] text-dark-on-surface-variant"
                    aria-hidden="true"
                  >
                    download
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
