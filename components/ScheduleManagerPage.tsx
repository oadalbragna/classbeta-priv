import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Plus, Trash2, Save, X, Calendar, Clock, 
  MapPin, User, Loader2, AlertCircle, RefreshCw, CheckCircle2,
  BookOpen, GraduationCap, School, Building2, Edit3, ChevronDown, Smile, Laptop,
  Link as LinkIcon, Globe, Monitor, Zap, Book
} from 'lucide-react';
import { ref, onValue, set, remove, serverTimestamp, push, update, get } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface ScheduleManagerPageProps {
  onBack: () => void;
  hubId: string; 
  context: 'university' | 'school' | 'learner';
}

const ScheduleManagerPage: React.FC<ScheduleManagerPageProps> = ({ onBack, hubId, context }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<any>({ 
    day: 'Sunday', 
    startTime: '', 
    endTime: '', 
    subjectId: '', 
    subjectName: '', 
    location: '', 
    locationUrl: '', 
    teacher: '',
    type: 'Lecture', 
    notes: '',
    isOnline: false
  });

  const days = [
    { id: 'Sunday', label: 'الأحد' }, { id: 'Monday', label: 'الاثنين' }, { id: 'Tuesday', label: 'الثلاثاء' },
    { id: 'Wednesday', label: 'الأربعاء' }, { id: 'Thursday', label: 'الخميس' }, { id: 'Friday', label: 'الجمعة' }, { id: 'Saturday', label: 'السبت' }
  ];

  const getPaths = () => {
    if (context === 'university') {
      return {
        schedule: `education/university/curriculum/${hubId}/schedules/default/items`,
        subjects: `univ/subjects/${hubId}` // Updated Path
      };
    } else if (context === 'school') {
      return {
        schedule: `education/school/primary/schedule/${hubId}`,
        subjects: `sch/subjects/${hubId}`
      };
    } else {
      return {
        schedule: `education/learner/${hubId}/schedule`,
        subjects: `education/learner/${hubId}/subjects`
      };
    }
  };

  const paths = getPaths();

  useEffect(() => {
    if (!hubId) return;
    setLoading(true);
    
    const subjectsRef = ref(db, paths.subjects);
    const unsubSubjects = onValue(subjectsRef, (snap) => {
        if (snap.exists()) {
            setSubjects(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
        } else setSubjects([]);
    });

    const scheduleRef = ref(db, paths.schedule);
    const unsubSchedule = onValue(scheduleRef, (snap) => {
        if (snap.exists()) {
            setSchedules(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
        } else setSchedules([]);
        setLoading(false);
    });

    return () => {
        unsubSubjects();
        unsubSchedule();
    };
  }, [hubId, context]);

  const handleSave = async () => {
      if (!formData.subjectName || !formData.startTime || !formData.endTime) {
          alert('يرجى ملء البيانات الأساسية (المادة والوقت)');
          return;
      }
      
      setLoading(true);
      try {
          if (editingItemId) {
              await update(ref(db, `${paths.schedule}/${editingItemId}`), { 
                  ...formData, 
                  updatedAt: serverTimestamp() 
              });
          } else {
              const newRef = push(ref(db, paths.schedule));
              await set(newRef, { 
                  ...formData, 
                  id: newRef.key, 
                  createdAt: serverTimestamp() 
              });
          }
          
          setIsAdding(false);
          setEditingItemId(null);
          resetFormState();
      } catch (e) { 
          console.error(e); 
          alert('فشل في حفظ بيانات الجدول');
      } finally { 
          setLoading(false); 
      }
  };

  const handleEdit = (item: any) => {
      setFormData(item);
      setEditingItemId(item.id);
      setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
      if(confirm('هل أنت متأكد من حذف هذه الحصة من الجدول؟')) {
          await remove(ref(db, `${paths.schedule}/${id}`));
      }
  };

  const getStageConfig = () => {
      if (context === 'university') return { label: 'الجدول الجامعي', icon: Building2, color: 'text-purple-600', unitName: 'محاضرة' };
      if (context === 'learner') return { label: 'جدول الكورسات', icon: Laptop, color: 'text-indigo-600', unitName: 'درس' };
      
      const firstDigit = hubId.charAt(0);
      switch(firstDigit) {
          case '1': return { label: 'جدول الابتدائي', icon: Smile, color: 'text-green-600', unitName: 'حصة' };
          case '2': return { label: 'جدول المتوسط', icon: School, color: 'text-orange-500', unitName: 'حصة' };
          case '3': return { label: 'جدول الثانوي', icon: GraduationCap, color: 'text-blue-600', unitName: 'حصة' };
          default: return { label: 'إدارة الجدول', icon: Calendar, color: 'text-primary', unitName: 'حصة' };
      }
  };

  const stage = getStageConfig();

  const resetFormState = () => {
    setEditingItemId(null);
    setFormData({ 
        day: formData.day, 
        startTime: '', 
        endTime: '', 
        subjectId: '', 
        subjectName: '', 
        location: '', 
        locationUrl: '',
        teacher: '', 
        notes: '',
        isOnline: false,
        type: context === 'university' ? 'Lecture' : 'Lesson' 
    });
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-950 min-h-screen pb-24 relative animate-fade-in" dir={dir}>
        <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b flex items-center justify-between">
            <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-2xl active:scale-90 transition-all shadow-sm">
                <ArrowRight className="w-5 h-5 rotate-180 text-gray-600 dark:text-gray-300" />
            </button>
            <div className="text-right">
                <h1 className="text-lg font-black text-gray-800 dark:text-white leading-none">{stage.label}</h1>
                <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">المعرف: {hubId}</p>
            </div>
            <div className={`w-12 h-12 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center shadow-inner border border-gray-100 dark:border-gray-700 ${stage.color}`}>
                <stage.icon className="w-7 h-7" />
            </div>
        </div>

        <div className="p-4 space-y-4">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 px-1">
                {days.map(d => (
                    <button 
                        key={d.id} 
                        className={`px-6 py-2.5 rounded-2xl text-xs font-black whitespace-nowrap transition-all border ${formData.day === d.id ? 'bg-gray-900 text-white border-gray-900 shadow-lg scale-105' : 'bg-white dark:bg-gray-800 text-gray-400 border-gray-100 dark:border-gray-700'}`} 
                        onClick={() => setFormData({...formData, day: d.id})}
                    >
                        {d.label}
                    </button>
                ))}
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm min-h-[500px]">
                <div className="flex justify-between items-center mb-6">
                    <div className="text-right">
                        <h3 className="font-black text-sm text-gray-800 dark:text-white">جدول يوم {days.find(d => d.id === formData.day)?.label}</h3>
                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">إدارة {stage.unitName}ات المسار</p>
                    </div>
                    <button 
                        onClick={() => { resetFormState(); setIsAdding(true); }} 
                        className="bg-primary text-white p-2.5 rounded-xl shadow-xl shadow-primary/20 active:scale-95 transition-all"
                    >
                        <Plus className="w-6 h-6" />
                    </button>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
                        <span className="text-[10px] font-black text-gray-400">جاري تحميل الجدول...</span>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {schedules.filter(s => s.day === formData.day).sort((a,b) => a.startTime.localeCompare(b.startTime)).map(item => (
                            <div key={item.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-[1.8rem] border border-transparent hover:border-primary/20 flex justify-between items-center group transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="flex flex-col items-center justify-center w-14 h-14 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 text-blue-500 shrink-0">
                                        <span className="text-[10px] font-black">{item.startTime}</span>
                                        <div className="w-4 h-0.5 bg-gray-100 dark:bg-gray-700 my-1"></div>
                                        <span className="text-[8px] text-gray-400 font-bold">{item.endTime}</span>
                                    </div>
                                    <div className="text-right">
                                        <h4 className="font-black text-xs dark:text-white leading-tight">{item.subjectName}</h4>
                                        <div className="flex gap-2 mt-1.5 flex-wrap">
                                            <span className="text-[8px] text-gray-400 font-bold flex items-center gap-1 bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded-lg border border-gray-100 dark:border-gray-700">
                                                {item.isOnline ? <Globe className="w-2 h-2 text-green-500" /> : <MapPin className="w-2 h-2" />}
                                                {item.location || (item.isOnline ? 'أونلاين' : 'قاعة')}
                                            </span>
                                            <span className="text-[8px] text-gray-400 font-bold flex items-center gap-1 bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded-lg border border-gray-100 dark:border-gray-700">
                                                <User className="w-2 h-2" />{item.teacher || 'المعلم'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleEdit(item)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl"><Edit3 className="w-4 h-4" /></button>
                                    <button onClick={() => handleDelete(item.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                        ))}
                        {schedules.filter(s => s.day === formData.day).length === 0 && (
                            <div className="text-center py-20 text-gray-300 font-bold text-xs flex flex-col items-center gap-4 bg-gray-50/50 dark:bg-gray-900/30 rounded-[2rem] border-2 border-dashed border-gray-100 dark:border-gray-800">
                                <Calendar className="w-14 h-14 opacity-20" />
                                <span>لا توجد {stage.unitName}ات لليوم</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>

        {isAdding && (
            <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
                <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-8 shadow-2xl animate-slide-up relative border-t-8 border-primary max-h-[90vh] overflow-y-auto no-scrollbar">
                    <button 
                        onClick={() => { setIsAdding(false); setEditingItemId(null); }} 
                        className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-400" />
                    </button>
                    
                    <h2 className="text-xl font-black text-gray-800 dark:text-white mb-2 text-right border-b border-gray-50 dark:border-gray-800 pb-4">
                        {editingItemId ? `تعديل ${stage.unitName}` : `إضافة ${stage.unitName} للجدول`}
                    </h2>
                    
                    <div className="space-y-5 pt-4">
                        <div>
                            <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest px-2">المادة الدراسية (مفلترة لمستواك)</label>
                            <div className="relative group">
                                <select 
                                    value={formData.subjectId} 
                                    onChange={e => {
                                        const sub = subjects.find(s => s.id === e.target.value);
                                        setFormData({...formData, subjectId: e.target.value, subjectName: sub ? (sub.name || sub.nm_ar) : ''});
                                    }}
                                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-sm font-bold border border-gray-100 dark:border-gray-700 outline-none appearance-none focus:border-primary/50 focus:ring-4 focus:ring-primary/5 dark:text-white transition-all shadow-inner"
                                >
                                    <option value="">-- اختر من مواد المنهج --</option>
                                    {subjects.map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name || s.nm_ar} {s.code ? `(${s.code})` : ''}
                                        </option>
                                    ))}
                                    <option value="other">--- إدخال يدوي مخصص ---</option>
                                </select>
                                <ChevronDown className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:rotate-180 transition-transform" />
                            </div>
                        </div>

                        {formData.subjectId === 'other' && (
                            <input 
                                type="text" 
                                placeholder="اكتب اسم المادة يدوياً" 
                                value={formData.subjectName} 
                                onChange={e => setFormData({...formData, subjectName: e.target.value})} 
                                className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl text-right text-sm font-bold border-2 border-primary/20 outline-none focus:border-primary dark:text-white animate-fade-in shadow-sm"
                            />
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest px-2">وقت البدء</label>
                                <input type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 text-xs font-black dark:text-white outline-none focus:border-primary/30" />
                            </div>
                            <div>
                                <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest px-2">وقت النهاية</label>
                                <input type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 text-xs font-black dark:text-white outline-none focus:border-primary/30" />
                            </div>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-xs font-black text-gray-600 dark:text-gray-300">هذه الحصة "أونلاين"؟</span>
                                <input 
                                    type="checkbox" 
                                    checked={formData.isOnline} 
                                    onChange={e => setFormData({...formData, isOnline: e.target.checked})} 
                                    className="toggle toggle-primary toggle-sm" 
                                />
                            </div>
                            {formData.isOnline ? (
                                <div className="relative animate-fade-in">
                                    <input 
                                        type="text" 
                                        value={formData.locationUrl} 
                                        onChange={e => setFormData({...formData, locationUrl: e.target.value})} 
                                        className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-left text-[10px] font-mono border border-primary/20 outline-none pl-10" 
                                        placeholder="https://zoom.us/j/..." 
                                    />
                                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary opacity-50" />
                                </div>
                            ) : (
                                <input 
                                    type="text" 
                                    value={formData.location} 
                                    onChange={e => setFormData({...formData, location: e.target.value})} 
                                    className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold border border-gray-200 outline-none" 
                                    placeholder="اسم القاعة أو المختبر" 
                                />
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest px-2">نوع النشاط</label>
                                <select 
                                    value={formData.type} 
                                    onChange={e => setFormData({...formData, type: e.target.value})}
                                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-[11px] font-bold border border-gray-100 dark:border-gray-700 outline-none dark:text-white appearance-none"
                                >
                                    <option value="Lecture">محاضرة / حصة</option>
                                    <option value="Lab">تطبيق عملي / معمل</option>
                                    <option value="Exam">اختبار / كويز</option>
                                    <option value="Review">جلسة مراجعة</option>
                                    <option value="Activity">نشاط حر / رياضة</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest px-2">المسؤول / المعلم</label>
                                <input 
                                    type="text" 
                                    value={formData.teacher} 
                                    onChange={e => setFormData({...formData, teacher: e.target.value})} 
                                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-[11px] font-bold border border-gray-100 dark:border-gray-700 outline-none dark:text-white" 
                                    placeholder="اسم المدرس" 
                                />
                            </div>
                        </div>

                        <button 
                            onClick={handleSave} 
                            disabled={loading} 
                            className="w-full mt-6 py-5 bg-primary text-white rounded-[1.8rem] font-black text-sm shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-70 group"
                        >
                            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6 group-hover:rotate-12 transition-transform" />}
                            <span>{editingItemId ? 'حفظ التعديلات الحالية' : 'تأكيد الإضافة للجدول'}</span>
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default ScheduleManagerPage;