import React, { useState, useEffect } from 'react';
import { 
  Building2, School, Layers, ChevronLeft, Search, 
  CheckCircle2, RefreshCw, AlertCircle, ArrowRight, ArrowLeft,
  Users, UserCircle, Briefcase, ShieldCheck, UserPlus,
  BookOpen, GraduationCap, Laptop, Star, Zap, Info
} from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface PrivateSchoolNavigatorProps {
  onBack: () => void;
  onNavigate: (page: string, data?: any) => void;
  userData?: any;
}

const PrivateSchoolNavigator: React.FC<PrivateSchoolNavigatorProps> = ({ onBack, onNavigate, userData }) => {
  const { dir } = useTheme();
  const [step, setStep] = useState<'role' | 'stage' | 'school' | 'grade'>('role');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>(userData?.is_type || 'student');
  const [selectedStageId, setSelectedStageId] = useState<string>('');
  const [selectedSchool, setSelectedSchool] = useState<any>(null);

  useEffect(() => {
    setLoading(true);
    const schoolsRef = ref(db, 'priv_sch/list');
    const unsubscribe = onValue(schoolsRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.values(snapshot.val()) as any[];
        setSchools(list);
      } else {
        setSchools([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const roles = [
    { id: 'student', label: 'طالب', icon: UserCircle, color: 'bg-blue-500', desc: 'استعراض الدروس والأنشطة' },
    { id: 'teacher', label: 'معلم', icon: Briefcase, color: 'bg-green-500', desc: 'إدارة المحتوى التعليمي' },
    { id: 'supervisor', label: 'مشرف', icon: ShieldCheck, color: 'bg-purple-500', desc: 'الرقابة والأداء العام' },
    { id: 'parent', label: 'ولي أمر', icon: UserPlus, color: 'bg-orange-500', desc: 'متابعة نتائج الأبناء' },
  ];

  const stages = [
    { id: 'primary', label: 'ابتدائي خاص', icon: BookOpen, color: 'bg-blue-600', code: '📘', desc: 'تأسيس متين لمستقبل مشرق' },
    { id: 'middle', label: 'متوسط خاص', icon: Layers, color: 'bg-green-600', code: '📗', desc: 'تطوير المهارات والقدرات الذهنية' },
    { id: 'secondary', label: 'ثانوي خاص', icon: GraduationCap, color: 'bg-red-600', code: '📕', desc: 'بوابة التفوق للجامعات المتميزة' },
  ];

  const filteredSchools = schools.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase());
    const hasStage = s.stages && Object.values(s.stages).some((st: any) => st.id === selectedStageId);
    return matchesSearch && hasStage;
  });

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
    setStep('stage');
  };

  const handleStageSelect = (stageId: string) => {
    setSelectedStageId(stageId);
    setStep('school');
    setSearchQuery('');
  };

  const handleSchoolSelect = (school: any) => {
    setSelectedSchool(school);
    setStep('grade');
  };

  const handleGradeSelect = (gradeId: string) => {
    const navData = {
        ...userData,
        is_type: selectedRole,
        private_school_data: {
            school_id: selectedSchool.id,
            stage_id: selectedStageId,
            grade_id: gradeId,
            role: selectedRole
        },
        account_type: 'private_school'
    };

    if (selectedStageId === 'primary') onNavigate('primary-dashboard', navData);
    else if (selectedStageId === 'intermediate') onNavigate('intermediate-dashboard', navData);
    else if (selectedStageId === 'secondary') onNavigate('secondary-dashboard', navData);
    else onNavigate('primary-dashboard', navData);
  };

  const currentStageInfo = stages.find(s => s.id === selectedStageId);
  const currentRoleInfo = roles.find(r => r.id === selectedRole);

  return (
    <div className="w-full bg-surface dark:bg-gray-950 min-h-screen animate-fade-in flex flex-col" dir={dir}>
      {/* Dynamic Header */}
      <div className={`p-6 pt-12 flex flex-col relative overflow-hidden transition-colors duration-500 ${step === 'role' ? 'bg-gray-900' : currentStageInfo?.color || 'bg-primary'}`}>
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
          <div className="flex items-center justify-between relative z-10 mb-6">
              <button 
                onClick={() => {
                    if (step === 'role') onBack();
                    else if (step === 'stage') setStep('role');
                    else if (step === 'school') setStep('stage');
                    else if (step === 'grade') setStep('school');
                }} 
                className="p-3 bg-white/20 backdrop-blur-md text-white rounded-2xl hover:bg-white/30 transition-all"
              >
                {dir === 'rtl' ? <ArrowRight className="w-6 h-6" /> : <ArrowLeft className="w-6 h-6" />}
              </button>
              <div className="text-right">
                  <h2 className="text-xl font-black text-white">المدارس الخاصة</h2>
                  <p className="text-[10px] text-white/70 font-black uppercase tracking-widest mt-0.5">Smart Navigation System</p>
              </div>
          </div>

          <div className="flex items-end justify-between relative z-10">
              <div className="text-right">
                  <h1 className="text-2xl font-black text-white">
                      {step === 'role' ? 'تحديد الهوية' : step === 'stage' ? 'اختر المرحلة' : step === 'school' ? 'قائمة المدارس' : 'اختر الصف'}
                  </h1>
                  <p className="text-xs text-white/80 font-bold">
                      {step === 'role' ? 'اختر دورك داخل النظام' : step === 'stage' ? 'حدد مسارك التعليمي للبدء' : step === 'school' ? `مدارس ${currentStageInfo?.label.split(' ')[0]}` : selectedSchool?.name}
                  </p>
              </div>
              <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center text-white border border-white/30 shadow-2xl">
                  {step === 'role' ? <Users className="w-10 h-10" /> : currentStageInfo && <currentStageInfo.icon className="w-10 h-10" />}
              </div>
          </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto no-scrollbar pb-32 -mt-6 bg-surface dark:bg-gray-950 rounded-t-[2.5rem] relative z-20">
         {step === 'role' && (
             <div className="grid grid-cols-1 gap-4 pt-6 animate-slide-up">
                 {roles.map((role) => (
                     <button 
                        key={role.id} 
                        onClick={() => handleRoleSelect(role.id)}
                        className="w-full p-5 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-xl shadow-black/5 flex items-center justify-between group active:scale-95 transition-all"
                     >
                         <ChevronLeft className={`w-5 h-5 text-gray-300 group-hover:text-primary transition-colors ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                         <div className="text-right flex-1 px-4">
                             <h3 className="font-black text-gray-800 dark:text-white text-sm">{role.label}</h3>
                             <p className="text-[10px] text-gray-400 font-bold">{role.desc}</p>
                         </div>
                         <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg ${role.color}`}>
                             <role.icon className="w-7 h-7" />
                         </div>
                     </button>
                 ))}
             </div>
         )}

         {step === 'stage' && (
             <div className="space-y-4 pt-6 animate-slide-up">
                 {stages.map((stage) => (
                     <button 
                        key={stage.id} 
                        onClick={() => handleStageSelect(stage.id)}
                        className="w-full p-6 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-xl shadow-black/5 flex items-center justify-between group hover:scale-[1.02] transition-all relative overflow-hidden active:scale-95"
                     >
                         <div className={`absolute left-0 top-0 bottom-0 w-3 ${stage.color}`}></div>
                         <ChevronLeft className={`w-6 h-6 text-gray-200 group-hover:text-primary transition-colors ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                         <div className="text-right flex-1 px-4">
                             <div className="flex items-center justify-end gap-2 mb-1">
                                <h3 className="font-black text-gray-800 dark:text-white text-lg">{stage.label}</h3>
                                <span className="text-xl">{stage.code}</span>
                             </div>
                             <p className="text-[10px] text-gray-400 font-bold">{stage.desc}</p>
                         </div>
                         <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl ${stage.color} group-hover:rotate-6 transition-transform`}>
                             <stage.icon className="w-7 h-7" />
                         </div>
                     </button>
                 ))}
             </div>
         )}

         {step === 'school' && (
            <div className="space-y-4 pt-6 animate-slide-up">
               <div className="relative mb-6">
                  <input 
                    type="text" 
                    placeholder={`ابحث عن مدرسة...`} 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-14 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-5 pr-12 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white"
                  />
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
               </div>

               {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-4 text-center">
                      <div className="relative">
                          <RefreshCw className="w-12 h-12 animate-spin text-primary opacity-40" />
                          <School className="absolute inset-0 m-auto w-5 h-5 text-primary opacity-60" />
                      </div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">تحديث قائمة المدارس...</p>
                  </div>
               ) : filteredSchools.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                     {filteredSchools.map(school => (
                        <button 
                            key={school.id} 
                            onClick={() => handleSchoolSelect(school)} 
                            className="w-full p-4 bg-white dark:bg-gray-900 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all hover:shadow-lg active:scale-[0.98]"
                        >
                           <ChevronLeft className={`w-5 h-5 text-gray-300 group-hover:translate-x-[-4px] transition-transform ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                           <div className="text-right flex-1 px-4">
                              <h3 className="font-black text-gray-800 dark:text-white text-sm">{school.name}</h3>
                              <div className="flex items-center justify-end gap-2 mt-1">
                                  <span className="text-[8px] bg-gray-50 dark:bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full font-black border border-gray-100 dark:border-gray-700">Sudan - {school.city}</span>
                                  <span className="text-[8px] text-primary font-black uppercase">Official Partner</span>
                              </div>
                           </div>
                           <div className="w-14 h-14 bg-white dark:bg-gray-800 rounded-2xl flex items-center justify-center text-gray-300 overflow-hidden shadow-sm border border-gray-50 dark:border-gray-700">
                              {school.logo ? <img src={school.logo} className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7" />}
                           </div>
                        </button>
                     ))}
                  </div>
               ) : (
                  <div className="py-20 text-center opacity-40">
                     <AlertCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                     <p className="font-black text-sm text-gray-500">لا توجد مدارس متاحة حالياً</p>
                  </div>
               )}
            </div>
         )}

         {step === 'grade' && selectedSchool && (
            <div className="pt-6 animate-slide-up">
               <div className="grid grid-cols-2 gap-4">
                  {(() => {
                      const stage = Object.values(selectedSchool.stages || {}).find((s: any) => s.id === selectedStageId) as any;
                      const grades = stage?.grades ? Object.values(stage.grades) : [];
                      
                      return grades.length > 0 ? grades.map((grade: any) => (
                        <button 
                            key={grade.id} 
                            onClick={() => handleGradeSelect(grade.id)} 
                            className="p-8 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-xl shadow-black/5 flex flex-col items-center gap-4 group hover:border-primary transition-all active:scale-[0.95]"
                        >
                           <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-all shadow-inner ${currentStageInfo?.color} text-white group-hover:scale-110 shadow-xl`}>
                              <CheckCircle2 className="w-9 h-9" />
                           </div>
                           <div className="text-center">
                               <span className="font-black text-xs text-gray-800 dark:text-gray-200 block">{grade.name}</span>
                               <span className="text-[8px] text-gray-400 font-bold uppercase mt-1">Select Grade</span>
                           </div>
                        </button>
                      )) : (
                        <div className="col-span-2 py-10 text-center opacity-40 font-bold text-xs">لا توجد صفوف متاحة</div>
                      );
                  })()}
               </div>
            </div>
         )}
      </div>

      {/* Modern Status Stepper */}
      <div className="fixed bottom-0 left-0 right-0 p-6 pb-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-t dark:border-gray-800 z-30">
          <div className="flex items-center justify-between gap-4 max-w-xs mx-auto">
              {['role', 'stage', 'school', 'grade'].map((s, i) => {
                  const isActive = step === s;
                  const isCompleted = (step === 'grade' && i < 3) || (step === 'school' && i < 2) || (step === 'stage' && i < 1);
                  return (
                      <div key={s} className="flex flex-col items-center gap-2 flex-1">
                          <div className={`h-1.5 w-full rounded-full transition-all duration-700 ${isActive || isCompleted ? (currentStageInfo?.color || 'bg-primary') : 'bg-gray-100 dark:bg-gray-800'}`}></div>
                          <span className={`text-[7px] font-black uppercase tracking-tighter ${isActive ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>Step 0{i+1}</span>
                      </div>
                  );
              })}
          </div>
      </div>
    </div>
  );
};

export default PrivateSchoolNavigator;
