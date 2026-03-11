import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowLeft, ClipboardList, Plus, Trash2, Save, Clock, Loader2, BookOpen, Layers } from 'lucide-react';
import { ref, set, push, onValue, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { Question } from '../../types';

interface PrivateSchoolExamSetupProps {
  onBack: () => void;
  userData: any;
}

const PrivateSchoolExamSetup: React.FC<PrivateSchoolExamSetupProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(30);
  const [startTime, setStartTime] = useState('');
  
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  
  const [questions, setQuestions] = useState<Question[]>([]);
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

  const addQuestion = () => {
    const newQ: Question = {
        id: Date.now(),
        type: 'multiple-choice',
        text: '',
        points: 5,
        options: ['', '', '', ''],
        correctAnswer: 0
    };
    setQuestions([...questions, newQ]);
  };

  const handleSaveExam = async () => {
    if (!title || !startTime || !selectedGrade || questions.length === 0) return alert('يرجى إكمال بيانات الاختبار والأسئلة');
    
    setLoading(true);
    const examId = `exam_${Date.now()}`;
    const examData = {
        id: examId,
        title,
        school_id: schoolId,
        grade_id: selectedGrade,
        subject_id: selectedSubject,
        start_time: new Date(startTime).getTime(),
        duration_minutes: Number(duration),
        questions,
        status: 'scheduled',
        created_by: userData.user_id,
        created_at: serverTimestamp()
    };

    try {
        await set(ref(db, `edu/priv_sch/exams/${schoolId}/${examId}`), examData);
        alert('تم جدولة الاختبار بنجاح');
        onBack();
    } catch (e) {
        alert('حدث خطأ أثناء الحفظ');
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
            <h1 className="text-lg font-black text-gray-800 dark:text-white">جدولة اختبار موقوت</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Timed Examination</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <ClipboardList className="w-6 h-6" />
         </div>
      </div>

      <div className="p-4 space-y-6 overflow-y-auto no-scrollbar">
         {/* Basic Config */}
         <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] shadow-sm space-y-4 border border-gray-100 dark:border-gray-700">
            <input type="text" placeholder="عنوان الاختبار (مثال: اختبار أعمال السنة)" value={title} onChange={e => setTitle(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right font-black outline-none border border-transparent focus:border-primary/30 dark:text-white" />
            
            <div className="grid grid-cols-2 gap-3">
               <div>
                  <label className="block text-right text-[10px] font-black text-gray-400 mb-1 mr-2">وقت البدء</label>
                  <input type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-xs font-bold outline-none dark:text-white" />
               </div>
               <div>
                  <label className="block text-right text-[10px] font-black text-gray-400 mb-1 mr-2">المدة (بالدقائق)</label>
                  <input type="number" value={duration} onChange={e => setDuration(Number(e.target.value))} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-center font-black outline-none dark:text-white" />
               </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
               <select value={selectedStage} onChange={e => { setSelectedStage(e.target.value); setSelectedGrade(''); }} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none dark:text-white">
                  <option value="">المرحلة</option>
                  {stages.map((s:any) => <option key={s.id} value={s.id}>{s.label}</option>)}
               </select>
               <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)} disabled={!selectedStage} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none dark:text-white">
                  <option value="">الصف</option>
                  {(() => {
                        const stage = stages.find((s: any) => s.id === selectedStage) as any;
                        return stage?.grades ? Object.values(stage.grades).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>) : null;
                  })()}
               </select>
            </div>
         </div>

         {/* Questions Area */}
         <div className="space-y-4">
            <div className="flex justify-between items-center px-2">
               <h3 className="font-black text-gray-400 text-[10px] uppercase tracking-widest">الأسئلة ({questions.length})</h3>
               <button onClick={addQuestion} className="bg-primary text-white p-2 rounded-xl shadow-lg active:scale-90 transition-all">
                  <Plus className="w-4 h-4" />
               </button>
            </div>

            {questions.map((q, qIdx) => (
               <div key={q.id} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 space-y-4">
                  <div className="flex justify-between items-center">
                     <button onClick={() => setQuestions(questions.filter((_, i) => i !== qIdx))} className="text-red-400 p-1 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                     <span className="bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full text-[10px] font-black">سؤال {qIdx + 1}</span>
                  </div>
                  <textarea 
                    placeholder="اكتب نص السؤال هنا..." 
                    value={q.text}
                    onChange={e => {
                        const nq = [...questions];
                        nq[qIdx].text = e.target.value;
                        setQuestions(nq);
                    }}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-bold outline-none border-none resize-none dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                     {q.options?.map((opt, oIdx) => (
                        <div key={oIdx} className="relative">
                           <input 
                             type="text" 
                             placeholder={`خيار ${oIdx + 1}`} 
                             value={opt}
                             onChange={e => {
                                const nq = [...questions];
                                nq[qIdx].options![oIdx] = e.target.value;
                                setQuestions(nq);
                             }}
                             className={`w-full p-3 pr-10 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-[10px] font-bold outline-none border-2 transition-all ${q.correctAnswer === oIdx ? 'border-primary' : 'border-transparent'}`} 
                           />
                           <button 
                             onClick={() => {
                                const nq = [...questions];
                                nq[qIdx].correctAnswer = oIdx;
                                setQuestions(nq);
                             }}
                             className={`absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center ${q.correctAnswer === oIdx ? 'bg-primary text-white' : 'bg-gray-200 text-transparent'}`}
                           >
                              <Save className="w-3 h-3" />
                           </button>
                        </div>
                     ))}
                  </div>
               </div>
            ))}
         </div>

         <button 
           onClick={handleSaveExam}
           disabled={loading || questions.length === 0}
           className="w-full py-5 bg-primary text-white rounded-[2rem] font-black shadow-2xl shadow-primary/30 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-70"
         >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
            <span>حفظ وجدولة الاختبار</span>
         </button>
      </div>
    </div>
  );
};

export default PrivateSchoolExamSetup;
