
import React, { useState, useEffect } from 'react';
import { 
  Bell, Search, Clock, Star, FileText, Drama, 
  LayoutDashboard, ShieldAlert, Download, Sparkles, Zap, ArrowLeft,
  X, Mic, SlidersHorizontal, MessageCircle, Calendar, Bookmark, User, ArrowRight,
  GraduationCap, LogOut, Video, ClipboardList, BookOpen, Quote, ChevronLeft, Building2
} from 'lucide-react';
import { AccountType } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { ref, onValue, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../firebase';
import IntermediateDashboard from './IntermediateDashboard';
import SecondaryDashboard from './SecondaryDashboard';
import UniversityStudentDashboard from './UniversityStudentDashboard';
import PrimaryDashboard from './PrimaryDashboard';
import StorySection from './StorySection';
import StoryViewerPage from './StoryViewerPage';

interface HomePageProps {
  onNavigate: (page: string, data?: any) => void;
  accountType?: AccountType;
  userData?: any;
  branding?: {
    BANNER: string;
    NAME: string;
    ICON: string;
    ICON_WHITE?: string;
    LOGO_ONLY?: string;
  };
}

const QuickMenu = ({ onNavigate }: { onNavigate: (page: string, data?: any) => void }) => {
  const { t, dir } = useTheme();
  const items = [
    { id: 'chat', icon: MessageCircle, label: t('chat'), color: 'bg-blue-50 text-blue-500 dark:bg-blue-900/20 dark:text-blue-400' },
    { id: 'calendar', icon: Calendar, label: t('calendar'), color: 'bg-purple-50 text-purple-500 dark:bg-purple-900/20 dark:text-purple-400' },
    { id: 'saved', icon: Bookmark, label: t('saved'), color: 'bg-orange-50 text-orange-500 dark:bg-orange-900/20 dark:text-orange-400' },
    { id: 'profile', icon: User, label: t('profile'), color: 'bg-green-50 text-green-500 dark:bg-green-900/20 dark:text-green-400' },
  ];

  return (
    <div className={`grid grid-cols-4 gap-3 px-4 mb-8 ${dir === 'rtl' ? 'rtl' : 'ltr'}`}>
      {items.map(item => (
        <button 
          key={item.id}
          onClick={() => onNavigate(item.id)}
          className="flex flex-col items-center gap-2 group"
        >
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm transition-all group-hover:scale-110 border border-transparent dark:border-gray-700 ${item.color}`}>
            <item.icon className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 group-hover:text-primary transition-colors">{item.label}</span>
        </button>
      ))}
    </div>
  );
};

const LectureCard: React.FC<{ title: string; subtitle: string; rating: string; duration: string; dir: string; onClick?: () => void }> = ({ title, subtitle, rating, duration, dir, onClick }) => (
  <div 
    onClick={onClick}
    className="min-w-[140px] w-[140px] bg-white dark:bg-gray-800 rounded-[1.5rem] shadow-sm p-3 flex flex-col border border-gray-100 dark:border-gray-700 cursor-pointer active:scale-95 transition-all hover:border-secondary/30"
  >
    <div className="w-full aspect-video bg-surface dark:bg-gray-700 rounded-xl mb-3 flex items-center justify-center overflow-hidden">
       <Drama className="w-10 h-10 text-secondary" strokeWidth={1.5} />
    </div>
    <h3 className={`text-gray-800 dark:text-white font-black text-xs truncate w-full mb-1 text-start`}>{title}</h3>
    <p className={`text-gray-400 font-bold text-[9px] mb-3 truncate w-full text-start`}>{subtitle}</p>
    <div className="w-full flex justify-between items-center text-[9px] text-gray-400 mt-auto" dir="ltr">
      <span className="flex items-center gap-0.5 text-orange-400 font-black"><Star className="w-2.5 h-2.5 fill-current" /> {rating}</span>
      <span className="flex items-center gap-0.5 font-mono"><Clock className="w-2.5 h-2.5" /> {duration}</span>
    </div>
  </div>
);

const AttachmentCard: React.FC<{ title: string; size: string; type: string; dir: string }> = ({ title, size, type, dir }) => (
  <div className="min-w-[130px] w-[130px] bg-surface dark:bg-gray-800 rounded-[1.2rem] p-3 border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => alert(`Downloading: ${title}`)}>
    <div className="w-10 h-10 bg-white dark:bg-gray-700 rounded-xl shadow-sm flex items-center justify-center mb-2 text-primary">
       <FileText className="w-5 h-5" />
    </div>
    <h4 className="text-[10px] font-black text-gray-700 dark:text-gray-200 truncate w-full">{title}</h4>
    <span className="text-[8px] text-gray-400 mt-1 uppercase font-black">{type} • {size}</span>
    <button className="mt-2 text-secondary hover:text-primary">
       <Download className="w-4 h-4" />
    </button>
  </div>
);

const HomePage: React.FC<HomePageProps> = ({ onNavigate, accountType, userData, branding }) => {
  const { t, dir, lang } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStoryView, setActiveStoryView] = useState<{list: any[], index: number} | null>(null);
  const [activeLive, setActiveLive] = useState<any>(null);
  const [activeExams, setActiveExams] = useState<any[]>([]);

  // Private School Live & Exam Listener
  useEffect(() => {
    if (userData?.account_type === 'private_school' && userData.private_school_data) {
        const { school_id, grade_id } = userData.private_school_data;
        
        // 1. Live Stream Listener
        const liveRef = ref(db, `priv_sch/active_streams/${school_id}_${grade_id}`);
        const unsubLive = onValue(liveRef, (snap) => {
            if (snap.exists()) {
                const liveBasic = snap.val();
                onValue(ref(db, `priv_sch/live/${school_id}/${liveBasic.liveId}`), (fullSnap) => {
                    setActiveLive(fullSnap.val());
                });
            } else {
                setActiveLive(null);
            }
        });

        // 2. Exam Listener
        const examRef = ref(db, `priv_sch/exams/${school_id}`);
        const unsubExams = onValue(examRef, (snap) => {
            if (snap.exists()) {
                const list = Object.values(snap.val()).filter((ex: any) => 
                    ex.grade_id === grade_id && ex.status !== 'completed'
                );
                setActiveExams(list);
            } else {
                setActiveExams([]);
            }
        });

        return () => {
            unsubLive();
            unsubExams();
        };
    }
  }, [userData]);
  
  const BRAND = {
    TOP_ICON: branding?.ICON || "https://i.ibb.co/TxBdhydH/top-icon.png",
    BANNER_WHITE: branding?.ICON_WHITE || "https://i.ibb.co/PvNMWGvk/banner-icon.jpg",
    LOGO_ONLY: branding?.LOGO_ONLY || "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png",
    NAME: branding?.NAME || "ClassEdu"
  };

  if (userData?.account_type === 'university') {
    if (userData?.is_type === 'student') {
        return <UniversityStudentDashboard onNavigate={onNavigate} userData={userData} />;
    }
    // University Staff (Admin/Teacher) should see the home page or be redirected to their dashboard
    // For now, let them see the regular home page with its quick menu
  }

  if (userData?.account_type === 'private_school') {
      // For private school students, we can show a specific dashboard or the general school dashboards based on their stage
      if (userData?.private_school_data?.stage_id === 'primary') return <PrimaryDashboard onNavigate={onNavigate} userData={userData} />;
      if (userData?.private_school_data?.stage_id === 'intermediate') return <IntermediateDashboard onNavigate={onNavigate} userData={userData} />;
      if (userData?.private_school_data?.stage_id === 'secondary') return <SecondaryDashboard onNavigate={onNavigate} userData={userData} />;
  }

  if (accountType === AccountType.STUDENT && userData?.num_hub) {
    const hubStr = String(userData.num_hub);
    if (hubStr.startsWith('1')) return <PrimaryDashboard onNavigate={onNavigate} userData={userData} />;
    if (hubStr.startsWith('2')) return <IntermediateDashboard onNavigate={onNavigate} userData={userData} />;
    if (hubStr.startsWith('3')) return <SecondaryDashboard onNavigate={onNavigate} userData={userData} />;
  }

  const isOwner = accountType === AccountType.OWNER;
  const isManagementRole = accountType === AccountType.TEACHER || accountType === AccountType.UNIVERSITY || accountType === AccountType.ADMIN || isOwner;

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-2 bg-surface dark:bg-gray-950 min-h-screen transition-colors duration-300" dir={dir}>
      {activeStoryView && (
          <StoryViewerPage 
            stories={activeStoryView.list} 
            startIndex={activeStoryView.index} 
            onBack={() => setActiveStoryView(null)} 
            onNavigate={onNavigate} 
            currentUser={userData}
          />
      )}

      {/* Header */}
      <div className="px-4 py-4 sticky top-0 bg-surface/80 dark:bg-gray-950/80 backdrop-blur-md z-30">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="relative group">
              <div className="w-10 h-10 overflow-hidden">
                <img src={BRAND.TOP_ICON} alt={BRAND.NAME} className="w-full h-full object-contain" />
              </div>
              
              {/* University Partnership Badge */}
              {branding?.isUniversityMode && branding?.secondaryLogo && (
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white dark:bg-gray-900 rounded-full p-0.5 shadow-lg border border-gray-100 dark:border-gray-800 animate-scale-in">
                  <img src={branding.secondaryLogo} alt="Uni" className="w-full h-full object-contain rounded-full" />
                </div>
              )}
            </div>

            <div className="text-start">
              <h1 className="text-sm font-black text-gray-800 dark:text-white leading-tight">
                {t('welcome')}، {userData?.display_name || 'مبارك'}
              </h1>
              <div className="flex items-center gap-1">
                 {branding?.isUniversityMode ? (
                   <div className="flex items-center gap-1.5 bg-primary/5 px-2 py-0.5 rounded-full">
                      <GraduationCap className="w-3 h-3 text-primary" />
                      <p className="text-[8px] text-primary font-black uppercase tracking-wider">{branding.universityName}</p>
                   </div>
                 ) : (
                   <p className="text-[9px] text-gray-400 font-bold">{userData?.username ? `@${userData.username}` : '@User'}</p>
                 )}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); window.location.reload(); }}
              className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-red-500 rounded-xl transition-all active:scale-90"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
            {isManagementRole && !isOwner && (
              <button onClick={() => onNavigate('settings')} className="bg-primary/10 text-primary p-1.5 rounded-xl hover:bg-primary hover:text-white border border-primary/20 flex items-center gap-1"><LayoutDashboard className="w-5 h-5" /><span className="text-[10px] font-black">{lang === 'ar' ? 'الإدارة' : 'Admin'}</span></button>
            )}
            {isOwner && (
               <button onClick={() => onNavigate('owner-dashboard')} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 p-1.5 rounded-xl hover:bg-black transition-all shadow-lg flex items-center gap-1.5"><img src={BRAND.LOGO_ONLY} className="w-5 h-5 object-contain" alt="E" /><span className="text-[9px] font-black uppercase">Root</span></button>
            )}
            <div className="relative cursor-pointer" onClick={() => onNavigate('notifications')}><Bell className="text-primary w-6 h-6" /><div className={`absolute top-0 w-2 h-2 bg-red-500 rounded-full border border-white dark:border-gray-900 ${dir === 'rtl' ? 'right-0' : 'left-0'}`}></div></div>
          </div>
        </div>
      </div>

      {/* Live Stream Banner for Private School Students */}
      {activeLive && (
          <div className="px-4 mb-4">
              <div 
                onClick={() => onNavigate('private-school-live-view', activeLive)}
                className="w-full bg-red-600 rounded-3xl p-4 flex items-center justify-between shadow-xl shadow-red-500/20 animate-pulse cursor-pointer border-b-4 border-red-800 active:scale-95 transition-all"
              >
                  <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full border-2 border-white/30 overflow-hidden bg-white/10">
                          <img src={activeLive.teacher_photo} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-right">
                          <h4 className="text-white font-black text-xs leading-none mb-1">حصة مباشرة الآن!</h4>
                          <p className="text-red-100 text-[9px] font-bold opacity-80">{activeLive.title}</p>
                      </div>
                  </div>
                  <div className="flex items-center gap-2 bg-white text-red-600 px-4 py-2 rounded-2xl font-black text-[10px]">
                      <Video className="w-3.5 h-3.5" />
                      <span>انضمام</span>
                  </div>
              </div>
          </div>
      )}

      {/* Timed Exams Banner */}
      {activeExams.map(exam => {
          const isStarted = Date.now() >= exam.start_time;
          return (
            <div key={exam.id} className="px-4 mb-4">
                <div 
                    onClick={() => isStarted && onNavigate('private-school-exam-view', exam)}
                    className={`w-full ${isStarted ? 'bg-primary' : 'bg-gray-800'} rounded-3xl p-4 flex items-center justify-between shadow-xl border-b-4 ${isStarted ? 'border-primary-hover animate-pulse' : 'border-gray-900'} active:scale-95 transition-all cursor-pointer`}
                >
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isStarted ? 'bg-white/20' : 'bg-gray-700'}`}>
                            <ClipboardList className={`w-6 h-6 ${isStarted ? 'text-white' : 'text-gray-400'}`} />
                        </div>
                        <div className="text-right">
                            <h4 className="text-white font-black text-xs leading-none mb-1">{exam.title}</h4>
                            <p className="text-[9px] font-bold text-gray-400">
                                {isStarted ? 'الاختبار متاح الآن - اضغط للدخول' : `يبدأ في: ${new Date(exam.start_time).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`}
                            </p>
                        </div>
                    </div>
                    {!isStarted && <Clock className="w-4 h-4 text-gray-500" />}
                    {isStarted && (
                        <div className="bg-white text-primary px-4 py-2 rounded-2xl font-black text-[10px]">
                            ابدأ الآن
                        </div>
                    )}
                </div>
            </div>
          );
      })}

      {/* Stories Section */}
      <div className="px-4 bg-white dark:bg-gray-900 border-b dark:border-gray-800 mb-6">
          <StorySection 
            currentUser={userData} 
            onCreateStory={() => onNavigate('create-story')} 
            onViewStory={(list, index) => setActiveStoryView({ list, index })}
          />
      </div>

      {/* Search Bar */}
      <div className="px-4 mb-6 sticky top-[72px] z-20">
        <div className="flex gap-2 items-center">
            <div className="flex-1 relative group">
                <div className="relative flex items-center bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-sm h-12 focus-within:ring-0">
                    <Search className={`absolute w-5 h-5 text-gray-400 pointer-events-none ${dir === 'rtl' ? 'right-4' : 'left-4'}`} />
                    <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t('search_placeholder')} className={`w-full h-full bg-transparent text-sm font-bold text-gray-700 dark:text-white placeholder-gray-400 outline-none rounded-2xl ${dir === 'rtl' ? 'pr-12 pl-12 text-right' : 'pl-12 pr-12 text-left'}`} />
                </div>
            </div>
            <button onClick={() => onNavigate('settings')} className="h-12 w-12 bg-white dark:bg-gray-800 rounded-2xl text-gray-400 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-center"><SlidersHorizontal className="w-5 h-5" /></button>
        </div>
      </div>

      {/* Featured Banner */}
      <div className="px-4 mb-8">
         <div onClick={() => onNavigate('course-market')} className="w-full relative h-48 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-primary/10 cursor-pointer group border border-white/50 dark:border-gray-800">
            <div className="absolute inset-0"><img src={BRAND.BANNER_WHITE} alt="Offer" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" /><div className={`absolute inset-0 mix-blend-multiply ${dir === 'rtl' ? 'bg-gradient-to-r' : 'bg-gradient-to-l'} from-[#0F7143]/95 via-[#0F7143]/70 to-transparent`}></div></div>
            <div className={`absolute inset-0 p-6 flex flex-col justify-center items-start z-10 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
               <div className="bg-white/20 backdrop-blur-md border border-white/30 text-white text-[9px] font-black px-3 py-1 rounded-full mb-3 flex items-center gap-1 animate-pulse shadow-lg"><Sparkles className="w-3 h-3 text-yellow-300 fill-yellow-300" /><span>{lang === 'ar' ? 'جديد وحصري' : 'New & Exclusive'}</span></div>
               <h2 className="text-2xl font-black text-white leading-tight mb-2 drop-shadow-md max-w-[70%] tracking-tight">
                  {lang === 'ar' ? (
                    <>طور مهاراتك مع <br/><span className="text-yellow-300 inline-block mt-1">{BRAND.NAME} Pro</span></>
                  ) : (
                    <>Level up with <br/><span className="text-yellow-300 inline-block mt-1">{BRAND.NAME} Pro</span></>
                  )}
               </h2>
               <div className="bg-white text-primary px-5 py-2.5 rounded-2xl font-black text-[10px] shadow-xl flex items-center gap-2 group-hover:bg-yellow-300 transition-all transform">{lang === 'ar' ? 'اشترك الآن' : 'Subscribe Now'}{dir === 'rtl' ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}</div>
            </div>
            {branding?.isUniversityMode && branding?.secondaryLogo ? (
               <div className={`absolute bottom-5 ${dir === 'rtl' ? 'left-5' : 'right-5'}`}>
                  <div className="bg-white/10 backdrop-blur-xl p-2.5 rounded-2xl border border-white/20 shadow-2xl">
                     <img src={branding.secondaryLogo} className="w-8 h-8 object-contain" alt="Uni Partner" />
                  </div>
               </div>
            ) : (
               <div className={`absolute bottom-5 ${dir === 'rtl' ? 'left-5' : 'right-5'}`}>
                  <div className="bg-white/10 backdrop-blur-xl p-3.5 rounded-2xl border border-white/20 shadow-2xl">
                     <Zap className="w-6 h-6 text-yellow-300 fill-yellow-300" />
                  </div>
               </div>
            )}
         </div>
      </div>

      <QuickMenu onNavigate={onNavigate} />

      {/* Private School Exclusive Services */}
      {userData?.account_type === 'private_school' && (
          <div className="px-4 mb-10">
              <h3 className="font-black text-gray-400 text-[10px] uppercase tracking-[0.2em] mb-4 px-2">خدمات المدرسة الخاصة</h3>
              <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => onNavigate('private-school-summaries')}
                    className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col items-center gap-3 active:scale-95 transition-all"
                  >
                      <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-500">
                          <FileText className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-200">الملخصات</span>
                  </button>
                  <button 
                    onClick={() => onNavigate('teacher-rating')}
                    className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col items-center gap-3 active:scale-95 transition-all"
                  >
                      <div className="w-12 h-12 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl flex items-center justify-center text-yellow-500">
                          <Star className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-200">تقييم المعلم</span>
                  </button>
              </div>
          </div>
      )}

      <div className="space-y-10 pb-10">
        <section>
          <div className="flex justify-between items-center px-4 mb-4">
             <h2 className="font-black text-gray-800 dark:text-white text-sm flex items-center gap-2"><span>{t('new_lectures')}</span><div className="w-1.5 h-1.5 bg-secondary rounded-full"></div></h2>
             <button onClick={() => onNavigate('course-market')} className="text-[10px] text-secondary font-black hover:underline uppercase tracking-tighter">{t('all_lectures')}</button>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
            <LectureCard title={lang === 'ar' ? "اللغة العربية" : "Arabic"} subtitle={lang === 'ar' ? "الباب الأول" : "Unit 1"} rating="4.8" duration="45:00" dir={dir} onClick={() => onNavigate('lecture-view')} />
            <LectureCard title={lang === 'ar' ? "الفيزياء" : "Physics"} subtitle={lang === 'ar' ? "السرعة" : "Speed"} rating="4.5" duration="32:15" dir={dir} onClick={() => onNavigate('lecture-view')} />
          </div>
        </section>

        <section className="px-4">
           <div className="flex justify-between items-center mb-4">
              <h2 className="font-black text-gray-800 dark:text-white text-sm">{t('top_participants')}</h2>
              <button onClick={() => onNavigate('leaderboard')} className="text-[10px] text-primary font-black uppercase tracking-tighter">{t('leaderboard')}</button>
           </div>
           <div onClick={() => onNavigate('leaderboard')} className="bg-gradient-to-l from-primary to-secondary rounded-[2.5rem] p-6 flex items-center gap-5 text-white shadow-2xl relative overflow-hidden cursor-pointer active:scale-95 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/30 overflow-hidden shrink-0 z-10 p-1"><img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Ahmed" className="w-full h-full object-cover rounded-xl" alt="User" /></div>
              <div className="flex-1 z-10 text-start"><h4 className="font-black text-lg mb-0.5 tracking-tight">أحمد عزوز</h4><p className="text-[10px] opacity-80 mb-3 font-bold">سفير المنصة</p><div className="bg-white/20 inline-block px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/10">المركز الأول</div></div>
           </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
