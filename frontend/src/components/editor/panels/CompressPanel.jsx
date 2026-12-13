import { useState } from 'react';
import * as imageApi from '../../../api/image.api.js';
import { useEditor } from '../../../context/EditorContext.jsx';
import { formatBytes } from '../../../utils/formatters.js';

export default function CompressPanel() {
  const { project, activeVersion, processing, executeToolOperation } = useEditor();

  const [mode, setMode] = useState('custom'); // 'auto' | 'custom'
  const [quality, setQuality] = useState(82);
  const [lastSavings, setLastSavings] = useState(null);

  const sourceBytes = activeVersion?.fileSizeBytes || 0;
  const estimatedBytes =
    mode === 'auto'
      ? Math.round(sourceBytes * 0.55)
      : Math.round(sourceBytes * (quality / 100) * 0.85);

  const handleCompress = async () => {
    const prevBytes = sourceBytes;
    const result = await executeToolOperation({
      apiCall: (sourceVersionId) =>
        imageApi.compressImage(project._id, {
          sourceVersionId,
          mode,
          quality,
        }),
      processingTitle: 'Compressing image...',
      processingSubtitle:
        mode === 'auto'
          ? 'Applying Cloudinary smart auto-optimization'
          : `Optimizing at ${quality}% quality`,
      successMessage: 'Image compressed successfully',
      retryFn: handleCompress,
    });

    if (result?.version && prevBytes > 0) {
      const nextBytes = result.version.fileSizeBytes;
      const pct = Math.round(((prevBytes - nextBytes) / prevBytes) * 100);
      setLastSavings({
        before: prevBytes,
        after: nextBytes,
        pct,
      });
    }
  };

  return (
    <section id="panel-compress" className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-title text-title-lg text-dark-on-surface">Compress Image</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
          Balance visual fidelity against output file weight.
        </p>
      </div>

      <label className="flex items-center justify-between p-3 rounded bg-dark-surface-container border border-dark-outline-variant cursor-pointer">
        <div>
          <span className="font-label text-label-md text-dark-on-surface block">
            Auto optimization
          </span>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            Smart perceptual quality
          </span>
        </div>
        <input
          type="checkbox"
          checked={mode === 'auto'}
          onChange={(e) => setMode(e.target.checked ? 'auto' : 'custom')}
          className="rounded border-dark-outline-variant bg-dark-surface text-electric-violet focus:ring-electric-violet"
        />
      </label>

      <label className={`flex flex-col gap-gutter-xs ${mode === 'auto' ? 'opacity-50' : ''}`}>
        <div className="flex items-center justify-between">
          <span className="font-label text-label-md text-dark-on-surface">Quality</span>
          <span id="qualityVal" className="font-mono text-mono-sm text-dark-primary tabular-nums">
            {mode === 'auto' ? 'Auto' : `${quality}%`}
          </span>
        </div>
        <input
          id="qualitySlider"
          type="range"
          min={10}
          max={100}
          value={quality}
          disabled={mode === 'auto'}
          onChange={(e) => setQuality(Number(e.target.value))}
          className="w-full h-1.5 bg-dark-surface-container-high rounded-full appearance-none cursor-pointer accent-electric-violet"
        />
      </label>

      <div className="p-gutter-md rounded-md bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span className="font-body text-body-sm text-dark-on-surface-variant">Current size</span>
          <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
            {formatBytes(sourceBytes)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            Estimated output
          </span>
          <span id="estOutputSize" className="font-mono text-mono-sm text-success tabular-nums">
            ~{formatBytes(estimatedBytes)}
          </span>
        </div>
        {lastSavings && (
          <div className="pt-2 border-t border-dark-outline-variant flex items-center justify-between">
            <span className="font-body text-body-sm text-dark-on-surface-variant">Last result</span>
            <span className="font-mono text-mono-sm text-success tabular-nums">
              {formatBytes(lastSavings.after)} (
              {lastSavings.pct >= 0
                ? `${lastSavings.pct}% smaller`
                : `${Math.abs(lastSavings.pct)}% larger`}
              )
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        id="applyCompressBtn"
        onClick={handleCompress}
        disabled={processing.active || !activeVersion}
        className="w-full py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-lg transition-colors disabled:opacity-50"
      >
        Compress Image
      </button>
    </section>
  );
}
