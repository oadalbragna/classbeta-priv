import React, { useState, useEffect } from 'react';
import { 
  School, BookOpen, GraduationCap, Folder, ChevronRight, Plus, Trash2, UserCheck, UserCog, Loader2, X, Search, Building2
} from 'lucide-react';
import { ref, onValue, query, orderByChild, equalTo, push, remove, update, serverTimestamp, set } from 'firebase/database';
import { db } from '../../../../firebase';
import SubjectContentEditor from './SubjectContentEditor';

interface PrivateSchoolViewProps {
  onBack: () => void;
  allTeachers: any[];
}

const SCHOOL_STAGES = [
  { id: '1', label: 'المرحلة الابتدائية', icon: School, desc: 'الصفوف من الأول إلى السادس' },
  { id: '2', label: 'المرحلة المتوسطة', icon: BookOpen, desc: 'الصفوف الأول، الثاني، والثالث' },
  { id: '3', label: 'المرحلة الثانوية', icon: GraduationCap, desc: 'الصف الأول، الثاني، والثالث' },
];

const PrivateSchoolView: React.FC<PrivateSchoolViewProps> = ({ onBack, allTeachers }) => {
  const [loading, setLoading] = useState(false);
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<any>(null);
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

  // 1. Fetch Private Schools
  useEffect(() => {
    setLoading(true);
    const schoolsRef = ref(db, 'edu/priv_sch/list');
    const unsub = onValue(schoolsRef, (snap) => {
      if (snap.exists()) {
        setSchools(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
      } else {
        setSchools([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // 2. Fetch Classes for selected school and stage
  useEffect(() => {
    if (!selectedSchool || !selectedStage || selectedClass) return;
    setLoading(true);
    // Logic: Private schools share the same level structure as public but we can scope them if needed.
    // For now, let's use the public levels as template or check if school has its own.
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
  }, [selectedSchool, selectedStage, selectedClass]);

  // 3. Fetch Subjects for selected school and class
  useEffect(() => {
    if (!selectedSchool || !selectedClass || selectedSubject) return;
    setLoading(true);
    // Subjects are unique to the school
    const subjectsRef = ref(db, `edu/priv_sch/data/${selectedSchool.id}/subjects/${selectedClass.id}`);
    const unsub = onValue(subjectsRef, (snap) => {
      if (snap.exists()) {
        setSubjects(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
      } else {
        setSubjects([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [selectedSchool, selectedClass, selectedSubject]);

  const handleAddSubject = async () => {
    if (!formData.name) return;
    setLoading(true);
    try {
      await push(ref(db, `edu/priv_sch/data/${selectedSchool.id}/subjects/${selectedClass.id}`), {
        ...formData,
        visibility: formData.visibility || 'public',
        schoolId: selectedSchool.id,
        classId: selectedClass.id
      });
      setShowForm(false);
      setFormData({});
    } catch (e) { alert('خطأ في الحفظ'); } finally { setLoading(false); }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('حذف المادة؟')) return;
    await remove(ref(db, `edu/priv_sch/data/${selectedSchool.id}/subjects/${selectedClass.id}/${id}`));
  };

  const handleAssignSupervisor = async (teacher: any) => {
    if (!assigningSubject) return;
    setLoading(true);
    try {
      await update(ref(db, `edu/priv_sch/data/${selectedSchool.id}/subjects/${selectedClass.id}/${assigningSubject.id}`), {
        assigned_supervisor: teacher.uid,
        supervisor_name: teacher.display_name,
        assigned_at: serverTimestamp()
      });
      // User path update
      await set(ref(db, `sys/users/profiles/${teacher.uid}/tetcher/assignments/${selectedSchool.id}_${selectedClass.id}_${assigningSubject.id}`), true);
      alert('تم التعيين');
      setShowAssignModal(false);
    } catch (e) { alert('خطأ'); } finally { setLoading(false); }
  };

  // --- Filtering Logic: Only show teachers joined to the same private school ---
  const filteredTeachers = allTeachers.filter(t => {
      const teacherSchoolId = t.private_school_data?.school_id || t.num_hub; // Assuming num_hub or private_school_data links them
      return teacherSchoolId === selectedSchool?.id;
  }).filter(t => 
      t.display_name?.toLowerCase().includes(teacherSearch.toLowerCase()) || 
      t.username?.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const handleBackNavigation = () => {
      if (selectedSubject) setSelectedSubject(null);
      else if (selectedClass) setSelectedClass(null);
      else if (selectedStage) setSelectedStage(null);
      else if (selectedSchool) setSelectedSchool(null);
      else onBack();
  };

  if (selectedSubject) {
    return (
      <div className="animate-fade-in">
        <button onClick={() => setSelectedSubject(null)} className="mb-4 flex items-center gap-2 text-[10px] font-black text-primary uppercase">
          <ChevronRight className="w-4 h-4" /> العودة لقائمة المواد
        </button>
        <SubjectContentEditor 
            subject={selectedSubject} 
            contentPath={`edu/priv_sch/data/${selectedSchool.id}/subjects/${selectedClass.id}/${selectedSubject.id}`} 
            mode="private" 
        />
      </div>
    );
  }

  if (selectedClass) {
    return (
      <div className="space-y-4 animate-fade-in">
        <button onClick={() => setSelectedClass(null)} className="flex items-center gap-2 text-[10px] font-black text-primary uppercase">
          <ChevronRight className="w-4 h-4" /> العودة لقائمة الصفوف
        </button>
        
        <div className="grid grid-cols-1 gap-3">
          {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
            subjects.map(s => (
              <div key={s.id} onClick={() => setSelectedSubject(s)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer group hover:border-primary/50 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors flex items-center justify-center"><BookOpen className="w-5 h-5" /></div>
                  <div className="text-right">
                    <h4 className="font-bold text-sm text-gray-800 dark:text-white">{s.name}</h4>
                    {s.supervisor_name && <p className="text-[8px] font-black text-orange-500">المعلم: {s.supervisor_name}</p>}
                  </div>
                </div>
                <div className="flex gap-1">
                   <button onClick={(e) => { e.stopPropagation(); setAssigningSubject(s); setShowAssignModal(true); }} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><UserCog className="w-4 h-4" /></button>
                   <button onClick={(e) => { e.stopPropagation(); handleDeleteSubject(s.id); }} className="p-2 text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))
          )}
          {subjects.length === 0 && !loading && <div className="text-center py-10 text-gray-400 text-xs">لا توجد مواد مضافة لهذه المدرسة</div>}
        </div>

        <button onClick={() => setShowForm(true)} className="fixed bottom-6 left-6 w-14 h-14 bg-gray-900 text-white rounded-full shadow-xl flex items-center justify-center z-20"><Plus className="w-6 h-6" /></button>

        {showForm && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl animate-slide-up">
              <h3 className="text-lg font-black text-gray-800 dark:text-white mb-4 text-right">إضافة مادة للمدرسة</h3>
              <div className="space-y-4">
                <input type="text" placeholder="اسم المادة" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white" />
                <div className="flex gap-2">
                  <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-xl font-bold">إلغاء</button>
                  <button onClick={handleAddSubject} className="flex-[2] py-3 bg-orange-500 text-white rounded-xl font-bold">حفظ المادة</button>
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
                <div className="text-right">
                    <h3 className="font-black text-gray-800 dark:text-white">تعيين معلم للمادة</h3>
                    <p className="text-[8px] text-gray-400 font-bold uppercase">Showing teachers from: {selectedSchool.name}</p>
                </div>
              </div>
              
              <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={teacherSearch} onChange={e => setTeacherSearch(e.target.value)} placeholder="بحث عن معلم في المدرسة..." className="w-full p-3 pl-10 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none" />
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar pb-4">
                {filteredTeachers.map(t => (
                  <div key={t.uid} onClick={() => handleAssignSupervisor(t)} className="p-3 border dark:border-gray-800 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-orange-50 dark:hover:bg-orange-900/10 transition-all">
                    <div className="flex items-center gap-3">
                      <img src={t.user_photo} className="w-8 h-8 rounded-full border" />
                      <div className="text-right"><h4 className="text-xs font-black dark:text-white">{t.display_name}</h4><p className="text-[8px] text-gray-400">@{t.username}</p></div>
                    </div>
                    <UserCheck className="w-4 h-4 text-orange-500" />
                  </div>
                ))}
                {filteredTeachers.length === 0 && (
                    <div className="text-center py-10 text-gray-400">
                        <p className="text-[10px] font-black uppercase">No teachers found in this school</p>
                    </div>
                )}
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
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors flex items-center justify-center"><Folder className="w-5 h-5" /></div>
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

  if (selectedSchool) {
    return (
      <div className="space-y-4 animate-fade-in">
        <button onClick={() => setSelectedSchool(null)} className="flex items-center gap-2 text-[10px] font-black text-primary uppercase">
          <ChevronRight className="w-4 h-4" /> العودة لقائمة المدارس
        </button>
        {SCHOOL_STAGES.map(stage => (
          <div key={stage.id} onClick={() => setSelectedStage(stage.id)} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex items-center gap-4 cursor-pointer hover:border-orange-500/30 transition-all group shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center group-hover:scale-110 transition-transform"><stage.icon className="w-7 h-7" /></div>
            <div className="text-right flex-1">
              <h3 className="font-black text-gray-800 dark:text-white text-md">{stage.label}</h3>
              <p className="text-[10px] text-gray-400 font-bold">{stage.desc}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-300 rotate-180" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
        schools.map(school => (
          <div key={school.id} onClick={() => setSelectedSchool(school)} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex items-center gap-4 cursor-pointer hover:border-orange-500/30 transition-all group shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center group-hover:scale-110 transition-transform"><Building2 className="w-7 h-7" /></div>
            <div className="text-right flex-1">
              <h3 className="font-black text-gray-800 dark:text-white text-md">{school.name}</h3>
              <div className="flex items-center justify-end gap-2">
                  <span className="text-[8px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full font-black">PRIVATE SCHOOL</span>
                  <p className="text-[10px] text-gray-400 font-bold">
                    {typeof school.location === 'string' ? school.location : (school.address || 'Sudan')}
                  </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-300 rotate-180" />
          </div>
        ))
      )}
      {schools.length === 0 && !loading && (
          <div className="text-center py-20 text-gray-400">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="text-xs font-bold uppercase">No private schools found</p>
          </div>
      )}
    </div>
  );
};

export default PrivateSchoolView;
