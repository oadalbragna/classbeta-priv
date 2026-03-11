import React, { useState, useEffect } from 'react';
import { 
  PenTool, Calendar, BarChart3, BookOpen, ChevronLeft, Target, Bell, Search, Video,
  Clock, FileText, CheckCircle2, TrendingUp, AlertTriangle, Download, BrainCircuit,
  GraduationCap, Calculator, Atom, FlaskConical, Languages, ScrollText, ArrowRight,
  Flame, Zap, MessageCircle, MoreHorizontal, CalendarDays, Trophy
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { db } from '../../firebase';
import { ref, onValue } from 'firebase/database';

import GlobalSearchOverlay from '../shared/GlobalSearchOverlay';

interface SecondaryDashboardProps {
  onNavigate: (page: string, data?: any) => void;
  userData: any;
}

const SecondaryDashboard: React.FC<SecondaryDashboardProps> = ({ onNavigate, userData }) => {
  const { t, dir } = useTheme();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [userProgress, setUserProgress] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [showSearch, setShowSearch] = useState(false);

  const studentGrade = userData?.num_hub || '31';
  const isAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  const isPrivateSchool = userData?.account_type === 'private_school';
  const schoolId = userData?.private_school_data?.school_id;
  const gradeId = userData?.private_school_data?.grade_id;

  useEffect(() => {
    if (userData?.user_id) {
        onValue(ref(db, `edu/learner/progress/${userData.user_id}`), (snap) => {
            if (snap.exists()) setUserProgress(snap.val());
        });
    }

    const dataRef = isPrivateSchool 
        ? ref(db, `edu/priv_sch/data/${schoolId}/curriculum`)
        : ref(db, `edu/sch/subjects/${studentGrade}`);

    onValue(dataRef, (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            const list: any[] = [];
            Object.entries(data).forEach(([key, val]: [string, any]) => {
                if (isPrivateSchool && val.grade_id !== gradeId) return;

                const vis = val.visibility || 'public';
                if (vis === 'hidden') return;
                if (vis === 'admins' && !isAdmin) return;
                list.push({ id: key, ...val });
            });
            setSubjects(list);
        } else {
            setSubjects([]);
        }
        setLoading(false);
    });
  }, [studentGrade, userData, isAdmin, isPrivateSchool, schoolId, gradeId]);

  const calculateProgress = (subjectId: string, subjectLessons: any) => {
    if (!subjectLessons) return 0;
    const lessons = Object.keys(subjectLessons);
    if (lessons.length === 0) return 0;
    const path = isPrivateSchool ? 'private' : 'secondary';
    const completed = userProgress?.[path]?.[subjectId]?.completed_lessons || {};
    const completedCount = lessons.filter(lId => completed[lId]).length;
    return Math.round((completedCount / lessons.length) * 100);
  };

  const upcomingExams = [
    { id: 1, subject: 'الفيزياء', date: '20 NOV', daysLeft: 3, type: 'شهري' },
    { id: 2, subject: 'الرياضيات', date: '25 NOV', daysLeft: 8, type: 'نصفي' },
  ];

  const todaySchedule = [
    { id: 1, time: '08:00', subject: 'رياضيات', room: 'قاعة 1', status: 'done' },
    { id: 2, time: '09:30', subject: 'فيزياء', room: 'المختبر', status: 'now' },
    { id: 3, time: '11:00', subject: 'إنجليزي', room: 'قاعة 4', status: 'next' },
  ];

  const teachers = [
    { id: 1, name: 'أ. محمد عبيد', subject: 'الرياضيات', online: true, image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=MohamedObaid' },
    { id: 2, name: 'د. رفيعة', subject: 'الفيزياء', online: false, image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rafia' },
    { id: 3, name: 'أ. عزمي', subject: 'الإنجليزي', online: true, image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Azmi' },
  ];

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
         <div className="flex gap-3 items-center">
            <div className="relative">
                <img src={userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} className="w-12 h-12 rounded-full border-2 border-white shadow-sm" alt="Profile" />
                <div className="absolute -bottom-1 -right-1 bg-green-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded border border-white">
                    Lv.12
                </div>
            </div>
            <div>
                <h1 className="text-sm font-black text-gray-800 dark:text-white">مرحباً، {userData?.display_name?.split(' ')[0] || 'طالب'} 👋</h1>
                <div className="flex items-center gap-2 mt-1">
                    <span className="bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-[9px] font-bold px-2 py-0.5 rounded">
                        {userData?.num_hub ? 'الصف الثالث' : 'ثانوي'}
                    </span>
                    <div className="flex items-center gap-1 text-orange-500 bg-orange-50 px-2 py-0.5 rounded text-[9px] font-black border border-orange-100">
                        <Flame className="w-3 h-3 fill-current" />
                        <span>15 يوم</span>
                    </div>
                </div>
            </div>
         </div>
         <div className="flex gap-2">
            <div className="flex flex-col items-end">
                <span className="text-[10px] text-gray-400 font-bold">رصيد النقاط</span>
                <div className="flex items-center gap-1 text-yellow-500 font-black text-sm">
                    <Trophy className="w-4 h-4 fill-current" />
                    <span>2,450</span>
                </div>
            </div>
            <div className="relative" onClick={() => onNavigate('notifications')}>
                <div className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-gray-500 border border-gray-100 dark:border-gray-700">
                <Bell className="w-6 h-6" />
                </div>
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
            </div>
         </div>
      </div>

      {/* Modern Search Reference */}
      <div className="mb-6 relative group px-1">
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-indigo-500/20 rounded-2xl blur opacity-25 group-hover:opacity-50 transition-all"></div>
          <button 
            onClick={() => setShowSearch(true)}
            className="w-full h-14 bg-white dark:bg-gray-900 rounded-2xl border border-white dark:border-gray-800 shadow-xl shadow-blue-500/5 px-5 flex items-center justify-between group active:scale-[0.98] transition-all relative z-10"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                <Search className="w-5 h-5" />
              </div>
              <span className="text-xs font-black text-gray-400">البحث السريع عن الدروس والمواد...</span>
            </div>
            <div className="flex items-center gap-2">
               <div className="px-2 py-1 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700 text-[8px] font-black text-gray-400 tracking-widest uppercase">Global</div>
            </div>
          </button>
      </div>

      {/* Countdown Hero */}
      <div className="bg-gray-900 dark:bg-black rounded-[2rem] p-6 text-white mb-6 relative overflow-hidden shadow-xl group">
         <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-900/40 to-transparent z-0"></div>
         <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
               <div>
                  <h2 className="text-lg font-black mb-1">العد التنازلي</h2>
                  <p className="text-xs text-gray-400">امتحانات الشهادة السودانية</p>
               </div>
               <Target className="w-8 h-8 text-red-500 animate-pulse" />
            </div>
            
            <div className="flex gap-3 mb-4 text-center">
                <div className="bg-white/10 rounded-xl p-2 flex-1 backdrop-blur-md border border-white/5">
                    <span className="block text-2xl font-black">145</span>
                    <span className="text-[9px] text-gray-400">يوم</span>
                </div>
                <div className="bg-white/10 rounded-xl p-2 flex-1 backdrop-blur-md border border-white/5">
                    <span className="block text-2xl font-black">12</span>
                    <span className="text-[9px] text-gray-400">ساعة</span>
                </div>
                <div className="bg-white/10 rounded-xl p-2 flex-1 backdrop-blur-md border border-white/5">
                    <span className="block text-2xl font-black">30</span>
                    <span className="text-[9px] text-gray-400">دقيقة</span>
                </div>
            </div>

            <button onClick={() => onNavigate('schedule')} className="w-full bg-white text-gray-900 py-3 rounded-xl font-bold text-xs hover:bg-gray-100 transition-colors flex items-center justify-center gap-2">
                <span>عرض جدول المذاكرة</span>
                <ArrowRight className="w-4 h-4 rotate-180" />
            </button>
         </div>
      </div>

      {/* Quick Schedule */}
      <div className="mb-6">
         <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="font-bold text-gray-800 dark:text-white text-sm flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-blue-500" />
                جدول اليوم
            </h3>
            <span className="text-[10px] text-gray-400 font-mono">23 OCT</span>
         </div>
         <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {todaySchedule.map(item => (
                <div key={item.id} className={`min-w-[110px] p-3 rounded-2xl border flex flex-col justify-between ${item.status === 'now' ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'}`}>
                    <span className={`text-[10px] font-black ${item.status === 'now' ? 'text-blue-200' : 'text-gray-400'}`}>{item.time}</span>
                    <div>
                        <h4 className={`text-xs font-black mb-1 ${item.status === 'now' ? 'text-white' : 'text-gray-800 dark:text-white'}`}>{item.subject}</h4>
                        <p className={`text-[9px] font-bold ${item.status === 'now' ? 'text-blue-100' : 'text-gray-500'}`}>{item.room}</p>
                    </div>
                </div>
            ))}
         </div>
      </div>

      {/* Exam Alert */}
      {upcomingExams.length > 0 && (
        <div className="mb-6">
            <div className="flex justify-between items-center mb-3 px-1">
                <h3 className="font-bold text-gray-800 dark:text-white text-sm">الامتحانات القادمة</h3>
                <span className="text-[10px] text-red-500 font-bold bg-red-50 px-2 py-0.5 rounded">انتبه!</span>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {upcomingExams.map(exam => (
                    <div key={exam.id} className="min-w-[140px] bg-white dark:bg-gray-800 p-3 rounded-2xl border-l-4 border-l-red-500 shadow-sm border-y border-r border-gray-100 dark:border-gray-700">
                        <span className="text-[10px] text-gray-400 block mb-1">{exam.date}</span>
                        <h4 className="font-bold text-gray-800 dark:text-white text-sm">{exam.subject}</h4>
                        <div className="flex justify-between items-center mt-2">
                            <span className="text-[9px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-gray-500">{exam.type}</span>
                            <span className="text-[10px] font-bold text-red-500">{exam.daysLeft} أيام</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* Quick Tools Grid */}
      <div className="grid grid-cols-4 gap-2 mb-6">
         <button onClick={() => onNavigate('docs')} className="flex flex-col items-center gap-1 p-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:border-blue-300 transition-all">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                <FileText className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300">امتحانات</span>
         </button>
         <button onClick={() => onNavigate('summary')} className="flex flex-col items-center gap-1 p-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:border-purple-300 transition-all">
            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center">
                <BrainCircuit className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300">خرائط</span>
         </button>
         <button onClick={() => onNavigate('grades')} className="flex flex-col items-center gap-1 p-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:border-green-300 transition-all">
            <div className="w-10 h-10 bg-green-50 text-green-600 rounded-full flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300">الأداء</span>
         </button>
         <button onClick={() => onNavigate('live-class')} className="flex flex-col items-center gap-1 p-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:border-red-300 transition-all">
            <div className="w-10 h-10 bg-red-50 text-red-600 rounded-full flex items-center justify-center">
                <Video className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300">حصص</span>
         </button>
      </div>

      {/* Daily Challenge */}
      <div 
        onClick={() => onNavigate('quiz-page')}
        className="bg-gradient-to-r from-orange-500 to-red-500 rounded-[1.8rem] p-4 text-white mb-6 flex items-center justify-between shadow-lg relative overflow-hidden cursor-pointer"
      >
         <div className="relative z-10">
            <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-yellow-300 fill-current" />
                <span className="text-xs font-black uppercase tracking-widest">تحدي السرعة</span>
            </div>
            <h3 className="font-bold text-lg mb-1">أكمل 5 مسائل رياضيات</h3>
            <p className="text-[10px] text-white/80">+50 نقطة • ينتهي خلال 2 ساعة</p>
         </div>
         <div className="relative z-10 bg-white/20 p-2 rounded-xl backdrop-blur-md">
            <ArrowRight className="w-5 h-5 text-white rotate-180" />
         </div>
         <div className="absolute -left-4 -bottom-10 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
      </div>

      {/* Subjects Progress */}
      <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-700 mb-6">
         <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-800 dark:text-white text-sm">تقدم المنهج</h3>
            <button className="text-xs text-blue-600 font-bold" onClick={() => onNavigate('my-courses')}>التفاصيل</button>
         </div>
         <div className="space-y-4">
            {subjects.length > 0 ? subjects.map((sub, idx) => {
                const progress = calculateProgress(sub.id, sub.lessons);
                return (
                <div key={sub.id} className="flex items-center gap-3 cursor-pointer group" onClick={() => onNavigate('course-syllabus', sub)}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        idx % 5 === 0 ? 'bg-blue-50 border-blue-100 text-blue-500' :
                        idx % 5 === 1 ? 'bg-purple-50 border-purple-100 text-purple-500' :
                        idx % 5 === 2 ? 'bg-green-50 border-green-100 text-green-500' :
                        idx % 5 === 3 ? 'bg-orange-50 border-orange-100 text-orange-500' :
                        'bg-emerald-50 border-emerald-100 text-emerald-500'
                    }`}>
                        <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between mb-1">
                            <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{sub.name}</span>
                            <span className="text-[10px] font-bold text-gray-500">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
                            <div 
                                className={`h-full rounded-full transition-all duration-1000 ${progress > 75 ? 'bg-green-500' : progress > 50 ? 'bg-blue-500' : 'bg-orange-500'}`} 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>
                </div>
                );
            }) : (
                <div className="text-center py-4 text-gray-400 text-[10px] font-bold">لا توجد مواد دراسية حالياً</div>
            )}
         </div>
      </div>

      {/* تواصل مع معلميك */}
      <div className="mb-10">
          <div 
              onClick={() => onNavigate('chat')}
              className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 rounded-[2.5rem] shadow-xl shadow-blue-200 dark:shadow-blue-950/20 flex items-center justify-between cursor-pointer active:scale-95 transition-all group overflow-hidden relative"
          >
              <div className="absolute -left-4 -bottom-4 opacity-20 group-hover:scale-110 transition-transform"><MessageCircle className="w-32 h-32 text-white" /></div>
              <div className="relative z-10 text-right">
                  <h3 className="text-xl font-black text-white">تواصل مع معلميك</h3>
                  <p className="text-[10px] text-white/80 font-black mt-1">استفسر عن دروسك وتواصل مع المعلمين! 💬</p>
              </div>
              <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-[1.8rem] flex items-center justify-center text-white relative z-10">
                  <MessageCircle className="w-8 h-8 fill-current" />
              </div>
          </div>
          
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 mt-4">
            {teachers.map(teacher => (
               <div key={teacher.id} className="min-w-[130px] bg-white dark:bg-gray-900 p-3 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col items-center text-center cursor-pointer hover:border-blue-200 transition-colors" onClick={() => onNavigate('chat')}>
                  <div className="relative mb-2">
                     <img src={teacher.image} className="w-12 h-12 rounded-full bg-gray-100" alt={teacher.name} />
                     {teacher.online && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>}
                  </div>
                  <h4 className="text-xs font-bold text-gray-800 dark:text-white truncate w-full">{teacher.name}</h4>
                  <p className="text-[9px] text-gray-400 font-bold mb-2">{teacher.subject}</p>
                  <button className="bg-blue-50 text-blue-600 p-1.5 rounded-lg w-full flex justify-center">
                     <MessageCircle className="w-4 h-4" />
                  </button>
               </div>
            ))}
         </div>
      </div>

      <GlobalSearchOverlay 
        isOpen={showSearch} 
        onClose={() => setShowSearch(false)} 
        onNavigate={onNavigate} 
        userData={userData}
        dataSources={{
            subjects,
            lessons: [], // Secondary dashboard needs more fetching logic for these
            exams: [],
            docs: [],
            liveSessions: []
        }}
      />

    </div>
  );
};

export default SecondaryDashboard;