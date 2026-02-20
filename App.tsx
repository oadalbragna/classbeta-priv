
import React, { useState, useEffect, useRef } from 'react';
import { AuthMode, AccountType, InviterData } from './types';
import AccountSelector from './components/AccountSelector';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import ProfileDashboard from './components/ProfileDashboard';
import HomePage from './components/HomePage';
import DocumentsPage from './components/DocumentsPage';
import ChatPage from './components/ChatPage';
import EntertainmentPage from './components/EntertainmentPage';
import TeacherDashboard from './components/TeacherDashboard';
import TeacherWaitingPage from './components/TeacherWaitingPage';
import AdminDashboard from './components/AdminDashboard';
import OwnerDashboard from './components/OwnerDashboard';
import UniversityDashboard from './components/UniversityDashboard';
import ParentDashboard from './components/ParentDashboard';
import SchedulePage from './components/SchedulePage';
import WalletPage from './components/WalletPage';
import NotificationsPage from './components/NotificationsPage';
import LiveClassPage from './components/LiveClassPage';
import LectureViewPage from './components/LectureViewPage';
import QuizPage from './components/QuizPage';
import CourseSyllabusPage from './components/CourseSyllabusPage';
import UploadLecturePage from './components/UploadLecturePage';
import StudentManagementPage from './components/StudentManagementPage';
import CourseMarketPage from './components/CourseMarketPage';
import AiAssistantPage from './components/AiAssistantPage';
import CommunityPage from './components/CommunityPage';
import CreateQuizPage from './components/CreateQuizPage';
import LeaderboardPage from './components/LeaderboardPage';
import ProposalsPage from './components/ProposalsPage';
import AssignmentPage from './components/AssignmentPage';
import CertificatePage from './components/CertificatePage';
import CourseDetailsPage from './components/CourseDetailsPage';
import ScheduleLiveClassPage from './components/ScheduleLiveClassPage';
import CreateGroupPage from './components/CreateGroupPage';
import PublicProfilePage from './components/PublicProfilePage';
import CheckoutPage from './components/CheckoutPage';
import HelpCenterPage from './components/HelpCenterPage';
import MyCoursesPage from './components/MyCoursesPage';
import CreateStoryPage from './components/CreateStoryPage'; 
import StoryViewerPage from './components/StoryViewerPage';
import DataEndpointPage from './components/DataEndpointPage';
import BanNotice from './components/BanNotice';
import UniversitySelector from './components/UniversitySelector';
import AddUniversityPage from './components/AddUniversityPage';
import StaffManagementPage from './components/StaffManagementPage';
import ClassroomManagementPage from './components/ClassroomManagementPage';
import CourseContentManager from './components/CourseContentManager';
import TeacherCourseManager from './components/TeacherCourseManager';
import AdminMenu from './components/AdminMenu';
import BottomNav from './components/BottomNav';
import IntermediateDashboard from './components/IntermediateDashboard';
import SecondaryDashboard from './components/SecondaryDashboard';
import UniversityStudentDashboard from './components/UniversityStudentDashboard';
import PrimaryDashboard from './components/PrimaryDashboard';
import EducationalGamesPage from './components/EducationalGamesPage';
import PrimaryAdminDashboard from './components/PrimaryAdminDashboard';
import RewardsStorePage from './components/RewardsStorePage';
import LearnerDashboard from './components/LearnerDashboard'; 
import UniversityAdminDashboard from './components/UniversityAdminDashboard'; 
import AdminLogsPage from './components/AdminLogsPage'; 
import TelegramBridge from './components/TelegramBridge';
import FileGateway from './components/FileGateway'; 
import AppHistoryPage from './components/AppHistoryPage'; 
import DataManagerPage from './components/DataManagerPage';
import LearnerAdminDashboard from './components/LearnerAdminDashboard';
import { ThemeProvider } from './contexts/ThemeContext';
import { db, ref, onValue, set, serverTimestamp, get, update, query, orderByChild, equalTo } from './firebase'; 
import { Terminal, X, Trash2, RefreshCcw, Loader2 } from 'lucide-react';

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
  const [banInfo, setBanInfo] = useState<{ type: string; expiry: string } | null>(null);
  const [currentUserData, setCurrentUserData] = useState<any>(null);
  const [viewingProfileData, setViewingProfileData] = useState<any>(null);
  const [viewingData, setViewingData] = useState<any>(null); 
  const [activeChatId, setActiveChatId] = useState<string | null>(null); 
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const [forceTeacherEntry, setForceTeacherEntry] = useState(false);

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
                   const userData = snapshot.val();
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

  const BRAND = { BANNER: "https://i.ibb.co/TxDkzjFk/banner.png" };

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
      'university-selector', 'add-university', 'staff-management', 'classroom-management', 
      'course-content-manager', 'teacher-course-manager', 'admin-menu', 'rewards-store',
      'intermediate-dashboard', 'secondary-dashboard', 'uni-student-dashboard',
      'primary-dashboard', 'edu-games', 'primary-admin', 'university-admin', 'admin-logs', 'learner-dashboard',
      'telegram-bridge', 'file-gateway', 'app-history', 'data-manager', 'learner-admin'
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

    if (subPage === 'notifications') return <NotificationsPage onBack={() => setSubPage(null)} />;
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
    if (subPage === 'owner-dashboard') return <OwnerDashboard onBack={() => setSubPage(null)} />;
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
    if (subPage === 'add-university') return <AddUniversityPage onBack={() => setSubPage(null)} currentUser={currentUserData} />;
    if (subPage === 'rewards-store') return <RewardsStorePage onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'intermediate-dashboard') return <IntermediateDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'secondary-dashboard') return <SecondaryDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'uni-student-dashboard') return <UniversityStudentDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'primary-dashboard') return <PrimaryDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'learner-dashboard') return <LearnerDashboard onNavigate={handleNavigation} userData={viewingData || currentUserData} />;
    if (subPage === 'primary-admin') return <PrimaryAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'university-admin') return <UniversityAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />; 
    if (subPage === 'learner-admin') return <LearnerAdminDashboard onBack={() => setSubPage(null)} userData={currentUserData} />;
    if (subPage === 'admin-logs') return <AdminLogsPage onBack={() => setSubPage(null)} />; 
    if (subPage === 'edu-games') return <EducationalGamesPage onBack={() => setSubPage(null)} />;
    if (subPage === 'telegram-bridge') return <TelegramBridge onBack={() => setSubPage(null)} />;
    if (subPage === 'file-gateway') return <FileGateway onBack={() => { setSubPage(null); window.history.pushState({}, '', '/'); }} fileShortId={viewingData} />;
    if (subPage === 'app-history') return <AppHistoryPage onBack={() => setSubPage(null)} />;
    if (subPage === 'data-manager') return <DataManagerPage onBack={() => setSubPage(null)} />;

    switch (activeTab) {
      case 'home': 
        if (currentUserData?.account_type === 'personal') {
            return <LearnerDashboard onNavigate={handleNavigation} userData={currentUserData} />;
        }
        return <HomePage onNavigate={handleNavigation} accountType={selectedAccountType} userData={currentUserData} />;
      case 'chat': return <ChatPage onNavigate={handleNavigation} onToggleNav={setIsBottomNavVisible} initialChatId={activeChatId} userData={currentUserData} />;
      case 'docs': return <DocumentsPage onNavigate={handleNavigation} />;
      case 'saved': return <EntertainmentPage onNavigate={handleNavigation} userData={currentUserData} />;
      case 'calendar': return <SchedulePage onNavigate={handleNavigation} userData={currentUserData} />;
      case 'profile': return <ProfileDashboard onNavigate={handleNavigation} userData={currentUserData} />;
      default: return <HomePage onNavigate={handleNavigation} accountType={selectedAccountType} userData={currentUserData} />;
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center">
         <div className="mb-8 w-48 h-24 flex items-center justify-center">
            <img src={BRAND.BANNER} alt="ClassEdu" className="w-full h-full object-contain animate-pulse" />
         </div>
         <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  const showBottomNav = isLoggedIn && !subPage && isBottomNavVisible && checkTeacherStatus() !== 'waiting';

  return (
    <div className="min-h-screen bg-surface dark:bg-gray-950 font-sans flex justify-center items-start transition-colors duration-300">
      <DebugMonitor />
      <div className="w-full md:max-w-md bg-white dark:bg-gray-900 min-h-screen shadow-2xl relative flex flex-col overflow-hidden transition-colors duration-300">
        <div className={`flex-1 relative overflow-y-auto no-scrollbar scroll-smooth ${showBottomNav ? 'pb-20' : 'pb-0'}`}>
          {(isLoggedIn) ? renderContent() : (
            <div className="h-full flex flex-col justify-center py-10 px-6 bg-white dark:bg-gray-900">
                {mode === 'register' && registrationStep === 'form' ? (
                  <div className="pb-10">
                      <RegisterForm onBack={handleBackToTypeSelection} onSubmit={handleRegistrationSubmit} accountType={selectedAccountType} inviter={inviterData} />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center animate-fade-in w-full">
                      <div className="mb-10 w-48 h-24 flex items-center justify-center shrink-0">
                           <img src={BRAND.BANNER} alt="ClassEdu" className="w-full h-full object-contain" />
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
          )}
        </div>
        {showBottomNav && <BottomNav activeTab={activeTab} onTabChange={handleNavigation} />}
      </div>
      {banInfo && <BanNotice type={banInfo.type} expiry={banInfo.expiry} onLogout={() => { setBanInfo(null); setIsLoggedIn(false); localStorage.removeItem('classedu_user'); }} />}
    </div>
  );
};

const App = () => (
  <ThemeProvider>
    <AppContent />
  </ThemeProvider>
);

export default App;
