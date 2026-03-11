import React, { lazy } from 'react';

// Lazy-loaded components grouped by domain
// AUTH
const LoginPage = lazy(() => import('../components/auth/LoginForm'));
const RegisterPage = lazy(() => import('../components/auth/RegisterForm'));
const AccountSelector = lazy(() => import('../components/auth/AccountSelector'));

// SHARED
const HomePage = lazy(() => import('../components/shared/HomePage'));
const ChatPage = lazy(() => import('../components/shared/ChatPage'));
const ProfileDashboard = lazy(() => import('../components/shared/ProfileDashboard'));
const NotificationsPage = lazy(() => import('../components/shared/NotificationsPage'));
const WalletPage = lazy(() => import('../components/shared/WalletPage'));
const EntertainmentPage = lazy(() => import('../components/shared/EntertainmentPage'));
const HelpCenterPage = lazy(() => import('../components/shared/HelpCenterPage'));
const MapsPage = lazy(() => import('../components/shared/MapsPage'));
const WebViewDebugPage = lazy(() => import('../components/shared/WebViewDebugPage'));
const EducationalGamesPage = lazy(() => import('../components/shared/EducationalGamesPage'));
const LeaderboardPage = lazy(() => import('../components/shared/LeaderboardPage'));
const RewardsStorePage = lazy(() => import('../components/shared/RewardsStorePage'));
const SchedulePage = lazy(() => import('../components/shared/SchedulePage'));
const CheckoutPage = lazy(() => import('../components/shared/CheckoutPage'));
const PublicProfilePage = lazy(() => import('../components/shared/PublicProfilePage'));
const CreateGroupPage = lazy(() => import('../components/shared/CreateGroupPage'));
const CreateStoryPage = lazy(() => import('../components/shared/CreateStoryPage'));
const StoryViewerPage = lazy(() => import('../components/shared/StoryViewerPage'));
const AiAssistantPage = lazy(() => import('../components/shared/AiAssistantPage'));
const CommunityPage = lazy(() => import('../components/shared/CommunityPage'));
const CourseMarketPage = lazy(() => import('../components/shared/CourseMarketPage'));
const TelegramBridge = lazy(() => import('../components/shared/TelegramBridge'));
const FileGateway = lazy(() => import('../components/shared/FileGateway'));
const AppHistoryPage = lazy(() => import('../components/shared/AppHistoryPage'));

// ADMIN
const AdminDashboard = lazy(() => import('../components/admin/AdminDashboard'));
const OwnerDashboard = lazy(() => import('../components/admin/OwnerDashboard'));
const UniversityDashboard = lazy(() => import('../components/admin/UniversityDashboard'));
const DataEndpointPage = lazy(() => import('../components/admin/DataEndpointPage'));
const ProposalsPage = lazy(() => import('../components/admin/ProposalsPage'));
const AddUniversityPage = lazy(() => import('../components/admin/AddUniversityPage'));
const AddPrivateSchoolPage = lazy(() => import('../components/admin/AddPrivateSchoolPage'));
const UniversitySelector = lazy(() => import('../components/admin/UniversitySelector'));
const StaffManagementPage = lazy(() => import('../components/admin/StaffManagementPage'));
const ClassroomManagementPage = lazy(() => import('../components/admin/ClassroomManagementPage'));
const CourseContentManager = lazy(() => import('../components/admin/CourseContentManager'));
const AdminMenu = lazy(() => import('../components/admin/AdminMenu'));
const StageAdminDashboard = lazy(() => import('../components/admin/StageAdminDashboard'));
const LearnerAdminDashboard = lazy(() => import('../components/admin/LearnerAdminDashboard'));
const UniversityAdminDashboard = lazy(() => import('../components/admin/UniversityAdminDashboard'));
const AdminLogsPage = lazy(() => import('../components/admin/AdminLogsPage'));
const UniversityControlPanel = lazy(() => import('../components/admin/UniversityControlPanel'));
const SystemSettingsPage = lazy(() => import('../components/admin/SystemSettingsPage'));
const UniDashboardAdmin = lazy(() => import('../components/admin/UniDashboardAdmin'));
const DataManagerPage = lazy(() => import('../components/admin/DataManagerPage'));

// STUDENT
const PrimaryDashboard = lazy(() => import('../components/student/PrimaryDashboard'));
const IntermediateDashboard = lazy(() => import('../components/student/IntermediateDashboard'));
const SecondaryDashboard = lazy(() => import('../components/student/SecondaryDashboard'));
const UniversityStudentDashboard = lazy(() => import('../components/student/UniversityStudentDashboard'));
const LearnerDashboard = lazy(() => import('../components/student/LearnerDashboard'));
const MyCoursesPage = lazy(() => import('../components/student/MyCoursesPage'));
const DocumentsPage = lazy(() => import('../components/student/DocumentsPage'));
const PrimaryProfilePage = lazy(() => import('../components/student/PrimaryProfilePage'));
const SecondaryProfilePage = lazy(() => import('../components/student/SecondaryProfilePage'));
const UniversityProfilePage = lazy(() => import('../components/student/UniversityProfilePage'));
const UniversityResultPage = lazy(() => import('../components/student/UniversityResultPage'));

// TEACHER
const TeacherDashboard = lazy(() => import('../components/teacher/TeacherDashboard'));
const TeacherCourseManager = lazy(() => import('../components/teacher/TeacherCourseManager'));
const TeacherWaitingPage = lazy(() => import('../components/teacher/TeacherWaitingPage'));
const TeacherRatingPage = lazy(() => import('../components/teacher/TeacherRatingPage'));
const UploadLecturePage = lazy(() => import('../components/teacher/UploadLecturePage'));
const StudentManagementPage = lazy(() => import('../components/teacher/StudentManagementPage'));
const CreateQuizPage = lazy(() => import('../components/teacher/CreateQuizPage'));
const LiveClassPage = lazy(() => import('../components/teacher/LiveClassPage'));

// COURSE (Shared content viewers)
const LectureViewPage = lazy(() => import('../components/course/LectureViewPage'));
const QuizPage = lazy(() => import('../components/course/QuizPage'));
const CourseSyllabusPage = lazy(() => import('../components/course/CourseSyllabusPage'));
const AssignmentPage = lazy(() => import('../components/course/AssignmentPage'));
const CertificatePage = lazy(() => import('../components/course/CertificatePage'));
const CourseDetailsPage = lazy(() => import('../components/course/CourseDetailsPage'));
const ScheduleLiveClassPage = lazy(() => import('../components/course/ScheduleLiveClassPage'));

// PRIVATE SCHOOL
const PrivateSchoolNavigator = lazy(() => import('../components/private-school/PrivateSchoolNavigator'));
const PrivateSchoolDashboard = lazy(() => import('../components/private-school/PrivateSchoolDashboard'));
const PrivateSchoolAttendancePage = lazy(() => import('../components/private-school/PrivateSchoolAttendancePage'));
const PrivateSchoolResultsPage = lazy(() => import('../components/private-school/PrivateSchoolResultsPage'));
const PrivateSchoolLiveSetup = lazy(() => import('../components/private-school/PrivateSchoolLiveSetup'));
const PrivateSchoolLiveView = lazy(() => import('../components/private-school/PrivateSchoolLiveView'));
const PrivateSchoolExamSetup = lazy(() => import('../components/private-school/PrivateSchoolExamSetup'));
const PrivateSchoolExamView = lazy(() => import('../components/private-school/PrivateSchoolExamView'));
const PrivateSchoolSummaryCenter = lazy(() => import('../components/private-school/PrivateSchoolSummaryCenter'));
const PrivateSchoolSummaryUpload = lazy(() => import('../components/private-school/PrivateSchoolSummaryUpload'));
const PrivateSchoolRegistration = lazy(() => import('../components/private-school/PrivateSchoolRegistration'));
const PrivateSchoolTeacherManager = lazy(() => import('../components/private-school/PrivateSchoolTeacherManager'));

export const RouteMap: Record<string, React.LazyExoticComponent<React.FC<any>>> = {
  'home': HomePage,
  'docs': MyCoursesPage,
  'documents': DocumentsPage,
  'chat': ChatPage,
  'profile': ProfileDashboard,
  'entertainment': EntertainmentPage,
  'saved': EntertainmentPage,
  'teacher-dashboard': TeacherDashboard,
  'admin-dashboard': AdminDashboard,
  'owner-dashboard': OwnerDashboard,
  'university-dashboard': UniversityDashboard,
  'parent-dashboard': OwnerDashboard, // Fallback
  'schedule': SchedulePage,
  'calendar': SchedulePage,
  'wallet': WalletPage,
  'notifications': NotificationsPage,
  'live-class': LiveClassPage,
  'lecture-view': LectureViewPage,
  'quiz': QuizPage,
  'quiz-page': QuizPage,
  'syllabus': CourseSyllabusPage,
  'course-syllabus': CourseSyllabusPage,
  'upload-lecture': UploadLecturePage,
  'student-management': StudentManagementPage,
  'course-market': CourseMarketPage,
  'courses': CourseMarketPage,
  'ai-assistant': AiAssistantPage,
  'community': CommunityPage,
  'create-quiz': CreateQuizPage,
  'leaderboard': LeaderboardPage,
  'proposals': ProposalsPage,
  'assignments': AssignmentPage,
  'assignment': AssignmentPage,
  'certificates': CertificatePage,
  'certificate': CertificatePage,
  'course-details': CourseDetailsPage,
  'schedule-live': ScheduleLiveClassPage,
  'schedule-live-class': ScheduleLiveClassPage,
  'create-group': CreateGroupPage,
  'public-profile': PublicProfilePage,
  'checkout': CheckoutPage,
  'help-center': HelpCenterPage,
  'my-courses': MyCoursesPage,
  'create-story': CreateStoryPage,
  'story-viewer': StoryViewerPage,
  'data-endpoint': DataEndpointPage,
  'university-selector': UniversitySelector,
  'add-university': AddUniversityPage,
  'add-private-school': AddPrivateSchoolPage,
  'private-school-navigator': PrivateSchoolNavigator,
  'private-school-dashboard': PrivateSchoolDashboard,
  'private-school-attendance': PrivateSchoolAttendancePage,
  'private-school-results': PrivateSchoolResultsPage,
  'private-school-live-setup': PrivateSchoolLiveSetup,
  'private-school-live-view': PrivateSchoolLiveView,
  'private-school-exam-setup': PrivateSchoolExamSetup,
  'private-school-exam-view': PrivateSchoolExamView,
  'private-school-summaries': PrivateSchoolSummaryCenter,
  'private-school-summary-center': PrivateSchoolSummaryCenter,
  'private-school-summary-upload': PrivateSchoolSummaryUpload,
  'teacher-rating': TeacherRatingPage,
  'staff-management': StaffManagementPage,
  'classroom-management': ClassroomManagementPage,
  'admin-menu': AdminMenu,
  'settings': AdminMenu,
  'course-manager': CourseContentManager,
  'course-content-manager': CourseContentManager,
  'teacher-course-manager': TeacherCourseManager,
  'intermediate-dashboard': IntermediateDashboard,
  'secondary-dashboard': SecondaryDashboard,
  'uni-student-dashboard': UniversityStudentDashboard,
  'primary-dashboard': PrimaryDashboard,
  'edu-games': EducationalGamesPage,
  'stage-admin-dashboard': StageAdminDashboard,
  'primary-admin': StageAdminDashboard,
  'intermediate-admin': StageAdminDashboard,
  'secondary-admin': StageAdminDashboard,
  'rewards-store': RewardsStorePage,
  'learner-dashboard': LearnerDashboard,
  'university-admin': UniversityAdminDashboard,
  'uni-admin-dashboard': UniversityAdminDashboard,
  'admin-logs': AdminLogsPage,
  'telegram-bridge': TelegramBridge,
  'file-gateway': FileGateway,
  'app-history': AppHistoryPage,
  'data-manager': DataManagerPage,
  'learner-admin': LearnerAdminDashboard,
  'learner-admin-dashboard': LearnerAdminDashboard,
  'university-control-panel': UniversityControlPanel,
  'uni-control-panel': UniversityControlPanel,
  'system-settings': SystemSettingsPage,
  'uni-dashboard-admin': UniDashboardAdmin,
  'UniDashboardAdmin': UniDashboardAdmin,
  'private-school-registration': PrivateSchoolRegistration,
  'private-school-teacher-manager': PrivateSchoolTeacherManager,
  'maps': MapsPage,
  'webview-debug': WebViewDebugPage,
};
