
import React, { useState } from 'react';
import { ArrowRight, UploadCloud, Video, FileText, Check, Image as ImageIcon, Info, Loader2 } from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db, auth } from '../firebase';

interface UploadLecturePageProps {
  onBack: () => void;
}

const UploadLecturePage: React.FC<UploadLecturePageProps> = ({ onBack }) => {
  const [fileType, setFileType] = useState<'video' | 'doc'>('video');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('عام');
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!title || !auth.currentUser) return;
    setLoading(true);
    
    // Simulate upload progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setUploadProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        // Save Metadata
        saveMetadata();
      }
    }, 200);
  };

  const saveMetadata = async () => {
    if (!auth.currentUser) return;
    try {
        // Path: courses/public_market
        // This makes the course visible in the "Course Market" page
        const marketRef = ref(db, 'courses/public_market');
        const newCourseRef = push(marketRef);
        
        await set(newCourseRef, {
            title: title,
            instructor: auth.currentUser.displayName || "معلم",
            description: desc,
            category: category,
            rating: 5.0, // Default rating
            students: 0,
            image: "https://images.unsplash.com/photo-1513258496098-f133fa9b5cee?w=400&q=80", // Default image
            tag: fileType === 'video' ? 'فيديو' : 'مستند',
            type: fileType,
            uploaded_at: serverTimestamp(),
            uploader_uid: auth.currentUser.uid,
        });
        
        setLoading(false);
        // Reset or Navigate back
        setTimeout(() => onBack(), 1000);
    } catch (e) {
        console.error("Upload Error:", e);
        setLoading(false);
        setUploadProgress(0);
        alert("حدث خطأ أثناء النشر");
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen pb-6 animate-fade-in relative">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">رفع محتوى تعليمي</h1>
        <div className="w-9"></div>
      </div>

      <div className="p-4 space-y-6">
        
        {/* Info Banner */}
        <div className="bg-blue-50 p-4 rounded-xl flex items-start gap-3">
           <Info className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
           <p className="text-xs text-blue-700 leading-relaxed text-right">
             سيتم إتاحة هذا المحتوى في سوق الدورات للطلاب. يرجى التأكد من جودة المحتوى ومطابقته للمنهج.
           </p>
        </div>
        
        {/* File Type Selector */}
        <div className="flex bg-gray-50 p-1.5 rounded-xl">
          <button 
            onClick={() => setFileType('video')}
            className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-all ${fileType === 'video' ? 'bg-white text-primary shadow-sm' : 'text-gray-400'}`}
          >
            <Video className="w-4 h-4" />
            <span>محاضرة فيديو</span>
          </button>
          <button 
            onClick={() => setFileType('doc')}
            className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-all ${fileType === 'doc' ? 'bg-white text-primary shadow-sm' : 'text-gray-400'}`}
          >
            <FileText className="w-4 h-4" />
            <span>مستند / ملخص</span>
          </button>
        </div>

        {/* Upload Area */}
        <div className="border-2 border-dashed border-primary/30 rounded-2xl p-8 flex flex-col items-center justify-center bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer group">
           <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform">
             <UploadCloud className="w-8 h-8 text-primary" />
           </div>
           <h3 className="font-bold text-gray-700 mb-1">اضغط لرفع الملف</h3>
           <p className="text-xs text-gray-400">MP4, PDF, DOCX (Max 500MB)</p>
        </div>

        {/* Progress Bar (Simulated) */}
        {uploadProgress > 0 && (
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
             <div className="flex justify-between items-center mb-2">
               <span className="text-xs font-bold text-gray-600">{uploadProgress === 100 ? 'تم الرفع بنجاح' : 'جاري الرفع...'}</span>
               <span className="text-xs font-bold text-primary">{uploadProgress}%</span>
             </div>
             <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
               <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
             </div>
          </div>
        )}

        {/* Form Details */}
        <div className="space-y-4">
           <div>
             <label className="block text-right text-sm font-bold text-gray-700 mb-2">عنوان المحاضرة</label>
             <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: مقدمة في قواعد البيانات" className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 focus:border-primary focus:bg-white outline-none" />
           </div>

           <div className="flex gap-3">
             <div className="flex-1">
                <label className="block text-right text-sm font-bold text-gray-700 mb-2">التصنيف</label>
                <select 
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 outline-none text-gray-600"
                >
                  <option value="عام">عام</option>
                  <option value="علوم">علوم</option>
                  <option value="رياضيات">رياضيات</option>
                  <option value="لغات">لغات</option>
                  <option value="برمجة">برمجة</option>
                </select>
             </div>
           </div>

           <div>
             <label className="block text-right text-sm font-bold text-gray-700 mb-2">وصف المحتوى</label>
             <textarea value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 focus:border-primary focus:bg-white outline-none h-24 resize-none" placeholder="اكتب وصفاً مختصراً..."></textarea>
           </div>
        </div>
      </div>

      {/* Floating Submit Button - Absolute */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 z-20">
        <button 
          onClick={handleUpload}
          disabled={loading || !title}
          className="w-full bg-primary text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          <span>{loading ? 'جاري المعالجة...' : 'نشر المحتوى'}</span>
        </button>
      </div>
    </div>
  );
};

export default UploadLecturePage;
