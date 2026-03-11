import React, { useState, useRef } from 'react';
import { 
  ArrowRight, UploadCloud, Video, FileText, Check, 
  Image as ImageIcon, Info, Loader2, X, File, ShieldCheck
} from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db, auth } from '../../firebase';
import { ImageProcessingService } from '../../services/ImageProcessingService';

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
  const [mainFile, setMainFile] = useState<{url: string, name: string, shortId: string} | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleMainFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      setSelectedFile(file);
      setIsUploading(true);
      setUploadProgress(10);

      try {
          const result = await ImageProcessingService.uploadToTelegram(file);
          setMainFile({ url: result.url, name: result.fileName, shortId: result.shortId });
          setUploadProgress(100);
      } catch (err) {
          alert("خطأ في رفع الملف. يرجى المحاولة مرة أخرى.");
          setSelectedFile(null);
          setUploadProgress(0);
      } finally {
          setIsUploading(false);
      }
  };

  const handleCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      setLoading(true);
      try {
          const result = await ImageProcessingService.uploadToTelegram(file);
          setCoverImage(result.url);
      } catch (err) {
          alert("خطأ في رفع صورة الغلاف");
      } finally {
          setLoading(false);
      }
  };

  const handleFinalPublish = async () => {
    const userId = auth.currentUser?.uid || userData?.user_id || userData?.uid;
    
    if (!title) return alert("يرجى إدخال عنوان المحتوى");
    if (!mainFile) return alert("يرجى اختيار ورفع الملف الأساسي أولاً");
    if (!userId) return alert("خطأ في تحديد هوية المستخدم. يرجى إعادة تسجيل الدخول.");
    
    setLoading(true);
    
    // Check if we are in private school context
    const privateContext = uploadData;
    const isPrivateSchool = privateContext?.school_id && privateContext?.subject_id;

    try {
        if (isPrivateSchool) {
            // Upload to Private School Data
            const lessonRef = ref(db, `edu/priv_sch/data/${privateContext.school_id}/curriculum/${privateContext.subject_id}/lessons`);
            const newLessonRef = push(lessonRef);
            await set(newLessonRef, {
                id: newLessonRef.key,
                title: title,
                description: desc,
                type: fileType,
                url: mainFile.url,
                file_name: mainFile.name,
                file_id: mainFile.shortId,
                timestamp: serverTimestamp(),
                instructor_uid: userId,
                instructor_name: userData?.display_name || "معلم خاص"
            });
            alert("تم رفع الدرس بنجاح في مقرر المدرسة الخاصة ✨");
        } else {
            // Upload to Public Market
            const marketRef = ref(db, 'edu/market/public');
            const newCourseRef = push(marketRef);
            
            await set(newCourseRef, {
                title: title,
                instructor: userData?.display_name || auth.currentUser?.displayName || "معلم معتمد",
                description: desc,
                category: category,
                price: price || '0',
                rating: 5.0,
                students: 0,
                image: coverImage || "https://images.unsplash.com/photo-1513258496098-f133fa9b5cee?w=400&q=80",
                tag: fileType === 'video' ? 'فيديو' : 'مستند',
                type: fileType,
                file_url: mainFile.url,
                file_name: mainFile.name,
                file_id: mainFile.shortId,
                uploaded_at: serverTimestamp(),
                uploader_uid: userId,
                status: 'active'
            });
            alert("تم نشر المحتوى بنجاح في سوق الكورسات ✅");
        }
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
                <div 
                    onClick={() => !isUploading && fileInputRef.current?.click()}
                    className="border-2 border-dashed border-primary/30 rounded-[2.5rem] p-10 flex flex-col items-center justify-center bg-white dark:bg-gray-900 hover:border-primary transition-all cursor-pointer group shadow-sm"
                >
                    <input type="file" ref={fileInputRef} className="hidden" accept={fileType === 'video' ? 'video/*' : 'application/pdf,application/msword'} onChange={handleMainFileSelect} />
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
            ) : (
                <div className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between animate-scale-in">
                    <button onClick={() => { setMainFile(null); setUploadProgress(0); }} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
                    <div className="text-right flex-1 px-4">
                        <h4 className="text-xs font-black text-emerald-600 dark:text-emerald-400">تم تجهيز الملف بنجاح</h4>
                        <p className="text-[10px] text-gray-400 font-mono truncate max-w-[180px]">{mainFile.name}</p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-500">
                        <Check className="w-6 h-6 stroke-[3px]" />
                    </div>
                </div>
            )}
        </div>

        {/* Thumbnail Selection */}
        <div className="grid grid-cols-1 gap-4">
            <label className="block text-right text-[10px] font-black text-gray-400 uppercase mr-2 tracking-widest">صورة الغلاف (Thumbnail)</label>
            <div 
                onClick={() => coverInputRef.current?.click()}
                className="h-40 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 flex items-center justify-center cursor-pointer relative overflow-hidden shadow-sm group hover:border-primary/30 transition-all"
            >
                <input type="file" ref={coverInputRef} className="hidden" accept="image/*" onChange={handleCoverSelect} />
                {coverImage ? (
                    <img src={coverImage} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                ) : (
                    <div className="flex flex-col items-center opacity-30">
                        <ImageIcon className="w-8 h-8 mb-2" />
                        <span className="text-[10px] font-black uppercase">Click to upload cover</span>
                    </div>
                )}
                {loading && !coverImage && <div className="absolute inset-0 bg-black/5 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>}
            </div>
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
             <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">وصف تفصيلي</label>
             <textarea value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold dark:text-white border-none outline-none h-28 resize-none" placeholder="اشرح للطلاب ماذا سيتعلمون في هذا المحتوى..."></textarea>
           </div>
        </div>

        {/* Publishing Rights Info */}
        <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-2xl flex items-start gap-3 border border-emerald-100 dark:border-emerald-900/30">
           <ShieldCheck className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
           <div className="text-right">
              <h4 className="text-[10px] font-black text-emerald-700 dark:text-emerald-400">حقوق النشر والخصوصية</h4>
              <p className="text-[9px] text-emerald-600 dark:text-emerald-500 font-bold leading-relaxed">بمجرد النشر، أنت توافق على إتاحة هذا المحتوى لطلاب المنصة وتتحمل المسؤولية القانونية عنه.</p>
           </div>
        </div>
      </div>

      {/* Sticky Publish Button */}
      <div className="fixed bottom-0 left-0 right-0 p-5 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800 z-40 max-w-md mx-auto rounded-t-[2.5rem] shadow-2xl">
        <button 
          onClick={handleFinalPublish}
          disabled={loading || isUploading || !title || !mainFile}
          className="w-full bg-primary text-white py-4 rounded-[1.5rem] font-black text-sm shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:grayscale"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          <span>{loading ? 'جاري النشر...' : 'نشر المحتوى الآن'}</span>
        </button>
      </div>
    </div>
  );
};

export default UploadLecturePage;
