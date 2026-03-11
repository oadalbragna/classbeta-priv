
import React, { useState, useEffect } from 'react';
import { 
  Users, AtSign, Bug, UserCircle, Lock, Trash2, 
  Type, Award, GraduationCap,
  Edit3, Mail, Phone, Sparkles, Star, ShieldCheck,
  Palette, Smartphone, Languages, FlaskConical, EyeOff,
  ArrowRight, LayoutDashboard, ShieldAlert, Building2, User, Globe, School,
  LayoutGrid, Settings2, Calculator, Home, Shield, CheckCircle2
} from 'lucide-react';
import { 
  EditProfileView, ChangePasswordView, DeleteAccountView, AccessCodeView, 
  CalculatorView, FontSizeView, BetaView, DebugView,
  PrivacyView, AppearanceView, GeneralSettingsView, FriendsView, GroupsView, RequestsView
} from './SettingsViews';
import CertificatePage from '../course/CertificatePage';
import GradesPage from './GradesPage';
import PrivateSchoolIDCard from '../private-school/PrivateSchoolIDCard';
import { auth, db, ref, onValue } from '../../firebase'; // Import db and ref
import { useTheme } from '../../contexts/ThemeContext';

// Brand Assets
const BRAND = {
  LOGO_ONLY: "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png"
};

// ... (StatBox and SettingItem components remain unchanged)
const StatBox: React.FC<{ 
  count?: number | string; 
  label: string; 
  icon?: React.ReactNode; 
  color?: string;
  onClick?: () => void;
}> = ({ count, label, icon, color = "bg-primary", onClick }) => (
  <div 
    onClick={onClick}
    className={`flex flex-col items-center justify-center border border-gray-200 dark:border-gray-700 rounded-2xl p-2 min-w-[85px] h-20 bg-white dark:bg-gray-800 shadow-sm transition-all ${onClick ? 'cursor-pointer active:scale-95 hover:border-primary/30' : ''}`}
  >
    {icon ? (
      <div className={`w-8 h-8 ${color} rounded-xl flex items-center justify-center text-white mb-1`}>
        {icon}
      </div>
    ) : (
      <div className={`w-8 h-8 ${color} rounded-xl flex items-center justify-center text-white font-black text-lg mb-1`}>
        {count}
      </div>
    )}
    <span className="text-[10px] text-gray-500 dark:text-gray-400 text-center font-bold leading-tight">{label}</span>
  </div>
);

const SettingItem: React.FC<{ 
  title: string; 
  desc: string; 
  icon: React.ReactNode; 
  color?: string;
  onClick?: () => void;
  dir?: string;
}> = ({ title, desc, icon, color = "text-primary bg-primary/10", onClick, dir }) => (
  <div 
    onClick={onClick}
    className={`w-full border border-gray-100 dark:border-gray-700 rounded-[1.2rem] p-4 flex items-center justify-between bg-white dark:bg-gray-800 mb-3 shadow-sm ${onClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 active:scale-[0.99] transition-all' : ''}`}
  >
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
       {icon}
    </div>
    <div className={`flex-1 mx-3 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
      <h3 className="font-black text-gray-700 dark:text-gray-200 text-sm">{title}</h3>
      <p className="text-[10px] text-gray-400 font-bold leading-snug">{desc}</p>
    </div>
    <div className="text-gray-300 dark:text-gray-600">
      <ArrowRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
    </div>
  </div>
);

interface ProfileDashboardProps {
  onNavigate?: (page: string) => void;
  userData?: any;
}

const ProfileDashboard: React.FC<ProfileDashboardProps> = ({ onNavigate, userData }) => {
  const { t, dir } = useTheme();
  const [activeView, setActiveView] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);

  // Verification Check
  useEffect(() => {
    if (userData?.user_id) {
      const verifyRef = ref(db, `sys/system/auth/verified_users/${userData.user_id}`);
      onValue(verifyRef, (snap) => {
         setIsVerified(snap.val() === true);
      });
    }
  }, [userData]);

  const userProfile = {
    name: userData?.display_name || "مستخدم ClassEdu",
    role: userData?.is_type === 'student' ? t('student_role') : userData?.is_type === 'tetcher' ? t('teacher_role') : t('parent_role'),
    bio: userData?.bio || "لا توجد نبذة تعريفية مضافة حالياً.",
    avatar: userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=Mubarak&backgroundColor=b6e3f4",
    email: userData?.user_email || "example@email.com",
    phone: userData?.phone_number || "غير مسجل",
    points: userData?.points_balance || 0,
    subscription: {
        type: userData?.invite === 'true' ? 'invited' : 'regular',
        inviter: userData?.invite_key || null,
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('classedu_user');
      window.location.reload();
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  const renderActiveView = () => {
    switch (activeView) {
      case 'edit-profile': return <EditProfileView onBack={() => setActiveView(null)} userData={userData} />;
      case 'change-password': return <ChangePasswordView onBack={() => setActiveView(null)} />;
      case 'delete-account': return <DeleteAccountView onBack={() => setActiveView(null)} />;
      case 'access-code': return <AccessCodeView onBack={() => setActiveView(null)} />;
      case 'calculator': return <CalculatorView onBack={() => setActiveView(null)} />;
      case 'font-size': return <FontSizeView onBack={() => setActiveView(null)} />;
      case 'beta': return <BetaView onBack={() => setActiveView(null)} />;
      case 'debug': return <DebugView onBack={() => setActiveView(null)} />;
      case 'privacy': return <PrivacyView onBack={() => setActiveView(null)} userData={userData} />;
      case 'appearance': return <AppearanceView onBack={() => setActiveView(null)} userData={userData} />;
      case 'general': return <GeneralSettingsView onBack={() => setActiveView(null)} userData={userData} />;
      case 'friends': return <FriendsView onBack={() => setActiveView(null)} userData={userData} onNavigate={onNavigate} />;
      case 'groups': return <GroupsView onBack={() => setActiveView(null)} onNavigate={onNavigate} />;
      case 'requests': return <RequestsView onBack={() => setActiveView(null)} />;
      // Updated: Pass userData to data-dependent pages
      case 'certificates': return <CertificatePage onBack={() => setActiveView(null)} userData={userData} />;
      case 'grades': return <GradesPage onBack={() => setActiveView(null)} userData={userData} />;
      case 'id-card': return <PrivateSchoolIDCard onBack={() => setActiveView(null)} userData={userData} />;
      default: return null;
    }
  };

  if (activeView) return <div className="min-h-full bg-gray-50 dark:bg-gray-950 p-4 animate-fade-in">{renderActiveView()}</div>;

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-3 space-y-6 animate-fade-in min-h-full bg-gray-50 dark:bg-gray-950">
      
      {/* Header with Home Button */}
      <div className="flex justify-between items-center mb-2 px-2">
         {onNavigate && (
            <button 
              onClick={() => onNavigate('home')} 
              className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-sm text-gray-500 hover:text-primary transition-colors border border-gray-100 dark:border-gray-700"
            >
               <Home className="w-5 h-5" />
            </button>
         )}
      </div>

      {/* Profile Header Card */}
      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-[2.5rem] p-6 shadow-sm relative overflow-hidden text-center">
         <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-primary/10 to-transparent"></div>
         <img src={BRAND.LOGO_ONLY} className="absolute -right-10 top-4 w-32 opacity-5 rotate-12 pointer-events-none" alt="Brand" />

         <div className="relative z-10 flex flex-col items-center">
            <div className="relative mb-4">
               <div className="w-32 h-32 rounded-[2.5rem] border-4 border-white dark:border-gray-700 shadow-xl p-1 bg-white dark:bg-gray-700 overflow-hidden transform rotate-2">
                  <img src={userProfile.avatar} alt="Profile" className="w-full h-full rounded-[2rem] object-cover" />
               </div>
               <button
                 onClick={() => setActiveView('edit-profile')}
                 className="absolute -bottom-2 -right-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 p-2.5 rounded-2xl border-4 border-white dark:border-gray-700 hover:bg-black transition-colors shadow-lg"
               >
                 <Edit3 className="w-4 h-4" />
               </button>
            </div>

            <div className="flex items-center gap-1.5 justify-center mb-1">
               <h2 className="text-2xl font-black text-gray-800 dark:text-white">{userProfile.name}</h2>
               {isVerified && <CheckCircle2 className="w-5 h-5 text-blue-500 fill-blue-50" />}
            </div>
            
            <div className="flex items-center gap-2 mb-4">
                <span className="bg-primary/10 text-primary text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest">{userProfile.role}</span>
                {userData?.account_type === 'private_school' && (
                    <div className="bg-purple-50 text-purple-600 text-[10px] px-3 py-1 rounded-full font-black flex items-center gap-1 border border-purple-100 shadow-sm">
                        <Star className="w-3 h-3 fill-current" />
                        {userProfile.points} جوهرة
                    </div>
                )}
                {userProfile.subscription.type === 'invited' && (
                    <div className="bg-orange-50 text-orange-600 text-[10px] px-3 py-1 rounded-full font-black flex items-center gap-1 border border-orange-100 shadow-sm">
                        <Sparkles className="w-3 h-3" />
                        عضوية الدعوات
                    </div>
                )}
            </div>

            <button 
              onClick={() => setActiveView('edit-profile')}
              className="w-full bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 py-3 rounded-2xl border border-gray-100 dark:border-gray-600 mb-6 flex items-center justify-center gap-2 transition-colors"
            >
               <span className="text-xs font-black text-gray-600 dark:text-gray-300">{t('edit_profile')}</span>
               <UserCircle className="w-4 h-4 text-gray-400" />
            </button>

            <div className="flex flex-wrap justify-center gap-2 w-full">
               <div className="flex items-center gap-2 bg-white dark:bg-gray-700 px-4 py-2 rounded-2xl text-[10px] font-black text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-gray-600 shadow-sm">
                  <Phone className="w-3 h-3 text-gray-300" />
                  <span className="dir-ltr">{userProfile.phone}</span>
               </div>
               <div className="flex items-center gap-2 bg-white dark:bg-gray-700 px-4 py-2 rounded-2xl text-[10px] font-black text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-gray-600 shadow-sm">
                  <Mail className="w-3 h-3 text-gray-300" />
                  <span className="truncate max-w-[150px]">{userProfile.email}</span>
               </div>
            </div>
         </div>
      </div>

      {/* Unified Administration Entry Point */}
      <div className="space-y-3">
         <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>{t('admin_panel')}</h3>
         <button 
            onClick={() => onNavigate && onNavigate('admin-menu')}
            className="w-full bg-gradient-to-r from-gray-900 to-gray-800 text-white p-5 rounded-[2.2rem] shadow-xl flex items-center justify-between group hover:shadow-primary/10 transition-all border border-white/5 relative overflow-hidden"
         >
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
            <div className={`flex items-center gap-3 ${dir === 'rtl' ? 'order-2' : 'order-1'}`}>
               <div className="bg-primary p-3 rounded-2xl shadow-lg z-10">
                  <LayoutGrid className="w-6 h-6 text-white" />
               </div>
               <div className={`${dir === 'rtl' ? 'text-right' : 'text-left'} z-10`}>
                  <span className="block text-sm font-black tracking-tight">{t('admin_panel')}</span>
                  <span className="text-[10px] text-white/50 font-bold">الوصول السريع لجميع أدوات التحكم</span>
               </div>
            </div>
            <ArrowRight className={`w-5 h-5 text-gray-500 group-hover:text-primary transition-all ${dir === 'rtl' ? 'rotate-180 order-1 group-hover:translate-x-[-4px]' : 'order-2 group-hover:translate-x-[4px]'}`} />
         </button>
         
         <button 
            onClick={() => onNavigate && onNavigate('university-selector')}
            className="w-full bg-white dark:bg-gray-800 p-4 rounded-[1.8rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all"
         >
            <div className={`flex items-center gap-3 ${dir === 'rtl' ? 'order-2' : 'order-1'}`}>
               <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-primary">
                  <GraduationCap className="w-5 h-5" />
               </div>
               <div className={`${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
                  <span className="block text-xs font-black text-gray-700 dark:text-gray-200">{t('academic_data')}</span>
                  <span className="text-[9px] text-gray-400">تعديل المسار الجامعي الحالي</span>
               </div>
            </div>
            <ArrowRight className={`w-4 h-4 text-gray-300 transition-transform ${dir === 'rtl' ? 'rotate-180 order-1' : 'order-2'}`} />
         </button>
      </div>

      {/* Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center mb-4 gap-3 justify-start">
          <div className="bg-primary p-2 rounded-xl text-white">
            <img src={BRAND.LOGO_ONLY} className="w-6 h-6 object-contain brightness-0 invert" alt="Logo" />
          </div>
          <div className={`${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
            <h2 className="text-lg font-black text-gray-800 dark:text-white">{t('social_links')}</h2>
            <p className="text-[10px] text-gray-400 font-bold leading-tight">تواصل مع زملائك في ClassEdu</p>
          </div>
        </div>
        
        <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar pb-1">
          <StatBox count={17} label={t('friends')} onClick={() => setActiveView('friends')} />
          <StatBox count={5} label={t('groups')} onClick={() => setActiveView('groups')} />
          <StatBox label={t('requests')} icon={<AtSign className="w-5 h-5" />} color="bg-blue-500" onClick={() => setActiveView('requests')} />
          <StatBox count={4} label={t('blocked')} onClick={() => setActiveView('privacy')} color="bg-red-500" />
        </div>
      </div>

      {/* Settings Grid */}
      <div className="space-y-6">
        <div>
            <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 px-2 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>{t('app_prefs')}</h3>
            <SettingItem title={t('appearance')} desc="الوضع الليلي، الألوان، الخطوط" icon={<Palette className="w-5 h-5" />} onClick={() => setActiveView('appearance')} dir={dir} />
            <SettingItem title={t('general_settings')} desc="اللغة، الإشعارات، الصوت" icon={<Settings2 className="w-5 h-5" />} onClick={() => setActiveView('general')} dir={dir} />
            <SettingItem title={t('font_size')} desc="تكبير/تصغير خطوط التطبيق" icon={<Type className="w-5 h-5" />} onClick={() => setActiveView('font-size')} dir={dir} />
        </div>

        {/* Added Educational Section */}
        <div>
            <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 px-2 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>سجلي الأكاديمي</h3>
            {userData?.account_type === 'private_school' && (
                <SettingItem title="بطاقة الهوية الرقمية" desc="عرض بطاقة هويتك المدرسية" icon={<ShieldCheck className="w-5 h-5" />} onClick={() => setActiveView('id-card')} dir={dir} />
            )}
            <SettingItem title="الشهادات" desc="عرض وتنزيل شهاداتك" icon={<Award className="w-5 h-5" />} onClick={() => setActiveView('certificates')} dir={dir} />
            <SettingItem 
                title="الدرجات" 
                desc="سجل الدرجات والمعدل التراكمي" 
                icon={<Calculator className="w-5 h-5" />} 
                onClick={() => {
                    if (userData?.account_type === 'private_school') {
                        onNavigate && onNavigate('private-school-results');
                    } else {
                        setActiveView('grades');
                    }
                }} 
                dir={dir} 
            />
        </div>

        <div>
            <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 px-2 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>{t('account_security')}</h3>
            <SettingItem title={t('change_pass')} desc="تحديث كلمة المرور" icon={<Lock className="w-5 h-5" />} onClick={() => setActiveView('change-password')} dir={dir} />
            <SettingItem title={t('privacy')} desc="إعدادات الظهور والخصوصية" icon={<Shield className="w-5 h-5" />} onClick={() => setActiveView('privacy')} dir={dir} />
            <SettingItem title={t('access_code')} desc="تأمين التطبيق برمز PIN" icon={<ShieldAlert className="w-5 h-5" />} onClick={() => setActiveView('access-code')} dir={dir} />
            <SettingItem title={t('delete_account')} desc="حذف الحساب والبيانات" icon={<Trash2 className="w-5 h-5 text-red-500" />} color="text-red-500 bg-red-50" onClick={() => setActiveView('delete-account')} dir={dir} />
        </div>

        <div>
            <h3 className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 px-2 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>{t('extra_tools')}</h3>
            <SettingItem title={t('calculator')} desc="حاسبة علمية مدمجة" icon={<Calculator className="w-5 h-5" />} onClick={() => setActiveView('calculator')} dir={dir} />
            <SettingItem title={t('beta')} desc="تجربة الميزات الجديدة" icon={<FlaskConical className="w-5 h-5" />} onClick={() => setActiveView('beta')} dir={dir} />
            <SettingItem title={t('dev_mode')} desc="سجلات النظام والأخطاء" icon={<Bug className="w-5 h-5" />} onClick={() => setActiveView('debug')} dir={dir} />
        </div>

        <button 
          onClick={handleLogout}
          className="w-full bg-red-50 dark:bg-red-900/10 text-red-500 font-black py-4 rounded-[1.8rem] flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors shadow-sm"
        >
           <Trash2 className="w-5 h-5" />
           {t('logout')}
        </button>
      </div>
    </div>
  );
};

export default ProfileDashboard;
