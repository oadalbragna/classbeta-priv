import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Building2, School, Layers, Plus, Trash2, UserPlus, 
  Loader2, ChevronLeft, Save, Search, Edit3, Lock, User, Hash, Key, 
  Languages, Globe, CheckCircle2, RefreshCw, Mail, Phone, GraduationCap, AtSign,
  UserCheck, Link, ChevronDown, ChevronUp, Filter, X, Calendar, MapPin, 
  BookOpen, Users, ShieldCheck, Briefcase
} from 'lucide-react';
import { ref, set, push, get, onValue, update, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';

interface AddPrivateSchoolPageProps {
  onBack: () => void;
  currentUser?: any;
}

const AddPrivateSchoolPage: React.FC<AddPrivateSchoolPageProps> = ({ onBack, currentUser }) => {
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [step, setStep] = useState(1);
  
  // Search States
  const [schoolSearchQuery, setSchoolSearchQuery] = useState('');

  // Data States
  const [schools, setSchools] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form States
  const [schoolData, setSchoolData] = useState({
    name: '',
    id_en: '',
    logo: '',
    identity_image: '',
    country: 'السودان',
    city: '',
    detailed_address: '',
    contact_phone: '',
    email: '',
    curriculum_type: 'sudanese',
    foundation_year: new Date().getFullYear(),
    registration_fees: '',
    status: 'active' as 'active' | 'under_review'
  });

  const [stages, setStages] = useState<any[]>([
    { id: 'primary', label: 'المرحلة الابتدائية', enabled: true, grades: [{ id: 'g1', name: 'الصف الأول', manualId: 'g1' }] },
    { id: 'intermediate', label: 'المرحلة المتوسطة', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول متوسط', manualId: 'g1' }] },
    { id: 'secondary', label: 'المرحلة الثانوية', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول ثانوي', manualId: 'g1' }] }
  ]);

  // Fetch Schools on Mount
  useEffect(() => {
    const schoolRef = ref(db, 'priv_sch/list');
    const unsubscribe = onValue(schoolRef, (snapshot) => {
      if (snapshot.exists()) {
        setSchools(Object.values(snapshot.val()));
      } else {
        setSchools([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setSchoolData({
      name: '', id_en: '', logo: '', identity_image: '', country: 'السودان', city: '',
      detailed_address: '', contact_phone: '', email: '', curriculum_type: 'sudanese',
      foundation_year: new Date().getFullYear(), registration_fees: '', status: 'active'
    });
    setStages([
      { id: 'primary', label: 'المرحلة الابتدائية', enabled: true, grades: [{ id: 'g1', name: 'الصف الأول', manualId: 'g1' }] },
      { id: 'intermediate', label: 'المرحلة المتوسطة', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول متوسط', manualId: 'g1' }] },
      { id: 'secondary', label: 'المرحلة الثانوية', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول ثانوي', manualId: 'g1' }] }
    ]);
    setStep(1);
  };

  const sanitizeId = (val: string, prefix: string) => {
    if (!val || !val.trim()) return `${prefix}_${Date.now()}`;
    return val.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  };

  const handleEditSchool = (school: any) => {
    setEditingId(school.id);
    setSchoolData({
      name: school.name,
      id_en: school.id,
      logo: school.logo || '',
      identity_image: school.identity_image || '',
      country: school.country || 'السودان',
      city: school.city || '',
      detailed_address: school.detailed_address || '',
      contact_phone: school.contact_phone || '',
      email: school.email || '',
      curriculum_type: school.curriculum_type || 'sudanese',
      foundation_year: school.foundation_year || 2024,
      registration_fees: school.registration_fees || '',
      status: school.status || 'active'
    });

    if (school.stages) {
        const formattedStages = Object.entries(school.stages).map(([id, s]: [string, any]) => ({
            id,
            label: s.label,
            enabled: true,
            grades: s.grades ? Object.entries(s.grades).map(([gid, g]: [string, any]) => ({ id: gid, name: g.name, manualId: gid })) : []
        }));
        // Merge with defaults to ensure all 3 stages exist in state
        const finalStages = stages.map(def => {
            const found = formattedStages.find(fs => fs.id === def.id);
            return found ? found : { ...def, enabled: false };
        });
        setStages(finalStages);
    }

    setViewMode('form');
    setStep(1);
  };

  const handleFinalSave = async () => {
    if (!schoolData.name.trim()) return alert("يرجى إدخال اسم المدرسة");
    
    setLoading(true);
    const schoolId = editingId || sanitizeId(schoolData.id_en, 'psch');
    
    try {
      const stagesObj: any = {};
      let hasError = false;

      stages.filter(s => s.enabled).forEach(s => {
        const gradesObj: any = {};
        const keysSet = new Set();

        s.grades.forEach((g: any, idx: number) => {
          const finalId = g.manualId?.trim() || `g${idx + 1}`;
          
          if (keysSet.has(finalId)) {
              alert(`خطأ: المفتاح "${finalId}" مكرر في ${s.label}. يرجى استخدام مفاتيح فريدة.`);
              hasError = true;
              return;
          }
          keysSet.add(finalId);
          gradesObj[finalId] = { id: finalId, name: g.name };
        });
        stagesObj[s.id] = { id: s.id, label: s.label, grades: gradesObj };
      });

      if (hasError) {
          setLoading(false);
          return;
      }

      const schoolNode = {
        ...schoolData,
        id: schoolId,
        stages: stagesObj,
        updated_at: Date.now()
      };
      
      await update(ref(db, `priv_sch/list/${schoolId}`), schoolNode);
      alert("تم حفظ بيانات المدرسة بنجاح");
      setViewMode('list');
    } catch (err) {
      console.error(err);
      alert("خطأ في الحفظ");
    } finally {
      setLoading(false);
    }
  };

  const addGrade = (stageIdx: number) => {
      const newStages = [...stages];
      const stage = newStages[stageIdx];
      const nextNum = stage.grades.length + 1;
      const nextId = `g${nextNum}`;
      stage.grades.push({ id: nextId, name: `الصف الجديد`, manualId: nextId });
      setStages(newStages);
  };

  const removeGrade = (stageIdx: number, gradeIdx: number) => {
      const newStages = [...stages];
      newStages[stageIdx].grades.splice(gradeIdx, 1);
      setStages(newStages);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 flex flex-col">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={viewMode === 'list' ? onBack : () => setViewMode('list')} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
            <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">{viewMode === 'list' ? 'المدارس الخاصة' : editingId ? 'تعديل المدرسة' : 'إضافة مدرسة جديدة'}</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">{viewMode === 'list' ? 'Private Schools Registry' : `الخطوة ${step} من 2`}</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Building2 className="w-6 h-6" />
         </div>
      </div>

      {viewMode === 'list' ? (
        <div className="p-4 space-y-4 animate-fade-in">
           <div className="flex gap-2">
              <button onClick={() => { resetForm(); setViewMode('form'); }} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 p-4 rounded-2xl shadow-xl active:scale-95 transition-all">
                 <Plus className="w-6 h-6" />
              </button>
              <div className="flex-1 relative h-14">
                 <input 
                   type="text" 
                   placeholder="بحث عن مدرسة..." 
                   value={schoolSearchQuery}
                   onChange={(e) => setSchoolSearchQuery(e.target.value)}
                   className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 pr-12 text-right text-sm font-bold outline-none focus:border-primary shadow-sm dark:text-white"
                 />
                 <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              </div>
           </div>

           <div className="space-y-3">
              {schools.filter(s => s.name.includes(schoolSearchQuery)).map((school) => (
                <div key={school.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all">
                   <button onClick={() => handleEditSchool(school)} className="p-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all">
                      <Edit3 className="w-4 h-4" />
                   </button>
                   <div className="text-right flex-1 px-4">
                      <h3 className="font-black text-gray-800 dark:text-white text-sm">{school.name}</h3>
                      <p className="text-[9px] font-mono text-blue-500 uppercase">{school.city} - {school.curriculum_type}</p>
                   </div>
                   <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center text-gray-300 overflow-hidden">
                      {school.logo ? <img src={school.logo} className="w-full h-full object-cover" /> : <School className="w-6 h-6" />}
                   </div>
                </div>
              ))}
              {schools.length === 0 && (
                <div className="text-center py-20 opacity-40">
                  <Building2 className="w-12 h-12 mx-auto mb-4" />
                  <p className="font-black text-sm">لا توجد مدارس مضافة</p>
                </div>
              )}
           </div>
        </div>
      ) : (
        <div className="p-4 flex-1">
           {step === 1 && (
             <div className="space-y-4 animate-fade-in">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">اسم المدرسة</label>
                        <input type="text" value={schoolData.name} onChange={e => setSchoolData({...schoolData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-right font-bold text-sm outline-none focus:border-primary/20 dark:text-white" placeholder="مثال: مدرسة المنهج الخاصة" />
                      </div>
                      <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">ID (English)</label>
                        <input type="text" value={schoolData.id_en} onChange={e => setSchoolData({...schoolData, id_en: e.target.value})} className="w-full p-4 bg-blue-50/30 dark:bg-blue-900/10 border border-transparent rounded-2xl text-left font-mono text-xs outline-none dark:text-white" placeholder="school_id" />
                      </div>
                      <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">المنهج</label>
                        <select value={schoolData.curriculum_type} onChange={e => setSchoolData({...schoolData, curriculum_type: e.target.value as any})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-right font-bold text-sm outline-none dark:text-white">
                           <option value="sudanese">سوداني</option>
                           <option value="egyptian">مصري</option>
                           <option value="british">بريطاني</option>
                           <option value="american">أمريكي</option>
                           <option value="special">خاص</option>
                        </select>
                      </div>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">المدينة</label>
                        <input type="text" value={schoolData.city} onChange={e => setSchoolData({...schoolData, city: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-right font-bold text-sm outline-none dark:text-white" placeholder="الخرطوم" />
                      </div>
                      <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">سنة التأسيس</label>
                        <input type="number" value={schoolData.foundation_year} onChange={e => setSchoolData({...schoolData, foundation_year: parseInt(e.target.value)})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-right font-bold text-sm outline-none dark:text-white" />
                      </div>
                   </div>

                   <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">رقم التواصل</label>
                      <input type="tel" value={schoolData.contact_phone} onChange={e => setSchoolData({...schoolData, contact_phone: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent rounded-2xl text-left font-mono text-sm outline-none dark:text-white" placeholder="0900000000" />
                   </div>
                </div>

                <button onClick={() => setStep(2)} className="w-full mt-6 py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                   <span>التالي: المراحل والصفوف</span>
                   <ChevronLeft className="w-4 h-4" />
                </button>
             </div>
           )}

           {step === 2 && (
             <div className="space-y-6 animate-slide-in-right">
                <div className="space-y-4">
                   {stages.map((stage, sIdx) => (
                      <div key={stage.id} className={`bg-white dark:bg-gray-800 p-5 rounded-[2rem] border-2 transition-all ${stage.enabled ? 'border-primary/20 shadow-md' : 'border-gray-100 dark:border-gray-700 opacity-60'}`}>
                         <div className="flex items-center justify-between mb-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stage.enabled ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-400'}`}>
                               <Layers className="w-5 h-5" />
                            </div>
                            <div className="text-right flex-1 mx-4">
                               <h3 className="font-black text-gray-800 dark:text-white text-sm">{stage.label}</h3>
                               <p className="text-[10px] text-gray-400 font-bold">{stage.grades.length} صفوف دراسية</p>
                            </div>
                            <button 
                              onClick={() => { const ns = [...stages]; ns[sIdx].enabled = !ns[sIdx].enabled; setStages(ns); }}
                              className={`px-4 py-1.5 rounded-full text-[10px] font-black transition-all ${stage.enabled ? 'bg-primary/10 text-primary' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}
                            >
                               {stage.enabled ? 'مفعلة' : 'معطلة'}
                            </button>
                         </div>

                         {stage.enabled && (
                            <div className="space-y-2 pr-4 border-r-2 border-primary/10">
                               {stage.grades.map((grade: any, gIdx: number) => (
                                  <div key={gIdx} className="flex gap-2 items-center">
                                     <button onClick={() => removeGrade(sIdx, gIdx)} className="text-red-300 hover:text-red-500 p-1"><X className="w-4 h-4" /></button>
                                     <input 
                                       type="text" 
                                       value={grade.name} 
                                       onChange={e => { const ns = [...stages]; ns[sIdx].grades[gIdx].name = e.target.value; setStages(ns); }}
                                       className="flex-[3] p-2 bg-gray-50 dark:bg-gray-900 rounded-lg text-right text-xs font-bold outline-none focus:bg-white dark:focus:bg-gray-700 border border-transparent focus:border-primary/20 dark:text-white"
                                       placeholder="اسم الصف"
                                     />
                                     <input 
                                       type="text" 
                                       value={grade.manualId || ''} 
                                       onChange={e => { const ns = [...stages]; ns[sIdx].grades[gIdx].manualId = e.target.value; setStages(ns); }}
                                       className="flex-1 min-w-0 p-2 bg-blue-50/50 dark:bg-blue-900/10 rounded-lg text-center text-[10px] font-mono outline-none border border-transparent focus:border-blue-300 dark:text-white"
                                       placeholder="ID"
                                     />
                                  </div>
                               ))}
                               <button onClick={() => addGrade(sIdx)} className="text-[10px] text-primary font-black flex items-center gap-1 pt-2">
                                  <Plus className="w-3 h-3" /> إضافة صف
                               </button>
                            </div>
                         )}
                      </div>
                   ))}
                </div>

                <div className="flex gap-3 pt-4">
                   <button onClick={() => setStep(1)} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">السابق</button>
                   <button onClick={handleFinalSave} disabled={loading} className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                      <span>حفظ المدرسة</span>
                   </button>
                </div>
             </div>
           )}
        </div>
      )}
    </div>
  );
};

export default AddPrivateSchoolPage;
