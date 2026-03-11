import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, ArrowLeft, Building2, School, Layers, 
  BookOpen, GraduationCap, Laptop, Search, Plus, 
  ChevronLeft, Loader2, Sparkles, Filter, MoreVertical,
  CheckCircle2, Clock, UploadCloud, FileText, LayoutDashboard,
  ShieldCheck, Briefcase, Users, Star, BarChart3, Settings, Trash2, Video
} from 'lucide-react';
import { ref, onValue, get, set } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolTeacherManagerProps {
  onBack: () => void;
  onNavigate: (page: string, data?: any) => void;
  userData?: any;
  stageId: string;
}

const PrivateSchoolTeacherManager: React.FC<PrivateSchoolTeacherManagerProps> = ({ onBack, onNavigate, userData, stageId }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'overview' | 'school-details' | 'grade-details'>('overview');
  
  const [assignedSchools, setAssignedSchools] = useState<any[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<any>(null);
  const [selectedGrade, setSelectedGrade] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [lessons, setLessons] = useState<any[]>([]);

  // Fetch teacher's assigned schools and content for the specific stage
  useEffect(() => {
    const fetchTeacherData = async () => {
      setLoading(true);
      try {
        const schoolsSnap = await get(ref(db, 'edu/priv_sch/list'));
        if (schoolsSnap.exists()) {
          const allSchools = Object.values(schoolsSnap.val());
          
          // Filter schools that have the selected stage
          const relevantSchools = allSchools.filter((s: any) => 
            s.stages && Object.values(s.stages).some((st: any) => st.id === stageId)
          );

          setAssignedSchools(relevantSchools);
        }
      } catch (e) {
        console.error("Error fetching teacher manager data:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchTeacherData();
  }, [stageId]);

  const stages = {
    primary: { label: 'المرحلة الابتدائية', color: 'from-blue-600 to-blue-400', icon: BookOpen },
    intermediate: { label: 'المرحلة المتوسطة', color: 'from-green-600 to-green-400', icon: Layers },
    secondary: { label: 'المرحلة الثانوية', color: 'from-red-600 to-red-400', icon: GraduationCap }
  };

  const currentStage = stages[stageId as keyof typeof stages] || stages.primary;

  const handleSchoolSelect = (school: any) => {
    setSelectedSchool(school);
    setViewMode('school-details');
  };

  const handleGradeSelect = (grade: any) => {
    setSelectedGrade(grade);
    setViewMode('grade-details');
    // Fetch subjects for this grade/school
    const subjectsRef = ref(db, `edu/priv_sch/data/${selectedSchool.id}/curriculum`);
    onValue(subjectsRef, (snap) => {
        if (snap.exists()) {
            const list = Object.values(snap.val()).filter((sub: any) => sub.grade_id === grade.id);
            setSubjects(list);
        } else {
            setSubjects([]);
        }
    });
  };

  const handleSubjectReview = (subject: any) => {
    setSelectedSubject(subject);
    const lessonsList = subject.lessons ? Object.values(subject.lessons) : [];
    setLessons(lessonsList);
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الدرس نهائياً؟')) return;
    try {
        await set(ref(db, `edu/priv_sch/data/${selectedSchool.id}/curriculum/${selectedSubject.id}/lessons/${lessonId}`), null);
        setLessons(prev => prev.filter(l => l.id !== lessonId));
        alert('تم حذف الدرس بنجاح');
    } catch (e) {
        alert('خطأ في الحذف');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-surface dark:bg-gray-950">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-gray-500 font-black animate-pulse">جاري جلب بيانات المرحلة...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-[#F8FAFF] dark:bg-gray-950 min-h-screen relative flex flex-col overflow-hidden" dir={dir}>
      
      {/* Header Container */}
      <div className={`bg-gradient-to-br ${currentStage.color} p-6 pt-12 text-white relative overflow-hidden shadow-lg`}>
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
          
          <div className="flex items-center justify-between relative z-10 mb-6">
              <button 
                onClick={() => {
                    if (selectedSubject) setSelectedSubject(null);
                    else if (viewMode === 'grade-details') setViewMode('school-details');
                    else if (viewMode === 'school-details') setViewMode('overview');
                    else onBack();
                }} 
                className="p-3 bg-white/20 backdrop-blur-md rounded-2xl hover:bg-white/30 transition-all active:scale-90"
              >
                {dir === 'rtl' ? <ArrowRight className="w-6 h-6" /> : <ArrowLeft className="w-6 h-6" />}
              </button>
              <div className="text-right">
                  <h2 className="text-lg font-black leading-tight">إدارة الكادر الخاص</h2>
                  <div className="flex items-center justify-end gap-1.5 mt-1 opacity-80">
                      <span className="text-[9px] font-bold uppercase tracking-widest">{currentStage.label}</span>
                      <div className="w-1 h-1 bg-white rounded-full"></div>
                  </div>
              </div>
          </div>

          <div className="flex items-center gap-4 relative z-10">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center border border-white/30 shadow-2xl">
                  {selectedSubject ? <BookOpen className="w-10 h-10" /> : <currentStage.icon className="w-10 h-10" />}
              </div>
              <div className="flex-1 text-right">
                  <h1 className="text-xl font-black truncate">
                      {selectedSubject ? selectedSubject.name : 
                       viewMode === 'overview' ? 'المدارس المشرف عليها' : 
                       viewMode === 'school-details' ? selectedSchool?.name :
                       selectedGrade?.name}
                  </h1>
                  <p className="text-[10px] font-bold opacity-70">
                      {selectedSubject ? `إدارة المحتوى المرفوع للمادة` :
                       viewMode === 'overview' ? `لديك ${assignedSchools.length} مدارس مسجلة` : 
                       viewMode === 'school-details' ? 'اختر الصف لإدارة المحتوى' :
                       'إدارة المواد والدروس'}
                  </p>
              </div>
          </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 flex-1 overflow-y-auto no-scrollbar pb-32 -mt-6 bg-[#F8FAFF] dark:bg-gray-950 rounded-t-[2.5rem] relative z-20 shadow-[0_-10px_20px_rgba(0,0,0,0.05)]">
          
          {viewMode === 'overview' && (
              <div className="space-y-4 pt-6 animate-slide-up">
                  <div className="relative group mb-6">
                      <input 
                        type="text" 
                        placeholder="ابحث عن مدرسة..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-14 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-5 pr-12 text-right text-xs font-bold shadow-sm outline-none focus:ring-2 focus:ring-primary/20 dark:text-white"
                      />
                      <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                      {assignedSchools.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).map(school => (
                          <button 
                            key={school.id} 
                            onClick={() => handleSchoolSelect(school)}
                            className="w-full p-5 bg-white dark:bg-gray-900 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all hover:shadow-md active:scale-[0.98]"
                          >
                              <div className="flex flex-col items-center">
                                  <ChevronLeft className={`w-5 h-5 text-gray-300 group-hover:translate-x-[-4px] transition-transform ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                                  <span className="text-[8px] font-black text-primary mt-1 uppercase">Manage</span>
                              </div>
                              <div className="text-right flex-1 px-4">
                                  <h3 className="font-black text-gray-800 dark:text-white text-sm mb-1">{school.name}</h3>
                                  <div className="flex justify-end gap-2">
                                      <span className="text-[8px] bg-gray-50 dark:bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full font-black border border-gray-100 dark:border-gray-700">{school.city}</span>
                                      <span className="text-[8px] text-emerald-500 font-black uppercase">Active Admin</span>
                                  </div>
                              </div>
                              <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl overflow-hidden flex items-center justify-center border border-gray-100 dark:border-gray-700 shadow-inner">
                                  {school.logo ? <img src={school.logo} className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7 text-gray-300" />}
                              </div>
                          </button>
                      ))}
                  </div>
              </div>
          )}

          {viewMode === 'school-details' && selectedSchool && (
              <div className="space-y-6 pt-6 animate-slide-up">
                  <div className="grid grid-cols-2 gap-4">
                      {(() => {
                          const stage = Object.values(selectedSchool.stages || {}).find((s: any) => s.id === stageId) as any;
                          const grades = stage?.grades ? Object.values(stage.grades) : [];
                          
                          return grades.map((grade: any) => (
                              <button 
                                key={grade.id} 
                                onClick={() => handleGradeSelect(grade)}
                                className="p-6 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col items-center gap-4 group hover:border-primary transition-all active:scale-95"
                              >
                                  <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center shadow-inner transition-all group-hover:scale-110 group-hover:rotate-3 ${dir === 'rtl' ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'}`}>
                                      <Users className="w-8 h-8" />
                                  </div>
                                  <div className="text-center">
                                      <span className="font-black text-xs text-gray-800 dark:text-gray-200 block">{grade.name}</span>
                                      <span className="text-[8px] text-gray-400 font-bold uppercase mt-1 tracking-tighter">View Curriculum</span>
                                  </div>
                              </button>
                          ));
                      })()}
                  </div>

                  <div className="bg-gray-900 dark:bg-black p-6 rounded-[2.5rem] text-white space-y-6 shadow-xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
                      <div className="relative z-10 flex justify-between items-center border-b border-white/10 pb-4">
                          <h3 className="text-sm font-black uppercase tracking-widest text-primary">نظرة عامة</h3>
                          <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                      </div>
                      <div className="grid grid-cols-2 gap-4 relative z-10">
                          <div className="p-4 bg-white/5 rounded-3xl border border-white/10">
                              <span className="block text-[10px] font-black opacity-50 uppercase mb-1">إجمالي المواد</span>
                              <span className="text-xl font-black">12 مادة</span>
                          </div>
                          <div className="p-4 bg-white/5 rounded-3xl border border-white/10">
                              <span className="block text-[10px] font-black opacity-50 uppercase mb-1">الدروس المرفوعة</span>
                              <span className="text-xl font-black">148 درس</span>
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {viewMode === 'grade-details' && selectedGrade && !selectedSubject && (
              <div className="space-y-6 pt-6 animate-slide-up">
                  <div className="flex items-center justify-between px-2 mb-2">
                      <div className="w-10"></div>
                      <h3 className="font-black text-sm text-gray-800 dark:text-white uppercase tracking-tighter">المواد الدراسية (المنهج)</h3>
                  </div>

                  <div className="space-y-4">
                      {subjects.length > 0 ? subjects.map(sub => (
                          <div key={sub.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group hover:border-primary/20 transition-all">
                              <div className="flex gap-2">
                                  <button 
                                    onClick={() => onNavigate('upload-lecture', { subject_id: sub.id, grade_id: selectedGrade.id, school_id: selectedSchool.id })} 
                                    className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all shadow-sm"
                                    title="رفع درس جديد"
                                  >
                                    <UploadCloud className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => handleSubjectReview(sub)} 
                                    className="p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-xl hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                                    title="مراجعة المحتوى"
                                  >
                                    <Settings className="w-4 h-4" />
                                  </button>
                              </div>
                              <div className="text-right flex-1 px-4">
                                  <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{sub.name}</h4>
                                  <div className="flex justify-end gap-3 mt-2">
                                      <span className="text-[9px] font-black text-gray-400 flex items-center gap-1"><BookOpen className="w-3 h-3" /> {sub.lessons ? Object.keys(sub.lessons).length : 0} درس</span>
                                      <span className="text-[9px] font-black text-gray-400 flex items-center gap-1"><FileText className="w-3 h-3" /> 8 اختبارات</span>
                                  </div>
                              </div>
                              <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center text-primary shadow-inner border border-gray-100 dark:border-gray-700">
                                  <LayoutDashboard className="w-7 h-7" />
                              </div>
                          </div>
                      )) : (
                          <div className="py-20 text-center opacity-30">
                              <BookOpen className="w-16 h-16 mx-auto mb-4" />
                              <p className="font-black">لم يتم تعيين مواد لهذا الصف بعد</p>
                          </div>
                      )}
                  </div>

                  <div className="p-6 bg-blue-50 dark:bg-blue-900/20 rounded-[2.5rem] border border-blue-100 dark:border-blue-800 flex items-start gap-4 shadow-sm">
                      <ShieldCheck className="w-6 h-6 text-blue-500 shrink-0 mt-1" />
                      <div className="text-right">
                          <h4 className="text-xs font-black text-blue-700 dark:text-blue-300 mb-1">مركز التحكم في المقررات</h4>
                          <p className="text-[10px] text-blue-600/70 dark:text-blue-400 font-bold leading-relaxed">
                              بصفتك معلماً/مشرفاً خاصاً، يمكنك رفع المحاضرات، إضافة الواجبات، ومراجعة سجل الدرجات لكل مادة على حدة من خلال أزرار الإجراءات السريعة.
                          </p>
                      </div>
                  </div>
              </div>
          )}

          {selectedSubject && (
              <div className="space-y-6 pt-6 animate-slide-up">
                  <div className="flex items-center justify-between px-2 mb-2">
                      <button 
                        onClick={() => onNavigate('upload-lecture', { subject_id: selectedSubject.id, grade_id: selectedGrade.id, school_id: selectedSchool.id })} 
                        className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 active:scale-90 transition-transform"
                      >
                          <Plus className="w-5 h-5" />
                      </button>
                      <h3 className="font-black text-sm text-gray-800 dark:text-white uppercase tracking-tighter">الدروس المرفوعة للمادة</h3>
                  </div>

                  <div className="space-y-4">
                      {lessons.length > 0 ? lessons.map(lesson => (
                          <div key={lesson.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group">
                              <div className="flex gap-2">
                                  <button onClick={() => handleDeleteLesson(lesson.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                              </div>
                              <div className="text-right flex-1 px-4">
                                  <h4 className="font-black text-xs text-gray-800 dark:text-white mb-1">{lesson.title}</h4>
                                  <p className="text-[9px] text-gray-400 font-bold truncate max-w-[150px]">{lesson.description || 'لا يوجد وصف'}</p>
                                  <div className="flex justify-end gap-2 mt-2">
                                      <span className="text-[8px] font-black bg-gray-50 dark:bg-gray-800 text-gray-400 px-2 py-0.5 rounded-lg uppercase">{lesson.type}</span>
                                      <span className="text-[8px] font-black text-primary flex items-center gap-1"><Clock className="w-2.5 h-2.5" /> {new Date(lesson.timestamp).toLocaleDateString()}</span>
                                  </div>
                              </div>
                              <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center text-primary shadow-inner">
                                  {lesson.type === 'video' ? <Video className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                              </div>
                          </div>
                      )) : (
                          <div className="py-20 text-center opacity-30">
                              <UploadCloud className="w-16 h-16 mx-auto mb-4" />
                              <p className="font-black">لم يتم رفع أي دروس لهذه المادة بعد</p>
                          </div>
                      )}
                  </div>
              </div>
          )}
      </div>

      {/* Modern Status Stepper (Teacher Edition) */}
      <div className="fixed bottom-0 left-0 right-0 p-6 pb-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-t dark:border-gray-800 z-30">
          <div className="flex items-center justify-between gap-4 max-w-xs mx-auto">
              {[
                { id: 'overview', label: 'المدارس', icon: Building2 },
                { id: 'school-details', label: 'الفصول', icon: Users },
                { id: 'grade-details', label: 'المواد', icon: BookOpen }
              ].map((s, i) => {
                  const isActive = viewMode === s.id;
                  const modes = ['overview', 'school-details', 'grade-details'];
                  const isCompleted = modes.indexOf(viewMode) > i;
                  return (
                      <div key={s.id} className="flex flex-col items-center gap-2 flex-1">
                          <div className={`h-1.5 w-full rounded-full transition-all duration-700 ${isActive || isCompleted ? (dir === 'rtl' ? 'bg-primary' : 'bg-secondary') : 'bg-gray-100 dark:bg-gray-800'}`}></div>
                          <span className={`text-[7px] font-black uppercase tracking-tighter ${isActive ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>
                              {s.label}
                          </span>
                      </div>
                  );
              })}
          </div>
      </div>
    </div>
  );
};

export default PrivateSchoolTeacherManager;
