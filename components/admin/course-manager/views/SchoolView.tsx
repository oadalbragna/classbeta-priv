import React, { useState, useEffect } from 'react';
import { 
  School, BookOpen, GraduationCap, Folder, ChevronRight, Plus, Trash2, UserCheck, UserCog, Loader2, X, Search
} from 'lucide-react';
import { ref, onValue, query, orderByChild, equalTo, push, remove, update, serverTimestamp, set } from 'firebase/database';
import { db } from '../../../../firebase';
import SubjectContentEditor from './SubjectContentEditor';

interface SchoolViewProps {
  onBack: () => void;
  allTeachers: any[];
}

const SCHOOL_STAGES = [
  { id: '1', label: 'المرحلة الابتدائية', icon: School, desc: 'الصفوف من الأول إلى السادس' },
  { id: '2', label: 'المرحلة المتوسطة', icon: BookOpen, desc: 'الصفوف الأول، الثاني، والثالث' },
  { id: '3', label: 'المرحلة الثانوية', icon: GraduationCap, desc: 'الصف الأول، الثاني، والثالث' },
];

const SchoolView: React.FC<SchoolViewProps> = ({ onBack, allTeachers }) => {
  const [loading, setLoading] = useState(false);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningSubject, setAssigningSubject] = useState<any>(null);
  const [teacherSearch, setTeacherSearch] = useState('');

  // 1. Fetch Classes when stage is selected
  useEffect(() => {
    if (!selectedStage || selectedClass) return;
    setLoading(true);
    const levelsRef = ref(db, 'edu/sch/levels');
    const q = query(levelsRef, orderByChild('level'), equalTo(selectedStage));
    const unsub = onValue(q, (snap) => {
      if (snap.exists()) {
        setClasses(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
      } else {
        setClasses([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [selectedStage, selectedClass]);

  // 2. Fetch Subjects when class is selected
  useEffect(() => {
    if (!selectedClass || selectedSubject) return;
    setLoading(true);
    const subjectsRef = ref(db, `edu/sch/subjects/${selectedClass.id}`);
    const unsub = onValue(subjectsRef, (snap) => {
      if (snap.exists()) {
        setSubjects(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
      } else {
        setSubjects([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [selectedClass, selectedSubject]);

  const handleAddSubject = async () => {
    if (!formData.name) return;
    setLoading(true);
    try {
      await push(ref(db, `edu/sch/subjects/${selectedClass.id}`), {
        ...formData,
        visibility: formData.visibility || 'public'
      });
      setShowForm(false);
      setFormData({});
    } catch (e) { alert('خطأ في الحفظ'); } finally { setLoading(false); }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('حذف المادة؟')) return;
    await remove(ref(db, `edu/sch/subjects/${selectedClass.id}/${id}`));
  };

  const handleAssignSupervisor = async (teacher: any) => {
    if (!assigningSubject) return;
    setLoading(true);
    try {
      await update(ref(db, `edu/sch/subjects/${selectedClass.id}/${assigningSubject.id}`), {
        assigned_supervisor: teacher.uid,
        supervisor_name: teacher.display_name,
        assigned_at: serverTimestamp()
      });
      await set(ref(db, `sys/users/profiles/${teacher.uid}/tetcher/assignments/${selectedClass.id}_${assigningSubject.id}`), true);
      alert('تم التعيين');
      setShowAssignModal(false);
    } catch (e) { alert('خطأ'); } finally { setLoading(false); }
  };

  if (selectedSubject) {
    return (
      <div className="animate-fade-in">
        <button onClick={() => setSelectedSubject(null)} className="mb-4 flex items-center gap-2 text-[10px] font-black text-primary uppercase">
          <ChevronRight className="w-4 h-4" /> العودة لقائمة المواد
        </button>
        <SubjectContentEditor subject={selectedSubject} contentPath={`edu/sch/subjects/${selectedClass.id}/${selectedSubject.id}`} mode="school" />
      </div>
    );
  }

  if (selectedClass) {
    return (
      <div className="space-y-4 animate-fade-in">
        <button onClick={() => setSelectedClass(null)} className="flex items-center gap-2 text-[10px] font-black text-primary uppercase">
          <ChevronRight className="w-4 h-4" /> العودة لقائمة الفصول
        </button>
        
        <div className="grid grid-cols-1 gap-3">
          {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
            subjects.map(s => (
              <div key={s.id} onClick={() => setSelectedSubject(s)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer group hover:border-primary/50 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors flex items-center justify-center"><BookOpen className="w-5 h-5" /></div>
                  <div className="text-right">
                    <h4 className="font-bold text-sm text-gray-800 dark:text-white">{s.name}</h4>
                    {s.supervisor_name && <p className="text-[8px] font-black text-primary">المشرف: {s.supervisor_name}</p>}
                  </div>
                </div>
                <div className="flex gap-1">
                   <button onClick={(e) => { e.stopPropagation(); setAssigningSubject(s); setShowAssignModal(true); }} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><UserCog className="w-4 h-4" /></button>
                   <button onClick={(e) => { e.stopPropagation(); handleDeleteSubject(s.id); }} className="p-2 text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))
          )}
          {subjects.length === 0 && !loading && <div className="text-center py-10 text-gray-400 text-xs">لا توجد مواد مضافة لهذا الفصل</div>}
        </div>

        <button onClick={() => setShowForm(true)} className="fixed bottom-6 left-6 w-14 h-14 bg-gray-900 text-white rounded-full shadow-xl flex items-center justify-center z-20"><Plus className="w-6 h-6" /></button>

        {showForm && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl animate-slide-up">
              <h3 className="text-lg font-black text-gray-800 dark:text-white mb-4 text-right">إضافة مادة جديدة</h3>
              <div className="space-y-4">
                <input type="text" placeholder="اسم المادة" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white" />
                <div className="flex gap-2">
                  <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-xl font-bold">إلغاء</button>
                  <button onClick={handleAddSubject} className="flex-[2] py-3 bg-primary text-white rounded-xl font-bold">حفظ</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showAssignModal && (
          <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl relative flex flex-col max-h-[80vh]">
              <div className="flex justify-between items-center mb-4">
                <button onClick={() => setShowAssignModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
                <h3 className="font-black text-gray-800 dark:text-white">تعيين مشرف</h3>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar">
                {allTeachers.map(t => (
                  <div key={t.uid} onClick={() => handleAssignSupervisor(t)} className="p-3 border dark:border-gray-800 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-primary/5 transition-all">
                    <div className="flex items-center gap-3">
                      <img src={t.user_photo} className="w-8 h-8 rounded-full" />
                      <div className="text-right"><h4 className="text-xs font-black dark:text-white">{t.display_name}</h4><p className="text-[8px] text-gray-400">@{t.username}</p></div>
                    </div>
                    <UserCheck className="w-4 h-4 text-primary" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (selectedStage) {
    return (
      <div className="space-y-4 animate-fade-in">
        <button onClick={() => setSelectedStage(null)} className="flex items-center gap-2 text-[10px] font-black text-primary uppercase">
          <ChevronRight className="w-4 h-4" /> العودة لقائمة المراحل
        </button>
        <div className="grid grid-cols-1 gap-3">
          {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
            classes.map(c => (
              <div key={c.id} onClick={() => setSelectedClass(c)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors flex items-center justify-center"><Folder className="w-5 h-5" /></div>
                  <div className="text-right"><h4 className="font-bold text-sm text-gray-800 dark:text-white">{c.nm_ar}</h4><p className="text-[10px] text-gray-400">{c.nm_en}</p></div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 rotate-180" />
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {SCHOOL_STAGES.map(stage => (
        <div key={stage.id} onClick={() => setSelectedStage(stage.id)} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex items-center gap-4 cursor-pointer hover:border-primary/30 transition-all group shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center group-hover:scale-110 transition-transform"><stage.icon className="w-7 h-7" /></div>
          <div className="text-right flex-1">
            <h3 className="font-black text-gray-800 dark:text-white text-md">{stage.label}</h3>
            <p className="text-[10px] text-gray-400 font-bold">{stage.desc}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-300 rotate-180" />
        </div>
      ))}
    </div>
  );
};

export default SchoolView;
