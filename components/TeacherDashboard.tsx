
import React from 'react';
import { ArrowLeft, ArrowRight, BarChart3, BookOpen, CheckCircle, ClipboardList, Clock, DollarSign, FileQuestion, FileText, Layers, LayoutDashboard, UploadCloud, Users, Video } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface TeacherDashboardProps {
  onNavigate?: (page: string) => void;
  onBack?: () => void;
  userData?: any;
}

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onNavigate, onBack, userData }) => {
  const { t, dir } = useTheme();
  
  const isPrivateSchool = userData?.account_type === 'private_school';
  
  const BRAND = {
    TOP_ICON: "https://i.ibb.co/TxBdhydH/top-icon.png",
    LOGO_ONLY: "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png"
  };

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-surface dark:bg-gray-950 min-h-screen animate-fade-in transition-colors duration-300">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        {onBack ? (
           <button onClick={onBack} className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-gray-500 hover:text-primary transition-colors">
              {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
           </button>
        ) : (
           <div className="px-4 py-1.5 bg-primary/10 text-primary text-[10px] rounded-full font-black uppercase tracking-widest border border-primary/10">
              {t('teacher_role')}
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

      {/* Earnings Card */}
      <div className="bg-gray-900 dark:bg-black text-white rounded-[2.5rem] p-7 mb-8 shadow-2xl relative overflow-hidden group">
        <img src={BRAND.LOGO_ONLY} className="absolute -left-10 -bottom-10 w-40 opacity-10 rotate-12 transition-transform duration-700 group-hover:scale-110" alt="Brand" />
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
            <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md border border-white/5">
              <DollarSign className="w-6 h-6 text-secondary" />
            </div>
            <p className="text-[10px] text-white/50 font-black uppercase tracking-widest">{t('total_earnings')}</p>
          </div>
          <h2 className="text-5xl font-black mb-3 leading-none">1,250<span className="text-xs text-gray-500 font-bold ml-2">SDG</span></h2>
          <div className="flex gap-4 text-[10px] text-secondary font-black uppercase mt-6 bg-white/5 w-fit px-4 py-1.5 rounded-full border border-white/5">
            <span className="flex items-center gap-1"><TrendingUpIcon className="w-3 h-3" /> +12% {t('this_month')}</span>
          </div>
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
            <div className="grid grid-cols-2 gap-4 col-span-2">
                <button 
                    onClick={() => onNavigate && onNavigate('private-school-attendance')}
                    className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-blue-500 transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
                >
                    <div className="bg-blue-50 p-3 rounded-2xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <CheckCircle className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-white text-center">رصد حضور الطلاب</span>
                </button>

                <button 
                    onClick={() => onNavigate && onNavigate('private-school-live-setup')}
                    className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-red-500 transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
                >
                    <div className="bg-red-50 p-3 rounded-2xl text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors relative">
                        <Video className="w-6 h-6" />
                        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                    </div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-white text-center">بدء حصة مباشرة</span>
                </button>

                <button 
                    onClick={() => onNavigate && onNavigate('private-school-exam-setup')}
                    className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-purple-500 transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
                >
                    <div className="bg-purple-50 p-3 rounded-2xl text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                        <ClipboardList className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-white text-center">جدولة اختبار</span>
                </button>

                <button 
                    onClick={() => onNavigate && onNavigate('private-school-summary-upload')}
                    className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 rounded-[2rem] shadow-sm hover:border-emerald-500 transition-all flex flex-col items-center justify-center gap-3 h-32 active:scale-95 group"
                >
                    <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <FileText className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-white text-center">رفع ملخص</span>
                </button>
            </div>
        )}
      </div>

      <div className="space-y-3 pb-10">
         <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 pr-1 text-${dir === 'rtl' ? 'right' : 'left'}`}>{t('quick_stats')}</h3>
         <div className="grid grid-cols-2 gap-3">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-end">
               <Users className="w-5 h-5 text-blue-500 mb-3" />
               <span className="text-xl font-black text-gray-800 dark:text-white">125</span>
               <span className="text-[10px] text-gray-400 font-bold">{t('active_student')}</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-50 dark:border-gray-700 shadow-sm flex flex-col items-end">
               <CheckCircle className="w-5 h-5 text-secondary mb-3" />
               <span className="text-xl font-black text-gray-800 dark:text-white">24</span>
               <span className="text-[10px] text-gray-400 font-bold">{t('completed_lesson')}</span>
            </div>
         </div>
      </div>
    </div>
  );
};

const TrendingUpIcon = ({ className }: { className?: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
    <polyline points="17 6 23 6 23 12"></polyline>
  </svg>
);

export default TeacherDashboard;
