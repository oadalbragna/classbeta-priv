
import React, { useState, useEffect } from 'react';
import { 
  Download, FileText, ShieldCheck, Loader2, AlertCircle, 
  ExternalLink, ArrowRight, Share2, Copy, Check, Globe, Lock
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, get } from 'firebase/database';
import { db } from '../../firebase';

interface FileGatewayProps {
  onBack: () => void;
  fileShortId?: string; // المعرف الفريد للملف في قاعدة بياناتنا
}

const FileGateway: React.FC<FileGatewayProps> = ({ onBack, fileShortId }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [fileData, setFileData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // جلب بيانات الرابط الحقيقي من Firebase باستخدام المعرف المختصر
  useEffect(() => {
    const fetchLinkData = async () => {
      if (!fileShortId) {
        setError("معرف الملف غير موجود");
        setLoading(false);
        return;
      }

      try {
        // الوصول المباشر للتفرع العام
        const linkRef = ref(db, `sys/meta_data/safe_links/${fileShortId}`);
        const snap = await get(linkRef);
        
        if (snap.exists()) {
          setFileData(snap.val());
        } else {
          setError("عذراً، الملف المطلوب غير موجود أو انتهت صلاحيته.");
        }
      } catch (err) {
        setError("خطأ في الاتصال بقاعدة البيانات. تأكد من توفر الإنترنت.");
      } finally {
        setLoading(false);
      }
    };

    fetchLinkData();
  }, [fileShortId]);

  // التعديل رقم (11): استخدام التوجيه المباشر لتجاوز CORS
  const handleSecureDownload = () => {
    if (!fileData?.direct_url) return;
    
    setDownloading(true);
    
    // الطريقة الأكثر استقراراً لروابط تيليجرام هي التوجيه المباشر في نافذة جديدة
    // لأن المتصفح سيقوم بطلب الملف كطلب Get عادي بدلاً من Fetch مقيد
    const link = document.createElement('a');
    link.href = fileData.direct_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('download', fileData.name || 'document_classedu');
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // إيقاف حالة التحميل بعد ثانية واحدة
    setTimeout(() => setDownloading(false), 1500);
  };

  const copyPageLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-6">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-sm font-black text-gray-400 uppercase tracking-widest">Secure Gateway Loading...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-900 min-h-screen animate-fade-in flex flex-col" dir={dir}>
      {/* Header */}
      <div className="p-4 pt-10 flex items-center justify-between border-b dark:border-gray-800">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-primary hover:text-white transition-all">
          {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowRight className="w-5 h-5 rotate-180" />}
        </button>
        <div className="text-right">
          <h1 className="text-sm font-black text-gray-800 dark:text-white uppercase">Cloud Gateway</h1>
          <p className="text-[8px] text-primary font-bold">ClassEdu Encryption Server v2.5</p>
        </div>
        <div className="w-10 h-10 bg-primary/5 rounded-xl flex items-center justify-center text-primary border border-primary/10">
          <Lock className="w-5 h-5" />
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        {error ? (
          <div className="space-y-4 animate-shake">
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-10 h-10" />
            </div>
            <h2 className="text-lg font-black text-gray-800 dark:text-white">{error}</h2>
            <button onClick={onBack} className="text-primary font-bold text-xs underline">الذهاب لصفحة الدخول</button>
          </div>
        ) : (
          <div className="w-full space-y-8 animate-slide-up">
            <div className="relative group">
              <div className="absolute inset-0 bg-primary/10 rounded-[3rem] blur-2xl group-hover:bg-primary/20 transition-all"></div>
              <div className="relative bg-white dark:bg-gray-800 w-32 h-32 rounded-[2.5rem] shadow-xl border-4 border-white dark:border-gray-700 flex items-center justify-center mx-auto mb-6 transform rotate-3 group-hover:rotate-0 transition-transform">
                <FileText className="w-16 h-16 text-primary" />
              </div>
            </div>

            <div>
              <h2 className="text-xl font-black text-gray-800 dark:text-white mb-2 truncate px-4">{fileData.name}</h2>
              <div className="flex items-center justify-center gap-2">
                 <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-gray-200 dark:border-gray-700">Verified Direct Link</span>
                 <ShieldCheck className="w-4 h-4 text-green-500" />
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-900/50 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-bold uppercase tracking-tighter">Gateway Mode</span>
                <span className="text-green-500 font-black">STABLE_DIRECT_ACCESS</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-bold uppercase tracking-tighter">Security Node</span>
                <span className="text-gray-700 dark:text-gray-300 font-mono font-black">ENCRYPTED</span>
              </div>
              <div className="pt-2 border-t dark:border-gray-800">
                <button 
                  onClick={copyPageLink}
                  className="w-full flex items-center justify-between text-[10px] font-black text-blue-500 hover:underline"
                >
                  <div className="flex items-center gap-1">
                    {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{isCopied ? 'تم نسخ رابط التحميل' : 'مشاركة الرابط الآمن'}</span>
                  </div>
                  <Share2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            <button 
              onClick={handleSecureDownload}
              disabled={downloading}
              className="w-full py-5 bg-primary text-white rounded-[2rem] font-black text-base shadow-2xl shadow-primary/30 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-70 group"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>بدء التحميل...</span>
                </>
              ) : (
                <>
                  <Download className="w-6 h-6 group-hover:bounce transition-transform" />
                  <span>تنزيل الملف الآن</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-gray-400">
              <Globe className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Telegram Cloud Access Point</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-8 text-center bg-gray-50 dark:bg-gray-950 border-t dark:border-gray-800">
         <p className="text-[9px] text-gray-400 leading-relaxed font-bold">
           هذا الرابط محمي بواسطة بوابة التحميل المباشرة لمنصة ClassEdu. <br/>
           يتم جلب الملف من سحابة تيليجرام المشفرة لضمان استقرار وسرعة التحميل.
         </p>
      </div>
    </div>
  );
};

export default FileGateway;
