
import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AuthMode, AccountType, InviterData } from './types';

// Lazy loaded components
const AccountSelector = lazy(() => import('./components/AccountSelector'));
const LoginForm = lazy(() => import('./components/LoginForm'));
const RegisterForm = lazy(() => import('./components/RegisterForm'));
const ProfileDashboard = lazy(() => import('./components/ProfileDashboard'));
const HomePage = lazy(() => import('./components/HomePage'));
const DocumentsPage = lazy(() => import('./components/DocumentsPage'));
const ChatPage = lazy(() => import('./components/ChatPage'));
const EntertainmentPage = lazy(() => import('./components/EntertainmentPage'));
const TeacherDashboard = lazy(() => import('./components/TeacherDashboard'));
const TeacherWaitingPage = lazy(() => import('./components/TeacherWaitingPage'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const OwnerDashboard = lazy(() => import('./components/OwnerDashboard'));
const UniversityDashboard = lazy(() => import('./components/UniversityDashboard'));
const ParentDashboard = lazy(() => import('./components/ParentDashboard'));
const SchedulePage = lazy(() => import('./components/SchedulePage'));
const WalletPage = lazy(() => import('./components/WalletPage'));
const NotificationsPage = lazy(() => import('./components/NotificationsPage'));
const LiveClassPage = lazy(() => import('./components/LiveClassPage'));
const LectureViewPage = lazy(() => import('./components/LectureViewPage'));
const QuizPage = lazy(() => import('./components/QuizPage'));
const CourseSyllabusPage = lazy(() => import('./components/CourseSyllabusPage'));
const UploadLecturePage = lazy(() => import('./components/UploadLecturePage'));
const StudentManagementPage = lazy(() => import('./components/StudentManagementPage'));
const CourseMarketPage = lazy(() => import('./components/CourseMarketPage'));
const AiAssistantPage = lazy(() => import('./components/AiAssistantPage'));
const CommunityPage = lazy(() => import('./components/CommunityPage'));
const CreateQuizPage = lazy(() => import('./components/CreateQuizPage'));
const LeaderboardPage = lazy(() => import('./components/LeaderboardPage'));
const ProposalsPage = lazy(() => import('./components/ProposalsPage'));
const AssignmentPage = lazy(() => import('./components/AssignmentPage'));
const CertificatePage = lazy(() => import('./components/CertificatePage'));
const CourseDetailsPage = lazy(() => import('./components/CourseDetailsPage'));
const ScheduleLiveClassPage = lazy(() => import('./components/ScheduleLiveClassPage'));
const CreateGroupPage = lazy(() => import('./components/CreateGroupPage'));
const PublicProfilePage = lazy(() => import('./components/PublicProfilePage'));
const CheckoutPage = lazy(() => import('./components/CheckoutPage'));
const HelpCenterPage = lazy(() => import('./components/HelpCenterPage'));
const MyCoursesPage = lazy(() => import('./components/MyCoursesPage'));
const CreateStoryPage = lazy(() => import('./components/CreateStoryPage')); 
const StoryViewerPage = lazy(() => import('./components/StoryViewerPage'));
const DataEndpointPage = lazy(() => import('./components/DataEndpointPage'));
const BanNotice = lazy(() => import('./components/BanNotice'));
const UniversitySelector = lazy(() => import('./components/UniversitySelector'));
const AddUniversityPage = lazy(() => import('./components/AddUniversityPage'));
const AddPrivateSchoolPage = lazy(() => import('./components/AddPrivateSchoolPage'));
const PrivateSchoolNavigator = lazy(() => import('./components/PrivateSchoolNavigator'));
const PrivateSchoolDashboard = lazy(() => import('./components/PrivateSchoolDashboard'));
const PrivateSchoolAttendancePage = lazy(() => import('./components/PrivateSchoolAttendancePage'));
const PrivateSchoolResultsPage = lazy(() => import('./components/PrivateSchoolResultsPage'));
const PrivateSchoolLiveSetup = lazy(() => import('./components/PrivateSchoolLiveSetup'));
const PrivateSchoolLiveView = lazy(() => import('./components/PrivateSchoolLiveView'));
const PrivateSchoolExamSetup = lazy(() => import('./components/PrivateSchoolExamSetup'));
const PrivateSchoolExamView = lazy(() => import('./components/PrivateSchoolExamView'));
const PrivateSchoolSummaryCenter = lazy(() => import('./components/PrivateSchoolSummaryCenter'));
const PrivateSchoolSummaryUpload = lazy(() => import('./components/PrivateSchoolSummaryUpload'));
const TeacherRatingPage = lazy(() => import('./components/TeacherRatingPage'));
const StaffManagementPage = lazy(() => import('./components/StaffManagementPage'));
const ClassroomManagementPage = lazy(() => import('./components/ClassroomManagementPage'));
const CourseContentManager = lazy(() => import('./components/CourseContentManager'));
const TeacherCourseManager = lazy(() => import('./components/TeacherCourseManager'));
const AdminMenu = lazy(() => import('./components/AdminMenu'));
const BottomNav = lazy(() => import('./components/BottomNav'));
const IntermediateDashboard = lazy(() => import('./components/IntermediateDashboard'));
const SecondaryDashboard = lazy(() => import('./components/SecondaryDashboard'));
const UniversityStudentDashboard = lazy(() => import('./components/UniversityStudentDashboard'));
const PrimaryDashboard = lazy(() => import('./components/PrimaryDashboard'));
const EducationalGamesPage = lazy(() => import('./components/EducationalGamesPage'));
const PrimaryAdminDashboard = lazy(() => import('./components/PrimaryAdminDashboard'));
const IntermediateAdminDashboard = lazy(() => import('./components/IntermediateAdminDashboard'));
const SecondaryAdminDashboard = lazy(() => import('./components/SecondaryAdminDashboard'));
const RewardsStorePage = lazy(() => import('./components/RewardsStorePage'));
const LearnerDashboard = lazy(() => import('./components/LearnerDashboard')); 
const UniversityAdminDashboard = lazy(() => import('./components/UniversityAdminDashboard')); 
const AdminLogsPage = lazy(() => import('./components/AdminLogsPage')); 
const TelegramBridge = lazy(() => import('./components/TelegramBridge'));
const FileGateway = lazy(() => import('./components/FileGateway')); 
const AppHistoryPage = lazy(() => import('./components/AppHistoryPage')); 
const DataManagerPage = lazy(() => import('./components/DataManagerPage'));
const LearnerAdminDashboard = lazy(() => import('./components/LearnerAdminDashboard'));
const UniversityControlPanel = lazy(() => import('./components/UniversityControlPanel'));
const SystemSettingsPage = lazy(() => import('./components/SystemSettingsPage'));
const UniDashboardAdmin = lazy(() => import('./components/UniDashboardAdmin'));

import { ThemeProvider } from './contexts/ThemeContext';

import { db, ref, onValue, set, serverTimestamp, get, update, query, orderByChild, equalTo } from './firebase'; 
import { Terminal, X, Trash2, RefreshCcw, Loader2, Power, GraduationCap, LogOut, ShieldCheck, ArrowRight } from 'lucide-react';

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
        const collegeRef = ref(db, `univ/universities_list/${uId}/colleges/${cId}`);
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
              get(ref(db, `priv_sch/list/${sId}`)).then(snap => {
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
    const settingsRef = ref(db, 'system/settings');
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
                const profilesRef = ref(db, 'users/profiles');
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
        const modRef = ref(db, `system/app_modifications/${modId}`);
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
            userUnsubscribe = onValue(ref(db, `users/profiles/${uid}`), (snapshot) => {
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

  const handleLogin = (userData: any) => {
    setIsLoggedIn(true);
    setCurrentUserData(userData);
    setSelectedAccountType(userData.is_type as AccountType);
    setActiveTab('home');
    setSubPage(null);
  };

  const handleAccountTypeSelect = (type: AccountType, inviter?: InviterData) => {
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
  };

  const handleNavigation = (page: string, data?: any) => {
    if (page === 'public-profile' && data) setViewingProfileData(data);
    if (data) setViewingData(data); 
    
    if (page === 'chat' && typeof data === 'string') {
        setActiveChatId(data);
        setActiveTab('chat');
        setSubPage(null);
        setIsBottomNavVisible(true); 
        return;
    }

    if ([
      'notifications', 'wallet', 'live-class', 'lecture-view', 'quiz-page', 
      'course-syllabus', 'upload-lecture', 'student-management', 'course-market', 
      'ai-assistant', 'community', 'create-quiz', 'leaderboard', 'proposals',
      'assignment', 'certificate', 'course-details', 'schedule-live-class',
      'create-group', 'public-profile', 'checkout', 'help-center', 'my-courses',
      'create-story', 'story-viewer', 'data-endpoint',
      'university-selector', 'add-university', 'add-private-school', 'private-school-navigator', 'private-school-dashboard', 'private-school-attendance', 'private-school-results', 'private-school-live-setup', 'private-school-live-view', 'private-school-exam-setup', 'private-school-exam-view', 'private-school-summaries', 'private-school-summary-upload', 'teacher-rating', 'staff-management', 'classroom-management', 
      'course-content-manager', 'teacher-course-manager', 'admin-menu', 'rewards-store',
      'intermediate-dashboard', 'secondary-dashboard', 'uni-student-dashboard',
      'primary-dashboard', 'edu-games', 'primary-admin', 'intermediate-admin', 'secondary-admin', 'university-admin', 'university-control-panel', 'admin-logs', 'learner-dashboard',
      'telegram-bridge', 'file-gateway', 'app-history', 'data-manager', 'learner-admin', 'system-settings', 'UniDashboardAdmin'
    ].includes(page)) {
      setSubPage(page);
    } else {
      setActiveTab(page);
      setSubPage(null);
      setIsBottomNavVisible(true);
      if (page !== 'chat') setActiveChatId(null); 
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

    if (subPage === 'notifications') return <NotificationsPage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'wallet') return <WalletPage onBack={() => setSubPage(null)} />;
    if (subPage === 'live-class') return <LiveClassPage onLeave={() => setSubPage(null)} />;
    if (subPage === 'lecture-view') return <LectureViewPage onBack={() => setSubPage(null)} userData={currentUserData} lessonData={viewingData} />;
    if (subPage === 'quiz-page') return <QuizPage onBack={() => setSubPage(null)} userData={currentUserData} quizData={viewingData} />;
    if (subPage === 'assignment') return <AssignmentPage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'certificate') return <CertificatePage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'course-syllabus') return (
      <CourseSyllabusPage 
        onBack={() => setSubPage(null)} 
        onNavigateToLesson={(lesson) => {
            setViewingData(lesson);
            setSubPage('lecture-view');
        }} 
        subjectData={viewingData} 
      />
    );
    if (subPage === 'upload-lecture') return <UploadLecturePage onBack={() => setSubPage(null)} />;
    if (subPage === 'student-management') return <StudentManagementPage onBack={() => setSubPage(null)} onNavigateToChat={() => handleNavigation('chat')} />;
    if (subPage === 'course-market') return <CourseMarketPage onBack={() => setSubPage(null)} onNavigateToCourse={() => setSubPage('course-details')} />;
    if (subPage === 'course-details') return <CourseDetailsPage onBack={() => setSubPage('course-market')} onEnroll={() => setSubPage('course-syllabus')} onNavigateToCheckout={() => setSubPage('checkout')} />;
    if (subPage === 'owner-dashboard') return <OwnerDashboard onBack={() => setSubPage(null)} onNavigate={handleNavigation} />;
    if (subPage === 'teacher-dashboard') return <TeacherDashboard onNavigate={handleNavigation} onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'admin-dashboard') return <AdminDashboard onNavigate={handleNavigation} onBack={() => setSubPage(null)} />;
    if (subPage === 'university-dashboard') return <UniversityDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'parent-dashboard') return <ParentDashboard onNavigate={handleNavigation} onBack={() => setSubPage(null)} />;
    if (subPage === 'admin-menu') return <AdminMenu onNavigate={handleNavigation} onBack={() => setSubPage(null)} accountType={selectedAccountType} />;
    if (subPage === 'ai-assistant') return <AiAssistantPage onBack={() => setSubPage(null)} />;
    if (subPage === 'community') return <CommunityPage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'create-quiz') return <CreateQuizPage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'leaderboard') return <LeaderboardPage onBack={() => setSubPage(null)} />;
    if (subPage === 'proposals') return <ProposalsPage onBack={() => setSubPage(null)} />;
    if (subPage === 'create-group') return <CreateGroupPage onBack={() => setSubPage(null)} />;
    if (subPage === 'staff-management') return <StaffManagementPage onBack={() => setSubPage(null)} />;
    if (subPage === 'classroom-management') return <ClassroomManagementPage onBack={() => setSubPage(null)} />;
    if (subPage === 'course-content-manager') return <CourseContentManager onBack={() => setSubPage(null)} />;
    if (subPage === 'teacher-course-manager') return <TeacherCourseManager onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'public-profile') return <PublicProfilePage onBack={() => setSubPage(null)} onNavigateToChat={(chatId) => handleNavigation('chat', chatId)} profileData={viewingProfileData} />;
    if (subPage === 'checkout') return <CheckoutPage onBack={() => setSubPage('course-details')} onSuccess={() => setSubPage('course-syllabus')} />;
    if (subPage === 'help-center') return <HelpCenterPage onBack={() => setSubPage(null)} />;
    if (subPage === 'my-courses') return <MyCoursesPage onBack={() => setSubPage(null)} onNavigateToCourse={() => setSubPage('course-syllabus')} onNavigateToAssignment={() => setSubPage('assignment')} />;
    if (subPage === 'create-story') return <CreateStoryPage onBack={() => setSubPage(null)} currentUser={currentUserData} />;
    if (subPage === 'story-viewer') return <StoryViewerPage onBack={() => setSubPage(null)} onNavigate={handleNavigation} stories={viewingData?.list || []} startIndex={viewingData?.index || 0} currentUser={currentUserData} />;
    if (subPage === 'data-endpoint') return <DataEndpointPage onBack={() => setSubPage(null)} />;
    if (subPage === 'schedule-live-class') return <ScheduleLiveClassPage onBack={() => setSubPage(null)} />;
    if (subPage === 'university-selector') return <div className="bg-white dark:bg-gray-900 min-h-screen p-4 pt-10"><UniversitySelector onBack={() => setSubPage(null)} onComplete={() => {}} /></div>;
    if (subPage === 'private-school-navigator') return <PrivateSchoolNavigator onBack={() => setSubPage(null)} onNavigate={handleNavigation} userData={currentUserData} />;
    if (subPage === 'add-university') return <AddUniversityPage onBack={() => setSubPage(null)} currentUser={currentUserData} />;
    if (subPage === 'add-private-school') return <AddPrivateSchoolPage onBack={() => setSubPage(null)} currentUser={currentUserData} />;
    if (subPage === 'private-school-dashboard') return <PrivateSchoolDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'private-school-attendance') return <PrivateSchoolAttendancePage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'private-school-results') return <PrivateSchoolResultsPage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'private-school-live-setup') return <PrivateSchoolLiveSetup onBack={() => setSubPage(null)} userData={currentUserData} onStartLive={(data) => { setActiveLiveSession(data); setSubPage('private-school-live-view'); }} />;
    if (subPage === 'private-school-live-view') return <PrivateSchoolLiveView liveData={activeLiveSession} userData={currentUserData} onEnd={() => { setActiveLiveSession(null); setSubPage(null); }} />;
    if (subPage === 'private-school-exam-setup') return <PrivateSchoolExamSetup onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'private-school-exam-view') return <PrivateSchoolExamView examData={viewingData} userData={currentUserData} onComplete={() => setSubPage(null)} />;
    if (subPage === 'private-school-summaries') return <PrivateSchoolSummaryCenter onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'private-school-summary-upload') return <PrivateSchoolSummaryUpload onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'teacher-rating') return <TeacherRatingPage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'rewards-store') return <RewardsStorePage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'intermediate-dashboard') return <IntermediateDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'secondary-dashboard') return <SecondaryDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'uni-student-dashboard') return <UniversityStudentDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'results') return <UniversityResultPage onBack={() => setSubPage(null)} userData={currentUserData} params={viewingData} />;
    if (subPage === 'primary-dashboard') return <PrimaryDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'learner-dashboard') return <LearnerDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'primary-admin') return <PrimaryAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'intermediate-admin') return <IntermediateAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'secondary-admin') return <SecondaryAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'university-admin') return <UniversityAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />; 
    if (subPage === 'university-control-panel') return <UniversityControlPanel onBack={() => setSubPage(null)} onNavigate={handleNavigation} />;
    if (subPage === 'learner-admin') return <LearnerAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'admin-logs') return <AdminLogsPage onBack={() => setSubPage(null)} />; 
    if (subPage === 'edu-games') return <EducationalGamesPage onBack={() => setSubPage(null)} />;
    if (subPage === 'telegram-bridge') return <TelegramBridge onBack={() => setSubPage(null)} />;
    if (subPage === 'file-gateway') return <FileGateway onBack={() => { setSubPage(null); window.history.pushState({}, '', '/'); }} fileShortId={viewingData} />;
    if (subPage === 'app-history') return <AppHistoryPage onBack={() => setSubPage(null)} />;
    if (subPage === 'data-manager') return <DataManagerPage onBack={() => setSubPage(null)} />;
    if (subPage === 'system-settings') return <SystemSettingsPage onBack={() => setSubPage(null)} />;
    if (subPage === 'UniDashboardAdmin') return <UniDashboardAdmin onBack={() => setSubPage(null)} userData={currentUserData} />;

    switch (activeTab) {
      case 'home': 
        if (currentUserData?.account_type === 'personal') {
            return <LearnerDashboard onNavigate={handleNavigation} userData={currentUserData} />;
        }
        return <HomePage onNavigate={handleNavigation} accountType={selectedAccountType} userData={currentUserData} branding={{
            ...BRAND,
            ICON_WHITE: systemSettings?.branding?.iconWhite,
            LOGO_ONLY: systemSettings?.branding?.textLogo
        }} />;
      case 'chat': return <ChatPage onNavigate={handleNavigation} onToggleNav={setIsBottomNavVisible} initialChatId={activeChatId} userData={currentUserData} />;
      case 'docs': return <DocumentsPage onNavigate={handleNavigation} />;
      case 'saved': return <EntertainmentPage onNavigate={handleNavigation} userData={currentUserData} />;
      case 'calendar': return <SchedulePage onNavigate={handleNavigation} userData={currentUserData} />;
      case 'profile': return <ProfileDashboard onNavigate={handleNavigation} userData={currentUserData} />;
      default: return <HomePage onNavigate={handleNavigation} accountType={selectedAccountType} userData={currentUserData} branding={{
            ...BRAND,
            ICON_WHITE: systemSettings?.branding?.iconWhite,
            LOGO_ONLY: systemSettings?.branding?.textLogo
        }} />;
    }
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
  
  // Logic: Show maintenance if mode is ON, and user is NOT an admin, 
  // UNLESS we are specifically showing the staff login form to a logged-out user.
  const showMaintenance = systemSettings?.maintenanceMode && !isUserAdmin && !(showStaffLogin && !isLoggedIn);

  const PageLoader = () => (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-10 animate-fade-in">
      <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">جاري تحميل الصفحة...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface dark:bg-gray-950 font-sans flex justify-center items-start transition-colors duration-300" style={{ '--primary-color': BRAND.PRIMARY_COLOR } as any}>
      <DebugMonitor />
      <div className="w-full md:max-w-md bg-white dark:bg-gray-900 min-h-screen shadow-2xl relative flex flex-col overflow-hidden transition-colors duration-300">
        
        {/* Global Professional Maintenance Bar for Admins */}
        {systemSettings?.maintenanceMode && isUserAdmin && (
          <div className="bg-red-600 text-white text-[10px] font-black py-2 px-4 sticky top-0 z-[100] flex items-center justify-between gap-2 shadow-2xl animate-fade-in border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Power className="w-3.5 h-3.5" />
                <div className="absolute inset-0 bg-white rounded-full animate-ping opacity-20"></div>
              </div>
              <span className="tracking-tight text-white">نظام الصيانة نشط حالياً (للمسؤولين فقط)</span>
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
          <Suspense fallback={<PageLoader />}>
            {showMaintenance ? renderMaintenancePage() : (
              (isLoggedIn) ? renderContent() : (
                <div className="h-full flex flex-col justify-center py-10 px-6 bg-white dark:bg-gray-900 relative">
                    {showStaffLogin && systemSettings?.maintenanceMode && (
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
                          <RegisterForm onBack={() => { setRegistrationStep('type-selection'); setInviterData(undefined); }} onSubmit={handleRegistrationSubmit} accountType={selectedAccountType} inviter={inviterData} />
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
          </Suspense>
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

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: any}> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white p-8 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6">
            <X className="w-10 h-10" />
          </div>
          <h1 className="text-xl font-black text-gray-800 mb-2">عذراً، حدث خطأ في النظام</h1>
          <p className="text-xs text-gray-500 mb-6 max-w-xs leading-relaxed">
            حدث خطأ غير متوقع أثناء تحميل الصفحة. يرجى محاولة إعادة تحميل التطبيق.
          </p>
          <div className="bg-gray-50 p-4 rounded-2xl w-full max-w-sm mb-6">
             <p className="text-[10px] font-mono text-red-400 break-all">{this.state.error?.toString()}</p>
          </div>
          <button 
            onClick={() => window.location.reload()} 
            className="px-8 py-3 bg-gray-900 text-white rounded-2xl font-bold text-xs shadow-xl active:scale-95 transition-all"
          >
            إعادة تحميل التطبيق
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const App = () => (
  <ThemeProvider>
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  </ThemeProvider>
);

export default App;
