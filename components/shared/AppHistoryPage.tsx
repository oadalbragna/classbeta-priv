
import React, { useState, useEffect } from 'react';
import { ArrowRight, History, GitBranch, Clock, User, Info, CheckCircle2, ChevronRight, Loader2, ArrowLeft } from 'lucide-react';
import { ref, onValue, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface AppHistoryPageProps {
  onBack: () => void;
}

const AppHistoryPage: React.FC<AppHistoryPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // جلب آخر 50 تعديل من نظام السجل البرمجي
    const historyRef = ref(db, 'sys/system/app_modifications');
    const q = query(historyRef, orderByChild('timestamp'), limitToLast(50));

    const unsubscribe = onValue(q, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val()).map(([k, v]: any) => ({
          id: k,
          ...v
        })).sort((a, b) => b.timestamp - a.timestamp);
        setHistory(list);
      } else {
        setHistory([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in flex flex-col" dir="rtl">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-primary hover:text-white transition-all">
          <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
          <h1 className="text-lg font-black text-gray-800 dark:text-white">سجل النسخ البرمجية</h1>
          <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">Version Control Archive</p>
        </div>
        <div className="w-12 h-12 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner">
          <GitBranch className="w-7 h-7" />
        </div>
      </div>

      <div className="p-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-[2rem] border border-blue-100 dark:border-blue-800 mb-8 flex gap-4">
              <Info className="w-6 h-6 text-blue-500 shrink-0" />
              <div className="text-right">
                  <h4 className="text-xs font-black text-blue-700 dark:text-blue-300 mb-1">لماذا هذا السجل؟</h4>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed font-bold">
                      بما أن زر "إعادة المحاولة" (Restore) قد يختفي عند ريفرش الصفحة، هذا السجل محفوظ في السحابة للأبد. يمكنك دائماً طلب الرجوع لأي "رقم عملية" تراه هنا.
                  </p>
              </div>
          </div>

          <div className="space-y-4">
              {loading ? (
                  <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : history.length > 0 ? (
                  history.map((mod) => (
                      <div key={mod.id} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary transition-all">
                          <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-black text-primary bg-primary/5 px-2 py-1 rounded-lg">#{mod.mod_number}</span>
                              <div className="w-8 h-8 bg-gray-50 dark:bg-gray-700 rounded-xl flex items-center justify-center text-gray-300 group-hover:text-primary transition-colors">
                                  <Clock className="w-4 h-4" />
                              </div>
                          </div>
                          
                          <div className="text-right flex-1 px-4">
                              <h3 className="font-black text-gray-800 dark:text-white text-sm">عملية التعديل رقم ({mod.mod_number})</h3>
                              <p className="text-[10px] text-gray-400 font-bold mt-1 line-clamp-2">{mod.description}</p>
                              <div className="flex items-center justify-end gap-1.5 mt-2 opacity-50">
                                  <span className="text-[8px] font-mono">{new Date(mod.timestamp).toLocaleString('ar-EG')}</span>
                              </div>
                          </div>
                          
                          <CheckCircle2 className="w-5 h-5 text-green-500 opacity-20 group-hover:opacity-100 transition-opacity" />
                      </div>
                  ))
              ) : (
                  <div className="text-center py-20 text-gray-300 opacity-50 flex flex-col items-center">
                      <History className="w-16 h-16 mb-4" />
                      <p className="font-black text-sm uppercase tracking-[0.2em]">لا توجد بيانات مسجلة حالياً</p>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default AppHistoryPage;
