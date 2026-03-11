import React, { useRef, useEffect } from 'react';
import { X, ToggleRight, ToggleLeft, Loader2, Save } from 'lucide-react';
import { processImage, canvasToBlob } from '../../../services/ImageProcessingService';

interface BrandingProcessorProps {
  editingImage: {
    file: File | Blob | null;
    type: 'logo' | 'stamp' | 'bg';
    previewUrl: string;
    scale: number;
    removeBg: boolean;
  };
  setEditingImage: (data: any) => void;
  uploadingMedia: number;
  handleMediaUpload: (fileBlob: Blob | File, type: string) => void;
}

const BrandingProcessor: React.FC<BrandingProcessorProps> = ({
  editingImage,
  setEditingImage,
  uploadingMedia,
  handleMediaUpload,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current && editingImage.previewUrl) {
      processImage(
        canvasRef.current, 
        editingImage.previewUrl, 
        editingImage.scale, 
        editingImage.removeBg
      );
    }
  }, [editingImage]);

  const handleSave = async () => {
    if (canvasRef.current) {
      const blob = await canvasToBlob(canvasRef.current);
      if (blob) {
        handleMediaUpload(blob, editingImage.type);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[3rem] p-8 shadow-2xl relative border border-white/10">
        <button onClick={() => setEditingImage(null)} className="absolute top-6 left-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
        <div className="text-center mb-8">
          <h3 className="text-xl font-black text-gray-800 dark:text-white">تجهيز {editingImage.type === 'logo' ? 'الشعار' : 'الختم'} الرقمي</h3>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black">Branding Enhancement Studio</p>
        </div>
        <div className="aspect-square w-full bg-gray-100 dark:bg-gray-950 rounded-[3rem] overflow-hidden border-4 border-gray-50 dark:border-gray-800 flex items-center justify-center shadow-inner relative">
          <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
        </div>
        <div className="mt-8 space-y-6">
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl">
            <span className="text-[10px] font-black text-primary">تحكم في الحجم: {Math.round(editingImage.scale * 100)}%</span>
            <input type="range" min="0.5" max="3" step="0.1" value={editingImage.scale} onChange={e => setEditingImage({...editingImage, scale: parseFloat(e.target.value)})} className="w-1/2 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg accent-primary" />
          </div>
          
          <div className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/30">
            <div>
              <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-300 uppercase">إزالة الخلفية البيضاء</h4>
              <p className="text-[8px] text-indigo-400 mt-0.5">تحويل الشعار إلى شفاف تلقائياً</p>
            </div>
            <button onClick={() => setEditingImage({...editingImage, removeBg: !editingImage.removeBg})} className={editingImage.removeBg ? 'text-primary' : 'text-gray-300'}>
              {editingImage.removeBg ? <ToggleRight className="w-12 h-12" /> : <ToggleLeft className="w-12 h-12" />}
            </button>
          </div>

          {uploadingMedia > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-primary animate-pulse">جاري الرفع... {uploadingMedia}%</span>
              </div>
              <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden border">
                <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadingMedia}%` }}></div>
              </div>
            </div>
          )}
          <button 
            onClick={handleSave} 
            disabled={uploadingMedia > 0} 
            className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 transition-all"
          >
            {uploadingMedia > 0 ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            <span>حفظ الهوية الرقمية</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BrandingProcessor;
