import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowLeft, Video, Settings, Save, Loader2, Building2, Layers, BookOpen, Globe } from 'lucide-react';
import { ref, onValue, set, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolLiveSetupProps {
  onBack: () => void;
  userData: any;
  onStartLive: (liveData: any) => void;
}

const PrivateSchoolLiveSetup: React.FC<PrivateSchoolLiveSetupProps> = ({ onBack, userData, onStartLive }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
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

  const handleStart = async () => {
    if (!title || !selectedGrade || !selectedSubject) return alert('يرجى إكمال جميع البيانات');
    
    setLoading(true);
    const liveId = `live_${Date.now()}`;
    const liveData = {
        id: liveId,
        title,
        school_id: schoolId,
        stage_id: selectedStage,
        grade_id: selectedGrade,
        subject_id: selectedSubject,
        teacher_name: userData.display_name,
        teacher_photo: userData.user_photo,
        teacher_id: userData.user_id,
        started_at: serverTimestamp(),
        status: 'ongoing',
        stream_key: `sk_${Math.random().toString(36).substring(7)}`
    };

    try {
        await set(ref(db, `edu/priv_sch/live/${schoolId}/${liveId}`), liveData);
        // Also update a global index for student notifications
        await set(ref(db, `edu/priv_sch/active_streams/${schoolId}_${selectedGrade}`), { liveId, title });
        onStartLive(liveData);
    } catch (e) {
        alert('فشل بدء البث');
    } finally {
        setLoading(false);
    }
  };

  const stages = schoolInfo?.stages ? Object.values(schoolInfo.stages) : [];

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 flex flex-col" dir={dir}>
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 transition-colors">
            {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">تجهيز البث المباشر</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Virtual Classroom</p>
         </div>
         <div className="w-10 h-10 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center border border-red-100">
            <Video className="w-6 h-6" />
         </div>
      </div>

      <div className="p-6 space-y-6">
         <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm space-y-5">
            <div>
               <label className="block text-right text-[10px] font-black text-gray-400 uppercase mb-2 mr-2">عنوان الحصة</label>
               <input 
                 type="text" 
                 value={title} 
                 onChange={e => setTitle(e.target.value)}
                 className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-right font-bold text-sm outline-none focus:border-primary/30 dark:text-white" 
                 placeholder="مثال: شرح قانون الجاذبية"
               />
            </div>

            <div className="grid grid-cols-2 gap-3">
               <div>
                  <label className="block text-right text-[10px] font-black text-gray-400 uppercase mb-2 mr-2">المرحلة</label>
                  <select 
                    value={selectedStage} 
                    onChange={e => { setSelectedStage(e.target.value); setSelectedGrade(''); }}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white"
                  >
                     <option value="">اختر</option>
                     {stages.map((s: any) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
               </div>
               <div>
                  <label className="block text-right text-[10px] font-black text-gray-400 uppercase mb-2 mr-2">الصف</label>
                  <select 
                    value={selectedGrade} 
                    onChange={e => setSelectedGrade(e.target.value)}
                    disabled={!selectedStage}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white disabled:opacity-50"
                  >
                     <option value="">اختر</option>
                     {(() => {
                        const stage = stages.find((s: any) => s.id === selectedStage) as any;
                        return stage?.grades ? Object.values(stage.grades).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>) : null;
                     })()}
                  </select>
               </div>
            </div>

            <div>
               <label className="block text-right text-[10px] font-black text-gray-400 uppercase mb-2 mr-2">المادة الدراسية</label>
               <select 
                 value={selectedSubject} 
                 onChange={e => setSelectedSubject(e.target.value)}
                 disabled={!selectedGrade}
                 className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white disabled:opacity-50"
               >
                  <option value="">اختر المادة</option>
                  {subjects.filter(s => s.grade_id === selectedGrade).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
               </select>
            </div>
         </div>

         <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-3xl border border-blue-100 dark:border-blue-800 flex gap-3">
            <div className="bg-blue-500 text-white p-2 h-fit rounded-xl"><Globe className="w-4 h-4" /></div>
            <p className="text-[10px] text-blue-700 dark:text-blue-300 leading-relaxed font-bold">
               بمجرد بدء البث، سيصل إشعار فوري لجميع طلاب {selectedGrade || 'الصف المختار'} المسجلين في هذه المدرسة.
            </p>
         </div>

         <button 
           onClick={handleStart}
           disabled={loading}
           className="w-full py-5 bg-red-600 text-white rounded-3xl font-black shadow-2xl shadow-red-500/30 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-70 transition-all"
         >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Video className="w-6 h-6" />}
            <span>بدء الحصة المباشرة الآن</span>
         </button>
      </div>
    </div>
  );
};

export default PrivateSchoolLiveSetup;
