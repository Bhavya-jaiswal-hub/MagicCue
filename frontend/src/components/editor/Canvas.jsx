import { useEditor } from '../../context/EditorContext.jsx';
import { formatBytes } from '../../utils/formatters.js';
import { BeforeAfterSlider } from '../common/index.js';

export default function Canvas() {
  const {
    project,
    activeVersion,
    originalVersion,
    viewMode,
    setViewMode,
    isPeekingOriginal,
    setIsPeekingOriginal,
    showCheckerboard,
    zoom,
    setZoom,
    liveFilterCss,
    processing,
    errorBanner,
    setErrorBanner,
    toast,
  } = useEditor();

  const displayedVersion =
    viewMode === 'original' || isPeekingOriginal ? originalVersion : activeVersion;

  const isCompareMode =
    viewMode === 'compare' && !isPeekingOriginal && Boolean(originalVersion && activeVersion);

  const handleZoomIn = () => setZoom((prev) => Math.min(200, prev + 15));
  const handleZoomOut = () => setZoom((prev) => Math.max(50, prev - 15));
  const handleZoomFit = () => setZoom(100);

  return (
    <main className="flex-1 bg-dark-background p-gutter-md lg:p-gutter-lg flex flex-col items-center justify-between gap-gutter-md relative overflow-hidden min-w-0">
      {/* Top Canvas Info Pill & View Mode Controls (DISC-01) */}
      <div className="w-full flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded bg-dark-surface border border-dark-outline-variant">
          <span
            id="canvasDimensions"
            className="font-mono text-mono-sm text-dark-on-surface tabular-nums"
          >
            {displayedVersion
              ? `${displayedVersion.width} × ${displayedVersion.height} px`
              : '— × — px'}
          </span>
          <span className="text-dark-outline-variant">·</span>
          <span id="canvasFormat" className="font-mono text-mono-sm text-dark-on-surface-variant">
            {(displayedVersion?.format || 'PNG').toUpperCase()}
          </span>
          {displayedVersion?.fileSizeBytes != null && (
            <>
              <span className="text-dark-outline-variant hidden sm:inline">·</span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant hidden sm:inline tabular-nums">
                {formatBytes(displayedVersion.fileSizeBytes)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-gutter-sm flex-wrap">
          <button
            type="button"
            onPointerDown={() => setIsPeekingOriginal(true)}
            onPointerUp={() => setIsPeekingOriginal(false)}
            onPointerLeave={() => setIsPeekingOriginal(false)}
            onPointerCancel={() => setIsPeekingOriginal(false)}
            className={`px-2.5 py-1.5 rounded border font-label text-label-sm inline-flex items-center gap-1 transition-colors select-none ${
              isPeekingOriginal
                ? 'border-electric-violet bg-dark-secondary-container text-dark-on-secondary-container'
                : 'border-dark-outline-variant bg-dark-surface text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
            title="Press and hold to peek at original v1"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              visibility
            </span>
            <span className="hidden sm:inline">Hold for Original</span>
          </button>

          <div className="inline-flex items-center p-1 rounded bg-dark-surface border border-dark-outline-variant">
            <button
              type="button"
              id="viewEditedBtn"
              onClick={() => setViewMode('edited')}
              className={`px-2.5 sm:px-3 py-1 rounded font-label text-label-md transition-colors ${
                viewMode === 'edited'
                  ? 'bg-dark-primary-container text-dark-on-primary-container'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Edited
            </button>
            <button
              type="button"
              id="viewCompareBtn"
              onClick={() => setViewMode('compare')}
              className={`px-2.5 sm:px-3 py-1 rounded font-label text-label-md transition-colors ${
                viewMode === 'compare'
                  ? 'bg-dark-primary-container text-dark-on-primary-container'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Compare
            </button>
            <button
              type="button"
              id="viewOriginalBtn"
              onClick={() => setViewMode('original')}
              className={`px-2.5 sm:px-3 py-1 rounded font-label text-label-md transition-colors ${
                viewMode === 'original'
                  ? 'bg-dark-primary-container text-dark-on-primary-container'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Original
            </button>
          </div>
        </div>
      </div>

      {/* Non-blocking Error Banner with Retry */}
      {errorBanner && (
        <div
          role="alert"
          className="w-full max-w-2xl px-4 py-2.5 rounded-md bg-dark-error-container/30 border border-dark-error/40 text-dark-on-surface flex items-center justify-between gap-gutter-sm"
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="material-symbols-outlined text-[18px] text-dark-error shrink-0">
              error
            </span>
            <p className="font-body text-body-sm truncate">{errorBanner.message}</p>
          </div>
          <div className="flex items-center gap-gutter-xs shrink-0">
            {errorBanner.retryAction && (
              <button
                type="button"
                onClick={() => {
                  const fn = errorBanner.retryAction;
                  setErrorBanner(null);
                  fn();
                }}
                className="px-2.5 py-1 rounded bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm hover:bg-electric-violet"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="p-1 text-dark-on-surface-variant hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Main Image Stage */}
      <div
        id="canvasStage"
        className={`relative w-full max-w-2xl aspect-[4/3] rounded-md overflow-hidden border border-dark-outline-variant ${
          showCheckerboard ? 'checkerboard-dark' : 'bg-dark-surface-container-lowest'
        } flex items-center justify-center shadow-lg`}
      >
        {isCompareMode ? (
          <div
            className="w-full h-full transition-transform duration-state-change"
            style={{ transform: `scale(${zoom / 100})` }}
          >
            <BeforeAfterSlider
              beforeSrc={originalVersion.cloudinaryUrl}
              afterSrc={activeVersion.cloudinaryUrl}
              beforeLabel="Original (v1)"
              afterLabel={`v${activeVersion.versionNumber}`}
              alt={project?.name || 'Image comparison'}
              theme="dark"
              className="w-full h-full"
            />
          </div>
        ) : (
          displayedVersion && (
            <img
              id="canvasImage"
              src={displayedVersion.cloudinaryUrl}
              alt={project?.name || 'Canvas preview'}
              style={{
                transform: `scale(${zoom / 100})`,
                filter:
                  viewMode === 'edited' && !isPeekingOriginal && liveFilterCss
                    ? liveFilterCss
                    : undefined,
              }}
              className="w-full h-full object-contain transition-transform duration-state-change"
            />
          )
        )}

        {/* Processing Overlay */}
        {processing.active && (
          <div
            id="processingOverlay"
            className="absolute inset-0 bg-almost-black/80 flex flex-col items-center justify-center gap-gutter-sm p-gutter-lg text-center z-20"
          >
            <div className="w-10 h-10 rounded-full border-2 border-electric-violet border-t-transparent animate-spin" />
            <p className="font-title text-title-md text-dark-on-surface">{processing.title}</p>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              {processing.subtitle}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Canvas Zoom & Fit Controls */}
      <div className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-dark-surface border border-dark-outline-variant shadow-md">
        <button
          type="button"
          id="zoomOutBtn"
          onClick={handleZoomOut}
          disabled={zoom <= 50}
          aria-label="Zoom out"
          className="w-7 h-7 rounded-full hover:bg-dark-surface-container text-dark-on-surface inline-flex items-center justify-center disabled:opacity-40"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            remove
          </span>
        </button>
        <span
          id="zoomReadout"
          className="font-mono text-mono-sm text-dark-on-surface px-2 tabular-nums"
        >
          {zoom}%
        </span>
        <button
          type="button"
          id="zoomInBtn"
          onClick={handleZoomIn}
          disabled={zoom >= 200}
          aria-label="Zoom in"
          className="w-7 h-7 rounded-full hover:bg-dark-surface-container text-dark-on-surface inline-flex items-center justify-center disabled:opacity-40"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
        </button>
        <div className="h-4 w-px bg-dark-outline-variant mx-1" />
        <button
          type="button"
          id="zoomFitBtn"
          onClick={handleZoomFit}
          className="px-2.5 py-1 rounded-full hover:bg-dark-surface-container font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface transition-colors"
        >
          Fit
        </button>
      </div>

      {/* Editor Toast Notification */}
      {toast && (
        <div
          id="editorToast"
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-md bg-dark-surface-container-high border border-electric-violet text-dark-on-surface shadow-lg flex items-center gap-gutter-sm"
        >
          <span
            className={`material-symbols-outlined text-[18px] ${
              toast.type === 'error'
                ? 'text-dark-error'
                : toast.type === 'info'
                  ? 'text-dark-primary'
                  : 'text-success'
            }`}
            aria-hidden="true"
          >
            {toast.type === 'error' ? 'error' : toast.type === 'info' ? 'info' : 'check_circle'}
          </span>
          <span id="editorToastMsg" className="font-label text-label-md">
            {toast.message}
          </span>
        </div>
      )}
    </main>
  );
}
