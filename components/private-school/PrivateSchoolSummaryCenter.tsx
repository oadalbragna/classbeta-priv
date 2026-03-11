import React, { useState, useEffect } from 'react';
import { ArrowRight, FileText, Download, Search, BookOpen, Loader2, Filter } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolSummaryCenterProps {
  userData: any;
  onBack: () => void;
}

const PrivateSchoolSummaryCenter: React.FC<PrivateSchoolSummaryCenterProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [summaries, setSummaries] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [subjects, setSubjects] = useState<any[]>([]);

  const schoolId = userData?.private_school_data?.school_id;
  const gradeId = userData?.private_school_data?.grade_id;

  useEffect(() => {
    if (!schoolId || !gradeId) return;

    // Fetch Subjects
    onValue(ref(db, `edu/priv_sch/data/${schoolId}/curriculum`), (snap) => {
        if (snap.exists()) setSubjects(Object.values(snap.val()).filter((s:any) => s.grade_id === gradeId));
    });

    // Fetch Summaries
    const sumRef = ref(db, `edu/priv_sch/data/${schoolId}/summaries`);
    const unsubscribe = onValue(sumRef, (snapshot) => {
        if (snapshot.exists()) {
            const list = Object.values(snapshot.val()).filter((s: any) => s.grade_id === gradeId);
            setSummaries(list);
        } else {
            setSummaries([]);
        }
        setLoading(false);
    });

    return () => unsubscribe();
  }, [schoolId, gradeId]);

  const filtered = summaries.filter(s => 
    (selectedSubject === 'all' || s.subject_id === selectedSubject) &&
    (s.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col" dir={dir}>
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl">
            <ArrowRight className="w-5 h-5 text-gray-500" />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">مركز الملخصات</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Digital Library</p>
         </div>
         <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center border border-blue-100">
            <FileText className="w-6 h-6" />
         </div>
      </div>

      <div className="p-4 space-y-4">
         <div className="flex gap-2">
            <div className="flex-1 relative">
               <input 
                 type="text" 
                 placeholder="بحث عن ملخص..." 
                 value={searchQuery}
                 onChange={e => setSearchQuery(e.target.value)}
                 className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white"
               />
               <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
            <select 
                value={selectedSubject} 
                onChange={e => setSelectedSubject(e.target.value)}
                className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 px-3 rounded-2xl text-[10px] font-black outline-none dark:text-white"
            >
                <option value="all">كل المواد</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
         </div>

         {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
         ) : filtered.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
               {filtered.map(sum => (
                  <div key={sum.id} className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group hover:border-primary/20 transition-all">
                     <button onClick={() => window.open(sum.file_url, '_blank')} className="p-3 bg-primary/10 text-primary rounded-2xl hover:bg-primary hover:text-white transition-all active:scale-90">
                        <Download className="w-5 h-5" />
                     </button>
                     <div className="flex-1 text-right px-4">
                        <h4 className="font-black text-gray-800 dark:text-white text-xs mb-1">{sum.title}</h4>
                        <div className="flex gap-2 justify-end items-center">
                           <span className="text-[8px] font-bold text-gray-400">{new Date(sum.upload_date).toLocaleDateString()}</span>
                           <span className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-[8px] font-black text-gray-500 uppercase">PDF</span>
                        </div>
                     </div>
                     <div className="w-12 h-12 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center text-gray-300">
                        <BookOpen className="w-6 h-6" />
                     </div>
                  </div>
               ))}
            </div>
         ) : (
            <div className="py-20 text-center opacity-40">
               <FileText className="w-12 h-12 mx-auto mb-4" />
               <p className="font-black text-sm">لا توجد ملخصات متاحة حالياً</p>
            </div>
         )}
      </div>
    </div>
  );
};

export default PrivateSchoolSummaryCenter;
