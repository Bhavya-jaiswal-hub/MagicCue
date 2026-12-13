import { useEffect, useState } from 'react';
import * as imageApi from '../../../api/image.api.js';
import { useEditor } from '../../../context/EditorContext.jsx';

const FORMAT_OPTIONS = [
  { key: 'png', label: 'PNG', description: 'Lossless with transparency' },
  { key: 'jpg', label: 'JPG', description: 'Compact for photography' },
  { key: 'webp', label: 'WEBP', description: 'Modern web-optimized format' },
  { key: 'avif', label: 'AVIF', description: 'Next-gen high-efficiency compression' },
];

export default function ConvertPanel() {
  const { project, activeVersion, processing, executeToolOperation } = useEditor();
  const [targetFormat, setTargetFormat] = useState(
    (activeVersion?.format || 'png').toLowerCase() === 'jpeg'
      ? 'jpg'
      : (activeVersion?.format || 'png').toLowerCase()
  );

  useEffect(() => {
    if (activeVersion?.format) {
      const normalized = activeVersion.format.toLowerCase();
      setTargetFormat(normalized === 'jpeg' ? 'jpg' : normalized);
    }
  }, [activeVersion?._id, activeVersion?.format]);

  const handleConvert = () => {
    executeToolOperation({
      apiCall: (sourceVersionId) =>
        imageApi.convertImage(project._id, {
          sourceVersionId,
          targetFormat,
        }),
      processingTitle: `Converting to ${targetFormat.toUpperCase()}...`,
      processingSubtitle: 'Generating converted version in Cloudinary',
      successMessage: `Converted to ${targetFormat.toUpperCase()}`,
      retryFn: handleConvert,
    });
  };

  return (
    <section id="panel-convert" className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-title text-title-lg text-dark-on-surface">Format Conversion</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
          Choose the target file format for export.
        </p>
      </div>

      <div className="flex flex-col gap-gutter-xs">
        {FORMAT_OPTIONS.map((opt) => {
          const isSelected = targetFormat === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              data-format-opt={opt.label}
              onClick={() => setTargetFormat(opt.key)}
              className={`p-3 rounded border text-left flex items-center justify-between transition-colors ${
                isSelected
                  ? 'border-electric-violet bg-dark-secondary-container'
                  : 'border-dark-outline-variant bg-dark-surface-container hover:border-electric-violet'
              }`}
            >
              <div>
                <div className="font-title text-title-md text-dark-on-surface">{opt.label}</div>
                <div className="font-body text-body-sm text-dark-on-surface-variant">
                  {opt.description}
                </div>
              </div>
              {isSelected && (
                <span
                  className="material-symbols-outlined text-[18px] text-dark-primary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
              )}
            </button>
          );
        })}
      </div>

      {targetFormat === 'jpg' && (
        <p className="font-body text-body-sm text-dark-on-surface-variant bg-dark-surface-container border border-dark-outline-variant rounded p-2.5">
          Note: JPG does not support alpha transparency; transparent areas will be flattened.
        </p>
      )}

      <button
        type="button"
        id="applyConvertBtn"
        onClick={handleConvert}
        disabled={processing.active || !activeVersion}
        className="w-full py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet font-label text-label-lg transition-colors disabled:opacity-50"
      >
        Convert Format
      </button>
    </section>
  );
}
