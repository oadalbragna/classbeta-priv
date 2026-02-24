
import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Folder, FileText, Plus, BookOpen, Layers, 
  ChevronRight, Building2, School, GraduationCap, ArrowLeft, 
  Trash2, Edit3, Save, Video, Paperclip, CheckCircle, Loader2,
  FileQuestion, PenTool, Calendar, Users, Hash, Laptop, Terminal, Palette, Languages, Briefcase, UserCheck, Search, X, ShieldCheck, UserCog, Zap
} from 'lucide-react';
import { ref, onValue, set, push, remove, update, query, orderByChild, equalTo, get, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import { AcademicSubject } from '../types';

interface CourseContentManagerProps {
  onBack: () => void;
}

type Mode = 'school' | 'university' | 'learner';
type ViewTab = 'lessons' | 'assignments' | 'exams';

const CourseContentManager: React.FC<CourseContentManagerProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [mode, setMode] = useState<Mode | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Navigation Stack Items (Classes, Unis, or Subjects)
  const [items, setItems] = useState<any[]>([]); 
  
  // Selection State
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [selectedUni, setSelectedUni] = useState<any>(null);
  const [selectedCollege, setSelectedCollege] = useState<any>(null);
  const [selectedDept, setSelectedDept] = useState<any>(null);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);
  const [selectedSemester, setSelectedSemester] = useState<any>(null);
  const [selectedSubject, setSelectedSubject] = useState<AcademicSubject | null>(null);

  // Content Path (where subjects/lessons are stored)
  const [contentPath, setContentPath] = useState<string>('');

  // Subject View State
  const [activeTab, setActiveTab] = useState<ViewTab>('lessons');
  const [lessons, setLessons] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);

  // Form & Assignment State
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({});
  
  // States for assigning supervisors
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  const [assigningSubject, setAssigningSubject] = useState<any>(null);
  const [teacherSearch, setTeacherSearch] = useState('');

  const SCHOOL_STAGES = [
    { id: '1', label: 'المرحلة الابتدائية', icon: School, desc: 'الصفوف من الأول إلى السادس' },
    { id: '2', label: 'المرحلة المتوسطة', icon: BookOpen, desc: 'الصفوف الأول، الثاني، والثالث' },
    { id: '3', label: 'المرحلة الثانوية', icon: GraduationCap, desc: 'الصف الأول، الثاني، والثالث' },
  ];

  // Fetch staff for assignment
  useEffect(() => {
    const teachersRef = ref(db, 'users/profiles');
    const unsub = onValue(teachersRef, (snap) => {
        if (snap.exists()) {
            const list = Object.entries(snap.val())
                .filter(([_, v]: any) => v.is_type === 'tetcher' || v.is_type === 'admin')
                .map(([k, v]: any) => ({ uid: k, ...v }));
            setAllTeachers(list);
        }
    });
    return () => unsub();
  }, []);

  // --- Fetchers for Hierarchy ---

  // School: Fetch Classes based on selectedStage
  const fetchClasses = (stageId: string) => {
    setLoading(true);
    const levelsRef = ref(db, 'sch/levels');
    const q = query(levelsRef, orderByChild('level'), equalTo(stageId));
    
    onValue(q, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key,
          label: val.nm_ar,
          subLabel: val.nm_en,
          type: 'class',
          data: val
        }));
        setItems(list);
      } else {
        setItems([]);
      }
      setLoading(false);
    }, { onlyOnce: true });
  };

  // Learner: Fetch Categories (as Tracks initial step)
  const fetchLearnerCategories = () => {
    setLoading(true);
    const catRef = ref(db, 'education/learner/hub'); // Updated path
    onValue(catRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({
          id: key,
          label: val.label,
          subLabel: val.description,
          type: 'track', // Keeping 'track' as internal type for category level
          data: val
        }));
        setItems(list);
      } else {
        setItems([]);
      }
      setLoading(false);
    }, { onlyOnce: true });
  };

  // Learner: Fetch Sub-Tracks
  const fetchLearnerTracks = (categoryId: string) => {
    setLoading(true);
    const tracksRef = ref(db, `education/learner/hub/${categoryId}/tracks`); // Updated path
    onValue(tracksRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({
          id: key,
          label: val.title,
          subLabel: val.description,
          type: 'learner_track', // New type for actual tracks
          data: val
        }));
        setItems(list);
      } else {
        setItems([]);
      }
      setLoading(false);
    }, { onlyOnce: true });
  };


  // University: Fetch Universities
  const fetchUniversities = () => {
    setLoading(true);
    const uniRef = ref(db, 'univ/universities_list');
    onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.values(snapshot.val()).map((u: any) => ({
          id: u.university_id,
          label: u.university_name,
          data: u,
          type: 'uni'
        }));
        setItems(list);
      } else {
        setItems([]);
      }
      setLoading(false);
    }, { onlyOnce: true });
  };

  const loadColleges = (uniData: any) => {
    if (uniData.colleges) {
      const list = Object.values(uniData.colleges).map((c: any) => ({
        id: c.college_id,
        label: c.name_college,
        data: c,
        type: 'college'
      }));
      setItems(list);
    } else {
      setItems([]);
    }
  };

  const loadDepartments = (collegeData: any) => {
    if (collegeData.department) {
      const list = Object.values(collegeData.department).map((d: any) => ({
        id: d.department_id,
        label: d.department_name,
        data: d,
        type: 'department'
      }));
      setItems(list);
    } else {
      setItems([]);
    }
  };

  const loadBatches = (deptData: any) => {
    if (deptData.batches) {
        const list = Object.values(deptData.batches).map((b: any) => ({
            id: b.batch_id,
            label: b.batch_name,
            data: b,
            type: 'batch'
        }));
        setItems(list);
    } else {
        setItems([]);
    }
  };

  const loadSemesters = () => {
      const list = Array.from({length: 10}, (_, i) => ({
          id: (i + 1).toString(),
          label: `السمستر ${i + 1}`,
          type: 'semester'
      }));
      setItems(list);
  };

  const fetchSubjects = (path: string) => {
    setLoading(true);
    // Path points to sch/subjects/{hubId} or univ/subjects/{hubId} or learner/subjects
    const subjectsRef = ref(db, path);
    onValue(subjectsRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({
          id: key,
          label: val.name,
          subLabel: val.code,
          data: { ...val, id: key },
          type: 'subject'
        }));
        setItems(list);
      } else {
        setItems([]);
      }
      setLoading(false);
    }, { onlyOnce: true });
  };

  const loadSubjectContent = (subjectId: string, subjectDbPath: string) => {
    setLoading(true);
    // Lessons
    const lessonsRef = ref(db, `${subjectDbPath}/lessons`);
    onValue(lessonsRef, (snap) => {
      setLessons(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
    });

    // Assignments
    let assignmentsPath = '';
    if (mode === 'school') assignmentsPath = 'education/school/homework/assignments';
    else if (mode === 'university') assignmentsPath = 'education/university/homework/assignments';
    else assignmentsPath = 'education/learner/homework/assignments';

    const assignmentsQuery = query(ref(db, assignmentsPath), orderByChild('subjectId'), equalTo(subjectId));
    onValue(assignmentsQuery, (snap) => {
      setAssignments(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
    });

    // Exams
    let examsPath = '';
    if (mode === 'school') examsPath = 'education/school/assessments/exams';
    else if (mode === 'university') examsPath = 'education/university/assessments/exams';
    else examsPath = 'education/learner/assessments/exams';

    const examsQuery = query(ref(db, examsPath), orderByChild('subjectId'), equalTo(subjectId));
    onValue(examsQuery, (snap) => {
      setExams(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
      setLoading(false);
    });
  };

  // --- Navigation Handlers ---
  const handleSelect = (item: any) => {
    if (item.type === 'stage') {
        setSelectedStage(item.id);
        fetchClasses(item.id);
    }
    else if (item.type === 'track') { // This is Category in Learner Mode
        setSelectedStage(item.id);
        fetchLearnerTracks(item.id);
    }
    else if (item.type === 'learner_track') { // This is actual Track
        setSelectedClass(item); // Reusing selectedClass for track selection UI
        const path = `education/learner/hub/${selectedStage}/${item.id}/subjects`; // Updated path
        setContentPath(path);
        fetchSubjects(path);
    }
    else if (item.type === 'class') {
      setSelectedClass(item);
      const path = `sch/subjects/${item.id}`; // New branch for school subjects
      setContentPath(path);
      fetchSubjects(path);
    } 
    else if (item.type === 'uni') {
      setSelectedUni(item);
      loadColleges(item.data);
    } 
    else if (item.type === 'college') {
      setSelectedCollege(item);
      loadDepartments(item.data);
    } 
    else if (item.type === 'department') {
      setSelectedDept(item);
      loadBatches(item.data);
    } 
    else if (item.type === 'batch') {
      setSelectedBatch(item);
      loadSemesters();
    } 
    else if (item.type === 'semester') {
      setSelectedSemester(item);
      if (selectedUni && selectedCollege && selectedDept && selectedBatch) {
          const uniqueHubId = `${selectedUni.id}_${selectedCollege.id}_${selectedDept.id}_${selectedBatch.id}_${item.id}`;
          const path = `univ/subjects/${uniqueHubId}`; // New branch for university subjects
          setContentPath(path);
          fetchSubjects(path);
      }
    } 
    else if (item.type === 'subject') {
      setSelectedSubject(item.data);
      loadSubjectContent(item.id, `${contentPath}/${item.id}`);
    }
  };

  const goBack = () => {
    if (selectedSubject) {
      setSelectedSubject(null);
      fetchSubjects(contentPath);
    } else if (selectedSemester) {
      setSelectedSemester(null);
      loadSemesters();
    } else if (selectedBatch) {
      setSelectedBatch(null);
      loadBatches(selectedDept.data);
    } else if (selectedDept) {
      setSelectedDept(null);
      loadDepartments(selectedCollege.data);
    } else if (selectedCollege) {
      setSelectedCollege(null);
      loadColleges(selectedUni.data);
    } else if (selectedUni) {
      setSelectedUni(null);
      fetchUniversities();
    } else if (selectedClass) { // Or selectedTrack (learner_track)
      setSelectedClass(null);
      if (mode === 'school') {
          if (selectedStage) fetchClasses(selectedStage);
      } else if (mode === 'learner') {
          if (selectedStage) fetchLearnerTracks(selectedStage);
      }
    } else if (selectedStage) {
      setSelectedStage(null);
      if (mode === 'learner') fetchLearnerCategories();
      else setItems([]);
    } else if (mode) {
      setMode(null);
      setItems([]);
      setContentPath('');
    } else {
      onBack();
    }
  };

  // --- CRUD Handlers ---
  const handleAddItem = async () => {
    if (!contentPath) return alert('خطأ في تحديد مسار الحفظ');
    setLoading(true);
    try {
      if (selectedSubject) {
        const subjectDbPath = `${contentPath}/${selectedSubject.id}`;
        if (activeTab === 'lessons') {
          await push(ref(db, `${subjectDbPath}/lessons`), {
            title: formData.title,
            content: formData.content || '',
            videoUrl: formData.videoUrl || '',
            visibility: formData.visibility || 'public',
            createdAt: Date.now(),
            isPublished: true
          });
        } else if (activeTab === 'assignments') {
          let assignmentsPath = mode === 'school' ? 'education/school/homework/assignments' : mode === 'university' ? 'education/university/homework/assignments' : 'education/learner/homework/assignments';
          await push(ref(db, assignmentsPath), {
            title: formData.title,
            description: formData.description || '',
            dueDate: formData.dueDate ? new Date(formData.dueDate).getTime() : Date.now(),
            visibility: formData.visibility || 'public',
            subjectId: selectedSubject.id,
            createdAt: Date.now()
          });
        } else if (activeTab === 'exams') {
          let examsPath = mode === 'school' ? 'education/school/assessments/exams' : mode === 'university' ? 'education/university/assessments/exams' : 'education/learner/assessments/exams';
          await push(ref(db, examsPath), {
            title: formData.title,
            durationMinutes: Number(formData.duration) || 60,
            type: formData.type || 'quiz',
            visibility: formData.visibility || 'public',
            subjectId: selectedSubject.id,
            createdAt: Date.now()
          });
        }
      } else {
        if (!formData.name) return;
        await push(ref(db, contentPath), {
          name: formData.name,
          code: formData.code || '',
          description: formData.description || '',
          visibility: formData.visibility || 'public',
          icon: formData.icon || 'BookOpen',
          color: formData.color || 'blue'
        });
      }
      setShowForm(false);
      setFormData({});
      alert('تم الحفظ بنجاح');
    } catch (e) {
      console.error(e);
      alert('حدث خطأ أثناء الحفظ');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = async (itemId: string, type?: string) => {
    if(!confirm('هل أنت متأكد من الحذف؟')) return;
    setLoading(true);
    try {
      if (selectedSubject) {
        const subjectDbPath = `${contentPath}/${selectedSubject.id}`;
        if (type === 'lesson') await remove(ref(db, `${subjectDbPath}/lessons/${itemId}`));
        else if (type === 'assignment') {
          let assignmentsPath = mode === 'school' ? 'education/school/homework/assignments' : mode === 'university' ? 'education/university/homework/assignments' : 'education/learner/homework/assignments';
          await remove(ref(db, `${assignmentsPath}/${itemId}`));
        } else if (type === 'exam') {
          let examsPath = mode === 'school' ? 'education/school/assessments/exams' : mode === 'university' ? 'education/university/assessments/exams' : 'education/learner/assessments/exams';
          await remove(ref(db, `${examsPath}/${itemId}`));
        }
      } else {
        await remove(ref(db, `${contentPath}/${itemId}`));
      }
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  const handleAssignSupervisor = async (teacher: any) => {
      if (!assigningSubject || !contentPath) return;
      setLoading(true);
      try {
          const subjectRef = ref(db, `${contentPath}/${assigningSubject.id}`);
          const hubId = selectedClass?.id || selectedSemester?.id || selectedStage;
          
          await update(subjectRef, {
              assigned_supervisor: teacher.uid,
              supervisor_name: teacher.display_name,
              assigned_at: serverTimestamp()
          });

          const assignmentKey = `${hubId}_${assigningSubject.id}`;
          await update(ref(db, `users/profiles/${teacher.uid}/tetcher/assignments`), {
              [assignmentKey]: true
          });

          alert(`تم تعيين ${teacher.display_name} مشرفاً للمادة بنجاح`);
          setShowAssignModal(false);
          setAssigningSubject(null);
      } catch (e) {
          console.error(e);
          alert('حدث خطأ أثناء التعيين');
      } finally {
          setLoading(false);
      }
  };

  const getTypeIcon = (type: string) => {
      switch(type) {
          case 'stage': return <Layers className="w-5 h-5" />;
          case 'track': return <Layers className="w-5 h-5" />;
          case 'learner_track': return <Zap className="w-5 h-5" />;
          case 'class': return <Folder className="w-5 h-5" />;
          case 'uni': return <Building2 className="w-5 h-5" />;
          case 'college': return <School className="w-5 h-5" />;
          case 'department': return <Folder className="w-5 h-5" />;
          case 'batch': return <Users className="w-5 h-5" />;
          case 'semester': return <Calendar className="w-5 h-5" />;
          case 'subject': return <BookOpen className="w-5 h-5" />;
          default: return <Folder className="w-5 h-5" />;
      }
  };

  const renderList = () => {
      if (mode === 'school' && !selectedStage) {
          return SCHOOL_STAGES.map(stage => (
              <div key={stage.id} onClick={() => handleSelect({type: 'stage', ...stage})} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group">
                  <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors"><stage.icon className="w-5 h-5" /></div>
                      <div className="text-right"><h3 className="font-bold text-gray-800 dark:text-white text-sm">{stage.label}</h3><p className="text-[10px] text-gray-400">{stage.desc}</p></div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 rotate-180" />
              </div>
          ));
      }

      if (items.length === 0) {
          return (
            <div className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                <Folder className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-bold">لا توجد عناصر. اضغط + للإضافة</p>
            </div>
          );
      }

      return items.map((item) => (
        <div key={item.id} onClick={() => handleSelect(item)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group">
           <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors`}>{getTypeIcon(item.type)}</div>
              <div className="text-right">
                 <h3 className="font-bold text-gray-800 dark:text-white text-sm">{item.label}</h3>
                 {item.subLabel && <p className="text-[9px] text-gray-400">{item.subLabel}</p>}
                 {item.data.visibility && item.data.visibility !== 'public' && (
                     <span className={`text-[7px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                         item.data.visibility === 'soon' ? 'bg-orange-100 text-orange-600' : 
                         item.data.visibility === 'admins' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
                     }`}>
                         {item.data.visibility === 'soon' ? 'قريبا' : item.data.visibility === 'admins' ? 'للمشرفين' : 'مخفي'}
                     </span>
                 )}
                 {item.type === 'subject' && item.data.supervisor_name && (
                     <div className="flex items-center gap-1 mt-1">
                        <UserCog className="w-3 h-3 text-primary" />
                        <span className="text-[8px] font-black text-primary uppercase">مشرف: {item.data.supervisor_name}</span>
                     </div>
                 )}
              </div>
           </div>
           
           <div className="flex gap-2">
               {item.type === 'subject' && (
                   <>
                       <button onClick={(e) => { e.stopPropagation(); setAssigningSubject(item); setShowAssignModal(true); }} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors" title="تعيين مشرف"><UserCheck className="w-4 h-4" /></button>
                       <button onClick={(e) => { e.stopPropagation(); handleDeleteItem(item.id); }} className="p-2 text-red-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                   </>
               )}
               {item.type !== 'subject' && <ChevronRight className="w-4 h-4 text-gray-300 rotate-180" />}
           </div>
        </div>
      ));
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={goBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة المحتوى الدراسي</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest truncate max-w-[200px]">
             {selectedSubject ? selectedSubject.name : selectedSemester ? selectedSemester.label : selectedBatch ? selectedBatch.label : selectedDept ? selectedDept.label : selectedCollege ? selectedCollege.label : selectedUni ? selectedUni.label : selectedClass ? selectedClass.label : selectedStage ? (mode === 'school' ? SCHOOL_STAGES.find(s => s.id === selectedStage)?.label : items.find(i=>i.id===selectedStage)?.label) : 'Course Manager'}
           </p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><BookOpen className="w-6 h-6" /></div>
      </div>

      {!mode && (
        <div className="p-4 space-y-4">
           <button onClick={() => { setMode('school'); setItems([]); }} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-primary/50 transition-all group">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform"><School className="w-8 h-8" /></div>
              <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعليم العام</h2><p className="text-xs text-gray-400 font-bold">المرحلة الابتدائية، المتوسطة، والثانوية</p></div>
           </button>
           <button onClick={() => { setMode('university'); fetchUniversities(); }} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-emerald-500/50 transition-all group">
              <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform"><GraduationCap className="w-8 h-8" /></div>
              <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعليم الجامعي</h2><p className="text-xs text-gray-400 font-bold">الجامعات، الكليات، والأقسام</p></div>
           </button>
           <button onClick={() => { setMode('learner'); fetchLearnerCategories(); }} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-purple-500/50 transition-all group">
              <div className="w-16 h-16 bg-purple-50 dark:bg-purple-900/20 rounded-2xl flex items-center justify-center text-purple-500 group-hover:scale-110 transition-transform"><Laptop className="w-8 h-8" /></div>
              <div className="text-right"><h2 className="text-lg font-black text-gray-800 dark:text-white">التعلم الذاتي</h2><p className="text-xs text-gray-400 font-bold">كورسات، مهارات، ومسارات تعليمية</p></div>
           </button>
        </div>
      )}

      {mode && (
        <div className="px-4 py-2 flex items-center gap-1 text-[10px] text-gray-400 overflow-x-auto no-scrollbar whitespace-nowrap bg-gray-50/50 dark:bg-gray-900/50">
           <span>{mode === 'school' ? 'المدرسة' : mode === 'university' ? 'الجامعة' : 'كورسات'}</span>
           {/* If mode learner, selectedStage represents the Category */}
           {selectedStage && <><ChevronRight className="w-3 h-3" /> <span>{mode === 'school' ? SCHOOL_STAGES.find(s => s.id === selectedStage)?.label : (mode === 'learner' ? items.find(i=>i.id===selectedStage && i.type==='track')?.label || selectedStage : '')}</span></>}
           {selectedUni && <><ChevronRight className="w-3 h-3" /> <span>{selectedUni.label}</span></>}
           {selectedCollege && <><ChevronRight className="w-3 h-3" /> <span>{selectedCollege.label}</span></>}
           {selectedDept && <><ChevronRight className="w-3 h-3" /> <span>{selectedDept.label}</span></>}
           {selectedBatch && <><ChevronRight className="w-3 h-3" /> <span>{selectedBatch.label}</span></>}
           {selectedSemester && <><ChevronRight className="w-3 h-3" /> <span>{selectedSemester.label}</span></>}
           {selectedClass && <><ChevronRight className="w-3 h-3" /> <span>{selectedClass.label}</span></>}
           {selectedSubject && <><ChevronRight className="w-3 h-3" /> <span>{selectedSubject.name}</span></>}
        </div>
      )}

      {selectedSubject && (
        <div className="px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar">
           <button onClick={() => setActiveTab('lessons')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'lessons' ? 'bg-primary text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-500'}`}>الدروس</button>
           <button onClick={() => setActiveTab('assignments')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'assignments' ? 'bg-orange-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-500'}`}>الواجبات</button>
           <button onClick={() => setActiveTab('exams')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'exams' ? 'bg-purple-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-500'}`}>الاختبارات</button>
        </div>
      )}

      {mode && (
        <div className="p-4 space-y-3 pb-24">
           {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
             <>
               {!selectedSubject ? renderList() : (
                 <>
                   {activeTab === 'lessons' && lessons.map((l) => (
                      <div key={l.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm">
                         <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl flex items-center justify-center"><Video className="w-5 h-5" /></div>
                            <div className="text-right"><h3 className="font-bold text-sm text-gray-800 dark:text-white">{l.title}</h3><p className="text-[10px] text-gray-400">{l.videoUrl ? 'فيديو' : 'نص'}</p></div>
                         </div>
                         <button onClick={() => handleDeleteItem(l.id, 'lesson')} className="text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                   ))}
                   {activeTab === 'assignments' && assignments.map((a) => (
                      <div key={a.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between shadow-sm">
                         <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 text-orange-500 rounded-xl flex items-center justify-center"><PenTool className="w-5 h-5" /></div>
                            <div className="text-right"><h3 className="font-bold text-sm text-gray-800 dark:text-white">{a.title}</h3><p className="text-[10px] text-gray-400">Due: {new Date(a.dueDate).toLocaleDateString()}</p></div>
                         </div>
                         <button onClick={() => handleDeleteItem(a.id, 'assignment')} className="text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                   ))}
                   {activeTab === 'exams' && exams.map((e) => (
                      <div key={e.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm">
                         <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 text-purple-500 rounded-xl flex items-center justify-center"><FileQuestion className="w-5 h-5" /></div>
                            <div><h3 className="font-bold text-sm text-gray-800 dark:text-white">{e.title}</h3><span className="text-[10px] text-gray-400">{e.durationMinutes} دقيقة • {e.type}</span></div>
                         </div>
                         <button onClick={() => handleDeleteItem(e.id, 'exam')} className="text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                   ))}
                 </>
               )}
             </>
           )}
        </div>
      )}

      {/* FAB */}
      {mode && contentPath && !selectedSubject && (
        <button onClick={() => { setFormData({}); setShowForm(true); }} className="fixed bottom-6 left-6 bg-gray-900 text-white w-14 h-14 rounded-full shadow-xl flex items-center justify-center hover:bg-gray-800 transition-all z-20 active:scale-95"><Plus className="w-6 h-6" /></button>
      )}

      {selectedSubject && (
        <button onClick={() => { setFormData({}); setShowForm(true); }} className="fixed bottom-6 left-6 bg-gray-900 text-white w-14 h-14 rounded-full shadow-xl flex items-center justify-center hover:bg-gray-800 transition-all z-20 active:scale-95"><Plus className="w-6 h-6" /></button>
      )}

      {/* Assign Supervisor Modal */}
      {showAssignModal && (
          <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-6 shadow-2xl animate-slide-up relative flex flex-col max-h-[80vh]">
                  <div className="flex justify-between items-center mb-6 border-b dark:border-gray-800 pb-4">
                      <button onClick={() => setShowAssignModal(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full"><X className="w-5 h-5 text-gray-400" /></button>
                      <div className="text-right">
                          <h3 className="text-lg font-black text-gray-800 dark:text-white">تعيين مشرف مادة</h3>
                          <p className="text-[9px] text-primary font-black">{assigningSubject?.label}</p>
                      </div>
                  </div>
                  
                  <div className="relative mb-4">
                      <input type="text" placeholder="بحث بالاسم أو الكود..." value={teacherSearch} onChange={e => setTeacherSearch(e.target.value)} className="w-full p-3 pr-10 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-primary dark:text-white" />
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
                      {allTeachers.filter(t => t.display_name.includes(teacherSearch)).map(teacher => (
                          <div key={teacher.uid} className="p-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-2xl flex items-center justify-between hover:border-primary transition-all">
                              <div className="flex items-center gap-3">
                                  <img src={teacher.user_photo} className="w-10 h-10 rounded-full border border-gray-100 shadow-sm" />
                                  <div className="text-right">
                                      <h4 className="text-xs font-black text-gray-800 dark:text-white">{teacher.display_name}</h4>
                                      <p className="text-[9px] text-gray-400">@{teacher.username}</p>
                                  </div>
                              </div>
                              <button onClick={() => handleAssignSupervisor(teacher)} className="p-2 bg-primary text-white rounded-xl shadow-md active:scale-90 transition-transform"><UserCheck className="w-4 h-4" /></button>
                          </div>
                      ))}
                  </div>
              </div>
          </div>
      )}

      {/* Add Modal */}
      {showForm && (
         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2rem] p-6 shadow-2xl animate-slide-up relative max-h-[80vh] overflow-y-auto no-scrollbar">
               <h3 className="text-lg font-black text-gray-800 dark:text-white mb-4 text-right">{selectedSubject ? activeTab === 'lessons' ? 'إضافة درس' : activeTab === 'assignments' ? 'إضافة واجب' : 'إضافة اختبار' : 'إضافة مادة'}</h3>
               <div className="space-y-4">
                  {!selectedSubject && (
                     <>
                        <input type="text" placeholder="اسم المادة" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white focus:ring-1 focus:ring-primary" />
                        <input type="text" placeholder="كود المادة" value={formData.code || ''} onChange={e => setFormData({...formData, code: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white focus:ring-1 focus:ring-primary" />
                        <div className="space-y-2">
                           <label className="block text-right text-[10px] font-black text-gray-400 uppercase mr-1">خيار الظهور</label>
                           <div className="grid grid-cols-2 gap-2">
                               {[
                                   { id: 'public', label: 'للعامة' },
                                   { id: 'admins', label: 'للمشرفين' },
                                   { id: 'hidden', label: 'مخفي' },
                                   { id: 'soon', label: 'قريبا' }
                               ].map((opt) => (
                                   <button
                                       key={opt.id}
                                       onClick={() => setFormData({ ...formData, visibility: opt.id })}
                                       className={`p-2 rounded-xl border text-[10px] font-black transition-all ${
                                           (formData.visibility || 'public') === opt.id 
                                           ? 'border-primary bg-primary/10 text-primary' 
                                           : 'border-gray-100 dark:border-gray-800 text-gray-400'
                                       }`}
                                   >
                                       {opt.label}
                                   </button>
                               ))}
                           </div>
                        </div>
                     </>
                  )}
                  {selectedSubject && activeTab === 'lessons' && (
                     <>
                        <input type="text" placeholder="عنوان الدرس" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white focus:ring-1 focus:ring-primary" />
                        <input type="text" placeholder="رابط الفيديو (اختياري)" value={formData.videoUrl || ''} onChange={e => setFormData({...formData, videoUrl: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white dir-ltr" />
                        <textarea placeholder="محتوى نصي..." value={formData.content || ''} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white h-24 focus:ring-1 focus:ring-primary" />
                        <div className="space-y-2">
                           <label className="block text-right text-[10px] font-black text-gray-400 uppercase mr-1">خيار الظهور</label>
                           <div className="grid grid-cols-2 gap-2">
                               {[
                                   { id: 'public', label: 'للعامة' },
                                   { id: 'admins', label: 'للمشرفين' },
                                   { id: 'hidden', label: 'مخفي' },
                                   { id: 'soon', label: 'قريبا' }
                               ].map((opt) => (
                                   <button
                                       key={opt.id}
                                       onClick={() => setFormData({ ...formData, visibility: opt.id })}
                                       className={`p-2 rounded-xl border text-[10px] font-black transition-all ${
                                           (formData.visibility || 'public') === opt.id 
                                           ? 'border-primary bg-primary/10 text-primary' 
                                           : 'border-gray-100 dark:border-gray-800 text-gray-400'
                                       }`}
                                   >
                                       {opt.label}
                                   </button>
                               ))}
                           </div>
                        </div>
                     </>
                  )}
                  {selectedSubject && (activeTab === 'assignments' || activeTab === 'exams') && (
                     <>
                        <input type="text" placeholder="العنوان" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white" />
                        <textarea placeholder="الوصف" value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white h-24" />
                        {activeTab === 'assignments' && <input type="date" value={formData.dueDate || ''} onChange={e => setFormData({...formData, dueDate: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white" />}
                        {activeTab === 'exams' && <input type="number" placeholder="المدة بالدقائق" value={formData.duration || ''} onChange={e => setFormData({...formData, duration: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm outline-none dark:text-white" />}
                        <div className="space-y-2">
                           <label className="block text-right text-[10px] font-black text-gray-400 uppercase mr-1">خيار الظهور</label>
                           <div className="grid grid-cols-2 gap-2">
                               {[
                                   { id: 'public', label: 'للعامة' },
                                   { id: 'admins', label: 'للمشرفين' },
                                   { id: 'hidden', label: 'مخفي' },
                                   { id: 'soon', label: 'قريبا' }
                               ].map((opt) => (
                                   <button
                                       key={opt.id}
                                       onClick={() => setFormData({ ...formData, visibility: opt.id })}
                                       className={`p-2 rounded-xl border text-[10px] font-black transition-all ${
                                           (formData.visibility || 'public') === opt.id 
                                           ? 'border-primary bg-primary/10 text-primary' 
                                           : 'border-gray-100 dark:border-gray-800 text-gray-400'
                                       }`}
                                   >
                                       {opt.label}
                                   </button>
                               ))}
                           </div>
                        </div>
                     </>
                  )}
                  <div className="flex gap-2 pt-2">
                     <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-xl font-bold text-xs hover:bg-gray-200">إلغاء</button>
                     <button onClick={handleAddItem} className="flex-[2] py-3 bg-primary text-white rounded-xl font-bold text-xs shadow-lg active:scale-95 transition-transform">حفظ</button>
                  </div>
               </div>
            </div>
         </div>
      )}

    </div>
  );
};

export default CourseContentManager;
