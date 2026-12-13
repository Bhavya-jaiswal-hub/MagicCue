import { useEffect, useState } from 'react';
import * as imageApi from '../../../api/image.api.js';
import { useEditor } from '../../../context/EditorContext.jsx';

const FILTER_PRESETS = [
  { key: 'none', label: 'Original', css: '' },
  { key: 'crisp', label: 'Studio Crisp', css: 'contrast(112%) saturate(108%)' },
  { key: 'mono', label: 'Mono', css: 'grayscale(100%)' },
  { key: 'sepia', label: 'Sepia', css: 'sepia(80%)' },
  { key: 'vivid', label: 'Vivid', css: 'saturate(145%) contrast(106%)' },
  { key: 'warm', label: 'Warm', css: 'sepia(25%) brightness(104%)' },
];

const DEFAULT_ADJUSTMENTS = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
};

export default function FilterPanel() {
  const { project, activeVersion, processing, setLiveFilterCss, executeToolOperation } =
    useEditor();

  const [preset, setPreset] = useState('none');
  const [adjustments, setAdjustments] = useState(DEFAULT_ADJUSTMENTS);

  useEffect(() => {
    const presetObj = FILTER_PRESETS.find((p) => p.key === preset);
    const presetCss = presetObj?.css || '';
    const sliderCss = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%) blur(${adjustments.blur}px)`;
    const isBaseline =
      preset === 'none' &&
      adjustments.brightness === 100 &&
      adjustments.contrast === 100 &&
      adjustments.saturation === 100 &&
      adjustments.blur === 0;

    setLiveFilterCss(isBaseline ? '' : `${presetCss} ${sliderCss}`.trim());
  }, [preset, adjustments, setLiveFilterCss]);

  useEffect(() => () => setLiveFilterCss(''), [setLiveFilterCss]);

  const handleReset = () => {
    setPreset('none');
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setLiveFilterCss('');
  };

  const handleApplyFilter = async () => {
    const result = await executeToolOperation({
      apiCall: (sourceVersionId) =>
        imageApi.filterImage(project._id, {
          sourceVersionId,
          preset,
          adjustments,
        }),
      processingTitle: 'Applying filters...',
      processingSubtitle: 'Rendering persistent version in Cloudinary',
      successMessage: 'Filters applied as new version',
      retryFn: handleApplyFilter,
    });

    if (result) {
      setPreset('none');
      setAdjustments(DEFAULT_ADJUSTMENTS);
    }
  };

  return (
    <section id="panel-filters" className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-lg text-dark-on-surface">Filters</h2>
        <button
          type="button"
          id="resetFiltersBtn"
          onClick={handleReset}
          className="font-label text-label-md text-dark-primary hover:underline"
        >
          Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-gutter-xs">
        {FILTER_PRESETS.map((item) => {
          const isSelected = preset === item.key;
          return (
            <button
              key={item.key}
              type="button"
              data-filter-preset={item.key}
              onClick={() => setPreset(item.key)}
              className={`p-2 rounded border font-label text-label-sm transition-colors ${
                isSelected
                  ? 'border-electric-violet bg-dark-secondary-container text-dark-on-secondary-container'
                  : 'border-dark-outline-variant bg-dark-surface-container text-dark-on-surface hover:border-electric-violet'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <label className="flex flex-col gap-1">
          <div className="flex justify-between font-label text-label-md">
            <span className="text-dark-on-surface">Brightness</span>
            <span id="valBright" className="font-mono text-mono-sm text-dark-primary tabular-nums">
              {adjustments.brightness}%
            </span>
          </div>
          <input
            id="fBright"
            type="range"
            min={50}
            max={150}
            value={adjustments.brightness}
            onChange={(e) =>
              setAdjustments((prev) => ({ ...prev, brightness: Number(e.target.value) }))
            }
            className="w-full h-1.5 bg-dark-surface-container-high rounded-full appearance-none cursor-pointer accent-electric-violet"
          />
        </label>

        <label className="flex flex-col gap-1">
          <div className="flex justify-between font-label text-label-md">
            <span className="text-dark-on-surface">Contrast</span>
            <span
              id="valContrast"
              className="font-mono text-mono-sm text-dark-primary tabular-nums"
            >
              {adjustments.contrast}%
            </span>
          </div>
          <input
            id="fContrast"
            type="range"
            min={50}
            max={150}
            value={adjustments.contrast}
            onChange={(e) =>
              setAdjustments((prev) => ({ ...prev, contrast: Number(e.target.value) }))
            }
            className="w-full h-1.5 bg-dark-surface-container-high rounded-full appearance-none cursor-pointer accent-electric-violet"
          />
        </label>

        <label className="flex flex-col gap-1">
          <div className="flex justify-between font-label text-label-md">
            <span className="text-dark-on-surface">Saturation</span>
            <span id="valSat" className="font-mono text-mono-sm text-dark-primary tabular-nums">
              {adjustments.saturation}%
            </span>
          </div>
          <input
            id="fSat"
            type="range"
            min={0}
            max={200}
            value={adjustments.saturation}
            onChange={(e) =>
              setAdjustments((prev) => ({ ...prev, saturation: Number(e.target.value) }))
            }
            className="w-full h-1.5 bg-dark-surface-container-high rounded-full appearance-none cursor-pointer accent-electric-violet"
          />
        </label>

        <label className="flex flex-col gap-1">
          <div className="flex justify-between font-label text-label-md">
            <span className="text-dark-on-surface">Blur</span>
            <span id="valBlur" className="font-mono text-mono-sm text-dark-primary tabular-nums">
              {adjustments.blur} px
            </span>
          </div>
          <input
            id="fBlur"
            type="range"
            min={0}
            max={10}
            value={adjustments.blur}
            onChange={(e) => setAdjustments((prev) => ({ ...prev, blur: Number(e.target.value) }))}
            className="w-full h-1.5 bg-dark-surface-container-high rounded-full appearance-none cursor-pointer accent-electric-violet"
          />
        </label>
      </div>

      {/* Explicit Apply Filter CTA (DISC-02) */}
      <button
        type="button"
        id="applyFilterBtn"
        onClick={handleApplyFilter}
        disabled={processing.active || !activeVersion}
        className="w-full py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-lg transition-colors disabled:opacity-50"
      >
        Apply Filter
      </button>
    </section>
  );
}
