import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, BookOpen, Clock, AlertCircle, CheckCircle, 
  PlayCircle, MoreVertical, ArrowLeft, Trophy, Star, 
  Download, ChevronLeft, Loader2, Sparkles, Target, Zap
} from 'lucide-react';
import { ref, onValue, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface MyCoursesPageProps {
  onBack: () => void;
  onNavigateToCourse: (course: any) => void;
  onNavigateToAssignment: () => void;
  userData?: any;
}

// Independent ProgressBar Component
const ProgressBar: React.FC<{ progress: number; color?: string; size?: 'sm' | 'md' }> = ({ progress, color = 'bg-primary', size = 'md' }) => (
  <div className={`w-full bg-gray-100 dark:bg-gray-800 ${size === 'sm' ? 'h-1.5' : 'h-2.5'} rounded-full overflow-hidden shadow-inner`}>
    <div 
      className={`h-full ${color} rounded-full transition-all duration-1000 ease-out relative`} 
      style={{ width: `${progress}%` }}
    >
      <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
    </div>
  </div>
);

// Independent CourseCard Component
const CourseCard: React.FC<{ 
  course: any; 
  onContinue: () => void; 
  onTaskAction: () => void;
  isCompleted?: boolean;
}> = ({ course, onContinue, onTaskAction, isCompleted }) => {
  const { t } = useTheme();

  if (isCompleted) {
    return (
      <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] shadow-sm border border-emerald-50 dark:border-emerald-900/30 relative overflow-hidden group">
        <div className="absolute -left-4 -top-4 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:scale-150 transition-transform"></div>
        
        <div className="flex justify-between items-start mb-4 relative z-10">
           <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600 shrink-0">
              <CheckCircle className="w-6 h-6" />
           </div>
           <div className="text-right flex-1 mx-4">
              <h3 className="font-black text-gray-800 dark:text-white text-sm mb-1">{course.title}</h3>
              <p className="text-[10px] text-gray-400 font-bold">{course.instructor}</p>
           </div>
           <div className="bg-emerald-500 text-white text-[10px] font-black px-3 py-1.5 rounded-full shadow-lg shadow-emerald-500/20">
              {course.grade || 'A+'}
           </div>
        </div>
        
        <div className="border-t border-gray-50 dark:border-gray-700/50 pt-4 flex justify-between items-center text-[10px] text-gray-500 font-bold">
           <span className="flex items-center gap-1.5"><Trophy className="w-3.5 h-3.5 text-yellow-500" /> النتيجة: {course.score}%</span>
           <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {course.date}</span>
        </div>
        
        <button className="w-full mt-4 py-3 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-600 dark:text-emerald-400 text-xs font-black rounded-2xl hover:bg-emerald-500 hover:text-white transition-all flex items-center justify-center gap-2 border border-emerald-100 dark:border-emerald-800/50">
           <Download className="w-4 h-4" />
           تحميل شهادة الإتمام
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] shadow-sm border border-gray-50 dark:border-gray-700 relative overflow-hidden group">
      <div className="flex justify-between items-start mb-4 relative z-10">
         <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:rotate-12 transition-transform">
            <BookOpen className="w-6 h-6" />
         </div>
         <div className="text-right flex-1 mx-4">
            <h3 className="font-black text-gray-800 dark:text-white text-sm mb-1">{course.title}</h3>
            <p className="text-[10px] text-gray-400 font-bold">{course.instructor}</p>
         </div>
         <button className="text-gray-300 hover:text-primary transition-colors">
            <MoreVertical className="w-5 h-5" />
         </button>
      </div>

      {/* Progress */}
      <div className="mb-5 px-1">
         <div className="flex justify-between text-[10px] font-black mb-2 uppercase tracking-widest">
            <span className="text-gray-400">{course.completedCount}/{course.totalCount} درس مكتمل</span>
            <span className="text-primary">{course.progress}%</span>
         </div>
         <ProgressBar progress={course.progress} />
      </div>

      {/* Next Task Alert (Smart Alert) */}
      {course.nextTask && (
        <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/30 rounded-2xl p-4 flex items-center justify-between mb-5 animate-pulse-subtle">
           <div className="text-right flex-1 ml-3">
              <p className="text-[11px] font-black text-orange-700 dark:text-orange-400 flex items-center justify-start gap-2">
                 <Zap className="w-3.5 h-3.5 fill-current" />
                 {course.nextTask}
              </p>
              <p className="text-[9px] text-orange-600/60 font-bold mt-1">آخر موعد: {course.deadline || 'قريباً'}</p>
           </div>
           <button 
              onClick={onTaskAction}
              className="bg-white dark:bg-gray-800 text-orange-600 text-[10px] font-black px-4 py-2 rounded-xl shadow-sm border border-orange-100 dark:border-orange-800 whitespace-nowrap hover:bg-orange-600 hover:text-white transition-all"
           >
              ابدأ الآن
           </button>
        </div>
      )}

      <button 
        onClick={onContinue}
        className="w-full py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-300 text-xs font-black hover:bg-primary hover:text-white transition-all flex items-center justify-center gap-2 group/btn"
      >
         <PlayCircle className="w-4.5 h-4.5 group-hover/btn:scale-110 transition-transform" />
         <span>متابعة من حيث توقفت</span>
         <ChevronLeft className="w-4 h-4 mr-1 opacity-0 group-hover/btn:opacity-100 -translate-x-2 group-hover/btn:translate-x-0 transition-all" />
      </button>
    </div>
  );
};

const MyCoursesPage: React.FC<MyCoursesPageProps> = ({ onBack, onNavigateToCourse, onNavigateToAssignment, userData }) => {
  const { dir, t } = useTheme();
  const [activeTab, setActiveTab] = useState<'ongoing' | 'completed'>('ongoing');
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<any[]>([]);
  const [points, setPoints] = useState(0);

  useEffect(() => {
    if (!userData?.user_id) return;

    setLoading(true);
    const progressRef = ref(db, `edu/learner/progress/${userData.user_id}`);
    
    const unsub = onValue(progressRef, async (snap) => {
      if (snap.exists()) {
        const progressData = snap.val();
        let allCourses: any[] = [];
        let totalPoints = 0;

        // Loop through context (school, university, etc)
        for (const contextId in progressData) {
          const contextCourses = progressData[contextId];
          for (const subjectId in contextCourses) {
            const subjectProgress = contextCourses[subjectId];
            
            // Get Subject Info from sch/subjects or univ/subjects
            // (In a real app, you'd fetch subject name and instructor)
            const isUniv = contextId.includes('_');
            const subjectPath = isUniv ? `edu/univ/subjects/${contextId}/${subjectId}` : `edu/sch/subjects/${contextId}/${subjectId}`;
            
            try {
              const subSnap = await get(ref(db, subjectPath));
              if (subSnap.exists()) {
                const subInfo = subSnap.val();
                const completedLessons = subjectProgress.completed_lessons || {};
                const completedCount = Object.keys(completedLessons).length;
                const totalCount = subInfo.lessons ? Object.keys(subInfo.lessons).length : 10;
                const progress = Math.min(100, Math.round((completedCount / (totalCount || 1)) * 100));
                
                totalPoints += completedCount * 10; // 10 points per lesson

                allCourses.push({
                  id: subjectId,
                  title: subInfo.name || subInfo.nm_ar || `مادة (${subjectId})`,
                  instructor: subInfo.instructor || 'أستاذ المادة',
                  progress,
                  completedCount,
                  totalCount,
                  nextTask: progress < 100 ? 'الدرس القادم بانتظارك' : null,
                  status: progress === 100 ? 'completed' : 'ongoing',
                  date: '2024/02/24',
                  score: 90
                });
              }
            } catch (e) {
              console.error(e);
            }
          }
        }
        setCourses(allCourses);
        setPoints(totalPoints);
      } else {
        // Mock data for demo if no real data
        setCourses([
          { id: 'm1', title: 'اللغة العربية - النحو', instructor: 'د. الصديق مبارك', progress: 65, completedCount: 13, totalCount: 20, nextTask: 'اختبار الفاعل والمفعول', deadline: 'غداً', status: 'ongoing' },
          { id: 'm2', title: 'الفيزياء: الميكانيكا', instructor: 'أ. محمد عبيد', progress: 30, completedCount: 6, totalCount: 20, nextTask: 'الواجب المنزلي 4', deadline: 'اليوم', status: 'ongoing' },
          { id: 'm3', title: 'مقدمة في الحاسوب', instructor: 'أ. سربكة محمد', progress: 100, completedCount: 10, totalCount: 10, status: 'completed', score: 95, date: '2024/01/15' }
        ]);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [userData]);

  const ongoingCourses = useMemo(() => courses.filter(c => c.status === 'ongoing'), [courses]);
  const completedCourses = useMemo(() => courses.filter(c => c.status === 'completed'), [courses]);

  const stats = useMemo(() => ({
    active: ongoingCourses.length,
    completed: completedCourses.length,
    avg: courses.length ? Math.round(courses.reduce((acc, c) => acc + c.progress, 0) / courses.length) : 0
  }), [ongoingCourses, completedCourses, courses]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-xs font-black text-gray-400 animate-pulse">جاري تحميل مسيرتك التعليمية...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none"></div>

      {/* Header */}
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md p-4 pt-8 sticky top-0 z-30 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-primary hover:text-white transition-all">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
        </button>
        <div className="text-center">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">محفظتي الأكاديمية</h1>
           <p className="text-[9px] text-primary font-black uppercase tracking-[0.2em]">Learning Journey</p>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 px-3 py-1.5 rounded-full border border-yellow-100 dark:border-yellow-800 flex items-center gap-1.5">
           <Star className="w-3.5 h-3.5 text-yellow-500 fill-current" />
           <span className="text-xs font-black text-yellow-700 dark:text-yellow-400">{points}</span>
        </div>
      </div>

      <div className="p-4 relative z-10">
        
        {/* Top Statistics Dashboard */}
        <div className="grid grid-cols-3 gap-3 mb-8">
           <div className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center mb-2">
                 <Target className="w-4 h-4" />
              </div>
              <span className="text-xl font-black text-gray-800 dark:text-white">{stats.active}</span>
              <span className="text-[8px] text-gray-400 font-black uppercase">جارية</span>
           </div>
           <div className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 flex items-center justify-center mb-2">
                 <CheckCircle className="w-4 h-4" />
              </div>
              <span className="text-xl font-black text-gray-800 dark:text-white">{stats.completed}</span>
              <span className="text-[8px] text-gray-400 font-black uppercase">مكتملة</span>
           </div>
           <div className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center mb-2">
                 <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-xl font-black text-gray-800 dark:text-white">{stats.avg}%</span>
              <span className="text-[8px] text-gray-400 font-black uppercase">معدل الإنجاز</span>
           </div>
        </div>

        {/* Tabs Slider */}
        <div className="flex bg-gray-100 dark:bg-gray-900 p-1.5 rounded-[1.5rem] shadow-inner mb-6 relative">
           <div 
             className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white dark:bg-gray-800 rounded-xl shadow-md transition-all duration-300 ease-out ${activeTab === 'completed' ? 'translate-x-[calc(100%+6px)]' : 'translate-x-0'}`}
             style={{ left: dir === 'rtl' ? 'auto' : '6px', right: dir === 'rtl' ? '6px' : 'auto' }}
           ></div>
           <button 
             onClick={() => setActiveTab('ongoing')}
             className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all relative z-10 ${activeTab === 'ongoing' ? 'text-primary' : 'text-gray-400'}`}
           >
             الدورات الجارية ({ongoingCourses.length})
           </button>
           <button 
             onClick={() => setActiveTab('completed')}
             className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all relative z-10 ${activeTab === 'completed' ? 'text-primary' : 'text-gray-400'}`}
           >
             المكتملة ({completedCourses.length})
           </button>
        </div>

        {/* Courses List */}
        <div className="space-y-4">
           {activeTab === 'ongoing' ? (
             ongoingCourses.length > 0 ? (
               ongoingCourses.map(course => (
                 <CourseCard 
                   key={course.id} 
                   course={course} 
                   onContinue={() => onNavigateToCourse(course)} 
                   onTaskAction={onNavigateToAssignment} 
                 />
               ))
             ) : (
               <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-700">
                  <BookOpen className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                  <p className="text-xs font-black text-gray-400">لا توجد دورات جارية حالياً</p>
               </div>
             )
           ) : (
             completedCourses.length > 0 ? (
               completedCourses.map(course => (
                 <CourseCard 
                   key={course.id} 
                   course={course} 
                   isCompleted 
                   onContinue={() => {}} 
                   onTaskAction={() => {}} 
                 />
               ))
             ) : (
               <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-700">
                  <Trophy className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                  <p className="text-xs font-black text-gray-400">ابدأ رحلتك لتحصل على أول شهادة</p>
               </div>
             )
           )}
        </div>
      </div>
    </div>
  );
};

export default MyCoursesPage;
