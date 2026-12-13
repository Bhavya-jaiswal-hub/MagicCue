import { Link, useParams, useSearchParams } from 'react-router-dom';
import { UpgradeModal } from '../components/common/index.js';
import Canvas from '../components/editor/Canvas.jsx';
import RightPanel from '../components/editor/RightPanel.jsx';
import StudioHeader from '../components/editor/StudioHeader.jsx';
import ToolRail from '../components/editor/ToolRail.jsx';
import { EditorProvider, useEditor } from '../context/EditorContext.jsx';

function EditorWorkspaceShell() {
  const { loading, loadError, reloadProject, quotaModal, setQuotaModal } = useEditor();

  if (loading) {
    return (
      <div className="dark min-h-screen bg-dark-background text-dark-on-background flex flex-col">
        <div className="h-14 bg-dark-surface border-b border-dark-outline-variant px-gutter-md flex items-center justify-between">
          <div className="h-5 w-48 rounded bg-dark-surface-container animate-pulse" />
          <div className="h-8 w-28 rounded bg-dark-surface-container animate-pulse" />
        </div>
        <div className="flex-1 flex items-center justify-center p-gutter-lg">
          <div className="flex flex-col items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded-full border-2 border-electric-violet border-t-transparent animate-spin" />
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Loading editor workspace...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="dark min-h-screen bg-dark-background text-dark-on-background flex items-center justify-center p-gutter-lg">
        <div className="max-w-md w-full p-gutter-lg rounded-lg bg-dark-surface border border-dark-outline-variant flex flex-col gap-gutter-md text-center">
          <span
            className="material-symbols-outlined text-[40px] text-dark-error mx-auto"
            aria-hidden="true"
          >
            broken_image
          </span>
          <h1 className="font-headline text-title-lg text-dark-on-surface">
            Unable to open project
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">{loadError}</p>
          <div className="flex items-center justify-center gap-gutter-sm pt-2">
            <button
              type="button"
              onClick={reloadProject}
              className="px-4 py-2 rounded border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high font-label text-label-md"
            >
              Retry
            </button>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-md"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dark min-h-screen bg-dark-background text-dark-on-background font-body antialiased flex flex-col overflow-x-hidden">
      <StudioHeader />
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <ToolRail />
        <Canvas />
        <RightPanel />
      </div>

      <UpgradeModal
        isOpen={quotaModal.open}
        onClose={() => setQuotaModal({ open: false, message: '' })}
        theme="dark"
        message={quotaModal.message}
      />
    </div>
  );
}

export default function Editor() {
  const { projectId } = useParams();
  const [searchParams] = useSearchParams();
  const initialTool = searchParams.get('tool') || 'bg';

  return (
    <EditorProvider projectId={projectId} initialTool={initialTool}>
      <EditorWorkspaceShell />
    </EditorProvider>
  );
}
