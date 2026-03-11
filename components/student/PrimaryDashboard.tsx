
import React, { useState, useEffect, useRef } from 'react';
import { 
  Target, Radio, PlayCircle, Calendar, Smile, Frown, BookOpen, FileQuestion, 
  CheckSquare, Star, Clock, Crown, Award, Megaphone, FileText, Download, 
  Link, ThumbsUp, AlertTriangle, AlertCircle, ChevronLeft, Library, User, 
  PenTool, MessageCircle, Trophy, ClipboardList, Book, Palette, Gamepad2, 
  Users, Layers, Zap, Video, X, Sparkles, Wand2, ArrowRight, Share2, Eye, Search, Filter, Bookmark, Info, Send, Flag
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, query, orderByChild, push, serverTimestamp, set, runTransaction, limitToLast } from 'firebase/database';
import { db } from '../../firebase';
import StorySection from '../shared/StorySection';
import StoryViewerPage from '../shared/StoryViewerPage';
import ReportDialog, { ReportType } from '../shared/ReportDialog';
import GlobalSearchOverlay from '../shared/GlobalSearchOverlay';

interface PrimaryDashboardProps {
  onNavigate: (page: string, data?: any) => void;
  userData: any;
}

const PrimaryDashboard: React.FC<PrimaryDashboardProps> = ({ onNavigate, userData }) => {
  const { dir } = useTheme();
  const [mission, setMission] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [recentLessons, setRecentLessons] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [allExams, setAllExams] = useState<any[]>([]);
  const [allGames, setAllGames] = useState<any[]>([]);
  const [allDocs, setAllDocs] = useState<any[]>([]);
  const [behaviorStats, setBehaviorStats] = useState({ positive: 0, negative: 0, total: 0 });
  const [activeStoryView, setActiveStoryView] = useState<{list: any[], index: number} | null>(null);
  const [userProgress, setUserProgress] = useState<any>({});
  
  // New Interactive States
  const [showSmartLessons, setShowSmartLessons] = useState(false);
  const [showDigitalBag, setShowDigitalBag] = useState(false);
  const [showExamsBasket, setShowExamsBasket] = useState(false);
  const [selectedFileDetails, setSelectedFileDetails] = useState<any>(null);
  const [selectedSlotDetails, setSelectedSlotDetails] = useState<any>(null);
  
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState('');
  
  // News Ticker Logic
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  // Real-time user customisation
  const [customFrame, setCustomFrame] = useState<string>('');
  const [userPoints, setUserPoints] = useState(0);
  const [showSearch, setShowSearch] = useState(false);

  const getTodayName = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };

  const getEndTime = (startTime: string, duration: number = 45) => {
      if (!startTime) return '';
      const [hours, minutes] = startTime.split(':').map(Number);
      const endTotalMinutes = hours * 60 + minutes + duration;
      const endHours = Math.floor(endTotalMinutes / 60) % 24;
      const endMins = endTotalMinutes % 60;
      return `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
  };

  const getClassStatus = (classTime: string, duration: number = 45) => {
      if (!classTime) return 'upcoming';
      const now = new Date();
      const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
      const [classHours, classMinutes] = classTime.split(':').map(Number);
      const classStartInMinutes = classHours * 60 + classMinutes;
      if (currentTimeInMinutes < classStartInMinutes) return 'upcoming';
      if (currentTimeInMinutes >= classStartInMinutes && currentTimeInMinutes < (classStartInMinutes + duration)) return 'live';
      return 'finished';
  };

  const todayDayName = getTodayName();
  const studentGrade = userData?.num_hub || '11'; 
  const isAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';

  const calculateProgress = (subjectId: string, subjectLessons: any) => {
    if (!subjectLessons) return 0;
    const lessons = Object.keys(subjectLessons);
    if (lessons.length === 0) return 0;
    
    const completed = userProgress?.primary?.[subjectId]?.completed_lessons || {};
    const completedCount = lessons.filter(lId => completed[lId]).length;
    
    return Math.round((completedCount / lessons.length) * 100);
  };

  const [comingSoonItem, setComingSoonItem] = useState<any>(null);

  // معالجة النصوص المخصصة
  const processPlaceholder = (text: string) => {
    if (!text) return "";
    return text
      .replace(/{first_name}/g, userData?.first_name || userData?.display_name?.split(' ')[0] || "يا بطل")
      .replace(/{fullname}/g, userData?.display_name || "يا بطل")
      .replace(/{username}/g, userData?.username || "عضو")
      .replace(/{points}/g, userPoints.toLocaleString());
  };

  // حركة الشريط التلقائية
  useEffect(() => {
    if (!scrollRef.current || news.length === 0 || isPaused || isDragging) return;

    const container = scrollRef.current;
    let animationFrameId: number;
    const speed = 0.8; // سرعة الانزلاق

    const step = () => {
      if (container) {
        container.scrollLeft -= speed;
        // تدوير المحتوى بشكل لانهائي
        if (Math.abs(container.scrollLeft) >= container.scrollWidth / 2) {
          container.scrollLeft = 0;
        }
      }
      animationFrameId = requestAnimationFrame(step);
    };

    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [news, isPaused, isDragging]);

  useEffect(() => {
    setLoading(true);
    if (userData?.user_id) {
        onValue(ref(db, `sys/users/profiles/${userData.user_id}`), (snap) => {
            if (snap.exists()) {
                const data = snap.val();
                setCustomFrame(data.current_frame || '');
                setUserPoints(Number(data.point_user) || 0);
            }
        });
        onValue(ref(db, `edu/school/primary/behavior_logs/${userData.user_id}`), (snap) => {
            if (snap.exists()) {
                const data = snap.val();
                let pos = 0; let neg = 0;
                Object.values(data).forEach((log: any) => {
                    if (log.type === 'positive') pos++;
                    if (log.type === 'negative') neg++;
                });
                setBehaviorStats({ positive: pos, negative: neg, total: pos + neg });
            }
        });
        onValue(ref(db, `edu/learner/progress/${userData.user_id}`), (snap) => {
            if (snap.exists()) {
                setUserProgress(snap.val());
            }
        });
    }

    const isPrivateSchool = userData?.account_type === 'private_school';
    const schoolId = userData?.private_school_data?.school_id;
    const gradeId = userData?.private_school_data?.grade_id;

    if (isPrivateSchool && schoolId) {
        onValue(ref(db, `edu/priv_sch/list/${schoolId}`), (snap) => {
            if (snap.exists()) setClassName(snap.val().name);
        });
    } else {
        onValue(ref(db, `edu/sch/levels/${studentGrade}`), (snap) => {
            if(snap.exists()) setClassName(snap.val().nm_ar);
        });
    }

    onValue(ref(db, 'edu/sch/primary/news'), (snapshot) => {
        if (snapshot.exists()) {
            setNews(Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({ id: key, ...val })).sort((a, b) => b.date - a.date));
        }
    });

    onValue(ref(db, 'edu/school/primary/mission'), (snapshot) => {
        if (snapshot.exists()) setMission(snapshot.val());
    });

    // -----------------------------------------------------------------------
    // UPDATED: Fetch Subjects, Lessons, Assignments, and Live Sessions
    // Path: sch/subjects/{num_hub}/ OR priv_sch/data/{school_id}/curriculum
    // -----------------------------------------------------------------------
    const dataRef = isPrivateSchool 
        ? ref(db, `edu/priv_sch/data/${schoolId}/curriculum`)
        : ref(db, `edu/sch/subjects/${studentGrade}`);

    onValue(dataRef, (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            const subjectList: any[] = [];
            const allTasks: any[] = [];
            const allLive: any[] = [];
            const allLessons: any[] = []; 
            const examsList: any[] = [];
            const gamesList: any[] = [];
            const docsList: any[] = [];

            Object.entries(data).forEach(([key, val]: [string, any]) => {
                // If private school, filter by grade_id
                if (isPrivateSchool && val.grade_id !== gradeId) return;

                const vis = val.visibility || 'public';
                if (vis === 'hidden') return;
                if (vis === 'admins' && !isAdmin) return;
                
                subjectList.push({ id: key, parentId: isPrivateSchool ? gradeId : studentGrade, ...val });

                // تجميع الدروس
                if (val.lessons) {
                    Object.entries(val.lessons).forEach(([lKey, lVal]: [string, any]) => {
                        const lVis = lVal.visibility || 'public';
                        if (lVis === 'hidden') return;
                        if (lVis === 'admins' && !isAdmin) return;
                        allLessons.push({ id: lKey, ...lVal, subjectName: val.name, subjectId: key, type: 'lesson', contextId: isPrivateSchool ? 'private' : 'primary', image: lVal.image || "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80" });
                    });
                }

                // تجميع الواجبات
                if (val.assignments) {
                    Object.entries(val.assignments).forEach(([aKey, aVal]: [string, any]) => {
                        const aVis = aVal.visibility || 'public';
                        if (aVis === 'hidden') return;
                        if (aVis === 'admins' && !isAdmin) return;
                        allTasks.push({ id: aKey, ...aVal, subject: val.name, subjectId: key, type: 'assignment' });
                    });
                }

                // تجميع الاختبارات
                if (val.exams) {
                    Object.entries(val.exams).forEach(([eKey, eVal]: [string, any]) => {
                        const eVis = eVal.visibility || 'public';
                        if (eVis === 'hidden') return;
                        if (eVis === 'admins' && !isAdmin) return;
                        examsList.push({ id: eKey, ...eVal, subjectName: val.name, subjectId: key });
                    });
                }

                // تجميع الألعاب
                if (val.games) {
                    Object.entries(val.games).forEach(([gKey, gVal]: [string, any]) => {
                        const gVis = gVal.visibility || 'public';
                        if (gVis === 'hidden') return;
                        if (gVis === 'admins' && !isAdmin) return;
                        gamesList.push({ id: gKey, ...gVal, subjectName: val.name, subjectId: key });
                    });
                }

                // تجميع المستندات والملخصات
                const docs = val.documents || {};
                const sums = val.summaries || {};
                Object.entries({...docs, ...sums}).forEach(([dKey, dVal]: [string, any]) => {
                    const dVis = dVal.visibility || 'public';
                    if (dVis === 'hidden') return;
                    if (dVis === 'admins' && !isAdmin) return;
                    docsList.push({ id: dKey, ...dVal, subjectName: val.name, subjectId: key });
                });

                // تجميع البث المباشر
                if (val.live) {
                    Object.entries(val.live).forEach(([lKey, lVal]: [string, any]) => {
                        const lVis = lVal.visibility || 'public';
                        if (lVis === 'hidden') return;
                        if (lVis === 'admins' && !isAdmin) return;
                        allLive.push({ id: lKey, ...lVal, subject: val.name, subjectId: key, type: 'live' });
                    });
                }
            });

            setSubjects(subjectList);
            setRecentLessons(allLessons.sort((a, b) => b.createdAt - a.createdAt));
            setTasks(allTasks.sort((a, b) => b.createdAt - a.createdAt));
            setLiveSessions(allLive.sort((a, b) => b.createdAt - a.createdAt));
            setAllExams(examsList.sort((a, b) => b.createdAt - a.createdAt));
            setAllGames(gamesList.sort((a, b) => b.createdAt - a.createdAt));
            setAllDocs(docsList.sort((a, b) => b.createdAt - a.createdAt));
        } else {
            setSubjects([]);
            setRecentLessons([]);
            setTasks([]);
            setLiveSessions([]);
        }
        setLoading(false);
    });

    const schedulePath = isPrivateSchool
        ? `edu/priv_sch/data/${schoolId}/schedule/${gradeId}/${todayDayName}`
        : `edu/school/primary/schedule/${studentGrade}/${todayDayName}`;

    onValue(ref(db, schedulePath), (snapshot) => {
        if (snapshot.exists()) {
            setSchedule(Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({ id: key, ...val })).sort((a, b) => (a.time || '').localeCompare(b.time || '')));
        } else {
            setSchedule([]);
        }
    });

  }, [studentGrade, todayDayName, userData]);

  const getFrameStyle = (frameId: string) => {
      switch(frameId) {
          case 'gold': return 'border-[3px] border-yellow-400 shadow-[0_0_15px_#facc15]';
          case 'neon': return 'border-[3px] border-purple-500 shadow-[0_0_15px_#a855f7] animate-pulse';
          default: return 'border-4 border-white';
      }
  };

  const SectionTitle = ({ title, icon: Icon }: any) => (
    <h2 className="text-sm font-black text-primary mb-4 flex items-center gap-2 px-1 uppercase tracking-tighter">
      <Icon className="w-4 h-4" />
      {title}
    </h2>
  );

  const ActionCard = ({ title, sub, icon: Icon, color, onClick, badge }: any) => (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center text-center cursor-pointer active:scale-95 transition-all group hover:border-primary/30 relative overflow-hidden"
    >
      <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center mb-2 group-hover:scale-110 transition-transform`}>
        <Icon className="w-6 h-6" />
      </div>
      <span className="text-xs font-black text-gray-800 dark:text-white leading-tight">{title}</span>
      <span className="text-[9px] text-gray-400 font-bold mt-1">{sub}</span>
      {badge && <span className="absolute top-2 right-2 bg-red-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full">{badge}</span>}
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto pb-24 bg-[#F8FAFF] dark:bg-gray-950 min-h-screen animate-fade-in overflow-x-hidden relative" dir={dir}>
      {/* خلفية جمالية علوية */}
      <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none"></div>
      <div className="absolute top-20 -right-20 w-64 h-64 bg-yellow-400/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-40 -left-20 w-64 h-64 bg-blue-400/5 rounded-full blur-3xl pointer-events-none"></div>

      {activeStoryView && (
          <StoryViewerPage 
            stories={activeStoryView.list} 
            startIndex={activeStoryView.index} 
            onBack={() => setActiveStoryView(null)} 
            onNavigate={onNavigate} 
            currentUser={userData}
          />
      )}

      {/* شريط الأخبار المطور (Floating Glass Ticker) */}
      {news.length > 0 && (
          <div className="px-4 pt-4 sticky top-0 z-[45]">
              <div className="bg-white/70 dark:bg-gray-900/70 backdrop-blur-md border border-white/50 dark:border-white/5 rounded-3xl shadow-xl shadow-primary/5 overflow-hidden">
                  <div className="flex items-center gap-3 h-11 px-3">
                      <div className="bg-primary text-white p-1.5 rounded-xl shrink-0 shadow-lg shadow-primary/20">
                          <Zap className="w-3.5 h-3.5 fill-current" />
                      </div>
                      <div 
                        ref={scrollRef}
                        className="flex-1 overflow-x-auto no-scrollbar flex items-center whitespace-nowrap"
                        onMouseEnter={() => setIsPaused(true)}
                        onMouseLeave={() => setIsPaused(false)}
                      >
                          <div className="flex items-center">
                              {news.map((item) => (
                                  <div key={item.id} className="flex items-center gap-4 mx-4">
                                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-200">
                                          {processPlaceholder(item.text)}
                                      </span>
                                      <div className="w-1 h-1 bg-primary/30 rounded-full"></div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="px-5 pt-6 relative z-10">
        {/* Search Reference (Modern Search Bar) */}
        <div className="mb-6 relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-blue-500/20 rounded-2xl blur opacity-25 group-hover:opacity-50 transition-all"></div>
          <button 
            onClick={() => setShowSearch(true)}
            className="w-full h-14 bg-white dark:bg-gray-900 rounded-2xl border border-white dark:border-gray-800 shadow-xl shadow-primary/5 px-5 flex items-center justify-between group active:scale-[0.98] transition-all relative z-10"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                <Search className="w-5 h-5" />
              </div>
              <span className="text-xs font-black text-gray-400">ابحث عن دروس، اختبارات، مواد...</span>
            </div>
            <div className="flex items-center gap-2">
               <div className="px-2 py-1 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700 text-[8px] font-black text-gray-400 uppercase tracking-widest">Global</div>
            </div>
          </button>
        </div>

        {/* الهوية الشخصية (Smart Header) */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex gap-4 items-center">
              <div className="relative group">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-lg group-hover:blur-xl transition-all"></div>
                  <div className={`w-16 h-16 rounded-[2rem] p-0.5 bg-white relative z-10 ${getFrameStyle(customFrame)} shadow-2xl`}>
                      <img src={userData?.user_photo} className="w-full h-full rounded-[1.8rem] object-cover" alt="Profile" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-green-500 w-5 h-5 rounded-full border-4 border-[#F8FAFF] z-20"></div>
              </div>
              <div className="text-right">
                  <h1 className="text-xl font-black text-gray-800 dark:text-white leading-none">بطلنا، {userData?.display_name?.split(' ')[0]}</h1>
                  <div className="flex items-center gap-2 mt-2">
                      <span className="text-[9px] font-black text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/10">{className}</span>
                      <span className="text-[9px] font-black text-yellow-600 bg-yellow-400/10 px-3 py-1 rounded-full border border-yellow-400/10 flex items-center gap-1">
                          <Crown className="w-2.5 h-2.5" /> متميز
                      </span>
                  </div>
              </div>
          </div>
          <button onClick={() => onNavigate('wallet')} className="bg-white dark:bg-gray-900 p-2 rounded-[1.5rem] shadow-xl border border-white dark:border-gray-800 flex flex-col items-center gap-1 active:scale-90 transition-transform">
              <div className="w-8 h-8 bg-yellow-400 rounded-xl flex items-center justify-center text-white shadow-inner">
                  <Star className="w-5 h-5 fill-white" />
              </div>
              <span className="text-[10px] font-black text-gray-800 dark:text-white">{userPoints.toLocaleString()}</span>
          </button>
        </div>

        {/* بطاقة المهمة اليومية (Daily Journey Card) */}
        <div className="mb-8 relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary to-blue-500 rounded-[2.5rem] blur opacity-10"></div>
            <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-6 shadow-2xl shadow-primary/5 border border-white dark:border-gray-800 relative overflow-hidden">
                <div className="absolute -right-10 -bottom-10 opacity-5 rotate-12"><Trophy className="w-48 h-48" /></div>
                <div className="flex justify-between items-start mb-6">
                    <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                        <Target className="w-7 h-7" />
                    </div>
                    <div className="text-right">
                        <h2 className="text-base font-black text-gray-800 dark:text-white">رحلة اليوم التعليمية</h2>
                        <p className="text-[10px] text-gray-400 font-bold mt-1">أنت الآن في طريقك للقمة! 🚀</p>
                    </div>
                </div>
                
                <div className="grid grid-cols-3 gap-3 relative z-10">
                    <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl text-center border border-gray-100 dark:border-gray-800">
                        <p className="text-[8px] font-black text-gray-400 uppercase mb-1">الواجبات</p>
                        <p className="text-lg font-black text-primary">{tasks.length}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl text-center border border-gray-100 dark:border-gray-800">
                        <p className="text-[8px] font-black text-gray-400 uppercase mb-1">الاختبارات</p>
                        <p className="text-lg font-black text-purple-500">{allExams.length}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl text-center border border-gray-100 dark:border-gray-800">
                        <p className="text-[8px] font-black text-gray-400 uppercase mb-1">النجوم</p>
                        <p className="text-lg font-black text-yellow-500">{behaviorStats.positive}</p>
                    </div>
                </div>
            </div>
        </div>

        {/* Stories Section (Rounded Borders Style) */}
        <div className="mb-10 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-white dark:border-gray-800 p-1 px-3 shadow-xl shadow-primary/5">
            <StorySection currentUser={userData} onCreateStory={() => onNavigate('create-story')} onViewStory={(list, index) => setActiveStoryView({ list, index })} />
        </div>

        {/* الأقسام التفاعلية (The Main Interaction Grid) */}
        <div className="mb-10">
            <div className="flex items-center justify-between mb-5 px-1">
                <h2 className="text-sm font-black text-gray-800 dark:text-white uppercase tracking-tighter">بوابات التعلم</h2>
                <Layers className="w-4 h-4 text-primary" />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <ActionCard 
                    title="دروسي الذكية" 
                    sub="شاهد وتعلم بمتعة" 
                    icon={BookOpen} 
                    color="bg-gradient-to-br from-blue-500 to-blue-600 text-white" 
                    onClick={() => setShowSmartLessons(true)} 
                    badge={recentLessons.length}
                />
                <ActionCard 
                    title="ساحة الاختبارات" 
                    sub="تحدي الأذكياء" 
                    icon={FileQuestion} 
                    color="bg-gradient-to-br from-purple-500 to-purple-600 text-white" 
                    onClick={() => setShowExamsBasket(true)} 
                    badge={allExams.length}
                />
                <ActionCard 
                    title="حقيبتي الرقمية" 
                    sub="ملخصات وكتب" 
                    icon={Library} 
                    color="bg-gradient-to-br from-green-500 to-green-600 text-white" 
                    onClick={() => setShowDigitalBag(true)} 
                    badge={allDocs.length}
                />
                <ActionCard 
                    title="البث المباشر" 
                    sub="تفاعل مع معلمك" 
                    icon={Radio} 
                    color="bg-gradient-to-br from-red-500 to-red-600 text-white" 
                    onClick={() => onNavigate('live-class')} 
                    badge={liveSessions.length}
                />
            </div>
        </div>

        {/* قسم الألعاب (Game Zone - Special Style) */}
        <div className="mb-6">
            <div 
                onClick={() => onNavigate('edu-games')}
                className="bg-gradient-to-r from-amber-400 to-orange-500 p-6 rounded-[2.5rem] shadow-xl shadow-orange-200 dark:shadow-orange-950/20 flex items-center justify-between cursor-pointer active:scale-95 transition-all group overflow-hidden relative"
            >
                <div className="absolute -left-4 -bottom-4 opacity-20 group-hover:scale-110 transition-transform"><Gamepad2 className="w-32 h-32 text-white" /></div>
                <div className="relative z-10 text-right">
                    <h3 className="text-xl font-black text-white">منطقة الألعاب التعليمية</h3>
                    <p className="text-[10px] text-white/80 font-black mt-1">العب، تعلم، واجمع النجوم الذهبية! 🎮</p>
                </div>
                <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-[1.8rem] flex items-center justify-center text-white relative z-10">
                    <Zap className="w-8 h-8 fill-current" />
                </div>
            </div>
        </div>

        {/* تواصل مع معلميك */}
        <div className="mb-10">
            <div 
                onClick={() => onNavigate('chat')}
                className="bg-gradient-to-r from-indigo-600 to-purple-700 p-6 rounded-[2.5rem] shadow-xl shadow-indigo-200 dark:shadow-indigo-950/20 flex items-center justify-between cursor-pointer active:scale-95 transition-all group overflow-hidden relative"
            >
                <div className="absolute -left-4 -bottom-4 opacity-20 group-hover:scale-110 transition-transform"><MessageCircle className="w-32 h-32 text-white" /></div>
                <div className="relative z-10 text-right">
                    <h3 className="text-xl font-black text-white">تواصل مع معلميك</h3>
                    <p className="text-[10px] text-white/80 font-black mt-1">اطرح أسئلتك واحصل على إجابات مباشرة! 💬</p>
                </div>
                <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-[1.8rem] flex items-center justify-center text-white relative z-10">
                    <MessageCircle className="w-8 h-8 fill-current" />
                </div>
            </div>
        </div>

        {/* جدول الحصص المطور (Timeline Style) */}
        <div className="mb-10">
           <div className="flex items-center justify-between mb-5 px-1">
                <h2 className="text-sm font-black text-gray-800 dark:text-white">حصصي اليوم</h2>
                <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
                    <span className="text-[9px] font-black text-green-600 uppercase">مباشر الآن</span>
                </div>
           </div>
           <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {schedule.length > 0 ? schedule.map(slot => {
                  const status = getClassStatus(slot.time, slot.duration);
                  const isLive = status === 'live';
                  const isFinished = status === 'finished';
                  return (
                  <div key={slot.id} onClick={() => setSelectedSlotDetails({...slot, status})} className={`min-w-[180px] p-5 rounded-[2.2rem] transition-all relative group cursor-pointer active:scale-95 ${isFinished ? 'opacity-60 bg-gray-50' : isLive ? 'bg-white border-primary shadow-xl border' : 'bg-white border-white shadow-xl shadow-primary/5 border'}`}>
                      {isLive && <div className="absolute top-2 right-2 bg-red-500 text-white text-[7px] font-black px-2 py-0.5 rounded-full z-20 animate-pulse">مباشر</div>}
                      <div className={`absolute top-4 left-4 w-1.5 h-8 rounded-full ${isLive ? 'bg-primary' : 'bg-primary/20'}`}></div>
                      <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${isLive ? 'bg-primary text-white' : 'bg-primary/5 text-primary'}`}>{slot.time}</span>
                      <h4 className="font-black text-gray-800 dark:text-white text-sm mt-4 line-clamp-1">{slot.subject}</h4>
                      <div className="flex items-center gap-2 mt-2">
                          <div className="w-5 h-5 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-400">
                              <User className="w-3 h-3" />
                          </div>
                          <p className="text-[9px] text-gray-400 font-bold">{slot.teacher}</p>
                      </div>
                  </div>
                  );
              }) : (
                <div className="text-center w-full py-10 text-gray-400 bg-white dark:bg-gray-900 rounded-[2.5rem] border-2 border-dashed border-gray-100">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    <p className="text-[10px] font-bold">لا توجد حصص مجدولة حالياً</p>
                </div>
              )}
           </div>
        </div>

        {/* قائمة المواد الدراسية (Dynamic Grid) */}
        <div className="mb-6 pb-10">
           <div className="flex items-center justify-between mb-5 px-1">
                <h2 className="text-sm font-black text-gray-800 dark:text-white uppercase tracking-tighter">عالم المواد</h2>
                <Book className="w-4 h-4 text-primary" />
           </div>
           <div className="grid grid-cols-2 gap-4">
              {subjects.map((sub, idx) => {
                 const progress = calculateProgress(sub.id, sub.lessons);
                 return (
                 <div 
                    key={sub.id} 
                    onClick={() => {
                        if (sub.visibility === 'soon') {
                            setComingSoonItem(sub);
                        } else {
                            onNavigate('course-syllabus', sub);
                        }
                    }} 
                    className={`p-6 rounded-[2.5rem] border-2 shadow-xl shadow-primary/5 flex flex-col items-center text-center group active:scale-95 transition-all relative overflow-hidden ${
                        sub.visibility === 'soon' ? 'grayscale-[0.5] opacity-80' : ''
                    } ${
                        idx % 4 === 0 ? 'bg-blue-50 border-blue-100' : 
                        idx % 4 === 1 ? 'bg-pink-50 border-pink-100' : 
                        idx % 4 === 2 ? 'bg-purple-50 border-purple-100' : 
                        'bg-orange-50 border-orange-100'
                    }`}
                 >
                    {sub.visibility === 'soon' && (
                        <div className="absolute top-3 right-3 bg-orange-500 text-white text-[7px] font-black px-2 py-0.5 rounded-full z-20 animate-pulse">قريبا</div>
                    )}
                    <div className="absolute -right-2 -top-2 opacity-5 group-hover:scale-110 transition-transform"><BookOpen className="w-20 h-28" /></div>
                    <div className={`w-16 h-16 rounded-3xl bg-white flex items-center justify-center mb-4 shadow-lg group-hover:rotate-6 transition-transform ${
                        idx % 4 === 0 ? 'text-blue-500' : 
                        idx % 4 === 1 ? 'text-pink-500' : 
                        idx % 4 === 2 ? 'text-purple-500' : 
                        'text-orange-500'
                    }`}>
                       <BookOpen className="w-8 h-8" />
                    </div>
                    <h3 className="font-black text-gray-800 text-sm leading-tight line-clamp-1">{sub.name}</h3>

                    {/* Progress Bar */}
                    <div className="w-full mt-4 space-y-1">
                        <div className="flex justify-between text-[8px] font-black text-gray-400 px-1">
                            <span>{progress}%</span>
                            <span>مكتمل</span>
                        </div>
                        <div className="w-full h-1.5 bg-white/50 rounded-full overflow-hidden border border-white/20">
                            <div 
                                className={`h-full transition-all duration-1000 ${
                                    idx % 4 === 0 ? 'bg-blue-500' : 
                                    idx % 4 === 1 ? 'bg-pink-500' : 
                                    idx % 4 === 2 ? 'bg-purple-500' : 
                                    'bg-orange-500'
                                }`} 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                        <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                        <p className="text-[8px] text-gray-400 font-black uppercase tracking-widest">{sub.code || 'مقرر'}</p>
                        <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                    </div>
                 </div>
                 )
              })}
           </div>
        </div>
      </div>

      {/* Modals & Screens */}
      {showExamsBasket && <ExamsBasketScreen allExams={allExams} onBack={() => setShowExamsBasket(false)} onNavigate={onNavigate} />}
      {showSmartLessons && <SmartLessonsScreen lessons={recentLessons} onBack={() => setShowSmartLessons(false)} onNavigate={onNavigate} />}
      {showDigitalBag && <DigitalBagScreen docs={allDocs} onBack={() => setShowDigitalBag(false)} onSelectFile={setSelectedFileDetails} />}
      {selectedFileDetails && <FileDetailsModal file={selectedFileDetails} onClose={() => setSelectedFileDetails(null)} userData={userData} />}
      
            {selectedSlotDetails && <SlotDetailsModal slot={selectedSlotDetails} onClose={() => setSelectedSlotDetails(null)} onAction={() => onNavigate('live-class')} getEndTime={getEndTime} />}
            
            <GlobalSearchOverlay 
              isOpen={showSearch} 
              onClose={() => setShowSearch(false)} 
              onNavigate={onNavigate} 
              userData={userData}
              dataSources={{
                  subjects,
                  lessons: recentLessons,
                  exams: allExams,
                  docs: allDocs,
                  liveSessions: liveSessions
              }}
            />
      
            {comingSoonItem && (
      
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md animate-fade-in">
              <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-slide-up relative">
                  <div className="h-32 bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center relative">
                      <div className="absolute top-4 right-4">
                          <button onClick={() => setComingSoonItem(null)} className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-full backdrop-blur-md transition-all">
                              <X className="w-5 h-5" />
                          </button>
                      </div>
                      <div className="w-20 h-20 bg-white/20 rounded-3xl backdrop-blur-md flex items-center justify-center text-white animate-bounce shadow-xl border border-white/30">
                          <Clock className="w-10 h-10" />
                      </div>
                      {/* Sparks */}
                      <Sparkles className="absolute left-10 top-10 w-6 h-6 text-yellow-200 animate-pulse" />
                      <Wand2 className="absolute right-10 bottom-6 w-8 h-8 text-orange-200 opacity-50 rotate-12" />
                  </div>
                  
                  <div className="p-8 text-center">
                      <h3 className="text-xl font-black text-gray-800 dark:text-white mb-3">هذا العنصر سيتوفر قريباً!</h3>
                      <p className="text-[11px] text-gray-500 font-bold leading-relaxed">
                          يعمل فريقنا الآن على تجهيز {comingSoonItem.name || comingSoonItem.title} بأفضل جودة ممكنة. <br />
                          ترقبوا الإطلاق قريباً في رحلتنا التعليمية الممتعة! 🚀
                      </p>
                      
                      <button 
                        onClick={() => setComingSoonItem(null)}
                        className="w-full mt-8 py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-orange-500/30 active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                          سأكون في الانتظار! ✨
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

// --- Sub-Components for Interactive Screens ---

const ExamsBasketScreen = ({ allExams, onBack, onNavigate }: any) => (
    <div className="fixed inset-0 z-[110] bg-gray-50 dark:bg-gray-950 animate-slide-in-right overflow-y-auto no-scrollbar pb-24" dir="rtl">
        <div className="bg-white dark:bg-gray-900 p-6 pt-12 sticky top-0 z-20 shadow-sm border-b flex items-center justify-between">
            <button onClick={onBack} className="p-2.5 bg-gray-100 rounded-xl"><ArrowRight className="w-5 h-5 rotate-180" /></button>
            <h2 className="text-xl font-black dark:text-white">ساحة التحديات</h2>
            <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 shadow-inner"><FileQuestion className="w-7 h-7" /></div>
        </div>
        <div className="p-5 space-y-8">
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white dark:bg-gray-900 p-4 rounded-[2rem] border text-center shadow-sm"><span className="block text-[8px] font-black text-gray-400">الإجمالي</span><span className="text-lg font-black text-purple-600">{allExams.length}</span></div>
                <div className="bg-white dark:bg-gray-900 p-4 rounded-[2rem] border text-center shadow-sm"><span className="block text-[8px] font-black text-gray-400">مميزة</span><span className="text-lg font-black text-yellow-500">{allExams.length > 0 ? Math.ceil(allExams.length/2) : 0}</span></div>
                <div className="bg-white dark:bg-gray-900 p-4 rounded-[2rem] border text-center shadow-sm"><span className="block text-[8px] font-black text-gray-400">نجوم</span><span className="text-lg font-black text-emerald-500">+{allExams.length * 10}</span></div>
            </div>
            <div className="space-y-3">
                <h3 className="text-sm font-black mb-4 dark:text-white">جميع الاختبارات</h3>
                {allExams.map((exam:any) => (
                    <div key={exam.id} onClick={() => onNavigate('quiz-page', exam)} className="bg-white dark:bg-gray-900 p-4 rounded-[2rem] border flex justify-between items-center shadow-sm active:scale-95 transition-all">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600"><Zap className="w-6 h-6 fill-current" /></div>
                            <div className="text-right"><h5 className="font-black text-sm dark:text-white">{exam.title}</h5><p className="text-[9px] text-gray-400">{exam.subjectName}</p></div>
                        </div>
                        <div className="text-purple-600 font-black text-[10px]">ابدأ الآن 🚀</div>
                    </div>
                ))}
                {allExams.length === 0 && <div className="text-center py-20 opacity-30"><FileQuestion className="w-16 h-16 mx-auto mb-4" /><p className="font-black">لا توجد اختبارات حالياً</p></div>}
            </div>
        </div>
    </div>
);

const SmartLessonsScreen = ({ lessons, onBack, onNavigate }: any) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('الكل');

    const subjects = ['الكل', ...Array.from(new Set(lessons.map((l: any) => l.subjectName)))];
    
    const filteredLessons = lessons.filter((lesson: any) => {
        const matchesSearch = lesson.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             lesson.subjectName.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter = activeFilter === 'الكل' || lesson.subjectName === activeFilter;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="fixed inset-0 z-[110] bg-[#F8FAFF] dark:bg-gray-950 animate-slide-in-right overflow-y-auto no-scrollbar pb-24" dir="rtl">
            <div className="bg-white dark:bg-gray-900 p-6 pt-12 sticky top-0 z-20 shadow-sm border-b flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <button onClick={onBack} className="p-2.5 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-blue-50 transition-all"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                    <h2 className="text-xl font-black dark:text-white">دروسي الذكية</h2>
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner"><BookOpen className="w-7 h-7" /></div>
                </div>
                
                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ابحث عن عنوان أو مادة..." 
                        className="w-full p-4 pr-11 bg-gray-50 dark:bg-gray-800 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20 transition-all dark:text-white"
                    />
                </div>

                {/* Filters */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {subjects.map((sub: any) => (
                        <button 
                            key={sub} 
                            onClick={() => setActiveFilter(sub)}
                            className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all whitespace-nowrap border ${activeFilter === sub ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20' : 'bg-gray-50 dark:bg-gray-800 text-gray-400 border-transparent'}`}
                        >
                            {sub}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-5 space-y-6">
                {filteredLessons.map((lesson: any, idx: number) => (
                    <div key={lesson.id} onClick={() => onNavigate('lecture-view', lesson)} className="bg-white dark:bg-gray-900 p-4 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 group active:scale-[0.98] transition-all relative overflow-hidden">
                        {idx === 0 && <div className="absolute top-0 right-0 bg-yellow-400 text-white text-[7px] font-black px-3 py-1 rounded-bl-2xl z-10 shadow-sm">مميز ✨</div>}
                        <div className="w-24 h-24 shrink-0 rounded-3xl overflow-hidden relative shadow-lg">
                            <img src={lesson.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center"><PlayCircle className="w-8 h-8 text-white opacity-80" /></div>
                        </div>
                        <div className="text-right flex-1">
                            <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full mb-2 inline-block uppercase tracking-wider">{lesson.subjectName}</span>
                            <h4 className="font-black text-sm dark:text-white mb-1 leading-tight line-clamp-2">{lesson.title}</h4>
                            <div className="flex items-center justify-end gap-3 mt-3">
                                <span className="text-[9px] text-gray-400 font-bold flex items-center gap-1"><User className="w-3 h-3" /> {lesson.authorName || lesson.author || 'معلم المادة'}</span>
                            </div>
                        </div>
                    </div>
                ))}
                {filteredLessons.length === 0 && (
                    <div className="text-center py-20 opacity-30">
                        <Search className="w-16 h-16 mx-auto mb-4" />
                        <p className="font-black">لم يتم العثور على نتائج للبحث</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const DigitalBagScreen = ({ docs, onBack, onSelectFile }: any) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('الكل');

    const filters = ['الكل', 'كتب', 'ملخصات', 'نماذج', 'أخرى'];
    
    const filteredDocs = docs.filter((doc: any) => {
        const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             doc.subjectName.toLowerCase().includes(searchQuery.toLowerCase());
        
        // Basic heuristic for type matching since docs might not have explicit 'category'
        let matchesFilter = activeFilter === 'الكل';
        if (activeFilter === 'كتب') matchesFilter = doc.title.includes('كتاب') || doc.type === 'pdf';
        if (activeFilter === 'ملخصات') matchesFilter = doc.title.includes('ملخص');
        if (activeFilter === 'نماذج') matchesFilter = doc.title.includes('نموذج') || doc.title.includes('امتحان');
        
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="fixed inset-0 z-[110] bg-[#F8FAFF] dark:bg-gray-950 animate-slide-in-right overflow-y-auto no-scrollbar pb-24" dir="rtl">
            <div className="bg-white dark:bg-gray-900 p-6 pt-12 sticky top-0 z-20 shadow-sm border-b flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <button onClick={onBack} className="p-2.5 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-green-50 transition-all"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                    <h2 className="text-xl font-black dark:text-white">حقيبتي الرقمية</h2>
                    <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-green-600 shadow-inner"><Library className="w-7 h-7" /></div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ابحث عن ملف أو مادة..." 
                        className="w-full p-4 pr-11 bg-gray-50 dark:bg-gray-800 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-green-500/20 transition-all dark:text-white"
                    />
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {filters.map((f: any) => (
                        <button 
                            key={f} 
                            onClick={() => setActiveFilter(f)}
                            className={`px-5 py-2 rounded-xl text-[10px] font-black transition-all whitespace-nowrap border ${activeFilter === f ? 'bg-green-600 text-white border-green-600 shadow-lg shadow-green-500/20' : 'bg-gray-50 dark:bg-gray-800 text-gray-400 border-transparent'}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-5">
                <div className="grid grid-cols-2 gap-6">
                    {filteredDocs.map((doc: any) => (
                        <div key={doc.id} onClick={() => onSelectFile(doc)} className="flex flex-col gap-3 group cursor-pointer">
                            <div className="aspect-[3/4] bg-white dark:bg-gray-800 rounded-[2rem] shadow-xl border-4 border-white dark:border-gray-800 overflow-hidden relative group-hover:-translate-y-2 transition-all duration-300">
                                {doc.image ? <img src={doc.image} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center bg-green-50 text-green-200"><Book className="w-12 h-12" /></div>}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                                    <span className="text-white text-[10px] font-black text-right w-full">عرض التفاصيل</span>
                                </div>
                            </div>
                            <div className="text-right px-1">
                                <h4 className="font-black text-[11px] dark:text-white line-clamp-1">{doc.title}</h4>
                                <p className="text-[9px] text-gray-400 font-bold">{doc.subjectName}</p>
                            </div>
                        </div>
                    ))}
                    {filteredDocs.length === 0 && (
                        <div className="col-span-2 text-center py-20 opacity-30">
                            <Library className="w-16 h-16 mx-auto mb-4" />
                            <p className="font-black">لم يتم العثور على ملفات</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const FileDetailsModal = ({ file, onClose, userData }: any) => {
    const getCurrentUid = () => {
        if (userData?.user_id) return userData.user_id;
        if (userData?.uid) return userData.uid;
        try {
            const stored = localStorage.getItem('classedu_user');
            if (stored) return JSON.parse(stored).uid;
        } catch (e) {}
        return null;
    };
    const currentUid = getCurrentUid();

    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState('');
    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [reportConfig, setReportConfig] = useState<{type: ReportType, name: string}>({ type: 'lecture', name: '' });

    useEffect(() => {
        if (!file.id) return;
        const commentsRef = query(ref(db, `comm/engagement/comments/${file.id}`), orderByChild('timestamp'), limitToLast(20));
        const unsub = onValue(commentsRef, (snap) => {
            if (snap.exists()) {
                setComments(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })).sort((a, b) => b.timestamp - a.timestamp));
            } else {
                setComments([]);
            }
        });

        const likesCountRef = ref(db, `comm/engagement/likes_count/${file.id}`);
        onValue(likesCountRef, (snap) => setLikesCount(snap.val() || 0));

        if (currentUid) {
            const likedRef = ref(db, `comm/engagement/likes/${file.id}/${currentUid}`);
            onValue(likedRef, (snap) => setIsLiked(snap.exists()));
        }

        return () => unsub();
    }, [file.id, currentUid]);

    const handleLike = async () => {
        if (!currentUid) return alert("يرجى تسجيل الدخول");
        const likePath = `comm/engagement/likes/${file.id}/${currentUid}`;
        const countPath = `comm/engagement/likes_count/${file.id}`;
        if (isLiked) {
            await set(ref(db, likePath), null);
            await runTransaction(ref(db, countPath), (curr) => (curr || 0) - 1);
        } else {
            await set(ref(db, likePath), true);
            await runTransaction(ref(db, countPath), (curr) => (curr || 0) + 1);
        }
    };

    const handleSendComment = async () => {
        if (!newComment.trim() || !currentUid) return;
        try {
            await push(ref(db, `comm/engagement/comments/${file.id}`), {
                senderId: currentUid,
                senderName: userData.display_name || 'طالب',
                senderAvatar: userData.user_photo || '',
                senderHandle: userData.username || '',
                text: newComment,
                timestamp: serverTimestamp()
            });
            setNewComment('');
        } catch (err) { console.error(err); }
    };

    const handleReport = (type: ReportType, name: string) => {
        setReportConfig({ type, name });
        setIsReportOpen(true);
    };

    const renderCommentText = (text: string) => {
        return text.split(' ').map((word, idx) => {
            if (word.startsWith('@')) return <span key={idx} className="text-primary font-bold mx-0.5 cursor-pointer hover:underline">{word}</span>;
            return word + ' ';
        });
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({ title: file.title, text: `اطلع على هذا الملف التعليمي: ${file.title}`, url: file.url });
            } catch (e) { console.log('Share canceled'); }
        } else {
            navigator.clipboard.writeText(file.url);
            alert("تم نسخ رابط الملف!");
        }
    };

    return (
        <div className="fixed inset-0 z-[150] flex items-end justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in" dir="rtl">
            <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type={reportConfig.type} targetName={reportConfig.name} />
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-[3rem] overflow-hidden shadow-2xl animate-slide-up relative flex flex-col max-h-[90vh]">
                <div className="shrink-0 h-48 bg-gray-100 dark:bg-gray-800 relative">
                    {file.image ? <img src={file.image} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300"><FileText className="w-16 h-16" /></div>}
                    <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/20 text-white rounded-full backdrop-blur-md hover:bg-black/40 transition-all"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-6">
                    <div className="text-right">
                        <h3 className="text-xl font-black dark:text-white mb-2">{file.title}</h3>
                        <p className="text-xs text-gray-400 font-bold leading-relaxed">{file.description || 'لا يوجد وصف متاح لهذا الملف.'}</p>
                    </div>

                    <div className="flex gap-2">
                        <button onClick={handleLike} className={`flex-1 p-3 rounded-2xl flex items-center justify-center gap-2 transition-all ${isLiked ? 'bg-primary text-white shadow-lg' : 'bg-gray-50 dark:bg-gray-800 text-gray-400'}`}>
                            <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                            <span className="text-xs font-black">{likesCount}</span>
                        </button>
                        <button onClick={handleShare} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl text-gray-400 hover:text-primary transition-colors"><Share2 className="w-5 h-5" /></button>
                    </div>

                    {/* قسم التعليقات */}
                    <div className="space-y-4">
                        <h4 className="text-xs font-black dark:text-white flex items-center gap-2"><MessageCircle className="w-4 h-4 text-primary" /> المناقشة والتفاعلات</h4>
                        <div className="space-y-3">
                            {comments.map((c: any) => (
                                <div key={c.id} className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl border border-transparent hover:border-gray-100 dark:hover:border-gray-700 transition-all">
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-2">
                                            <img src={c.senderAvatar} className="w-6 h-6 rounded-full border border-white" />
                                            <div className="text-right">
                                                <p className="text-[10px] font-black dark:text-white">{c.senderName}</p>
                                                <p className="text-[8px] text-primary font-bold">@{c.senderHandle || 'user'}</p>
                                            </div>
                                        </div>
                                        <button onClick={() => handleReport('comment', c.senderName)} className="p-1 text-gray-300 hover:text-red-500 transition-colors"><Flag className="w-3 h-3" /></button>
                                    </div>
                                    <p className="text-[10px] text-gray-600 dark:text-gray-300 leading-relaxed px-1">{renderCommentText(c.text)}</p>
                                </div>
                            ))}
                            {comments.length === 0 && <p className="text-center py-4 text-[9px] text-gray-400 font-bold">كن أول من يشارك برأيه حول هذا الملف! 🌟</p>}
                        </div>
                    </div>
                </div>

                <div className="shrink-0 p-4 bg-white dark:bg-gray-900 border-t dark:border-gray-800 flex gap-2 items-center">
                    <input 
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="اكتب تعليقاً... (استخدم @ للمنشن)"
                        className="flex-1 p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl text-xs font-bold dark:text-white outline-none focus:ring-1 focus:ring-primary/30 transition-all"
                    />
                    <button onClick={handleSendComment} className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 active:scale-90 transition-all">
                        <Send className="w-4 h-4" />
                    </button>
                </div>
                
                <div className="p-4 pt-0">
                    <a href={file.url} target="_blank" rel="noreferrer" className="w-full py-4 bg-green-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-green-600/20 flex items-center justify-center gap-2 hover:bg-green-700 transition-all">
                        <Download className="w-5 h-5" /> تحميل الملف الآن
                    </a>
                </div>
            </div>
        </div>
    );
};

const SlotDetailsModal = ({ slot, onClose, onAction, getEndTime }: any) => (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-md animate-fade-in" dir="rtl">
        <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-slide-up">
            <div className={`h-32 flex items-center justify-center relative ${slot.status === 'live' ? 'bg-red-500' : 'bg-primary'}`}>
                <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-white/20 text-white rounded-full hover:bg-white/30 transition-all"><X className="w-5 h-5" /></button>
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-white border border-white/30"><Calendar className="w-8 h-8" /></div>
            </div>
            <div className="p-8 space-y-6 text-right">
                <h3 className="text-xl font-black dark:text-white">{slot.subject}</h3>
                <div className="flex justify-end gap-2 text-gray-400 font-bold text-xs"><p>{slot.teacher}</p><User className="w-4 h-4" /></div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl text-center shadow-inner"><span className="block text-[8px] text-gray-400 font-black">البدء</span><span className="text-sm font-black dark:text-white">{slot.time}</span></div>
                    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl text-center shadow-inner"><span className="block text-[8px] text-gray-400 font-black">الانتهاء</span><span className="text-sm font-black dark:text-white">{getEndTime(slot.time, slot.duration)}</span></div>
                </div>
                <button onClick={() => { if(slot.status==='live') onAction(); onClose(); }} className="w-full py-4 bg-gray-900 dark:bg-gray-800 text-white rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-all">{slot.status === 'live' ? 'انضمام للحصة الآن 🚀' : 'حسناً'}</button>
            </div>
        </div>
    </div>
);

export default PrimaryDashboard;
