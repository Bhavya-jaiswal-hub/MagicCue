import { useEditor } from '../../context/EditorContext.jsx';
import useAuth from '../../hooks/useAuth.js';
import BgRemovePanel from './panels/BgRemovePanel.jsx';
import CompressPanel from './panels/CompressPanel.jsx';
import ConvertPanel from './panels/ConvertPanel.jsx';
import FilterPanel from './panels/FilterPanel.jsx';
import HistoryPanel from './panels/HistoryPanel.jsx';
import ResizePanel from './panels/ResizePanel.jsx';
import VersionStrip from './VersionStrip.jsx';

const PANEL_BY_TOOL = {
  bg: BgRemovePanel,
  resize: ResizePanel,
  compress: CompressPanel,
  filters: FilterPanel,
  convert: ConvertPanel,
  history: HistoryPanel,
};

export default function RightPanel() {
  const { activeTool } = useEditor();
  const { usage } = useAuth();

  const ActivePanel = PANEL_BY_TOOL[activeTool] || BgRemovePanel;
  const remainingCredits = usage
    ? Math.max(0, (usage.aiCreditsLimit ?? 0) - (usage.aiCreditsUsed ?? 0))
    : 0;

  return (
    <aside
      aria-label="Tool settings"
      className="w-full lg:w-80 bg-dark-surface border-t lg:border-t-0 lg:border-l border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg shrink-0"
    >
      <div className="flex-1 min-h-0 overflow-y-auto">
        <ActivePanel />
      </div>

      <div className="flex flex-col gap-gutter-md shrink-0">
        <VersionStrip />

        {/* Workspace Status Footer */}
        <div className="pt-gutter-md border-t border-dark-outline-variant flex items-center justify-between text-dark-on-surface-variant">
          <span className="font-body text-body-sm">ClearBackdrop AI</span>
          <span className="font-mono text-mono-sm tabular-nums">{remainingCredits} credits</span>
        </div>
      </div>
    </aside>
  );
}
