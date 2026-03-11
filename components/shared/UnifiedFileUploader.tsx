import React, { useState, useRef, useEffect } from 'react';
import { Loader2, UploadCloud, Camera, Image as ImageIcon, FileText, Film, Mic } from 'lucide-react';
import { NativeBridge } from '../../utils/nativeBridge';

export type FileSource = 'camera' | 'gallery' | 'audio' | 'video' | 'pdf' | 'all';

interface UnifiedFileUploaderProps {
  onUploadStart?: () => void;
  onUploadSuccess: (fileId: string, url: string, fileName: string) => void;
  onUploadError?: (error: string) => void;
  onProgress?: (progress: number) => void;
  accept?: string;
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
  children
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // اكتشاف ما إذا كان المستخدم داخل التطبيق (WebView)
  const isApp = typeof (window as any).Android !== 'undefined' || (window as any).webkit?.messageHandlers?.onNativeMessage;

  useEffect(() => {
    if (isApp) {
      const unsubscribe = NativeBridge.initListener((data) => {
        if (data.action === 'FILE_RESULT' && data.payload?.base64) {
          const fileName = data.payload.fileName || `native_${Date.now()}.jpg`;
          const mimeType = data.payload.mimeType || 'image/jpeg';
          
          // تحويل Base64 إلى Blob ثم File
          fetch(`data:${mimeType};base64,${data.payload.base64}`)
            .then(res => res.blob())
            .then(blob => {
              const file = new File([blob], fileName, { type: mimeType });
              handleUpload(file);
            })
            .catch(err => {
              console.error("Error converting native file:", err);
              onUploadError?.("خطأ في معالجة ملف التطبيق");
            });
        }
      });
      return () => { if (typeof unsubscribe === 'function') unsubscribe(); };
    }
  }, [isApp]);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    setProgress(10);
    onUploadStart?.();

    try {
      const formData = new FormData();
      formData.append('file', file);

      // الرفع عبر الـ API الموحدة
      // ملاحظة: يمكن إضافة المزيد من البيانات الـ Metadata هنا إذا لزم الأمر
      const response = await fetch('/api/uploadtype', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'فشل رفع الملف');
      }

      const result = await response.json();
      setProgress(100);
      
      // إرجاع النتيجة: fileId (الذي قد يكون هو نفسه الرابط أو معرف فريد) والـ url
      onUploadSuccess(result.fileId || result.url, result.url, file.name);
      
    } catch (error: any) {
      console.error("Upload Error:", error);
      onUploadError?.(error.message || "حدث خطأ أثناء الرفع");
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  const openPicker = (source: FileSource = 'all') => {
    if (isApp) {
      // التعامل مع التطبيق (App)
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
      // التعامل مع المتصفح (Web)
      if (fileInputRef.current) {
        // تحديث نوع القبول بناءً على المصدر إذا تم تحديده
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
      handleUpload(file);
    }
    // مسح القيمة للسماح برفع نفس الملف مرة أخرى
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
