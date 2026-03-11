import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowLeft, FileText, Upload, Save, Loader2, BookOpen, Layers } from 'lucide-react';
import { ref, onValue, set, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolSummaryUploadProps {
  onBack: () => void;
  userData: any;
}

const PrivateSchoolSummaryUpload: React.FC<PrivateSchoolSummaryUploadProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  
  const [schoolInfo, setSchoolInfo] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);

  const schoolId = userData?.private_school_data?.school_id || userData?.tetcher?.private_school_data?.school_id;

  useEffect(() => {
    if (!schoolId) return;
    onValue(ref(db, `edu/priv_sch/list/${schoolId}`), (snap) => setSchoolInfo(snap.val()));
    onValue(ref(db, `edu/priv_sch/data/${schoolId}/curriculum`), (snap) => {
        if (snap.exists()) setSubjects(Object.values(snap.val()));
    });
  }, [schoolId]);

  const handleUpload = async () => {
    if (!title || !fileUrl || !selectedGrade || !selectedSubject) return alert('يرجى إكمال جميع البيانات');
    
    setLoading(true);
    const summaryId = `sum_${Date.now()}`;
    const summaryData = {
        id: summaryId,
        title,
        file_url: fileUrl,
        school_id: schoolId,
        stage_id: selectedStage,
        grade_id: selectedGrade,
        subject_id: selectedSubject,
        uploaded_by: userData.user_id,
        upload_date: Date.now()
    };

    try {
        await set(ref(db, `edu/priv_sch/data/${schoolId}/summaries/${summaryId}`), summaryData);
        alert('تم رفع الملخص بنجاح');
        onBack();
    } catch (e) {
        alert('فشل رفع الملخص');
    } finally {
        setLoading(false);
    }
  };

  const stages = schoolInfo?.stages ? Object.values(schoolInfo.stages) : [];

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 flex flex-col" dir={dir}>
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl">
            {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">رفع ملخص جديد</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Teacher Library</p>
         </div>
         <div className="w-10 h-10 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center border border-emerald-100">
            <Upload className="w-6 h-6" />
         </div>
      </div>

      <div className="p-6 space-y-6">
         <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm space-y-5">
            <div>
               <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-2">عنوان الملخص</label>
               <input 
                 type="text" 
                 value={title} 
                 onChange={e => setTitle(e.target.value)}
                 className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-right font-bold text-sm outline-none focus:border-primary/30 dark:text-white" 
                 placeholder="مثال: ملخص الباب الأول - كيمياء"
               />
            </div>

            <div>
               <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-2">رابط الملف (PDF/Doc)</label>
               <input 
                 type="text" 
                 value={fileUrl} 
                 onChange={e => setFileUrl(e.target.value)}
                 className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-left font-mono text-xs outline-none focus:border-primary/30 dark:text-white" 
                 placeholder="https://..."
               />
            </div>

            <div className="grid grid-cols-2 gap-3">
               <div>
                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-2">المرحلة</label>
                  <select value={selectedStage} onChange={e => { setSelectedStage(e.target.value); setSelectedGrade(''); }} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none dark:text-white">
                     <option value="">المرحلة</option>
                     {stages.map((s:any) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
               </div>
               <div>
                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-2">الصف</label>
                  <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)} disabled={!selectedStage} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none dark:text-white">
                     <option value="">الصف</option>
                     {(() => {
                        const stage = stages.find((s: any) => s.id === selectedStage) as any;
                        return stage?.grades ? Object.values(stage.grades).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>) : null;
                     })()}
                  </select>
               </div>
            </div>

            <div>
               <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-2">المادة</label>
               <select value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)} disabled={!selectedGrade} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none dark:text-white">
                  <option value="">المادة</option>
                  {subjects.filter(s => s.grade_id === selectedGrade).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
               </select>
            </div>
         </div>

         <button 
           onClick={handleUpload}
           disabled={loading}
           className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-black shadow-2xl shadow-emerald-500/30 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-70 transition-all"
         >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
            <span>نشر الملخص للطلاب</span>
         </button>
      </div>
    </div>
  );
};

export default PrivateSchoolSummaryUpload;
