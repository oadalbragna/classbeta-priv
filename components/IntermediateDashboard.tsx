import React from 'react';
import { 
  Star, BookOpen, Gamepad2, Trophy, Clock, PlayCircle, ArrowRight, 
  Bell, Calendar, CheckSquare, MessageCircle, MoreHorizontal, Sparkles, 
  Medal, Target, Calculator, Globe, PenTool, Beaker, Layout, Lightbulb,
  Music, Palette, Bus, MapPin, Smile, Zap
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface IntermediateDashboardProps {
  onNavigate: (page: string) => void;
  userData: any;
}

const IntermediateDashboard: React.FC<IntermediateDashboardProps> = ({ onNavigate, userData }) => {
  const { t, dir } = useTheme();

  const subjects = [
    { id: 'math', name: 'الرياضيات', icon: <Calculator className="w-6 h-6" />, color: 'bg-blue-100 text-blue-600 border-blue-200' },
    { id: 'science', name: 'العلوم', icon: <Beaker className="w-6 h-6" />, color: 'bg-green-100 text-green-600 border-green-200' },
    { id: 'arabic', name: 'العربية', icon: <PenTool className="w-6 h-6" />, color: 'bg-orange-100 text-orange-600 border-orange-200' },
    { id: 'english', name: 'English', icon: <Globe className="w-6 h-6" />, color: 'bg-purple-100 text-purple-600 border-purple-200' },
    { id: 'art', name: 'الفنون', icon: <Palette className="w-6 h-6" />, color: 'bg-pink-100 text-pink-600 border-pink-200' },
  ];

  const assignments = [
    { id: 1, subject: 'الرياضيات', title: 'تمارين القسمة المطولة', due: 'غداً', isDone: false },
    { id: 2, subject: 'العلوم', title: 'تجرية الانصهار', due: 'اليوم', isDone: true },
    { id: 3, subject: 'اللغة العربية', title: 'إعراب سورة الفلق', due: 'الخميس', isDone: false },
  ];

  const badges = [
    { id: 1, name: "عبقري الرياضيات", icon: "🧮", color: "bg-blue-50 text-blue-600 border-blue-100" },
    { id: 2, name: "قارئ نهم", icon: "📚", color: "bg-yellow-50 text-yellow-600 border-yellow-100" },
    { id: 3, name: "ملتزم", icon: "⏰", color: "bg-green-50 text-green-600 border-green-100" },
  ];

  const schedule = [
    { id: 1, time: "08:00", subject: "رياضيات", room: "قاعة 3" },
    { id: 2, time: "09:30", subject: "علوم", room: "المختبر" },
    { id: 3, time: "11:00", subject: "لغة إنجليزية", room: "قاعة 2" },
  ];

  const activities = [
    { id: 1, title: "رحلة للمتحف", date: "الخميس", icon: <Bus className="w-5 h-5 text-yellow-600" />, color: "bg-yellow-100" },
    { id: 2, title: "دوري القدم", date: "الأحد", icon: <Trophy className="w-5 h-5 text-green-600" />, color: "bg-green-100" },
  ];

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-orange-50/30 dark:bg-gray-950 min-h-screen animate-fade-in" dir={dir}>
      
      {/* 1. Fun Header with Stats */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-14 h-14 bg-white rounded-full p-1 border-2 border-orange-200 shadow-sm">
               <img 
                 src={userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=Fun"} 
                 className="w-full h-full rounded-full object-cover" 
                 alt="Profile" 
               />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-yellow-400 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md border border-white shadow-sm">
               Lvl 5
            </div>
          </div>
          <div>
            <h1 className="text-lg font-black text-gray-800 dark:text-white">أهلاً، {userData?.display_name?.split(' ')[0] || 'بطل'}! 👋</h1>
            <div className="flex items-center gap-2 mt-1">
               <span className="text-[10px] font-bold text-gray-400 bg-white dark:bg-gray-800 px-2 py-0.5 rounded-lg border border-gray-100 dark:border-gray-700">الصف الثاني متوسط</span>
            </div>
          </div>
        </div>
        
        <div className="flex gap-2">
           <button onClick={() => onNavigate('notifications')} className="w-10 h-10 bg-white dark:bg-gray-800 rounded-2xl flex items-center justify-center text-gray-400 hover:text-orange-500 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
              <Bell className="w-5 h-5" />
           </button>
           <div className="h-10 px-3 bg-white dark:bg-gray-800 rounded-2xl flex items-center gap-1 shadow-sm border border-gray-100 dark:border-gray-700">
              <Trophy className="w-4 h-4 text-yellow-500" />
           </div>
        </div>
      </div>

      {/* Badges / Achievements Row */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar mb-6 pb-2">
         <div className="bg-gradient-to-br from-orange-400 to-pink-500 text-white p-3 rounded-2xl flex items-center gap-2 min-w-[120px] shadow-md">
            <Sparkles className="w-5 h-5" />
            <div>
               <span className="block text-[9px] font-bold opacity-90">مجموع النقاط</span>
               <span className="block text-sm font-black">2,450</span>
            </div>
         </div>
         {badges.map(badge => (
            <div key={badge.id} className={`flex items-center gap-2 px-3 py-2 rounded-2xl border ${badge.color} min-w-[110px]`}>
               <span className="text-xl">{badge.icon}</span>
               <span className="text-[10px] font-black">{badge.name}</span>
            </div>
         ))}
      </div>

      {/* 2. Daily Challenge Card */}
      <div 
        onClick={() => onNavigate('quiz-page')}
        className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-[2.5rem] p-6 text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden mb-8 cursor-pointer group"
      >
         <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
               <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold border border-white/10">تحدي اليوم ⚡️</span>
               <Target className="w-5 h-5 text-yellow-300" />
            </div>
            <h2 className="text-2xl font-black mb-2 leading-tight">اختبر ذكاءك في<br/>الرياضيات!</h2>
            <p className="text-xs text-indigo-100 mb-6 font-medium">أجب على 5 أسئلة واكسب 50 نقطة</p>
            <button className="bg-white text-indigo-600 px-6 py-3 rounded-xl font-black text-xs shadow-lg group-hover:scale-105 transition-transform flex items-center gap-2">
               <span>ابدأ التحدي</span>
               <ArrowRight className="w-4 h-4 rotate-180" />
            </button>
         </div>
         {/* Decorative Background Elements */}
         <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
         <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-500/30 rounded-full blur-xl -ml-5 -mb-5"></div>
         <Gamepad2 className="absolute bottom-4 left-4 w-24 h-24 text-white/10 rotate-12" />
      </div>

      {/* 3. Subjects Grid */}
      <div className="mb-8">
         <div className="flex justify-between items-center mb-4 px-2">
            <h3 className="font-black text-gray-800 dark:text-white text-sm">مواادي الدراسية</h3>
            <button onClick={() => onNavigate('course-syllabus')} className="text-xs font-bold text-orange-500">عرض الكل</button>
         </div>
         <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 px-1">
            {subjects.map(sub => (
               <div key={sub.id} className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group" onClick={() => onNavigate('course-details')}>
                  <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center border-2 shadow-sm group-hover:scale-110 transition-transform ${sub.color}`}>
                     {sub.icon}
                  </div>
                  <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400">{sub.name}</span>
               </div>
            ))}
         </div>
      </div>

      {/* Mini Schedule */}
      <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-8">
         <h3 className="font-black text-gray-800 dark:text-white text-sm mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            جدول اليوم
         </h3>
         <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {schedule.map(item => (
               <div key={item.id} className="min-w-[100px] bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 text-center">
                  <span className="block text-[10px] font-black text-gray-400 mb-1">{item.time}</span>
                  <span className="block text-xs font-bold text-gray-800 dark:text-white mb-1">{item.subject}</span>
                  <span className="text-[9px] text-primary bg-primary/5 px-2 py-0.5 rounded">{item.room}</span>
               </div>
            ))}
         </div>
      </div>

      {/* 4. Live Class Widget */}
      <div className="bg-white dark:bg-gray-900 rounded-[2.2rem] p-1 border border-gray-100 dark:border-gray-800 shadow-sm mb-8">
         <div className="flex items-center gap-4 p-4">
            <div className="w-14 h-14 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center text-red-500 shrink-0 relative">
               <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-ping"></div>
               <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></div>
               <PlayCircle className="w-7 h-7" />
            </div>
            <div className="flex-1">
               <span className="text-[10px] font-black text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded mb-1 inline-block">مباشر الآن</span>
               <h4 className="font-black text-gray-800 dark:text-white text-sm">مراجعة العلوم العامة</h4>
               <p className="text-[10px] text-gray-400 font-bold mt-0.5">مع الأستاذة ندي • منذ 10 دقائق</p>
            </div>
            <button onClick={() => onNavigate('live-class')} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-2 rounded-xl text-xs font-black shadow-lg">
               انضمام
            </button>
         </div>
      </div>

      {/* Activities & Clubs */}
      <div className="mb-8">
         <h3 className="font-black text-gray-800 dark:text-white text-sm mb-4 px-2">أنشطة المدرسة</h3>
         <div className="grid grid-cols-2 gap-3">
            {activities.map(act => (
               <div key={act.id} className={`p-3 rounded-2xl flex items-center gap-3 ${act.color} bg-opacity-50`}>
                  <div className="bg-white p-2 rounded-xl shadow-sm">
                     {act.icon}
                  </div>
                  <div>
                     <h4 className="text-xs font-bold text-gray-800">{act.title}</h4>
                     <p className="text-[9px] text-gray-500 font-bold">{act.date}</p>
                  </div>
               </div>
            ))}
            <div className="bg-blue-50 p-3 rounded-2xl flex items-center gap-3 col-span-2 border border-blue-100">
               <div className="bg-blue-100 text-blue-600 p-2 rounded-xl">
                  <Zap className="w-5 h-5" />
               </div>
               <div className="flex-1">
                  <h4 className="text-xs font-bold text-gray-800">نادي الروبوتات</h4>
                  <p className="text-[9px] text-gray-500">التسجيل مفتوح الآن</p>
               </div>
               <button className="bg-white text-blue-600 px-3 py-1.5 rounded-lg text-[10px] font-black shadow-sm">انضمام</button>
            </div>
         </div>
      </div>

      {/* 5. Homework / Tasks */}
      <div className="mb-24">
         <h3 className="font-black text-gray-800 dark:text-white text-sm mb-4 px-2 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-orange-500" />
            واجباتي المدرسية
         </h3>
         <div className="space-y-3">
            {assignments.map(task => (
               <div key={task.id} className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-orange-200 transition-colors">
                  <div className="flex items-center gap-3">
                     <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${task.isDone ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                        {task.isDone ? <Medal className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
                     </div>
                     <div>
                        <h4 className={`text-sm font-bold ${task.isDone ? 'text-gray-400 line-through' : 'text-gray-800 dark:text-white'}`}>{task.title}</h4>
                        <span className="text-[10px] text-gray-400 font-bold">{task.subject} • تسليم {task.due}</span>
                     </div>
                  </div>
                  <div className="w-6 h-6 rounded-full border-2 border-gray-200 flex items-center justify-center cursor-pointer hover:border-orange-500 hover:bg-orange-50">
                     {task.isDone && <div className="w-3 h-3 bg-green-500 rounded-full"></div>}
                  </div>
               </div>
            ))}
            <button 
               onClick={() => onNavigate('assignment')}
               className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl text-gray-400 font-bold text-xs hover:bg-white hover:border-orange-300 transition-all"
            >
               عرض كل الواجبات
            </button>
         </div>
      </div>

    </div>
  );
};

export default IntermediateDashboard;