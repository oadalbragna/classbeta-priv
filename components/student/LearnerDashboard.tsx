
import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, Bell, Zap, BookOpen, Code, Languages, Palette, Smartphone, 
  Globe, Layout, ChevronRight, Filter, ArrowRight, Layers, Loader2, 
  Monitor, Cpu, ChevronLeft, Terminal, Briefcase, Camera, PenTool, 
  Activity, DollarSign, PlayCircle, Lock, Award, CheckCircle2,
  GraduationCap, Signal, User, LayoutGrid, FileText, ArrowLeft, Clock, Megaphone, Star, Trophy, ExternalLink, X, Sparkles, Wand2
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, get } from 'firebase/database';
import { db } from '../../firebase';
import GlobalSearchOverlay from '../shared/GlobalSearchOverlay';

interface LearnerDashboardProps {
  onNavigate: (page: string, data?: any) => void;
  userData: any;
}

// 1. Smart Icon Mapper
const getIcon = (iconName: string | undefined) => {
  const name = iconName?.toLowerCase().trim() || '';
  
  const map: Record<string, any> = {
    'code': Code, 'programming': Terminal, 'java': CoffeeIcon, 'python': FileText, 'js': FileText,
    'language': Languages, 'languages': Languages, 'speak': MessageBubbleIcon, 'en': Languages, 'english': Languages,
    'design': Palette, 'art': PenTool, 'ui': Layout, 'ux': Layout,
    'business': Briefcase, 'marketing': Globe, 'money': DollarSign,
    'science': Activity, 'math': CalculatorIcon,
    'zap': Zap, 'start': PlayCircle
  };

  // Fuzzy matching or direct return
  if (map[name]) return map[name];
  if (name.includes('mobile') || name.includes('app')) return Smartphone;
  if (name.includes('web')) return Globe;
  if (name.includes('data')) return DatabaseIcon;
  if (name.includes('java')) return CoffeeIcon; // Catch 'javaqwq' etc
  
  return Layers; // Default
};

// Custom Icons for mapping placeholders
const CoffeeIcon = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" x2="6" y1="1" y2="4"/><line x1="10" x2="10" y1="1" y2="4"/><line x1="14" x2="14" y1="1" y2="4"/></svg>;
const MessageBubbleIcon = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
const CalculatorIcon = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>;
const DatabaseIcon = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>;

const HeroSlider = ({ slides, onNavigate }: { slides: any[], onNavigate: (p: string, d?: any) => void }) => {
    const [current, setCurrent] = useState(0);
    const intervalRef = useRef<any>(null);

    useEffect(() => {
        if (slides.length <= 1) return;
        intervalRef.current = setInterval(() => {
            setCurrent(curr => (curr + 1) % slides.length);
        }, 5000);
        return () => clearInterval(intervalRef.current);
    }, [slides.length]);

    const handleAction = (slide: any) => {
        if (slide.linkType === 'external') {
            window.open(slide.link, '_blank');
        } else {
            onNavigate(slide.link || 'course-market');
        }
    };

    if (slides.length === 0) return null;

    return (
        <div className="relative h-48 w-full rounded-[2rem] overflow-hidden shadow-xl mb-8 group">
            {slides.map((slide, index) => (
                <div 
                    key={slide.id}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === current ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                >
                    <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-r from-gray-900 to-transparent opacity-80"></div>
                    <div className="absolute inset-0 p-6 flex flex-col justify-center items-start text-white">
                        <div className="bg-white/10 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 mb-2">
                             <span className="text-[10px] font-bold tracking-wider">{slide.subtitle || 'مميز'}</span>
                        </div>
                        <h2 className="text-2xl font-black mb-4 leading-tight max-w-[70%]">{slide.title}</h2>
                        <button 
                            onClick={() => handleAction(slide)}
                            className="bg-white text-gray-900 px-5 py-2 rounded-xl font-black text-xs shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                        >
                            {slide.buttonText || 'اكتشف المزيد'}
                            {slide.linkType === 'external' ? <ExternalLink className="w-3 h-3" /> : <ArrowLeft className="w-3 h-3" />}
                        </button>
                    </div>
                </div>
            ))}
            
            {/* Indicators */}
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 z-20">
                {slides.map((_, idx) => (
                    <button 
                        key={idx} 
                        onClick={() => setCurrent(idx)}
                        className={`h-1.5 rounded-full transition-all ${idx === current ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`} 
                    />
                ))}
            </div>
        </div>
    );
};

const LearnerDashboard: React.FC<LearnerDashboardProps> = ({ onNavigate, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  
  // Data State
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<any>(null);
  const [selectedTrack, setSelectedTrack] = useState<any>(null);
  
  // Config & News
  const [config, setConfig] = useState<{welcomeMessage?: string, welcomeImage?: string}>({});
  const [news, setNews] = useState<any[]>([]);
  const [slides, setSlides] = useState<any[]>([]);
  const [showSearch, setShowSearch] = useState(false);

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [comingSoonItem, setComingSoonItem] = useState<any>(null);

  // Helper to parse dynamic tags in news
  const parseNewsText = (text: string) => {
      if (!text) return "";
      return text
        .replace(/{first_name}/g, userData?.first_name || 'يا بطل')
        .replace(/{last_name}/g, userData?.last_name || '')
        .replace(/{display_name}/g, userData?.display_name || 'صديقنا');
  };

  // Fetch Data
  useEffect(() => {
      setLoading(true);
      
      // Fetch Config (from /home)
      get(ref(db, 'edu/learner/home/config')).then(snap => {
          if (snap.exists()) setConfig(snap.val());
      });

      // Fetch News (from /home)
      onValue(ref(db, 'edu/learner/home/news'), snap => {
          if (snap.exists()) {
             setNews(Object.values(snap.val()).filter((n:any) => n.active));
          }
      });

      // Fetch Slider (from /home)
      onValue(ref(db, 'edu/learner/home/slider'), snap => {
          if (snap.exists()) {
              setSlides(Object.values(snap.val()));
          }
      });

      // Fetch Categories (from /hub)
      const learnerRef = ref(db, 'edu/learner/hub');
      const unsubscribe = onValue(learnerRef, (snapshot) => {
          if (snapshot.exists()) {
              const data = snapshot.val();
              // Transform nested object to array, ignoring config/news/slider nodes - NO LONGER NEEDED TO FILTER as they are in 'home' now, but 'hub' only contains categories.
              const isAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
              
              // التحقق من صلاحية الظهور
              const isVisible = (item: any) => {
                  if (isAdmin) return item.visibility !== 'hidden'; 
                  const v = item.visibility || 'public';
                  return v === 'public' || v === 'soon' || v === 'coming_soon';
              };

              const list = Object.entries(data)
                .map(([catKey, catVal]: [string, any]) => ({
                  id: catKey,
                  ...catVal,
                  tracks: catVal.tracks ? Object.entries(catVal.tracks)
                    .map(([trackKey, trackVal]: [string, any]) => ({
                      id: trackKey,
                      ...trackVal,
                      courses: trackVal.subjects ? Object.entries(trackVal.subjects).map(([courseKey, courseVal]: [string, any]) => ({
                          id: courseKey,
                          ...courseVal
                      })) : []
                    }))
                    .filter(([_, t]: any) => isVisible(t)) // فلترة المسارات
                    .map(([_, t]) => t)
                  : []
                }))
                .filter(cat => isVisible(cat)); // فلترة المجالات
              
              setCategories(list);
              if (list.length > 0 && !activeCategory) {
                  setActiveCategory(list[0]);
              }
          } else {
              setCategories([]);
          }
          setLoading(false);
      });
      return () => unsubscribe();
  }, []);

  const handleTrackSelect = (track: any) => {
      if (track.visibility === 'soon' || track.visibility === 'coming_soon') {
          setComingSoonItem({ title: track.title, type: 'مسار' });
          return;
      }
      setSelectedTrack(track);
  };

  const handleCategorySelect = (cat: any) => {
      if (cat.visibility === 'soon' || cat.visibility === 'coming_soon') {
          setComingSoonItem({ title: cat.label, type: 'مجال' });
          return;
      }
      setActiveCategory(cat);
  };

  const handleCourseSelect = (course: any) => {
      onNavigate('course-syllabus', {
          id: course.id,
          name: course.name,
          code: course.code,
          description: course.description,
          type: 'learner',
          categoryId: activeCategory.id,
          trackId: selectedTrack.id,
          image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80"
      });
  };

  // Filter Logic
  const displayTracks = activeCategory ? activeCategory.tracks.filter((t: any) => 
    t.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    t.description?.toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];

  // --- Render: Track Detail View (Courses List) ---
  if (selectedTrack) {
      const TrackIcon = getIcon(selectedTrack.icon);
      
      return (
          <div className="w-full max-w-md mx-auto min-h-screen bg-gray-50 dark:bg-gray-950 p-4 animate-slide-in-right pb-24">
              {/* Navigation Header */}
              <div className="flex items-center justify-between mb-6 pt-2">
                <button onClick={() => setSelectedTrack(null)} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-500 hover:text-primary transition-all active:scale-95">
                    {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
                </button>
                <div className="text-right">
                    <span className="text-[10px] text-primary font-black uppercase tracking-widest">{activeCategory.label}</span>
                    <h2 className="text-lg font-black text-gray-800 dark:text-white truncate max-w-[200px]">{selectedTrack.title}</h2>
                </div>
              </div>
              
              {/* Track Hero Card */}
              <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white mb-8 relative overflow-hidden shadow-2xl">
                  <div className="relative z-10 flex flex-col items-center text-center">
                      <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center mb-4 backdrop-blur-md shadow-inner border border-white/5">
                          <TrackIcon className="w-10 h-10 text-white" />
                      </div>
                      <h2 className="text-2xl font-black mb-2 leading-tight">{selectedTrack.title}</h2>
                      <p className="text-xs text-gray-300 font-medium leading-relaxed max-w-[90%] mb-4">
                          {selectedTrack.description || 'مسار تعليمي متكامل لتطوير مهاراتك'}
                      </p>
                      
                      <div className="flex gap-2">
                          <span className="bg-white/20 px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5 backdrop-blur-sm">
                              <BookOpen className="w-3.5 h-3.5" /> 
                              {selectedTrack.courses.length} مواد
                          </span>
                          <span className="bg-green-500/20 text-green-300 px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5 backdrop-blur-sm border border-green-500/30">
                              <Signal className="w-3.5 h-3.5" /> 
                              مستوى متوسط
                          </span>
                      </div>
                  </div>
                  {/* Decorative */}
                  <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                  <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl"></div>
              </div>

              {/* Courses List */}
              <div className="space-y-4">
                  <div className="flex justify-between items-end px-2 mb-2">
                      <h3 className="font-black text-gray-800 dark:text-white text-sm">المواد التعليمية</h3>
                      <span className="text-[10px] text-gray-400 font-bold">{selectedTrack.courses.length} متاح</span>
                  </div>

                  {selectedTrack.courses.length > 0 ? (
                      selectedTrack.courses
                        .filter((c: any) => c.status === 'published')
                        .map((course: any, idx: number) => {
                        const unitsCount = course.structure?.units ? Object.keys(course.structure.units).length : 0;
                        const projectsCount = course.projects ? Object.keys(course.projects).length : 0;
                        const hasCert = course.settings?.certificate_enabled;
                        const isFeatured = course.settings?.is_featured;
                        
                        return (
                            <button 
                                key={course.id} 
                                onClick={() => handleCourseSelect(course)}
                                className="w-full bg-white dark:bg-gray-800 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col gap-4 group active:scale-[0.98] transition-all hover:border-primary/30 relative overflow-hidden"
                            >
                                {isFeatured && <div className="absolute top-0 left-0 bg-yellow-400 text-white text-[7px] font-black px-2 py-0.5 rounded-br-xl shadow-sm z-10 animate-pulse">موصى به</div>}
                                <div className="flex justify-between items-start w-full">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors shadow-sm ${idx === 0 ? 'bg-primary/10 text-primary' : 'bg-gray-50 dark:bg-gray-700 text-gray-400'}`}>
                                        {idx === 0 ? <PlayCircle className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                                    </div>
                                    <div className="text-right flex-1 mr-4">
                                        <div className="flex justify-end gap-2 mb-1">
                                            {hasCert && <span className="text-[8px] bg-yellow-50 text-yellow-600 px-1.5 py-0.5 rounded font-black border border-yellow-100">شهادة</span>}
                                            <span className="text-[8px] bg-purple-50 text-purple-600 px-2 py-0.5 rounded font-black border border-purple-100 uppercase">{course.difficulty || 'مبتدئ'}</span>
                                            <span className="text-[8px] bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 px-2 py-0.5 rounded font-bold">{course.code || 'LEARN'}</span>
                                        </div>
                                        <h4 className="font-black text-gray-800 dark:text-white text-sm leading-tight">{course.name}</h4>
                                        <p className="text-[10px] text-gray-400 mt-1 line-clamp-1">{course.description || 'محتوى تعليمي شامل'}</p>
                                    </div>
                                </div>
                                
                                <div className="w-full h-px bg-gray-50 dark:bg-gray-700"></div>
                                
                                <div className="flex justify-between items-center w-full text-[10px] text-gray-400 font-bold px-1">
                                    <div className="flex gap-3">
                                        <span className="flex items-center gap-1"><Layers className="w-3 h-3" /> {unitsCount} وحدات</span>
                                        {projectsCount > 0 && <span className="flex items-center gap-1 text-blue-500"><Briefcase className="w-3 h-3" /> {projectsCount} مشاريع</span>}
                                    </div>
                                    {course.team && Object.values(course.team).length > 0 ? (
                                        <div className="flex items-center -space-x-2 flex-row-reverse">
                                            {Object.values(course.team).slice(0, 3).map((m: any, i) => (
                                                <img key={i} src={m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.id}`} className="w-5 h-5 rounded-full border-2 border-white dark:border-gray-800 object-cover" title={m.name} />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1.5 pl-1">
                                            <div className="w-4 h-4 rounded-full bg-gray-200 overflow-hidden"><User className="w-full h-full p-0.5 text-gray-500" /></div>
                                            <span>أكاديمية كلاس</span>
                                        </div>
                                    )}
                                </div>
                            </button>
                        );
                      })
                  ) : (
                      <div className="text-center py-20 text-gray-400 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-700">
                          <LayoutGrid className="w-12 h-12 mx-auto mb-3 opacity-20" />
                          <p className="text-xs font-bold">لا توجد كورسات مضافة بعد.</p>
                      </div>
                  )}
              </div>
          </div>
      );
  }

  const isPending = userData?.private_school_data?.registration_status === 'pending_approval';

  // --- Render: Main Dashboard (Categories & Tracks) ---
  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in" dir={dir}>
      
      {/* Pending Status Banner */}
      {isPending && (
        <div className="mb-6 bg-orange-50 dark:bg-orange-900/20 border-2 border-dashed border-orange-200 dark:border-orange-800 p-5 rounded-[2.5rem] flex items-start gap-4 animate-pulse">
           <div className="bg-orange-100 dark:bg-orange-800 p-2.5 rounded-2xl text-orange-600 dark:text-orange-400">
              <Clock className="w-5 h-5" />
           </div>
           <div>
              <h3 className="text-sm font-black text-orange-800 dark:text-orange-200 mb-1">طلبك قيد المراجعة</h3>
              <p className="text-[10px] text-orange-600 dark:text-orange-400 font-bold leading-relaxed">
                 حسابك بانتظار تفعيل إدارة المدرسة. ستتمكن من الوصول لكامل المحتوى فور الموافقة على طلبك.
              </p>
           </div>
        </div>
      )}

      {/* 1. Header Profile */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl p-0.5 shadow-lg">
               <div className="w-full h-full bg-white dark:bg-gray-800 rounded-[14px] overflow-hidden">
                   <img 
                     src={userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=Learner"} 
                     className="w-full h-full object-cover" 
                     alt="Profile" 
                   />
               </div>
            </div>
            <div className="absolute -bottom-1 -right-1 bg-yellow-400 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md border border-white shadow-sm flex items-center gap-1">
               <Zap className="w-3 h-3 fill-current" />
               <span>FREE</span>
            </div>
          </div>
          <div>
            <h1 className="text-lg font-black text-gray-800 dark:text-white">مرحباً، {userData?.display_name?.split(' ')[0] || 'مبدع'}! 👋</h1>
            <p className="text-xs text-gray-400 font-bold mt-1">طوّر مهاراتك اليوم</p>
          </div>
        </div>
        
        <button onClick={() => onNavigate('notifications')} className="w-10 h-10 bg-white dark:bg-gray-800 rounded-2xl flex items-center justify-center text-gray-400 hover:text-blue-500 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
            <Bell className="w-5 h-5" />
        </button>
      </div>

      {/* 2. Welcome Slider & News Ticker */}
      <div className="mb-8 space-y-4">
          
          {/* Dynamic Image Slider */}
          {slides.length > 0 ? (
             <HeroSlider slides={slides} onNavigate={onNavigate} />
          ) : config.welcomeMessage ? (
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-5 rounded-[2rem] shadow-xl relative overflow-hidden">
                <div className="relative z-10 flex items-center justify-between">
                    <div className="flex-1 pl-4">
                        <span className="text-[9px] bg-white/20 px-2 py-0.5 rounded text-white/90 font-bold mb-2 inline-block backdrop-blur-sm">أهلاً بك في منصة التعلم</span>
                        <p className="text-sm font-bold leading-relaxed opacity-90">{config.welcomeMessage}</p>
                    </div>
                    {config.welcomeImage && (
                        <div className="w-16 h-16 rounded-2xl bg-white/10 overflow-hidden border-2 border-white/20 shadow-lg shrink-0 transform rotate-3">
                            <img src={config.welcomeImage} className="w-full h-full object-cover" alt="Welcome" />
                        </div>
                    )}
                </div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
            </div>
          ) : null}

          {/* Dynamic News Ticker */}
          {news.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-3 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-3 overflow-hidden">
                  <div className="bg-red-500/10 p-2 rounded-xl text-red-500 shrink-0"><Megaphone className="w-4 h-4 animate-pulse" /></div>
                  <div className="flex-1 overflow-hidden relative h-5">
                      <div className="absolute w-full animate-marquee whitespace-nowrap">
                          {news.map((n, i) => (
                              <span key={i} className="text-xs font-bold text-gray-700 dark:text-gray-300 mx-4 inline-block">• {parseNewsText(n.text)}</span>
                          ))}
                      </div>
                  </div>
              </div>
          )}
      </div>

      {/* 3. Search Bar (Global) */}
      <div className="relative mb-6 group">
         <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-indigo-500/20 rounded-2xl blur opacity-25 group-hover:opacity-50 transition-all"></div>
         <button 
           onClick={() => setShowSearch(true)}
           className="w-full h-14 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-[1.5rem] px-5 flex items-center justify-between group active:scale-[0.98] transition-all relative z-10 shadow-sm"
         >
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
               <Search className="w-5 h-5" />
             </div>
             <span className="text-xs font-black text-gray-400">ابحث عن مهارة، مسار، أو مادة...</span>
           </div>
           <div className="px-2 py-1 bg-gray-50 dark:bg-gray-900 rounded-lg text-[8px] font-black text-gray-400 tracking-widest">GLOBAL</div>
         </button>
      </div>

      {loading ? (
          <div className="flex flex-col items-center justify-center py-20 opacity-50">
              <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
              <p className="text-xs font-bold text-gray-400">جاري تحميل المسارات...</p>
          </div>
      ) : (
          <>
            {/* 4. Categories Tabs */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 px-1 pb-1">
                {categories.map(cat => {
                    const CatIcon = getIcon(cat.icon);
                    const isActive = activeCategory?.id === cat.id;
                    const isSoon = cat.visibility === 'coming_soon';
                    return (
                        <button 
                            key={cat.id}
                            onClick={() => handleCategorySelect(cat)}
                            className={`px-5 py-3 rounded-[1.2rem] text-[11px] font-black whitespace-nowrap transition-all flex items-center gap-2 border shadow-sm ${isActive ? 'bg-gray-900 text-white border-gray-900 scale-105' : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-100 dark:border-gray-700 hover:bg-gray-50'} ${isSoon ? 'opacity-70 grayscale-[0.5]' : ''}`}
                        >
                            <CatIcon className="w-4 h-4" />
                            <span>{cat.label}</span>
                            {isSoon && <span className="text-[7px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">قريباً</span>}
                        </button>
                    );
                })}
            </div>

            {/* 5. Tracks List */}
            <div className="space-y-4 mb-10">
                <div className="flex justify-between items-center px-2">
                    <h3 className="font-black text-gray-800 dark:text-white text-sm flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        المسارات المتاحة
                    </h3>
                    <span className="text-[10px] text-gray-400 font-bold bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-lg">{displayTracks.length} مسار</span>
                </div>

                {displayTracks.length > 0 ? (
                    displayTracks.map((track: any) => {
                        const TrackIcon = getIcon(track.icon);
                        return (
                            <div 
                                key={track.id}
                                onClick={() => handleTrackSelect(track)}
                                className="bg-white dark:bg-gray-800 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-primary to-green-400 group-hover:w-2 transition-all"></div>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 rounded-[1.2rem] bg-gray-50 dark:bg-gray-900 flex items-center justify-center text-gray-400 group-hover:text-primary group-hover:bg-primary/10 transition-colors shadow-inner">
                                            <TrackIcon className="w-8 h-8" strokeWidth={1.5} />
                                        </div>
                                        <div>
                                            <h4 className="font-black text-gray-800 dark:text-white text-sm mb-1">{track.title}</h4>
                                            <p className="text-[10px] text-gray-400 font-medium line-clamp-1">{track.description}</p>
                                            <div className="flex items-center gap-2 mt-2">
                                                <span className="text-[9px] bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-2 py-0.5 rounded font-bold border border-blue-100 dark:border-blue-800">{track.courses.length} كورس</span>
                                                <span className="text-[9px] text-gray-400 font-bold flex items-center gap-1"><Clock className="w-3 h-3" /> تعلم ذاتي</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-8 h-8 rounded-full border-2 border-gray-100 dark:border-gray-700 flex items-center justify-center group-hover:border-primary group-hover:text-primary transition-colors text-gray-300">
                                        {dir === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-700">
                        <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p className="text-xs font-bold text-gray-400">عذراً، لم نجد مسارات مطابقة لبحثك</p>
                        <button onClick={() => setSearchQuery('')} className="mt-4 text-primary text-xs font-black hover:underline">عرض الكل</button>
                    </div>
                )}
            </div>

            {/* 6. Community / Leaderboard Snippet */}
            <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-[2.5rem] p-6 text-white relative overflow-hidden shadow-xl mb-6">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                <div className="flex justify-between items-center mb-4 relative z-10">
                    <div>
                        <h3 className="font-black text-sm mb-1">المتفاعلون 🚀</h3>
                        <p className="text-[10px] text-white/60">أبطال التعلم الذاتي لهذا الأسبوع</p>
                    </div>
                    <Trophy className="w-6 h-6 text-yellow-400 fill-yellow-400 animate-pulse" />
                </div>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="flex flex-col items-center min-w-[60px]">
                            <div className="w-12 h-12 rounded-full border-2 border-white/20 bg-white/10 flex items-center justify-center mb-1">
                                <User className="w-6 h-6 text-white/50" />
                            </div>
                            <span className="text-[9px] font-bold">طالب {i}</span>
                        </div>
                    ))}
                </div>
            </div>

          </>
      )}

      {/* Coming Soon distinguished message */}
      {comingSoonItem && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md animate-fade-in">
              <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-slide-up relative">
                  <div className="h-32 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center relative">
                      <div className="absolute top-4 right-4">
                          <button onClick={() => setComingSoonItem(null)} className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-full backdrop-blur-md transition-all">
                              <X className="w-5 h-5" />
                          </button>
                      </div>
                      <div className="w-20 h-20 bg-white/20 rounded-3xl backdrop-blur-md flex items-center justify-center text-white animate-bounce shadow-xl border border-white/30">
                          <Clock className="w-10 h-10" />
                      </div>
                      <Sparkles className="absolute left-10 top-10 w-6 h-6 text-yellow-200 animate-pulse" />
                      <Wand2 className="absolute right-10 bottom-6 w-8 h-8 text-indigo-200 opacity-50 rotate-12" />
                  </div>
                  
                  <div className="p-8 text-center">
                      <h3 className="text-xl font-black text-gray-800 dark:text-white mb-3">هذا ال{comingSoonItem.type} سيتوفر قريباً!</h3>
                      <p className="text-[11px] text-gray-500 font-bold leading-relaxed">
                          نحن نعمل جاهدين على تجهيز {comingSoonItem.title} لنقدم لك تجربة تعليمية مذهلة. <br />
                          ترقب الإطلاق قريباً في كلاس! 🚀✨
                      </p>
                      
                      <button 
                        onClick={() => setComingSoonItem(null)}
                        className="w-full mt-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-indigo-500/30 active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                          سأكون في الانتظار! 🎓
                      </button>
                  </div>
              </div>
          </div>
      )}

      <GlobalSearchOverlay 
        isOpen={showSearch} 
        onClose={() => setShowSearch(false)} 
        onNavigate={onNavigate} 
        userData={userData}
        dataSources={{
            subjects: categories.flatMap(cat => cat.tracks.flatMap((t: any) => t.courses)),
            lessons: [], 
            exams: [],
            docs: [],
            liveSessions: []
        }}
      />

    </div>
  );
};

export default LearnerDashboard;
