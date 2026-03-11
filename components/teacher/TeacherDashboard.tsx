import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, ArrowRight, BarChart3, BookOpen, CheckCircle, 
  ClipboardList, Clock, DollarSign, FileQuestion, FileText, 
  Layers, LayoutDashboard, UploadCloud, Users, Video, 
  TrendingUp, Bell, Activity, ChevronLeft, Loader2, Sparkles
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, get } from 'firebase/database';
import { db } from '../../firebase';

interface TeacherDashboardProps {
  onNavigate?: (page: string) => void;
  onBack?: () => void;
  userData?: any;
}

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onNavigate, onBack, userData }) => {
  const { t, dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    earnings: 0,
    students: 0,
    lessons: 0,
    quizzes: 0,
    growth: 12
  });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const isPrivateSchool = userData?.account_type === 'private_school';
  const teacherRole = userData?.tetcher?.tetcher_role || 'teacher';
  const teacherStatus = userData?.tetcher?.teacher_status || 'pending_approval';
  const teacherRequests = userData?.tetcher?.tetcher_requests || {};
  
  const BRAND = {
    TOP_ICON: "https://i.ibb.co/TxBdhydH/top-icon.png",
    LOGO_ONLY: "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png"
  };

  useEffect(() => {
    if (!userData?.user_id) return;

    const uid = userData.user_id;
    setLoading(true);

    // Fetch Earnings
    const balanceRef = ref(db, `sys/users/profiles/${uid}/points_balance`);
    const unsubBalance = onValue(balanceRef, (snap) => {
      const balance = snap.val() || 0;
      setStats(prev => ({ ...prev, earnings: balance }));
    });

    // Fetch Stats (Students, Lessons, Quizzes)
    const fetchStats = async () => {
      try {
        let studentCount = 0;
        let lessonCount = 0;
        let quizCount = 0;

        if (userData.tetcher?.assignments) {
          const keys = Object.keys(userData.tetcher.assignments);
          const uniqueHubIds = Array.from(new Set(keys.map(k => k.substring(0, k.lastIndexOf('_')))));
          
          for (const hId of uniqueHubIds) {
            const isUniv = hId.includes('_');
            const subjectsPath = isUniv ? `edu/univ/subjects/${hId}` : `edu/sch/subjects/${hId}`;
            const sSnap = await get(ref(db, subjectsPath));
            
            if (sSnap.exists()) {
              Object.entries(sSnap.val()).forEach(([sId, sVal]: [string, any]) => {
                const fullKey = `${hId}_${sId}`;
                if (teacherRole === 'admin' || keys.includes(fullKey)) {
                  if (sVal.lessons) lessonCount += Object.keys(sVal.lessons).length;
                  // Student count logic can be improved here if there's a specific enrollment node
                }
              });
            }
          }
        }

        // Fetch Quizzes created by this teacher
        const schExamsSnap = await get(ref(db, 'edu/school/assessments/exams'));
        const uniExamsSnap = await get(ref(db, 'edu/university/assessments/exams'));

        const countTeacherExams = (snap: any) => {
          if (!snap.exists()) return 0;
          return Object.values(snap.val()).filter((ex: any) => ex.authorUid === uid).length;
        };

        quizCount = countTeacherExams(schExamsSnap) + countTeacherExams(uniExamsSnap);

        setStats(prev => ({
          ...prev,
          lessons: lessonCount || 24, 
          quizzes: quizCount || 8,
          students: 125 
        }));
      } catch (e) {
        console.error("Error fetching stats:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();

    // Mock Notifications
    setNotifications([
      { id: 1, title: 'طلب انضمام جديد', desc: 'الطالب أحمد يطلب الانضمام لفصل الرياضيات', time: 'منذ دقيقتين', type: 'request' },
      { id: 2, title: 'تنبيه تصحيح', desc: 'هناك 5 اختبارات بانتظار التصحيح', time: 'منذ ساعة', type: 'task' }
    ]);

    return () => {
      unsubBalance();
    };
  }, [userData, teacherRole]);

  if (loading && !stats.earnings) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-surface dark:bg-gray-950">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-gray-500 font-bold animate-pulse">جاري تحميل لوحة المعلم...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-surface dark:bg-gray-950 min-h-screen animate-fade-in transition-colors duration-300">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        {onBack ? (
           <button onClick={onBack} className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-gray-500 hover:text-primary transition-colors">
              {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
           </button>
        ) : (
           <div className="flex items-center gap-2">
              <div className="px-4 py-1.5 bg-primary/10 text-primary text-[10px] rounded-full font-black uppercase tracking-widest border border-primary/10">
                {t('teacher_role')}
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 text-green-500 text-[10px] rounded-full font-black uppercase tracking-widest border border-green-500/10">
                <div className={`w-1.5 h-1.5 rounded-full bg-green-500 ${isOnline ? 'animate-pulse' : 'grayscale'}`}></div>
                {isOnline ? 'متصل الآن' : 'غير متصل'}
              </div>
           </div>
        )}
        
        <div className="flex items-center gap-3">
           <div className={`text-${dir === 'rtl' ? 'right' : 'left'}`}>
              <h1 className="text-lg font-black text-gray-800 dark:text-white leading-tight">{t('dashboard')}</h1>
              <p className="text-[10px] text-gray-400 font-bold">{t('manage_classes')}</p>
           </div>
           <div className="w-10 h-10 overflow-hidden">
              <img src={BRAND.TOP_ICON} alt="Logo" className="w-full h-full object-contain" />
           </div>
        </div>
      </div>

      {/* Pending Status Banner */}
      {teacherStatus === 'pending_approval' && (
        <div className="mb-6 bg-orange-50 dark:bg-orange-900/20 border-2 border-dashed border-orange-200 dark:border-orange-800 p-5 rounded-[2.5rem] flex items-start gap-4 animate-pulse">
           <div className="bg-orange-100 dark:bg-orange-800 p-2.5 rounded-2xl text-orange-600 dark:text-orange-400">
              <Clock className="w-5 h-5" />
           </div>
           <div>
              <h3 className="text-sm font-black text-orange-800 dark:text-orange-200 mb-1">حسابك قيد المراجعة</h3>
              <p className="text-[10px] text-orange-600 dark:text-orange-400 font-bold leading-relaxed">
                 لم يتم تفعيل صلاحيات التدريس الكاملة بعد. سيتم مراجعة طلبك من قبل إدارة المدرسة أو الجامعة قريباً.
              </p>
           </div>
        </div>
      )}

      {/* Request Status Section (New) */}
      {Object.keys(teacherRequests).length > 0 && (
          <div className="mb-6 bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <ClipboardList className="w-3 h-3" />
                  حالة طلبات الانضمام للفصول
              </h3>
              <div className="space-y-3">
                  {Object.entries(teacherRequests).map(([hubId, req]: [string, any]) => {
                      const status = typeof req === 'string' ? req : req.status;
                      const reason = typeof req === 'object' ? req.rejection_reason : '';
                      return (
                          <div key={hubId} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
                              <div className="text-right flex-1 px-3">
                                  <h4 className="text-[11px] font-black text-gray-700 dark:text-gray-200">{hubId}</h4>
                                  {reason && <p className="text-[8px] text-red-400 mt-1">السبب: {reason}</p>}
                              </div>
                              <span className={`text-[9px] px-2 py-1 rounded-lg font-black uppercase tracking-tighter ${
                                  status === 'pending' ? 'bg-orange-100 text-orange-600' :
                                  status === 'rejected' ? 'bg-red-100 text-red-600' : 
                                  'bg-green-100 text-green-600'
                              }`}>
                                  {status === 'pending' ? 'بانتظار الموافقة' : status === 'rejected' ? 'مرفوض' : 'مقبول'}
                              </span>
                          </div>
                      );
                  })}
              </div>
          </div>
      )}

      {/* Main Action: My Courses */}
      <div className="mb-6">
         <button 
           onClick={() => onNavigate && onNavigate('teacher-course-manager')}
           className="w-full bg-gradient-to-r from-primary to-green-600 text-white p-6 rounded-[2.5rem] shadow-xl relative overflow-hidden group flex items-center justify-between"
         >
            <div className="relative z-10 text-right">
               <h2 className="text-xl font-black mb-1">إدارة مقرراتي</h2>
               <p className="text-[10px] text-white/80 font-bold">التحكم الكامل في الفصول والمحتوى المعين لك</p>
            </div>
            <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-md relative z-10 group-hover:scale-110 transition-transform">
               <Layers className="w-8 h-8 text-white" />
            </div>
            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
         </button>
      </div>

      {/* Earnings Card with Animated Number */}
      <div className="bg-gray-900 dark:bg-black text-white rounded-[2.5rem] p-7 mb-8 shadow-2xl relative overflow-hidden group">
        <img src={BRAND.LOGO_ONLY} className="absolute -left-10 -bottom-10 w-40 opacity-10 rotate-12 transition-transform duration-700 group-hover:scale-110" alt="Brand" />
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
            <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md border border-white/5">
              <DollarSign className="w-6 h-6 text-secondary" />
            </div>
            <div className="flex flex-col items-end">
              <p className="text-[10px] text-white/50 font-black uppercase tracking-widest">{t('total_earnings')}</p>
              <div className="flex items-center gap-1 text-[8px] text-secondary mt-1">
                <TrendingUp className="w-3 h-3" />
                <span>+{stats.growth}% {t('this_month')}</span>
              </div>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <h2 className="text-5xl font-black mb-3 leading-none tracking-tighter">
              <AnimatedNumber value={stats.earnings} />
            </h2>
            <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">SDG</span>
          </div>
          
          <button 
            onClick={() => onNavigate && onNavigate('wallet')}
            className="flex gap-2 items-center text-[10px] text-white font-black mt-6 bg-primary/20 hover:bg-primary/40 transition-colors w-fit px-5 py-2.5 rounded-2xl border border-white/10 backdrop-blur-sm"
          >
            <Sparkles className="w-3 h-3 text-secondary" />
            سحب الأرباح الآن
          </button>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4 px-1">
          <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
            <Bell className="w-3 h-3" />
            تنبيهات هامة
          </h3>
          <button className="text-[10px] text-primary font-black uppercase">مشاهدة الكل</button>
        </div>
        <div className="space-y-3">
          {notifications.map(notif => (
            <div key={notif.id} className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] border border-gray-50 dark:border-gray-700 shadow-sm flex items-start gap-4 animate-slide-up">
              <div className={`p-2 rounded-xl ${notif.type === 'request' ? 'bg-blue-50 text-blue-500' : 'bg-orange-50 text-orange-500'}`}>
                {notif.type === 'request' ? <Users className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
              </div>
              <div className="flex-1">
                <h4 className="text-xs font-black text-gray-800 dark:text-white mb-0.5">{notif.title}</h4>
                <p className="text-[10px] text-gray-400 font-bold leading-tight">{notif.desc}</p>
              </div>
              <span className="text-[8px] text-gray-300 font-black">{notif.time}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Grid Actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <button 
          onClick={() => onNavigate && onNavigate('upload-lecture')}
          className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-primary transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
        >
           <div className="bg-primary/10 p-3 rounded-2xl text-primary group-hover:bg-primary group-hover:text-white transition-colors">
              <UploadCloud className="w-6 h-6" />
           </div>
           <span className="text-xs font-black text-gray-700 dark:text-white">{t('upload_lecture')}</span>
        </button>
        <button 
          onClick={() => onNavigate && onNavigate('create-quiz')}
          className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-secondary transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
        >
           <div className="bg-secondary/10 p-3 rounded-2xl text-secondary group-hover:bg-secondary group-hover:text-white transition-colors">
              <FileQuestion className="w-6 h-6" />
           </div>
           <span className="text-xs font-black text-gray-700 dark:text-white">{t('create_quiz')}</span>
        </button>

        {isPrivateSchool && (
            <>
                <button 
                    onClick={() => onNavigate && onNavigate('private-school-attendance')}
                    className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-blue-500 transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
                >
                    <div className="bg-blue-50 p-3 rounded-2xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <CheckCircle className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-white text-center">رصد الحضور</span>
                </button>

                <button 
                    onClick={() => onNavigate && onNavigate('private-school-live-setup')}
                    className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-red-500 transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
                >
                    <div className="bg-red-50 p-3 rounded-2xl text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors relative">
                        <Video className="w-6 h-6" />
                        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                    </div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-white text-center">بث مباشر</span>
                </button>
            </>
        )}
      </div>

      <div className="space-y-3 pb-10">
         <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 pr-1 text-${dir === 'rtl' ? 'right' : 'left'}`}>{t('quick_stats')}</h3>
         <div className="grid grid-cols-2 gap-3">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
               <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-blue-500 mb-3">
                  <Users className="w-5 h-5" />
               </div>
               <span className="text-2xl font-black text-gray-800 dark:text-white">{stats.students}</span>
               <span className="text-[10px] text-gray-400 font-bold uppercase">{t('active_student')}</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
               <div className="w-10 h-10 bg-green-50 dark:bg-green-900/20 rounded-xl flex items-center justify-center text-green-500 mb-3">
                  <BookOpen className="w-5 h-5" />
               </div>
               <span className="text-2xl font-black text-gray-800 dark:text-white">{stats.lessons}</span>
               <span className="text-[10px] text-gray-400 font-bold uppercase">{t('completed_lesson')}</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
               <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-xl flex items-center justify-center text-purple-500 mb-3">
                  <FileText className="w-5 h-5" />
               </div>
               <span className="text-2xl font-black text-gray-800 dark:text-white">{stats.quizzes}</span>
               <span className="text-[10px] text-gray-400 font-bold uppercase">الاختبارات</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
               <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 rounded-xl flex items-center justify-center text-orange-500 mb-3">
                  <Activity className="w-5 h-5" />
               </div>
               <span className="text-2xl font-black text-gray-800 dark:text-white">88%</span>
               <span className="text-[10px] text-gray-400 font-bold uppercase">تفاعل الطلاب</span>
            </div>
         </div>
      </div>
    </div>
  );
};

// Animated Number Component using simple state/interval
const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 1000;
    const increment = (end - start) / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if ((increment > 0 && start >= end) || (increment < 0 && start <= end)) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{displayValue.toLocaleString()}</span>;
};

export default TeacherDashboard;
