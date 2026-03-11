import React, { useState, useRef, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { NativeBridge } from '../../utils/nativeBridge';
import { ImageProcessingService, UploadOptions, UploadResult } from '../../services/ImageProcessingService';

export type FileSource = 'camera' | 'gallery' | 'audio' | 'video' | 'pdf' | 'all';

interface UnifiedFileUploaderProps {
  onUploadStart?: () => void;
  onUploadSuccess: (result: UploadResult) => void;
  onUploadError?: (error: string) => void;
  onProgress?: (progress: number) => void;
  accept?: string;
  options?: UploadOptions;
  children: (props: { 
    openPicker: (source?: FileSource) => void; 
    isUploading: boolean; 
    progress: number 
  }) => React.ReactNode;
}

const UnifiedFileUploader: React.FC<UnifiedFileUploaderProps> = ({
  onUploadStart,
  onUploadSuccess,
  onUploadError,
  onProgress,
  accept = '*/*',
  options = { category: 'other' },
  children
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const isApp = typeof (window as any).Android !== 'undefined' || (window as any).webkit?.messageHandlers?.onNativeMessage;

  useEffect(() => {
    if (isApp) {
      const unsubscribe = NativeBridge.initListener((data) => {
        if (data.action === 'FILE_RESULT' && data.payload?.base64) {
          const fileName = data.payload.fileName || `native_${Date.now()}.jpg`;
          const mimeType = data.payload.mimeType || 'image/jpeg';
          
          fetch(`data:${mimeType};base64,${data.payload.base64}`)
            .then(res => res.blob())
            .then(blob => {
              const file = new File([blob], fileName, { type: mimeType });
              handleFullUploadProcess(file);
            })
            .catch(err => {
              console.error("Error processing native file:", err);
              onUploadError?.("خطأ في معالجة الملف");
            });
        }
      });
      return () => { if (typeof unsubscribe === 'function') unsubscribe(); };
    }
  }, [isApp]);

  const handleFullUploadProcess = async (file: File) => {
    setIsUploading(true);
    setProgress(10);
    onUploadStart?.();

    try {
      // الخطوة 1: الرفع عبر API الموحدة (التي ترفع لتيليجرام وترجع الرابط)
      const formData = new FormData();
      formData.append('file', file);

      setProgress(30);
      const apiResponse = await fetch('/api/uploadtype', {
        method: 'POST',
        body: formData
      });

      const apiResult = await apiResponse.json();

      if (!apiResponse.ok || apiResult.status !== 'success') {
        throw new Error(apiResult.message || "فشل الرفع عبر API الموحدة");
      }

      // الخطوة 2: المعالجة النهائية وتسجيل الـ Metadata في Firebase
      // نستخدم البيانات القادمة من الـ API والبيانات المحلية للملف
      setProgress(70);
      const finalResult = await ImageProcessingService.registerMetadata(
        apiResult.fileId,
        apiResult.fileName || file.name,
        apiResult.url,
        file.size,
        file.type || 'application/octet-stream',
        options
      );
      
      setProgress(100);
      onUploadSuccess(finalResult);
      
    } catch (error: any) {
      console.error("Unified Upload Error:", error);
      onUploadError?.(error.message || "حدث خطأ أثناء الرفع والمعالجة");
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  const openPicker = (source: FileSource = 'all') => {
    if (isApp) {
      let action = 'PICK_FILE';
      let mimeType = accept;

      switch(source) {
        case 'camera': action = 'OPEN_CAMERA'; break;
        case 'gallery': action = 'PICK_IMAGE'; mimeType = 'image/*'; break;
        case 'audio': action = 'PICK_AUDIO'; mimeType = 'audio/*'; break;
        case 'video': action = 'PICK_VIDEO'; mimeType = 'video/*'; break;
        case 'pdf': action = 'PICK_PDF'; mimeType = 'application/pdf'; break;
        default: action = 'PICK_FILE'; mimeType = accept;
      }

      NativeBridge.send(action, { type: mimeType, endpoint: 'uploadtype' });
    } else {
      if (fileInputRef.current) {
        if (source === 'camera') {
          fileInputRef.current.accept = 'image/*';
          fileInputRef.current.capture = 'camera';
        } else {
          fileInputRef.current.accept = accept;
          fileInputRef.current.capture = '';
        }
        fileInputRef.current.click();
      }
    }
  };

  const handleWebFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFullUploadProcess(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <>
      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        onChange={handleWebFileChange}
        accept={accept}
      />
      {children({ openPicker, isUploading, progress })}
    </>
  );
};

export default UnifiedFileUploader;
