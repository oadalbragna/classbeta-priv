import React from 'react';
import { X, ArrowLeftRight, TrendingUp, AlertTriangle, Book, Clock, Award, Sparkles } from 'lucide-react';
import { StudentResult } from '../../../types/ARMS';

interface StudentComparisonProps {
  students: [StudentResult, StudentResult];
  onClose: () => void;
}

const StudentComparison: React.FC<StudentComparisonProps> = ({ students, onClose }) => {
  const [s1, s2] = students;

  const CompareRow = ({ label, v1, v2, higherIsBetter = true }: any) => {
    const isV1Better = higherIsBetter ? v1 > v2 : v1 < v2;
    const isV2Better = higherIsBetter ? v2 > v1 : v2 < v1;

    return (
      <div className="grid grid-cols-3 gap-4 py-6 border-b dark:border-gray-800 items-center">
        <div className={`text-center p-3 rounded-2xl transition-all ${isV1Better ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'text-gray-400'}`}>
          <span className="text-sm font-black">{v1}</span>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{label}</p>
        </div>
        <div className={`text-center p-3 rounded-2xl transition-all ${isV2Better ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'text-gray-400'}`}>
          <span className="text-sm font-black">{v2}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in text-right" dir="rtl">
      <div className="bg-white dark:bg-gray-950 w-full max-w-4xl rounded-[3.5rem] shadow-2xl overflow-hidden border border-white/10 flex flex-col">
        <div className="p-8 bg-gray-50 dark:bg-gray-900 flex justify-between items-center border-b dark:border-gray-800">
           <button onClick={onClose} className="px-6 py-3 bg-white dark:bg-gray-800 rounded-2xl text-gray-500 hover:text-primary transition-all flex items-center gap-2 font-black text-xs shadow-sm">
              <ArrowLeftRight className="w-5 h-5 rotate-180" /> الرجوع للقائمة
           </button>
           <div className="flex items-center gap-3">
              <h3 className="text-xl font-black">مقارنة الأداء الأكاديمي</h3>
              <Sparkles className="w-6 h-6 text-primary animate-pulse" />
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 no-scrollbar">
           {/* Headers */}
           <div className="grid grid-cols-3 gap-4 mb-10 items-center">
              <div className="text-center space-y-2">
                 <div className="w-16 h-16 bg-primary/10 rounded-3xl mx-auto flex items-center justify-center text-primary text-xl font-black shadow-inner">
                    {s1.student_name[0]}
                 </div>
                 <p className="text-xs font-black dark:text-white line-clamp-1">{s1.student_name}</p>
                 <p className="text-[9px] text-gray-400 font-mono">{s1.student_id}</p>
              </div>
              <div className="text-center">
                 <div className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-xl inline-block text-[10px] font-black text-gray-400 uppercase tracking-widest">VS</div>
              </div>
              <div className="text-center space-y-2">
                 <div className="w-16 h-16 bg-indigo-100 rounded-3xl mx-auto flex items-center justify-center text-indigo-600 text-xl font-black shadow-inner">
                    {s2.student_name[0]}
                 </div>
                 <p className="text-xs font-black dark:text-white line-clamp-1">{s2.student_name}</p>
                 <p className="text-[9px] text-gray-400 font-mono">{s2.student_id}</p>
              </div>
           </div>

           {/* Metrics */}
           <div className="space-y-2">
              <CompareRow label="المعدل التراكمي" v1={s1.cumulative_gpa} v2={s2.cumulative_gpa} />
              <CompareRow label="المعدل الفصلي" v1={s1.semester_gpa} v2={s2.semester_gpa} />
              <CompareRow label="إجمالي الساعات" v1={s1.total_credits} v2={s2.total_credits} />
              <CompareRow label="المواد المحمولة" v1={s1.failed_subjects_count} v2={s2.failed_subjects_count} higherIsBetter={false} />
              <CompareRow label="عدد الإنذارات" v1={s1.warnings_count || 0} v2={s2.warnings_count || 0} higherIsBetter={false} />
           </div>

           {/* Subject Analysis */}
           <div className="mt-12 p-8 bg-gray-50 dark:bg-gray-900 rounded-[2.5rem] border dark:border-gray-800">
              <h4 className="font-black text-sm mb-6 flex items-center gap-2">
                 <Book className="w-5 h-5 text-primary" /> تحليل المواد المشتركة
              </h4>
              <div className="space-y-4 text-center text-gray-400 py-10">
                 <TrendingUp className="w-12 h-12 mx-auto opacity-10 mb-2" />
                 <p className="text-xs font-bold">جاري مقارنة الدرجات في المقررات المتشابهة...</p>
              </div>
           </div>
        </div>

        <div className="p-8 bg-gray-50 dark:bg-gray-900 border-t dark:border-gray-800 text-center">
           <p className="text-[9px] text-gray-400 font-black uppercase tracking-[0.2em]">Generated by ARMS Intelligence Engine</p>
        </div>
      </div>
    </div>
  );
};

export default StudentComparison;
