import { useEditor } from '../../context/EditorContext.jsx';

const PRIMARY_TOOLS = [
  { key: 'bg', label: 'Remove BG', icon: 'layers_clear' },
  { key: 'resize', label: 'Resize', icon: 'aspect_ratio' },
  { key: 'compress', label: 'Compress', icon: 'compress' },
  { key: 'filters', label: 'Filters', icon: 'tune' },
  { key: 'convert', label: 'Convert', icon: 'transform' },
];

export default function ToolRail() {
  const { activeTool, setActiveTool } = useEditor();

  const buttonClass = (isActive) =>
    `min-w-[60px] lg:w-16 py-2 lg:py-2.5 px-1 rounded-md flex flex-col items-center gap-1 transition-colors shrink-0 ${
      isActive
        ? 'bg-dark-secondary-container text-dark-on-secondary-container border border-electric-violet'
        : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface border border-transparent'
    }`;

  return (
    <aside
      aria-label="Editing tools"
      className="bg-dark-surface border-b lg:border-b-0 lg:border-r border-dark-outline-variant p-gutter-sm flex lg:flex-col items-center justify-between lg:justify-start gap-gutter-xs lg:w-20 shrink-0 overflow-x-auto"
    >
      <div className="flex lg:flex-col items-center gap-gutter-xs">
        {PRIMARY_TOOLS.map((tool) => (
          <button
            key={tool.key}
            type="button"
            data-editor-tool={tool.key}
            onClick={() => setActiveTool(tool.key)}
            aria-pressed={activeTool === tool.key}
            className={buttonClass(activeTool === tool.key)}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {tool.icon}
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">{tool.label}</span>
          </button>
        ))}
      </div>

      <div className="hidden lg:block w-10 h-px bg-dark-outline-variant my-1 shrink-0" />

      <button
        type="button"
        data-editor-tool="history"
        onClick={() => setActiveTool('history')}
        aria-pressed={activeTool === 'history'}
        className={buttonClass(activeTool === 'history')}
      >
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
          history
        </span>
        <span className="font-label text-label-sm whitespace-nowrap">History</span>
      </button>
    </aside>
  );
}
