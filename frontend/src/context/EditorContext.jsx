import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as imageApi from '../api/image.api.js';
import * as projectApi from '../api/project.api.js';
import useAuth from '../hooks/useAuth.js';

const VALID_TOOLS = new Set(['bg', 'resize', 'compress', 'filters', 'convert', 'history']);

const EditorContext = createContext(null);

export function EditorProvider({ projectId, initialTool = 'bg', children }) {
  const { refreshSession } = useAuth();

  const normalizedInitialTool = VALID_TOOLS.has(initialTool) ? initialTool : 'bg';

  const [project, setProject] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [versions, setVersions] = useState([]);
  const [operations, setOperations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [activeTool, setActiveTool] = useState(normalizedInitialTool);
  const [viewMode, setViewMode] = useState('edited'); // 'edited' | 'compare' | 'original'
  const [isPeekingOriginal, setIsPeekingOriginal] = useState(false);
  const [showCheckerboard, setShowCheckerboard] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [liveFilterCss, setLiveFilterCss] = useState('');

  const [processing, setProcessing] = useState({
    active: false,
    title: '',
    subtitle: '',
  });
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'error'
  const [errorBanner, setErrorBanner] = useState(null);
  const [quotaModal, setQuotaModal] = useState({ open: false, message: '' });
  const [toast, setToast] = useState(null);

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await projectApi.getProject(projectId);
      setProject(data.project);
      setOriginalImage(data.originalImage);
      setVersions(data.versions || []);
      setOperations(data.operations || []);
      setUndoStack([]);
      setRedoStack([]);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load project.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (VALID_TOOLS.has(initialTool)) {
      setActiveTool(initialTool);
    }
  }, [initialTool]);

  const activeVersion = useMemo(() => {
    if (!versions.length) return null;
    if (project?.activeVersionId) {
      const match = versions.find((v) => v._id === project.activeVersionId);
      if (match) return match;
    }
    return versions[versions.length - 1];
  }, [versions, project]);

  const originalVersion = useMemo(() => {
    if (!versions.length) return null;
    return versions.find((v) => v.isOriginal) || versions[0];
  }, [versions]);

  const switchActiveVersion = useCallback(
    async (targetVersionId, { skipHistory = false } = {}) => {
      if (!project || !targetVersionId || targetVersionId === activeVersion?._id) return;

      const previousVersionId = activeVersion?._id;
      setSaveStatus('saving');
      try {
        const data = await projectApi.updateProject(project._id, {
          activeVersionId: targetVersionId,
        });
        setProject(data.project);
        setSaveStatus('saved');

        if (!skipHistory && previousVersionId) {
          setUndoStack((prev) => [...prev, previousVersionId]);
          setRedoStack([]);
        }
      } catch (err) {
        setSaveStatus('error');
        showToast(err?.message || 'Failed to switch version', 'error');
      }
    },
    [project, activeVersion, showToast]
  );

  const handleUndo = useCallback(async () => {
    if (!undoStack.length || processing.active) return;
    const prevId = undoStack[undoStack.length - 1];
    const currentId = activeVersion?._id;
    setUndoStack((prev) => prev.slice(0, -1));
    if (currentId) {
      setRedoStack((prev) => [...prev, currentId]);
    }
    await switchActiveVersion(prevId, { skipHistory: true });
  }, [undoStack, processing.active, activeVersion, switchActiveVersion]);

  const handleRedo = useCallback(async () => {
    if (!redoStack.length || processing.active) return;
    const nextId = redoStack[redoStack.length - 1];
    const currentId = activeVersion?._id;
    setRedoStack((prev) => prev.slice(0, -1));
    if (currentId) {
      setUndoStack((prev) => [...prev, currentId]);
    }
    await switchActiveVersion(nextId, { skipHistory: true });
  }, [redoStack, processing.active, activeVersion, switchActiveVersion]);

  const renameProject = useCallback(
    async (newName) => {
      if (!project) return;
      const trimmed = newName.trim();
      if (!trimmed || trimmed === project.name) return;

      setSaveStatus('saving');
      try {
        const data = await projectApi.updateProject(project._id, { name: trimmed });
        setProject(data.project);
        setSaveStatus('saved');
        showToast('Project renamed');
      } catch (err) {
        setSaveStatus('error');
        showToast(err?.message || 'Failed to rename project', 'error');
      }
    },
    [project, showToast]
  );

  const executeToolOperation = useCallback(
    async ({ apiCall, processingTitle, processingSubtitle, successMessage, retryFn }) => {
      if (!project || !activeVersion || processing.active) return null;

      const previousVersionId = activeVersion._id;
      setErrorBanner(null);
      setSaveStatus('saving');
      setProcessing({
        active: true,
        title: processingTitle || 'Processing image...',
        subtitle: processingSubtitle || 'Creating a new non-destructive version',
      });

      try {
        const result = await apiCall(activeVersion._id);
        setProject(result.project);
        setVersions((prev) => [...prev, result.version]);
        if (result.operation) {
          setOperations((prev) => [result.operation, ...prev]);
        }
        setUndoStack((prev) => [...prev, previousVersionId]);
        setRedoStack([]);
        setLiveFilterCss('');
        setViewMode('edited');
        setSaveStatus('saved');
        showToast(successMessage || 'New version created');
        refreshSession();
        return result;
      } catch (err) {
        setSaveStatus('error');
        if (err?.status === 402) {
          setQuotaModal({
            open: true,
            message: err.message || 'You have reached your monthly plan limit.',
          });
        } else {
          setErrorBanner({
            message: err?.message || 'Image processing failed. Please try again.',
            retryAction: retryFn || null,
          });
        }
        return null;
      } finally {
        setProcessing({ active: false, title: '', subtitle: '' });
      }
    },
    [project, activeVersion, processing.active, showToast, refreshSession]
  );

  const restoreVersion = useCallback(
    async (versionId) => {
      if (!project || processing.active) return;
      const previousVersionId = activeVersion?._id;
      setErrorBanner(null);
      setSaveStatus('saving');
      setProcessing({
        active: true,
        title: 'Restoring version...',
        subtitle: 'Creating a non-destructive copy in version history',
      });

      try {
        const result = await projectApi.restoreProjectVersion(project._id, versionId);
        setProject(result.project);
        setVersions((prev) => [...prev, result.version]);
        if (previousVersionId) {
          setUndoStack((prev) => [...prev, previousVersionId]);
          setRedoStack([]);
        }
        setViewMode('edited');
        setSaveStatus('saved');
        showToast(`Restored as v${result.version.versionNumber}`);
      } catch (err) {
        setSaveStatus('error');
        showToast(err?.message || 'Failed to restore version', 'error');
      } finally {
        setProcessing({ active: false, title: '', subtitle: '' });
      }
    },
    [project, activeVersion, processing.active, showToast]
  );

  const downloadVersion = useCallback(
    async (targetVersion) => {
      if (!project || !targetVersion) return;
      try {
        const safeName = project.name.replace(/[^a-zA-Z0-9_-]+/g, '-') || 'magiccue-image';
        const fallback = `${safeName}-v${targetVersion.versionNumber}.${targetVersion.format || 'png'}`;
        showToast(`Preparing ${fallback} for download`, 'info');
        await imageApi.downloadVersionFile(project._id, targetVersion._id, fallback);
      } catch (err) {
        showToast(err?.message || 'Download failed', 'error');
      }
    },
    [project, showToast]
  );

  const value = useMemo(
    () => ({
      project,
      originalImage,
      versions,
      operations,
      activeVersion,
      originalVersion,
      loading,
      loadError,
      activeTool,
      setActiveTool,
      viewMode,
      setViewMode,
      isPeekingOriginal,
      setIsPeekingOriginal,
      showCheckerboard,
      setShowCheckerboard,
      zoom,
      setZoom,
      liveFilterCss,
      setLiveFilterCss,
      processing,
      saveStatus,
      errorBanner,
      setErrorBanner,
      quotaModal,
      setQuotaModal,
      toast,
      canUndo: undoStack.length > 0 && !processing.active,
      canRedo: redoStack.length > 0 && !processing.active,
      handleUndo,
      handleRedo,
      renameProject,
      switchActiveVersion,
      restoreVersion,
      executeToolOperation,
      downloadVersion,
      reloadProject: loadProject,
    }),
    [
      project,
      originalImage,
      versions,
      operations,
      activeVersion,
      originalVersion,
      loading,
      loadError,
      activeTool,
      viewMode,
      isPeekingOriginal,
      showCheckerboard,
      zoom,
      liveFilterCss,
      processing,
      saveStatus,
      errorBanner,
      quotaModal,
      toast,
      undoStack.length,
      redoStack.length,
      handleUndo,
      handleRedo,
      renameProject,
      switchActiveVersion,
      restoreVersion,
      executeToolOperation,
      downloadVersion,
      loadProject,
    ]
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor() {
  const ctx = useContext(EditorContext);
  if (!ctx) {
    throw new Error('useEditor must be used within an EditorProvider');
  }
  return ctx;
}
