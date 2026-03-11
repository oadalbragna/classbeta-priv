
import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Building2, ShieldAlert, User, 
  ArrowRight, Settings, GraduationCap, School, 
  PlusCircle, Users, BarChart3, Lock, Power, 
  MessageSquare, FileText, ClipboardList, Briefcase, Layers, Grid, BookOpen,
  Smile, UserCog, X, CheckCircle2, Loader2, Library, ToggleLeft, ToggleRight, History, Laptop, ChevronLeft, ChevronRight, Binary, Globe, Smartphone, Monitor,
  Palette, Code, Sparkles, BrainCircuit, Terminal, Database, ShieldCheck, Share2, GitBranch, Trash2, LogOut, Zap
} from 'lucide-react';
import { ref, onValue, query, orderByChild, equalTo, update, get } from 'firebase/database';
import { db } from '../../firebase';

interface AdminMenuProps {
  onNavigate: (page: string, data?: any) => void;
  onBack: () => void;
  accountType?: string;
}

type SimType = '1' | '2' | '3' | 'university' | 'learner';
type SimStep = 'class' | 'uni' | 'college' | 'dept' | 'batch' | 'sem' | 'ladder';

const AdminMenu: React.FC<AdminMenuProps> = ({ onNavigate, onBack, accountType }) => {
  const [showSimulationModal, setShowSimulationModal] = useState(false);
  const [simType, setSimType] = useState<SimType | null>(null);
  const [simStep, setSimStep] = useState<SimStep>('class');
  
  // Data States
  const [availableClasses, setAvailableClasses] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [learnerTracks, setLearnerTracks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isTrackingEnabled, setIsTrackingEnabled] = useState(false);

  // Selection States
  const [selUni, setSelUni] = useState<any>(null);
  const [selCol, setSelCol] = useState<any>(null);
  const [selDept, setSelDept] = useState<any>(null);
  const [selBatch, setSelBatch] = useState<string>('');
  const [selSem, setSelSem] = useState<number>(1);

  const BRAND = {
    LOGO_ONLY: "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png"
  };

  useEffect(() => {
    const trackingRef = ref(db, 'sys/system/settings/tracking_enabled');
    onValue(trackingRef, (snap) => {
        setIsTrackingEnabled(snap.val() === true);
    });
  }, []);

  const toggleTracking = async () => {
      const newState = !isTrackingEnabled;
      await update(ref(db, 'sys/system/settings'), { tracking_enabled: newState });
  };

  // Fetch School Classes
  useEffect(() => {
    if (showSimulationModal && (simType === '1' || simType === '2' || simType === '3')) {
        setLoading(true);
        const levelsRef = ref(db, 'edu/sch/levels');
        const q = query(levelsRef, orderByChild('level'), equalTo(simType));
        
        const unsub = onValue(q, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                const list = Object.entries(data).map(([key, val]: [string, any]) => ({
                    id: key, 
                    name: val.nm_ar,
                    grade: val.grade
                })).sort((a, b) => a.id.localeCompare(b.id));
                setAvailableClasses(list);
            } else {
                setAvailableClasses([]);
            }
            setLoading(false);
        });
        return () => unsub();
    }
  }, [showSimulationModal, simType]);

  // Fetch Universities
  useEffect(() => {
      if (showSimulationModal && (simType === 'university' || simType === 'learner')) {
          setLoading(true);
          const uniRef = ref(db, 'edu/univ/universities_list');
          onValue(uniRef, (snap) => {
              if (snap.exists()) {
                  setUniversities(Object.values(snap.val()));
              }
              setLoading(false);
          });
      }
  }, [showSimulationModal, simType]);

  // Fetch Learner Tracks
  useEffect(() => {
      if (showSimulationModal && simType === 'learner' && simStep === 'ladder') {
          // Simply redirect to dashboard directly for now, or fetch top categories
          // For now, we will skip the selection step for learners and just go to the dashboard
          // because the dashboard handles category selection.
          // setSimStep('ladder'); 
      }
  }, [showSimulationModal, simType, simStep]);

  const openSimulation = (type: SimType) => {
      setSimType(type);
      if (type === 'university') {
          setSimStep('uni');
          setShowSimulationModal(true);
      } else if (type === 'learner') {
          // Direct redirect for learner simulation with explicit type to avoid state race condition
          finalizeSimulation({ name: 'زائر متعلم' }, 'learner');
          return;
      } else {
          setSimStep('class');
          setShowSimulationModal(true);
      }
  };

  const finalizeSimulation = (finalData: any, typeOverride?: SimType) => {
      // Use the override type if provided, otherwise fall back to state
      const activeSimType = typeOverride || simType;

      let destination = 'primary-dashboard';
      if (activeSimType === '2') destination = 'intermediate-dashboard';
      if (activeSimType === '3') destination = 'secondary-dashboard';
      if (activeSimType === 'university') destination = 'uni-student-dashboard';
      if (activeSimType === 'learner') destination = 'learner-dashboard';

      onNavigate(destination, {
          display_name: `محاكاة (${finalData.name || 'مستخدم'})`,
          username: "admin_sim",
          is_type: "student",
          account_type: activeSimType === 'learner' ? 'personal' : (activeSimType === 'university' ? 'university' : 'school'),
          is_simulated: true,
          ...finalData
      });
      setShowSimulationModal(false);
      resetSimState();
  };

  const resetSimState = () => {
      setSelUni(null); setSelCol(null); setSelDept(null);
      setSelBatch(''); setSelSem(1);
  };

  const handleSimulateClass = (cls: any) => {
      finalizeSimulation({ num_hub: cls.id, name: cls.name });
  };

  const handleUniSelect = (uni: any) => { setSelUni(uni); setSimStep('college'); };
  const handleColSelect = (col: any) => { setSelCol(col); setSimStep('dept'); };
  const handleDeptSelect = (dept: any) => { setSelDept(dept); setSimStep('batch'); };
  const handleBatchSelect = (batchId: string) => { setSelBatch(batchId); setSimStep('sem'); };
  
  const handleSemSelect = (semNum: number) => {
      setSelSem(semNum);
      const hubId = `${selUni.university_id}_${selCol.college_id}_${selDept.department_id}_${selBatch}_${semNum}`;
      finalizeSimulation({ 
        num_hub: hubId, 
        name: `${selUni.university_name} - ${selDept.department_name}`,
        university_data: {
            university_id: selUni.university_id,
            college_id: selCol.college_id,
            department_id: selDept.department_id,
            semester_number: semNum
        },
        batch_number: selBatch
      });
  };

  const AdminSection = ({ title, children }: { title: string; children?: React.ReactNode }) => (
    <div className="space-y-3 mb-8">
      <h3 className="text-right text-[10px] font-black text-primary uppercase tracking-[0.2em] px-2">{title}</h3>
      <div className="grid grid-cols-1 gap-3">
        {children}
      </div>
    </div>
  );

  const MenuButton = ({ title, desc, icon: Icon, color, onClick }: any) => (
    <button 
      onClick={onClick}
      className="bg-white p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all active:scale-[0.98]"
    >
      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-primary transition-transform group-hover:translate-x-[-4px] rotate-180" />
      <div className="text-right flex-1 mr-4">
        <span className="block text-sm font-black text-gray-800 dark:text-white">{title}</span>
        <span className="text-[10px] text-gray-400 font-bold">{desc}</span>
      </div>
      <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center shrink-0 shadow-sm`}>
        <Icon className="w-6 h-6" />
      </div>
    </button>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in relative overflow-y-auto no-scrollbar" dir="rtl">
      <div className="bg-gray-900 text-white p-6 pt-10 rounded-b-[3rem] shadow-xl relative overflow-hidden mb-6">
        <img src={BRAND.LOGO_ONLY} className="absolute -left-10 -top-10 w-40 opacity-5 rotate-12" alt="bg" />
        <div className="relative z-10 flex justify-between items-center">
          <div className="flex gap-2">
            <button onClick={onBack} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
              <ArrowRight className="w-5 h-5 rotate-180" />
            </button>
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); window.location.reload(); }}
              className="p-2 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500 hover:text-white transition-all active:scale-95"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-black">لوحة التحكم والادارة</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">Management Hub</p>
          </div>
        </div>
      </div>

      <div className="p-4 pt-2">
        {/* Tracking Toggle */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm mb-8">
            <div className="flex items-center justify-between mb-4">
                <div className="text-right">
                    <h3 className="text-sm font-black text-gray-800 dark:text-white">تتبع المعلمين والمشرفين</h3>
                    <p className="text-[9px] text-gray-400 font-bold">تسجيل كل عمليات النشر والتعديل والحذف</p>
                </div>
                <button onClick={toggleTracking} className={`transition-all ${isTrackingEnabled ? 'text-primary' : 'text-gray-300'}`}>
                    {isTrackingEnabled ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10" />}
                </button>
            </div>
            {isTrackingEnabled && (
                <button onClick={() => onNavigate('admin-logs')} className="w-full py-3 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl flex items-center justify-center gap-2 text-xs font-black text-gray-600 dark:text-gray-300 hover:bg-primary/5 hover:text-primary transition-all">
                    <History className="w-4 h-4" />
                    <span>عرض سجل النشاط الإداري</span>
                </button>
            )}
        </div>

        <AdminSection title="إدارة النظام الفنية">
           <MenuButton 
             title="إعدادات الهوية والنظام" 
             desc="تغيير اسم التطبيق، الشعارات، ووضع الصيانة" 
             icon={Palette} 
             color="bg-indigo-50 text-indigo-600" 
             onClick={() => onNavigate('system-settings')} 
           />
           <MenuButton 
             title="جسر WebView والموبايل" 
             desc="اختبار أدوات التواصل مع تطبيق الـ APK الأصلي" 
             icon={Smartphone} 
             color="bg-blue-50 text-blue-600" 
             onClick={() => onNavigate('webview-debug')} 
           />
           <MenuButton 
             title="مدير البيانات الشامل" 
             desc="حذف وتنظيف عناصر قاعدة البيانات بسهولة" 
             icon={Trash2} 
             color="bg-red-50 text-red-600" 
             onClick={() => onNavigate('data-manager')} 
           />
           <MenuButton 
             title="تاريخ النسخ البرمجية" 
             desc="عرض كافة التعديلات والرجوع إليها" 
             icon={GitBranch} 
             color="bg-purple-100 text-purple-700" 
             onClick={() => onNavigate('app-history')} 
           />
        </AdminSection>

        {/* 1. المؤسسة والكوادر */}
        <AdminSection title="إدارة المؤسسة والكوادر">
           <MenuButton title="نظام التنقل الذكي" desc="التنقل بين المدارس الخاصة حسب المرحلة والصف" icon={Zap} color="bg-primary/10 text-primary" onClick={() => onNavigate('private-school-navigator')} />
           <MenuButton title="إدارة الكوادر" desc="إدارة المعلمين، المساعدين، والصلاحيات" icon={UserCog} color="bg-blue-50 text-blue-600" onClick={() => onNavigate('staff-management')} />
           <MenuButton title="إدارة المنشآت والجامعات" desc="إضافة وتعديل بيانات الجامعات والكليات" icon={Building2} color="bg-emerald-50 text-emerald-600" onClick={() => onNavigate('add-university')} />
           <MenuButton title="إدارة المدارس الخاصة" desc="إضافة وتعديل بيانات المدارس الخاصة" icon={School} color="bg-amber-50 text-amber-600" onClick={() => onNavigate('add-private-school')} />
        </AdminSection>

        {/* 2. إدارة النظام والمحتوى */}
        <AdminSection title="إدارة النظام والمحتوى">
           <MenuButton title="إدارة الفصول الدراسية" desc="بناء وتعديل هيكل الفصول (num_hub)" icon={Layers} color="bg-orange-50 text-orange-600" onClick={() => onNavigate('classroom-management')} />
           <MenuButton title="إدارة المنهج والمحتوى العام" desc="إضافة مواد ودروس في المنهج المركزي" icon={BookOpen} color="bg-purple-50 text-purple-600" onClick={() => onNavigate('course-content-manager')} />
           <MenuButton title="إدارة المرحلة الابتدائية" desc="التحكم في محتوى وقرارات الابتدائي" icon={Smile} color="bg-yellow-50 text-yellow-600" onClick={() => onNavigate('primary-admin')} />
           <MenuButton title="إدارة المرحلة المتوسطة" desc="التحكم في محتوى وقرارات المتوسط" icon={Grid} color="bg-orange-50 text-orange-600" onClick={() => onNavigate('intermediate-admin')} />
           <MenuButton title="إدارة المرحلة الثانوية" desc="التحكم في محتوى وقرارات الثانوي" icon={GraduationCap} color="bg-blue-50 text-blue-600" onClick={() => onNavigate('secondary-admin')} />
           <MenuButton title="إدارة الجامعة (متقدم)" desc="إدارة المقررات، الطلاب، الجداول والملخصات" icon={Building2} color="bg-indigo-100 text-indigo-700" onClick={() => onNavigate('UniDashboardAdmin')} />
           <MenuButton title="إدارة الجامعة" desc="إدارة المحتوى للمسارات الجامعية" icon={School} color="bg-indigo-50 text-indigo-600" onClick={() => onNavigate('university-admin')} />
           <MenuButton title="إدارة المدرسة الخاصة" desc="إدارة الطلاب، المعلمين، والمالية للمدارس" icon={Building2} color="bg-amber-100 text-amber-700" onClick={() => onNavigate('private-school-dashboard')} />
           {/* New Learner Admin Button */}
           <MenuButton title="إدارة التعلم الذاتي" desc="إدارة المسارات والكورسات والمحتوى" icon={Laptop} color="bg-pink-50 text-pink-600" onClick={() => onNavigate('learner-admin')} />
        </AdminSection>

        {/* 3. أدوات المعلم والتعليم */}
        <AdminSection title="أدوات المعلم والتعليم">
          <MenuButton title="لوحة المعلم" desc="إدارة الدروس، الإحصائيات، والأرباح" icon={LayoutDashboard} color="bg-blue-50 text-blue-500" onClick={() => onNavigate('teacher-dashboard')} />
          <MenuButton title="إدارة الطلاب" desc="متابعة الحضور والدرجات والتفاعل" icon={Users} color="bg-teal-50 text-teal-600" onClick={() => onNavigate('student-management')} />
          <MenuButton title="سوق الكورسات" desc="نشر وإدارة الكورسات المتاحة للبيع" icon={Database} color="bg-pink-50 text-pink-600" onClick={() => onNavigate('course-market')} />
        </AdminSection>

        {/* 4. محاكاة تجربة الطلاب */}
        <AdminSection title="محاكاة تجربة الطلاب">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => openSimulation('1')} className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                <Smile className="w-5 h-5 text-green-500" />
                <span className="text-[10px] font-black dark:text-white">الابتدائي</span>
            </button>
            <button onClick={() => openSimulation('2')} className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                <Grid className="w-5 h-5 text-orange-500" />
                <span className="text-[10px] font-black dark:text-white">المتوسط</span>
            </button>
            <button onClick={() => openSimulation('3')} className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-500" />
                <span className="text-[10px] font-black dark:text-white">الثانوي</span>
            </button>
            <button onClick={() => openSimulation('university')} className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                <School className="w-5 h-5 text-emerald-500" />
                <span className="text-[10px] font-black dark:text-white">الجامعي</span>
            </button>
            {/* Learner Simulation Button */}
            <button onClick={() => openSimulation('learner')} className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2 col-span-2">
                <Laptop className="w-5 h-5 text-purple-500" />
                <span className="text-[10px] font-black dark:text-white">محاكاة التعلم الذاتي</span>
            </button>
          </div>
        </AdminSection>

        {/* 5. الأدوات المتقدمة والذكاء الاصطناعي */}
        <AdminSection title="الأدوات المتقدمة والتقنية">
           <MenuButton title="التحكم الجامعي الموحد" desc="إدارة الميزات والأزرار الجامعية" icon={ShieldCheck} color="bg-indigo-100 text-indigo-700" onClick={() => onNavigate('university-control-panel')} />
           <MenuButton title="مساعد الذكاء الاصطناعي" desc="لوحة تحكم البوت والتحليلات الذكية" icon={BrainCircuit} color="bg-purple-100 text-purple-700" onClick={() => onNavigate('ai-assistant')} />
           <MenuButton title="جسر تيليجرام" desc="تحميل ورفع الملفات عبر سحابة تيليجرام" icon={Smartphone} color="bg-blue-100 text-blue-700" onClick={() => onNavigate('telegram-bridge')} />
           <MenuButton title="المحطة البرمجية" desc="إدارة بيانات الروابط والـ Endpoints" icon={Code} color="bg-gray-100 text-gray-700" onClick={() => onNavigate('data-endpoint')} />
        </AdminSection>
      </div>

      {/* Simulation Modal */}
      {showSimulationModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
           <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl animate-slide-up relative flex flex-col max-h-[85vh]">
              
              <div className="flex justify-between items-center mb-6 border-b dark:border-gray-800 pb-4">
                  <button onClick={() => setShowSimulationModal(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full">
                     <X className="w-5 h-5 text-gray-400" />
                  </button>
                  <h2 className="text-lg font-black text-primary">
                      {simType === 'university' ? 'محاكاة الجامعي' : simType === 'learner' ? 'محاكاة التعلم الحر' : 'اختيار الفصل'}
                  </h2>
                  <div className="w-9"></div>
              </div>

              {loading ? <div className="py-20 flex flex-col items-center"><Loader2 className="w-10 h-10 animate-spin text-primary mb-4" /><p className="text-xs font-black text-gray-400">جاري التحميل...</p></div> : (
                 <div className="flex-1 overflow-y-auto no-scrollbar pb-4">
                    
                    {/* Step: Class Selection (School) */}
                    {simStep === 'class' && (
                        <div className="grid grid-cols-2 gap-3">
                            {availableClasses.map((cls) => (
                            <button key={cls.id} onClick={() => handleSimulateClass(cls)} className="p-4 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl flex flex-col items-center gap-2 hover:border-primary/50 transition-all group">
                                <CheckCircle2 className="w-5 h-5 text-primary" />
                                <span className="text-xs font-black text-center dark:text-gray-200">{cls.name}</span>
                            </button>
                            ))}
                        </div>
                    )}

                    {/* Step: University Selection */}
                    {simStep === 'uni' && (
                        <div className="space-y-2">
                            <p className="text-right text-[10px] font-black text-primary mb-2 uppercase">اختر الجامعة المحاكية</p>
                            {universities.map(u => (
                                <button key={u.university_id} onClick={() => handleUniSelect(u)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-between group hover:bg-primary/5 border border-transparent hover:border-primary/20">
                                    <ChevronLeft className="w-4 h-4 text-gray-300 group-hover:text-primary" />
                                    <span className="font-bold text-sm text-gray-700 dark:text-gray-200">{u.university_name}</span>
                                    <Building2 className="w-5 h-5 text-primary" />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Step: College Selection */}
                    {simStep === 'college' && (
                        <div className="space-y-2">
                            <button onClick={() => setSimStep('uni')} className="text-[10px] font-black text-primary mb-4 flex items-center gap-1"><ChevronRight className="w-3 h-3" /> رجوع للجامعات</button>
                            {selUni && Object.values(selUni.colleges || {}).map((c: any) => (
                                <button key={c.college_id} onClick={() => handleColSelect(c)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-between group hover:bg-primary/5 border border-transparent hover:border-primary/20">
                                    <ChevronLeft className="w-4 h-4 text-gray-300" />
                                    <span className="font-bold text-sm text-gray-700 dark:text-gray-200">{c.name_college}</span>
                                    <School className="w-5 h-5 text-emerald-500" />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Step: Dept Selection */}
                    {simStep === 'dept' && (
                        <div className="space-y-2">
                            <button onClick={() => setSimStep('college')} className="text-[10px] font-black text-primary mb-4 flex items-center gap-1"><ChevronRight className="w-3 h-3" /> رجوع للكليات</button>
                            {selCol && Object.values(selCol.department || {}).map((d: any) => (
                                <button key={d.department_id} onClick={() => handleDeptSelect(d)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-between group hover:bg-primary/5 border border-transparent hover:border-primary/20">
                                    <ChevronLeft className="w-4 h-4 text-gray-300" />
                                    <span className="font-bold text-sm text-gray-700 dark:text-gray-200">{d.department_name}</span>
                                    <Layers className="w-5 h-5 text-blue-500" />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Step: Batch Selection */}
                    {simStep === 'batch' && (
                        <div className="space-y-2">
                             <button onClick={() => setSimStep('dept')} className="text-[10px] font-black text-primary mb-4 flex items-center gap-1"><ChevronRight className="w-3 h-3" /> رجوع للأقسام</button>
                             <div className="grid grid-cols-2 gap-2">
                                {selDept && Object.values(selDept.batches || {}).map((b: any) => (
                                    <button key={b.batch_id} onClick={() => handleBatchSelect(b.batch_id)} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-transparent hover:border-primary text-sm font-black text-gray-700 dark:text-gray-200">{b.batch_name}</button>
                                ))}
                                {(!selDept?.batches) && [1,2,3].map(i => (
                                    <button key={i} onClick={() => handleBatchSelect(i.toString())} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-transparent hover:border-primary text-sm font-black text-gray-700 dark:text-gray-200">الدفعة {i}</button>
                                ))}
                             </div>
                        </div>
                    )}

                    {/* Step: Semester Selection */}
                    {simStep === 'sem' && (
                        <div className="space-y-2">
                             <button onClick={() => setSimStep('batch')} className="text-[10px] font-black text-primary mb-4 flex items-center gap-1"><ChevronRight className="w-3 h-3" /> رجوع للدفعات</button>
                             <div className="grid grid-cols-2 gap-2">
                                {[1,2,3,4,5,6,7,8].map(i => (
                                    <button key={i} onClick={() => handleSemSelect(i)} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-transparent hover:border-primary text-xs font-black text-gray-700 dark:text-gray-200">السمستر {i}</button>
                                ))}
                             </div>
                        </div>
                    )}

                 </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
};

export default AdminMenu;
