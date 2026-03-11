import React, { useState, useEffect, useRef } from 'react';
import { Loader2, LogIn, AlertCircle, ShieldCheck, Building2, School, GraduationCap, ChevronLeft, ArrowRight, Lock, User, RefreshCw, Briefcase, EyeOff, Eye, Maximize2 } from 'lucide-react';
import { 
  db, 
  ref, get, query, orderByChild, equalTo, onValue, set, serverTimestamp 
} from '../../firebase';
import ForgotPasswordDialog from './ForgotPasswordDialog';
import { useTheme } from '../../contexts/ThemeContext';

interface LoginFormProps {
  onLogin?: (userData: any) => void;
  onRegisterClick?: () => void;
  onBanDetected?: (banData: any) => void;
}

type LoginStep = 
  | 'portal-choice' 
  | 'school-path-choice' 
  | 'public-role-choice' 
  | 'private-school-list' 
  | 'private-role-choice' 
  | 'uni-list' 
  | 'uni-role-choice' 
  | 'college-select' 
  | 'standard-login' 
  | 'uni-login';

const LoginForm: React.FC<LoginFormProps> = ({ onLogin, onRegisterClick, onBanDetected }) => {
  const { t, dir } = useTheme();
  const [step, setStep] = useState<LoginStep>('portal-choice');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotDialog, setShowForgotDialog] = useState(false);

  const [universities, setUniversities] = useState<any[]>([]);
  const [privateSchools, setPrivateSchools] = useState<any[]>([]);
  const [unisLoading, setUnisLoading] = useState(false);
  
  // New selection states
  const [selectedPortal, setSelectedPortal] = useState<'school' | 'university' | null>(null);
  const [selectedSchoolType, setSelectedSchoolType] = useState<'public' | 'private' | null>(null);
  const [selectedRole, setSelectedRole] = useState<'student' | 'staff' | null>(null);
  const [selectedUniId, setSelectedUniId] = useState<string | null>(null);
  const [selectedCollegeId, setSelectedCollegeId] = useState<string | null>(null);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  
  const [dynamicColor, setDynamicColor] = useState('#1e3a8a');

  // استعادة البوابة المحفوظة
  useEffect(() => {
    const lastStep = localStorage.getItem('last_login_step') as LoginStep;
    const lastPortal = localStorage.getItem('last_portal');
    const lastSchoolType = localStorage.getItem('last_school_type');
    const lastRole = localStorage.getItem('last_role');
    const lastUniId = localStorage.getItem('last_uni_id');
    const lastSchoolId = localStorage.getItem('last_school_id');

    if (lastStep && lastStep !== 'portal-choice') {
      setSelectedPortal(lastPortal as any);
      setSelectedSchoolType(lastSchoolType as any);
      setSelectedRole(lastRole as any);
      setSelectedUniId(lastUniId);
      setSelectedSchoolId(lastSchoolId);
      setStep(lastStep);
    }
  }, []);

  const saveStep = (newStep: LoginStep) => {
    setStep(newStep);
    localStorage.setItem('last_login_step', newStep);
    localStorage.setItem('last_portal', selectedPortal || '');
    localStorage.setItem('last_school_type', selectedSchoolType || '');
    localStorage.setItem('last_role', selectedRole || '');
    localStorage.setItem('last_uni_id', selectedUniId || '');
    localStorage.setItem('last_school_id', selectedSchoolId || '');
  };

  const resetPortal = () => {
    localStorage.removeItem('last_login_step');
    localStorage.removeItem('last_portal');
    localStorage.removeItem('last_school_type');
    localStorage.removeItem('last_role');
    localStorage.removeItem('last_uni_id');
    localStorage.removeItem('last_school_id');
    setStep('portal-choice');
    setSelectedPortal(null);
    setSelectedSchoolType(null);
    setSelectedRole(null);
    setSelectedUniId(null);
    setSelectedSchoolId(null);
  };

  useEffect(() => {
    setUnisLoading(true);
    const uniRef = ref(db, 'edu/univ/universities_list');
    onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setUniversities(Object.values(data).filter((item: any) => item && typeof item === 'object'));
      }
      setUnisLoading(false);
    });

    const schoolsRef = ref(db, 'edu/priv_sch/list');
    onValue(schoolsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setPrivateSchools(Object.entries(data).map(([id, val]: any) => ({ id, ...val })));
      }
    });
  }, []);

  const currentUni = universities.find(u => u.university_id === selectedUniId);
  const colleges = currentUni?.colleges ? Object.values(currentUni.colleges) : [];
  const currentCollege = colleges.find((c: any) => c.college_id === selectedCollegeId) as any;
  const currentPrivateSchool = privateSchools.find(s => s.id === selectedSchoolId);

  const identity = {
    logo: selectedPortal === 'university' ? (currentCollege?.college_logo || currentUni?.branding?.logo || '') : (currentPrivateSchool?.school_logo || ''),
    image: selectedPortal === 'university' ? (currentCollege?.college_image || currentUni?.branding?.hero_bg || '') : (currentPrivateSchool?.school_image || ''),
    uniLogo: currentUni?.branding?.logo || '',
    schoolName: currentPrivateSchool?.school_name || currentPrivateSchool?.name || ''
  };

  useEffect(() => {
    if (identity.logo) {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.src = identity.logo;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 10;
        canvas.height = 10;
        ctx?.drawImage(img, 0, 0, 10, 10);
        const data = ctx?.getImageData(0, 0, 10, 10).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < (data?.length || 0); i += 4) {
          r += data![i]; g += data![i+1]; b += data![i+2];
        }
        const count = (data?.length || 0) / 4;
        const avgR = Math.round(r / count);
        const avgG = Math.round(g / count);
        const avgB = Math.round(b / count);
        const brightness = (avgR * 299 + avgG * 587 + avgB * 114) / 1000;
        if (brightness > 200) setDynamicColor(`rgb(${Math.max(0, avgR-100)}, ${Math.max(0, avgG-100)}, ${Math.max(0, avgB-100)})`);
        else setDynamicColor(`rgb(${avgR}, ${avgG}, ${avgB})`);
      };
    } else {
      setDynamicColor(currentCollege?.theme_color || currentPrivateSchool?.theme_color || '#1e3a8a');
    }
  }, [identity.logo, currentCollege, currentPrivateSchool]);

  const normalizeInput = (str: string) => {
    return str.replace(/[٠١٢٣٤٥٦٧٨٩]/g, d => "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(d)]).trim().toLowerCase();
  };

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const input = email.toLowerCase().trim();
      const usersRef = ref(db, 'sys/users/profiles');
      
      // 1. Search by Email
      let snapshot = await get(query(usersRef, orderByChild('user_email'), equalTo(input)));
      
      // 2. Search by Username if not found
      if (!snapshot.exists()) {
        snapshot = await get(query(usersRef, orderByChild('username'), equalTo(input)));
      }
      
      // 3. Search by Phone if not found
      if (!snapshot.exists()) {
        snapshot = await get(query(usersRef, orderByChild('phone_number'), equalTo(input)));
      }
      
      // 4. Master Admin Auto-Creation Logic
      if (!snapshot.exists() && (input === 'admin' || input === 'admin@classedu.sd' || input === '0909300079')) {
          const masterUid = "platform_master_admin";
          const masterData = {
              user_id: masterUid,
              username: 'admin',
              display_name: 'مدير النظام (المؤسس)',
              user_email: 'admin@classedu.sd',
              phone_number: '0909300079',
              password: 'admin',
              account_type: 'owner',
              is_type: 'owner',
              is_user_ban: "false",
              registration_timestamp: Date.now().toString(),
              admin_role: 'founder',
              full_access: true,
              user_photo: 'https://api.dicebear.com/7.x/bottts/svg?seed=admin'
          };
          
          await set(ref(db, `sys/users/profiles/${masterUid}`), masterData);
          localStorage.setItem('classedu_user', JSON.stringify({ uid: masterUid, type: 'owner' }));
          onLogin?.(masterData);
          return;
      }

      if (snapshot.exists()) {
        const uid = Object.keys(snapshot.val())[0];
        const userData = snapshot.val()[uid];
        
        if (String(userData.password) !== password) {
          setError('كلمة المرور غير صحيحة');
          setLoading(false);
          return;
        }

        if (userData.is_user_ban === "true") {
          onBanDetected?.({ type: userData.is_user_ban_type, expiry: userData.is_user_ban_exp });
          setLoading(false);
          return;
        }

        const isStaffRole = ['teacher', 'tetcher', 'owner', 'admin', 'principal', 'dean', 'lecturer', 'staff'].includes(userData.is_type);
        const isStudentRole = userData.is_type === 'student';

        // Skip role checks for Master Admin / Founder
        if (userData.username === 'admin' || userData.is_type === 'owner') {
            localStorage.setItem('classedu_user', JSON.stringify({ uid, type: userData.account_type }));
            onLogin?.(userData);
            return;
        }

        if (selectedRole === 'staff' && !isStaffRole) {
          setError('أنت طالب، لا يمكنك تسجيل الدخول عبر بوابة الكادر');
          setLoading(false);
          return;
        }
        
        if (selectedRole === 'student' && !isStudentRole) {
          setError('هذا الحساب مخصص للكادر، يرجى استخدامه في بوابة الكادر');
          setLoading(false);
          return;
        }

        if (selectedPortal === 'school' && selectedSchoolType === 'public' && selectedRole === 'staff') {
          if (userData.account_type === 'university') {
            setError('حسابك جامعي، يرجى التوجه إلى الكادر الجامعي');
            setLoading(false);
            return;
          }
          if (userData.account_type !== 'school') {
            setError('هذا الحساب غير مسجل في المدارس العامة');
            setLoading(false);
            return;
          }
        } else if (selectedPortal === 'school' && selectedSchoolType === 'private' && selectedRole === 'staff') {
          if (userData.account_type !== 'private_school' || userData.private_school_data?.school_id !== selectedSchoolId) {
            setError('هذا الحساب غير تابع لهذه المدرسة الخاصة');
            setLoading(false);
            return;
          }
        } else if (selectedPortal === 'university' && selectedRole === 'staff') {
          if (userData.account_type === 'school' || userData.account_type === 'private_school') {
            setError('حسابك ليس تابع للجامعات');
            setTimeout(() => resetPortal(), 2000);
            setLoading(false);
            return;
          }
          if (userData.account_type !== 'university') {
            setError('هذا الحساب غير تابع للكادر الجامعي');
            setLoading(false);
            return;
          }
        }

        localStorage.setItem('classedu_user', JSON.stringify({ uid, type: userData.account_type }));
        onLogin?.(userData);
      } else setError('الحساب غير موجود');
    } catch (err) { setError('خطأ في تسجيل الدخول'); } finally { setLoading(false); }
  };

  const handleUniversityLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const hubPath = `edu/univ/hub/${selectedUniId}_${selectedCollegeId}/students`;
      const snapshot = await get(ref(db, hubPath));
      if (snapshot.exists()) {
        const studentsData = snapshot.val();
        let foundUid = Object.keys(studentsData).find(uid => normalizeInput(String(studentsData[uid].student_id)) === normalizeInput(studentId));
        if (foundUid && String(studentsData[foundUid].password) === password) {
          const userSnap = await get(ref(db, `sys/users/profiles/${foundUid}`));
          const userData = userSnap.val();
          localStorage.setItem('classedu_user', JSON.stringify({ uid: foundUid, type: 'university' }));
          onLogin?.(userData);
        } else setError('بيانات الدخول غير صحيحة');
      } else setError('لا توجد بيانات لهذه الكلية');
    } catch (err) { setError('خطأ في النظام الجامعي'); } finally { setLoading(false); }
  };

  const showBranding = step === 'uni-login' || (step === 'standard-login' && selectedSchoolType === 'private');

  const SelectionCard = ({ title, icon: Icon, onClick, subtitle }: any) => (
    <button onClick={onClick} className="w-full p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 hover:border-primary transition-all flex items-center justify-between group shadow-sm mb-3 active:scale-95 backdrop-blur-sm relative overflow-hidden">
      {showBranding && identity.logo && <img src={identity.logo} className="absolute -left-2 -bottom-2 w-12 h-12 opacity-[0.05] rotate-12 pointer-events-none" alt="" />}
      <ChevronLeft className={`w-4 h-4 text-gray-300 group-hover:text-primary transition-transform ${dir === 'rtl' ? '' : 'rotate-180'}`} />
      <div className={`flex-1 mx-4 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
        <h4 className="font-black text-gray-700 dark:text-gray-100 text-sm">{title}</h4>
        {subtitle && <p className="text-[9px] text-primary/60 dark:text-green-300/60 font-bold uppercase">{subtitle}</p>}
      </div>
      <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-800 text-gray-400 group-hover:bg-primary/10 group-hover:text-primary flex items-center justify-center transition-all shadow-inner"><Icon className="w-6 h-6" /></div>
    </button>
  );

  return (
    <div className={`w-full relative py-12 px-4 flex flex-col items-center justify-center min-h-screen transition-all duration-1000 ${showBranding ? 'bg-slate-50 dark:bg-slate-950' : 'bg-white dark:bg-gray-950'}`}>
      
      {showBranding ? (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden animate-fade-in">
           {identity.image && (
             <div className="absolute inset-0 bg-cover bg-center transition-all duration-1000 opacity-[0.2]"
                  style={{ backgroundImage: `url(${identity.image})`, filter: 'saturate(1.3)' }}></div>
           )}
           <div className="absolute inset-0 opacity-50" style={{ background: `radial-gradient(circle at center, transparent 0%, ${dynamicColor}15 100%)` }}></div>
           {identity.logo && (
             <>
               <img src={identity.logo} className="absolute top-10 left-10 w-64 h-64 opacity-[0.05] -rotate-12 grayscale" alt="" />
               <img src={identity.logo} className="absolute bottom-10 right-10 w-72 h-72 opacity-[0.05] rotate-12 grayscale" alt="" />
             </>
           )}
        </div>
            ) : (
              <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden animate-fade-in transition-all">
                 <div className="absolute -right-[15%] top-1/2 -translate-y-1/2 w-[70%] aspect-square opacity-[0.12] pointer-events-none transition-all duration-[3000ms] rotate-[-12deg]">
                    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                      <defs>
                        <linearGradient id="cMainGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#064e3b" />
                          <stop offset="100%" stopColor="#39B54A" />
                        </linearGradient>
                        <radialGradient id="foldShadow" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                          <stop offset="0%" stopColor="black" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="black" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      <path d="M80 80C65 95 35 95 20 80C5 65 5 35 20 20C35 5 65 5 80 20" stroke="#0F7143" strokeWidth="12" strokeLinecap="round" fill="none" opacity="0.5" />
                      <path d="M80 20C65 5 35 5 20 20C10 30 8 45 15 55L25 65" stroke="url(#cMainGrad)" strokeWidth="14" strokeLinecap="round" fill="none" />
                      <ellipse cx="18" cy="48" rx="8" ry="4" fill="url(#foldShadow)" transform="rotate(-45 18 48)" style={{ mixBlendMode: 'multiply' }} />
                      <path d="M20 20C15 25 12 35 15 45" stroke="white" strokeWidth="1" strokeOpacity="0.2" fill="none" />
                    </svg>
                 </div>
                 <div className="absolute inset-0 opacity-[0.02]" style={{ 
                   backgroundImage: 'linear-gradient(#0F7143 1.5px, transparent 1.5px), linear-gradient(90deg, #0F7143 1.5px, transparent 1.5px)',
                   backgroundSize: '80px 80px' 
                 }}></div>
              </div>
            )}
            <div className="relative w-full max-w-sm z-10">
        
        {showBranding && step === 'uni-login' && (
          <div className="text-center mb-10 animate-slide-up">
             <div className="relative inline-block group">
                <div className="w-32 h-32 mx-auto p-2 bg-white dark:bg-gray-900 rounded-[3rem] shadow-2xl border-4 border-white dark:border-gray-800 relative z-10">
                   {identity.logo ? <img src={identity.logo} className="w-full h-full object-contain rounded-[2.2rem]" alt="logo" /> : <GraduationCap className="w-full h-full p-6 text-gray-200" />}
                </div>
                <div className="absolute inset-[-10px] blur-3xl opacity-40 animate-pulse -z-10 rounded-full" style={{ backgroundColor: dynamicColor }}></div>
             </div>
             <h2 className="text-2xl font-black text-gray-800 dark:text-white mt-8 leading-tight">{currentCollege?.name_college}</h2>
             <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-60 mt-2" style={{ color: dynamicColor }}>{currentUni?.university_name}</p>
          </div>
        )}

        <div className={`bg-white/95 dark:bg-gray-900/95 rounded-[3rem] border transition-all duration-700 shadow-2xl backdrop-blur-xl overflow-hidden ${showBranding ? 'border-t-[12px]' : 'border-gray-100 dark:border-gray-800'}`}
             style={{ borderTopColor: showBranding ? dynamicColor : 'transparent' }}>
          
          <div className="p-10 relative">
            {step === 'portal-choice' && (
              <div className="space-y-8 animate-fade-in">
                <div className="text-center">
                   <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6 relative group">
                      <GraduationCap className="w-10 h-10 text-primary" />
                      <div className="absolute inset-0 bg-primary/5 rounded-[2rem] rotate-12 -z-10"></div>
                   </div>
                   <h2 className="text-2xl font-black text-primary dark:text-white tracking-tight">ClassEdu Portal</h2>
                   <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.4em] mt-2">اختر البوابة المناسبة</p>
                </div>
                <div className="space-y-4">
                   <SelectionCard 
                    title="البوابة المدرسية" 
                    subtitle="طلاب وكادر المدارس العامة والخاصة"
                    icon={School} 
                    onClick={() => { setSelectedPortal('school'); saveStep('school-path-choice'); }} 
                   />
                   <SelectionCard 
                    title="البوابة الجامعية" 
                    subtitle="طلاب وكادر الجامعات"
                    icon={Building2} 
                    onClick={() => { setSelectedPortal('university'); saveStep('uni-list'); }} 
                   />
                </div>
              </div>
            )}

            {step === 'school-path-choice' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('portal-choice')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">البوابة المدرسية</h3><p className="text-[8px] font-bold text-primary uppercase">School Type</p></div>
                </div>
                <div className="space-y-3">
                   <SelectionCard title="مدرسة عامة" subtitle="النظام المدرسي الحكومي" icon={School} onClick={() => { setSelectedSchoolType('public'); saveStep('public-role-choice'); }} />
                   <SelectionCard title="مدرسة خاصة" subtitle="النظام المدرسي الخاص" icon={Building2} onClick={() => { setSelectedSchoolType('private'); saveStep('private-school-list'); }} />
                </div>
              </div>
            )}

            {step === 'public-role-choice' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('school-path-choice')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">مدرسة عامة</h3><p className="text-[8px] font-bold text-primary uppercase">Select Role</p></div>
                </div>
                <div className="space-y-3">
                   <SelectionCard title="دخول طالب" subtitle="مدرسة عامة" icon={User} onClick={() => { setSelectedRole('student'); saveStep('standard-login'); }} />
                   <SelectionCard title="دخول كادر" subtitle="كادر المدرسة العامة" icon={Briefcase} onClick={() => { setSelectedRole('staff'); saveStep('standard-login'); }} />
                </div>
              </div>
            )}

            {step === 'private-school-list' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('school-path-choice')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">المدارس الخاصة</h3><p className="text-[8px] font-bold text-primary uppercase">Choose School</p></div>
                </div>
                <div className="space-y-3 max-h-[350px] overflow-y-auto no-scrollbar">
                   {privateSchools.map((s: any) => (
                     <button key={s.id} onClick={() => { setSelectedSchoolId(s.id); saveStep('private-role-choice'); }}
                       className="w-full p-5 bg-gray-50/50 hover:bg-white dark:bg-gray-800/50 border-2 border-transparent hover:border-primary/20 rounded-[2rem] flex items-center justify-between transition-all">
                       <ChevronLeft className="w-4 h-4 text-gray-300" /><div className="flex-1 mx-4 text-right"><h4 className="text-sm font-black dark:text-white">{s.school_name || s.name}</h4><p className="text-[8px] font-bold text-gray-400">{typeof s.location === 'string' ? s.location : 'نظام خاص'}</p></div>
                       <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-700 flex items-center justify-center shadow-md">{s.school_logo ? <img src={s.school_logo} className="w-8 h-8 object-contain" alt="" /> : <Building2 className="w-6 h-6 text-primary/30" />}</div>
                     </button>
                   ))}
                </div>
              </div>
            )}

            {step === 'private-role-choice' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('private-school-list')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">{identity.schoolName}</h3><p className="text-[8px] font-bold text-primary uppercase">Select Role</p></div>
                </div>
                <div className="space-y-3">
                   <SelectionCard title="دخول طالب" subtitle="مدرسة خاصة" icon={User} onClick={() => { setSelectedRole('student'); saveStep('standard-login'); }} />
                   <SelectionCard title="دخول كادر" subtitle="كادر المدرسة خاصة" icon={Briefcase} onClick={() => { setSelectedRole('staff'); saveStep('standard-login'); }} />
                </div>
              </div>
            )}

            {step === 'uni-list' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('portal-choice')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">بوابة الجامعات</h3><p className="text-[8px] font-bold text-primary uppercase">Choose University</p></div>
                </div>
                <div className="space-y-3 max-h-[350px] overflow-y-auto no-scrollbar">
                   {unisLoading ? <div className="py-10 text-center"><Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" /></div> : universities.map((uni: any) => (
                     <button key={uni.university_id} onClick={() => { setSelectedUniId(uni.university_id); saveStep('uni-role-choice'); }}
                       className="w-full p-5 bg-gray-50/50 hover:bg-white dark:bg-gray-800/50 border-2 border-transparent hover:border-primary/20 rounded-[2rem] flex items-center justify-between transition-all">
                       <ChevronLeft className="w-4 h-4 text-gray-300" /><div className="flex-1 mx-4 text-right"><h4 className="text-sm font-black dark:text-white">{uni.university_name}</h4><p className="text-[8px] font-bold text-gray-400">{uni.university_id}</p></div>
                       <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-700 flex items-center justify-center shadow-md">{uni.branding?.logo ? <img src={uni.branding.logo} className="w-8 h-8 object-contain" alt="" /> : <Building2 className="w-6 h-6 text-primary/30" />}</div>
                     </button>
                   ))}
                </div>
              </div>
            )}

            {step === 'uni-role-choice' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('uni-list')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">{currentUni?.university_name}</h3><p className="text-[8px] font-bold text-primary uppercase">Select Role</p></div>
                </div>
                <div className="space-y-3">
                   <SelectionCard title="دخول طالب جامعي" subtitle="بوابة الطلاب" icon={User} onClick={() => { setSelectedRole('student'); saveStep('college-select'); }} />
                   <SelectionCard title="دخول كادر الجامعة" subtitle="معلمين وإداريين" icon={Briefcase} onClick={() => { setSelectedRole('staff'); saveStep('standard-login'); }} />
                </div>
              </div>
            )}

            {step === 'college-select' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('uni-role-choice')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-base dark:text-white">اختر الكلية</h3><p className="text-[8px] font-bold text-primary uppercase">University Hub</p></div>
                </div>
                <div className="space-y-3">
                   {colleges.map((col: any) => (
                     <button key={col.college_id} onClick={() => { setSelectedCollegeId(col.college_id); saveStep('uni-login'); }}
                        className="w-full p-5 bg-white dark:bg-gray-800 border-2 border-transparent hover:border-primary/30 rounded-[2.2rem] flex items-center justify-between transition-all active:scale-95 shadow-sm">
                        <ChevronLeft className="w-4 h-4 text-gray-300" /><div className="text-right flex-1 px-4"><h4 className="text-sm font-black dark:text-white">{col.name_college}</h4><span className="text-[8px] font-bold text-primary/60 uppercase">Code: {col.college_id}</span></div>
                        <div className="w-14 h-14 rounded-[1.5rem] bg-gray-50 dark:bg-gray-700 flex items-center justify-center shadow-lg">{col.college_logo ? <img src={col.college_logo} className="w-10 h-10 object-contain" alt="" /> : <School className="w-7 h-7 text-gray-300" />}</div>
                     </button>
                   ))}
                </div>
              </div>
            )}

            {step === 'uni-login' && (
              <div className="space-y-8 animate-fade-in">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => saveStep('college-select')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right"><h3 className="font-black text-xs dark:text-white">{currentCollege?.name_college}</h3><p className="text-[8px] font-bold text-primary uppercase">{currentUni?.university_name}</p></div>
                </div>
                <form onSubmit={handleUniversityLogin} className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-right text-[11px] font-black text-gray-400 px-3 uppercase">الرقم الجامعي</label>
                    <div className="relative">
                      <input type="text" required value={studentId} onChange={(e) => setStudentId(e.target.value)} 
                        className="w-full px-7 py-5 border-2 border-gray-100 dark:border-gray-800 rounded-[2rem] bg-gray-50/50 dark:bg-gray-950/50 dark:text-white outline-none text-right font-black text-base focus:bg-white transition-all shadow-inner" 
                        placeholder="U-ID Number" />
                      <User className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" style={{ color: dynamicColor }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center px-3">
                       <button type="button" onClick={() => setShowForgotDialog(true)} className="text-[11px] font-black text-gray-400 hover:text-primary">نسيت الرمز؟</button>
                       <label className="text-[11px] font-black text-gray-400 uppercase">كلمة المرور</label>
                    </div>
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} 
                      className="w-full px-7 py-5 border-2 border-gray-100 dark:border-gray-800 rounded-[2rem] bg-gray-50/50 dark:bg-gray-950/50 dark:text-white outline-none text-right font-black text-base focus:bg-white transition-all shadow-inner" 
                      placeholder="••••••••" />
                  </div>
                  {error && <div className="p-4 bg-red-50 text-red-600 rounded-[1.5rem] text-[11px] font-black text-center border border-red-100">{error}</div>}
                  <button type="submit" disabled={loading} 
                    className="w-full text-white font-black py-6 rounded-[2.5rem] flex items-center justify-center gap-5 shadow-2xl active:scale-95 disabled:opacity-70 transition-all relative overflow-hidden group"
                    style={{ backgroundColor: dynamicColor }}>
                    {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <><span className="text-base uppercase tracking-widest">تأكيد ودخول</span><ShieldCheck className="w-7 h-7" /></>}
                  </button>
                </form>
              </div>
            )}

            {step === 'standard-login' && (
              <div className="space-y-8 animate-fade-in relative z-10">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => {
                     if (selectedPortal === 'school') {
                       if (selectedSchoolType === 'public') saveStep('public-role-choice');
                       else saveStep('private-role-choice');
                     } else {
                       saveStep('uni-role-choice');
                     }
                   }} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400 hover:text-primary active:scale-90 transition-all"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right">
                      <h3 className="font-black text-lg dark:text-white">{selectedRole === 'student' ? 'دخول الطالب' : 'دخول الكادر'}</h3>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{selectedPortal === 'school' ? (selectedSchoolType === 'public' ? 'Public School' : identity.schoolName) : currentUni?.university_name}</p>
                   </div>
                </div>
                <form onSubmit={handleStandardLogin} className="space-y-5">
                  <div className="relative group">
                    <input type="text" required value={email} onChange={(e) => setEmail(e.target.value)} 
                      className="w-full px-7 py-5 border-2 border-gray-100 dark:border-gray-800 rounded-[2rem] bg-gray-50 dark:bg-gray-900 dark:text-white outline-none text-right font-black text-sm focus:border-primary transition-all shadow-inner" placeholder={t('email')} />
                    <User className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors w-5 h-5" />
                  </div>
                  <div className="relative group">
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} 
                      className="w-full px-7 py-5 border-2 border-gray-100 dark:border-gray-800 rounded-[2rem] bg-gray-50 dark:bg-gray-900 dark:text-white outline-none text-right font-black text-sm focus:border-primary transition-all shadow-inner" placeholder={t('password')} />
                    <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors w-5 h-5" />
                  </div>
                  {error && <div className="p-4 bg-red-50 text-red-600 rounded-[1.5rem] text-[11px] font-black flex items-center justify-center gap-2 border border-red-100 animate-shake shadow-sm"><span>{error}</span><AlertCircle className="w-4 h-4" /></div>}
                  <button type="submit" disabled={loading} className="w-full bg-primary text-white font-black py-5 rounded-[2.2rem] flex items-center justify-center gap-3 shadow-xl shadow-primary/20 active:scale-95 disabled:opacity-70 transition-all border-b-4 border-black/10">
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="text-sm font-black uppercase tracking-widest">تأكيد الدخول</span><LogIn className="w-5 h-5" /></>}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 text-center transition-all duration-1000">
           {step !== 'portal-choice' && (
             <button onClick={resetPortal} className="mb-6 text-gray-400 hover:text-primary text-[10px] font-black uppercase tracking-[0.4em] flex items-center justify-center gap-2 mx-auto">
                <RefreshCw className="w-3 h-3" />
                تغيير البوابة
             </button>
           )}
           <p className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-[0.4em] mb-6">{showBranding ? 'Secure Academic Bridge' : t('no_account')}</p>
           {!showBranding && step === 'portal-choice' && (
             <button onClick={onRegisterClick} className="px-12 py-4 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-700 dark:text-green-400 font-black text-xs rounded-[2rem] shadow-xl hover:shadow-2xl transition-all active:scale-95 flex items-center gap-4 mx-auto">
               <span>{t('join_now')}</span>
               <ShieldCheck className="w-5 h-5" />
             </button>
           )}
        </div>
      </div>

      <ForgotPasswordDialog isOpen={showForgotDialog} onClose={() => setShowForgotDialog(false)} isUniversityMode={showBranding} />
    </div>
  );
};

export default LoginForm;
