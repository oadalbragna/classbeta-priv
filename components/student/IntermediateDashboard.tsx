import React, { useState, useEffect, useRef } from 'react';
import { 
  Target, Radio, PlayCircle, Calendar, Smile, Frown, BookOpen, FileQuestion, 
  CheckSquare, Star, Clock, Crown, Award, Megaphone, FileText, Download, 
  Link, ThumbsUp, AlertTriangle, AlertCircle, ChevronLeft, Library, User, 
  PenTool, MessageCircle, Trophy, ClipboardList, Book, Palette, Gamepad2, 
  Users, Layers, Zap, Video, X, Sparkles, Wand2, ShoppingBasket, Brain, ListOrdered, ArrowRight, Share2, Eye, Search, Filter, Bookmark, Info, Send, Flag
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, push, serverTimestamp, set, runTransaction, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../../firebase';
import StorySection from '../shared/StorySection';
import StoryViewerPage from '../shared/StoryViewerPage';
import ReportDialog, { ReportType } from '../shared/ReportDialog';
import GlobalSearchOverlay from '../shared/GlobalSearchOverlay';

interface IntermediateDashboardProps {
  onNavigate: (page: string, data?: any) => void;
  userData: any;
}

const IntermediateDashboard: React.FC<IntermediateDashboardProps> = ({ onNavigate, userData }) => {
  const { dir } = useTheme();
  const [mission, setMission] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [recentLessons, setRecentLessons] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [allExams, setAllExams] = useState<any[]>([]);
  const [allGames, setAllGames] = useState<any[]>([]);
  const [allDocs, setAllDocs] = useState<any[]>([]);
  const [behaviorStats, setBehaviorStats] = useState({ positive: 0, negative: 0, total: 0 });
  const [activeStoryView, setActiveStoryView] = useState<{list: any[], index: number} | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState('');
  
  // States للميزات الجديدة
  const [fullWeeklySchedule, setFullWeeklySchedule] = useState<any>({});
  const [selectedDayTab, setSelectedDayTab] = useState('');
  const [selectedSlotDetails, setSelectedSlotDetails] = useState<any>(null);
  const [showExamsBasket, setShowExamsBasket] = useState(false);
  const [comingSoonItem, setComingSoonItem] = useState<any>(null);
  const [activeGame, setActiveGame] = useState<any>(null);
  
  // New States for Smart Lessons and Digital Bag
  const [showSmartLessons, setShowSmartLessons] = useState(false);
  const [showDigitalBag, setShowDigitalBag] = useState(false);
  const [selectedFileDetails, setSelectedFileDetails] = useState<any>(null);
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [userProgress, setUserProgress] = useState<any>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  
  const [customFrame, setCustomFrame] = useState<string>('');
  const [userPoints, setUserPoints] = useState(0);
  const [showSearch, setShowSearch] = useState(false);

  const getTodayName = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };
  const todayDayName = getTodayName();
  const studentGrade = userData?.num_hub || '21'; 
  const isAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';

  const weekDays = [
    { id: 'sunday', label: 'الأحد' },
    { id: 'monday', label: 'الاثنين' },
    { id: 'tuesday', label: 'الثلاثاء' },
    { id: 'wednesday', label: 'الأربعاء' },
    { id: 'thursday', label: 'الخميس' }
  ];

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

  const processPlaceholder = (text: string) => {
    if (!text) return "";
    return text
      .replace(/{first_name}/g, userData?.first_name || userData?.display_name?.split(' ')[0] || "يا بطل")
      .replace(/{fullname}/g, userData?.display_name || "يا بطل")
      .replace(/{username}/g, userData?.username || "عضو")
      .replace(/{points}/g, userPoints.toLocaleString());
  };

  useEffect(() => {
    if (!scrollRef.current || news.length === 0 || isPaused) return;
    const container = scrollRef.current;
    let animationFrameId: number;
    const step = () => {
      if (container) {
        container.scrollLeft -= 0.8;
        if (Math.abs(container.scrollLeft) >= container.scrollWidth / 2) container.scrollLeft = 0;
      }
      animationFrameId = requestAnimationFrame(step);
    };
    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [news, isPaused]);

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
        onValue(ref(db, `edu/school/intermediate/behavior_logs/${userData.user_id}`), (snap) => {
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

    onValue(ref(db, 'edu/sch/intermediate/news'), (snapshot) => {
        if (snapshot.exists()) {
            setNews(Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({ id: key, ...val })).sort((a, b) => b.date - a.date));
        }
    });

    onValue(ref(db, 'edu/sch/intermediate/mission'), (snapshot) => {
        if (snapshot.exists()) setMission(snapshot.val());
    });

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
                if (isPrivateSchool && val.grade_id !== gradeId) return;

                const vis = val.visibility || 'public';
                if (vis === 'hidden') return;
                if (vis === 'admins' && !isAdmin) return;
                subjectList.push({ id: key, parentId: isPrivateSchool ? gradeId : studentGrade, ...val });

                if (val.lessons) {
                    Object.entries(val.lessons).forEach(([lKey, lVal]: [string, any]) => {
                        const lVis = lVal.visibility || 'public';
                        if (lVis === 'hidden') return;
                        if (lVis === 'admins' && !isAdmin) return;
                        allLessons.push({ id: lKey, ...lVal, subjectName: val.name, subjectId: key, type: 'lesson', contextId: isPrivateSchool ? 'private' : 'intermediate', image: lVal.image || "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80" });
                    });
                }
                if (val.assignments) {
                    Object.entries(val.assignments).forEach(([aKey, aVal]: [string, any]) => {
                        const aVis = aVal.visibility || 'public';
                        if (aVis === 'hidden') return;
                        if (aVis === 'admins' && !isAdmin) return;
                        allTasks.push({ id: aKey, ...aVal, subject: val.name, subjectId: key, type: 'assignment' });
                    });
                }
                if (val.exams) {
                    Object.entries(val.exams).forEach(([eKey, eVal]: [string, any]) => {
                        const eVis = eVal.visibility || 'public';
                        if (eVis === 'hidden') return;
                        if (eVis === 'admins' && !isAdmin) return;
                        examsList.push({ id: eKey, ...eVal, subjectName: val.name, subjectId: key });
                    });
                }
                if (val.games) {
                    Object.entries(val.games).forEach(([gKey, gVal]: [string, any]) => {
                        const gVis = gVal.visibility || 'public';
                        if (gVis === 'hidden') return;
                        if (gVis === 'admins' && !isAdmin) return;
                        gamesList.push({ id: gKey, ...gVal, subjectName: val.name, subjectId: key });
                    });
                }
                const docs = val.documents || {};
                const sums = val.summaries || {};
                Object.entries({...docs, ...sums}).forEach(([dKey, dVal]: [string, any]) => {
                    const dVis = dVal.visibility || 'public';
                    if (dVis === 'hidden') return;
                    if (dVis === 'admins' && !isAdmin) return;
                    docsList.push({ id: dKey, ...dVal, subjectName: val.name, subjectId: key });
                });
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
        }
        setLoading(false);
    });

    const schedulePath = isPrivateSchool
        ? `edu/priv_sch/data/${schoolId}/schedule/${gradeId}`
        : `edu/school/intermediate/schedule/${studentGrade}`;

    onValue(ref(db, schedulePath), (snapshot) => {
        if (snapshot.exists()) {
            setFullWeeklySchedule(snapshot.val());
            const today = getTodayName();
            setSelectedDayTab(today !== 'friday' && today !== 'saturday' ? today : 'sunday');
        }
    });
  }, [studentGrade, todayDayName, userData, isAdmin]);

  const getFrameStyle = (frameId: string) => {
      switch(frameId) {
          case 'gold': return 'border-[3px] border-yellow-400 shadow-[0_0_15px_#facc15]';
          case 'neon': return 'border-[3px] border-purple-500 shadow-[0_0_15px_#a855f7] animate-pulse';
          default: return 'border-4 border-white';
      }
  };

  const calculateProgress = (subjectId: string, subjectLessons: any) => {
    if (!subjectLessons) return 0;
    const lessons = Object.keys(subjectLessons);
    if (lessons.length === 0) return 0;
    
    const completed = userProgress?.intermediate?.[subjectId]?.completed_lessons || {};
    const completedCount = lessons.filter(lId => completed[lId]).length;
    
    return Math.round((completedCount / lessons.length) * 100);
  };

  const ActionCard = ({ title, sub, icon: Icon, color, onClick, badge }: any) => (
    <div onClick={onClick} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center text-center cursor-pointer active:scale-95 transition-all group hover:border-primary/30 relative overflow-hidden">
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
      <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none"></div>
      
      {activeStoryView && (
          <StoryViewerPage stories={activeStoryView.list} startIndex={activeStoryView.index} onBack={() => setActiveStoryView(null)} onNavigate={onNavigate} currentUser={userData} />
      )}

      {/* News Ticker */}
      {news.length > 0 && (
          <div className="px-4 pt-4 sticky top-0 z-[45]">
              <div className="bg-white/70 dark:bg-gray-900/70 backdrop-blur-md border border-white/50 dark:border-white/5 rounded-3xl shadow-xl shadow-primary/5 overflow-hidden">
                  <div className="flex items-center gap-3 h-11 px-3">
                      <div className="bg-primary text-white p-1.5 rounded-xl shrink-0 shadow-lg shadow-primary/20"><Zap className="w-3.5 h-3.5 fill-current" /></div>
                      <div ref={scrollRef} className="flex-1 overflow-x-auto no-scrollbar flex items-center whitespace-nowrap" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
                          <div className="flex items-center">
                              {news.map((item) => (
                                  <div key={item.id} className="flex items-center gap-4 mx-4">
                                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-200">{processPlaceholder(item.text)}</span>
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
        {/* Modern Search Reference */}
        <div className="mb-6 relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-indigo-500/20 rounded-2xl blur opacity-25 group-hover:opacity-50 transition-all"></div>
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
               <div className="px-2 py-1 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700 text-[8px] font-black text-gray-400 tracking-widest uppercase">Global</div>
            </div>
          </button>
        </div>

        {/* Profile Header */}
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
                      <span className="text-[9px] font-black text-yellow-600 bg-yellow-400/10 px-3 py-1 rounded-full border border-yellow-400/10 flex items-center gap-1"><Crown className="w-2.5 h-2.5" /> متميز</span>
                  </div>
              </div>
          </div>
          <button onClick={() => onNavigate('wallet')} className="bg-white dark:bg-gray-900 p-2 rounded-[1.5rem] shadow-xl border border-white dark:border-gray-800 flex flex-col items-center gap-1 active:scale-90 transition-transform">
              <div className="w-8 h-8 bg-yellow-400 rounded-xl flex items-center justify-center text-white shadow-inner"><Star className="w-5 h-5 fill-white" /></div>
              <span className="text-[10px] font-black text-gray-800 dark:text-white">{userPoints.toLocaleString()}</span>
          </button>
        </div>

        {/* Action Grid */}
        <div className="mb-10">
            <div className="grid grid-cols-2 gap-4">
                <ActionCard title="دروسي الذكية" sub="شاهد وتعلم بمتعة" icon={BookOpen} color="bg-gradient-to-br from-blue-500 to-blue-600 text-white" onClick={() => setShowSmartLessons(true)} badge={recentLessons.length} />
                <ActionCard title="سلة الاختبارات" sub="تحديات ذكية" icon={ShoppingBasket} color="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white" onClick={() => setShowExamsBasket(true)} badge={allExams.filter(e => e.inBasket).length || allExams.length} />
                <ActionCard title="حقيبتي الرقمية" sub="ملخصات وكتب" icon={Library} color="bg-gradient-to-br from-green-500 to-green-600 text-white" onClick={() => setShowDigitalBag(true)} badge={allDocs.length} />
                <ActionCard title="البث المباشر" sub="تفاعل مع معلمك" icon={Radio} color="bg-gradient-to-br from-red-500 to-red-600 text-white" onClick={() => onNavigate('live-class')} badge={liveSessions.length} />
            </div>
        </div>

        {/* Smart Weekly Schedule */}
        <div className="mb-10">
           <div className="flex items-center justify-between mb-5 px-1">
                <h2 className="text-sm font-black text-gray-800 dark:text-white">جدول الحصص الأسبوعي</h2>
                <Calendar className="w-4 h-4 text-primary" />
           </div>
           <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 pb-1">
               {weekDays.map(day => (
                   <button key={day.id} onClick={() => setSelectedDayTab(day.id)} className={`px-5 py-2.5 rounded-2xl text-[11px] font-black transition-all whitespace-nowrap border ${selectedDayTab === day.id ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105' : 'bg-white dark:bg-gray-900 text-gray-400 border-white dark:border-gray-800 shadow-sm'}`}>
                       {day.label} {day.id === getTodayName() && <span className="mr-1.5 text-[8px] bg-white/20 px-1 rounded">اليوم</span>}
                   </button>
               ))}
           </div>
           <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {(() => {
                  const dayData = fullWeeklySchedule[selectedDayTab] || {};
                  const filteredSlots = Object.entries(dayData).map(([id, val]: any) => ({ id, ...val })).filter((slot: any) => {
                      const vis = slot.visibility || 'public';
                      return vis !== 'hidden' && (vis !== 'admins' || isAdmin);
                  }).sort((a, b) => (a.time || '').localeCompare(b.time || ''));

                  if (filteredSlots.length === 0) return <div className="text-center w-full py-10 text-gray-400">لا توجد حصص مجدولة</div>;

                  return filteredSlots.map(slot => {
                      const status = getClassStatus(slot.time, slot.duration);
                      const isLive = status === 'live' && selectedDayTab === getTodayName();
                      const isFinished = status === 'finished' && selectedDayTab === getTodayName();
                      return (
                        <div key={slot.id} onClick={() => { if(slot.visibility==='soon') setComingSoonItem(slot); else setSelectedSlotDetails({...slot, day: selectedDayTab, status: selectedDayTab===getTodayName()?status:'upcoming'}); }} className={`min-w-[180px] p-5 rounded-[2.2rem] border transition-all relative group cursor-pointer active:scale-95 ${isFinished ? 'opacity-60 bg-gray-50' : isLive ? 'bg-white border-primary shadow-xl' : 'bg-white border-white shadow-xl shadow-primary/5'}`}>
                            {isLive && <div className="absolute top-2 right-2 bg-red-500 text-white text-[7px] font-black px-2 py-0.5 rounded-full z-20 animate-pulse">مباشر</div>}
                            <div className={`absolute top-4 left-4 w-1.5 h-8 rounded-full ${isLive ? 'bg-primary' : 'bg-primary/20'}`}></div>
                            <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${isLive ? 'bg-primary text-white' : 'bg-primary/5 text-primary'}`}>{slot.time}</span>
                            <h4 className="font-black text-sm mt-4 line-clamp-1 dark:text-white">{slot.subject}</h4>
                            <div className="flex items-center gap-2 mt-2 text-gray-400"><User className="w-3 h-3" /><p className="text-[9px] font-bold">{slot.teacher}</p></div>
                        </div>
                      );
                  });
              })()}
           </div>
        </div>

        {/* قسم الألعاب المطور (Game Zone) */}
        <div className="mb-6">
            <div 
                onClick={() => {
                    if (allGames.length > 0) setActiveGame(allGames[0]);
                    else onNavigate('edu-games');
                }}
                className="bg-gradient-to-r from-amber-400 to-orange-500 p-6 rounded-[2.5rem] shadow-xl shadow-orange-200 dark:shadow-orange-950/20 flex items-center justify-between cursor-pointer active:scale-95 transition-all group overflow-hidden relative"
            >
                <div className="absolute -left-4 -bottom-4 opacity-20 group-hover:scale-110 transition-transform"><Gamepad2 className="w-32 h-32 text-white" /></div>
                <div className="relative z-10 text-right">
                    <h3 className="text-xl font-black text-white">منطقة الألعاب التعليمية</h3>
                    <p className="text-[10px] text-white/80 font-black mt-1">العب، تعلم، واكسب النجوم الآمنة! 🎮</p>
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

        {/* Subjects Grid */}
        <div className="mb-6 pb-10">
           <SectionTitle title="عالم المواد" icon={Book} />
           <div className="grid grid-cols-2 gap-4">
              {subjects.map((sub, idx) => {
                 const progress = calculateProgress(sub.id, sub.lessons);
                 return (
                 <div key={sub.id} onClick={() => sub.visibility==='soon'?setComingSoonItem(sub):onNavigate('course-syllabus', sub)} className={`p-6 rounded-[2.5rem] border-2 shadow-xl shadow-primary/5 flex flex-col items-center text-center group active:scale-95 transition-all relative overflow-hidden ${idx % 4 === 0 ? 'bg-blue-50 border-blue-100' : idx % 4 === 1 ? 'bg-pink-50 border-pink-100' : idx % 4 === 2 ? 'bg-purple-50 border-purple-100' : 'bg-orange-50 border-orange-100'}`}>
                    <div className={`w-16 h-16 rounded-3xl bg-white flex items-center justify-center mb-4 shadow-lg text-primary`}><BookOpen className="w-8 h-8" /></div>
                    <h3 className="font-black text-gray-800 text-sm leading-tight line-clamp-1">{sub.name}</h3>
                    
                    {/* Progress Bar */}
                    <div className="w-full mt-4 space-y-1">
                        <div className="flex justify-between text-[8px] font-black text-gray-400 px-1">
                            <span>{progress}%</span>
                            <span>مكتمل</span>
                        </div>
                        <div className="w-full h-1.5 bg-white/50 rounded-full overflow-hidden border border-white/20">
                            <div 
                                className={`h-full transition-all duration-1000 ${idx % 4 === 0 ? 'bg-blue-500' : idx % 4 === 1 ? 'bg-pink-500' : idx % 4 === 2 ? 'bg-purple-500' : 'bg-orange-500'}`} 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>

                    <p className="text-[8px] text-gray-400 font-black uppercase mt-2">{sub.code || 'مقرر'}</p>
                 </div>
                 );
              })}
           </div>
        </div>
      </div>

      {/* Modals & Screens */}
      {showExamsBasket && <ExamsBasketScreen allExams={allExams} onBack={() => setShowExamsBasket(false)} onNavigate={onNavigate} />}
      {showSmartLessons && <SmartLessonsScreen lessons={recentLessons} onBack={() => setShowSmartLessons(false)} onNavigate={onNavigate} />}
      {showDigitalBag && <DigitalBagScreen docs={allDocs} onBack={() => setShowDigitalBag(false)} onSelectFile={setSelectedFileDetails} />}
      {selectedFileDetails && <FileDetailsModal file={selectedFileDetails} onClose={() => setSelectedFileDetails(null)} userData={userData} />}
      
      {selectedSlotDetails && <SlotDetailsModal slot={selectedSlotDetails} onClose={() => setSelectedSlotDetails(null)} onAction={() => onNavigate('live-class')} weekDays={weekDays} getEndTime={getEndTime} />}
      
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

      {comingSoonItem && <ComingSoonModal item={comingSoonItem} onClose={() => setComingSoonItem(null)} />}
      
      {/* Secure Game Player Screen */}
      {activeGame && (
          <div className="fixed inset-0 z-[150] bg-black animate-fade-in flex flex-col">
              <div className="bg-gray-900/80 backdrop-blur-md p-4 flex items-center justify-between border-b border-white/10">
                  <button onClick={() => setActiveGame(null)} className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all">
                      <X className="w-6 h-6" />
                  </button>
                  <div className="text-right">
                      <h3 className="text-white font-black text-sm">{activeGame.title || activeGame.name}</h3>
                      <p className="text-[10px] text-gray-400 font-bold">منطقة الألعاب الآمنة (بدون إعلانات)</p>
                  </div>
                  <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center text-primary">
                      <Gamepad2 className="w-6 h-6" />
                  </div>
              </div>
              <div className="flex-1 relative bg-white">
                  <iframe 
                    src={activeGame.url} 
                    className="w-full h-full border-none"
                    title={activeGame.title}
                    /* Sandbox prevents ads and popups from external links */
                    sandbox="allow-scripts allow-same-origin allow-forms"
                    allow="autoplay; fullscreen; microphone; camera"
                  />
              </div>
              <div className="p-4 bg-gray-900 text-center">
                  <p className="text-[10px] text-gray-500 font-bold">يتم الآن تشغيل اللعبة في وضع المحاكاة الآمنة لمنع الإعلانات المزعجة.</p>
              </div>
          </div>
      )}
    </div>
  );
};

const SectionTitle = ({ title, icon: Icon }: any) => (
    <h2 className="text-sm font-black text-primary mb-4 flex items-center gap-2 px-1 uppercase tracking-tighter"><Icon className="w-4 h-4" />{title}</h2>
);

const ExamsBasketScreen = ({ allExams, onBack, onNavigate }: any) => (
    <div className="fixed inset-0 z-[110] bg-gray-50 dark:bg-gray-950 animate-slide-in-right overflow-y-auto no-scrollbar pb-24">
        <div className="bg-white dark:bg-gray-900 p-6 pt-12 sticky top-0 z-20 shadow-sm border-b flex items-center justify-between">
            <button onClick={onBack} className="p-2.5 bg-gray-100 rounded-xl"><ArrowRight className="w-5 h-5 rotate-180" /></button>
            <h2 className="text-xl font-black dark:text-white">سلة الاختبارات الذكية</h2>
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600"><ShoppingBasket className="w-7 h-7" /></div>
        </div>
        <div className="p-5 space-y-8">
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white p-4 rounded-[2rem] border text-center"><span className="block text-[8px] font-black text-gray-400">الإجمالي</span><span className="text-lg font-black text-indigo-600">{allExams.length}</span></div>
                <div className="bg-white p-4 rounded-[2rem] border text-center"><span className="block text-[8px] font-black text-gray-400">المميزة</span><span className="text-lg font-black text-yellow-500">{allExams.filter((e:any) => e.inBasket).length}</span></div>
                <div className="bg-white p-4 rounded-[2rem] border text-center"><span className="block text-[8px] font-black text-gray-400">جديد</span><span className="text-lg font-black text-emerald-500">{allExams.length}</span></div>
            </div>
            <div>
                <h3 className="text-sm font-black mb-4 flex items-center gap-2 dark:text-white"><Brain className="w-4 h-4 text-indigo-500" />اقتراحات المراجعة</h3>
                <div className="flex gap-4 overflow-x-auto no-scrollbar">
                    {allExams.filter((e:any) => e.inBasket).map((exam:any) => (
                        <div key={exam.id} onClick={() => onNavigate('quiz-page', exam)} className="min-w-[260px] bg-gradient-to-br from-indigo-600 to-blue-700 p-6 rounded-[2.5rem] text-white shadow-xl">
                            <span className="bg-white/20 px-3 py-1 rounded-full text-[9px] font-black mb-4 inline-block">{exam.subjectName}</span>
                            <h4 className="text-lg font-black mb-4 line-clamp-2">{exam.title}</h4>
                            <div className="flex gap-4 text-[10px] opacity-80"><Clock className="w-3 h-3" /> {exam.duration} دقيقة</div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="space-y-3">
                <h3 className="text-sm font-black mb-4 dark:text-white">جميع الاختبارات</h3>
                {allExams.map((exam:any) => (
                    <div key={exam.id} onClick={() => onNavigate('quiz-page', exam)} className="bg-white dark:bg-gray-900 p-4 rounded-[2rem] border flex justify-between items-center shadow-sm">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600"><FileQuestion className="w-6 h-6" /></div>
                            <div className="text-right"><h5 className="font-black text-sm dark:text-white">{exam.title}</h5><p className="text-[9px] text-gray-400">{exam.subjectName}</p></div>
                        </div>
                        <div className="text-indigo-600 font-black text-[10px]">+{exam.rewardStars || 10} ⭐️</div>
                    </div>
                ))}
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
                senderName: userData?.display_name || 'طالب',
                senderAvatar: userData?.user_photo || '',
                senderHandle: userData?.username || '',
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
        try {
            await navigator.share({ title: file.title, text: `اطلع على هذا الملف: ${file.title}`, url: file.url || window.location.href });
        } catch (err) {}
    };

    return (
        <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/60 backdrop-blur-md animate-fade-in" dir="rtl">
            <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type={reportConfig.type} targetName={reportConfig.name} />
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-[3rem] overflow-hidden shadow-2xl animate-slide-up relative flex flex-col max-h-[90vh]">
                <div className="shrink-0 h-48 bg-gray-100 relative overflow-hidden">
                    {file.image ? <img src={file.image} className="w-full h-full object-cover blur-sm opacity-50" /> : <div className="w-full h-full bg-green-600" />}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-24 h-32 bg-white rounded-xl shadow-2xl overflow-hidden border-2 border-white">
                            {file.image ? <img src={file.image} className="w-full h-full object-cover" /> : <FileText className="w-12 h-12 m-auto mt-10 text-gray-200" />}
                        </div>
                    </div>
                    <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/20 text-white rounded-full"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-6">
                    <div className="text-right">
                        <h3 className="text-xl font-black dark:text-white">{file.title}</h3>
                        <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase">{file.subjectName} • {file.authorName || 'مكتبة كلاس'}</p>
                    </div>

                    <div className="flex gap-2">
                        <button onClick={handleLike} className={`flex-1 p-3 rounded-2xl flex items-center justify-center gap-2 transition-all ${isLiked ? 'bg-primary text-white shadow-lg' : 'bg-gray-50 dark:bg-gray-800 text-gray-400'}`}>
                            <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                            <span className="text-xs font-black">{likesCount}</span>
                        </button>
                        <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl text-center"><span className="block text-[8px] text-gray-400 font-black uppercase">المشاهدات</span><span className="text-xs font-black dark:text-white">{file.views || 0} <Eye className="w-3 h-3 inline ml-1 text-blue-500" /></span></div>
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
                            {comments.length === 0 && <p className="text-center py-4 text-[9px] text-gray-400 font-bold">كن أول من يشارك برأيه حول هذا المستند! 🌟</p>}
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
                        <Download className="w-5 h-5" /> تحميل المستند الآن
                    </a>
                </div>
            </div>
        </div>
    );
};

const SlotDetailsModal = ({ slot, onClose, onAction, weekDays, getEndTime }: any) => (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-md">
        <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-slide-up">
            <div className={`h-32 flex items-center justify-center relative ${slot.status === 'live' ? 'bg-red-500' : 'bg-primary'}`}>
                <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-white/20 text-white rounded-full"><X className="w-5 h-5" /></button>
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-white border border-white/30"><Calendar className="w-8 h-8" /></div>
            </div>
            <div className="p-8 space-y-6 text-right">
                <h3 className="text-xl font-black dark:text-white">{slot.subject}</h3>
                <div className="flex justify-end gap-2 text-gray-400 font-bold text-xs"><p>{slot.teacher}</p><User className="w-4 h-4" /></div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-2xl text-center"><span className="block text-[8px] text-gray-400">البدء</span><span className="text-sm font-black">{slot.time}</span></div>
                    <div className="bg-gray-50 p-4 rounded-2xl text-center"><span className="block text-[8px] text-gray-400">الانتهاء</span><span className="text-sm font-black">{getEndTime(slot.time, slot.duration)}</span></div>
                </div>
                <button onClick={() => { if(slot.status==='live') onAction(); onClose(); }} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-sm">{slot.status === 'live' ? 'انضمام للحصة الآن' : 'حسناً'}</button>
            </div>
        </div>
    </div>
);

const ComingSoonModal = ({ item, onClose }: any) => (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md">
        <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] p-8 text-center animate-slide-up">
            <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center text-orange-500 mx-auto mb-6"><Clock className="w-10 h-10" /></div>
            <h3 className="text-xl font-black mb-3 dark:text-white">قريباً جداً! ✨</h3>
            <p className="text-[11px] text-gray-500 font-bold leading-relaxed mb-8">نعمل حالياً على تجهيز {item.name || item.title} لنقدم لك تجربة تعليمية مذهلة.</p>
            <button onClick={onClose} className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black text-sm shadow-xl shadow-orange-500/30">سأكون في الانتظار! 🚀</button>
        </div>
    </div>
);

export default IntermediateDashboard;
