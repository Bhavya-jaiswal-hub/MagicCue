import { useState } from 'react';
import { Link } from 'react-router-dom';
import { downloadVersionFile } from '../../api/image.api.js';
import { formatRelativeTime } from '../../utils/formatters.js';

/**
 * Recent project card matching design/screens/dashboard/code.html.
 */
export default function ProjectCard({ project }) {
  const [downloading, setDownloading] = useState(false);
  const projectId = project?._id || project?.id;
  const activeVersionId = project?.activeVersionId;
  const title = project?.name || project?.title || 'Untitled Project';
  const format = (project?.activeFormat || project?.format || 'PNG').toUpperCase();
  const thumbnailUrl = project?.thumbnailUrl || project?.activeImageUrl || '';
  const updatedLabel = formatRelativeTime(project?.updatedAt);
  const downloadUrl = project?.downloadUrl || thumbnailUrl;

  const handleDownload = async () => {
    if (!projectId || !activeVersionId) return;
    setDownloading(true);
    try {
      await downloadVersionFile(
        projectId,
        activeVersionId,
        `${title.replace(/[^a-zA-Z0-9-_]+/g, '-').toLowerCase()}.${format.toLowerCase()}`
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm flex flex-col justify-between h-full">
      <div>
        <div className="aspect-[4/3] bg-light-surface-container-low overflow-hidden flex items-center justify-center">
          {thumbnailUrl ? (
            <img src={thumbnailUrl} alt={title} className="w-full h-full object-cover" />
          ) : (
            <span
              className="material-symbols-outlined text-[32px] text-light-outline"
              aria-hidden="true"
            >
              image
            </span>
          )}
        </div>
        <div className="p-gutter-md">
          <h3 className="font-title text-title-md text-light-on-surface truncate">{title}</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
            Edited {updatedLabel} · {format}
          </p>
        </div>
      </div>

      <footer className="px-gutter-md pb-gutter-md flex items-center justify-between gap-gutter-sm">
        <Link
          to={projectId ? `/editor/${projectId}` : '/projects'}
          className="flex-1 inline-flex items-center justify-center px-3 py-1.5 rounded bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary transition-colors duration-state-change"
        >
          Open
        </Link>
        {projectId && activeVersionId ? (
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            aria-label={`Download ${title}`}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change inline-flex items-center justify-center disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {downloading ? 'hourglass_top' : 'download'}
            </span>
          </button>
        ) : downloadUrl ? (
          <a
            href={downloadUrl}
            download={title}
            aria-label={`Download ${title}`}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change inline-flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-label={`Download ${title}`}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-outline opacity-50 cursor-not-allowed inline-flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
          </button>
        )}
      </footer>
    </article>
  );
}
