import React, { useState, useEffect } from 'react';
import { X, Clock, CheckCircle2, Loader2, Save, AlertCircle } from 'lucide-react';
import { ref, set, serverTimestamp, update, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolExamViewProps {
  examData: any;
  userData: any;
  onComplete: () => void;
}

const PrivateSchoolExamView: React.FC<PrivateSchoolExamViewProps> = ({ examData, userData, onComplete }) => {
  const { dir } = useTheme();
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
        const endTime = examData.start_time + (examData.duration_minutes * 60 * 1000);
        const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        setTimeLeft(remaining);
        if (remaining <= 0) {
            handleSubmit();
        }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async () => {
    if (isSubmitting || finished) return;
    setIsSubmitting(true);

    let score = 0;
    examData.questions.forEach((q: any) => {
        if (answers[q.id] === q.correctAnswer) {
            score += q.points;
        }
    });

    const resultId = `res_${Date.now()}`;
    const resultData = {
        exam_id: examData.id,
        student_id: userData.user_id,
        score,
        total_possible: examData.questions.reduce((acc: number, q: any) => acc + q.points, 0),
        answers,
        submitted_at: serverTimestamp()
    };

    try {
        await set(ref(db, `edu/priv_sch/data/${examData.school_id}/results/${userData.user_id}/${resultId}`), {
            subject_id: examData.subject_id,
            exam_type: 'monthly',
            score,
            total_possible: resultData.total_possible,
            date: Date.now()
        });

        // Award points based on performance (e.g., 1 point per 10 score points)
        const earnedPoints = Math.floor(score / 10);
        if (earnedPoints > 0) {
            const rewardId = `rew_exam_${Date.now()}`;
            await update(ref(db, `edu/priv_sch/data/${examData.school_id}/rewards/${userData.user_id}/${rewardId}`), {
                points: earnedPoints,
                reason: `التميز في اختبار: ${examData.title}`,
                timestamp: Date.now()
            });
            // Update balance
            get(ref(db, `sys/users/profiles/${userData.user_id}/points_balance`)).then(snap => {
                const current = snap.val() || 0;
                update(ref(db, `sys/users/profiles/${userData.user_id}`), { points_balance: current + earnedPoints });
            });
        }

        setFinished(true);
    } catch (e) {
        alert('فشل حفظ النتيجة');
    } finally {
        setIsSubmitting(false);
    }
  };

  const formatTime = (s: number) => {
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (finished) {
      return (
          <div className="fixed inset-0 z-[1000] bg-white dark:bg-gray-950 flex flex-col items-center justify-center p-10 text-center animate-fade-in">
              <div className="w-24 h-24 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
              <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">تم تسليم الاختبار!</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">لقد انتهيت من أداء الاختبار بنجاح. تم رصد نتيجتك في السجل الأكاديمي.</p>
              <button onClick={onComplete} className="w-full max-w-xs py-4 bg-primary text-white rounded-2xl font-black shadow-xl">العودة للرئيسية</button>
          </div>
      );
  }

  return (
    <div className="fixed inset-0 z-[1000] bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden" dir={dir}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${timeLeft < 60 ? 'bg-red-50 text-red-500 animate-pulse' : 'bg-gray-50 text-gray-500 dark:bg-gray-700 dark:text-gray-300'}`}>
               <Clock className="w-4 h-4" />
               <span className="text-sm font-mono font-black">{formatTime(timeLeft)}</span>
            </div>
         </div>
         <div className="text-right">
            <h1 className="text-sm font-black text-gray-800 dark:text-white truncate max-w-[150px]">{examData.title}</h1>
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Live Exam Mode</p>
         </div>
         <div className="w-9"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar pb-32">
         {examData.questions.map((q: any, idx: number) => (
            <div key={q.id} className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] shadow-sm border border-gray-100 dark:border-gray-700 space-y-5">
               <div className="flex justify-between items-start">
                  <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-[9px] font-black">{q.points} نقاط</span>
                  <span className="text-[10px] font-black text-gray-400">سؤال {idx + 1}</span>
               </div>
               <h3 className="text-sm font-bold text-gray-800 dark:text-white leading-relaxed text-right">{q.text}</h3>
               
               <div className="space-y-2">
                  {q.options.map((opt: string, oIdx: number) => (
                     <button 
                        key={oIdx}
                        onClick={() => setAnswers({...answers, [q.id]: oIdx})}
                        className={`w-full p-4 rounded-2xl text-right text-xs font-black transition-all border-2 flex items-center justify-between group ${answers[q.id] === oIdx ? 'border-primary bg-primary/5 text-primary shadow-sm' : 'border-gray-50 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400'}`}
                     >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${answers[q.id] === oIdx ? 'border-primary bg-primary' : 'border-gray-200'}`}>
                           {answers[q.id] === oIdx && <div className="w-2 h-2 bg-white rounded-full"></div>}
                        </div>
                        <span className="flex-1 px-4">{opt}</span>
                     </button>
                  ))}
               </div>
            </div>
         ))}
      </div>

      {/* Footer Action */}
      <div className="absolute bottom-0 left-0 right-0 p-6 bg-white dark:bg-gray-800 border-t dark:border-gray-700 z-50">
         <button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full py-5 bg-primary text-white rounded-[2rem] font-black shadow-2xl shadow-primary/30 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-70"
         >
            {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
            <span>إنهاء وتسليم الإجابات</span>
         </button>
      </div>
    </div>
  );
};

export default PrivateSchoolExamView;
