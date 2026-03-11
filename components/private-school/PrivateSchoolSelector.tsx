import React, { useState, useEffect } from 'react';
import { 
  Building2, School, Layers, ChevronLeft, Search, 
  CheckCircle2, RefreshCw, AlertCircle, ArrowRight, ArrowLeft,
  Users, UserCircle, Briefcase, ShieldCheck, UserPlus,
  BookOpen, GraduationCap, Laptop, Star
} from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolSelectorProps {
  onBack: () => void;
  onComplete: (data: { 
    school_id: string; 
    stage_id: string; 
    grade_id: string;
    role: string;
  }) => void;
}

const PrivateSchoolSelector: React.FC<PrivateSchoolSelectorProps> = ({ onBack, onComplete }) => {
  const { dir } = useTheme();
  const [step, setStep] = useState<'role' | 'stage' | 'school' | 'grade'>('role');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [selectedStageId, setSelectedStageId] = useState<string>('');
  const [selectedSchool, setSelectedSchool] = useState<any>(null);

  useEffect(() => {
    setLoading(true);
    const schoolsRef = ref(db, 'edu/priv_sch/list');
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
    { id: 'student', label: 'طالب', icon: UserCircle, color: 'bg-blue-500', desc: 'للوصول إلى الدروس والواجبات' },
    { id: 'teacher', label: 'معلم', icon: Briefcase, color: 'bg-green-500', desc: 'لإدارة الصفوف والطلاب' },
    { id: 'supervisor', label: 'مشرف', icon: ShieldCheck, color: 'bg-purple-500', desc: 'للمتابعة والإشراف الإداري' },
    { id: 'parent', label: 'ولي أمر', icon: UserPlus, color: 'bg-orange-500', desc: 'لمتابعة أداء الأبناء' },
  ];

  const stages = [
    { id: 'primary', label: 'ابتدائي خاص', icon: BookOpen, color: 'bg-blue-600', code: '📘' },
    { id: 'middle', label: 'متوسط خاص', icon: Layers, color: 'bg-green-600', code: '📗' },
    { id: 'secondary', label: 'ثانوي خاص', icon: GraduationCap, color: 'bg-red-600', code: '📕' },
  ];

  const filteredSchools = schools.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase());
    // Filter schools that have the selected stage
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
    onComplete({
      school_id: selectedSchool.id,
      stage_id: selectedStageId,
      grade_id: gradeId,
      role: selectedRole
    });
  };

  const currentStageInfo = stages.find(s => s.id === selectedStageId);

  return (
    <div className="w-full bg-white dark:bg-gray-900 min-h-screen animate-fade-in flex flex-col" dir={dir}>
      {/* Header */}
      <div className="p-4 pt-10 flex items-center justify-between border-b dark:border-gray-800 bg-white dark:bg-gray-900 sticky top-0 z-20">
         <button 
            onClick={() => {
                if (step === 'role') onBack();
                else if (step === 'stage') setStep('role');
                else if (step === 'school') setStep('stage');
                else if (step === 'grade') setStep('school');
            }} 
            className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-primary/5 transition-all"
         >
            {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-400" /> : <ArrowLeft className="w-5 h-5 text-gray-400" />}
         </button>
         <div className="text-right">
            <h2 className="text-lg font-black text-gray-800 dark:text-white">
                {step === 'role' ? 'من أنت؟' : step === 'stage' ? 'اختر المرحلة' : step === 'school' ? 'اختر المدرسة' : 'اختر الصف'}
            </h2>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">
                {step === 'role' ? 'Identity Selection' : step === 'stage' ? 'Smart Navigation' : currentStageInfo?.label}
            </p>
         </div>
         <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${step === 'role' ? 'bg-primary/10 text-primary' : currentStageInfo?.color + ' text-white'}`}>
            {step === 'role' ? <Users className="w-6 h-6" /> : currentStageInfo && <currentStageInfo.icon className="w-6 h-6" />}
         </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto no-scrollbar pb-32">
         {step === 'role' && (
             <div className="space-y-4 animate-slide-up">
                 <div className="text-center py-6">
                     <p className="text-xs font-bold text-gray-400">يرجى تحديد هويتك للمتابعة داخل النظام</p>
                 </div>
                 <div className="grid grid-cols-1 gap-4">
                     {roles.map((role) => (
                         <button 
                            key={role.id} 
                            onClick={() => handleRoleSelect(role.id)}
                            className="w-full p-5 bg-white dark:bg-gray-800 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all active:scale-[0.98]"
                         >
                             <ChevronLeft className={`w-5 h-5 text-gray-300 ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                             <div className="text-right flex-1 px-4">
                                 <h3 className="font-black text-gray-800 dark:text-white text-sm">{role.label}</h3>
                                 <p className="text-[10px] text-gray-400 font-bold">{role.desc}</p>
                             </div>
                             <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl ${role.color}`}>
                                 <role.icon className="w-7 h-7" />
                             </div>
                         </button>
                     ))}
                 </div>
             </div>
         )}

         {step === 'stage' && (
             <div className="space-y-4 animate-slide-up">
                 <div className="text-center py-6">
                     <p className="text-xs font-bold text-gray-400">اختر المرحلة الدراسية للمدارس الخاصة</p>
                 </div>
                 <div className="space-y-4">
                     {stages.map((stage) => (
                         <button 
                            key={stage.id} 
                            onClick={() => handleStageSelect(stage.id)}
                            className="w-full p-8 rounded-[2.5rem] border-2 border-transparent bg-white dark:bg-gray-800 shadow-xl shadow-black/5 flex items-center justify-between group hover:scale-[1.02] transition-all relative overflow-hidden"
                         >
                             <div className={`absolute left-0 top-0 bottom-0 w-3 ${stage.color}`}></div>
                             <ChevronLeft className={`w-6 h-6 text-gray-200 group-hover:text-primary transition-colors ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                             <div className="text-right flex-1 px-6">
                                 <div className="flex items-center justify-end gap-2 mb-1">
                                    <h3 className="font-black text-gray-800 dark:text-white text-lg">{stage.label}</h3>
                                    <span className="text-xl">{stage.code}</span>
                                 </div>
                                 <p className="text-[11px] text-gray-400 font-bold">تصفح مدارس {stage.label.split(' ')[0]}</p>
                             </div>
                             <div className={`w-16 h-16 rounded-3xl flex items-center justify-center text-white shadow-2xl ${stage.color} group-hover:rotate-6 transition-transform`}>
                                 <stage.icon className="w-8 h-8" />
                             </div>
                         </button>
                     ))}
                 </div>
             </div>
         )}

         {step === 'school' && (
            <div className="space-y-4 animate-slide-up">
               <div className="relative mb-6">
                  <input 
                    type="text" 
                    placeholder={`بحث عن مدرسة ${currentStageInfo?.label.split(' ')[0]}...`} 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-14 bg-gray-50 dark:bg-gray-800 border border-transparent rounded-2xl px-5 pr-12 text-right text-xs font-bold outline-none focus:border-primary shadow-inner dark:text-white"
                  />
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
               </div>

               {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-4">
                      <RefreshCw className="w-10 h-10 animate-spin text-primary opacity-40" />
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">جاري جلب قائمة المدارس...</p>
                  </div>
               ) : filteredSchools.length > 0 ? (
                  <div className="space-y-4">
                     {filteredSchools.map(school => (
                        <button 
                            key={school.id} 
                            onClick={() => handleSchoolSelect(school)} 
                            className="w-full p-4 bg-white dark:bg-gray-800 rounded-[2.2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all hover:shadow-lg active:scale-[0.98]"
                        >
                           <ChevronLeft className={`w-5 h-5 text-gray-300 group-hover:translate-x-[-4px] transition-transform ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                           <div className="text-right flex-1 px-4">
                              <h3 className="font-black text-gray-800 dark:text-white text-sm">{school.name}</h3>
                              <p className="text-[10px] text-gray-400 font-bold mt-0.5">{school.city} - {school.curriculum_type || 'المنهج القومي'}</p>
                           </div>
                           <div className="w-14 h-14 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center text-gray-300 overflow-hidden shadow-inner border border-gray-100 dark:border-gray-600">
                              {school.logo ? <img src={school.logo} className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7" />}
                           </div>
                        </button>
                     ))}
                  </div>
               ) : (
                  <div className="py-20 text-center opacity-40">
                     <AlertCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                     <p className="font-black text-sm">لا توجد مدارس مطابقة للبحث في هذه المرحلة</p>
                  </div>
               )}
            </div>
         )}

         {step === 'grade' && selectedSchool && (
            <div className="animate-slide-up">
               <div className="bg-primary/5 rounded-3xl p-6 mb-8 text-center border border-primary/10">
                   <div className="w-16 h-16 bg-white dark:bg-gray-800 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg border border-gray-50 dark:border-gray-700 overflow-hidden">
                       {selectedSchool.logo ? <img src={selectedSchool.logo} className="w-full h-full object-cover" /> : <School className="w-8 h-8 text-primary" />}
                   </div>
                   <h3 className="font-black text-gray-800 dark:text-white">{selectedSchool.name}</h3>
                   <p className="text-[10px] text-gray-400 font-bold mt-1">اختر الصف الدراسي للمتابعة</p>
               </div>

               <div className="grid grid-cols-2 gap-4">
                  {(() => {
                      const stage = Object.values(selectedSchool.stages || {}).find((s: any) => s.id === selectedStageId) as any;
                      const grades = stage?.grades ? Object.values(stage.grades) : [];
                      
                      return grades.length > 0 ? grades.map((grade: any) => (
                        <button 
                            key={grade.id} 
                            onClick={() => handleGradeSelect(grade.id)} 
                            className="p-6 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-xl shadow-black/5 flex flex-col items-center gap-4 group hover:border-primary transition-all active:scale-[0.95]"
                        >
                           <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-inner ${currentStageInfo?.color} text-white group-hover:scale-110`}>
                              <CheckCircle2 className="w-8 h-8" />
                           </div>
                           <span className="font-black text-xs text-gray-800 dark:text-gray-200">{grade.name}</span>
                        </button>
                      )) : (
                        <div className="col-span-2 py-10 text-center opacity-40 font-bold text-xs">لا توجد صفوف مسجلة لهذه المرحلة في هذه المدرسة</div>
                      );
                  })()}
               </div>
            </div>
         )}
      </div>

      {/* Progress Footer */}
      <div className="p-6 bg-white dark:bg-gray-900 border-t dark:border-gray-800 sticky bottom-0 z-20">
          <div className="flex justify-center gap-2 mb-4">
              {['role', 'stage', 'school', 'grade'].map((s, i) => (
                  <div 
                    key={s} 
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                        (step === s || 
                         (step === 'grade' && i < 3) || 
                         (step === 'school' && i < 2) || 
                         (step === 'stage' && i < 1))
                        ? 'w-10 bg-primary' : 'w-3 bg-gray-100 dark:bg-gray-800'
                    }`}
                  />
              ))}
          </div>
          <p className="text-center text-[8px] font-black text-gray-400 uppercase tracking-[0.2em]">Step {['role', 'stage', 'school', 'grade'].indexOf(step) + 1} of 4</p>
      </div>
    </div>
  );
};

export default PrivateSchoolSelector;
