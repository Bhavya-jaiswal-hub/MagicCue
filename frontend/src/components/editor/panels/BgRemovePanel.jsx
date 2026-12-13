import * as imageApi from '../../../api/image.api.js';
import { useEditor } from '../../../context/EditorContext.jsx';
import useAuth from '../../../hooks/useAuth.js';

export default function BgRemovePanel() {
  const {
    project,
    activeVersion,
    showCheckerboard,
    setShowCheckerboard,
    processing,
    executeToolOperation,
    downloadVersion,
  } = useEditor();
  const { usage } = useAuth();

  const remainingAiCredits = usage
    ? Math.max(0, (usage.aiCreditsLimit ?? 0) - (usage.aiCreditsUsed ?? 0))
    : null;

  const handleRemoveBg = () => {
    executeToolOperation({
      apiCall: (sourceVersionId) => imageApi.removeBackground(project._id, sourceVersionId),
      processingTitle: 'Removing background with ClearBackdrop AI...',
      processingSubtitle: 'Refining edge detail and alpha mask',
      successMessage: 'Background removed successfully',
      retryFn: handleRemoveBg,
    });
  };

  return (
    <section id="panel-bg" className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-title text-title-lg text-dark-on-surface">Background Removal</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
          Isolate the primary subject with one-click ClearBackdrop AI masking (1 AI credit).
        </p>
      </div>

      <label className="p-gutter-md rounded-md bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between cursor-pointer">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-8 h-8 rounded checkerboard-dark border border-dark-outline-variant shrink-0" />
          <div>
            <div className="font-label text-label-md text-dark-on-surface">Transparent Grid</div>
            <div className="font-body text-body-sm text-dark-on-surface-variant">
              Alpha channel preview
            </div>
          </div>
        </div>
        <input
          type="checkbox"
          checked={showCheckerboard}
          onChange={(e) => setShowCheckerboard(e.target.checked)}
          aria-label="Show transparent checkerboard"
          className="rounded border-dark-outline-variant bg-dark-surface text-electric-violet focus:ring-electric-violet"
        />
      </label>

      {remainingAiCredits !== null && (
        <div className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between">
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            Remaining AI credits
          </span>
          <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
            {remainingAiCredits}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          id="removeBgAction"
          onClick={handleRemoveBg}
          disabled={processing.active || !activeVersion}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-lg transition-colors shadow-sm disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_fix_high
          </span>
          <span>Remove Background</span>
        </button>

        <button
          type="button"
          onClick={() => downloadVersion(activeVersion)}
          disabled={processing.active || !activeVersion}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high font-label text-label-lg transition-colors disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            download
          </span>
          <span>Download {(activeVersion?.format || 'PNG').toUpperCase()}</span>
        </button>
      </div>
    </section>
  );
}
