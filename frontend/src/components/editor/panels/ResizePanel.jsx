import { useEffect, useState } from 'react';
import * as imageApi from '../../../api/image.api.js';
import { useEditor } from '../../../context/EditorContext.jsx';

export default function ResizePanel() {
  const { project, activeVersion, processing, executeToolOperation } = useEditor();

  const [width, setWidth] = useState(activeVersion?.width || 1080);
  const [height, setHeight] = useState(activeVersion?.height || 1080);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState(true);
  const [fitMode, setFitMode] = useState('fit');

  useEffect(() => {
    if (activeVersion?.width && activeVersion?.height) {
      setWidth(activeVersion.width);
      setHeight(activeVersion.height);
    }
  }, [activeVersion?._id, activeVersion?.width, activeVersion?.height]);

  const aspectRatio =
    activeVersion?.width && activeVersion?.height ? activeVersion.width / activeVersion.height : 1;

  const handleWidthChange = (raw) => {
    const nextW = Number.parseInt(raw, 10);
    if (Number.isNaN(nextW)) {
      setWidth('');
      return;
    }
    setWidth(nextW);
    if (maintainAspectRatio && nextW > 0) {
      setHeight(Math.max(16, Math.min(8000, Math.round(nextW / aspectRatio))));
    }
  };

  const handleHeightChange = (raw) => {
    const nextH = Number.parseInt(raw, 10);
    if (Number.isNaN(nextH)) {
      setHeight('');
      return;
    }
    setHeight(nextH);
    if (maintainAspectRatio && nextH > 0) {
      setWidth(Math.max(16, Math.min(8000, Math.round(nextH * aspectRatio))));
    }
  };

  const applyPreset = (presetW, presetH) => {
    setMaintainAspectRatio(false);
    setWidth(presetW);
    setHeight(presetH);
  };

  const parsedW = Number.parseInt(width, 10);
  const parsedH = Number.parseInt(height, 10);
  const isValid =
    Number.isInteger(parsedW) &&
    parsedW >= 16 &&
    parsedW <= 8000 &&
    Number.isInteger(parsedH) &&
    parsedH >= 16 &&
    parsedH <= 8000;

  const handleApplyResize = () => {
    if (!isValid) return;
    executeToolOperation({
      apiCall: (sourceVersionId) =>
        imageApi.resizeImage(project._id, {
          sourceVersionId,
          width: parsedW,
          height: parsedH,
          maintainAspectRatio,
          fitMode: maintainAspectRatio ? fitMode : 'scale',
        }),
      processingTitle: `Resizing to ${parsedW} × ${parsedH} px...`,
      processingSubtitle: 'Persisting resized image version in Cloudinary',
      successMessage: `Resized to ${parsedW} × ${parsedH} px`,
      retryFn: handleApplyResize,
    });
  };

  return (
    <section id="panel-resize" className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-title text-title-lg text-dark-on-surface">Resize Image</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
          Set custom pixel dimensions (16–8000 px) or pick a preset.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-dark-on-surface-variant">Width (px)</span>
          <input
            id="resizeW"
            type="number"
            min={16}
            max={8000}
            value={width}
            onChange={(e) => handleWidthChange(e.target.value)}
            className="w-full rounded border border-dark-outline-variant bg-dark-surface-container px-3 py-2 font-mono text-mono-sm text-dark-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-dark-on-surface-variant">Height (px)</span>
          <input
            id="resizeH"
            type="number"
            min={16}
            max={8000}
            value={height}
            onChange={(e) => handleHeightChange(e.target.value)}
            className="w-full rounded border border-dark-outline-variant bg-dark-surface-container px-3 py-2 font-mono text-mono-sm text-dark-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          />
        </label>
      </div>

      <label className="flex items-center justify-between p-3 rounded bg-dark-surface-container border border-dark-outline-variant cursor-pointer">
        <span className="font-label text-label-md text-dark-on-surface">Maintain aspect ratio</span>
        <input
          type="checkbox"
          checked={maintainAspectRatio}
          onChange={(e) => setMaintainAspectRatio(e.target.checked)}
          className="rounded border-dark-outline-variant bg-dark-surface text-electric-violet focus:ring-electric-violet"
        />
      </label>

      {maintainAspectRatio && (
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-dark-on-surface-variant">Fit mode</span>
          <select
            value={fitMode}
            onChange={(e) => setFitMode(e.target.value)}
            className="w-full rounded border border-dark-outline-variant bg-dark-surface-container px-3 py-2 font-label text-label-md text-dark-on-surface focus:border-electric-violet focus:outline-none"
          >
            <option value="fit">Fit inside bounds</option>
            <option value="fill">Fill &amp; crop edges</option>
            <option value="crop">Center crop</option>
          </select>
        </label>
      )}

      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-dark-on-surface-variant">
          Preset dimensions
        </span>
        <div className="grid grid-cols-2 gap-gutter-xs">
          <button
            type="button"
            data-preset="1080x1080"
            onClick={() => applyPreset(1080, 1080)}
            className="p-2 rounded border border-dark-outline-variant bg-dark-surface-container hover:border-electric-violet text-left transition-colors"
          >
            <div className="font-label text-label-md text-dark-on-surface">Square 1:1</div>
            <div className="font-mono text-mono-sm text-dark-on-surface-variant">1080 × 1080</div>
          </button>
          <button
            type="button"
            data-preset="1920x1080"
            onClick={() => applyPreset(1920, 1080)}
            className="p-2 rounded border border-dark-outline-variant bg-dark-surface-container hover:border-electric-violet text-left transition-colors"
          >
            <div className="font-label text-label-md text-dark-on-surface">HD 16:9</div>
            <div className="font-mono text-mono-sm text-dark-on-surface-variant">1920 × 1080</div>
          </button>
        </div>
      </div>

      <button
        type="button"
        id="applyResizeBtn"
        onClick={handleApplyResize}
        disabled={!isValid || processing.active}
        className="w-full py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-lg transition-colors disabled:opacity-50"
      >
        Apply Resize
      </button>
    </section>
  );
}
