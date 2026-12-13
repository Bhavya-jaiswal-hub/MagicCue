import { useCallback, useRef, useState } from 'react';
import { uploadImage } from '../api/upload.api.js';

const mapUploadError = (err) => {
  if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
    return null;
  }

  const status = err?.status ?? 0;
  if (status === 400) {
    return {
      status,
      code: err?.code || 'INVALID_FILE_TYPE',
      title: 'Invalid image file',
      message: err?.message || 'Supported formats: JPG, PNG, WebP.',
    };
  }
  if (status === 413) {
    return {
      status,
      code: err?.code || 'FILE_TOO_LARGE',
      title: 'File too large',
      message: err?.message || 'This file exceeds the upload limit for your current plan.',
    };
  }
  if (status === 402) {
    return {
      status,
      code: err?.code || 'PROJECT_QUOTA_EXCEEDED',
      title: 'Plan quota reached',
      message: err?.message || 'Project limit reached on your current plan. Please upgrade.',
    };
  }
  if (status === 502) {
    return {
      status,
      code: err?.code || 'CLOUDINARY_UPLOAD_FAILED',
      title: 'Storage error',
      message: 'Cloud image storage is temporarily unavailable. Please retry.',
    };
  }

  return {
    status,
    code: err?.code || 'UPLOAD_FAILED',
    title: 'Upload failed',
    message: err?.message || 'Unable to upload image. Please try again.',
  };
};

/**
 * Manage multipart image upload state, determinate progress, and cancellation.
 */
export default function useUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  const cancelUpload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setUploading(false);
    setProgress(0);
    setStatusText('');
  }, []);

  const uploadFile = useCallback(async (file, projectName) => {
    if (!file) return null;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setUploading(true);
    setProgress(0);
    setStatusText('Uploading image...');
    setError(null);

    try {
      const data = await uploadImage({
        file,
        projectName,
        signal: controller.signal,
        onUploadProgress: (pct) => {
          setProgress(pct);
          if (pct >= 100) {
            setStatusText('Securing original image...');
          }
        },
      });
      setProgress(100);
      setStatusText('Securing original image...');
      return data;
    } catch (err) {
      const mapped = mapUploadError(err);
      if (mapped) {
        setError(mapped);
      }
      return null;
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setUploading(false);
    }
  }, []);

  return {
    uploading,
    progress,
    statusText,
    error,
    uploadFile,
    cancelUpload,
    resetError,
  };
}
