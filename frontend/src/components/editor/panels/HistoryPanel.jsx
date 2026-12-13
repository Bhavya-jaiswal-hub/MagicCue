import { useEditor } from '../../../context/EditorContext.jsx';
import { formatBytes, formatRelativeTime } from '../../../utils/formatters.js';

export default function HistoryPanel() {
  const { versions, activeVersion, switchActiveVersion, restoreVersion, processing } = useEditor();

  const orderedVersions = [...versions].reverse();

  return (
    <section id="panel-history" className="flex flex-col gap-gutter-md">
      <div>
        <h2 className="font-title text-title-lg text-dark-on-surface">Version History</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
          Non-destructive timeline. Restoring a past version creates a new copy without deleting
          history.
        </p>
      </div>

      <div className="flex flex-col gap-gutter-sm max-h-[420px] overflow-y-auto pr-1">
        {orderedVersions.map((ver) => {
          const isActive = ver._id === activeVersion?._id;
          return (
            <div
              key={ver._id}
              className={`p-3 rounded-md border flex flex-col gap-2 transition-colors ${
                isActive
                  ? 'border-electric-violet bg-dark-secondary-container/60'
                  : 'border-dark-outline-variant bg-dark-surface-container'
              }`}
            >
              <div className="flex items-start gap-gutter-sm">
                <button
                  type="button"
                  disabled={processing.active}
                  onClick={() => switchActiveVersion(ver._id)}
                  className="w-12 h-12 rounded overflow-hidden checkerboard-dark border border-dark-outline-variant shrink-0"
                  title={`Preview v${ver.versionNumber}`}
                >
                  <img
                    src={ver.cloudinaryUrl}
                    alt={`v${ver.versionNumber}`}
                    className="w-full h-full object-cover"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-dark-on-surface truncate">
                      v{ver.versionNumber} · {ver.label}
                    </span>
                    {isActive && (
                      <span className="px-2 py-0.5 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm shrink-0">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-mono-sm text-dark-on-surface-variant mt-0.5">
                    {ver.width}×{ver.height} · {(ver.format || 'png').toUpperCase()} ·{' '}
                    {formatBytes(ver.fileSizeBytes)}
                  </div>
                  <div className="font-body text-body-sm text-dark-on-surface-variant">
                    {formatRelativeTime(ver.createdAt)}
                  </div>
                </div>
              </div>

              {!isActive && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={processing.active}
                    onClick={() => switchActiveVersion(ver._id)}
                    className="flex-1 py-1.5 px-2 rounded border border-dark-outline-variant bg-dark-surface text-dark-on-surface hover:bg-dark-surface-container-high font-label text-label-sm transition-colors"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={processing.active}
                    onClick={() => restoreVersion(ver._id)}
                    className="flex-1 py-1.5 px-2 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-sm transition-colors"
                  >
                    Restore as New
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
