import React, { useState, useRef } from 'react';
import { 
  ArrowRight, UploadCloud, Video, FileText, Check, 
  Image as ImageIcon, Info, Loader2, X, File, ShieldCheck
} from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db, auth } from '../../firebase';
import { ImageProcessingService } from '../../services/ImageProcessingService';
import UnifiedFileUploader from '../shared/UnifiedFileUploader';

interface UploadLecturePageProps {
  onBack: () => void;
  userData?: any;
  uploadData?: any;
}

const UploadLecturePage: React.FC<UploadLecturePageProps> = ({ onBack, userData, uploadData }) => {
  const [fileType, setFileType] = useState<'video' | 'doc'>('video');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form States
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('عام');
  const [price, setPrice] = useState('');

  // Real File Data
  const [mainFile, setMainFile] = useState<{url: string, name: string} | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);

  const handlePublish = async () => {
    if (!mainFile || !title) {
        alert("يرجى إكمال البيانات الأساسية (الملف والعنوان)");
        return;
    }

    setLoading(true);
    try {
        const lectureId = push(ref(db, 'edu/lectures/list')).key;
        const uploadId = uploadData?.id || '';
        
        const newLecture = {
            id: lectureId,
            title,
            description: desc,
            category,
            price: Number(price) || 0,
            file_url: mainFile.url,
            file_name: mainFile.name,
            cover_url: coverImage || '',
            file_type: fileType,
            teacher_id: auth.currentUser?.uid,
            teacher_name: userData?.full_name || 'Teacher',
            timestamp: serverTimestamp(),
            stats: { views: 0, sales: 0, rating: 0 }
        };

        await set(ref(db, `edu/lectures/list/${lectureId}`), newLecture);
        alert("تم نشر المحتوى بنجاح! سيتم مراجعته قريباً.");
        onBack();
    } catch (e) {
        console.error("Publish Error:", e);
        alert("حدث خطأ أثناء النشر. يرجى المحاولة لاحقاً.");
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in relative transition-colors duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 border-b dark:border-gray-800 flex items-center justify-between sticky top-0 z-30">
        <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-500 hover:text-primary transition-colors">
           <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">نشر محتوى جديد</h1>
            <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">Creator Studio</p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <UploadCloud className="w-6 h-6" />
        </div>
      </div>

      <div className="p-4 space-y-6">
        
        {/* File Type Selector */}
        <div className="flex bg-white dark:bg-gray-900 p-1.5 rounded-2xl border dark:border-gray-800 shadow-sm">
          <button 
            onClick={() => setFileType('video')}
            className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-xs font-black transition-all ${fileType === 'video' ? 'bg-primary text-white shadow-lg' : 'text-gray-400'}`}
          >
            <Video className="w-4 h-4" />
            <span>محاضرة فيديو</span>
          </button>
          <button 
            onClick={() => setFileType('doc')}
            className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-xs font-black transition-all ${fileType === 'doc' ? 'bg-primary text-white shadow-lg' : 'text-gray-400'}`}
          >
            <FileText className="w-4 h-4" />
            <span>مستند / ملخص</span>
          </button>
        </div>

        {/* Real Upload Area */}
        <div className="space-y-3">
            {!mainFile ? (
                <UnifiedFileUploader
                  accept={fileType === 'video' ? 'video/*' : 'application/pdf,application/msword'}
                  options={{ category: fileType === 'video' ? 'lecture' : 'document', entityId: auth.currentUser?.uid || 'teacher', subPath: 'lectures' }}
                  onUploadStart={() => {
                    setIsUploading(true);
                    setUploadProgress(10);
                  }}
                  onUploadSuccess={(result) => {
                    setMainFile({ name: result.fileName, url: result.url });
                    setUploadProgress(100);
                    setIsUploading(false);
                  }}
                  onUploadError={(err) => {
                    setIsUploading(false);
                    setUploadProgress(0);
                    alert(err);
                  }}
                >
                  {({ openPicker }) => (
                    <div 
                        onClick={() => !isUploading && openPicker(fileType === 'video' ? 'video' : 'pdf')}
                        className="border-2 border-dashed border-primary/30 rounded-[2.5rem] p-10 flex flex-col items-center justify-center bg-white dark:bg-gray-900 hover:border-primary transition-all cursor-pointer group shadow-sm"
                    >
                        <div className="w-20 h-20 bg-primary/5 rounded-[2rem] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            {isUploading ? <Loader2 className="w-10 h-10 text-primary animate-spin" /> : <UploadCloud className="w-10 h-10 text-primary" />}
                        </div>
                        <h3 className="font-black text-gray-700 dark:text-white mb-1">
                            {isUploading ? `جاري الرفع (${uploadProgress}%)` : 'اختر الملف الأساسي'}
                        </h3>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{fileType === 'video' ? 'MP4, MKV (HD Preferred)' : 'PDF, DOCX, PPTX'}</p>
                        {isUploading && (
                            <div className="w-full max-w-[200px] bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mt-4 overflow-hidden">
                                <div className="h-full bg-primary transition-all duration-500" style={{ width: `${uploadProgress}%` }}></div>
                            </div>
                        )}
                    </div>
                  )}
                </UnifiedFileUploader>
            ) : (
                <div className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between animate-scale-in">
                    <button onClick={() => { setMainFile(null); setUploadProgress(0); }} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
                    <div className="text-right flex-1 px-4">
                        <h4 className="text-xs font-black text-emerald-600 dark:text-emerald-400">تم تجهيز الملف بنجاح</h4>
                        <p className="text-[10px] text-gray-400 font-mono truncate max-w-[180px]">{mainFile.name}</p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-500">
                        <Check className="w-6 h-6" />
                    </div>
                </div>
            )}
        </div>

        {/* Thumbnail Selection */}
        <div className="grid grid-cols-1 gap-4">
            <label className="block text-right text-[10px] font-black text-gray-400 uppercase mr-2 tracking-widest">صورة الغلاف (Thumbnail)</label>
            <UnifiedFileUploader
              accept="image/*"
              options={{ category: 'logo', entityId: auth.currentUser?.uid || 'teacher', subPath: 'lecture_covers' }}
              onUploadStart={() => setLoading(true)}
              onUploadSuccess={(result) => {
                setCoverImage(result.url);
                setLoading(false);
              }}
              onUploadError={(err) => setLoading(false)}
            >
              {({ openPicker, isUploading: uploadingCover }) => (
                <div 
                    onClick={() => !loading && openPicker('gallery')}
                    className="h-40 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 flex items-center justify-center cursor-pointer relative overflow-hidden shadow-sm group hover:border-primary/30 transition-all"
                >
                    {coverImage ? (
                        <img src={coverImage} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                        <div className="flex flex-col items-center opacity-30">
                            <ImageIcon className="w-8 h-8 mb-2" />
                            <span className="text-[10px] font-black uppercase">Click to upload cover</span>
                        </div>
                    )}
                    {(loading || uploadingCover) && !coverImage && <div className="absolute inset-0 bg-black/5 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>}
                </div>
              )}
            </UnifiedFileUploader>
        </div>

        {/* Form Details */}
        <div className="space-y-5 bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm">
           <div>
             <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">عنوان المحتوى</label>
             <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: مقدمة في الذكاء الاصطناعي" className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-sm font-black dark:text-white border-none outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
           </div>

           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">السعر (SDG)</label>
                <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0 (مجاني)" className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-center text-sm font-black dark:text-white border-none outline-none" />
             </div>
             <div>
                <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">التصنيف</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-[10px] font-black dark:text-white border-none outline-none">
                  <option value="عام">عام</option>
                  <option value="علوم">علوم</option>
                  <option value="رياضيات">رياضيات</option>
                  <option value="برمجة">برمجة</option>
                  <option value="تصميم">تصميم</option>
                </select>
             </div>
           </div>

           <div>
             <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">وصف المحتوى</label>
             <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="اشرح للطلاب ما سيتعلمونه في هذا الدرس..." className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold dark:text-white border-none outline-none min-h-[100px]" />
           </div>
        </div>

        <button 
          onClick={handlePublish}
          disabled={loading || !mainFile}
          className="w-full py-5 bg-primary text-white rounded-[2rem] font-black text-sm shadow-xl shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:grayscale"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
          <span>تأكيد ونشر المحتوى</span>
        </button>

      </div>
    </div>
  );
};

export default UploadLecturePage;
