import { useEffect, useState } from 'react';
import { Button } from '../common/index.js';
import { formatBytes } from '../../utils/formatters.js';
import { TOOL_BY_KEY } from '../../utils/tools.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/**
 * Dashboard drag-and-drop upload zone with client-side MIME/size pre-check,
 * determinate upload progress, and DISC-04 selected-tool context banner.
 */
export default function UploadDropzone({
  fileInputRef,
  selectedToolKey = null,
  onClearTool,
  maxUploadSizeBytes,
  dropzoneRef,
  onUploadFile,
  uploading = false,
  uploadProgress = 0,
  uploadStatusText = '',
  uploadError = null,
  onCancelUpload,
  onResetUploadError,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [clientError, setClientError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const effectiveMaxBytes =
    Number.isFinite(maxUploadSizeBytes) && maxUploadSizeBytes > 0
      ? maxUploadSizeBytes
      : DEFAULT_MAX_UPLOAD_BYTES;
  const maxSizeLabel = formatBytes(effectiveMaxBytes);
  const activeTool = selectedToolKey ? TOOL_BY_KEY[selectedToolKey] : null;
  const displayedError = clientError || uploadError?.message || '';

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const validateAndUploadFile = (file) => {
    if (!file || uploading) return;

    onResetUploadError?.();

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setClientError('Unsupported file format. Please choose a JPG, PNG, or WEBP image.');
      setSelectedFile(null);
      setPreviewUrl('');
      return;
    }

    if (file.size > effectiveMaxBytes) {
      setClientError(`File exceeds the ${maxSizeLabel} limit for your current plan.`);
      setSelectedFile(null);
      setPreviewUrl('');
      return;
    }

    setClientError('');
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    onUploadFile?.(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    validateAndUploadFile(file);
    if (event.target) {
      event.target.value = '';
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!uploading) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    const file = event.dataTransfer?.files?.[0];
    validateAndUploadFile(file);
  };

  const handleCancel = (event) => {
    event.stopPropagation();
    onCancelUpload?.();
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
    }
  };

  const openFilePicker = () => {
    if (uploading) return;
    fileInputRef?.current?.click();
  };

  const dropzoneBorderClass = isDragOver
    ? 'border-electric-violet bg-light-secondary-container/25'
    : activeTool
      ? 'border-electric-violet bg-light-surface-container-lowest'
      : 'border-light-outline-variant hover:border-electric-violet bg-light-surface-container-lowest';

  return (
    <section aria-label="Upload image" ref={dropzoneRef} tabIndex={-1} className="outline-none">
      {activeTool && (
        <div className="mb-gutter-sm px-gutter-md py-2.5 rounded-md bg-light-secondary-container/60 border border-electric-violet/30 flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm text-light-on-secondary-container">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {activeTool.icon}
            </span>
            <p className="font-label text-label-md">
              Upload an image to open it in{' '}
              <span className="font-semibold">{activeTool.sidebarLabel}</span>
            </p>
          </div>
          {onClearTool && (
            <button
              type="button"
              onClick={onClearTool}
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Clear tool
            </button>
          )}
        </div>
      )}

      <div
        id="dropZone"
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFilePicker();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-busy={uploading}
        className={`border-2 border-dashed rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md transition-colors duration-state-change ${
          uploading ? 'cursor-wait' : 'cursor-pointer'
        } ${dropzoneBorderClass}`}
      >
        <input
          ref={fileInputRef}
          id="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={uploading}
          className="sr-only"
          aria-label="Choose an image file to upload"
        />

        {uploading && selectedFile ? (
          <div
            className="w-full max-w-xl flex flex-col gap-gutter-md text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-gutter-md">
              {previewUrl && (
                <div className="w-16 h-16 rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                  <img
                    src={previewUrl}
                    alt={selectedFile.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-title text-title-md text-light-on-surface truncate">
                  {selectedFile.name}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {uploadStatusText || 'Securing original image...'}
                </p>
              </div>
              <span className="font-mono text-mono-sm font-semibold text-light-primary tabular-nums shrink-0">
                {uploadProgress}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={uploadProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Image upload progress"
              className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden"
            >
              <div
                className="h-full bg-electric-violet transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {formatBytes(selectedFile.size)}
              </span>
              {uploadProgress < 100 && onCancelUpload && (
                <Button variant="ghost" size="sm" onClick={handleCancel}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-md bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                cloud_upload
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Drop an image here to start editing
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Supports JPG, PNG, WEBP · Maximum file size {maxSizeLabel}
              </p>
            </div>
            <Button
              variant="primary"
              icon="add_photo_alternate"
              onClick={(e) => {
                e.stopPropagation();
                openFilePicker();
              }}
            >
              Upload Image
            </Button>
          </>
        )}

        {displayedError && (
          <p
            role="alert"
            className="font-label text-label-md text-light-error bg-light-error-container/60 px-3 py-1.5 rounded"
          >
            {displayedError}
          </p>
        )}
      </div>
    </section>
  );
}
