
import React, { useState, useEffect, useRef, Suspense } from 'react';
import { AuthMode, AccountType, InviterData } from './types';
import AccountSelector from './components/auth/AccountSelector';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import TeacherWaitingPage from './components/teacher/TeacherWaitingPage';
import CreateQuizPage from './components/teacher/CreateQuizPage';
import BanNotice from './components/shared/BanNotice';
import AdminMenu from './components/admin/AdminMenu';
import BottomNav from './components/shared/BottomNav';
import AdvancedErrorOverlay from './components/shared/AdvancedErrorOverlay';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './components/shared/NotificationToast';
import { db, ref, onValue, set, serverTimestamp, get, update, query, orderByChild, equalTo } from './firebase'; 
import { Terminal, X, Trash2, RefreshCcw, Loader2, Power, GraduationCap, LogOut, ShieldCheck, ArrowRight, AlertTriangle, Lock } from 'lucide-react';

import { DashboardSkeleton } from './components/shared/SkeletonLoader';

// Centralized Routing
import { RouteMap } from './routes/RouteConfig';

const AnimatedDigit: React.FC<{ value: string }> = ({ value }) => {
  return (
    <div className="relative h-10 overflow-hidden flex flex-col items-center w-5">
      <div 
        className="transition-transform duration-500 ease-out flex flex-col items-center"
        style={{ transform: `translateY(-${parseInt(value) * 10}%)` }}
      >
        {[0,1,2,3,4,5,6,7,8,9].map(num => (
          <span key={num} className="h-10 flex items-center justify-center text-2xl font-black text-gray-800 dark:text-white tabular-nums">
            {num}
          </span>
        ))}
      </div>
    </div>
  );
};

const MaintenanceCountdown: React.FC<{ endTime: any; branding: any; serverTimeOffset: number }> = ({ endTime, branding, serverTimeOffset }) => {
  const [timeLeft, setTimeLeft] = useState<{ mo: number; w: number; d: number; h: number; m: number; s: number } | null>(null);
  const [isJumping, setIsJumping] = useState(false);

  useEffect(() => {
    const calculate = () => {
      const target = typeof endTime === 'number' ? endTime : new Date(endTime).getTime();
      const now = Date.now() + serverTimeOffset;
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ mo: 0, w: 0, d: 0, h: 0, m: 0, s: 0 });
        return false;
      } else {
        const s = 1000;
        const m = s * 60;
        const h = m * 60;
        const d = h * 24;
        const w = d * 7;
        const mo = d * 30.44;

        setTimeLeft({
          mo: Math.floor(diff / mo),
          w: Math.floor((diff % mo) / w),
          d: Math.floor((diff % w) / d),
          h: Math.floor((diff % d) / h),
          m: Math.floor((diff % h) / m),
          s: Math.floor((diff % m) / s)
        });
        return true;
      }
    };

    calculate();
    const timer = setInterval(() => {
      if (!calculate()) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  // Sync Jump Animation with seconds
  useEffect(() => {
    if (timeLeft?.s !== undefined) {
      setIsJumping(true);
      const timeout = setTimeout(() => setIsJumping(false), 600);
      return () => clearTimeout(timeout);
    }
  }, [timeLeft?.s]);

  if (!timeLeft) return null;

  const Block = ({ val, label, hasLogo }: { val: number; label: string; hasLogo?: boolean }) => {
    const strVal = val.toString().padStart(2, '0');
    return (
      <div className="flex flex-col items-center group relative">
         {hasLogo && (
            <div className={`absolute -top-14 transition-all duration-500 ease-in-out z-20 ${isJumping ? 'translate-y-6 scale-125 brightness-110' : '-translate-y-2 scale-100'}`}>
               <div className="relative">
                  <img src={branding.ICON} className="w-10 h-10 object-contain drop-shadow-2xl" alt="ClassEdu" />
                  <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-black/10 rounded-full blur-sm transition-opacity ${isJumping ? 'opacity-100' : 'opacity-0'}`}></div>
               </div>
            </div>
         )}
         
         <div className="w-16 h-20 bg-white dark:bg-gray-900 rounded-[1.5rem] shadow-2xl border border-gray-100 dark:border-gray-800 flex items-center justify-center relative overflow-hidden transition-all duration-300 group-hover:scale-105 group-hover:border-primary/30">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-primary/10 opacity-50"></div>
            <div className="absolute top-1/2 left-0 w-full h-[1px] bg-gray-100 dark:bg-gray-800 z-0"></div>
            <div className="flex items-center relative z-10">
               <AnimatedDigit value={strVal[0]} />
               <AnimatedDigit value={strVal[1]} />
            </div>
            <div className={`absolute -top-1 -right-1 w-3 h-3 bg-primary/20 rounded-full ${hasLogo && isJumping ? 'animate-ping' : ''}`}></div>
         </div>
         <span className="text-[8px] font-black text-gray-400 dark:text-gray-500 mt-3 uppercase tracking-widest">{label}</span>
      </div>
    );
  };

  const Separator = () => (
    <div className="text-primary font-black animate-pulse self-start mt-6 text-lg">:</div>
  );

  return (
    <div className="mt-12 space-y-8 animate-scale-in">
       <div className="flex flex-row items-center justify-center gap-3" dir="ltr">
          {/* Order: Months (Left) -> Weeks -> Days -> Hours -> Minutes -> Seconds (Right) */}
          {timeLeft.mo > 0 && (
            <>
              <Block val={timeLeft.mo} label="شهر" />
              <Separator />
            </>
          )}
          {(timeLeft.w > 0 || timeLeft.mo > 0) && (
            <>
              <Block val={timeLeft.w} label="أسبوع" />
              <Separator />
            </>
          )}
          <Block val={timeLeft.d} label="يوم" />
          <Separator />
          <Block val={timeLeft.h} label="ساعة" />
          <Separator />
          <Block val={timeLeft.m} label="دقيقة" />
          <Separator />
          <Block val={timeLeft.s} label="ثانية" hasLogo />
       </div>
       <div className="bg-primary/10 px-8 py-3 rounded-full border border-primary/20 inline-flex items-center gap-3 animate-pulse shadow-inner">
          <div className="w-2.5 h-2.5 bg-primary rounded-full animate-ping"></div>
          <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">العودة قريباً إلى {branding.NAME}</p>
       </div>
    </div>
  );
};

const DebugMonitor = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setLogs([...(window as any).appLogs || []]);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (show && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, show]);

  if (!show) return null; 

  return (
    <div className="fixed inset-0 z-[1000] bg-black/95 text-green-400 p-6 font-mono text-[10px] flex flex-col">
       <div className="flex justify-between items-center border-b border-green-900 pb-4 mb-4">
          <div className="flex items-center gap-3">
             <Terminal className="w-4 h-4" />
             <span className="font-black">LIVE SYSTEM TRACE</span>
          </div>
          <div className="flex gap-4">
             <button onClick={() => (window as any).appLogs = []} className="hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
             <button onClick={() => setShow(false)} className="hover:text-white transition-colors"><X className="w-5 h-5" /></button>
          </div>
       </div>
       <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-2 no-scrollbar pr-2">
          {logs.map((l, i) => (
            <div key={i} className={`p-1.5 rounded ${l.type === 'error' ? 'bg-red-900/20 text-red-500' : l.type === 'warn' ? 'bg-yellow-900/20 text-yellow-500' : 'text-green-600'}`}>
               <span className="opacity-40">[{l.time}]</span> <b className="uppercase">[{l.type}]</b> {l.msg}
            </div>
          ))}
          {!logs.length && <p className="text-center py-20 opacity-20 italic">No system events captured yet...</p>}
       </div>
       <div className="pt-4 border-t border-green-900 flex justify-between items-center opacity-50">
          <span className="text-[8px]">CLASS EDU DIAGNOSTIC BRIDGE V2.0</span>
          <RefreshCcw className="w-3 h-3 animate-spin" />
       </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const [mode, setMode] = useState<AuthMode>('register');
  const [selectedAccountType, setSelectedAccountType] = useState<AccountType>(AccountType.STUDENT);
  const [registrationStep, setRegistrationStep] = useState<'type-selection' | 'form'>('type-selection');
  const [inviterData, setInviterData] = useState<InviterData | undefined>(undefined);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true); 
  const [activeTab, setActiveTab] = useState<string>('home');
  const [subPage, setSubPage] = useState<string | null>(null);
  const [activeLiveSession, setActiveLiveSession] = useState<any | null>(null);
  const [banInfo, setBanInfo] = useState<{ type: string; expiry: string } | null>(null);
  const [currentUserData, setCurrentUserData] = useState<any>(null);
  const [viewingProfileData, setViewingProfileData] = useState<any>(null);
  const [viewingData, setViewingData] = useState<any>(null); 
  const [activeChatId, setActiveChatId] = useState<string | null>(null); 
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const [forceTeacherEntry, setForceTeacherEntry] = useState(false);
  const [systemSettings, setSystemSettings] = useState<any>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [userCollegeBranding, setUserCollegeBranding] = useState<{logo?: string, name?: string} | null>(null);
  const [userSchoolBranding, setUserSchoolBranding] = useState<{logo?: string, primaryColor?: string, name?: string} | null>(null);
  const [showStaffLogin, setShowStaffLogin] = useState(false);
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const [showPageTracer, setShowPageTracer] = useState(localStorage.getItem('dev_page_tracer') === 'true');
  const [tracerFocus, setTracerFocus] = useState(false);

  // Sync tracer setting
  useEffect(() => {
    const handleStorageChange = () => {
      setShowPageTracer(localStorage.getItem('dev_page_tracer') === 'true');
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    const offsetRef = ref(db, ".info/serverTimeOffset");
    onValue(offsetRef, (snap) => {
      setServerTimeOffset(snap.val() || 0);
    });
  }, []);

  useEffect(() => {
    if (isLoggedIn && currentUserData) {
      const uId = currentUserData?.university_data?.university_id || currentUserData?.tetcher?.university_data?.university_id;
      const cId = currentUserData?.university_data?.college_id || currentUserData?.tetcher?.university_data?.college_id;
      
      if (uId && cId) {
        const collegeRef = ref(db, `edu/univ/universities_list/${uId}/colleges/${cId}`);
        get(collegeRef).then(snap => {
          if (snap.exists()) {
            setUserCollegeBranding({
              logo: snap.val().college_logo,
              name: snap.val().name_college
            });
          }
        }).catch(err => console.error("College Branding Fetch Error", err));
      } else if (currentUserData.account_type === 'private_school') {
          const sId = currentUserData.private_school_data?.school_id || currentUserData.tetcher?.private_school_data?.school_id;
          if (sId) {
              get(ref(db, `edu/priv_sch/list/${sId}`)).then(snap => {
                  if (snap.exists()) {
                      const data = snap.val();
                      setUserSchoolBranding({
                          logo: data.logo || '',
                          primaryColor: data.primary_color || '',
                          name: data.name
                      });
                  }
              });
          }
      } else {
        setUserCollegeBranding(null);
        setUserSchoolBranding(null);
      }
    } else {
      setUserCollegeBranding(null);
      setUserSchoolBranding(null);
    }
  }, [isLoggedIn, currentUserData]);

  useEffect(() => {
    const settingsRef = ref(db, 'sys/system/settings');
    const unsubscribe = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setSystemSettings(snapshot.val());
      }
      setSettingsLoaded(true);
    });

    return () => unsubscribe();
  }, []);

  // Professional Branding Logic Flow
  const getActiveBranding = () => {
    const dbBranding = systemSettings?.branding || {};
    const localIcons = {
      banner: "/icons/banner.png",
      icon: "/icons/icon.png",
      topIcon: "/icons/top-icon.png"
    };

    const baseBranding = {
      BANNER: dbBranding.officialBanner || localIcons.banner,
      NAME: systemSettings?.appName || "ClassEdu",
      ICON: dbBranding.iconTransparent || localIcons.icon,
      ICON_WHITE: dbBranding.iconWhite || localIcons.topIcon,
      TEXT_LOGO: dbBranding.textLogo || localIcons.banner,
      PRIMARY_COLOR: systemSettings?.primaryColor || "#0F7143"
    };

    const isUniversity = currentUserData?.account_type === 'university';
    const isPrivateSchool = currentUserData?.account_type === 'private_school';
    
    return {
      ...baseBranding,
      isUniversityMode: isUniversity,
      isPrivateSchoolMode: isPrivateSchool,
      // Partnership Logic: Secondary logo can be uni or school
      secondaryLogo: isUniversity ? (currentUserData?.college_logo || currentUserData?.uni_logo) : (isPrivateSchool ? userSchoolBranding?.logo : null),
      universityName: isUniversity ? (currentUserData?.university_name) : (isPrivateSchool ? userSchoolBranding?.name : null),
      partnershipMode: isUniversity || isPrivateSchool,
      PRIMARY_COLOR: (isPrivateSchool && userSchoolBranding?.primaryColor) ? userSchoolBranding.primaryColor : baseBranding.PRIMARY_COLOR
    };
  };

  const BRAND = getActiveBranding();

  useEffect(() => {
    if (BRAND.NAME) {
      document.title = BRAND.NAME;
    }
  }, [BRAND.NAME]);

  useEffect(() => {
    const handleProfileRoute = async () => {
        const path = window.location.pathname;
        if (path.startsWith('/u/')) {
            const username = path.substring(3).toLowerCase();
            if (username) {
                const profilesRef = ref(db, 'sys/users/profiles');
                const q = query(profilesRef, orderByChild('username'), equalTo(username));
                try {
                    const snapshot = await get(q);
                    if (snapshot.exists()) {
                        const data = snapshot.val();
                        const uid = Object.keys(data)[0];
                        const userProfile = { ...data[uid], user_id: uid };
                        setViewingProfileData(userProfile);
                        setSubPage('public-profile');
                    }
                } catch (e) { console.error("URL Profile Error", e); }
            }
        }
    };
    if (!isInitializing) handleProfileRoute();
  }, [isInitializing]);

  useEffect(() => {
    const logThisMod = async () => {
        const modId = 'mod_87';
        const modRef = ref(db, `sys/system/app_modifications/${modId}`);
        const snap = await get(modRef);
        
        if (!snap.exists()) {
            await set(modRef, {
                mod_number: 87,
                description: "إلزامية كلمة السر للمجموعات الخاصة، ضمان وجود المنشئ كعضو، ومنطق الترقية التلقائية للمشرف عند مغادرة المسؤول الحالي.",
                timestamp: Date.now(),
                appliedBy: "AI Assistant (World Class Engineer)"
            });
        }
    };
    logThisMod();
  }, []);

  useEffect(() => {
    let userUnsubscribe: (() => void) | undefined;

    const checkSession = async () => {
      const localSession = localStorage.getItem('classedu_user');
      
      if (localSession) {
         try {
            const { uid } = JSON.parse(localSession);
            userUnsubscribe = onValue(ref(db, `sys/users/profiles/${uid}`), (snapshot) => {
                if (snapshot.exists()) {
                   const userData = { ...snapshot.val(), user_id: uid };
                   if (userData.is_user_ban === "true") {
                      setBanInfo({ type: userData.is_user_ban_type, expiry: userData.is_user_ban_exp });
                      setIsLoggedIn(false);
                   } else {
                      setCurrentUserData(userData);
                      setSelectedAccountType(userData.is_type as AccountType);
                      setIsLoggedIn(true);
                      setBanInfo(null);
                   }
                } else {
                   localStorage.removeItem('classedu_user');
                   setIsLoggedIn(false);
                }
                setIsInitializing(false);
            });
         } catch (err) {
            localStorage.removeItem('classedu_user');
            setIsLoggedIn(false);
            setIsInitializing(false);
         }
      } else {
         setIsLoggedIn(false);
         setCurrentUserData(null);
         setIsInitializing(false);
      }
    };

    checkSession();
    
    return () => {
        if (userUnsubscribe) userUnsubscribe();
    };
  }, []);

  useEffect(() => {
    (window as any).navigationCallback = handleNavigation;
    
    const handlePopState = (event: PopStateEvent) => {
        if (event.state) {
            const { page, data, subPage: sp, activeTab: at } = event.state;
            if (sp !== undefined) setSubPage(sp);
            if (at !== undefined) setActiveTab(at);
            if (data !== undefined) setViewingData(data);
            if (page === 'chat' && typeof data === 'string') {
                setActiveChatId(data);
            }
        } else {
            // Default state if no state in history (usually home)
            setActiveTab('home');
            setSubPage(null);
        }
    };

    window.addEventListener('popstate', handlePopState);
    
    return () => { 
        delete (window as any).navigationCallback;
        window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleLogin = (userData: any) => {
    setIsLoggedIn(true);
    setCurrentUserData(userData);
    setSelectedAccountType(userData.is_type as AccountType);
    setActiveTab('home');
    setSubPage(null);
    window.history.replaceState({ activeTab: 'home', subPage: null }, '', '/');
  };

  const handleAccountTypeSelect = (type: AccountType, inviter?: InviterData) => {
    if (type === AccountType.PRIVATE_SCHOOL) {
      handleNavigation('private-school-registration');
      return;
    }
    setSelectedAccountType(type);
    setInviterData(inviter);
    setRegistrationStep('form');
  };

  const handleBackToTypeSelection = () => { setRegistrationStep('type-selection'); setInviterData(undefined); };

  const handleRegistrationSubmit = (userData: any) => {
    setIsLoggedIn(true);
    setCurrentUserData(userData);
    setActiveTab('home');
    setSubPage(null);
    window.history.replaceState({ activeTab: 'home', subPage: null }, '', '/');
  };

  const handleNavigation = (page: string, data?: any) => {
    if (page === 'public-profile' && data) setViewingProfileData(data);
    if (data) setViewingData(data); 
    
    const subPages = [
      'notifications', 'wallet', 'live-class', 'lecture-view', 'quiz-page', 
      'course-syllabus', 'upload-lecture', 'student-management', 'course-market', 
      'ai-assistant', 'community', 'create-quiz', 'leaderboard', 'proposals',
      'assignment', 'certificate', 'course-details', 'schedule-live-class',
      'create-group', 'public-profile', 'checkout', 'help-center', 'my-courses',
      'create-story', 'story-viewer', 'data-endpoint',
      'university-selector', 'add-university', 'add-private-school', 'private-school-navigator', 'private-school-dashboard', 'private-school-attendance', 'private-school-results', 'private-school-live-setup', 'private-school-live-view', 'private-school-exam-setup', 'private-school-exam-view', 'private-school-summaries', 'private-school-summary-upload', 'teacher-rating', 'staff-management', 'classroom-management', 
      'course-content-manager', 'teacher-course-manager', 'rewards-store',
      'intermediate-dashboard', 'secondary-dashboard', 'uni-student-dashboard',
      'primary-dashboard', 'edu-games', 'primary-admin', 'intermediate-admin', 'secondary-admin', 'university-admin', 'university-control-panel', 'admin-logs', 'learner-dashboard',
      'teacher-dashboard', 'telegram-bridge', 'file-gateway', 'app-history', 'data-manager', 'learner-admin', 'system-settings', 'UniDashboardAdmin', 'private-school-registration'
    ];

    if (page === 'chat' && typeof data === 'string') {
        setActiveChatId(data);
        setActiveTab('chat');
        setSubPage(null);
        setIsBottomNavVisible(true); 
        window.history.pushState({ page: 'chat', data, activeTab: 'chat', subPage: null }, '', `?chat=${data}`);
        return;
    }

    if (subPages.includes(page)) {
      setSubPage(page);
      window.history.pushState({ page, data, subPage: page, activeTab }, '', `?view=${page}`);
    } else {
      setActiveTab(page);
      setSubPage(null);
      setIsBottomNavVisible(true);
      if (page !== 'chat') setActiveChatId(null); 
      window.history.pushState({ page, data, activeTab: page, subPage: null }, '', `?tab=${page}`);
    }
  };

  const checkTeacherStatus = () => {
      if (currentUserData && currentUserData.is_type === 'tetcher') {
          if (forceTeacherEntry) return 'active';
          const tetcherData = currentUserData.tetcher || {};
          const requestsObj = tetcherData.tetcher_requests || {};
          if (Object.keys(requestsObj).length > 0) return 'waiting';
          if (tetcherData.teacher_status === 'pending_approval') return 'waiting';
      }
      return 'active';
  };

  const renderContent = () => {
    if (checkTeacherStatus() === 'waiting') {
        return <TeacherWaitingPage userData={currentUserData} onEnterDashboard={() => setForceTeacherEntry(true)} />;
    }

    // 1. Resolve Route Component
    const PageComponent = RouteMap[subPage || activeTab];

    if (PageComponent) {
      // 2. Define standard props for all pages
      const pageProps: any = {
        userData: currentUserData,
        accountType: selectedAccountType,
        onBack: () => setSubPage(null),
        onNavigate: handleNavigation,
        onLeave: () => setSubPage(null),
        onComplete: () => setSubPage(null),
        branding: {
          ...BRAND,
          ICON_WHITE: systemSettings?.branding?.iconWhite,
          LOGO_ONLY: systemSettings?.branding?.textLogo
        }
      };

      // 3. Handle Special Page Props (Edge cases)
      if (subPage === 'lecture-view') pageProps.lessonData = viewingData;
      if (subPage === 'quiz-page') pageProps.quizData = viewingData;
      if (subPage === 'upload-lecture') pageProps.uploadData = viewingData;
      if (subPage === 'private-school-dashboard') {
        pageProps.schoolId = viewingData?.school_id;
        pageProps.stageId = viewingData?.stage_id;
      }
      if (subPage === 'private-school-teacher-manager') {
        pageProps.stageId = viewingData?.stage_id || 'primary';
      }
      if (subPage === 'primary-admin') pageProps.stage = 'primary';
      if (subPage === 'intermediate-admin') pageProps.stage = 'intermediate';
      if (subPage === 'secondary-admin') pageProps.stage = 'secondary';
      if (subPage === 'public-profile') {
        pageProps.profileData = viewingProfileData;
        pageProps.onNavigateToChat = (chatId: string) => handleNavigation('chat', chatId);
      }
      if (subPage === 'story-viewer') {
        pageProps.stories = viewingData?.list || [];
        pageProps.startIndex = viewingData?.index || 0;
        pageProps.currentUser = currentUserData;
      }
      if (subPage === 'create-story') {
        pageProps.currentUser = currentUserData;
      }
      if (subPage === 'file-gateway') {
        pageProps.fileShortId = viewingData;
        pageProps.onBack = () => { setSubPage(null); window.history.pushState({}, '', '/'); };
      }
      if (subPage === 'chat') {
        pageProps.initialChatId = activeChatId;
        pageProps.onToggleNav = setIsBottomNavVisible;
      }
      if (subPage === 'results') pageProps.params = viewingData;
      if (subPage === 'private-school-live-view') pageProps.liveData = activeLiveSession;
      if (subPage === 'private-school-live-setup') {
        pageProps.onStartLive = (data: any) => { setActiveLiveSession(data); setSubPage('private-school-live-view'); };
      }
      if (subPage === 'course-details') {
        pageProps.onEnroll = () => setSubPage('course-syllabus');
        pageProps.onNavigateToCheckout = () => setSubPage('checkout');
      }

      return (
        <Suspense fallback={<DashboardSkeleton />}>
          <PageComponent {...pageProps} />
        </Suspense>
      );
    }

    // Default Fallback
    const HomeComponent = RouteMap['home'];
    return <HomeComponent userData={currentUserData} onNavigate={handleNavigation} branding={BRAND} />;
  };

  if (isInitializing || !settingsLoaded) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center">
         <div className="mb-8 w-48 h-24 flex items-center justify-center">
            <img src={BRAND.BANNER} alt={BRAND.NAME} className="w-full h-full object-contain animate-pulse" />
         </div>
         <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  const renderMaintenancePage = () => {
    // Priority: Fetched College Branding > Logged in College > Logged in University > Selected Account Type (generic cap) > Platform Banner
    const isUniMode = currentUserData?.account_type === 'university' || selectedAccountType === AccountType.UNIVERSITY;
    const maintenanceLogo = userCollegeBranding?.logo || currentUserData?.college_logo || currentUserData?.uni_logo || BRAND.BANNER;
    const isUniBranding = !!(userCollegeBranding?.logo || currentUserData?.college_logo || currentUserData?.uni_logo);

    return (
        <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center p-8 text-center animate-fade-in relative">
            
            {/* Global Actions Bar for Maintenance Page */}
            <div className="absolute top-6 right-6 left-6 flex justify-between items-center z-50">
               <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-900 px-3 py-1.5 rounded-full border border-gray-100 dark:border-gray-800 shadow-sm text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span>Maintenance</span>
               </div>
               
               <div className="flex gap-2">
                  {!isLoggedIn && (
                    <button 
                      onClick={() => setShowStaffLogin(true)}
                      className="bg-primary text-white p-3 rounded-2xl transition-all active:scale-95 shadow-xl flex items-center gap-2 group border-none outline-none"
                    >
                      <ShieldCheck className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-wider">دخول المسؤولين</span>
                    </button>
                  )}
                  {isLoggedIn && (
                    <button 
                      onClick={() => { localStorage.removeItem('classedu_user'); setIsLoggedIn(false); setCurrentUserData(null); setShowStaffLogin(false); }}
                      className="bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:text-red-500 p-2.5 rounded-xl transition-all active:scale-90 border border-gray-100 dark:border-gray-800 shadow-xl flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="text-[10px] font-black">تسجيل الخروج</span>
                    </button>
                  )}
               </div>
            </div>

            <div className="mb-10 w-48 h-24 flex items-center justify-center shrink-0 relative">
                 {isUniMode && !isUniBranding ? (
                    <div className="w-24 h-24 bg-primary/10 rounded-[2.5rem] flex items-center justify-center shadow-xl border border-primary/20">
                        <GraduationCap className="w-12 h-12 text-primary" />
                    </div>
                 ) : (
                    <img src={maintenanceLogo} alt={BRAND.NAME} className="w-full h-full object-contain" />
                 )}
                 
                 {/* Professional Partnership Badge */}
                 {isUniBranding && (
                    <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-white dark:bg-gray-800 rounded-full p-1.5 shadow-2xl border border-gray-100 dark:border-gray-700 animate-bounce">
                        <img src={BRAND.ICON} alt="ClassEdu" className="w-full h-full object-contain" />
                    </div>
                 )}
            </div>
            <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full flex items-center justify-center mb-6">
                <Power className="w-10 h-10" />
            </div>
            <h1 className="text-xl font-black text-gray-800 dark:text-white mb-4">وضع الصيانة</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed max-w-xs mx-auto">
                {systemSettings.maintenanceMessage || "النظام في وضع الصيانة حالياً. سنعود قريباً."}
            </p>
            {systemSettings.maintenanceEndTime && (
                <MaintenanceCountdown endTime={systemSettings.maintenanceEndTime} branding={BRAND} serverTimeOffset={serverTimeOffset} />
            )}
        </div>
    );
  };

  const showBottomNav = isLoggedIn && !subPage && isBottomNavVisible && checkTeacherStatus() !== 'waiting';
  const isUserAdmin = ['admin', 'owner'].includes(currentUserData?.is_type) || 
                      ['dean', 'vice_dean', 'registrar'].includes(currentUserData?.admin_role);
  
  // Advanced Maintenance Logic
  const maintenance = systemSettings?.maintenance || {};
  const isPanicActive = systemSettings?.panic_mode === true;
  const isMaintenanceActive = (maintenance.active || isPanicActive) && !isUserAdmin && !(showStaffLogin && !isLoggedIn);
  const showMaintenance = isMaintenanceActive && (maintenance.type === 'full' || isPanicActive);
  const isRegistrationDisabled = maintenance.active && maintenance.type === 'registration' && !isUserAdmin;

  return (
    <div className="min-h-screen bg-surface dark:bg-gray-950 font-sans flex justify-center items-start transition-colors duration-300" style={{ '--primary-color': BRAND.PRIMARY_COLOR } as any}>
      <DebugMonitor />
      <div className="w-full md:max-w-md bg-white dark:bg-gray-900 min-h-screen shadow-2xl relative flex flex-col overflow-hidden transition-colors duration-300">
        
        {/* Global Professional Maintenance Bar for Admins */}
        {maintenance.active && isUserAdmin && (
          <div className="bg-red-600 text-white text-[10px] font-black py-2 px-4 sticky top-0 z-[100] flex items-center justify-between gap-2 shadow-2xl animate-fade-in border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Power className="w-3.5 h-3.5" />
                <div className="absolute inset-0 bg-white rounded-full animate-ping opacity-20"></div>
              </div>
              <span className="tracking-tight text-white uppercase font-black">
                {maintenance.type === 'full' ? 'FULL MAINTENANCE ACTIVE' : 'REGISTRATION LOCKED'} (Admin Only)
              </span>
            </div>
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); setIsLoggedIn(false); setCurrentUserData(null); }}
              className="bg-white text-red-600 hover:bg-gray-100 px-3 py-1 rounded-full flex items-center gap-1.5 transition-all active:scale-95 font-black shadow-sm"
            >
              <LogOut className="w-3 h-3" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}

        <div className={`flex-1 relative overflow-y-auto no-scrollbar scroll-smooth ${showBottomNav ? 'pb-20' : 'pb-0'}`}>
          {showMaintenance ? renderMaintenancePage() : (
            (isLoggedIn || subPage === 'private-school-registration') ? renderContent() : (
              <div className="h-full flex flex-col justify-center py-10 px-6 bg-white dark:bg-gray-900 relative">
                  {showStaffLogin && maintenance.active && (
                    <div className="absolute top-6 left-6 z-50">
                      <button 
                        onClick={() => setShowStaffLogin(false)}
                        className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400 hover:text-primary transition-all"
                      >
                        <ArrowRight className="w-5 h-5 rotate-180" />
                      </button>
                    </div>
                  )}
                  {mode === 'register' && registrationStep === 'form' ? (
                    <div className="pb-10">
                        {isRegistrationDisabled ? (
                          <div className="text-center py-20 px-6 bg-red-50 dark:bg-red-900/10 rounded-[2.5rem] border border-red-100 dark:border-red-900/20 animate-fade-in">
                             <Lock className="w-12 h-12 text-red-500 mx-auto mb-4" />
                             <h3 className="text-lg font-black text-red-600 mb-2">التسجيل معطل حالياً</h3>
                             <p className="text-xs text-gray-500 font-bold leading-relaxed mb-8">عذراً، تم إيقاف استقبال طلبات التسجيل الجديدة مؤقتاً لأغراض الصيانة.</p>
                             <button onClick={() => setMode('login')} className="px-8 py-3 bg-red-600 text-white rounded-2xl font-black text-xs shadow-xl active:scale-95">العودة لتسجيل الدخول</button>
                          </div>
                        ) : (
                          <RegisterForm onBack={() => { setRegistrationStep('type-selection'); setInviterData(undefined); }} onSubmit={handleRegistrationSubmit} accountType={selectedAccountType} inviter={inviterData} />
                        )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center animate-fade-in w-full">
                        <div className="mb-10 w-48 h-24 flex items-center justify-center shrink-0">
                             <img src={BRAND.BANNER} alt={BRAND.NAME} className="w-full h-full object-contain" />
                        </div>
                        <div className="w-full">
                          <div className="flex bg-surface dark:bg-gray-800 p-1.5 rounded-2xl mb-8 border border-gray-100 dark:border-gray-700">
                            <button onClick={() => setMode('login')} className={`flex-1 py-3.5 rounded-xl font-black text-sm transition-all ${mode === 'login' ? 'bg-white dark:bg-gray-700 text-primary shadow-lg' : 'text-gray-400'}`}>تسجيل الدخول</button>
                            <button onClick={() => setMode('register')} className={`flex-1 py-3.5 rounded-xl font-black text-sm transition-all ${mode === 'register' ? 'bg-white dark:bg-gray-700 text-primary shadow-lg' : 'text-gray-400'}`}>إنشاء حساب</button>
                          </div>
                          {mode === 'register' ? <AccountSelector selectedType={selectedAccountType} onSelect={handleAccountTypeSelect} /> : <LoginForm onLogin={handleLogin} onRegisterClick={() => setMode('register')} onBanDetected={setBanInfo} />}
                        </div>
                    </div>
                  )}
              </div>
            )
          )}
        </div>
        {showBottomNav && <BottomNav activeTab={activeTab} onTabChange={handleNavigation} />}
      </div>
      {banInfo && <BanNotice type={banInfo.type} expiry={banInfo.expiry} onLogout={() => { setBanInfo(null); setIsLoggedIn(false); localStorage.removeItem('classedu_user'); }} />}
      
      {/* Page Tracer - Developer Tool */}
      {showPageTracer && (
        <div 
          onClick={() => setTracerFocus(!tracerFocus)}
          className={`fixed bottom-24 left-4 z-[9999] cursor-pointer select-none transition-all duration-300 ${tracerFocus ? 'opacity-100 scale-110' : 'opacity-20 hover:opacity-100'}`}
        >
           <div className={`bg-black/80 backdrop-blur-md text-[8px] font-mono text-green-400 px-2 py-1 rounded-lg border flex items-center gap-2 ${tracerFocus ? 'border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)]' : 'border-green-500/30'}`}>
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
              <span>FILE: {subPage ? `${subPage.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')}.tsx` : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}Page.tsx`}</span>
           </div>
        </div>
      )}
    </div>
  );
};

const App = () => (
  <ThemeProvider>
    <ToastProvider>
      <AdvancedErrorOverlay>
        <AppContent />
      </AdvancedErrorOverlay>
    </ToastProvider>
  </ThemeProvider>
);

export default App;
