
import React, { useState, useEffect, useRef } from 'react';
import { Target, Radio, PlayCircle, Calendar, Smile, Frown, BookOpen, FileQuestion, CheckSquare, Star, Clock, Crown, Award, Megaphone, FileText, Download, Link, ThumbsUp, AlertTriangle, AlertCircle, ChevronLeft, Library, User, PenTool, MessageCircle, Trophy, ClipboardList, Book, Palette, Gamepad2, Users, Layers, Zap, Video } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ref, onValue, query, orderByChild } from 'firebase/database';
import { db } from '../firebase';
import StorySection from './StorySection';
import StoryViewerPage from './StoryViewerPage';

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
  const [recentLessons, setRecentLessons] = useState<any[]>([]); // New state for lessons
  const [news, setNews] = useState<any[]>([]);
  const [behaviorStats, setBehaviorStats] = useState({ positive: 0, negative: 0, total: 0 });
  const [activeStoryView, setActiveStoryView] = useState<{list: any[], index: number} | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState('');
  
  // News Ticker Logic
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  // Real-time user customisation
  const [customFrame, setCustomFrame] = useState<string>('');
  const [userPoints, setUserPoints] = useState(0);

  const getTodayName = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };
  const todayDayName = getTodayName();
  const studentGrade = userData?.num_hub || '11';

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
        onValue(ref(db, `users/profiles/${userData.user_id}`), (snap) => {
            if (snap.exists()) {
                const data = snap.val();
                setCustomFrame(data.current_frame || '');
                setUserPoints(Number(data.point_user) || 0);
            }
        });
        onValue(ref(db, `education/school/primary/behavior_logs/${userData.user_id}`), (snap) => {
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
    }

    onValue(ref(db, `sch/levels/${studentGrade}`), (snap) => {
        if(snap.exists()) setClassName(snap.val().nm_ar);
    });

    onValue(ref(db, 'education/school/primary/news'), (snapshot) => {
        if (snapshot.exists()) {
            setNews(Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({ id: key, ...val })).sort((a, b) => b.date - a.date));
        }
    });

    onValue(ref(db, 'education/school/primary/mission'), (snapshot) => {
        if (snapshot.exists()) setMission(snapshot.val());
    });

    // -----------------------------------------------------------------------
    // UPDATED: Fetch Subjects, Lessons, Assignments, and Live Sessions
    // Path: sch/subjects/{num_hub}/
    // -----------------------------------------------------------------------
    onValue(ref(db, `sch/subjects/${studentGrade}`), (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            const subjectList: any[] = [];
            const allTasks: any[] = [];
            const allLive: any[] = [];
            const allLessons: any[] = []; // New array for lessons

            Object.entries(data).forEach(([key, val]: [string, any]) => {
                // Add parentId (num_hub) to subject data for navigation
                subjectList.push({ id: key, parentId: studentGrade, ...val });

                // Aggregate Lessons
                if (val.lessons) {
                    Object.entries(val.lessons).forEach(([lKey, lVal]: [string, any]) => {
                        allLessons.push({
                            id: lKey,
                            ...lVal,
                            subjectName: val.name || 'مادة',
                            subjectId: key,
                            type: 'lesson',
                            // Ensure image exists or use default
                            image: lVal.image || "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80" 
                        });
                    });
                }

                // Aggregate Assignments
                if (val.assignments) {
                    Object.entries(val.assignments).forEach(([aKey, aVal]: [string, any]) => {
                        allTasks.push({
                            id: aKey,
                            ...aVal,
                            subject: val.name || 'مادة',
                            subjectId: key,
                            type: 'assignment'
                        });
                    });
                }

                // Aggregate Live Sessions
                if (val.live) {
                    Object.entries(val.live).forEach(([lKey, lVal]: [string, any]) => {
                        allLive.push({
                            id: lKey,
                            ...lVal,
                            subject: val.name || 'مادة',
                            subjectId: key,
                            type: 'live'
                        });
                    });
                }
            });

            setSubjects(subjectList);
            setRecentLessons(allLessons.sort((a, b) => b.createdAt - a.createdAt)); // Sort by newest
            setTasks(allTasks.sort((a, b) => b.createdAt - a.createdAt));
            setLiveSessions(allLive.sort((a, b) => b.createdAt - a.createdAt));
        } else {
            setSubjects([]);
            setRecentLessons([]);
            setTasks([]);
            setLiveSessions([]);
        }
        setLoading(false);
    });

    onValue(ref(db, `education/school/primary/schedule/${studentGrade}/${todayDayName}`), (snapshot) => {
        if (snapshot.exists()) {
            setSchedule(Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({ id: key, ...val })).sort((a, b) => (a.time || '').localeCompare(b.time || '')));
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
    <div className="w-full max-w-md mx-auto pb-24 bg-[#FFFDF9] dark:bg-gray-950 min-h-screen animate-fade-in overflow-x-hidden" dir={dir}>
      {activeStoryView && (
          <StoryViewerPage 
            stories={activeStoryView.list} 
            startIndex={activeStoryView.index} 
            onBack={() => setActiveStoryView(null)} 
            onNavigate={onNavigate} 
            currentUser={userData}
          />
      )}

      {/* Luxury Ticker Section */}
      {news.length > 0 && (
          <div className="sticky top-0 z-[45] bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800 shadow-sm select-none">
              <div className="flex items-center gap-3 h-12 px-3">
                  <div className="bg-primary/10 text-primary p-2 rounded-xl shrink-0 animate-pulse border border-primary/20">
                      <Megaphone className="w-4 h-4" />
                  </div>
                  
                  {/* The Interactive Marquee Container */}
                  <div 
                    ref={scrollRef}
                    className="flex-1 overflow-x-auto no-scrollbar cursor-grab active:cursor-grabbing flex items-center whitespace-nowrap"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                    onTouchStart={() => setIsDragging(true)}
                    onTouchEnd={() => setIsDragging(false)}
                  >
                      <div className="flex items-center">
                          {/* Original Items */}
                          {news.map((item) => (
                              <div key={item.id} className="flex items-center gap-4 mx-4">
                                  <span className="text-[11px] font-black text-gray-700 dark:text-gray-200 tracking-tight">
                                      {processPlaceholder(item.text)}
                                  </span>
                                  <Star className="w-2.5 h-2.5 text-yellow-400 fill-current opacity-40" />
                              </div>
                          ))}
                          {/* Duplicated Items for smooth loop */}
                          {news.map((item) => (
                              <div key={`${item.id}-dup`} className="flex items-center gap-4 mx-4">
                                  <span className="text-[11px] font-black text-gray-700 dark:text-gray-200 tracking-tight">
                                      {processPlaceholder(item.text)}
                                  </span>
                                  <Star className="w-2.5 h-2.5 text-yellow-400 fill-current opacity-40" />
                              </div>
                          ))}
                      </div>
                  </div>
                  
                  <div className="w-10 h-full flex items-center justify-center bg-gradient-to-l from-white dark:from-gray-900 to-transparent absolute left-0 z-10">
                     <ChevronLeft className="w-4 h-4 text-gray-300 opacity-50" />
                  </div>
              </div>
          </div>
      )}

      <div className="px-4 pt-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-3 items-center">
              <div className={`w-14 h-14 rounded-full p-0.5 bg-white ${getFrameStyle(customFrame)} shadow-lg`}>
                  <img src={userData?.user_photo} className="w-full h-full rounded-full object-cover" alt="Profile" />
              </div>
              <div>
                  <h1 className="text-lg font-black text-gray-800 dark:text-white">أهلاً، {userData?.display_name?.split(' ')[0]}!</h1>
                  <span className="text-[10px] font-bold text-gray-400 bg-white dark:bg-gray-900 px-2 py-0.5 rounded-lg border border-gray-100 dark:border-gray-700">{className}</span>
              </div>
          </div>
          <button onClick={() => onNavigate('rewards-store')} className="bg-yellow-400 text-white px-3 py-1.5 rounded-full font-black text-xs shadow-md border-2 border-white flex items-center gap-1 active:scale-90 transition-transform">
              <Star className="w-4 h-4 fill-white" />
              <span>{userPoints.toLocaleString()}</span>
          </button>
        </div>

        {/* Stories Section */}
        <div className="mb-8 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 p-1 px-3 shadow-sm">
            <StorySection currentUser={userData} onCreateStory={() => onNavigate('create-story')} onViewStory={(list, index) => setActiveStoryView({ list, index })} />
        </div>

        {/* New Lessons Section (Horizontal Scroll) */}
        {recentLessons.length > 0 && (
            <div className="mb-8">
                <SectionTitle title="دروس جديدة" icon={Video} />
                <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4">
                    {recentLessons.map((lesson) => (
                        <div 
                            key={lesson.id} 
                            onClick={() => onNavigate('lecture-view', lesson)}
                            className="min-w-[160px] bg-white dark:bg-gray-900 rounded-[1.5rem] border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden cursor-pointer active:scale-95 transition-all group hover:border-primary/30"
                        >
                            <div className="h-24 w-full relative">
                                <img 
                                    src={lesson.image} 
                                    alt={lesson.title} 
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                                />
                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                    <div className="w-8 h-8 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center text-white">
                                        <PlayCircle className="w-5 h-5 fill-white/20" />
                                    </div>
                                </div>
                                <div className="absolute top-2 right-2 bg-primary text-white text-[8px] font-black px-2 py-0.5 rounded-full shadow-sm">
                                    جديد
                                </div>
                            </div>
                            <div className="p-3 text-right">
                                <h3 className="text-xs font-black text-gray-800 dark:text-white line-clamp-1 mb-1">{lesson.title}</h3>
                                <p className="text-[9px] text-gray-400 font-bold">{lesson.subjectName}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- 1. قسم المحتوى (Academic Content) --- */}
        <SectionTitle title="المحتوى الدراسي" icon={Layers} />
        <div className="grid grid-cols-4 gap-2 mb-8">
            {[
              { id: 'my-courses', label: 'دروسي', icon: BookOpen, color: 'bg-blue-50 text-blue-500' },
              { id: 'calendar', label: 'جدولي', icon: Calendar, color: 'bg-green-50 text-green-500' },
              { id: 'quiz-page', label: 'اختباراتي', icon: FileQuestion, color: 'bg-purple-50 text-purple-500' },
              { id: 'live-class', label: 'بث مباشر', icon: Radio, color: 'bg-red-50 text-red-500' }
            ].map(item => (
                <button key={item.id} onClick={() => onNavigate(item.id)} className="flex flex-col items-center gap-1.5 group">
                    <div className={`w-14 h-14 rounded-2xl ${item.color} flex items-center justify-center shadow-sm group-active:scale-90 transition-all border border-transparent hover:border-current/20`}>
                        <item.icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black text-gray-600 dark:text-gray-400">{item.label}</span>
                </button>
            ))}
        </div>

        {/* --- 2. قسم الطالب (The Student) --- */}
        <SectionTitle title="أنا والبطل" icon={User} />
        <div className="grid grid-cols-2 gap-3 mb-8">
           <ActionCard title="إنجازاتي" sub="الدرجات والشهادات" icon={Trophy} color="bg-yellow-50 text-yellow-500" onClick={() => onNavigate('grades')} />
           <ActionCard title="نجومي ونقاطي" sub={`${behaviorStats.positive} نجمة متألقة`} icon={Star} color="bg-orange-50 text-orange-500" onClick={() => onNavigate('rewards-store')} />
           
           <div className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500 mb-2">
                 <Calendar className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-gray-800 dark:text-white">حضوري اليوم</span>
              <div className="flex items-center gap-1.5 mt-1">
                 {behaviorStats.negative > behaviorStats.positive ? (
                    <><Frown className="w-4 h-4 text-red-500" /><span className="text-[9px] text-red-400 font-bold">تحسن للأفضل!</span></>
                 ) : (
                    <><Smile className="w-4 h-4 text-green-500" /><span className="text-[9px] text-green-400 font-bold">بطل ملتزم</span></>
                 )}
              </div>
           </div>

           <ActionCard title="واجباتي اليوم" sub="المهام المطلوبة اليوم" icon={ClipboardList} color="bg-green-50 text-primary" onClick={() => onNavigate('my-courses')} badge={tasks.length > 0 ? tasks.length : null} />
        </div>

        {/* --- 3. قسم المقررات (The Courses) --- */}
        <SectionTitle title="حقيبتي الرقمية" icon={Library} />
        <div className="grid grid-cols-2 gap-3 mb-8">
           <ActionCard title="كتبي" sub="نسخ الكتب PDF" icon={Book} color="bg-indigo-50 text-indigo-500" onClick={() => onNavigate('docs')} />
           <ActionCard title="أوراق العمل" sub="تلوين وتمارين" icon={Palette} color="bg-pink-50 text-pink-500" onClick={() => onNavigate('docs')} />
           <ActionCard title="معلم المادة" sub="تواصل مباشر" icon={Users} color="bg-teal-50 text-teal-500" onClick={() => onNavigate('chat')} />
           <ActionCard title="ألعاب تعليمية" sub="تعلم باللعب" icon={Gamepad2} color="bg-amber-50 text-amber-600" onClick={() => onNavigate('edu-games')} />
        </div>

        {/* 4. Live Sessions from Database */}
        {liveSessions.length > 0 && (
            <div className="mb-8 animate-scale-in">
              {liveSessions.map(session => (
                  <div key={session.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border-b-4 border-r-4 border-red-500/20 dark:border-red-900 shadow-sm flex items-center justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-black text-gray-800 dark:text-white text-sm">{session.title}</h3>
                            <span className="bg-red-50 text-red-600 text-[8px] px-2 py-0.5 rounded font-black animate-pulse">مباشر</span>
                        </div>
                        <p className="text-[10px] text-gray-400 font-black">{session.subjectName}</p>
                      </div>
                      <button onClick={() => onNavigate('live-class')} className="bg-red-500 text-white px-6 py-2 rounded-2xl font-black text-xs shadow-lg shadow-red-500/20 active:scale-95 transition-all">انضمام</button>
                  </div>
              ))}
            </div>
        )}

        {/* Schedule Grid */}
        <div className="mb-8">
           <h2 className="text-sm font-black text-gray-800 dark:text-white mb-4 px-1">حصصي اليوم</h2>
           <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {schedule.length > 0 ? schedule.map(slot => (
                  <div key={slot.id} className="min-w-[160px] p-4 rounded-[2rem] bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700 shadow-sm">
                      <span className="text-[9px] font-black text-gray-400 bg-gray-50 dark:bg-gray-800 px-2 py-0.5 rounded-lg">{slot.time}</span>
                      <h4 className="font-black text-gray-800 dark:text-white text-xs mt-2">{slot.subject}</h4>
                      <p className="text-[9px] text-primary font-bold mt-1">{slot.teacher}</p>
                  </div>
              )) : (
                <div className="text-center w-full py-6 text-gray-400 text-[10px] font-bold border-2 border-dashed rounded-[2rem]">لا توجد حصص في الجدول</div>
              )}
           </div>
        </div>

        {/* Subjects list from Database */}
        <div className="mb-6 pb-10">
           <h2 className="text-sm font-black text-gray-800 dark:text-white mb-4 px-1">موادي الدراسية</h2>
           <div className="grid grid-cols-2 gap-4">
              {subjects.map(sub => (
                 <div key={sub.id} onClick={() => onNavigate('course-syllabus', sub)} className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center text-center group active:scale-95 transition-all">
                    <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-white transition-colors">
                       <BookOpen className="w-7 h-7" />
                    </div>
                    <h3 className="font-black text-gray-800 dark:text-white text-xs">{sub.name}</h3>
                    <p className="text-[8px] text-gray-400 font-bold mt-1 uppercase tracking-widest">{sub.code || 'مقرر'}</p>
                 </div>
              ))}
              {subjects.length === 0 && !loading && (
                  <div className="col-span-2 text-center py-10 text-gray-400 text-xs font-bold">لا توجد مواد مضافة لهذا الفصل</div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default PrimaryDashboard;
