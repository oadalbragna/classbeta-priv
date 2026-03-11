
import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, School, GraduationCap, Laptop, ArrowLeft, BookOpen, Loader2
} from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

// Modular Views
import SchoolView from './course-manager/views/SchoolView';
import UniversityView from './course-manager/views/UniversityView';
import LearnerView from './course-manager/views/LearnerView';
import PrivateSchoolView from './course-manager/views/PrivateSchoolView';

interface CourseContentManagerProps {
  onBack: () => void;
}

type Mode = 'school' | 'university' | 'learner' | 'private';

const CourseContentManager: React.FC<CourseContentManagerProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [mode, setMode] = useState<Mode | null>(null);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);

  // Fetch staff for assignment (shared across views if needed)
  useEffect(() => {
    const teachersRef = ref(db, 'sys/users/profiles');
    const unsub = onValue(teachersRef, (snap) => {
        if (snap.exists()) {
            const list = Object.entries(snap.val())
                .filter(([_, v]: any) => v.is_type === 'tetcher' || v.is_type === 'admin')
                .map(([k, v]: any) => ({ uid: k, ...v }));
            setAllTeachers(list);
        }
    });
    return () => unsub();
  }, []);

  const handleBack = () => {
    if (mode) setMode(null);
    else onBack();
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={handleBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة المحتوى الدراسي</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest truncate max-w-[200px]">
             {mode === 'school' ? 'التعليم العام' : mode === 'university' ? 'التعليم الجامعي' : mode === 'learner' ? 'التعلم الذاتي' : mode === 'private' ? 'التعليم الخاص' : 'اختيار نظام الإدارة'}
           </p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><BookOpen className="w-6 h-6" /></div>
      </div>

      <div className="p-4">
        {!mode ? (
          <div className="space-y-4">
            <button onClick={() => setMode('school')} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-primary/50 transition-all group">
                <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform"><School className="w-8 h-8" /></div>
                <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعليم العام</h2><p className="text-xs text-gray-400 font-bold">المرحلة الابتدائية، المتوسطة، والثانوية</p></div>
            </button>
            <button onClick={() => setMode('university')} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-emerald-500/50 transition-all group">
                <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform"><GraduationCap className="w-8 h-8" /></div>
                <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعليم الجامعي</h2><p className="text-xs text-gray-400 font-bold">الجامعات، الكليات، والأقسام</p></div>
            </button>
            <button onClick={() => setMode('learner')} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-purple-500/50 transition-all group">
                <div className="w-16 h-16 bg-purple-50 dark:bg-purple-900/20 rounded-2xl flex items-center justify-center text-purple-500 group-hover:scale-110 transition-transform"><Laptop className="w-8 h-8" /></div>
                <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعلم الذاتي</h2><p className="text-xs text-gray-400 font-bold">كورسات، مهارات، ومسارات تعليمية</p></div>
            </button>
            <button onClick={() => setMode('private')} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-orange-500/50 transition-all group">
                <div className="w-16 h-16 bg-orange-50 dark:bg-orange-900/20 rounded-2xl flex items-center justify-center text-orange-500 group-hover:scale-110 transition-transform"><School className="w-8 h-8" /></div>
                <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعليم الخاص</h2><p className="text-xs text-gray-400 font-bold">المدارس الخاصة، الصفوف، والمواد</p></div>
            </button>
          </div>
        ) : (
          <>
            {mode === 'school' && <SchoolView onBack={() => setMode(null)} allTeachers={allTeachers} />}
            {mode === 'university' && <UniversityView onBack={() => setMode(null)} allTeachers={allTeachers} />}
            {mode === 'learner' && <LearnerView onBack={() => setMode(null)} />}
            {mode === 'private' && <PrivateSchoolView onBack={() => setMode(null)} allTeachers={allTeachers} />}
          </>
        )}
      </div>
    </div>
  );
};

export default CourseContentManager;
