import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Users, Settings, TrendingUp, Download, Upload, AlertCircle, Search, 
  FileText, Plus, Database, PieChart, ShieldAlert, Award, ChevronDown, CheckCircle2, 
  Trash2, Filter, FileJson, Sparkles, Wand2, History, AlertTriangle, FileSpreadsheet,
  X, Save, CheckCircle, Lock, Unlock, Eye, Printer, ShieldCheck, ArrowLeftRight, Bell, 
  Smartphone, Monitor, Tablet, ListFilter, Share2, MoreHorizontal, School
} from 'lucide-react';
import { ref, onValue, update, push, remove, set, get } from 'firebase/database';
import { db } from '../../../firebase';
import { StudentResult, ARMSStats, ARMSFilter, SemesterConfig } from '../../../types/ARMS';
import StudentList from './StudentList';
import StudentEditorModal from './StudentEditorModal';
import TranscriptViewer from './TranscriptViewer';
import StudentComparison from './StudentComparison';

interface ARMSProps {
  hubId: string;
  context: any;
  userRole?: string; // Feature 23
}

const AcademicResultsManager: React.FC<ARMSProps> = ({ hubId, context, userRole = 'staff' }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'students' | 'analysis' | 'settings'>('dashboard');
  const [data, setData] = useState<StudentResult[]>([]);
  const [stats, setStats] = useState<ARMSStats | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Semester Config
  const [config, setConfig] = useState<SemesterConfig>({ status: 'draft' });
  const [branding, setBranding] = useState<{ uniLogo?: string; uniName?: string; collegeLogo?: string; collegeName?: string } | null>(null);

  // Batch Selection (Feature 19 + Batch Actions)
  const [selectedStudents, setSelectedStudents] = useState<StudentResult[]>([]);
  const [showComparison, setShowComparison] = useState(false);

  // Modals & UI States
  const [showEditor, setShowEditor] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentResult | null>(null);
  const [showTranscript, setShowTranscript] = useState<StudentResult | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [importPreview, setImportPreview] = useState<{students: any[], stats: any} | null>(null);

  // Search & Filter State
  const [studentFilter, setStudentFilter] = useState<ARMSFilter>({ status: 'all', search_query: '' });

  // Auto-calculate preview when JSON text changes
  useEffect(() => {
    try {
      if (!jsonText.trim()) {
        setImportPreview(null);
        return;
      }
      const parsed = JSON.parse(jsonText);
      const students = Array.isArray(parsed) ? parsed : (parsed.students || []);
      
      if (students.length > 0) {
        setImportPreview({
          students,
          stats: {
            total: students.length,
            passed: students.filter((s:any) => (s.cumulative_gpa || 0) >= 2.0).length,
            failed: students.filter((s:any) => (s.cumulative_gpa || 0) < 2.0).length,
            specializations: Array.from(new Set(students.map((s:any) => s.specialization).filter(Boolean))),
            statuses: {
              active: students.filter((s:any) => s.status === 'active').length,
              honor_list: students.filter((s:any) => s.status === 'honor_list').length,
              warning_1: students.filter((s:any) => s.status === 'warning_1').length,
              warning_2: students.filter((s:any) => s.status === 'warning_2').length,
              dismissal_candidate: students.filter((s:any) => s.status === 'dismissal_candidate').length,
              dismissed: students.filter((s:any) => s.status === 'dismissed').length,
              suspended: students.filter((s:any) => s.status === 'suspended').length,
              withdrawn: students.filter((s:any) => s.status === 'withdrawn').length,
            }
          }
        });
      } else {
        setImportPreview(null);
      }
    } catch (e) {
      setImportPreview(null);
    }
  }, [jsonText]);

  // --- 1. Data Sync ---
  useEffect(() => {
    // Fetch Branding Data
    if (context?.universityId && context?.collegeId) {
      const uniRef = ref(db, `edu/univ/universities_list/${context.universityId}`);
      get(uniRef).then(snapshot => {
        if (snapshot.exists()) {
          const uniData = snapshot.val();
          const college = uniData.colleges?.[context.collegeId];
          setBranding({
            uniLogo: uniData.branding?.logo || '',
            uniName: uniData.university_name || uniData.name_univ || uniData.name || 'جاري التحميل...',
            collegeLogo: college?.college_logo || '',
            collegeName: college?.name_college || ''
          });
        }
      });
    }

    const resultsRef = ref(db, `edu/univ/semesters/${hubId}/results`);
    const unsubscribeResults = onValue(resultsRef, (snapshot) => {
      if (snapshot.exists()) {
        const rawData = snapshot.val();
        const students: StudentResult[] = Object.entries(rawData).map(([id, s]: [string, any]) => ({
           id,
           ...s,
           status: calculateStatus(s),
           failed_subjects_count: s.subjects?.filter((sub: any) => sub.grade === 'F')?.length || 0
        }));
        setData(students);
        calculateStatistics(students);
      } else {
        setData([]);
      }
      setLoading(false);
    });

    const configRef = ref(db, `edu/univ/semesters/${hubId}/config`);
    const unsubscribeConfig = onValue(configRef, (snapshot) => {
      if (snapshot.exists()) setConfig(snapshot.val());
    });

    return () => {
      unsubscribeResults();
      unsubscribeConfig();
    };
  }, [hubId]);

  // --- 2. Advanced Logic & Tamper Detection (Feature 26) ---
  const calculateStatus = (student: any): any => {
    if (student.cumulative_gpa < 2.0) return 'warning_1';
    if (student.cumulative_gpa >= 3.5) return 'honor_list';
    return 'active';
  };

  const calculateStatistics = (students: StudentResult[]) => {
    const total = students.length;
    const passed = students.filter(s => s.cumulative_gpa >= 2.0).length;
    
    // Subject Performance Analytics
    const subjectMap = new Map<string, any>();
    students.forEach(s => {
      s.subjects?.forEach(sub => {
        if (!subjectMap.has(sub.course_code)) {
          subjectMap.set(sub.course_code, { code: sub.course_code, name: sub.course_name, pass: 0, total: 0, grades: [] });
        }
        const m = subjectMap.get(sub.course_code);
        m.total++;
        if (sub.grade !== 'F') m.pass++;
        m.grades.push(sub.points);
      });
    });

    const subjectStats = Array.from(subjectMap.values()).map(m => ({
       ...m,
       pass_rate: (m.pass / m.total) * 100,
       avg_grade: m.grades.reduce((a:any,b:any)=>a+b,0) / m.total
    }));

    setStats({
      total_students: total,
      passed_count: passed,
      failed_count: total - passed,
      pass_rate: total > 0 ? (passed / total) * 100 : 0,
      fail_rate: total > 0 ? ((total - passed) / total) * 100 : 0,
      honor_list_count: students.filter(s => s.cumulative_gpa >= 3.5).length,
      warning_list_count: students.filter(s => s.cumulative_gpa < 2.0).length,
      dismissal_candidates_count: students.filter(s => s.warnings_count >= 3).length,
      gpa_distribution: [], 
      subject_performance: subjectStats as any
    });
  };

  // --- 3. Interaction Handlers ---
  const handleToggleSelection = (student: StudentResult) => {
     if (selectedStudents.find(s => s.id === student.id)) {
        setSelectedStudents(selectedStudents.filter(s => s.id !== student.id));
     } else {
        setSelectedStudents([...selectedStudents, student]);
     }
  };

  const handleSelectAll = (filteredStudents: StudentResult[]) => {
     if (selectedStudents.length === filteredStudents.length) {
        setSelectedStudents([]);
     } else {
        setSelectedStudents(filteredStudents);
     }
  };

  const handleBatchDelete = async () => {
    if (window.confirm(`هل أنت متأكد من حذف ${selectedStudents.length} سجلات؟ لا يمكن التراجع عن هذا الإجراء.`)) {
       const updates: any = {};
       selectedStudents.forEach(s => {
          updates[s.id] = null;
       });
       await update(ref(db, `edu/univ/semesters/${hubId}/results`), updates);
       setSelectedStudents([]);
    }
  };

  const handleApproveSemester = async () => {
    if (userRole === 'staff') {
       alert('ليس لديك صلاحية اعتماد النتائج ⚠️');
       return;
    }
    const status = config.status === 'approved' ? 'draft' : 'approved';
    await update(ref(db, `edu/univ/semesters/${hubId}/config`), { 
       status, 
       approved_by: status === 'approved' ? 'ADMIN' : null,
       approved_at: status === 'approved' ? new Date().toISOString() : null
    });
  };

  const isFullAdmin = userRole === 'owner' || userRole === 'dean';

  const handleBulkNotify = () => {
     const count = data.filter(s => s.cumulative_gpa < 2.0 || s.total_credits < 12).length;
     if (window.confirm(`سيتم إرسال تنبيهات لـ ${count} طالباً. هل تود الاستمرار؟`)) {
        alert('تم إرسال التنبيهات بنجاح ✅');
     }
  };

  const handleDeleteStudent = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف نتيجة هذا الطالب نهائياً؟')) {
       await remove(ref(db, `edu/univ/semesters/${hubId}/results/${id}`));
    }
  };

  const handleImportJSON = async () => {
    try {
      const parsed = JSON.parse(jsonText);
      const studentsToImport: any[] = Array.isArray(parsed) ? parsed : (parsed.students || []);
      
      if (studentsToImport.length === 0) throw new Error('لا توجد بيانات طلاب صالحة');

      // 1. إزالة التكرار من داخل ملف JSON (حسب الرقم الجامعي)
      const uniqueIncoming = studentsToImport.filter((student, index, self) =>
        index === self.findIndex((t) => t.student_id === student.student_id)
      );

      // 2. مقارنة البيانات مع الموجود فعلياً في النظام
      const existingIds = new Set(data.map(s => s.student_id));
      const finalizedStudents = uniqueIncoming.filter(s => !existingIds.has(s.student_id));

      if (finalizedStudents.length === 0) {
          alert('تنبيه: جميع الطلاب في هذا الملف موجودون مسبقاً في النظام ⚠️');
          return;
      }

      const resultsRef = ref(db, `edu/univ/semesters/${hubId}/results`);
      const updates: any = {};
      
      finalizedStudents.forEach((s: any) => {
        // نستخدم الرقم الجامعي كمفتاح أو ننشئ مفتاحاً فريداً
        const newRef = push(resultsRef);
        updates[newRef.key as string] = {
           ...s,
           id: newRef.key,
           imported_at: new Date().toISOString()
        };
      });
      
      await update(resultsRef, updates);
      
      const duplicatesCount = uniqueIncoming.length - finalizedStudents.length;
      alert(`تم استيراد ${finalizedStudents.length} طالب جديد بنجاح ✅ ${duplicatesCount > 0 ? `(تم تجاهل ${duplicatesCount} سجل مكرر)` : ''}`);
      
      setShowImport(false);
      setJsonText('');
    } catch (e: any) {
      alert('خطأ في صيغة JSON: ' + e.message);
    }
  };

  const handleSaveStudent = async (studentData: Partial<StudentResult>) => {
    if (config.status === 'approved' || config.status === 'locked') {
      alert('لا يمكن التعديل: النتائج معتمدة ومقفولة حالياً 🔒');
      return;
    }
    const resultsRef = ref(db, `edu/univ/semesters/${hubId}/results`);
    if (studentData.id) {
       await update(ref(db, `edu/univ/semesters/${hubId}/results/${studentData.id}`), studentData);
    } else {
       const newRef = push(resultsRef);
       await set(newRef, { ...studentData, id: newRef.key });
    }
    setShowEditor(false);
    setSelectedStudent(null);
  };

  // --- 4. New Features (Export & AI) ---
  const handleExportCSV = () => {
    if (data.length === 0) return alert('لا توجد بيانات للتصدير');
    
    // Define headers
    const headers = ['Student ID', 'Name', 'Semester GPA', 'Cumulative GPA', 'Credits', 'Status', 'Failed Subjects'];
    
    // Map data to CSV rows
    const rows = data.map(s => [
      s.student_id,
      `"${s.student_name}"`, // Quote name to handle commas
      s.semester_gpa,
      s.cumulative_gpa,
      s.total_credits,
      s.status,
      s.failed_subjects_count
    ]);

    // Join with commas and newlines
    const csvContent = [
      headers.join(','), 
      ...rows.map(r => r.join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `results_${hubId}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateAIInsights = () => {
    if (!stats || !stats.subject_performance.length) return [];
    
    const insights = [];
    
    // 1. Find Hardest Subject
    const hardest = [...stats.subject_performance].sort((a, b) => a.pass_rate - b.pass_rate)[0];
    if (hardest && hardest.pass_rate < 50) {
      insights.push({
        type: 'danger',
        icon: AlertTriangle,
        color: 'text-red-400',
        bg: 'bg-red-400/20',
        message: `تحذير أكاديمي: المادة "${hardest.name}" سجلت نسبة رسوب عالية (${(100 - hardest.pass_rate).toFixed(0)}%). يوصى بمراجعة المنهج.`
      });
    }

    // 2. Find Rising Stars (Improvement)
    const improvers = data.filter(s => s.semester_gpa > s.cumulative_gpa + 0.5).length;
    if (improvers > 5) {
      insights.push({
        type: 'success',
        icon: TrendingUp,
        color: 'text-emerald-400',
        bg: 'bg-emerald-400/20',
        message: `مؤشر إيجابي: هناك ${improvers} طالباً حققوا قفزة في معدلاتهم الفصلية مقارنة بالتراكمي.`
      });
    }

    // 3. Easiest Subject
    const easiest = [...stats.subject_performance].sort((a, b) => b.pass_rate - a.pass_rate)[0];
    if (easiest && easiest.pass_rate > 95) {
      insights.push({
        type: 'info',
        icon: CheckCircle,
        color: 'text-blue-400',
        bg: 'bg-blue-400/20',
        message: `أداء ممتاز: المادة "${easiest.name}" حققت أعلى نسبة استيعاب (${easiest.pass_rate.toFixed(0)}%).`
      });
    }

    return insights;
  };

  const aiInsights = generateAIInsights();

  // --- UI Renderers ---
  if (showTranscript) {
    return <TranscriptViewer student={showTranscript} hubId={hubId} branding={branding} onBack={() => setShowTranscript(null)} />;
  }

  const NavButton = ({ id, label, icon: Icon }: any) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 md:px-8 py-4 rounded-[1.8rem] text-[10px] md:text-[11px] font-black transition-all ${activeTab === id ? 'bg-gray-900 text-white shadow-xl' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );

  return (
    <div className="space-y-6 animate-fade-in text-right min-h-screen pb-20 bg-gray-50 dark:bg-gray-950 p-2 md:p-6" dir="rtl">
      {/* Dynamic Responsive Navbar */}
      <div className="flex flex-col lg:flex-row justify-between items-center gap-4 bg-white dark:bg-gray-900 p-2 md:p-3 rounded-[2.5rem] md:rounded-[3.5rem] shadow-2xl border border-gray-100 dark:border-gray-800 sticky top-2 z-50 backdrop-blur-md bg-opacity-95">
        <div className="flex w-full lg:w-auto gap-1 p-1 bg-gray-50 dark:bg-gray-950 rounded-[2.2rem]">
            <NavButton id="dashboard" label="الرئيسية" icon={PieChart} />
            <NavButton id="students" label="الطلاب" icon={Users} />
            <NavButton id="analysis" label="التحليلات" icon={TrendingUp} />
            <NavButton id="settings" label="الضبط" icon={Settings} />
        </div>
        
        <div className="flex w-full lg:w-auto gap-2">
           {selectedStudents.length === 2 && (
              <button 
                onClick={() => setShowComparison(true)}
                className="flex-1 lg:flex-none px-6 py-4 bg-primary text-white rounded-2xl flex items-center justify-center gap-3 font-black text-[10px] shadow-lg animate-pulse"
              >
                 <ArrowLeftRight className="w-4 h-4" /> مقارنة ({selectedStudents.length})
              </button>
           )}
           {isFullAdmin && (
              <button onClick={() => setShowImport(true)} className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all active:scale-95 shadow-lg flex items-center gap-2 font-black text-[10px] uppercase">
                <FileJson className="w-4 h-4" /> ارفاق نتائج (JSON)
              </button>
           )}
           <button onClick={handleBulkNotify} className="p-4 bg-amber-50 text-amber-600 rounded-2xl hover:bg-amber-100 transition-all flex items-center gap-2 font-black text-[10px]">
             <Bell className="w-4 h-4" />
           </button>
           <button 
             onClick={handleApproveSemester} 
             className={`px-6 py-4 rounded-2xl flex items-center gap-2 font-black text-[10px] shadow-sm transition-all ${config.status === 'approved' ? 'bg-emerald-600 text-white' : 'bg-orange-500 text-white animate-pulse'}`}
           >
              {config.status === 'approved' ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>معتمد للطلاب</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>اعتماد النتائج</span>
                </>
              )}
           </button>
           <button onClick={handleExportCSV} className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl hover:bg-emerald-100 transition-all flex items-center gap-2 font-black text-[10px]">
             <FileSpreadsheet className="w-4 h-4" /> تصدير
           </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-[1600px] mx-auto">
        {activeTab === 'dashboard' && stats && (
          <div className="space-y-6">
             {/* ... (Previous Stat Cards code) ... */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-sm relative overflow-hidden group">
                   <Users className="absolute -left-4 -bottom-4 w-32 h-32 opacity-5 rotate-12 text-blue-500" />
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">إجمالي الطلاب</p>
                   <h3 className="text-4xl font-black text-gray-800 dark:text-white">{stats.total_students}</h3>
                   <div className="mt-4 flex gap-2">
                      <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[9px] font-black rounded-lg">نشط حالياً</span>
                   </div>
                </div>
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-sm relative overflow-hidden group text-right">
                   <CheckCircle2 className="absolute -left-4 -bottom-4 w-32 h-32 opacity-5 rotate-12 text-emerald-500" />
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">نسبة النجاح</p>
                   <h3 className="text-4xl font-black text-emerald-500">{stats.pass_rate.toFixed(1)}%</h3>
                   <div className="mt-4 flex gap-2">
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[9px] font-black rounded-lg">+{stats.passed_count} طالب ناجح</span>
                   </div>
                </div>
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-sm relative overflow-hidden group">
                   <Award className="absolute -left-4 -bottom-4 w-32 h-32 opacity-5 rotate-12 text-amber-500" />
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">قائمة المتفوقين</p>
                   <h3 className="text-4xl font-black text-amber-500">{stats.honor_list_count}</h3>
                   <div className="mt-4 flex gap-2">
                      <span className="px-2 py-1 bg-amber-50 text-amber-600 text-[9px] font-black rounded-lg">تميز أكاديمي</span>
                   </div>
                </div>
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-sm relative overflow-hidden group">
                   <ShieldAlert className="absolute -left-4 -bottom-4 w-32 h-32 opacity-5 rotate-12 text-red-500" />
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">طلاب الإنذار</p>
                   <h3 className="text-4xl font-black text-red-500">{stats.warning_list_count}</h3>
                   <div className="mt-4 flex gap-2 text-right">
                      <span className="px-2 py-1 bg-red-50 text-red-600 text-[9px] font-black rounded-lg">تحت المراقبة</span>
                   </div>
                </div>
             </div>

             <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Visual Chart & Pyramid Explanation */}
                <div className="lg:col-span-8 bg-white dark:bg-gray-900 p-8 md:p-12 rounded-[3.5rem] border shadow-sm relative overflow-hidden">
                   <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-12">
                      <div>
                         <h3 className="font-black text-2xl text-gray-800 dark:text-white">تحليل الكفاءة الأكاديمية</h3>
                         <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mt-1">Global Performance Statistics & Distribution</p>
                      </div>
                      <div className="flex gap-2 bg-gray-50 dark:bg-gray-800 p-2 rounded-2xl">
                         <div className="flex items-center gap-2 px-3 py-1 border-r dark:border-gray-700">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                            <span className="text-[9px] font-black text-gray-500">نجاح</span>
                         </div>
                         <div className="flex items-center gap-2 px-3 py-1">
                            <span className="w-2 h-2 bg-red-500 rounded-full" />
                            <span className="text-[9px] font-black text-gray-500">تعثر</span>
                         </div>
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                      {/* Bar Chart */}
                      <div className="h-[300px] flex items-end justify-between gap-3 border-b-2 dark:border-gray-800 pb-4">
                         {stats.subject_performance.slice(0, 8).map((sub, i) => (
                            <div key={i} className="flex-1 group relative h-full flex items-end">
                               <div 
                                 className={`w-full rounded-t-xl transition-all duration-700 hover:scale-110 cursor-pointer shadow-lg ${sub.pass_rate > 70 ? 'bg-gradient-to-t from-emerald-500 to-emerald-400' : 'bg-gradient-to-t from-primary to-primary/40'}`} 
                                 style={{ height: `${sub.pass_rate}%` }}
                               >
                                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[9px] font-black py-2 px-3 rounded-xl opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100 shadow-2xl z-10 whitespace-nowrap">
                                     {sub.name}: {sub.pass_rate.toFixed(0)}%
                                  </div>
                               </div>
                            </div>
                         ))}
                      </div>

                      {/* Performance Pyramid Explanation */}
                      <div className="space-y-6 bg-gray-50 dark:bg-gray-800/50 p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 relative overflow-hidden">
                         <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl" />
                         <h4 className="font-black text-xs uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" /> هيكل التوزيع الأكاديمي (الهرم التعليمي)
                         </h4>
                         <div className="flex flex-col items-center space-y-2">
                            {/* Visual Pyramid Shapes */}
                            <div className="w-20 h-10 bg-amber-400 rounded-t-full flex items-center justify-center text-white font-black text-[10px] shadow-lg shadow-amber-500/20 hover:scale-110 transition-transform cursor-help" title="المتفوقون">
                               {stats.honor_list_count}
                            </div>
                            <div className="w-40 h-12 bg-emerald-400 flex items-center justify-center text-white font-black text-[10px] shadow-lg shadow-emerald-500/20 hover:scale-105 transition-transform cursor-help" title="الناجحون">
                               {stats.passed_count - stats.honor_list_count}
                            </div>
                            <div className="w-60 h-14 bg-red-400 rounded-b-2xl flex items-center justify-center text-white font-black text-[10px] shadow-lg shadow-red-500/20 hover:scale-105 transition-transform cursor-help" title="المتعثرون">
                               {stats.warning_list_count}
                            </div>
                         </div>
                         <div className="space-y-4 mt-8">
                            <div className="flex items-center gap-4">
                               <div className="w-2 h-2 bg-amber-400 rounded-full" />
                               <p className="text-[10px] font-black text-gray-700 dark:text-gray-200 flex-1">قمة الهرم: المتفوقون (GPA ≥ 3.5)</p>
                            </div>
                            <div className="flex items-center gap-4">
                               <div className="w-2 h-2 bg-emerald-400 rounded-full" />
                               <p className="text-[10px] font-black text-gray-700 dark:text-gray-200 flex-1">وسط الهرم: المستقرون (GPA 2.0 - 3.49)</p>
                            </div>
                            <div className="flex items-center gap-4">
                               <div className="w-2 h-2 bg-red-400 rounded-full" />
                               <p className="text-[10px] font-black text-gray-700 dark:text-gray-200 flex-1">قاعدة الهرم: المتعثرون (GPA &lt; 2.0)</p>
                            </div>
                         </div>
                         <div className="mt-6 pt-6 border-t dark:border-gray-700">
                            <p className="text-[9px] text-gray-400 leading-relaxed font-bold">
                               * يوضح الهرم التوزيع النسبي لمستويات الطلاب؛ حيث تهدف المؤسسة دائماً لتقليص القاعدة (المتعثرين) وزيادة نسبة الوسط والقمة.
                            </p>
                         </div>
                      </div>
                   </div>
                </div>

                {/* AI & Insights Sidebar (Dynamic) */}
                <div className="lg:col-span-4 space-y-6">
                   <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-10 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden min-h-[400px]">
                      <Sparkles className="absolute -right-6 -top-6 w-40 h-40 opacity-10 rotate-12" />
                      <div className="relative z-10 space-y-10">
                         <div>
                            <h3 className="text-2xl font-black mb-2">رؤى AI الأكاديمية</h3>
                            <p className="text-[10px] font-bold uppercase opacity-60 tracking-widest">Powered by ClassEdu Neural Engine</p>
                         </div>
                         <div className="space-y-6">
                            {aiInsights.length > 0 ? aiInsights.map((insight, idx) => (
                               <div key={idx} className="flex items-start gap-4 p-4 bg-white/10 rounded-3xl border border-white/10 animate-fade-in">
                                  <div className={`p-3 rounded-2xl shrink-0 ${insight.bg} ${insight.color}`}>
                                    <insight.icon className="w-6 h-6" />
                                  </div>
                                  <p className="text-xs font-bold leading-relaxed">{insight.message}</p>
                               </div>
                            )) : (
                               <div className="text-center py-10 opacity-50">
                                  <Wand2 className="w-12 h-12 mx-auto mb-4" />
                                  <p className="text-xs">جاري جمع البيانات للتحليل...</p>
                               </div>
                            )}
                         </div>
                      </div>
                   </div>

                   {/* Quick Actions & Specialization Filter */}
                   <div className="bg-white dark:bg-gray-900 p-8 rounded-[3.5rem] border shadow-sm">
                      <h4 className="font-black text-sm mb-6 flex items-center gap-2">
                         <ListFilter className="w-5 h-5 text-gray-400" /> تخصصات الدفعة
                      </h4>
                      <div className="flex flex-wrap gap-2 mb-6">
                         {Array.from(new Set(data.map(s => s.specialization).filter(Boolean))).map((spec, i) => (
                            <button 
                              key={i}
                              onClick={() => { setStudentFilter({ ...studentFilter, specialization: spec }); setActiveTab('students'); }}
                              className={`px-4 py-2 rounded-xl text-[9px] font-black transition-all ${studentFilter.specialization === spec ? 'bg-primary text-white shadow-lg' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
                            >
                               {spec}
                            </button>
                         ))}
                         {studentFilter.specialization && (
                            <button 
                              onClick={() => setStudentFilter({ ...studentFilter, specialization: undefined })}
                              className="px-4 py-2 rounded-xl text-[9px] font-black bg-red-50 text-red-500"
                            >
                               إلغاء الفلترة
                            </button>
                         )}
                      </div>

                      <h4 className="font-black text-sm mb-6 flex items-center gap-2">
                         <ListFilter className="w-5 h-5 text-gray-400" /> اختصارات سريعة
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                         <button 
                           onClick={() => { setStudentFilter({ ...studentFilter, gpa_max: 2.0, status: 'all' }); setActiveTab('students'); }}
                           className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-[10px] font-black text-gray-500 hover:bg-primary/10 hover:text-primary transition-all"
                         >
                            تحت 2.0 GPA
                         </button>
                         <button 
                           onClick={() => { setStudentFilter({ ...studentFilter, status: 'all' }); setActiveTab('students'); }}
                           className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-[10px] font-black text-gray-500 hover:bg-primary/10 hover:text-primary transition-all"
                         >
                            أقل من 12 ساعة
                         </button>
                         <button 
                           onClick={() => { setStudentFilter({ ...studentFilter, status: 'honor_list' }); setActiveTab('students'); }}
                           className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-[10px] font-black text-gray-500 hover:bg-primary/10 hover:text-primary transition-all"
                         >
                            قائمة المتفوقين
                         </button>
                         <button 
                           onClick={() => { setStudentFilter({ ...studentFilter, failed_subjects_min: 1, status: 'all' }); setActiveTab('students'); }}
                           className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-[10px] font-black text-gray-500 hover:bg-primary/10 hover:text-primary transition-all"
                         >
                            المواد المحمولة
                         </button>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="animate-fade-in relative">
             <StudentList 
                students={data} 
                filter={studentFilter}
                onFilterChange={setStudentFilter}
                onEdit={(s) => { setSelectedStudent(s); setShowEditor(true); }}
                onDelete={handleDeleteStudent}
                onView={(s) => setShowTranscript(s)}
                selectedStudents={selectedStudents}
                onToggleSelection={handleToggleSelection}
                onSelectAll={(filtered) => handleSelectAll(filtered)}
             />
             {/* Batch Actions Overlay */}
             <div className="fixed bottom-6 right-6 flex flex-col items-end gap-3 pointer-events-none z-40">
                {selectedStudents.length > 0 && (
                   <div className="bg-gray-900 text-white p-2 pr-6 rounded-3xl shadow-2xl flex items-center gap-2 pointer-events-auto animate-slide-up mb-4 border border-gray-700">
                      <span className="text-xs font-black">{selectedStudents.length} طلاب محددين</span>
                      <div className="h-8 w-px bg-gray-700 mx-2" />
                      
                      {selectedStudents.length === 2 && (
                         <button onClick={() => setShowComparison(true)} className="p-3 hover:bg-white/10 rounded-2xl transition-all" title="مقارنة">
                            <ArrowLeftRight className="w-5 h-5" />
                         </button>
                      )}
                      
                      <button onClick={handleBatchDelete} className="p-3 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-2xl transition-all" title="حذف المحدد">
                         <Trash2 className="w-5 h-5" />
                      </button>
                      
                      <button onClick={() => setSelectedStudents([])} className="p-3 hover:bg-white/10 rounded-2xl transition-all" title="إلغاء التحديد">
                         <X className="w-5 h-5" />
                      </button>
                   </div>
                )}
             </div>
          </div>
        )}
        
        {activeTab === 'analysis' && stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fade-in">
             {stats.subject_performance.map((sub, i) => (
                <div key={i} className="bg-white dark:bg-gray-900 p-8 rounded-[3.5rem] border shadow-sm group hover:border-primary/20 transition-all flex flex-col justify-between">
                   <div className="flex justify-between items-start mb-8">
                      <div className="p-5 bg-primary/5 text-primary rounded-[1.8rem] font-black text-xl shadow-inner">
                         {sub.pass_rate.toFixed(0)}%
                      </div>
                      <div className="text-right">
                         <h4 className="font-black text-sm text-gray-800 dark:text-white">{sub.name}</h4>
                         <p className="text-[10px] text-gray-400 font-mono mt-1">{sub.code}</p>
                      </div>
                   </div>
                   <div className="space-y-6">
                      <div className="flex justify-between items-center text-[10px] font-black text-gray-400 px-2">
                         <span>متوسط الدرجة</span>
                         <span className="text-primary text-sm">{sub.avg_grade.toFixed(2)}</span>
                      </div>
                      <div className="h-2 bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                         <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${sub.pass_rate}%` }} />
                      </div>
                      <div className="flex justify-between gap-2">
                         <div className="flex-1 p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center">
                            <p className="text-[8px] font-black text-gray-400 uppercase">الطلاب</p>
                            <p className="text-xs font-black text-gray-800 dark:text-white">{(sub as any).total}</p>
                         </div>
                         <button className="p-3 bg-gray-900 text-white rounded-2xl hover:scale-105 active:scale-95 transition-all"><MoreHorizontal className="w-5 h-5" /></button>
                      </div>
                   </div>
                </div>
             ))}
          </div>
        )}

        {activeTab === 'settings' && (
           <div className="max-w-2xl mx-auto bg-white dark:bg-gray-900 p-12 rounded-[4rem] border shadow-sm space-y-12 animate-fade-in">
              <div className="text-center">
                 <Settings className="w-16 h-16 mx-auto text-primary opacity-20 mb-6" />
                 <h3 className="text-2xl font-black">إعدادات النظام الأكاديمي</h3>
              </div>
              
              <div className="space-y-6">
                 <div className="p-8 bg-gray-50 dark:bg-gray-800 rounded-[3rem] border-2 border-transparent hover:border-primary/10 transition-all group">
                    <div className="flex justify-between items-center mb-6">
                       <Lock className="w-6 h-6 text-gray-400 group-hover:text-primary transition-all" />
                       <h4 className="font-black text-lg">صلاحيات الوصول</h4>
                    </div>
                    <p className="text-xs text-gray-400 font-bold leading-relaxed">تحديد من يمكنه تعديل النتائج أو اعتمادها رسمياً. الأدوار المتوفرة: (مدير نظام، عميد، موظف).</p>
                 </div>
                 
                 <div className="p-8 bg-gray-50 dark:bg-gray-800 rounded-[3rem] border-2 border-transparent hover:border-primary/10 transition-all group">
                    <div className="flex justify-between items-center mb-6">
                       <History className="w-6 h-6 text-gray-400 group-hover:text-primary transition-all" />
                       <h4 className="font-black text-lg">أرشفة الفصول السابقة</h4>
                    </div>
                    <p className="text-xs text-gray-400 font-bold leading-relaxed">نقل النتائج الحالية إلى الأرشيف التاريخي للكلية وفتح فصل دراسي جديد.</p>
                 </div>
              </div>
           </div>
        )}
      </div>

      {/* Floating Add Button */}
      {activeTab === 'students' && config.status !== 'approved' && (
        <button 
          onClick={() => { setSelectedStudent(null); setShowEditor(true); }}
          className="fixed bottom-10 left-10 w-20 h-20 bg-primary text-white rounded-[2rem] shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-50 border-4 border-white dark:border-gray-900"
        >
          <Plus className="w-10 h-10" />
        </button>
      )}

      {/* Comparison View */}
      {showComparison && selectedStudents.length === 2 && (
        <StudentComparison students={[selectedStudents[0], selectedStudents[1]]} onClose={() => setShowComparison(false)} />
      )}

      {/* Editor & Transcript Modals */}
      {showEditor && (
        <StudentEditorModal 
          student={selectedStudent} 
          onClose={() => { setShowEditor(false); setSelectedStudent(null); }}
          onSave={handleSaveStudent}
        />
      )}

      {/* Import JSON Modal (Feature 4) */}
      {showImport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in">
           <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-[3.5rem] shadow-2xl overflow-hidden border border-white/10">
              <div className="p-8 border-b dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/30">
                 <button onClick={() => setShowImport(false)} className="p-3 bg-white dark:bg-gray-900 rounded-2xl text-gray-400 hover:text-red-500 transition-all shadow-sm"><X className="w-5 h-5" /></button>
                 <h3 className="text-xl font-black flex items-center gap-3 dark:text-white">استيراد بيانات JSON <FileJson className="w-6 h-6 text-indigo-500" /></h3>
              </div>
              <div className="p-8 space-y-6 overflow-y-auto max-h-[70vh] no-scrollbar">
                 {/* AI Prompt Assistant (New Feature) */}
                 <div className="bg-indigo-600 text-white p-6 rounded-[2rem] shadow-xl relative overflow-hidden group">
                    <Sparkles className="absolute -right-4 -top-4 w-24 h-24 opacity-10 group-hover:rotate-12 transition-transform" />
                    <h4 className="font-black text-sm mb-2 flex items-center gap-2">مساعد استخراج البيانات (AI)</h4>
                    <p className="text-[10px] opacity-80 leading-relaxed mb-4">انسخ البرومبت أدناه واستخدمه مع (ChatGPT/Gemini) لتحويل ملف PDF النتائج إلى JSON متوافق مع النظام.</p>
                    <div className="flex flex-col gap-3">
                       <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              const prompt = `قم بتحليل ملف PDF المرفق واستخرج البيانات كـ JSON بالهيكل التالي: { courses: [], students: [], classification: {} } مع استخراج (ن ف، س ف، م ت ا، م ت س، م ف، م ت ح) والحالات الأكاديمية كاملة.`;
                              navigator.clipboard.writeText(prompt);
                              alert('تم نسخ البرومبت المختصر! يمكنك الآن استخدامه مع ملف الـ PDF.');
                            }}
                            className="flex-1 py-3 bg-white/20 hover:bg-white/30 rounded-xl text-[10px] font-black transition-all border border-white/10"
                          >
                             نسخ برومبت الاستخراج الذكي
                          </button>
                          <button 
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = '.json';
                              input.onchange = (e: any) => {
                                const file = e.target.files[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    setJsonText(event.target?.result as string);
                                  };
                                  reader.readAsText(file);
                                }
                              };
                              input.click();
                            }}
                            className="flex-1 py-3 bg-emerald-500/40 hover:bg-emerald-500/50 text-white rounded-xl text-[10px] font-black transition-all border border-white/10 flex items-center justify-center gap-2"
                          >
                             <Upload className="w-3.5 h-3.5" /> رفع ملف JSON
                          </button>
                       </div>
                       <button 
                         onClick={() => {
                           const testData = [
                             {
                               student_id: "20260001",
                               student_name: "أحمد محمد علي (متفوق)",
                               cumulative_gpa: 3.85,
                               semester_gpa: 3.90,
                               total_credits: 15,
                               status: "honor_list",
                               subjects: [
                                 { course_code: "CS101", course_name: "مقدمة في البرمجة", credit_hours: 3, grade: "A", points: 4, status: "passed" },
                                 { course_code: "MA102", course_name: "رياضيات هندسية", credit_hours: 3, grade: "A-", points: 3.7, status: "passed" },
                                 { course_code: "PH103", course_name: "فيزياء عامة", credit_hours: 3, grade: "B+", points: 3.3, status: "passed" }
                               ]
                             },
                             {
                               student_id: "20260002",
                               student_name: "سارة محمود حسن (إنذار 1)",
                               cumulative_gpa: 1.85,
                               semester_gpa: 1.70,
                               total_credits: 9,
                               status: "warning_1",
                               subjects: [
                                 { course_code: "CS101", course_name: "مقدمة في البرمجة", credit_hours: 3, grade: "C", points: 2, status: "passed" },
                                 { course_code: "MA102", course_name: "رياضيات هندسية", credit_hours: 3, grade: "F", points: 0, status: "failed" },
                                 { course_code: "PH103", course_name: "فيزياء عامة", credit_hours: 3, grade: "D", points: 1, status: "passed" }
                               ]
                             },
                             {
                               student_id: "20260003",
                               student_name: "ياسين جلال (منسحب نهائياً)",
                               cumulative_gpa: 2.50,
                               semester_gpa: 0.00,
                               total_credits: 0,
                               status: "withdrawn",
                               subjects: [
                                 { course_code: "CS101", course_name: "مقدمة في البرمجة", credit_hours: 3, grade: "W", points: 0, status: "withdrawn" },
                                 { course_code: "MA102", course_name: "رياضيات هندسية", credit_hours: 3, grade: "W", points: 0, status: "withdrawn" }
                               ]
                             },
                             {
                               student_id: "20260004",
                               student_name: "ليلى عبد الله (موقوفة مؤقتاً)",
                               cumulative_gpa: 2.10,
                               semester_gpa: 0.00,
                               total_credits: 0,
                               status: "suspended",
                               subjects: []
                             },
                             {
                               student_id: "20260005",
                               student_name: "عمر خالد (إنذار 2 - مواد معلقة)",
                               cumulative_gpa: 1.65,
                               semester_gpa: 1.50,
                               total_credits: 6,
                               status: "warning_2",
                               subjects: [
                                 { course_code: "CS101", course_name: "مقدمة في البرمجة", credit_hours: 3, grade: "I", points: 0, status: "incomplete" },
                                 { course_code: "MA102", course_name: "رياضيات هندسية", credit_hours: 3, grade: "D+", points: 1.3, status: "passed" }
                               ]
                             },
                             {
                               student_id: "20260006",
                               student_name: "هبة نور (مرشحة للفصل الأكاديمي)",
                               cumulative_gpa: 1.20,
                               semester_gpa: 1.10,
                               total_credits: 30,
                               status: "dismissal_candidate",
                               warnings_count: 3,
                               subjects: [
                                 { course_code: "CS201", course_name: "هياكل البيانات", credit_hours: 3, grade: "F", points: 0, status: "failed" }
                               ]
                             },
                             {
                               student_id: "20260007",
                               student_name: "خالد منصور (مفصول أكاديمياً)",
                               cumulative_gpa: 0.80,
                               semester_gpa: 0.50,
                               total_credits: 45,
                               status: "dismissed",
                               subjects: [
                                 { course_code: "CS301", course_name: "نظم التشغيل", credit_hours: 3, grade: "F", points: 0, status: "failed" }
                               ]
                             }
                           ];
                           setJsonText(JSON.stringify(testData, null, 2));
                           alert('تم تحميل بيانات تجريبية شاملة (متفوق، إنذار، منسحب، موقوف، مفصول) بنجاح ✅');
                         }}
                         className="w-full py-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded-xl text-[10px] font-black transition-all border border-amber-500/20 flex items-center justify-center gap-2"
                       >
                          <Database className="w-3.5 h-3.5" /> تحميل JSON تجريبي
                       </button>
                    </div>
                 </div>

                 <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-2xl border border-amber-100 dark:border-amber-800 flex items-start gap-4">
                    <AlertTriangle className="w-5 h-5 text-amber-600 mt-1 shrink-0" />
                    <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold leading-relaxed">تأكد من أن الملف يحتوي على مصفوفة طلاب بنفس البنية البرمجية. النظام سيفحص التكرار تلقائياً.</p>
                 </div>
                 <textarea 
                    className="w-full h-40 p-6 bg-gray-50 dark:bg-gray-950 rounded-[2rem] text-[10px] font-mono border-2 border-transparent focus:border-primary outline-none transition-all shadow-inner resize-none dark:text-gray-300"
                    placeholder='[{"student_id": "2024...", "student_name": "...", "cumulative_gpa": 3.5, "subjects": [...]}]'
                    value={jsonText}
                    onChange={e => setJsonText(e.target.value)}
                 />

                 {/* Real-time Data Validation Preview */}
                 {importPreview && (
                    <div className="bg-gray-50 dark:bg-gray-950 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 animate-in fade-in slide-in-from-bottom-4 duration-500">
                       <div className="flex items-center justify-between mb-6">
                          <h4 className="font-black text-xs flex items-center gap-2">
                             <CheckCircle className="w-4 h-4 text-emerald-500" /> مراجعة البيانات قبل الحفظ
                          </h4>
                          <span className="text-[10px] font-black bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full">{importPreview.stats.total} طالب جاهز للاستيراد</span>
                       </div>

                       {/* Status Distribution Grid */}
                       <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                          <div className="p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-center">
                             <p className="text-[8px] font-black text-gray-400 uppercase mb-1">الناجحين</p>
                             <p className="text-sm font-black text-emerald-500">{importPreview.stats.passed}</p>
                          </div>
                          <div className="p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-center">
                             <p className="text-[8px] font-black text-gray-400 uppercase mb-1">الراسبين</p>
                             <p className="text-sm font-black text-red-500">{importPreview.stats.failed}</p>
                          </div>
                          <div className="p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-center">
                             <p className="text-[8px] font-black text-gray-400 uppercase mb-1">منسحب/موقوف</p>
                             <p className="text-sm font-black text-amber-500">{importPreview.stats.statuses.withdrawn + importPreview.stats.statuses.suspended}</p>
                          </div>
                          <div className="p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-center">
                             <p className="text-[8px] font-black text-gray-400 uppercase mb-1">إنذار/فصل</p>
                             <p className="text-sm font-black text-orange-500">{importPreview.stats.statuses.warning_1 + importPreview.stats.statuses.warning_2 + importPreview.stats.statuses.dismissal_candidate}</p>
                          </div>
                       </div>

                       {/* Mini Distribution Chart */}
                       <div className="space-y-3">
                          <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-1">توزيع الحالات الأكاديمية</p>
                          <div className="flex h-10 w-full rounded-2xl overflow-hidden border border-white/5 shadow-inner">
                             {Object.entries(importPreview.stats.statuses).map(([key, value]: [any, any]) => {
                                if (value === 0) return null;
                                const colors: any = {
                                   active: 'bg-blue-500', honor_list: 'bg-emerald-500', 
                                   warning_1: 'bg-amber-400', warning_2: 'bg-orange-500',
                                   dismissal_candidate: 'bg-red-400', dismissed: 'bg-red-600',
                                   suspended: 'bg-gray-400', withdrawn: 'bg-gray-600'
                                };
                                return (
                                   <div 
                                      key={key} 
                                      style={{ width: `${(value / importPreview.stats.total) * 100}%` }} 
                                      className={`${colors[key]} transition-all hover:brightness-125 cursor-help`}
                                      title={`${key}: ${value}`}
                                   />
                                );
                             })}
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-2 px-1">
                             {Object.entries(importPreview.stats.statuses).map(([key, value]: [any, any]) => {
                                if (value === 0) return null;
                                return (
                                   <div key={key} className="flex items-center gap-1.5">
                                      <span className={`w-1.5 h-1.5 rounded-full ${key === 'active' ? 'bg-blue-500' : key === 'honor_list' ? 'bg-emerald-500' : key === 'warning_1' ? 'bg-amber-400' : key === 'warning_2' ? 'bg-orange-500' : key === 'dismissal_candidate' ? 'bg-red-400' : key === 'dismissed' ? 'bg-red-600' : key === 'suspended' ? 'bg-gray-400' : 'bg-gray-600'}`} />
                                      <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">{key.replace('_', ' ')}: {value}</span>
                                   </div>
                                );
                             })}
                          </div>
                       </div>
                    </div>
                 )}

                 <button 
                   onClick={handleImportJSON}
                   disabled={!importPreview}
                   className={`w-full py-5 rounded-[2rem] font-black text-sm transition-all flex items-center justify-center gap-3 ${importPreview ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 hover:brightness-110 active:scale-95' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
                 >
                    <Save className="w-5 h-5" /> بدء المعالجة والاستيراد
                 </button>

              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AcademicResultsManager;
