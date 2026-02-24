import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, Building2, Users, Plus, Search, Edit3, Trash2, 
  Save, X, GraduationCap, School, Loader2, ArrowLeft,
  Calendar, CreditCard, ShieldCheck, Briefcase, BookOpen, 
  Settings, Award, Bus, BarChart3, FileText, Star, 
  FileCheck, ChevronLeft, Video, CheckCircle, XCircle, 
  Layout, Image as ImageIcon, Clock, MoreVertical, 
  PlusCircle, RefreshCw, Smartphone
} from 'lucide-react';
import { ref, onValue, set, remove, update, push, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface PrivateSchoolDashboardProps {
  onBack: () => void;
  userData?: any;
}

const PrivateSchoolDashboard: React.FC<PrivateSchoolDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  
  // --- States: Core ---
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('');
  
  // --- States: Data ---
  const [students, setStudents] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [curriculum, setCurriculum] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [transport, setTransport] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any>({});
  
  // --- States: UI ---
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('students');
  
  // --- States: Modal ---
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});

  // --- Memoized Derived Data ---
  const currentSchool = useMemo(() => schools.find(s => s.id === selectedSchoolId), [schools, selectedSchoolId]);
  const stages = useMemo(() => currentSchool?.stages ? Object.values(currentSchool.stages) : [], [currentSchool]);

  // --- Initial Data Fetch (Schools) ---
  useEffect(() => {
    setLoading(true);
    const unsub = onValue(ref(db, 'priv_sch/list'), (snap) => {
      if (snap.exists()) {
        const list = Object.values(snap.val());
        setSchools(list);
        if (!selectedSchoolId) {
          setSelectedSchoolId(userData?.private_school_data?.school_id || (list[0] as any).id);
        }
      } else {
        setSchools([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [userData]);

  // --- Secondary Data Fetch (School Details) ---
  useEffect(() => {
    if (!selectedSchoolId) return;
    const unsub = onValue(ref(db, `priv_sch/data/${selectedSchoolId}`), (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setStudents(data.students ? Object.values(data.students) : []);
        setStaff(data.staff ? Object.values(data.staff) : []);
        setCurriculum(data.curriculum ? Object.values(data.curriculum) : []);
        setAnnouncements(data.announcements ? Object.values(data.announcements) : []);
        setExams(data.exams ? Object.values(data.exams) : []);
        setLiveSessions(data.live_sessions ? Object.values(data.live_sessions) : []);
        setTransport(data.transport ? Object.values(data.transport) : []);
        setSchedule(data.schedule || {});
      } else {
        // Reset if no data
        setStudents([]); setStaff([]); setCurriculum([]); setAnnouncements([]);
        setExams([]); setLiveSessions([]); setTransport([]); setSchedule({});
      }
    });
    return () => unsub();
  }, [selectedSchoolId]);

  // --- Helpers ---
  const getStats = () => {
    const totalFees = students.reduce((acc, s) => acc + (Number(s.financials?.total_fees) || 0), 0);
    const totalPaid = students.reduce((acc, s) => acc + (Number(s.financials?.paid) || 0), 0);
    return {
      studentCount: students.length,
      staffCount: staff.length,
      revenue: totalPaid,
      pending: totalFees - totalPaid
    };
  };
  const stats = getStats();

  const handleInputChange = (field: string, value: any) => {
    setModalData((prev: any) => ({ ...prev, [field]: value }));
  };

  const getGradeName = (gradeId: string) => {
    for (const stage of stages as any[]) {
      if (stage.grades && stage.grades[gradeId]) {
        return `${stage.label} - ${stage.grades[gradeId].name}`;
      }
    }
    return gradeId;
  };

  // --- Core CRUD Actions ---
  const handleSave = async (path: string, customId?: string) => {
    setActionLoading(true);
    try {
      const id = customId || modalData.id || modalData.uid || push(ref(db)).key;
      const finalData = { ...modalData, id: id, uid: id, updated_at: Date.now() };
      
      const updates: any = {};
      // 1. Save to School Data
      updates[`priv_sch/data/${selectedSchoolId}/${path}/${id}`] = finalData;
      
      // 2. Link Profiles for Students & Staff
      if (path === 'students' || path === 'staff') {
        const isStaff = path === 'staff';
        const accountType = isStaff ? (modalData.role === 'admin' ? 'admin' : 'tetcher') : 'student';
        updates[`users/profiles/${id}`] = {
          user_id: id,
          display_name: modalData.name,
          username: modalData.academic_id || modalData.email?.split('@')[0] || id,
          account_type: 'private_school',
          is_type: accountType,
          private_school_data: {
            school_id: selectedSchoolId,
            stage_id: modalData.stage_id || '',
            grade_id: modalData.grade_id || '',
            role: modalData.role || 'student'
          },
          user_photo: modalData.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
          registration_timestamp: Date.now().toString(),
          is_user_ban: "false"
        };
      }

      await update(ref(db), updates);
      setShowModal(false);
      setModalData({});
      alert("تم الحفظ بنجاح ✨");
    } catch (error) {
      alert("حدث خطأ أثناء الحفظ. تأكد من اتصالك بالإنترنت.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (path: string, id: string) => {
    if (confirm('هل أنت متأكد من الحذف النهائي؟ لا يمكن التراجع عن هذه العملية.')) {
      try {
        const updates: any = {};
        updates[`priv_sch/data/${selectedSchoolId}/${path}/${id}`] = null;
        if (path === 'students' || path === 'staff') {
          updates[`users/profiles/${id}`] = null;
        }
        await update(ref(db), updates);
      } catch (error) {
        alert("حدث خطأ أثناء الحذف.");
      }
    }
  };

  const handleFinanceUpdate = async () => {
    setActionLoading(true);
    try {
      const remaining = (Number(modalData.financials?.total_fees) || 0) - (Number(modalData.financials?.paid) || 0);
      await update(ref(db, `priv_sch/data/${selectedSchoolId}/students/${modalData.uid}/financials`), {
        total_fees: Number(modalData.financials?.total_fees) || 0,
        paid: Number(modalData.financials?.paid) || 0,
        remaining: remaining
      });
      setShowModal(false);
      alert('تم تحديث البيانات المالية 💰');
    } catch (e) {
      alert('خطأ في التحديث');
    } finally {
      setActionLoading(false);
    }
  };

  // --- UI Components ---
  const TabButton = ({ id, label, icon: Icon }: { id: string, label: string, icon: any }) => (
    <button 
      onClick={() => { setActiveTab(id); setSearchQuery(''); }}
      className={`flex-1 min-w-[85px] py-3.5 rounded-[1.2rem] flex flex-col items-center gap-1.5 transition-all duration-300 ${
        activeTab === id 
        ? 'bg-primary text-white shadow-xl shadow-primary/30 scale-105 transform origin-bottom' 
        : 'text-gray-400 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
      }`}
    >
      <Icon className={`w-5 h-5 ${activeTab === id ? 'animate-bounce-slight' : ''}`} />
      <span className="text-[10px] font-black">{label}</span>
    </button>
  );

  const renderContent = () => {
    const q = searchQuery.toLowerCase();

    if (activeTab === 'students') {
      const filtered = students.filter(s => s.name?.toLowerCase().includes(q) || s.academic_id?.toString().includes(q));
      return (
        <div className="space-y-4 animate-fade-in pb-32">
          {filtered.map(student => (
            <div key={student.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm group hover:border-primary/30 transition-all">
              <div className="flex gap-2">
                <button onClick={() => { setModalData(student); setModalType('edit_student'); setShowModal(true); }} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all"><Edit3 className="w-4 h-4" /></button>
                <button onClick={() => handleDelete('students', student.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div className="text-right flex-1 px-4">
                <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{student.name}</h4>
                <p className="text-[10px] text-gray-400 font-bold mb-2">ID: {student.academic_id} • {getGradeName(student.grade_id)}</p>
                <div className="flex justify-end gap-1.5">
                   <button onClick={() => { setModalData(student); setModalType('finance'); setShowModal(true); }} className="text-[9px] font-black bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 px-3 py-1 rounded-lg uppercase tracking-wider">المالية</button>
                   <span className={`text-[9px] font-black px-3 py-1 rounded-lg uppercase tracking-wider ${student.status === 'active' ? 'bg-primary/10 text-primary' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'}`}>{student.status || 'Active'}</span>
                </div>
              </div>
              <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 p-0.5">
                <img src={student.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.id}`} className="w-full h-full object-cover rounded-[0.9rem]" />
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="text-center py-20 text-gray-400"><Users className="w-16 h-16 mx-auto mb-4 opacity-20" /><p className="font-black">لا يوجد طلاب</p></div>}
        </div>
      );
    }

    if (activeTab === 'staff') {
      const filtered = staff.filter(s => s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q));
      return (
        <div className="space-y-4 animate-fade-in pb-32">
          {filtered.map(member => (
            <div key={member.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm group hover:border-primary/30 transition-all">
              <div className="flex gap-2">
                <button onClick={() => { setModalData(member); setModalType('edit_staff'); setShowModal(true); }} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all"><Edit3 className="w-4 h-4" /></button>
                <button onClick={() => handleDelete('staff', member.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div className="text-right flex-1 px-4">
                <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{member.name}</h4>
                <p className="text-[10px] text-gray-400 font-bold mb-2">{member.email}</p>
                <div className="flex justify-end gap-1.5">
                   <span className="text-[9px] font-black bg-purple-50 dark:bg-purple-900/20 text-purple-600 px-3 py-1 rounded-lg uppercase tracking-wider">{member.role === 'admin' ? 'إداري' : 'معلم'}</span>
                   {member.subject && <span className="text-[9px] font-black bg-gray-100 dark:bg-gray-800 text-gray-500 px-3 py-1 rounded-lg">{member.subject}</span>}
                </div>
              </div>
              <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 p-0.5">
                <img src={member.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.id}`} className="w-full h-full object-cover rounded-[0.9rem]" />
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="text-center py-20 text-gray-400"><Briefcase className="w-16 h-16 mx-auto mb-4 opacity-20" /><p className="font-black">لا يوجد كادر مسجل</p></div>}
        </div>
      );
    }

    if (activeTab === 'curriculum') {
      const filtered = curriculum.filter(c => c.name?.toLowerCase().includes(q));
      return (
        <div className="space-y-4 animate-fade-in pb-32">
          {filtered.map(c => (
            <div key={c.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-amber-300 transition-all">
              <button onClick={() => handleDelete('curriculum', c.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
              <div className="text-right flex-1 px-4">
                <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{c.name}</h4>
                <span className="text-[10px] font-black bg-amber-50 dark:bg-amber-900/20 text-amber-600 px-3 py-1 rounded-lg block w-max ml-auto">{getGradeName(c.grade_id)}</span>
              </div>
              <div className="w-14 h-14 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center text-amber-500 shadow-inner">
                <BookOpen className="w-6 h-6" />
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="text-center py-20 text-gray-400"><BookOpen className="w-16 h-16 mx-auto mb-4 opacity-20" /><p className="font-black">لم يتم إضافة مواد دراسية</p></div>}
        </div>
      );
    }

    if (activeTab === 'timetable') {
      return (
        <div className="space-y-6 animate-fade-in pb-32">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm">
            <h3 className="font-black text-gray-800 dark:text-white mb-6 flex items-center justify-center gap-2 text-base">
              <Calendar className="w-6 h-6 text-primary" />
              بناء الجداول الدراسية الأسبوعية
            </h3>
            <div className="space-y-6">
              {stages.map((s: any) => Object.values(s.grades || {}).map((g: any) => (
                <div key={g.id} className="bg-gray-50 dark:bg-gray-800 p-5 rounded-3xl border border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between items-center mb-5">
                    <button 
                      onClick={() => { setModalData({ grade_id: g.id, stage_id: s.id }); setModalType('add_schedule'); setShowModal(true); }}
                      className="text-[10px] font-black bg-primary text-white px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg shadow-primary/20 hover:scale-105 transition-transform active:scale-95"
                    >
                      <PlusCircle className="w-4 h-4" /> إضافة حصة
                    </button>
                    <span className="text-[11px] font-black text-gray-600 dark:text-gray-300 uppercase tracking-widest">{s.label} - {g.name}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'].map(day => {
                       const slotsCount = Object.keys(schedule[g.id]?.[day] || {}).length;
                       return (
                         <div key={day} className="bg-white dark:bg-gray-900 p-3 rounded-2xl text-center shadow-sm border border-gray-100 dark:border-gray-700">
                           <span className="text-[9px] font-black text-gray-400 block mb-1 uppercase tracking-tighter">{day.slice(0,3)}</span>
                           <span className={`text-xs font-black ${slotsCount > 0 ? 'text-primary' : 'text-gray-300 dark:text-gray-600'}`}>{slotsCount}</span>
                         </div>
                       );
                    })}
                  </div>
                </div>
              )))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'financials') {
      return (
        <div className="space-y-4 animate-fade-in pb-32">
           <div className="bg-gradient-to-r from-emerald-500 to-green-600 p-6 rounded-[2.5rem] text-white shadow-xl shadow-green-500/20">
               <h3 className="font-black mb-6 text-center text-lg">التقرير المالي العام</h3>
               <div className="grid grid-cols-2 gap-4">
                   <div className="bg-white/10 backdrop-blur-md p-4 rounded-3xl border border-white/20 text-center">
                       <span className="block text-[10px] font-black text-emerald-100 uppercase mb-1">المحصل الكلي</span>
                       <span className="text-xl font-black">{stats.revenue.toLocaleString()}</span>
                   </div>
                   <div className="bg-black/10 backdrop-blur-md p-4 rounded-3xl border border-black/10 text-center">
                       <span className="block text-[10px] font-black text-red-200 uppercase mb-1">المتأخرات المتوقعة</span>
                       <span className="text-xl font-black text-red-100">{stats.pending.toLocaleString()}</span>
                   </div>
               </div>
           </div>
           
           <div className="space-y-3">
              <h4 className="font-black text-sm text-gray-800 dark:text-white px-2 mt-6 mb-4">كشف حسابات الطلاب</h4>
              {students.map(s => {
                 const remaining = Number(s.financials?.remaining) || 0;
                 const isClear = remaining <= 0;
                 return (
                   <button key={s.id} onClick={() => { setModalData(s); setModalType('finance'); setShowModal(true); }} className="w-full bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-primary/30 transition-all group active:scale-95">
                      <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl border ${isClear ? 'bg-green-50 dark:bg-green-900/20 text-green-600 border-green-100 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 text-red-500 border-red-100 dark:border-red-800'}`}>
                          {isClear ? 'مكتمل' : 'عليه متأخرات'}
                      </span>
                      <div className="text-right">
                          <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{s.name}</h4>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold">المتبقي: {remaining.toLocaleString()} SDG</p>
                      </div>
                   </button>
                 );
              })}
           </div>
        </div>
      );
    }

    if (activeTab === 'live') {
      return (
        <div className="space-y-4 animate-fade-in pb-32">
            <div className="bg-red-50 dark:bg-red-900/20 p-5 rounded-[2rem] border border-red-100 dark:border-red-800 flex items-center justify-between shadow-sm">
                <div className="text-right">
                    <h3 className="text-base font-black text-red-700 dark:text-red-400 mb-1">مركز البث المباشر</h3>
                    <p className="text-[10px] font-bold text-red-500">قم بجدولة حصص الأونلاين التفاعلية لطلاب مدرستك</p>
                </div>
                <div className="w-14 h-14 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center shadow-inner"><Video className="w-7 h-7 text-red-500" /></div>
            </div>
            
            {liveSessions.map(session => (
                <div key={session.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-red-300 transition-all">
                    <button onClick={() => handleDelete('live_sessions', session.id)} className="p-3 text-red-400 bg-red-50 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                    <div className="text-right flex-1 px-4">
                        <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{session.title}</h4>
                        <p className="text-[10px] font-bold text-gray-400">{session.teacher_name} • {getGradeName(session.grade_id)}</p>
                        <span className="inline-block mt-2 text-[9px] font-black bg-red-100 text-red-600 px-3 py-1 rounded-lg uppercase tracking-widest border border-red-200 animate-pulse">{session.start_time} - LIVE</span>
                    </div>
                </div>
            ))}
            {liveSessions.length === 0 && <div className="text-center py-20 opacity-30"><Video className="w-16 h-16 mx-auto mb-4" /><p className="font-black">لا توجد حصص مجدولة</p></div>}
        </div>
      );
    }

    if (activeTab === 'exams') {
      return (
        <div className="space-y-4 animate-fade-in pb-32">
           <div className="bg-indigo-50 dark:bg-indigo-900/20 p-5 rounded-[2rem] border border-indigo-100 dark:border-indigo-800 flex items-center justify-between shadow-sm">
                <div className="text-right">
                    <h3 className="text-base font-black text-indigo-700 dark:text-indigo-400 mb-1">مركز الاختبارات</h3>
                    <p className="text-[10px] font-bold text-indigo-500">تحديد مواعيد الامتحانات وأعمال السنة</p>
                </div>
                <div className="w-14 h-14 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center shadow-inner"><FileCheck className="w-7 h-7 text-indigo-500" /></div>
            </div>
            {exams.map(exam => (
                <div key={exam.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-indigo-300 transition-all">
                    <button onClick={() => handleDelete('exams', exam.id)} className="p-3 text-red-400 bg-red-50 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                    <div className="text-right flex-1 px-4">
                        <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{exam.title}</h4>
                        <p className="text-[10px] font-bold text-gray-400 mb-2">{getGradeName(exam.grade_id)}</p>
                        <span className="inline-block text-[10px] font-black bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl border border-indigo-100"><Calendar className="w-3 h-3 inline mr-1" /> {exam.date}</span>
                    </div>
                </div>
            ))}
        </div>
      );
    }

    if (activeTab === 'announcements') {
      return (
        <div className="space-y-4 animate-fade-in pb-32">
           {announcements.map(ann => (
              <div key={ann.id} className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-2 h-full bg-primary"></div>
                 <button onClick={() => handleDelete('announcements', ann.id)} className="absolute top-4 left-4 p-2 text-red-300 hover:text-red-500 bg-red-50 rounded-xl"><Trash2 className="w-4 h-4" /></button>
                 <div className="text-right pr-4">
                    <span className="text-[8px] font-black text-primary bg-primary/10 px-3 py-1 rounded-full uppercase tracking-widest">{new Date(ann.date_posted).toLocaleDateString()}</span>
                    <h4 className="font-black text-base text-gray-800 dark:text-white mt-3 mb-2">{ann.title}</h4>
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">{ann.content}</p>
                 </div>
              </div>
           ))}
           {announcements.length === 0 && <div className="text-center py-20 opacity-30"><ShieldCheck className="w-16 h-16 mx-auto mb-4" /><p className="font-black">لا توجد إعلانات نشطة</p></div>}
        </div>
      );
    }

    if (activeTab === 'settings') {
      return (
        <div className="space-y-6 animate-fade-in pb-32">
           <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
              <h3 className="font-black text-gray-800 dark:text-white flex items-center justify-end gap-2 text-base"><Settings className="w-5 h-5 text-primary" /> إعدادات المدرسة الأساسية</h3>
              
              <div className="space-y-2 text-right">
                  <label className="text-[10px] font-black text-gray-400 uppercase mr-2">اللون المميز (Primary Color)</label>
                  <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700">
                      <input type="color" value={currentSchool?.primary_color || '#39B54A'} onChange={async(e) => await update(ref(db, `priv_sch/list/${selectedSchoolId}`), { primary_color: e.target.value })} className="w-12 h-12 rounded-xl cursor-pointer border-none bg-transparent" />
                      <span className="font-mono text-sm font-black uppercase text-gray-600 dark:text-gray-300">{currentSchool?.primary_color || '#39B54A'}</span>
                  </div>
              </div>

              <div className="space-y-2 text-right">
                  <label className="text-[10px] font-black text-gray-400 uppercase mr-2">رسالة الترحيب للطلاب</label>
                  <textarea 
                    defaultValue={currentSchool?.welcome_msg || ''}
                    onBlur={async(e) => await update(ref(db, `priv_sch/list/${selectedSchoolId}`), { welcome_msg: e.target.value })}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl text-right font-black text-sm min-h-[120px] outline-none focus:border-primary/50"
                    placeholder="اكتب رسالة ترحيبية تظهر للطلاب في الصفحة الرئيسية..."
                  />
              </div>

              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-start gap-3 border border-blue-100 dark:border-blue-800">
                  <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-blue-700 dark:text-blue-300 font-bold text-right leading-relaxed">
                      أي تغيير في الهوية أو البيانات يتم تطبيقه فوراً على جميع الأجهزة وتطبيقات الطلاب المربوطة بهذه المدرسة.
                  </p>
              </div>
           </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="w-full max-w-md mx-auto bg-[#F8FAFF] dark:bg-gray-950 min-h-screen relative overflow-hidden" dir={dir}>
      
      {/* --- Main Header --- */}
      <div className="bg-white dark:bg-gray-900 p-5 pt-12 sticky top-0 z-30 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-gray-100 transition-all active:scale-90 shadow-sm">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
        </button>
        <div className="text-right flex-1 px-4">
           <h1 className="text-lg font-black text-gray-800 dark:text-white leading-none">لوحة تحكم المدرسة</h1>
           <div className="flex items-center justify-end gap-1.5 mt-1.5">
               <span className="text-[10px] text-primary font-black uppercase tracking-widest">{currentSchool?.name || 'Loading...'}</span>
               <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
           </div>
        </div>
        <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center text-primary overflow-hidden shadow-inner border border-primary/10">
           {currentSchool?.logo ? <img src={currentSchool.logo} className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7" />}
        </div>
      </div>

      <div className="p-4 space-y-6 overflow-y-auto h-full">
        
        {/* Admin School Selector */}
        {!userData?.private_school_data?.school_id && schools.length > 1 && (
          <div className="relative group">
            <select value={selectedSchoolId} onChange={(e) => setSelectedSchoolId(e.target.value)} className="w-full p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-right text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 shadow-sm appearance-none cursor-pointer">
              {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <ChevronLeft className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none -rotate-90" />
          </div>
        )}

        {/* Quick Stats Banner */}
        <div className="bg-gradient-to-r from-primary to-[#39B54A] rounded-[2rem] p-5 text-white shadow-xl shadow-primary/20 flex items-center justify-between">
           <div className="text-center flex-1 border-l border-white/20">
               <span className="block text-2xl font-black">{stats.studentCount}</span>
               <span className="text-[9px] font-black uppercase tracking-widest opacity-80">الطلاب</span>
           </div>
           <div className="text-center flex-1 border-l border-white/20">
               <span className="block text-2xl font-black">{stats.staffCount}</span>
               <span className="text-[9px] font-black uppercase tracking-widest opacity-80">المعلمين</span>
           </div>
           <div className="text-center flex-1">
               <span className="block text-xl font-black mt-1">{(stats.revenue/1000).toFixed(1)}k</span>
               <span className="text-[9px] font-black uppercase tracking-widest opacity-80">تحصيل</span>
           </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <div className="bg-white dark:bg-gray-900 p-2 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex gap-1 overflow-x-auto no-scrollbar shadow-sm">
          <TabButton id="students" label="الطلاب" icon={Users} />
          <TabButton id="staff" label="الكادر" icon={Briefcase} />
          <TabButton id="curriculum" label="المناهج" icon={BookOpen} />
          <TabButton id="timetable" label="الجداول" icon={Calendar} />
          <TabButton id="exams" label="امتحانات" icon={FileCheck} />
          <TabButton id="live" label="بث مباشر" icon={Video} />
          <TabButton id="financials" label="المالية" icon={CreditCard} />
          <TabButton id="announcements" label="إعلانات" icon={ShieldCheck} />
          <TabButton id="settings" label="إعدادات" icon={Settings} />
        </div>

        {/* Smart Action Bar */}
        {activeTab !== 'settings' && activeTab !== 'timetable' && activeTab !== 'financials' && (
          <div className="flex gap-2 mb-6">
            <button 
              onClick={() => { 
                setModalData({}); 
                setModalType(`add_${activeTab === 'curriculum' ? 'subject' : activeTab === 'exams' ? 'exam' : activeTab === 'live' ? 'live' : activeTab === 'announcements' ? 'announcement' : activeTab === 'students' ? 'student' : 'staff'}`);
                setShowModal(true); 
              }} 
              className="p-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl shadow-xl active:scale-90 transition-all hover:rotate-90"
            >
              <Plus className="w-6 h-6" />
            </button>
            <div className="flex-1 relative group">
              <input 
                type="text" 
                placeholder="البحث السريع..." 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                className="w-full h-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-5 pr-12 text-right text-xs font-black outline-none focus:border-primary shadow-sm transition-all dark:text-white" 
              />
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
            </div>
          </div>
        )}

        {/* Dynamic Content Rendering */}
        {renderContent()}

      </div>

      {/* --- Unified Smart Modal System --- */}
      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-8 shadow-2xl animate-slide-up relative border border-white/20 dark:border-gray-800 max-h-[90vh] overflow-y-auto no-scrollbar">
            
            {/* Modal Header */}
            <button onClick={() => setShowModal(false)} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:rotate-90 transition-all active:scale-90">
                <X className="w-6 h-6 text-gray-500" />
            </button>
            <h2 className="text-xl font-black text-gray-800 dark:text-white mb-8 text-right border-b border-gray-100 dark:border-gray-800 pb-4 flex items-center justify-end gap-3 uppercase tracking-tighter">
              {modalType === 'finance' ? 'تحديث السجل المالي' : 
               modalType.includes('student') ? 'بيانات الطالب' : 
               modalType.includes('staff') ? 'بيانات الكادر التعليمي' : 
               modalType === 'add_subject' ? 'إضافة مادة دراسية' : 
               modalType === 'add_schedule' ? 'إضافة حصة للجدول' : 
               modalType === 'add_exam' ? 'جدولة امتحان' :
               modalType === 'add_live' ? 'إطلاق بث مباشر' :
               'نشر إعلان جديد'}
              <div className="w-2.5 h-2.5 bg-primary rounded-full animate-pulse"></div>
            </h2>

            <div className="space-y-5">
              
              {/* Common Inputs for Students & Staff */}
              {(modalType.includes('student') || modalType.includes('staff')) && (
                <>
                  <div className="space-y-1.5 text-right">
                    <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الاسم بالكامل</label>
                    <input type="text" value={modalData.name || ''} onChange={e => handleInputChange('name', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="اكتب الاسم هنا..." />
                  </div>
                  
                  {modalType.includes('student') ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">رقم القيد</label>
                        <input type="text" value={modalData.academic_id || ''} onChange={e => handleInputChange('academic_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-left font-mono font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="STU-001" />
                      </div>
                      <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الصف الدراسي</label>
                        <select value={modalData.grade_id || ''} onChange={e => {
                           const gradeId = e.target.value;
                           const stageId = stages.find((s:any) => s.grades && s.grades[gradeId])?.id;
                           setModalData((p:any) => ({...p, grade_id: gradeId, stage_id: stageId}));
                        }} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white">
                          <option value="">اختر...</option>
                          {stages.map((s:any) => Object.values(s.grades||{}).map((g:any) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5 text-right">
                         <label className="text-[10px] font-black text-gray-400 uppercase mr-3">البريد الإلكتروني</label>
                         <input type="email" value={modalData.email || ''} onChange={e => handleInputChange('email', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-left font-mono font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="name@school.com" />
                      </div>
                      <div className="space-y-1.5 text-right">
                         <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الدور الوظيفي</label>
                         <select value={modalData.role || 'teacher'} onChange={e => handleInputChange('role', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white">
                           <option value="teacher">معلم</option>
                           <option value="admin">إداري</option>
                         </select>
                      </div>
                    </div>
                  )}
                  <button onClick={() => handleSave(modalType.includes('student') ? 'students' : 'staff')} disabled={actionLoading} className="w-full py-5 mt-4 bg-primary text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-3">
                     {actionLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />} حفظ وربط البيانات
                  </button>
                </>
              )}

              {/* Finance Modal */}
              {modalType === 'finance' && (
                <>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center gap-3 mb-6">
                     <div className="w-12 h-12 bg-white dark:bg-gray-800 rounded-xl flex items-center justify-center shadow-sm"><CreditCard className="w-6 h-6 text-blue-500" /></div>
                     <div className="text-right flex-1"><h4 className="font-black text-gray-800 dark:text-white text-sm">{modalData.name}</h4><p className="text-[10px] text-gray-500 font-bold uppercase">{modalData.academic_id}</p></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">إجمالي الرسوم</label>
                        <input type="number" value={modalData.financials?.total_fees || ''} onChange={e => setModalData((p:any) => ({...p, financials: {...p.financials, total_fees: e.target.value}}))} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-center font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white text-lg" placeholder="0" />
                     </div>
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">المبلغ المدفوع</label>
                        <input type="number" value={modalData.financials?.paid || ''} onChange={e => setModalData((p:any) => ({...p, financials: {...p.financials, paid: e.target.value}}))} className="w-full p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-[1.5rem] text-center font-black text-emerald-600 outline-none border-2 border-emerald-100 focus:border-emerald-300 text-lg" placeholder="0" />
                     </div>
                  </div>
                  <button onClick={handleFinanceUpdate} disabled={actionLoading} className="w-full py-5 mt-4 bg-gray-900 dark:bg-white dark:text-gray-900 text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-transform flex items-center justify-center gap-3">
                     {actionLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle2 className="w-6 h-6" />} تأكيد المعاملة
                  </button>
                </>
              )}

              {/* Add Subject Modal */}
              {modalType === 'add_subject' && (
                <>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">اسم المادة</label>
                     <input type="text" value={modalData.name || ''} onChange={e => handleInputChange('name', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="مثال: الرياضيات" />
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">مخصصة للصف</label>
                     <select value={modalData.grade_id || ''} onChange={e => handleInputChange('grade_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white">
                        <option value="">اختر الصف...</option>
                        {stages.map((s:any) => Object.values(s.grades||{}).map((g:any) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                     </select>
                  </div>
                  <button onClick={() => handleSave('curriculum')} disabled={actionLoading} className="w-full py-5 mt-4 bg-amber-500 text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-amber-500/30 active:scale-95 transition-transform flex items-center justify-center gap-3">
                     {actionLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />} إضافة للمنهج
                  </button>
                </>
              )}

              {/* Add Schedule Modal (Data Coupled with Curriculum) */}
              {modalType === 'add_schedule' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">اليوم</label>
                        <select value={modalData.day || ''} onChange={e => handleInputChange('day', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white">
                           <option value="">اختر...</option>
                           {['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'].map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                     </div>
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">وقت الحصة</label>
                        <input type="time" value={modalData.time || ''} onChange={e => handleInputChange('time', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-center font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" />
                     </div>
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">المادة المقررة</label>
                     <select value={modalData.subject || ''} onChange={e => handleInputChange('subject', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white">
                        <option value="">اختر المادة...</option>
                        {curriculum.filter(c => c.grade_id === modalData.grade_id).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                     </select>
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">المعلم المسؤول</label>
                     <input type="text" value={modalData.teacher || ''} onChange={e => handleInputChange('teacher', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="اسم المعلم..." />
                  </div>
                  <button onClick={() => handleSave(`schedule/${modalData.grade_id}/${modalData.day}`, `slot_${Date.now()}`)} disabled={actionLoading || !modalData.day || !modalData.time || !modalData.subject} className="w-full py-5 mt-4 bg-gray-900 dark:bg-white dark:text-gray-900 text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-transform disabled:opacity-50">
                     إدراج في الجدول
                  </button>
                </>
              )}

              {/* Add Announcement */}
              {modalType === 'add_announcement' && (
                <>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">العنوان</label>
                     <input type="text" value={modalData.title || ''} onChange={e => handleInputChange('title', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="عنوان التعميم..." />
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">نص الإعلان</label>
                     <textarea value={modalData.content || ''} onChange={e => handleInputChange('content', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-bold text-sm min-h-[120px] outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="التفاصيل كاملة..." />
                  </div>
                  <button onClick={() => { modalData.date_posted = Date.now(); handleSave('announcements'); }} disabled={actionLoading || !modalData.title} className="w-full py-5 mt-4 bg-primary text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-primary/30 active:scale-95 transition-transform">
                     نشر فوراً
                  </button>
                </>
              )}
              
              {/* Add Exam & Live (Simplified for flow completion) */}
              {(modalType === 'add_exam' || modalType === 'add_live') && (
                 <>
                   <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">العنوان</label>
                     <input type="text" value={modalData.title || ''} onChange={e => handleInputChange('title', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" />
                   </div>
                   <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">مخصصة للصف</label>
                     <select value={modalData.grade_id || ''} onChange={e => handleInputChange('grade_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white">
                        <option value="">اختر الصف...</option>
                        {stages.map((s:any) => Object.values(s.grades||{}).map((g:any) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                     </select>
                   </div>
                   <button onClick={() => handleSave(modalType === 'add_exam' ? 'exams' : 'live_sessions')} disabled={actionLoading} className={`w-full py-5 mt-4 text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-transform ${modalType === 'add_exam' ? 'bg-indigo-600 shadow-indigo-600/30' : 'bg-red-600 shadow-red-600/30'}`}>
                     حفظ الجدولة
                  </button>
                 </>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default PrivateSchoolDashboard;
