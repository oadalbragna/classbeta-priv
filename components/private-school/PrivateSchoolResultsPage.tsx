import React, { useState, useEffect } from 'react';
import { ArrowRight, Award, BookOpen, Calculator, Calendar, Loader2, Star, TrendingUp } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolResultsPageProps {
  userData: any;
  onBack: () => void;
}

const PrivateSchoolResultsPage: React.FC<PrivateSchoolResultsPageProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<Record<string, string>>({});

  const schoolId = userData?.private_school_data?.school_id;
  const studentUid = userData?.user_id;

  useEffect(() => {
    if (!schoolId || !studentUid) return;

    // 1. Fetch Subjects names
    const subRef = ref(db, `edu/priv_sch/data/${schoolId}/curriculum`);
    onValue(subRef, (snap) => {
        if (snap.exists()) {
            const subs: any = {};
            Object.values(snap.val()).forEach((s: any) => subs[s.id] = s.name);
            setSubjects(subs);
        }
    });

    // 2. Fetch Results
    const resRef = ref(db, `edu/priv_sch/data/${schoolId}/results/${studentUid}`);
    const unsubscribe = onValue(resRef, (snapshot) => {
        if (snapshot.exists()) {
            setResults(Object.values(snapshot.val()));
        } else {
            setResults([]);
        }
        setLoading(false);
    });

    return () => unsubscribe();
  }, [schoolId, studentUid]);

  const calculateTotal = () => {
      if (results.length === 0) return { score: 0, total: 0, percentage: 0 };
      const score = results.reduce((acc, r) => acc + r.score, 0);
      const total = results.reduce((acc, r) => acc + r.total_possible, 0);
      return { score, total, percentage: Math.round((score / total) * 100) };
  };

  const stats = calculateTotal();

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col" dir={dir}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl">
            <ArrowRight className="w-5 h-5 text-gray-500" />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">نتائجي الأكاديمية</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Student Report Card</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Award className="w-6 h-6" />
         </div>
      </div>

      <div className="p-4 space-y-6">
         {/* Summary Card */}
         <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-[2.5rem] p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
            <div className="relative z-10 flex items-center justify-between">
               <div className="text-right">
                  <span className="text-[10px] font-black text-primary uppercase tracking-widest block mb-1">المعدل العام</span>
                  <h2 className="text-4xl font-black mb-2">{stats.percentage}%</h2>
                  <div className="flex gap-2">
                     <span className="bg-white/10 px-3 py-1 rounded-full text-[9px] font-bold">المجموع: {stats.score}/{stats.total}</span>
                     <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-[9px] font-black uppercase">ناجح</span>
                  </div>
               </div>
               <div className="w-20 h-20 bg-white/5 rounded-full border border-white/10 flex items-center justify-center">
                  <Star className="w-10 h-10 text-yellow-400 fill-yellow-400" />
               </div>
            </div>
         </div>

         {/* Results List */}
         <div className="space-y-3">
            <h3 className="font-black text-gray-400 text-[10px] uppercase tracking-[0.2em] px-2">تفاصيل المواد</h3>
            {loading ? (
                <div className="py-10 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : results.length > 0 ? (
                results.map((res, idx) => (
                    <div key={idx} className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between transition-all hover:border-primary/20">
                        <div className="text-left">
                            <span className="text-sm font-black text-primary">{Math.round((res.score / res.total_possible) * 100)}%</span>
                            <p className="text-[8px] text-gray-400 font-bold uppercase">{res.exam_type}</p>
                        </div>
                        <div className="flex-1 text-right px-4">
                            <h4 className="font-bold text-gray-800 dark:text-white text-sm">{subjects[res.subject_id] || 'مادة غير معروفة'}</h4>
                            <p className="text-[10px] text-gray-400">الدرجة: {res.score} من {res.total_possible}</p>
                        </div>
                        <div className="w-10 h-10 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center text-gray-400">
                            <BookOpen className="w-5 h-5" />
                        </div>
                    </div>
                ))
            ) : (
                <div className="text-center py-20 opacity-40">
                    <Calculator className="w-12 h-12 mx-auto mb-4" />
                    <p className="font-black text-sm">لم يتم رصد أي درجات بعد</p>
                </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default PrivateSchoolResultsPage;
