
import React, { useState } from 'react';
import { ArrowRight, Upload, FileText, Calendar, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';

interface AssignmentPageProps {
  onBack: () => void;
  userData?: any;
}

const AssignmentPage: React.FC<AssignmentPageProps> = ({ onBack, userData }) => {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'pending' | 'uploading' | 'submitted'>('pending');

  // Hardcoded assignment ID for demo - in real app this comes from props or URL
  const assignmentId = "assign_001"; 

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    const uid = userData?.user_id || userData?.uid;
    if (!file || !uid) return;
    setStatus('uploading');

    try {
        const isUniversity = userData?.account_type === 'university';
        // Updated Path
        const basePath = isUniversity ? 'education/university' : 'education/school';
        
        // Path: {base}/homework/submissions/{assignId}/{uid}
        const submissionRef = ref(db, `${basePath}/homework/submissions/${assignmentId}/${uid}`);
        
        // In a real app, upload file to Storage first, then save URL here
        await set(submissionRef, {
            submittedAt: serverTimestamp(),
            fileName: file.name,
            fileSize: file.size,
            status: 'submitted',
            fileUrl: 'https://placeholder.url/file' 
        });

        // Log User Activity
        const logRef = ref(db, `system/logs/user_activity/${uid}/${Date.now()}`);
        await set(logRef, {
           action: 'assignment_submit',
           assignmentId: assignmentId,
           timestamp: serverTimestamp()
        });

        setStatus('submitted');
    } catch (e) {
        console.error(e);
        alert('فشل التسليم');
        setStatus('pending');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen pb-6 animate-fade-in relative">
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">تفاصيل الواجب</h1>
        <div className="w-9"></div>
      </div>

      <div className="p-4 space-y-6">
        {/* Assignment Info */}
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 text-right">
           <div className="flex justify-between items-start mb-2">
              <span className="bg-primary text-white text-[10px] px-2 py-0.5 rounded-full font-bold">مشروع عملي</span>
              <h2 className="text-lg font-bold text-gray-800">بناء واجهة تطبيق</h2>
           </div>
           <p className="text-sm text-gray-600 leading-relaxed mb-4">
             المطلوب إنشاء واجهة مستخدم لتطبيق توصيل طلبات باستخدام React و Tailwind CSS. يجب أن تكون الواجهة متجاوبة مع جميع الشاشات.
           </p>
           
           <div className="flex gap-4 text-xs text-gray-500 border-t border-primary/10 pt-3">
              <div className="flex items-center gap-1">
                 <span>25 فبراير 2024</span>
                 <Calendar className="w-4 h-4 text-primary" />
              </div>
              <div className="flex items-center gap-1">
                 <span>11:59 م</span>
                 <Clock className="w-4 h-4 text-primary" />
              </div>
           </div>
        </div>

        {/* Status Banner */}
        {status === 'submitted' ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center animate-scale-in">
             <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-8 h-8" />
             </div>
             <h3 className="font-bold text-gray-800">تم التسليم بنجاح</h3>
             <p className="text-xs text-gray-500 mt-1">سيتم إشعارك عند رصد الدرجة</p>
             <button onClick={onBack} className="mt-4 text-primary text-sm font-bold hover:underline">العودة للدرس</button>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-right font-bold text-gray-800">رفع الملفات</h3>
            
            <label className={`
              border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all
              ${file ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50 hover:bg-gray-50'}
            `}>
              <input type="file" className="hidden" onChange={handleFileChange} />
              
              {file ? (
                <>
                  <FileText className="w-10 h-10 text-primary mb-2" />
                  <span className="font-bold text-gray-700 text-sm">{file.name}</span>
                  <span className="text-xs text-gray-400 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  <span className="text-xs text-primary mt-2">انقر للتغيير</span>
                </>
              ) : (
                <>
                  <Upload className="w-10 h-10 text-gray-400 mb-2" />
                  <span className="font-bold text-gray-600 text-sm">اضغط لرفع الملف</span>
                  <span className="text-xs text-gray-400 mt-1">PDF, ZIP, RAR (Max 10MB)</span>
                </>
              )}
            </label>

            <div className="bg-yellow-50 p-3 rounded-xl flex items-start gap-2 border border-yellow-100">
               <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 shrink-0" />
               <p className="text-[10px] text-yellow-700 text-right leading-tight">
                 يرجى التأكد من ضغط الملفات في ملف واحد بصيغة ZIP إذا كان المشروع يحتوي على مجلدات متعددة.
               </p>
            </div>
          </div>
        )}
      </div>

      {status !== 'submitted' && (
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 max-w-md mx-auto">
          <button 
            onClick={handleSubmit}
            disabled={!file || status === 'uploading'}
            className="w-full bg-primary text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {status === 'uploading' ? (
              <span>جاري الرفع...</span>
            ) : (
              <>
                <span>تسليم الواجب</span>
                <CheckCircle2 className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default AssignmentPage;
