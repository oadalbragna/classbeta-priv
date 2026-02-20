import React, { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'light' | 'dark';
type Lang = 'ar' | 'en';

interface ThemeContextType {
  theme: Theme;
  lang: Lang;
  toggleTheme: () => void;
  setLanguage: (lang: Lang) => void;
  dir: 'rtl' | 'ltr';
  t: (key: string) => string;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Comprehensive dictionary
const translations: Record<string, Record<string, string>> = {
  ar: {
    // Navigation
    'home': 'الرئيسية',
    'chat': 'الدردشة',
    'profile': 'أنا',
    'settings': 'إعدادات',
    'calendar': 'التقويم',
    'saved': 'المحفوظات',
    'docs': 'المقرر',
    
    // Auth & Identity
    'login_title': 'بوابة الدخول',
    'login_subtitle': 'اختر نوع حسابك للمتابعة',
    'login_school': 'تسجيل دخول مدرسي / عام',
    'login_uni': 'تسجيل دخول جامعي',
    'select_uni': 'اختر الجامعة',
    'select_college': 'اختر الكلية',
    'uni_student_id': 'الرقم الجامعي (ID)',
    'password': 'كلمة المرور',
    'email': 'البريد الإلكتروني',
    'login_btn': 'دخول للمنصة',
    'login_uni_btn': 'دخول للنظام الجامعي',
    'no_account': 'ليس لديك حساب؟',
    'join_now': 'انضم إلى عائلة ClassEdu الآن',
    'forgot_pass': 'نسيت كلمة المرور؟',
    'create_account': 'إنشاء حساب جديد',
    'first_name': 'الاسم الاول',
    'last_name': 'الاسم الاخير',
    'username': 'مُعرف المستخدم',
    'phone': 'رقم الهاتف',
    'next': 'التالي',
    'gender_select': 'اختيار الجنس',
    'male': 'ذكر',
    'female': 'أنثى',
    'choose_identity': 'اختر هويتك',
    'student_role': 'طالب مدرسي',
    'teacher_role': 'معلم ممارس',
    'parent_role': 'مستخدم / ولي أمر',
    'uni_role': 'طالب جامعي',

    // Home
    'welcome': 'مرحباً',
    'search_placeholder': 'ابحث في ClassEdu...',
    'new_lectures': 'دروس جديدة',
    'all_lectures': 'كل المحاضرات',
    'latest_docs': 'آخر المرفقات',
    'all_docs': 'كل المستندات',
    'leaderboard': 'المتصدرون',
    'top_participants': 'أفضل المشاركين',
    
    // Profile
    'edit_profile': 'تعديل بيانات الحساب',
    'admin_panel': 'لوحة التحكم والادارة',
    'academic_data': 'البيانات الأكاديمية',
    'social_links': 'الروابط الاجتماعية',
    'friends': 'أصدقائي',
    'groups': 'مجموعاتي',
    'requests': 'طلبات',
    'blocked': 'محظور',
    'app_prefs': 'تفضيلات التطبيق',
    'appearance': 'المظهر والتخصيص',
    'general_settings': 'الإعدادات العامة',
    'font_size': 'حجم النص',
    'account_security': 'الحساب والأمان',
    'change_pass': 'تغيير كلمة المرور',
    'access_code': 'رمز الوصول الآمن',
    'privacy': 'الخصوصية',
    'extra_tools': 'أدوات إضافية',
    'calculator': 'الآلة الحاسبة',
    'beta': 'الإصدار التجريبي',
    'dev_mode': 'وضع المطورين',
    'delete_account': 'حذف الحساب نهائياً',
    'logout': 'تسجيل الخروج',
    
    // Wallet
    'my_wallet': 'محفظتي',
    'current_balance': 'الرصيد الحالي',
    'points': 'نقطة تعليمية',
    'redeem_points': 'استبدال النقاط',
    'ambassador_program': 'برنامج السفراء',
    'invite_code': 'كود الدعوة الخاص بك',
    'share_link': 'مشاركة الرابط',
    'qr_code': 'كود QR',
    'recent_activity': 'النشاط الأخير',
    'total_invited': 'تمت دعوتهم',
    'earned_points': 'نقاط الأرباح',
    'next_goal': 'هدف قادم',

    // Notifications
    'notifications': 'الإشعارات',
    'mark_read': 'تحديد الكل كمقروء',

    // Documents / Schedule
    'today_lectures': 'محاضرات اليوم',
    'filter_all': 'الكل',
    'filter_finished': 'منتهية',
    'filter_upcoming': 'قادمة',
    'filter_live': 'مباشر',
    'join_live': 'انضم للبث المباشر',
    'start_class': 'بدء الحصة',
    'enter_exam': 'دخول الاختبار',
    'attached_files': 'الملفات المرفقة',
    'my_notes': 'ملاحظاتي',
    'write_note': 'اكتب ملاحظات للمذاكرة...',
    'no_lectures': 'لا توجد محاضرات في هذا التصنيف',
    'study_schedule': 'الجدول الدراسي',
    'weekly_schedule': 'الجدول الأسبوعي',
    'lessons_of': 'دروس يوم',
    'week_summary': 'ملخص الأسبوع',
    
    // Chat
    'search_chat': 'بحث عن صديق أو مجموعة...',
    'conversations': 'المحادثات',
    'type_message': 'اكتب رسالة...',
    'new_chat': 'محادثة جديدة',
    'online': 'متصل الآن',
    'member': 'عضو',
    'mute_notif': 'كتم الإشعارات',
    'archive_chat': 'أرشفة',
    'delete_chat': 'حذف الدردشة',
    'report': 'إبلاغ',

    // Saved / Entertainment
    'my_library': 'مكتبتي',
    'saved_desc': 'الدروس والدورات المحفوظة للرجوع إليها',
    'edu_games': 'ألعاب تعليمية',
    'iq_challenge': 'تحدي الذكاء',
    'iq_desc': 'أجب على 10 أسئلة بسرعة',
    'quick_wit': 'سرعة البديهة',
    'quick_wit_desc': 'تحدي الوقت والمفاهيم',
    'play': 'لعب',
    'browse_more': 'تصفح المزيد من الدورات',
    'no_saved': 'لا توجد عناصر محفوظة',

    // Teacher Dashboard
    'dashboard': 'لوحة التحكم',
    'manage_classes': 'إدارة الفصول والدروس',
    'total_earnings': 'إجمالي الأرباح',
    'this_month': 'هذا الشهر',
    'upload_lecture': 'رفع محاضرة',
    'create_quiz': 'إنشاء اختبار',
    'active_student': 'طالب نشط',
    'completed_lesson': 'درس مكتمل',
    'quick_stats': 'إحصائيات فورية',

    // Student Management
    'manage_students': 'إدارة الطلاب',
    'search_student': 'بحث بالاسم أو الرقم...',
    'avg_performance': 'متوسط الأداء',
    'struggling': 'متعثرين',

    // Market
    'course_market': 'سوق الدورات',
    'search_course': 'ابحث عن درس أو دورة...',
    'featured_course': 'دورة مميزة',
    'start_review': 'ابدأ المراجعة',
    'most_requested': 'الأكثر طلباً',
    'view_details': 'عرض التفاصيل',
    
    // Common
    'back': 'رجوع',
    'save': 'حفظ',
    'cancel': 'إلغاء',
    'loading': 'جاري التحميل...',
    'error': 'حدث خطأ',
    'success': 'تم بنجاح',
    'dark_mode': 'الوضع الداكن',
    'light_mode': 'الوضع الفاتح',
    'language': 'اللغة',
    'sunday': 'الأحد',
    'monday': 'الاثنين',
    'tuesday': 'الثلاثاء',
    'wednesday': 'الأربعاء',
    'thursday': 'الخميس',
    'friday': 'الجمعة',
    'saturday': 'السبت',
  },
  en: {
    // Navigation
    'home': 'Home',
    'chat': 'Chat',
    'profile': 'Me',
    'settings': 'Settings',
    'calendar': 'Calendar',
    'saved': 'Saved',
    'docs': 'Docs',

    // Auth & Identity
    'login_title': 'Login Portal',
    'login_subtitle': 'Choose account type to continue',
    'login_school': 'School / General Login',
    'login_uni': 'University Login',
    'select_uni': 'Select University',
    'select_college': 'Select College',
    'uni_student_id': 'Student ID',
    'password': 'Password',
    'email': 'Email',
    'login_btn': 'Login to Platform',
    'login_uni_btn': 'Login to University System',
    'no_account': 'Don\'t have an account?',
    'join_now': 'Join ClassEdu Family Now',
    'forgot_pass': 'Forgot Password?',
    'create_account': 'Create New Account',
    'first_name': 'First Name',
    'last_name': 'Last Name',
    'username': 'Username',
    'phone': 'Phone Number',
    'next': 'Next',
    'gender_select': 'Select Gender',
    'male': 'Male',
    'female': 'Female',
    'choose_identity': 'Choose Identity',
    'student_role': 'School Student',
    'teacher_role': 'Practicing Teacher',
    'parent_role': 'User / Parent',
    'uni_role': 'University Student',

    // Home
    'welcome': 'Welcome',
    'search_placeholder': 'Search in ClassEdu...',
    'new_lectures': 'New Lectures',
    'all_lectures': 'All Lectures',
    'latest_docs': 'Latest Docs',
    'all_docs': 'All Documents',
    'leaderboard': 'Leaderboard',
    'top_participants': 'Top Participants',

    // Profile
    'edit_profile': 'Edit Profile',
    'admin_panel': 'Control & Admin Panel',
    'academic_data': 'Academic Data',
    'social_links': 'Social Links',
    'friends': 'Friends',
    'groups': 'Groups',
    'requests': 'Requests',
    'blocked': 'Blocked',
    'app_prefs': 'App Preferences',
    'appearance': 'Appearance',
    'general_settings': 'General Settings',
    'font_size': 'Font Size',
    'account_security': 'Account & Security',
    'change_pass': 'Change Password',
    'access_code': 'Secure Access PIN',
    'privacy': 'Privacy',
    'extra_tools': 'Extra Tools',
    'calculator': 'Calculator',
    'beta': 'Beta Version',
    'dev_mode': 'Developer Mode',
    'delete_account': 'Delete Account Permanently',
    'logout': 'Logout',

    // Wallet
    'my_wallet': 'My Wallet',
    'current_balance': 'Current Balance',
    'points': 'Points',
    'redeem_points': 'Redeem Points',
    'ambassador_program': 'Ambassador Program',
    'invite_code': 'Your Invite Code',
    'share_link': 'Share Link',
    'qr_code': 'QR Code',
    'recent_activity': 'Recent Activity',
    'total_invited': 'Invited',
    'earned_points': 'Earned Points',
    'next_goal': 'Next Goal',

    // Notifications
    'notifications': 'Notifications',
    'mark_read': 'Mark all as read',

    // Documents / Schedule
    'today_lectures': 'Today\'s Lectures',
    'filter_all': 'All',
    'filter_finished': 'Finished',
    'filter_upcoming': 'Upcoming',
    'filter_live': 'Live',
    'join_live': 'Join Live Stream',
    'start_class': 'Start Class',
    'enter_exam': 'Enter Exam',
    'attached_files': 'Attached Files',
    'my_notes': 'My Notes',
    'write_note': 'Write study notes...',
    'no_lectures': 'No lectures in this category',
    'study_schedule': 'Study Schedule',
    'weekly_schedule': 'Weekly Schedule',
    'lessons_of': 'Lessons of',
    'week_summary': 'Week Summary',

    // Chat
    'search_chat': 'Search friend or group...',
    'conversations': 'Conversations',
    'type_message': 'Type a message...',
    'new_chat': 'New Chat',
    'online': 'Online',
    'member': 'member',
    'mute_notif': 'Mute Notifications',
    'archive_chat': 'Archive',
    'delete_chat': 'Delete Chat',
    'report': 'Report',

    // Saved / Entertainment
    'my_library': 'My Library',
    'saved_desc': 'Saved lessons and courses for reference',
    'edu_games': 'Educational Games',
    'iq_challenge': 'IQ Challenge',
    'iq_desc': 'Answer 10 questions fast',
    'quick_wit': 'Quick Wit',
    'quick_wit_desc': 'Time and concepts challenge',
    'play': 'Play',
    'browse_more': 'Browse More Courses',
    'no_saved': 'No items saved',

    // Teacher Dashboard
    'dashboard': 'Dashboard',
    'manage_classes': 'Manage Classes & Lessons',
    'total_earnings': 'Total Earnings',
    'this_month': 'This Month',
    'upload_lecture': 'Upload Lecture',
    'create_quiz': 'Create Quiz',
    'active_student': 'Active Student',
    'completed_lesson': 'Completed Lesson',
    'quick_stats': 'Quick Stats',

    // Student Management
    'manage_students': 'Student Management',
    'search_student': 'Search by name or ID...',
    'avg_performance': 'Avg Performance',
    'struggling': 'Struggling',

    // Market
    'course_market': 'Course Market',
    'search_course': 'Search for a lesson or course...',
    'featured_course': 'Featured Course',
    'start_review': 'Start Review',
    'most_requested': 'Most Requested',
    'view_details': 'View Details',

    // Common
    'back': 'Back',
    'save': 'Save',
    'cancel': 'Cancel',
    'loading': 'Loading...',
    'error': 'An error occurred',
    'success': 'Success',
    'dark_mode': 'Dark Mode',
    'light_mode': 'Light Mode',
    'language': 'Language',
    'sunday': 'Sunday',
    'monday': 'Monday',
    'tuesday': 'Tuesday',
    'wednesday': 'Wednesday',
    'thursday': 'Thursday',
    'friday': 'Friday',
    'saturday': 'Saturday',
  }
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('theme') as Theme) || 'light';
  });
  
  const [lang, setLang] = useState<Lang>(() => {
    return (localStorage.getItem('lang') as Lang) || 'ar';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = window.document.documentElement;
    const direction = lang === 'ar' ? 'rtl' : 'ltr';
    root.setAttribute('lang', lang);
    root.setAttribute('dir', direction);
    localStorage.setItem('lang', lang);
  }, [lang]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const setLanguage = (newLang: Lang) => {
    setLang(newLang);
  };

  const t = (key: string) => {
    return translations[lang][key] || key;
  };

  return (
    <ThemeContext.Provider value={{ theme, lang, toggleTheme, setLanguage, dir: lang === 'ar' ? 'rtl' : 'ltr', t }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};