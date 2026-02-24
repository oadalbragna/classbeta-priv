import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Phone, Calendar, Lock, EyeOff, 
  Info, Wrench, AtSign, Check, UserCircle, AtSign as AtIcon,
  AlertCircle, Loader2, ArrowRight, Layers, School, BookOpen, GraduationCap, ChevronLeft, Search, CheckCircle2, RefreshCw, CheckSquare, Square, Shield, Laptop, Languages, Palette, Code, Globe, Building2
} from 'lucide-react';
import { AccountType, InviterData } from '../types';
import { ref, set, get, onValue, push, update, serverTimestamp } from 'firebase/database';
import { db, auth, createUserWithEmailAndPassword } from '../firebase';
import UniversitySelector from './UniversitySelector';
import PrivateSchoolSelector from './PrivateSchoolSelector';
import { useTheme } from '../contexts/ThemeContext';

// التعديل رقم (52): تعريف المكون خارج لمنع فقدان التركيز (Keyboard disappearance fix)
const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, hasAction, actionLabel, onActionClick, showPasswordToggle, onTogglePassword }: any) => (
  <div className="w-full space-y-1 group">
    <div className="relative flex items-center h-16">
      <input 
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-full bg-white dark:bg-gray-800 border-[1.5px] border-[#39B54A]/30 dark:border-gray-700 rounded-[1.2rem] px-5 pr-14 text-right text-sm font-bold text-gray-700 dark:text-white outline-none focus:border-[#39B54A] transition-all placeholder:text-gray-300"
      />
      <div className="absolute right-0 h-full w-14 border-r border-gray-100 dark:border-gray-700 flex items-center justify-center text-[#39B54A]">
        <Icon className="w-7 h-7" />
      </div>
      {hasAction && (
        <button type="button" onClick={onActionClick} className="absolute left-3 bg-white dark:bg-gray-700 border border-[#39B54A]/30 rounded-full px-5 py-1.5 text-[11px] font-black text-[#39B54A] hover:bg-[#39B54A]/5 shadow-sm">
          {actionLabel}
        </button>
      )}
      {showPasswordToggle && (
        <button type="button" onClick={onTogglePassword} className="absolute left-3 text-gray-300 hover:text-gray-500">
          <EyeOff className="w-5 h-5" />
        </button>
      )}
    </div>
    <p className="text-right text-[11px] font-bold text-gray-400 dark:text-gray-500 mr-2">{label}</p>
  </div>
);

interface RegisterFormProps {
  onBack: () => void;
  onSubmit: (userData: any) => void;
  accountType: AccountType;
  inviter?: InviterData;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onBack, onSubmit, accountType, inviter }) => {
  const { t, dir } = useTheme();
  const [step, setStep] = useState<'info' | 'teacher-type' | 'university' | 'classroom' | 'interests' | 'private-school'>('info');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [hasEmail, setHasEmail] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  
  // Teacher Specific State
  const [teacherType, setTeacherType] = useState<'school' | 'university' | 'learner' | null>(null);

  // Classroom Selection State
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [isClassLoading, setIsClassLoading] = useState(false);
  
  // For Student (Single Selection)
  const [selectedClassHub, setSelectedClassHub] = useState<string>('');
  
  // For Teacher (Multi Selection & Role)
  const [selectedClassHubs, setSelectedClassHubs] = useState<string[]>([]);
  const [teacherRole, setTeacherRole] = useState<'editor' | 'viewer' | 'admin'>('editor'); 

  // For User (Self-Learner) - Interests
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const [classSearch, setClassSearch] = useState('');
  const [activeLevelFilter, setActiveLevelFilter] = useState('1'); 

  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const years = Array.from({ length: 2022 - 1970 + 1 }, (_, i) => (1970 + i).toString()).reverse();

  // Fetch Classrooms on Load
  useEffect(() => {
    if (step === 'classroom') {
      setIsClassLoading(true);
      const levelsRef = ref(db, 'sch/levels');
      
      const unsubscribe = onValue(levelsRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list = Object.entries(data).map(([key, value]: [string, any]) => ({
            ...value,
            num_hub: key
          })).filter((item: any) => item.switch_view !== false);
          setClassrooms(list);
        } else {
          setClassrooms([]);
        }
        setIsClassLoading(false);
      }, (err) => {
        console.error("Classroom fetch error:", err);
        setIsClassLoading(false);
      });

      return () => unsubscribe();
    }
  }, [step]);

  // Handle University Student Restriction
  if (accountType === AccountType.UNIVERSITY && step === 'info') {
      return (
          <div className="w-full h-screen flex flex-col items-center justify-center p-6 text-center animate-fade-in bg-white dark:bg-gray-900">
              <div className="w-24 h-24 bg-orange-50 dark:bg-orange-900/20 rounded-full flex items-center justify-center mb-6">
                  <Building2 className="w-10 h-10 text-orange-500" />
              </div>
              <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4">التسجيل الذاتي غير متاح</h2>
              <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm max-w-sm">
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-bold">
                      عذراً، لا يمكن إنشاء حساب جامعي يدوياً. يتم إنشاء الحسابات وإدارتها حصراً عن طريق <span className="text-primary">إدارة شؤون الطلاب</span> في جامعتك.
                  </p>
                  <p className="text-xs text-gray-400 mt-4 font-bold">
                      يرجى مراجعة كليتك لاستلام بيانات الدخول الخاصة بك إذا كانت الجامعة مضافة في النظام.
                  </p>
              </div>
              <button 
                  onClick={onBack}
                  className="mt-8 px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-black text-sm shadow-lg active:scale-95 transition-transform"
              >
                  العودة للقائمة
              </button>
          </div>
      );
  }

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!firstName || !lastName || !username || !year || !month || !day || !gender || !password) {
      setFormError("يرجى إكمال كافة الحقول المطلوبة");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("كلمات السر غير متطابقة");
      return;
    }

    if (accountType === AccountType.UNIVERSITY) {
      setStep('university');
    } else if (accountType === AccountType.PRIVATE_SCHOOL) {
      setStep('private-school');
    } else if (accountType === AccountType.STUDENT) {
      setStep('classroom');
    } else if (accountType === AccountType.TEACHER) {
      setStep('teacher-type'); 
    } else if (accountType === AccountType.USER) {
      setStep('interests'); 
    } else {
      finalizeRegistration();
    }
  };

  const toggleClassSelection = (id: string) => {
      setSelectedClassHubs(prev => {
          if (prev.includes(id)) return prev.filter(item => item !== id);
          return [...prev, id];
      });
  };

  const toggleInterest = (id: string) => {
      setSelectedInterests(prev => {
          if (prev.includes(id)) return prev.filter(item => item !== id);
          return [...prev, id];
      });
  };

  const finalizeRegistration = async (extraData?: any) => {
    setLoading(true);
    setFormError('');
    try {
      const finalEmail = hasEmail && email ? email.toLowerCase().trim() : `${username.toLowerCase().trim()}@classedu.app`;
      
      // 1. Create User in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, finalEmail, password);
      const uid = userCredential.user.uid;
      
      let accountTypeStr = 'school';
          if (accountType === AccountType.UNIVERSITY) accountTypeStr = 'university';
          if (accountType === AccountType.PRIVATE_SCHOOL) accountTypeStr = 'private_school';
          if (accountType === AccountType.USER) accountTypeStr = 'personal';
      
      if (accountType === AccountType.TEACHER) {
          if (teacherType === 'university') accountTypeStr = 'university';
          if (teacherType === 'learner') accountTypeStr = 'personal';
      }

      let is_type = "user";
      if (accountType === AccountType.STUDENT) is_type = "student";
      if (accountType === AccountType.TEACHER) is_type = "tetcher";
      if (accountType === AccountType.UNIVERSITY) is_type = "student";
      if (accountType === AccountType.PRIVATE_SCHOOL) {
          is_type = (extraData && extraData.role === 'teacher') ? 'tetcher' : 'student';
      }

      let profileData: any = {
          user_id: uid,
          username: username.toLowerCase().trim(),
          display_name: `${firstName} ${lastName}`,
          first_name: firstName,
          last_name: lastName,
          account_type: accountTypeStr,
          is_type: is_type,
          user_email: finalEmail,
          phone_number: phone,
          gender: gender,
          // We still keep the password field in DB for now as some UI might expect it, 
          // but it's redundant for Auth. In a full migration, we would remove this.
          // IMPORTANT: For security, we should NOT store the password here.
          // password: password, 
          user_photo: "https://firebasestorage.googleapis.com/v0/b/bragna-high-school.appspot.com/o/Datausers%2FProfile%2FMale.png?alt=media",
          bio: "default",
          is_user_ban: "false",
          registration_timestamp: Date.now().toString(),
          phone_visibility: "anyone",
          email_visibility: "anyone",
          birthday_visibility: "anyone",
          search_visibility: "anyone",
          follow_visibility: "anyone",
          followers_visibility: "anyone",
          friends_visibility: "anyone",
          msg_visibility: "anyone",
          lock_visibility: "only_me",
          point_user: "0",
          invite: inviter ? "true" : "false",
          invite_key: inviter ? inviter.uid : "null",
      };

      if (accountType === AccountType.STUDENT) {
          profileData.num_hub = selectedClassHub || "default";
          profileData.subject = "default";
      } else if (accountType === AccountType.PRIVATE_SCHOOL && extraData) {
          profileData.private_school_data = extraData;
          // التعديل (رقم 53): معالجة بيانات المعلم للمدارس الخاصة
          if (extraData.role === 'teacher') {
              profileData.tetcher = {
                  tetcher_role: "editor",
                  tetcher_requests: { [extraData.grade_id]: "pending" },
                  teacher_status: "pending_approval",
                  private_school_data: extraData
              };
          }
      } else if (accountType === AccountType.TEACHER) {
          const requestsMap: any = {};
          if (teacherType === 'school') {
              selectedClassHubs.forEach(hub => { requestsMap[hub] = "pending"; });
          } else if (teacherType === 'university' && extraData) {
              if (extraData.batch_ids && extraData.semester_numbers) {
                  extraData.batch_ids.forEach((bId: string) => {
                      extraData.semester_numbers.forEach((sNum: number) => {
                          const hubId = `${extraData.university_id}_${extraData.college_id}_${extraData.department_id}_${bId}_${sNum}`;
                          requestsMap[hubId] = "pending";
                      });
                  });
              } else {
                  const hubId = `${extraData.university_id}_${extraData.college_id}_${extraData.department_id}`;
                  requestsMap[hubId] = "pending";
              }
          } else if (teacherType === 'learner') {
              requestsMap['general_courses'] = "pending";
          }
          profileData.tetcher = {
              tetcher_role: teacherRole,
              tetcher_requests: requestsMap,
              teacher_status: "pending_approval",
              tetcher_selects: [],
              ...(teacherType === 'university' && extraData ? {
                  university_data: {
                      university_id: extraData.university_id,
                      college_id: extraData.college_id,
                      department_id: extraData.department_id
                  }
              } : {})
          };
      } else if (accountType === AccountType.USER) {
          profileData.interests = selectedInterests;
          profileData.learning_path = "custom";
      } else if (accountType === AccountType.UNIVERSITY && extraData) {
          profileData.university_data = extraData;
      }

      const updates: any = {};
      updates[`users/profiles/${uid}`] = profileData;
      updates[`users/settings/${uid}`] = {
          lang: "ar", theme: "light", notifications: true, sound: true, primaryColor: "default", reduceMotion: false, updated_at: serverTimestamp()
      };
      await update(ref(db), updates);
      localStorage.setItem('classedu_user', JSON.stringify({ uid: uid, type: accountTypeStr }));
      onSubmit(profileData);
    } catch (err: any) {
        setFormError("حدث خطأ أثناء الإنشاء: " + (err.message || "حاول لاحقاً"));
    } finally {
      setLoading(false);
    }
  };

  if (step === 'teacher-type') {
      return (
        <div className="w-full bg-white dark:bg-gray-900 min-h-screen animate-fade-in px-4 pt-6 flex flex-col">
            <div className="text-center mb-8"><div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-3"><Shield className="w-8 h-8" /></div><h2 className="text-xl font-black text-gray-800 dark:text-white">نوع التدريس</h2><p className="text-xs text-gray-400 font-bold uppercase mt-1 tracking-widest">اختر المجال الذي تود التدريس فيه</p></div>
            <div className="space-y-4">
                <button onClick={() => { setTeacherType('school'); setStep('classroom'); }} className="w-full p-5 rounded-[2rem] border-2 border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 hover:border-primary/30 transition-all flex items-center justify-between group shadow-sm"><div className="flex items-center gap-4"><div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center"><School className="w-6 h-6" /></div><div className="text-right"><h3 className="font-black text-gray-800 dark:text-white text-sm">معلم مدرسي</h3><p className="text-[10px] text-gray-400 font-bold">للمراحل الابتدائية، المتوسطة، والثانوية</p></div></div><ChevronLeft className="w-5 h-5 text-gray-300" /></button>
                <button onClick={() => { setTeacherType('university'); setStep('university'); }} className="w-full p-5 rounded-[2rem] border-2 border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 hover:border-primary/30 transition-all flex items-center justify-between group shadow-sm"><div className="flex items-center gap-4"><div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-500 flex items-center justify-center"><GraduationCap className="w-6 h-6" /></div><div className="text-right"><h3 className="font-black text-gray-800 dark:text-white text-sm">دكتور / مشرف جامعي</h3><p className="text-[10px] text-gray-400 font-bold">للجامعات والكليات والمعاهد العليا</p></div></div><ChevronLeft className="w-5 h-5 text-gray-300" /></button>
                <button onClick={() => { setTeacherType('learner'); finalizeRegistration(); }} className="w-full p-5 rounded-[2rem] border-2 border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 hover:border-primary/30 transition-all flex items-center justify-between group shadow-sm"><div className="flex items-center gap-4"><div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center"><Laptop className="w-6 h-6" /></div><div className="text-right"><h3 className="font-black text-gray-800 dark:text-white text-sm">مدرب / مطور</h3><p className="text-[10px] text-gray-400 font-bold">للدورات التدريبية، اللغات، والمهارات</p></div></div><ChevronLeft className="w-5 h-5 text-gray-300" /></button>
            </div>
            <div className="mt-auto pb-6"><button onClick={() => setStep('info')} className="w-full py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">رجوع</button></div>
        </div>
      );
  }

  if (step === 'interests') {
      const interests = [
          { id: 'prog', name: 'برمجة وتطوير', sub: 'Android, Web, Python', icon: <Code className="w-6 h-6" />, color: 'bg-blue-500' },
          { id: 'lang', name: 'لغات ونطق', sub: 'English, French, German', icon: <Languages className="w-6 h-6" />, color: 'bg-purple-500' },
          { id: 'design', name: 'تصميم وجرافيك', sub: 'UI/UX, Photoshop', icon: <Palette className="w-6 h-6" />, color: 'bg-pink-500' },
          { id: 'marketing', name: 'تسويق رقمي', sub: 'SEO, Ads, Social', icon: <Globe className="w-6 h-6" />, color: 'bg-orange-500' },
          { id: 'soft', name: 'مهارات ناعمة', sub: 'Communication, Leadership', icon: <User className="w-6 h-6" />, color: 'bg-teal-500' },
      ];
      return (
        <div className="w-full bg-white dark:bg-gray-900 min-h-screen animate-fade-in px-4 pt-6 flex flex-col">
            <div className="text-center mb-6"><div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-3"><Laptop className="w-8 h-8" /></div><h2 className="text-xl font-black text-gray-800 dark:text-white">ماذا تود أن تتعلم؟</h2><p className="text-xs text-gray-400 font-bold uppercase mt-1 tracking-widest">اختر مجالات اهتمامك لتخصيص الكورسات</p></div>
            <div className="grid grid-cols-2 gap-3 flex-1 overflow-y-auto pb-24">
                {interests.map((item) => {
                    const isSelected = selectedInterests.includes(item.id);
                    return (
                        <button key={item.id} onClick={() => toggleInterest(item.id)} className={`p-4 rounded-3xl border-2 text-center flex flex-col items-center gap-3 transition-all ${isSelected ? 'border-primary bg-primary/5 shadow-md scale-105' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 hover:border-gray-200'}`}><div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg ${item.color} ${isSelected ? 'ring-4 ring-white dark:ring-gray-900' : ''}`}>{item.icon}</div><div><h3 className="font-black text-sm text-gray-800 dark:text-white">{item.name}</h3><p className="text-[10px] text-gray-400 font-bold mt-1 line-clamp-1">{item.sub}</p></div>{isSelected && <div className="bg-primary text-white rounded-full p-1"><Check className="w-3 h-3" /></div>}</button>
                    );
                })}
            </div>
            <div className="fixed bottom-0 left-0 right-0 p-6 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 max-w-md mx-auto z-50"><div className="flex gap-3"><button onClick={() => setStep('info')} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">رجوع</button><button onClick={() => finalizeRegistration()} disabled={selectedInterests.length === 0 || loading} className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-3 disabled:opacity-50">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle2 className="w-5 h-5" /><span>إكمال التسجيل</span></>}</button></div></div>
        </div>
      );
  }

  if (step === 'classroom') {
    const filteredClassrooms = classrooms.filter(c => String(c.num_hub).startsWith(activeLevelFilter) && (c.nm_ar.includes(classSearch) || String(c.num_hub).includes(classSearch)));
    const Levels = [{ id: '1', name: 'الابتدائي', icon: <School className="w-4 h-4" /> }, { id: '2', name: 'المتوسط', icon: <BookOpen className="w-4 h-4" /> }, { id: '3', name: 'الثانوي', icon: <GraduationCap className="w-4 h-4" /> }];
    const isTeacher = accountType === AccountType.TEACHER;
    return (
      <div className="w-full bg-white dark:bg-gray-900 min-h-screen animate-fade-in px-4 pt-6">
         <div className="text-center mb-6"><div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-3"><Layers className="w-8 h-8" /></div><h2 className="text-xl font-black text-gray-800 dark:text-white">{isTeacher ? 'إعدادات المعلم' : 'اختر فصلك الدراسي'}</h2><p className="text-xs text-gray-400 font-bold uppercase mt-1 tracking-widest">{isTeacher ? 'تحديد الصلاحيات والفصول' : 'تحديد المسار التعليمي'}</p></div>
         {isTeacher && (
             <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-800">
                 <h3 className="text-right text-xs font-black text-blue-600 dark:text-blue-400 mb-3 flex items-center justify-end gap-2"><Shield className="w-4 h-4" />نوع الإشراف</h3>
                 <div className="flex gap-2">
                     <button onClick={() => setTeacherRole('editor')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border-2 ${teacherRole === 'editor' ? 'bg-white border-blue-500 text-blue-600 shadow-sm' : 'border-transparent bg-white/50 text-gray-500'}`}>معلم مادة (تحرير)</button>
                     <button onClick={() => setTeacherRole('viewer')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border-2 ${teacherRole === 'viewer' ? 'bg-white border-blue-500 text-blue-600 shadow-sm' : 'border-transparent bg-white/50 text-gray-500'}`}>مشرف (عرض فقط)</button>
                 </div>
             </div>
         )}
         <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-2xl mb-4 gap-1">{Levels.map(lvl => (<button key={lvl.id} onClick={() => setActiveLevelFilter(lvl.id)} className={`flex-1 py-2.5 rounded-xl text-[10px] font-black flex flex-col items-center gap-1 transition-all ${activeLevelFilter === lvl.id ? 'bg-primary text-white shadow-lg scale-[1.02]' : 'text-gray-400'}`}>{lvl.icon}<span>{lvl.name}</span></button>))}</div>
         <div className="relative mb-4"><input type="text" placeholder="بحث عن صف..." value={classSearch} onChange={(e) => setClassSearch(e.target.value)} className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white" /><Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" /></div>
         <div className="space-y-2 min-h-[250px] max-h-[350px] overflow-y-auto no-scrollbar pb-24 relative">{isClassLoading ? (<div className="absolute inset-0 flex flex-col items-center justify-center gap-3"><RefreshCw className="w-8 h-8 animate-spin text-primary opacity-40" /><p className="text-[10px] font-black text-gray-400 uppercase">جاري جلب الفصول...</p></div>) : filteredClassrooms.length > 0 ? (filteredClassrooms.map(c => { const isSelected = isTeacher ? selectedClassHubs.includes(c.num_hub) : selectedClassHub === c.num_hub; return (<button key={c.num_hub} onClick={() => isTeacher ? toggleClassSelection(c.num_hub) : setSelectedClassHub(c.num_hub)} className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center justify-between group animate-slide-up ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-50 dark:border-gray-800 bg-white dark:bg-gray-800 hover:border-primary/30'}`}><div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center ${isSelected ? 'border-primary bg-primary' : 'border-gray-200'}`}>{isSelected && <Check className="w-3 h-3 text-white" />}</div><div className="text-right flex-1 mx-4"><h4 className="font-black text-gray-700 dark:text-gray-200 text-sm">{c.nm_ar}</h4><p className="text-[10px] text-gray-400 font-bold">{c.nm_en}</p></div><div className="w-10 h-10 bg-gray-50 dark:bg-gray-700 rounded-xl overflow-hidden flex items-center justify-center border border-gray-100 dark:border-gray-600">{c.img_url ? <img src={c.img_url} className="w-full h-full object-cover" /> : <Layers className="w-5 h-5 text-gray-300" />}</div></button>); })) : (<div className="flex flex-col items-center justify-center py-10 opacity-50"><AlertCircle className="w-10 h-10 text-gray-300 mb-2" /><p className="text-xs text-gray-400 font-bold">لا توجد فصول مضافة في هذا القسم حالياً</p><p className="text-[8px] mt-1">(يجب على المسؤول إضافة الفصول من لوحة التحكم)</p></div>)}</div>
         <div className="fixed bottom-0 left-0 right-0 p-6 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 max-w-md mx-auto z-50"><div className="flex gap-3"><button onClick={() => setStep(teacherType === 'school' ? 'teacher-type' : 'info')} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">رجوع</button><button onClick={() => finalizeRegistration()} disabled={(isTeacher && selectedClassHubs.length === 0) || (!isTeacher && !selectedClassHub) || loading || isClassLoading} className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-3 disabled:opacity-50">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle2 className="w-5 h-5" /><span>{isTeacher ? `طلب انضمام (${selectedClassHubs.length})` : 'إكمال التسجيل'}</span></>}</button></div></div>
      </div>
    );
  }

  if (step === 'university') {
    return (
      <div className="w-full bg-white dark:bg-gray-900 min-h-screen px-4 pt-6"><UniversitySelector onBack={() => setStep(teacherType === 'university' ? 'teacher-type' : 'info')} onComplete={(uniData) => finalizeRegistration(uniData)} isMultiSelect={accountType === AccountType.TEACHER} />{loading && (<div className="fixed inset-0 bg-white/80 dark:bg-black/80 z-[100] flex flex-col items-center justify-center gap-4"><Loader2 className="w-10 h-10 text-primary animate-spin" /><p className="font-black text-gray-700 dark:text-white">جاري إنشاء الحساب...</p></div>)}</div>
    );
  }

  if (step === 'private-school') {
    return (
      <div className="w-full bg-white dark:bg-gray-900 min-h-screen px-4 pt-6">
        <PrivateSchoolSelector onBack={() => setStep('info')} onComplete={(psData) => finalizeRegistration(psData)} />
        {loading && (
          <div className="fixed inset-0 bg-white/80 dark:bg-black/80 z-[100] flex flex-col items-center justify-center gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="font-black text-gray-700 dark:text-white">جاري إنشاء الحساب...</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-gray-50 dark:bg-gray-900 min-h-screen pb-20 animate-fade-in relative overflow-x-hidden">
      {/* Brand Header Accent */}
      <div className="absolute top-0 left-0 w-full h-48 bg-gradient-to-br from-[#0F7143] to-[#064e3b] -skew-y-6 -translate-y-12 origin-top-left border-b-8 border-[#39B54A]/20"></div>
      
      <div className="relative z-10 px-4 pt-10">
        <div className="flex items-center justify-between mb-8">
           <button onClick={onBack} className="p-2 bg-white/10 backdrop-blur-md rounded-xl text-white hover:bg-white/20 transition-all active:scale-90">
              <ArrowRight className="w-6 h-6" />
           </button>
           <div className="text-right">
              <h1 className="text-2xl font-black text-white drop-shadow-md">{t('create_account')}</h1>
              <p className="text-[10px] text-green-100/70 font-black uppercase tracking-widest mt-1">ابدأ رحلتك التعليمية الآن</p>
           </div>
        </div>

        {/* Brand Icon Float */}
        <div className="flex justify-center mb-10">
           <div className="w-20 h-20 bg-white rounded-3xl rotate-6 flex items-center justify-center shadow-2xl relative group">
              <div className="w-16 h-16 bg-gradient-to-br from-[#0F7143] to-[#39B54A] rounded-2xl flex items-center justify-center -rotate-6 transition-transform group-hover:rotate-0">
                 <GraduationCap className="w-10 h-10 text-white" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-[#39B54A] rounded-xl flex items-center justify-center shadow-lg">
                 <CheckCircle2 className="w-5 h-5 text-white" />
              </div>
           </div>
        </div>

        <form onSubmit={handleNextStep} className="space-y-5 max-w-sm mx-auto">
          {formError && (
            <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-2xl flex items-start gap-3 animate-shake shadow-sm">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs font-black text-red-600 dark:text-red-400 text-right leading-relaxed flex-1">{formError}</p>
            </div>
          )}

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] shadow-xl shadow-black/5 border border-gray-100 dark:border-gray-700 space-y-5">
            <InputField label={t('first_name')} icon={UserCircle} value={firstName} onChange={setFirstName} placeholder="الاسم الاول" />
            <InputField label={t('last_name')} icon={UserCircle} value={lastName} onChange={setLastName} placeholder="الاسم الاخير" />
            <InputField label={t('username')} icon={AtIcon} value={username} onChange={setUsername} placeholder="Username" />
            <InputField label={t('phone')} icon={Phone} value={phone} onChange={setPhone} placeholder="0900000000" />
            
            <div className="space-y-2">
              <label className="block text-right text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">تاريخ الميلاد</label>
              <div className="flex items-center gap-2">
                <select value={year} onChange={(e) => setYear(e.target.value)} className="flex-1 bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl py-3 text-center text-xs font-black outline-none focus:border-primary dark:text-white appearance-none">
                  <option value="">السنة</option>
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <select value={month} onChange={(e) => setMonth(e.target.value)} className="w-20 bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl py-3 text-center text-xs font-black outline-none focus:border-primary dark:text-white appearance-none">
                  <option value="">الشهر</option>
                  {months.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={day} onChange={(e) => setDay(e.target.value)} className="w-20 bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl py-3 text-center text-xs font-black outline-none focus:border-primary dark:text-white appearance-none">
                  <option value="">اليوم</option>
                  {days.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            {hasEmail ? (
              <InputField label={t('email')} icon={AtIcon} value={email} onChange={setEmail} placeholder="example@gmail.com" hasAction actionLabel="تخطى" onActionClick={() => {setHasEmail(false); setEmail('');}} />
            ) : (
              <button type="button" onClick={() => setHasEmail(true)} className="w-full py-4 bg-primary/5 border-2 border-dashed border-primary/20 rounded-2xl text-[11px] font-black text-primary hover:bg-primary/10 transition-all flex items-center justify-center gap-2">
                <Mail className="w-4 h-4" />
                إضافة بريد إلكتروني للحماية
              </button>
            )}

            <InputField label={t('password')} icon={Lock} type={showPassword ? "text" : "password"} value={password} onChange={setPassword} placeholder="******" />
            <InputField label="تكرار كلمة السر" icon={Wrench} type={showPassword ? "text" : "password"} value={confirmPassword} onChange={setConfirmPassword} placeholder="******" showPasswordToggle onTogglePassword={() => setShowPassword(!showPassword)} />
            
            <div className="pt-2">
              <h3 className="text-center text-[11px] font-black text-gray-400 mb-4 uppercase tracking-widest">{t('gender_select')}</h3>
              <div className="flex gap-3">
                {[{ id: 'male', label: t('male'), color: 'from-blue-500 to-blue-600' }, { id: 'female', label: t('female'), color: 'from-pink-500 to-pink-600' }].map((g) => (
                  <button key={g.id} type="button" onClick={() => setGender(g.id as any)} 
                    className={`flex-1 h-16 rounded-2xl border-2 transition-all flex flex-col items-center justify-center relative overflow-hidden group ${gender === g.id ? 'border-primary bg-primary/5' : 'border-gray-50 dark:border-gray-700 bg-gray-50 dark:bg-gray-900'}`}>
                    <span className={`text-xs font-black transition-colors ${gender === g.id ? 'text-primary' : 'text-gray-400'}`}>{g.label}</span>
                    {gender === g.id && <div className="absolute top-0 right-0 w-6 h-6 bg-primary flex items-center justify-center rounded-bl-xl"><Check className="w-3 h-3 text-white" /></div>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6">
            <button type="submit" disabled={loading} 
              className="w-full h-16 bg-gradient-to-r from-[#0F7143] to-[#39B54A] text-white font-black rounded-[1.5rem] text-lg shadow-xl shadow-primary/20 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3 border-b-4 border-[#0a5231]">
              {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="mt-1">{t('next')}</span><ArrowRight className={`w-6 h-6 ${dir === 'rtl' ? 'rotate-180' : ''}`} /></>}
            </button>
            <p className="text-center text-[10px] text-gray-400 mt-6 font-bold">بإكمالك للتسجيل، أنت توافق على شروط ClassEdu</p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterForm;
