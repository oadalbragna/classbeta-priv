import React, { useState, useEffect, useRef } from 'react';
import { Loader2, LogIn, AlertCircle, ShieldCheck, Building2, School, GraduationCap, ChevronLeft, ArrowRight, Lock, User, RefreshCw, Briefcase } from 'lucide-react';
import { 
  db, auth, signInWithEmailAndPassword,
  ref, get, query, orderByChild, equalTo, onValue, set, serverTimestamp 
} from '../firebase';
import ForgotPasswordDialog from './ForgotPasswordDialog';
import { useTheme } from '../contexts/ThemeContext';

interface LoginFormProps {
  onLogin?: (userData: any) => void;
  onRegisterClick?: () => void;
  onBanDetected?: (banData: any) => void;
}

type LoginStep = 'choice' | 'standard' | 'uni-select' | 'college-select' | 'uni-creds' | 'staff-login';

const LoginForm: React.FC<LoginFormProps> = ({ onLogin, onRegisterClick, onBanDetected }) => {
  const { t, dir } = useTheme();
  const [step, setStep] = useState<LoginStep>('choice');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotDialog, setShowForgotDialog] = useState(false);

  const [universities, setUniversities] = useState<any[]>([]);
  const [unisLoading, setUnisLoading] = useState(false);
  const [selectedUniId, setSelectedUniId] = useState<string | null>(null);
  const [selectedCollegeId, setSelectedCollegeId] = useState<string | null>(null);
  
  const [dynamicColor, setDynamicColor] = useState('#1e3a8a');

  // ClassEdu Brand Asset
  const CLASSEDU_LOGO = "https://i.ibb.co/TxDkzjFk/banner.png";

  useEffect(() => {
    setUnisLoading(true);
    const uniRef = ref(db, 'univ/universities_list');
    const unsubscribe = onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setUniversities(Object.values(data).filter((item: any) => item && typeof item === 'object'));
      }
      setUnisLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const currentUni = universities.find(u => u.university_id === selectedUniId);
  const colleges = currentUni?.colleges ? Object.values(currentUni.colleges) : [];
  const currentCollege = colleges.find((c: any) => c.college_id === selectedCollegeId);

  const identity = {
    logo: currentCollege?.college_logo || '',
    image: currentCollege?.college_image || '',
    uniLogo: currentUni?.branding?.logo || ''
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
      setDynamicColor(currentCollege?.theme_color || '#1e3a8a');
    }
  }, [identity.logo, currentCollege]);

  const normalizeInput = (str: string) => {
    return str.replace(/[٠١٢٣٤٥٦٧٨٩]/g, d => "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(d)]).trim().toLowerCase();
  };

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      let targetEmail = email.toLowerCase().trim();
      const usersRef = ref(db, 'users/profiles');
      
      // If it's not an email, find the email by username
      if (!targetEmail.includes('@')) {
        const usernameQuery = query(usersRef, orderByChild('username'), equalTo(targetEmail));
        const usernameSnap = await get(usernameQuery);
        if (usernameSnap.exists()) {
          const uid = Object.keys(usernameSnap.val())[0];
          targetEmail = usernameSnap.val()[uid].user_email;
        } else {
          setError('الحساب غير موجود');
          setLoading(false);
          return;
        }
      }

      // 1. Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, targetEmail, password);
      const uid = userCredential.user.uid;

      // 2. Fetch User Profile
      const userSnap = await get(ref(db, `users/profiles/${uid}`));
      if (userSnap.exists()) {
        const userData = userSnap.val();
        if (userData.is_user_ban === "true") {
          onBanDetected?.({ type: userData.is_user_ban_type, expiry: userData.is_user_ban_exp });
          return;
        }
        localStorage.setItem('classedu_user', JSON.stringify({ uid, type: userData.account_type }));
        onLogin?.(userData);
      } else {
        setError('تعذر العثور على بيانات الملف الشخصي');
      }
    } catch (err: any) { 
      console.error("Login Error", err);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('بيانات الدخول غير صحيحة');
      } else {
        setError('خطأ في تسجيل الدخول'); 
      }
    } finally { 
      setLoading(false); 
    }
  };

  const handleUniversityLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const hubPath = `univ/hub/${selectedUniId}_${selectedCollegeId}/students`;
      const snapshot = await get(ref(db, hubPath));
      if (snapshot.exists()) {
        const studentsData = snapshot.val();
        let foundUid = Object.keys(studentsData).find(uid => normalizeInput(String(studentsData[uid].student_id)) === normalizeInput(studentId));
        if (foundUid && String(studentsData[foundUid].password) === password) {
          const userSnap = await get(ref(db, `users/profiles/${foundUid}`));
          const userData = userSnap.val();
          localStorage.setItem('classedu_user', JSON.stringify({ uid: foundUid, type: 'university' }));
          onLogin?.(userData);
        } else setError('بيانات الدخول غير صحيحة');
      } else setError('لا توجد بيانات لهذه الكلية');
    } catch (err) { setError('خطأ في النظام الجامعي'); } finally { setLoading(false); }
  };

  const isUniversityMode = step === 'uni-select' || step === 'college-select' || step === 'uni-creds';

  const SelectionCard = ({ title, icon: Icon, onClick, subtitle }: any) => (
    <button onClick={onClick} className="w-full p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 hover:border-primary transition-all flex items-center justify-between group shadow-sm mb-3 active:scale-95 backdrop-blur-sm relative overflow-hidden">
      {isUniversityMode && identity.logo && <img src={identity.logo} className="absolute -left-2 -bottom-2 w-12 h-12 opacity-[0.05] rotate-12 pointer-events-none" alt="" />}
      <ChevronLeft className={`w-4 h-4 text-gray-300 group-hover:text-primary transition-transform ${dir === 'rtl' ? '' : 'rotate-180'}`} />
      <div className={`flex-1 mx-4 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
        <h4 className="font-black text-gray-700 dark:text-gray-100 text-sm">{title}</h4>
        {subtitle && <p className="text-[9px] text-primary/60 dark:text-green-300/60 font-bold uppercase">{subtitle}</p>}
      </div>
      <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-800 text-gray-400 group-hover:bg-primary/10 group-hover:text-primary flex items-center justify-center transition-all shadow-inner"><Icon className="w-6 h-6" /></div>
    </button>
  );

  return (
    <div className={`w-full relative py-12 px-4 flex flex-col items-center justify-center min-h-screen transition-all duration-1000 ${isUniversityMode ? 'bg-slate-50 dark:bg-slate-950' : 'bg-white dark:bg-gray-950'}`}>
      
      {/* 1. Background Layer */}
      {isUniversityMode ? (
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
                 {/* Architectural Geometric "C" Backdrop (Paper-Fold Style) */}
                 <div className="absolute -right-[15%] top-1/2 -translate-y-1/2 w-[70%] aspect-square opacity-[0.12] pointer-events-none transition-all duration-[3000ms] rotate-[-12deg]">
                    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                      <defs>
                        {/* Deep Emerald to Vibrant Green Gradient */}
                        <linearGradient id="cMainGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#064e3b" />
                          <stop offset="100%" stopColor="#39B54A" />
                        </linearGradient>
                        
                        {/* Subtle Shadow for the Fold Effect */}
                        <radialGradient id="foldShadow" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                          <stop offset="0%" stopColor="black" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="black" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      
                      {/* The Back Segment of the 'C' */}
                      <path 
                        d="M80 80C65 95 35 95 20 80C5 65 5 35 20 20C35 5 65 5 80 20" 
                        stroke="#0F7143" 
                        strokeWidth="12" 
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.5"
                      />
                      
                      {/* The Top Folded Segment */}
                      <path 
                        d="M80 20C65 5 35 5 20 20C10 30 8 45 15 55L25 65" 
                        stroke="url(#cMainGrad)" 
                        strokeWidth="14" 
                        strokeLinecap="round"
                        fill="none"
                      />
      
                      {/* The Fold Interaction Detail (Shadow) */}
                      <ellipse cx="18" cy="48" rx="8" ry="4" fill="url(#foldShadow)" transform="rotate(-45 18 48)" style={{ mixBlendMode: 'multiply' }} />
                      
                      {/* Highlight on the fold edge */}
                      <path 
                        d="M20 20C15 25 12 35 15 45" 
                        stroke="white" 
                        strokeWidth="1" 
                        strokeOpacity="0.2" 
                        fill="none" 
                      />
                    </svg>
                 </div>
                 
                 {/* Subtle Grid Floor for structural feel */}
                 <div className="absolute inset-0 opacity-[0.02]" style={{ 
                   backgroundImage: 'linear-gradient(#0F7143 1.5px, transparent 1.5px), linear-gradient(90deg, #0F7143 1.5px, transparent 1.5px)',
                   backgroundSize: '80px 80px' 
                 }}></div>
              </div>
            )}
            <div className="relative w-full max-w-sm z-10">
        
        {/* University Mode Top Header */}
        {isUniversityMode && step === 'uni-creds' && (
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

        <div className={`bg-white/95 dark:bg-gray-900/95 rounded-[3rem] border transition-all duration-700 shadow-2xl backdrop-blur-xl overflow-hidden ${isUniversityMode ? 'border-t-[12px]' : 'border-gray-100 dark:border-gray-800'}`}
             style={{ borderTopColor: isUniversityMode ? dynamicColor : 'transparent' }}>
          
          <div className="p-10 relative">
            {step === 'choice' && (
              <div className="space-y-8 animate-fade-in">
                <div className="text-center">
                   <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6 relative group">
                      <GraduationCap className="w-10 h-10 text-primary" />
                      <div className="absolute inset-0 bg-primary/5 rounded-[2rem] rotate-12 -z-10"></div>
                   </div>
                   <h2 className="text-2xl font-black text-primary dark:text-white tracking-tight">{t('login_title')}</h2>
                   <p className="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-2">{t('login_subtitle')}</p>
                </div>
                <div className="space-y-3">
                   <SelectionCard title={t('login_school')} icon={School} onClick={() => setStep('standard')} />
                   <SelectionCard title="البوابة الجامعية" icon={Building2} onClick={() => setStep('uni-select')} />
                   <SelectionCard title="دخول الكادر" subtitle="معلمين وإداريين" icon={Briefcase} onClick={() => setStep('staff-login')} />
                </div>
              </div>
            )}

            {/* Creds Input for University */}
            {step === 'uni-creds' && (
              <div className="space-y-8 animate-fade-in">
                <form onSubmit={handleUniversityLogin} className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-right text-[11px] font-black text-gray-400 px-3 uppercase">الرقم الجامعي</label>
                    <div className="relative">
                      <input type="text" required value={studentId} onChange={(e) => setStudentId(e.target.value)} 
                        className="w-full px-7 py-5 border-2 border-gray-100 dark:border-gray-800 rounded-[2rem] bg-gray-50/50 dark:bg-gray-950/50 dark:text-white outline-none text-right font-black text-base focus:bg-white transition-all shadow-inner" 
                        style={{ focusBorderColor: dynamicColor }} placeholder="U-ID Number" />
                      <User className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" style={{ color: dynamicColor }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center px-3">
                       <button type="button" onClick={() => setShowForgotDialog(true)} className="text-[11px] font-black text-gray-400 hover:text-primary">نسيت الرمز؟</button>
                       <label className="text-[11px] font-black text-gray-400 uppercase">كلمة المرور</label>
                    </div>
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} 
                      className="w-full px-7 py-5 border-2 border-gray-100 dark:border-gray-800 rounded-[2rem] bg-gray-50/50 dark:bg-gray-950/50 dark:text-white outline-none text-right font-black text-base focus:bg-white transition-all" 
                      style={{ focusBorderColor: dynamicColor }} placeholder="••••••••" />
                  </div>
                  {error && <div className="p-4 bg-red-50 text-red-600 rounded-[1.5rem] text-[11px] font-black text-center border border-red-100">{error}</div>}
                  <button type="submit" disabled={loading} 
                    className="w-full text-white font-black py-6 rounded-[2.5rem] flex items-center justify-center gap-5 shadow-2xl active:scale-95 disabled:opacity-70 transition-all relative overflow-hidden group"
                    style={{ backgroundColor: dynamicColor }}>
                    {identity.logo && <div className="absolute inset-0 opacity-[0.1] flex items-center justify-center pointer-events-none scale-[2.5] rotate-12"><img src={identity.logo} className="w-32 h-32 object-contain brightness-0 invert" alt="" /></div>}
                    {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <><span className="text-base uppercase tracking-widest">تأكيد ودخول</span><ShieldCheck className="w-7 h-7" /></>}
                  </button>
                </form>
              </div>
            )}

            {/* Other Steps (Standard, Uni-select, etc) - Keep same logic but adapt design */}
            {step === 'uni-select' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b pb-6"><button onClick={() => setStep('choice')} className="p-2.5 bg-gray-50 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button><h3 className="font-black text-base">بوابة الجامعات</h3></div>
                <div className="space-y-3 max-h-[350px] overflow-y-auto no-scrollbar">
                   {unisLoading ? <div className="py-16 text-center"><Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" /></div> : universities.map((uni: any) => (
                     <button key={uni.university_id} onClick={() => { setSelectedUniId(uni.university_id); setStep('college-select'); }}
                       className="w-full p-5 bg-gray-50/50 hover:bg-white border-2 border-transparent hover:border-primary/20 rounded-[2rem] flex items-center justify-between transition-all shadow-sm">
                       <ChevronLeft className="w-4 h-4 text-gray-300" /><div className="flex-1 mx-4 text-right"><h4 className="text-sm font-black">{uni.university_name}</h4><p className="text-[8px] font-bold text-gray-400 uppercase">{uni.university_id}</p></div>
                       <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-md">{uni.branding?.logo ? <img src={uni.branding.logo} className="w-8 h-8 object-contain" alt="u" /> : <Building2 className="w-6 h-6 text-gray-300" />}</div>
                     </button>
                   ))}
                </div>
              </div>
            )}

            {step === 'college-select' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between border-b pb-6"><button onClick={() => setStep('uni-select')} className="p-2.5 bg-gray-50 rounded-xl text-gray-400"><ChevronLeft className="w-5 h-5 rotate-180" /></button><h3 className="font-black text-base">اختر الكلية</h3></div>
                <div className="space-y-3">
                   {colleges.map((col: any) => (
                     <button key={col.college_id} onClick={() => { setSelectedCollegeId(col.college_id); setStep('uni-creds'); }}
                        className="w-full p-5 bg-white border-2 border-transparent hover:border-primary/30 rounded-[2.2rem] flex items-center justify-between transition-all active:scale-95 shadow-sm">
                        <ChevronLeft className="w-4 h-4 text-gray-300" /><div className="text-right flex-1 px-4"><h4 className="text-sm font-black">{col.name_college}</h4><span className="text-[8px] font-bold text-primary/60 uppercase">Code: {col.college_id}</span></div>
                        <div className="w-14 h-14 rounded-[1.5rem] bg-gray-50 flex items-center justify-center shadow-lg">{col.college_logo ? <img src={col.college_logo} className="w-10 h-10 object-contain" alt="l" /> : <School className="w-7 h-7 text-gray-300" />}</div>
                     </button>
                   ))}
                </div>
              </div>
            )}

            {(step === 'standard' || step === 'staff-login') && (
              <div className="space-y-8 animate-fade-in relative z-10">
                <div className="flex items-center justify-between border-b dark:border-gray-800 pb-6">
                   <button onClick={() => setStep('choice')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400 hover:text-primary active:scale-90 transition-all"><ChevronLeft className="w-5 h-5 rotate-180" /></button>
                   <div className="text-right">
                      <h3 className="font-black text-lg dark:text-white">{step === 'standard' ? t('login_school') : 'دخول الكادر التعليمي'}</h3>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Portal Access</p>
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
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="text-sm font-black uppercase tracking-widest">تسجيل الدخول</span><LogIn className="w-5 h-5" /></>}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Footer */}
        <div className="mt-12 text-center transition-all duration-1000">
           <p className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-[0.4em] mb-6">{isUniversityMode ? 'Secure Academic Bridge' : t('no_account')}</p>
           {!isUniversityMode && (
             <button onClick={onRegisterClick} className="px-12 py-4 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-700 dark:text-green-400 font-black text-xs rounded-[2rem] shadow-xl hover:shadow-2xl transition-all active:scale-95 flex items-center gap-4 mx-auto">
               <span>{t('join_now')}</span>
               <ShieldCheck className="w-5 h-5" />
             </button>
           )}
        </div>
      </div>

      <ForgotPasswordDialog isOpen={showForgotDialog} onClose={() => setShowForgotDialog(false)} isUniversityMode={step === 'uni-creds'} />
    </div>
  );
};

export default LoginForm;
