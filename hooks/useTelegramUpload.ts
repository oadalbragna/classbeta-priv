import { useState } from 'react';
import { ImageProcessingService, FileCategory } from '../services/ImageProcessingService';

/**
 * Hook wrapper for Telegram Upload service.
 * Standardizes upload logic across the platform.
 */
export const useTelegramUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadFile = async (file: File | Blob, category: FileCategory = 'other') => {
    setUploading(true);
    setProgress(10);
    
    try {
      setProgress(30);
      const result = await ImageProcessingService.uploadToTelegram(file, { category });
      setProgress(100);
      setUploading(false);
      return result.url;
    } catch (err) {
      setUploading(false);
      setProgress(0);
      console.error("useTelegramUpload Error:", err);
      throw err;
    }
  };

  return { uploadFile, uploading, progress };
};
