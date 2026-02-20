
import React, { useState, useEffect } from 'react';
import { Loader2, LogIn, AlertCircle, ShieldCheck, Building2, School, GraduationCap, ChevronLeft, ArrowRight, Lock, User, RefreshCw, Briefcase } from 'lucide-react';
import { 
  db, 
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

  // University Data States
  const [universities, setUniversities] = useState<any[]>([]);
  const [unisLoading, setUnisLoading] = useState(false);
  const [selectedUniId, setSelectedUniId] = useState<string | null>(null);
  const [selectedCollegeId, setSelectedCollegeId] = useState<string | null>(null);

  // Real-time Loading of Universities
  useEffect(() => {
    setUnisLoading(true);
    const uniRef = ref(db, 'univ/universities_list');
    
    const unsubscribe = onValue(uniRef, (snapshot) => {
      try {
        if (snapshot.exists()) {
          const data = snapshot.val();
          if (data && typeof data === 'object') {
            const uniArray = Object.values(data).filter((item: any) => item && typeof item === 'object');
            setUniversities(uniArray);
          } else {
            setUniversities([]);
          }
        } else {
          setUniversities([]);
        }
      } catch (err) {
        console.error("Data Parsing Error:", err);
      } finally {
        setUnisLoading(false);
      }
    }, (err: any) => {
      console.error("Firebase Connection Error:", err);
      setError("خطأ في الاتصال بقاعدة البيانات.");
      setUnisLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const currentUni = (selectedUniId && Array.isArray(universities)) ? universities.find(u => u.university_id === selectedUniId) : null;
  const colleges = (currentUni && currentUni.colleges) ? Object.values(currentUni.colleges) : [];

  // Helper: Normalize numbers and text for ID matching
  const normalizeInput = (str: string) => {
    return str
      .replace(/[٠١٢٣٤٥٦٧٨٩]/g, d => "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(d)])
      .replace(/[۰۱۲۳۴۵۶۷۸۹]/g, d => "0123456789"["۰۱۲۳۴۵۶۷۸۹".indexOf(d)])
      .trim()
      .toLowerCase(); // Case-insensitive for alphanumeric IDs
  };

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const normalizedEmail = email.toLowerCase().trim();

    try {
      // Direct DB Login (Local Auth Simulation)
      const usersRef = ref(db, 'users/profiles');
      // Query by Email
      const emailQuery = query(usersRef, orderByChild('user_email'), equalTo(normalizedEmail));
      const snapshot = await get(emailQuery);

      if (snapshot.exists()) {
          const users = snapshot.val();
          const uid = Object.keys(users)[0];
          const userData = users[uid];

          // Verify Password (stored as plain text per requirement)
          if (userData.password === password) {
                
                // --- Validation Logic Based on Step ---
                
                // Case 1: User tried "School/General Login" but is a Teacher/Admin
                if (step === 'standard') {
                    if (userData.is_type === 'tetcher' || userData.is_type === 'admin' || userData.account_type === 'owner') {
                        setError('هذا حساب (معلم/كادر). يرجى استخدام خيار "الكادر التعليمي / المعلمين" من القائمة الرئيسية.');
                        setLoading(false);
                        return;
                    }
                }

                // Case 2: User tried "Staff Login" but is a Student/User
                if (step === 'staff-login') {
                    const isStaff = userData.is_type === 'tetcher' || userData.is_type === 'admin' || userData.account_type === 'owner';
                    if (!isStaff) {
                        setError('هذا القسم مخصص للمعلمين والكادر الإداري فقط. يرجى استخدام تسجيل الدخول المدرسي أو الجامعي.');
                        setLoading(false);
                        return;
                    }
                }

                // Case 3: University Student trying Standard Login (Already handled, but kept for safety)
                if (userData.account_type === 'university' && userData.is_type === 'student' && step === 'standard') {
                  setError('هذا حساب طالب جامعي. يرجى استخدام خيار "طالب جامعي" عبر الرقم الجامعي.');
                  setLoading(false);
                  return;
                }

                if (userData.is_user_ban === "true") {
                  if (onBanDetected) onBanDetected({ type: userData.is_user_ban_type, expiry: userData.is_user_ban_exp });
                  setLoading(false);
                  return;
                }

                // Log activity
                try {
                  const logRef = ref(db, `system/logs/user_activity/${uid}/${Date.now()}`);
                  await set(logRef, {
                      action: 'login_session_start_local',
                      timestamp: serverTimestamp(),
                      device: navigator.userAgent
                  });
                } catch (e) { console.error(e); }

                // Set Local Session (The only auth mechanism)
                localStorage.setItem('classedu_user', JSON.stringify({ uid: uid, type: userData.account_type }));
                
                if (onLogin) onLogin(userData);
                setLoading(false);
                return;
          } else {
              setError('كلمة المرور غير صحيحة');
              setLoading(false);
              return;
          }
      } else {
          // Try username search if email failed
          const usernameQuery = query(usersRef, orderByChild('username'), equalTo(normalizedEmail));
          const userSnap = await get(usernameQuery);
          
          if(userSnap.exists()){
             const users = userSnap.val();
             const uid = Object.keys(users)[0];
             const userData = users[uid];
             
             if (userData.password === password) {
                 
                 // --- Validation Logic Based on Step (Username Flow) ---

                 // Case 1: User tried "School/General Login" but is a Teacher/Admin
                 if (step === 'standard') {
                    if (userData.is_type === 'tetcher' || userData.is_type === 'admin' || userData.account_type === 'owner') {
                        setError('هذا حساب (معلم/كادر). يرجى استخدام خيار "الكادر التعليمي / المعلمين" من القائمة الرئيسية.');
                        setLoading(false);
                        return;
                    }
                 }

                 // Case 2: User tried "Staff Login" but is a Student/User
                 if (step === 'staff-login') {
                    const isStaff = userData.is_type === 'tetcher' || userData.is_type === 'admin' || userData.account_type === 'owner';
                    if (!isStaff) {
                        setError('هذا القسم مخصص للمعلمين والكادر الإداري فقط. يرجى استخدام تسجيل الدخول المدرسي أو الجامعي.');
                        setLoading(false);
                        return;
                    }
                 }

                 // Case 3: University Student Check
                 if (userData.account_type === 'university' && userData.is_type === 'student' && step === 'standard') {
                    setError('هذا حساب طالب جامعي. يرجى استخدام خيار "طالب جامعي".');
                    setLoading(false);
                    return;
                 }

                 localStorage.setItem('classedu_user', JSON.stringify({ uid: uid, type: userData.account_type }));
                 if (onLogin) onLogin(userData);
                 setLoading(false);
                 return;
             } else {
                 setError('كلمة المرور غير صحيحة');
                 setLoading(false);
                 return;
             }
          }

          setError('عذراً، هذا الحساب غير مسجل في النظام.');
      }
    } catch (err: any) {
      console.error("Login Error:", err);
      setError('حدث خطأ أثناء تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  const handleUniversityLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUniId || !selectedCollegeId || !studentId) return;
    
    setLoading(true);
    setError('');

    const normalizedInputId = normalizeInput(studentId);

    try {
      const hubPath = `univ/hub/${selectedUniId}_${selectedCollegeId}/students`;
      const snapshot = await get(ref(db, hubPath));

      if (snapshot.exists()) {
        const studentsData = snapshot.val();
        let foundUser: any = null;
        let foundUid: string = "";

        for (const [uid, data] of Object.entries(studentsData)) {
            // @ts-ignore
            const dbStudentId = normalizeInput(String(data.student_id));
            if (dbStudentId === normalizedInputId) {
                foundUser = data;
                foundUid = uid;
                break;
            }
        }

        if (foundUser) {
            // Verify Password
            if (String(foundUser.password) === password) {
               
               // Fetch full user profile
               const userSnap = await get(ref(db, `users/profiles/${foundUid}`));
               const finalUserData = userSnap.exists() ? userSnap.val() : foundUser;

               if (finalUserData.is_user_ban === "true") {
                  if (onBanDetected) onBanDetected({ type: finalUserData.is_user_ban_type, expiry: finalUserData.is_user_ban_exp });
                  return;
               }

               // Set Local Session
               localStorage.setItem('classedu_user', JSON.stringify({ uid: foundUid, type: 'university' }));
               
               if (onLogin) onLogin(finalUserData);
            } else {
               setError('كلمة المرور غير صحيحة.');
            }
        } else {
            setError('الرقم الجامعي غير مسجل في هذه الكلية.');
        }
      } else {
        setError('لا توجد بيانات طلاب مسجلة في هذه الكلية.');
      }
    } catch (err: any) {
      console.error("University Hub Error:", err);
      setError('حدث خطأ أثناء الاتصال بالنظام الجامعي.');
    } finally {
      setLoading(false);
    }
  };

  // ... (Render logic remains same) ...
  const SelectionCard = ({ title, icon: Icon, onClick, subtitle }: any) => (
    <button
      onClick={onClick}
      className="w-full p-5 rounded-2xl border-2 border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-primary/30 transition-all flex items-center justify-between group shadow-sm mb-3 active:scale-[0.98]"
    >
      <div className={`transition-transform ${dir === 'rtl' ? 'group-hover:translate-x-[-4px]' : 'group-hover:translate-x-[4px]'}`}>
         {dir === 'rtl' ? <ChevronLeft className="w-5 h-5 text-gray-300 dark:text-gray-600 group-hover:text-primary" /> : <ArrowRight className="w-5 h-5 text-gray-300 dark:text-gray-600 group-hover:text-primary" />}
      </div>
      <div className={`flex-1 mx-4 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
        <h4 className="font-black text-gray-700 dark:text-gray-200 text-sm">{title}</h4>
        {subtitle && <p className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase">{subtitle}</p>}
      </div>
      <div className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-400 dark:text-gray-500 flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
        <Icon className="w-6 h-6" />
      </div>
    </button>
  );

  return (
    <div className="w-full animate-fade-in bg-white dark:bg-gray-900 rounded-[2.5rem]">
      <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 shadow-sm border border-gray-100 dark:border-gray-800 relative overflow-hidden">
        <div className="absolute -left-10 -top-10 w-32 h-32 bg-primary/5 dark:bg-primary/10 rounded-full blur-2xl"></div>
        
        {step === 'choice' && (
          <div className="space-y-6 relative z-10">
            <div className="text-center mb-8">
               <h2 className="text-xl font-black text-gray-800 dark:text-white">{t('login_title')}</h2>
               <p className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase mt-1">{t('login_subtitle')}</p>
            </div>
            <div className="space-y-3">
               <SelectionCard title={t('login_school')} icon={GraduationCap} onClick={() => setStep('standard')} />
               <SelectionCard title="طالب جامعي" icon={Building2} onClick={() => setStep('uni-select')} />
               {/* New Staff Login Button */}
               <SelectionCard title="الكادر التعليمي / المعلمين" subtitle="للمدارس والجامعات" icon={Briefcase} onClick={() => setStep('staff-login')} />
            </div>
          </div>
        )}

        {step === 'uni-select' && (
          <div className="space-y-5 relative z-10 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
               <button onClick={() => setStep('choice')} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-400">
                  {dir === 'rtl' ? <ArrowRight className="w-4 h-4 rotate-180" /> : <ChevronLeft className="w-4 h-4" />}
               </button>
               <h2 className="font-black text-gray-800 dark:text-white text-sm">{t('select_uni')}</h2>
            </div>
            <div className="space-y-2 max-h-[350px] overflow-y-auto no-scrollbar px-1">
               {unisLoading ? (
                 <div className="py-20 text-center flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="font-black text-xs text-gray-400">جاري تحميل الجامعات...</p>
                 </div>
               ) : universities.length > 0 ? (
                 universities.map((uni: any) => (
                   <SelectionCard 
                      key={uni.university_id} 
                      title={uni.university_name} 
                      subtitle={uni.university_id}
                      icon={Building2} 
                      onClick={() => { setSelectedUniId(uni.university_id); setStep('college-select'); }} 
                    />
                 ))
               ) : (
                 <div className="py-20 text-center text-gray-400 opacity-60">
                    <RefreshCw className="w-10 h-10 mx-auto mb-2 animate-spin-slow" />
                    <p className="text-xs font-bold">لا توجد جامعات مسجلة حالياً</p>
                 </div>
               )}
            </div>
          </div>
        )}

        {step === 'college-select' && (
          <div className="space-y-5 relative z-10 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
               <button onClick={() => setStep('uni-select')} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-400">
                  {dir === 'rtl' ? <ArrowRight className="w-4 h-4 rotate-180" /> : <ChevronLeft className="w-4 h-4" />}
               </button>
               <h2 className="font-black text-gray-800 dark:text-white text-sm">{t('select_college')}</h2>
            </div>
            <div className="space-y-3 px-1">
               {colleges.map((col: any) => (
                 <SelectionCard key={col.college_id} title={col.name_college} icon={School} onClick={() => { setSelectedCollegeId(col.college_id); setStep('uni-creds'); }} />
               ))}
               {colleges.length === 0 && (
                 <div className="py-10 text-center text-gray-400">
                   <p className="text-xs font-bold">لا توجد كليات لهذه الجامعة</p>
                 </div>
               )}
            </div>
          </div>
        )}

        {step === 'uni-creds' && (
          <div className="space-y-5 relative z-10 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
               <button onClick={() => setStep('college-select')} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-400">
                  {dir === 'rtl' ? <ArrowRight className="w-4 h-4 rotate-180" /> : <ChevronLeft className="w-4 h-4" />}
               </button>
               <div className={`text-${dir === 'rtl' ? 'right' : 'left'}`}>
                  <h2 className="font-black text-gray-800 dark:text-white text-sm">{t('login_uni_btn')}</h2>
                  <p className="text-[10px] text-primary font-black uppercase truncate max-w-[150px]">{currentUni?.university_name}</p>
               </div>
            </div>

            <form onSubmit={handleUniversityLogin} className="space-y-5">
              <div>
                <label className={`block text-${dir === 'rtl' ? 'right' : 'left'} text-[10px] font-black text-gray-400 mb-1.5 px-1 uppercase tracking-widest`}>{t('uni_student_id')}</label>
                <div className="relative">
                  <input type="text" required value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full px-5 py-4 border border-gray-100 dark:border-gray-700 rounded-2xl bg-surface dark:bg-gray-800 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:border-primary outline-none text-right font-mono text-sm" placeholder="ID / الرقم الجامعي" />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                </div>
              </div>
              
              <div>
                <div className={`flex justify-between items-center mb-1.5 px-1`}>
                  <button type="button" onClick={() => setShowForgotDialog(true)} className="text-[10px] text-secondary font-black hover:underline">{t('forgot_pass')}</button>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('password')}</label>
                </div>
                <div className="relative">
                  <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-5 py-4 border border-gray-100 dark:border-gray-700 rounded-2xl bg-surface dark:bg-gray-800 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:border-primary outline-none text-right font-mono" placeholder="******" />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-2xl text-[10px] font-black flex items-center justify-end gap-2 border border-red-100 dark:border-red-800 animate-shake">
                   <span>{error}</span>
                   <AlertCircle className="w-4 h-4 shrink-0" />
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full bg-primary text-white font-black py-4 rounded-[1.5rem] flex items-center justify-center gap-3 shadow-xl shadow-primary/20 transition-all active:scale-95 disabled:opacity-70">
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="text-sm">{t('login_uni_btn')}</span><LogIn className="w-5 h-5" /></>}
              </button>
            </form>
          </div>
        )}

        {/* Standard Login (School) */}
        {step === 'standard' && (
          <div className="space-y-5 relative z-10 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
               <button onClick={() => setStep('choice')} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-400">
                  {dir === 'rtl' ? <ArrowRight className="w-4 h-4 rotate-180" /> : <ChevronLeft className="w-4 h-4" />}
               </button>
               <h2 className="font-black text-gray-800 dark:text-white text-sm">{t('login_school')}</h2>
            </div>

            <form onSubmit={handleStandardLogin} className="space-y-5">
              <div>
                <label className={`block text-${dir === 'rtl' ? 'right' : 'left'} text-[10px] font-black text-gray-400 mb-1.5 px-1 uppercase tracking-widest`}>{t('email')}</label>
                <input type="text" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-5 py-4 border border-gray-100 dark:border-gray-700 rounded-2xl bg-surface dark:bg-gray-800 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:border-primary outline-none text-right font-mono text-sm" placeholder="username or email" />
              </div>
              
              <div>
                <div className="flex justify-between items-center mb-1.5 px-1">
                  <button type="button" onClick={() => setShowForgotDialog(true)} className="text-[10px] text-secondary font-black hover:underline">{t('forgot_pass')}</button>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('password')}</label>
                </div>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-5 py-4 border border-gray-100 dark:border-gray-700 rounded-2xl bg-surface dark:bg-gray-800 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:border-primary outline-none text-right font-mono" placeholder="******" />
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-2xl text-[10px] font-black flex items-center justify-end gap-2 border border-red-100 dark:border-red-800 animate-shake">
                   <span>{error}</span>
                   <AlertCircle className="w-4 h-4" />
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary-hover text-white font-black py-4 rounded-[1.5rem] flex items-center justify-center gap-3 shadow-xl shadow-primary/20 transition-all active:scale-95 disabled:opacity-70">
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="text-sm">{t('login_btn')}</span><LogIn className="w-5 h-5" /></>}
              </button>
            </form>
          </div>
        )}

        {/* Staff/Teacher Login (Reusing standard handler but with different title) */}
        {step === 'staff-login' && (
          <div className="space-y-5 relative z-10 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
               <button onClick={() => setStep('choice')} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-400">
                  {dir === 'rtl' ? <ArrowRight className="w-4 h-4 rotate-180" /> : <ChevronLeft className="w-4 h-4" />}
               </button>
               <h2 className="font-black text-gray-800 dark:text-white text-sm">دخول المعلمين / الكادر</h2>
            </div>

            <form onSubmit={handleStandardLogin} className="space-y-5">
              <div>
                <label className={`block text-${dir === 'rtl' ? 'right' : 'left'} text-[10px] font-black text-gray-400 mb-1.5 px-1 uppercase tracking-widest`}>{t('email')}</label>
                <input type="text" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-5 py-4 border border-gray-100 dark:border-gray-700 rounded-2xl bg-surface dark:bg-gray-800 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:border-primary outline-none text-right font-mono text-sm" placeholder="username or email" />
              </div>
              
              <div>
                <div className="flex justify-between items-center mb-1.5 px-1">
                  <button type="button" onClick={() => setShowForgotDialog(true)} className="text-[10px] text-secondary font-black hover:underline">{t('forgot_pass')}</button>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('password')}</label>
                </div>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-5 py-4 border border-gray-100 dark:border-gray-700 rounded-2xl bg-surface dark:bg-gray-800 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:border-primary outline-none text-right font-mono" placeholder="******" />
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-2xl text-[10px] font-black flex items-center justify-end gap-2 border border-red-100 dark:border-red-800 animate-shake">
                   <span>{error}</span>
                   <AlertCircle className="w-4 h-4" />
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full bg-gray-900 text-white font-black py-4 rounded-[1.5rem] flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 disabled:opacity-70">
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="text-sm">دخول النظام</span><Briefcase className="w-5 h-5" /></>}
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="mt-8 text-center pb-8">
         <p className="text-gray-400 dark:text-gray-500 text-xs font-bold mb-4">{t('no_account')}</p>
         <button onClick={onRegisterClick} className="text-primary font-black text-sm hover:underline flex items-center justify-center gap-2 mx-auto">
           {t('join_now')}
           <ShieldCheck className="w-4 h-4" />
         </button>
      </div>

      <ForgotPasswordDialog 
        isOpen={showForgotDialog} 
        onClose={() => setShowForgotDialog(false)} 
        isUniversityMode={step === 'uni-creds'}
      />
    </div>
  );
};

export default LoginForm;
