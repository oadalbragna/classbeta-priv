import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Layers, Plus, Edit3, Trash2, Eye, EyeOff, 
  Save, X, CheckCircle2, ChevronDown, ChevronUp, Image as ImageIcon,
  BookOpen, GraduationCap, School, Binary, Atom, PenTool, LayoutGrid, Loader2, Search,
  Building2, Activity, ArrowLeft, AlertTriangle, RefreshCw
} from 'lucide-react';
import { db, ref, onValue, set, remove, update } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface ClassroomManagementPageProps {
  onBack: () => void;
  userData?: any;
}

const LEVELS = [
  { id: '1', name: 'الابتدائية', icon: <School className="w-4 h-4" /> },
  { id: '2', name: 'المتوسطة', icon: <GraduationCap className="w-4 h-4" /> },
  { id: '3', name: 'الثانوية', icon: <Building2 className="w-4 h-4" /> }
];

const GRADES = {
  '1': [
    { id: '1', name: 'الأول الابتدائي' }, { id: '2', name: 'الثاني الابتدائي' }, { id: '3', name: 'الثالث الابتدائي' },
    { id: '4', name: 'الرابع الابتدائي' }, { id: '5', name: 'الخامس الابتدائي' }, { id: '6', name: 'السادس الابتدائي' }
  ],
  '2': [
    { id: '1', name: 'الأول متوسط' }, { id: '2', name: 'الثاني متوسط' }, { id: '3', name: 'الثالث متوسط' }
  ],
  '3': [
    { id: '1', name: 'الأول ثانوي' }, { id: '2', name: 'الثاني ثانوي' }, { id: '3', name: 'الثالث ثانوي' }
  ]
};

const TRACKS = [
  { id: '1', name: 'علمي', icon: <Atom className="w-3 h-3" /> },
  { id: '2', name: 'أدبي', icon: <PenTool className="w-3 h-3" /> }
];

const SPECIALIZATIONS = [
  { id: '1', name: 'أحياء/كيمياء', icon: <Activity className="w-3 h-3" /> },
  { id: '2', name: 'رياضيات/فيزياء', icon: <Binary className="w-3 h-3" /> }
];

const ClassroomManagementPage: React.FC<ClassroomManagementPageProps> = ({ onBack, userData }) => {
  const { dir, t } = useTheme();
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [levelsData, setLevelsData] = useState<any[]>([]);
  const [activeLevel, setActiveLevel] = useState<string>('1'); 
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState(false);

  const isAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';

  // Form State - Matches Real DB Schema
  const [formData, setFormData] = useState({
    level: '1',
    grade: '1',
    track: '',
    specialization: '',
    nm_ar: '',
    nm_en: '',
    img_url: '',
    icon_new: '',
    switch_view: true,
    num_hub: ''
  });

  // --- Real-time Data Fetching ---
  useEffect(() => {
    setLoading(true);
    const levelsRef = ref(db, 'edu/sch/levels');
    const unsubscribe = onValue(levelsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.entries(data).map(([key, value]: [string, any]) => ({
          ...value,
          num_hub: key
        }));
        setLevelsData(list);
      } else {
        setLevelsData([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Dynamic num_hub generator with duplicate detection
  useEffect(() => {
    if (isEditing) {
      setDuplicateWarning(false);
      return;
    }
    
    let code = `${formData.level}${formData.grade}`;
    if (formData.level === '3' && formData.grade === '3' && formData.track) {
       code += formData.track;
       if (formData.track === '1' && formData.specialization) code += formData.specialization;
    }
    
    const exists = levelsData.some(item => item.num_hub === code);
    setDuplicateWarning(exists);
    setFormData(prev => ({ ...prev, num_hub: code }));
  }, [formData.level, formData.grade, formData.track, formData.specialization, isEditing, levelsData]);

  const handleSave = async () => {
    if (!isAdmin) return alert('غير مصرح لك بالقيام بهذا الإجراء');
    if (!formData.nm_ar || !formData.num_hub) return alert('يرجى إكمال الحقول الأساسية');
    if (duplicateWarning && !isEditing) return alert('هذا الكود مستخدم بالفعل لفصل آخر');

    setLoading(true);
    try {
      const targetRef = ref(db, `edu/sch/levels/${formData.num_hub}`);
      
      // Clean empty fields
      const cleanData: any = { ...formData };
      Object.keys(cleanData).forEach(key => {
        if (cleanData[key] === '' || cleanData[key] === null) delete cleanData[key];
      });

      const payload = {
        ...cleanData,
        updated_at: Date.now(),
        last_modified_by: userData?.display_name || "Admin",
        created_at: isEditing ? (levelsData.find(i => i.num_hub === formData.num_hub)?.created_at || Date.now()) : Date.now()
      };
      
      await set(targetRef, payload);
      setShowForm(false);
      resetForm();
    } catch (err) {
      alert("حدث خطأ أثناء محاولة الحفظ.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (num_hub: string) => {
    if (!isAdmin) return alert('غير مصرح لك');
    if (!confirm('هل أنت متأكد من حذف هذا الفصل نهائياً؟')) return;

    setLoading(true);
    try {
      await remove(ref(db, `edu/sch/levels/${num_hub}`));
      alert('تم حذف الفصل بنجاح');
    } catch (err) {
      alert('فشل عملية الحذف');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleView = async (item: any) => {
    if (!isAdmin) return alert('غير مصرح لك');
    
    const message = item.switch_view ? 
      `هل أنت متأكد من إخفاء فصل ${item.nm_ar}؟ لن يتمكن الطلاب من رؤيته.` : 
      `تفعيل ظهور فصل ${item.nm_ar}؟`;
      
    if (!confirm(message)) return;

    setActionLoading(item.num_hub);
    try {
      await update(ref(db, `edu/sch/levels/${item.num_hub}`), {
        switch_view: !item.switch_view,
        last_modified_at: Date.now(),
        last_modified_by: userData?.display_name || "Admin"
      });
    } catch (err) {
      alert('فشل تحديث الحالة');
    } finally {
      setActionLoading(null);
    }
  };

  const resetForm = () => {
    setIsEditing(false);
    setFormData({
      level: activeLevel,
      grade: '1',
      track: '',
      specialization: '',
      nm_ar: '',
      nm_en: '',
      img_url: '',
      icon_new: '',
      switch_view: true,
      num_hub: ''
    });
  };

  const filteredItems = levelsData.filter(item => 
    String(item.num_hub).startsWith(activeLevel) && 
    (item.nm_ar?.includes(searchQuery) || String(item.num_hub).includes(searchQuery))
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة الفصول</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest">مزامنة البيانات الحقيقية</p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
           <Layers className="w-6 h-6" />
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 p-2 border-b border-gray-100 dark:border-gray-700 flex gap-2 overflow-x-auto no-scrollbar sticky top-[80px] z-20">
         {LEVELS.map((lvl) => (
            <button 
              key={lvl.id}
              onClick={() => { setActiveLevel(lvl.id); setShowForm(false); }}
              className={`flex-1 min-w-fit px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${activeLevel === lvl.id ? 'bg-gray-900 dark:bg-gray-700 text-white shadow-md' : 'bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
            >
               {lvl.icon}
               <span>{lvl.name}</span>
            </button>
         ))}
      </div>

      <div className="p-4">
         
         {/* Search & Add */}
         <div className="flex gap-2 mb-4">
            <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-primary text-white p-3 rounded-xl shadow-lg active:scale-95 transition-all">
               <Plus className="w-6 h-6" />
            </button>
            <div className="flex-1 relative">
               <input 
                 type="text" 
                 placeholder="بحث عن فصل دراسي..." 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white"
               />
               <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
         </div>

         {loading && !showForm ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-50">
               <RefreshCw className="w-10 h-10 animate-spin text-primary mb-2" />
               <p className="text-xs font-black text-gray-500">جاري جلب البيانات من الخادم...</p>
            </div>
         ) : error ? (
            <div className="text-center py-10 flex flex-col items-center opacity-60">
               <AlertTriangle className="w-12 h-12 text-red-400 mb-2" />
               <p className="text-sm font-bold text-gray-600 dark:text-gray-300">{error}</p>
            </div>
         ) : (
            <div className="grid grid-cols-1 gap-3">
               {filteredItems.map(item => (
                  <div key={item.num_hub} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group transition-all hover:border-primary/20">
                     <div className="flex gap-2">
                        <button onClick={() => handleDelete(item.num_hub)} className="p-2 text-red-300 hover:text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg transition-colors">
                           <Trash2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => { setFormData(item); setIsEditing(true); setShowForm(true); }} className="p-2 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg transition-colors">
                           <Edit3 className="w-4 h-4" />
                        </button>
                     </div>
                     
                     <div className="text-right flex-1 px-3">
                        <div className="flex items-center justify-end gap-2">
                           <h4 className="font-black text-gray-800 dark:text-white text-sm">{item.nm_ar}</h4>
                           <span className="text-[9px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded font-mono text-gray-500">{item.num_hub}</span>
                        </div>
                        <div className="flex items-center justify-end gap-2 mt-1">
                           <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold">{item.nm_en}</p>
                           {item.last_modified_by && (
                              <span className="text-[8px] text-primary/50 font-bold bg-primary/5 px-1 rounded">بواسطة: {item.last_modified_by}</span>
                           )}
                        </div>
                     </div>

                     <div className="relative shrink-0">
                        <div className="w-14 h-14 bg-gray-50 dark:bg-gray-700 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-600 flex items-center justify-center text-gray-300 shadow-inner">
                           {item.img_url ? (
                              <img src={item.img_url} alt="Class" className="w-full h-full object-cover" />
                           ) : (
                              <ImageIcon className="w-6 h-6" />
                           )}
                        </div>
                        <button 
                           onClick={() => handleToggleView(item)}
                           disabled={actionLoading === item.num_hub}
                           className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800 shadow-sm transition-colors ${item.switch_view ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-500'}`}
                        >
                           {actionLoading === item.num_hub ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                           ) : (
                              item.switch_view ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />
                           )}
                        </button>
                     </div>
                  </div>
               ))}
               {filteredItems.length === 0 && (
                  <div className="text-center py-20 text-gray-400 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                     <Layers className="w-10 h-10 mx-auto mb-2 opacity-50" />
                     <p className="text-xs font-bold">لا توجد فصول دراسية مضافة حالياً في هذا القسم</p>
                  </div>
               )}
            </div>
         )}
      </div>

      {/* Form Modal */}
      {showForm && (
         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2rem] p-6 shadow-2xl animate-slide-up relative border border-gray-100 dark:border-gray-800 max-h-[90vh] overflow-y-auto no-scrollbar">
               <button onClick={() => setShowForm(false)} className="absolute top-4 left-4 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                  <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
               </button>
               
               <h2 className="text-xl font-black text-gray-800 dark:text-white mb-6 text-right border-b border-gray-100 dark:border-gray-800 pb-4">
                  {isEditing ? 'تعديل الفصل الدراسي' : 'إضافة فصل دراسي جديد'}
               </h2>

               <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">المستوى التعليمي</label>
                        <select 
                           value={formData.level} 
                           onChange={e => setFormData({...formData, level: e.target.value, grade: '1', track: '', specialization: ''})}
                           className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white appearance-none"
                        >
                           {LEVELS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                     </div>
                     <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">الصف الدراسي</label>
                        <select 
                           value={formData.grade} 
                           onChange={e => setFormData({...formData, grade: e.target.value})}
                           className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white appearance-none"
                        >
                           {/* @ts-ignore */}
                           {(GRADES[formData.level] || []).map((g: any) => (
                              <option key={g.id} value={g.id}>{g.name}</option>
                           ))}
                        </select>
                     </div>
                  </div>

                  {/* High School Specific Fields */}
                  {formData.level === '3' && formData.grade === '3' && (
                     <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-[1.5rem] border border-blue-100 dark:border-blue-800 space-y-4 animate-fade-in">
                        <h4 className="text-xs font-black text-blue-600 dark:text-blue-400 text-right flex items-center justify-end gap-2">
                           تفريعات الشهادة الثانوية
                           <Atom className="w-3.5 h-3.5" />
                        </h4>
                        <div>
                           <label className="block text-right text-[9px] font-black text-gray-400 mb-1.5 uppercase">المسار الدراسي</label>
                           <div className="flex gap-2">
                              {TRACKS.map(t => (
                                 <button 
                                    key={t.id} 
                                    onClick={() => setFormData({...formData, track: t.id, specialization: ''})}
                                    className={`flex-1 py-2 rounded-lg text-[10px] font-black border transition-all flex items-center justify-center gap-1.5 ${formData.track === t.id ? 'bg-blue-500 text-white border-blue-500 shadow-md' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}
                                 >
                                    {t.icon}
                                    {t.name}
                                 </button>
                              ))}
                           </div>
                        </div>

                        {formData.track === '1' && (
                           <div>
                              <label className="block text-right text-[9px] font-black text-gray-400 mb-1.5 uppercase">التخصص العلمي</label>
                              <div className="flex gap-2">
                                 {SPECIALIZATIONS.map(s => (
                                    <button 
                                       key={s.id} 
                                       onClick={() => setFormData({...formData, specialization: s.id})}
                                       className={`flex-1 py-2 rounded-lg text-[10px] font-black border transition-all flex items-center justify-center gap-1.5 ${formData.specialization === s.id ? 'bg-purple-500 text-white border-purple-500 shadow-md' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}
                                    >
                                       {s.icon}
                                       {s.name}
                                    </button>
                                 ))}
                              </div>
                           </div>
                        )}
                     </div>
                  )}

                  <div className="grid grid-cols-1 gap-4">
                     <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">الاسم الكامل (عربي)</label>
                        <input type="text" value={formData.nm_ar} onChange={e => setFormData({...formData, nm_ar: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white" placeholder="مثال: الصف الأول الابتدائي" />
                     </div>
                     <div>
                        <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">الاسم الكامل (English)</label>
                        <input type="text" value={formData.nm_en} onChange={e => setFormData({...formData, nm_en: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-sm font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white font-mono" placeholder="Grade 1 Primary" />
                     </div>
                  </div>

                  <div className="bg-gray-900 dark:bg-black p-4 rounded-2xl flex items-center justify-between border border-white/5 relative overflow-hidden">
                     {duplicateWarning && !isEditing && (
                        <div className="absolute inset-0 bg-red-500/10 backdrop-blur-[1px] flex items-center justify-center border border-red-500/50 animate-pulse">
                           <span className="text-[10px] font-black text-red-500">هذا الكود مستخدم بالفعل!</span>
                        </div>
                     )}
                     <span className={`text-xl font-black font-mono tracking-widest ${duplicateWarning && !isEditing ? 'text-red-500' : 'text-primary animate-pulse'}`}>{formData.num_hub}</span>
                     <div className="text-right">
                        <span className="block text-[9px] font-black text-white/40 uppercase tracking-wider">كود المزامنة المركزي</span>
                        <span className="text-[10px] text-white/60 font-bold">num_hub ID</span>
                     </div>
                  </div>

                  <div>
                     <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">رابط صورة الغلاف</label>
                     <div className="relative">
                        <input type="text" value={formData.img_url} onChange={e => setFormData({...formData, img_url: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-[10px] font-mono outline-none border border-transparent focus:border-primary/30 dark:text-white pl-10" placeholder="https://..." />
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                     </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                     <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-gray-600 dark:text-gray-300">تفعيل الظهور في القائمة</span>
                        <input 
                           type="checkbox" 
                           checked={formData.switch_view} 
                           onChange={e => setFormData({...formData, switch_view: e.target.checked})} 
                           className="toggle toggle-primary toggle-sm" 
                        />
                     </div>
                     <CheckCircle2 className={`w-5 h-5 ${formData.switch_view ? 'text-green-500' : 'text-gray-300'}`} />
                  </div>
               </div>

               <button 
                 onClick={handleSave}
                 disabled={loading}
                 className="w-full mt-8 py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
               >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  <span>{isEditing ? 'تحديث البيانات' : 'حفظ ونشر الفصل'}</span>
               </button>
            </div>
         </div>
      )}

    </div>
  );
};

export default ClassroomManagementPage;