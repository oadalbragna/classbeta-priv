import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ArrowRight, Building2, Users, Plus, Search, Edit3, Trash2, 
  Save, X, GraduationCap, School, Loader2, ArrowLeft,
  Calendar, CreditCard, ShieldCheck, Briefcase, BookOpen, 
  Settings, Award, Bus, BarChart3, FileText, Star, 
  FileCheck, ChevronLeft, Video, CheckCircle, CheckCircle2, XCircle, 
  Layout, Image as ImageIcon, Clock, MoreVertical, 
  PlusCircle, RefreshCw, Smartphone, Key, Copy, Check, Navigation, MapPin, Sparkles, UserPlus, ShieldAlert, BadgeCheck,
  Camera, Filter, Download, Info, AlertTriangle, Send, History, DollarSign
} from 'lucide-react';
import { ref, onValue, set, remove, update, push, serverTimestamp, get, onChildAdded, onChildRemoved } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { generateInviteCode } from '../../utils/securityUtils';
import { useTelegramUpload } from '../../hooks/useTelegramUpload';
import LocationPickerModal from '../admin/LocationPickerModal';

// --- Types & Interfaces ---
interface Student {
  id: string;
  uid: string;
  name: string;
  academic_id: string;
  grade_id: string;
  stage_id: string;
  photo?: string;
  email?: string;
  status: 'pending_approval' | 'active' | 'graduated' | 'inactive';
  financials?: {
    total_fees: number;
    paid: number;
    remaining: number;
  };
  registration_date?: number;
}

interface Staff {
  id: string;
  uid: string;
  name: string;
  email: string;
  role: 'teacher' | 'admin' | 'supervisor';
  subject?: string;
  photo?: string;
  status: 'pending_approval' | 'active' | 'inactive';
}

interface CurriculumSubject {
  id: string;
  name: string;
  grade_id: string;
  teacher_id?: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  date_posted: number;
}

interface Exam {
  id: string;
  title: string;
  grade_id: string;
  date: string;
}

interface LiveSession {
  id: string;
  title: string;
  grade_id: string;
  teacher_name?: string;
  start_time?: string;
}

interface InviteCode {
  id: string;
  code: string;
  role: 'student' | 'teacher' | 'parent';
  target_class_id?: string;
  max_uses: number;
  current_uses: number;
  expires_at: number;
  created_at: number;
}

interface SchoolStage {
  id: string;
  label: string;
  grades: Record<string, { id: string; name: string }>;
}

interface PrivateSchoolDashboardProps {
  onBack: () => void;
  onNavigate?: (page: string, data?: any) => void;
  userData?: any;
  schoolId?: string;
  stageId?: string;
}

// --- Main Component ---
const PrivateSchoolDashboard: React.FC<PrivateSchoolDashboardProps> = ({ onBack, onNavigate, userData, schoolId, stageId }) => {
  const { dir } = useTheme();
  const { uploadFile, uploading: isUploading } = useTelegramUpload();
  
  // --- States: Core ---
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(schoolId || '');
  
  // --- States: Data ---
  const [students, setStudents] = useState<Student[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [curriculum, setCurriculum] = useState<CurriculumSubject[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [transport, setTransport] = useState<any[]>([]);
  const [invites, setInvites] = useState<InviteCode[]>([]);
  const [schedule, setSchedule] = useState<any>({});
  
  // --- States: UI ---
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // --- Memoized Derived Data ---
  const currentSchool = useMemo(() => schools.find(s => s.id === selectedSchoolId), [schools, selectedSchoolId]);
  const stages = useMemo(() => currentSchool?.stages ? Object.values(currentSchool.stages) as SchoolStage[] : [], [currentSchool]);

  const pendingStudents = useMemo(() => students.filter(s => s.status === 'pending_approval'), [students]);
  const pendingStaff = useMemo(() => staff.filter(s => s.status === 'pending_approval'), [staff]);

  const API_KEY = 'Ja4TBd4m6fQ3CP0iYJLZ';

  // --- Initial Data Fetch (Schools) ---
  useEffect(() => {
    setLoading(true);
    const unsub = onValue(ref(db, 'edu/priv_sch/list'), (snap) => {
      if (snap.exists()) {
        const list = Object.values(snap.val());
        setSchools(list);
        const targetId = schoolId || userData?.private_school_data?.school_id;
        if (targetId && !selectedSchoolId) {
          setSelectedSchoolId(targetId);
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, [userData, schoolId, selectedSchoolId]);

  // --- Secondary Data Fetch (School Details) ---
  useEffect(() => {
    if (!selectedSchoolId) return;
    const unsub = onValue(ref(db, `edu/priv_sch/data/${selectedSchoolId}`), (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setStudents(data.students ? (Object.values(data.students) as Student[]) : []);
        setStaff(data.staff ? (Object.values(data.staff) as Staff[]) : []);
        setCurriculum(data.curriculum ? (Object.values(data.curriculum) as CurriculumSubject[]) : []);
        setAnnouncements(data.announcements ? (Object.values(data.announcements) as Announcement[]) : []);
        setExams(data.exams ? (Object.values(data.exams) as Exam[]) : []);
        setLiveSessions(data.live_sessions ? (Object.values(data.live_sessions) as LiveSession[]) : []);
        setTransport(data.transport ? Object.values(data.transport) : []);
        setInvites(data.invites ? (Object.values(data.invites) as InviteCode[]) : []);
        setSchedule(data.schedule || {});
      } else {
        setStudents([]); setStaff([]); setCurriculum([]); setAnnouncements([]);
        setExams([]); setLiveSessions([]); setTransport([]); setInvites([]); setSchedule({});
      }
    });
    return () => unsub();
  }, [selectedSchoolId]);

  const stats = useMemo(() => {
    const activeStudents = students.filter(s => s.status === 'active');
    const totalFees = activeStudents.reduce((acc, s) => acc + (Number(s.financials?.total_fees) || 0), 0);
    const totalPaid = activeStudents.reduce((acc, s) => acc + (Number(s.financials?.paid) || 0), 0);
    return {
      studentCount: activeStudents.length,
      staffCount: staff.filter(s => s.status === 'active').length,
      pendingCount: pendingStudents.length + pendingStaff.length,
      classCount: stages.reduce((acc: number, st: SchoolStage) => acc + (st.grades ? Object.keys(st.grades).length : 0), 0),
      revenue: totalPaid,
      pendingFees: totalFees - totalPaid
    };
  }, [students, staff, pendingStudents, pendingStaff, stages]);

  const handleInputChange = (field: string, value: any) => {
    setModalData((prev: any) => ({ ...prev, [field]: value }));
  };

  const getGradeName = useCallback((gradeId: string) => {
    for (const stage of stages) {
      if (stage.grades && stage.grades[gradeId]) {
        return `${stage.label} - ${stage.grades[gradeId].name}`;
      }
    }
    return gradeId || 'غير محدد';
  }, [stages]);

  // --- CRUD Actions ---
  const handleAdmissionAction = async (user: any, action: 'approve' | 'reject') => {
    setActionLoading(true);
    try {
        const path = user.academic_id ? 'students' : 'staff';
        const updates: any = {};
        
        if (action === 'approve') {
            updates[`edu/priv_sch/data/${selectedSchoolId}/${path}/${user.id}/status`] = 'active';
            updates[`sys/users/profiles/${user.id}/private_school_data/registration_status`] = 'approved';
            
            updates[`sys/users/notifications/${user.id}/${push(ref(db)).key}`] = {
                title: "تم قبول طلب انضمامك",
                message: `مرحباً بك في ${currentSchool?.name}. تم تفعيل حسابك بنجاح.`,
                timestamp: serverTimestamp(),
                read: false,
                type: 'system'
            };
            alert("تم قبول العضو بنجاح ✅");
        } else {
            updates[`edu/priv_sch/data/${selectedSchoolId}/${path}/${user.id}`] = null;
            updates[`sys/users/profiles/${user.id}/private_school_data`] = null;
            updates[`sys/users/profiles/${user.id}/account_type`] = 'personal';
            updates[`sys/users/profiles/${user.id}/is_type`] = 'user';
            alert("تم رفض الطلب بنجاح ❌");
        }
        
        await update(ref(db), updates);
    } catch (e) {
        console.error("Admission Error:", e);
        alert("حدث خطأ أثناء معالجة الطلب");
    } finally {
        setActionLoading(false);
    }
  };

  const handleSave = async (path: string, customId?: string) => {
    if (!selectedSchoolId) {
        alert("خطأ: لم يتم تحديد المدرسة");
        return;
    }
    setActionLoading(true);
    try {
      let photoUrl = modalData.photo || null;
      if (selectedFile) {
        photoUrl = await uploadFile(selectedFile, 'profiles');
      }

      const id = customId || modalData.id || modalData.uid || push(ref(db)).key;
      const finalData = { 
          ...modalData, 
          id: id, 
          uid: id, 
          photo: photoUrl,
          updated_at: Date.now() 
      };
      
      const updates: any = {};
      updates[`edu/priv_sch/data/${selectedSchoolId}/${path}/${id}`] = finalData;
      
      if (path === 'students' || path === 'staff') {
        const isStaff = path === 'staff';
        const accountType = isStaff ? (modalData.role === 'admin' ? 'admin' : 'teacher') : 'student';
        
        if (finalData.academic_id) finalData.academic_id = finalData.academic_id.toString();

        updates[`sys/users/profiles/${id}`] = {
          user_id: id,
          display_name: modalData.name,
          username: modalData.academic_id || modalData.email?.split('@')[0] || id,
          account_type: 'private_school',
          is_type: accountType,
          private_school_data: {
            school_id: selectedSchoolId,
            stage_id: modalData.stage_id || '',
            grade_id: modalData.grade_id || '',
            role: modalData.role || (isStaff ? 'teacher' : 'student'),
            registration_status: 'approved'
          },
          user_photo: photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
          registration_timestamp: Date.now().toString(),
          is_user_ban: "false"
        };
      }

      await update(ref(db), updates);
      setShowModal(false);
      setModalData({});
      setSelectedFile(null);
      alert("تم الحفظ والنشر بنجاح ✨");
    } catch (error) {
      console.error("Save Error:", error);
      alert("حدث خطأ أثناء الحفظ. يرجى التحقق من الاتصال.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (path: string, id: string) => {
    if (confirm('هل أنت متأكد من الحذف النهائي؟ لا يمكن التراجع عن هذه العملية.')) {
      try {
        const updates: any = {};
        updates[`edu/priv_sch/data/${selectedSchoolId}/${path}/${id}`] = null;
        if (path === 'students' || path === 'staff') {
          updates[`sys/users/profiles/${id}/private_school_data`] = null;
          updates[`sys/users/profiles/${id}/account_type`] = 'personal';
          updates[`sys/users/profiles/${id}/is_type`] = 'user';
        }
        await update(ref(db), updates);
        alert("تم الحذف بنجاح");
      } catch (error) {
        console.error("Delete Error:", error);
        alert("خطأ أثناء الحذف");
      }
    }
  };

  const handleFinanceUpdate = async () => {
    if (!selectedSchoolId || !modalData.uid) return;
    setActionLoading(true);
    try {
      const total = Number(modalData.financials?.total_fees) || 0;
      const paid = Number(modalData.financials?.paid) || 0;
      const remaining = total - paid;
      
      await update(ref(db, `edu/priv_sch/data/${selectedSchoolId}/students/${modalData.uid}/financials`), {
        total_fees: total,
        paid: paid,
        remaining: remaining
      });
      setShowModal(false);
      alert("تم تحديث السجل المالي للطالب 💰");
    } catch (e) {
      console.error("Finance Update Error:", e);
      alert("خطأ في تحديث البيانات المالية");
    } finally {
      setActionLoading(false);
    }
  };

  // --- UI Components ---
  const TabButton = ({ id, label, icon: Icon }: { id: string, label: string, icon: any }) => (
    <button 
      onClick={() => { setActiveTab(id); setSearchQuery(''); }}
      className={`flex-1 min-w-[85px] py-3 rounded-2xl flex flex-col items-center gap-1 transition-all ${
        activeTab === id 
        ? 'bg-primary text-white shadow-lg scale-105' 
        : 'text-gray-400 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
      }`}
    >
      <Icon className="w-4 h-4" />
      <span className="text-[9px] font-black">{label}</span>
    </button>
  );

  const EmptyState = ({ icon: Icon, message }: { icon: any, message: string }) => (
    <div className="py-20 text-center opacity-30 flex flex-col items-center">
        <Icon className="w-16 h-16 mb-4" />
        <p className="font-black text-sm">{message}</p>
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-6 animate-fade-in pb-32">
        <div className="grid grid-cols-2 gap-4">
            {[
                { label: 'طلاب نشطين', value: stats.studentCount, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                { label: 'المعلمين', value: stats.staffCount, icon: Briefcase, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                { label: 'طلبات معلقة', value: stats.pendingCount, icon: UserPlus, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', action: () => setActiveTab('admission') },
                { label: 'فصلاً دراسياً', value: stats.classCount, icon: School, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' }
            ].map((item, i) => (
                <button 
                    key={i} 
                    onClick={item.action}
                    disabled={!item.action}
                    className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col items-center text-center group transition-all hover:border-primary/20 active:scale-95"
                >
                    <div className={`w-12 h-12 ${item.bg} rounded-2xl flex items-center justify-center ${item.color} mb-3 group-hover:scale-110 transition-transform`}>
                        <item.icon className="w-6 h-6" />
                    </div>
                    <span className="text-2xl font-black text-gray-800 dark:text-white">{item.value}</span>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">{item.label}</span>
                </button>
            ))}
        </div>

        {stats.pendingCount > 0 && (
            <button 
                onClick={() => setActiveTab('admission')}
                className="w-full bg-red-50 dark:bg-red-900/20 border-2 border-dashed border-red-200 dark:border-red-900/30 p-6 rounded-[2.5rem] flex items-center justify-between group active:scale-95 transition-all"
            >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-red-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/30 animate-pulse"><ShieldAlert className="w-6 h-6" /></div>
                    <div className="text-right">
                        <h4 className="text-sm font-black text-red-700 dark:text-red-400">طلبات تحتاج مراجعة</h4>
                        <p className="text-[10px] text-red-600/70 dark:text-red-500 font-bold">هناك {stats.pendingCount} أشخاص ينتظرون الموافقة الآن</p>
                    </div>
                </div>
                <ChevronLeft className="w-5 h-5 text-red-400 group-hover:translate-x-[-4px] transition-transform" />
            </button>
        )}

        <div className="bg-primary/5 p-6 rounded-[2.5rem] border border-primary/10 flex items-start gap-4">
            <Sparkles className="w-6 h-6 text-primary shrink-0 mt-1" />
            <div className="text-right">
                <h4 className="text-xs font-black text-primary mb-1">مركز التحكم الذكي V4.0</h4>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed font-bold">
                    أهلاً بك {userData?.display_name}. النظام يعمل بكفاءة عالية. يمكنك إدارة جميع جوانب المدرسة من هنا بشكل فوري وآمن.
                </p>
            </div>
        </div>
        
        {/* Quick Actions Grid */}
        <div className="space-y-3">
            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">إجراءات سريعة</h4>
            <div className="grid grid-cols-2 gap-3">
                <button onClick={() => { setModalData({}); setModalType('add_announcement'); setShowModal(true); }} className="p-4 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm hover:border-primary/30 transition-all">
                    <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-blue-500"><Send className="w-5 h-5" /></div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">نشر إعلان</span>
                </button>
                <button onClick={() => onNavigate && onNavigate('create-story')} className="p-4 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm hover:border-primary/30 transition-all">
                    <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-xl flex items-center justify-center text-purple-500"><Sparkles className="w-5 h-5" /></div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">نشر حالة</span>
                </button>
                <button onClick={() => { setModalData({}); setModalType('add_exam'); setShowModal(true); }} className="p-4 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm hover:border-primary/30 transition-all">
                    <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl flex items-center justify-center text-indigo-500"><FileCheck className="w-5 h-5" /></div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">جدولة امتحان</span>
                </button>
                <button onClick={() => { setActiveTab('live'); }} className="p-4 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm hover:border-primary/30 transition-all">
                    <div className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center text-red-500"><Video className="w-5 h-5" /></div>
                    <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">بث مباشر</span>
                </button>
            </div>
        </div>
    </div>
  );

  const renderContent = () => {
    const q = searchQuery.toLowerCase();

    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      
      case 'admission': return (
        <div className="space-y-6 animate-fade-in pb-32">
            <div className="flex items-center justify-between px-2 mb-2">
                <span className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">{stats.pendingCount} طلبات معلقة</span>
                <h3 className="font-black text-sm dark:text-white uppercase tracking-tighter">طلبات الانضمام</h3>
            </div>

            <div className="space-y-4">
                {[...pendingStudents, ...pendingStaff].map((user: any) => (
                    <div key={user.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex gap-2">
                                <button onClick={() => handleAdmissionAction(user, 'approve')} disabled={actionLoading} className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl text-[10px] font-black shadow-lg shadow-emerald-500/20 active:scale-95 transition-all">قبول</button>
                                <button onClick={() => handleAdmissionAction(user, 'reject')} disabled={actionLoading} className="px-5 py-2.5 bg-red-50 text-red-500 rounded-xl text-[10px] font-black active:scale-95 transition-all">رفض</button>
                            </div>
                            <div className="text-right flex-1 px-4">
                                <h4 className="font-black text-sm dark:text-white">{user.name}</h4>
                                <div className="flex items-center justify-end gap-2 mt-1">
                                    <span className={`text-[8px] font-black px-2 py-0.5 rounded-md uppercase ${user.academic_id ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
                                        {user.academic_id ? 'طالب جديد' : 'كادر تعليمي'}
                                    </span>
                                    <span className="text-[8px] text-gray-400 font-bold uppercase">{user.academic_id || user.role}</span>
                                </div>
                            </div>
                            <img src={user.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} className="w-14 h-14 rounded-2xl object-cover" />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 pt-3 border-t dark:border-gray-800">
                            <button onClick={async () => {
                                const snap = await get(ref(db, `sys/users/profiles/${user.id}/private_school_data`));
                                const url = snap.val()?.face_fingerprint_url;
                                if (url) { setModalData({ url, title: 'بصمة الوجه الأمنية' }); setModalType('view_document'); setShowModal(true); }
                                else alert('لا يوجد مستند');
                            }} className="flex items-center justify-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-[9px] font-black text-gray-500 hover:text-primary transition-colors"><ImageIcon className="w-3.5 h-3.5" /> بصمة الوجه</button>
                            
                            <button onClick={async () => {
                                const snap = await get(ref(db, `sys/users/profiles/${user.id}/private_school_data`));
                                const url = snap.val()?.id_document_url;
                                if (url) { setModalData({ url, title: 'وثيقة إثبات الهوية' }); setModalType('view_document'); setShowModal(true); }
                                else alert('لا يوجد مستند');
                            }} className="flex items-center justify-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-[9px] font-black text-gray-500 hover:text-primary transition-colors"><FileText className="w-3.5 h-3.5" /> وثيقة الهوية</button>
                        </div>
                    </div>
                ))}
                {stats.pendingCount === 0 && <EmptyState icon={BadgeCheck} message="تمت معالجة كافة طلبات الانضمام" />}
            </div>
        </div>
      );

      case 'students': {
        const filtered = students.filter(s => (s.name?.toLowerCase().includes(q) || s.academic_id?.toString().includes(q)) && s.status === 'active');
        return (
          <div className="space-y-4 animate-fade-in pb-32">
            {filtered.map(student => (
              <div key={student.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm group hover:border-primary/30 transition-all">
                <div className="flex gap-2">
                  <button onClick={() => { setModalData(student); setModalType('edit_student'); setShowModal(true); }} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete('students', student.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="text-right flex-1 px-4">
                  <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{student.name}</h4>
                  <p className="text-[10px] text-gray-400 font-bold mb-2">ID: {student.academic_id} • {getGradeName(student.grade_id)}</p>
                  <div className="flex justify-end gap-1.5">
                     <button onClick={() => { setModalData(student); setModalType('finance'); setShowModal(true); }} className="text-[9px] font-black bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 px-3 py-1 rounded-lg uppercase tracking-wider">المالية</button>
                     <span className="text-[9px] font-black px-3 py-1 rounded-lg uppercase tracking-widest bg-primary/10 text-primary">نشط</span>
                  </div>
                </div>
                <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 p-0.5">
                  <img src={student.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.id}`} className="w-full h-full object-cover rounded-[0.9rem]" alt={student.name} />
                </div>
              </div>
            ))}
            {filtered.length === 0 && <EmptyState icon={Users} message="لا يوجد طلاب نشطين يطابقون البحث" />}
          </div>
        );
      }

      case 'staff': {
        const filtered = staff.filter(s => (s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q)) && s.status === 'active');
        return (
          <div className="space-y-4 animate-fade-in pb-32">
            {filtered.map(member => (
              <div key={member.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm group hover:border-primary/30 transition-all">
                <div className="flex gap-2">
                  <button onClick={() => { setModalData(member); setModalType('edit_staff'); setShowModal(true); }} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete('staff', member.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="text-right flex-1 px-4">
                  <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{member.name}</h4>
                  <p className="text-[10px] text-gray-400 font-bold mb-2">{member.email || member.role}</p>
                  <div className="flex justify-end gap-1.5">
                     <span className={`text-[9px] font-black px-3 py-1 rounded-lg uppercase tracking-wider ${member.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-primary/10 text-primary'}`}>
                         {member.role === 'admin' ? 'مشرف' : 'معلم'}
                     </span>
                     {member.subject && <span className="text-[9px] font-black bg-gray-100 dark:bg-gray-800 text-gray-500 px-3 py-1 rounded-lg">{member.subject}</span>}
                  </div>
                </div>
                <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 p-0.5">
                  <img src={member.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.id}`} className="w-full h-full object-cover rounded-[0.9rem]" alt={member.name} />
                </div>
              </div>
            ))}
            {filtered.length === 0 && <EmptyState icon={Briefcase} message="لا يوجد كادر نشط حالياً" />}
          </div>
        );
      }

      case 'curriculum': {
        const filtered = curriculum.filter(c => c.name?.toLowerCase().includes(q));
        return (
          <div className="space-y-4 animate-fade-in pb-32">
            {filtered.map(c => (
              <div key={c.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-amber-300 transition-all">
                <button onClick={() => handleDelete('curriculum', c.id)} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                <div className="text-right flex-1 px-4">
                  <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{c.name}</h4>
                  <div className="flex justify-end gap-2 mt-1">
                      {c.teacher_id && <span className="text-[8px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">المعلم: {staff.find(s=>s.id===c.teacher_id)?.name}</span>}
                      <span className="text-[10px] font-black bg-amber-50 dark:bg-amber-900/20 text-amber-600 px-3 py-1 rounded-lg">{getGradeName(c.grade_id)}</span>
                  </div>
                </div>
                <div className="w-14 h-14 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center text-amber-500 shadow-inner">
                  <BookOpen className="w-6 h-6" />
                </div>
              </div>
            ))}
            {filtered.length === 0 && <EmptyState icon={BookOpen} message="لم يتم إضافة مواد دراسية بعد" />}
          </div>
        );
      }

      case 'timetable': return (
        <div className="space-y-6 animate-fade-in pb-32">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm">
            <h3 className="font-black text-gray-800 dark:text-white mb-6 flex items-center justify-center gap-2 text-base">
              <Calendar className="w-6 h-6 text-primary" />
              الجداول الدراسية الأسبوعية
            </h3>
            <div className="space-y-6">
              {stages.map((s) => Object.values(s.grades || {}).map((g) => (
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

      case 'financials': {
        const activeStudents = students.filter(s => s.status === 'active');
        return (
          <div className="space-y-4 animate-fade-in pb-32">
             <div className="bg-gradient-to-br from-emerald-600 to-green-700 p-7 rounded-[2.5rem] text-white shadow-xl shadow-green-500/20 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16 blur-3xl"></div>
                 <h3 className="font-black mb-8 text-center text-lg flex items-center justify-center gap-2"><DollarSign className="w-6 h-6" /> التقارير المالية</h3>
                 <div className="grid grid-cols-2 gap-4">
                     <div className="bg-white/10 backdrop-blur-md p-5 rounded-3xl border border-white/20 text-center">
                         <span className="block text-[10px] font-black text-emerald-100 uppercase mb-1">المحصل</span>
                         <span className="text-xl font-black">{stats.revenue.toLocaleString()}</span>
                     </div>
                     <div className="bg-black/10 backdrop-blur-md p-5 rounded-3xl border border-black/10 text-center">
                         <span className="block text-[10px] font-black text-red-200 uppercase mb-1">المتأخرات</span>
                         <span className="text-xl font-black text-red-100">{stats.pendingFees.toLocaleString()}</span>
                     </div>
                 </div>
             </div>
             
             <div className="space-y-3">
                <div className="flex items-center justify-between px-2 mt-6 mb-4">
                    <button className="text-[10px] font-black text-primary flex items-center gap-1"><Download className="w-3.5 h-3.5" /> تصدير الكشف</button>
                    <h4 className="font-black text-sm text-gray-800 dark:text-white">كشف حسابات الطلاب</h4>
                </div>
                {activeStudents.map(s => {
                   const remaining = Number(s.financials?.remaining) || 0;
                   const isClear = remaining <= 0;
                   return (
                     <button key={s.id} onClick={() => { setModalData(s); setModalType('finance'); setShowModal(true); }} className="w-full bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-primary/30 transition-all group active:scale-95">
                        <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl border ${isClear ? 'bg-green-50 dark:bg-green-900/20 text-green-600 border-green-100 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 text-red-500 border-red-100 dark:border-red-800'}`}>
                            {isClear ? 'مكتمل' : 'متأخر'}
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

      case 'live': return (
        <div className="space-y-4 animate-fade-in pb-32">
            <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-[2.5rem] border border-red-100 dark:border-red-800 flex items-center justify-between shadow-sm">
                <div className="text-right">
                    <h3 className="text-base font-black text-red-700 dark:text-red-400 mb-1">مركز البث المباشر</h3>
                    <p className="text-[10px] font-bold text-red-500">إدارة الحصص التفاعلية لجميع الصفوف</p>
                </div>
                <div className="w-14 h-14 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center shadow-inner"><Video className="w-7 h-7 text-red-500" /></div>
            </div>
            
            {liveSessions.map(session => (
                <div key={session.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-red-300 transition-all">
                    <button onClick={() => handleDelete('live_sessions', session.id)} className="p-3 text-red-400 bg-red-50 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                    <div className="text-right flex-1 px-4">
                        <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{session.title}</h4>
                        <p className="text-[10px] font-bold text-gray-400">{session.teacher_name || 'مشرف النظام'} • {getGradeName(session.grade_id)}</p>
                        <span className="inline-block mt-2 text-[9px] font-black bg-red-100 text-red-600 px-3 py-1 rounded-lg uppercase tracking-widest border border-red-200 animate-pulse">{session.start_time || 'جاري الآن'}</span>
                    </div>
                </div>
            ))}
            {liveSessions.length === 0 && <EmptyState icon={Video} message="لا توجد حصص بث مباشر مجدولة" />}
        </div>
      );

      case 'exams': return (
        <div className="space-y-4 animate-fade-in pb-32">
           <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-800 flex items-center justify-between shadow-sm">
                <div className="text-right">
                    <h3 className="text-base font-black text-indigo-700 dark:text-indigo-400 mb-1">مركز الاختبارات</h3>
                    <p className="text-[10px] font-bold text-indigo-500">تنظيم مواعيد الامتحانات والتقييمات</p>
                </div>
                <div className="w-14 h-14 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center shadow-inner"><FileCheck className="w-7 h-7 text-indigo-500" /></div>
            </div>
            {exams.map(exam => (
                <div key={exam.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm hover:border-indigo-300 transition-all">
                    <button onClick={() => handleDelete('exams', exam.id)} className="p-3 text-red-400 bg-red-50 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                    <div className="text-right flex-1 px-4">
                        <h4 className="font-black text-sm text-gray-800 dark:text-white mb-1">{exam.title}</h4>
                        <p className="text-[10px] font-bold text-gray-400 mb-2">{getGradeName(exam.grade_id)}</p>
                        <span className="inline-block text-[10px] font-black bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl border border-indigo-100"><Calendar className="w-3 h-3 inline mr-1" /> {exam.date}</span>
                    </div>
                </div>
            ))}
            {exams.length === 0 && <EmptyState icon={FileCheck} message="لا يوجد جدول امتحانات حالي" />}
        </div>
      );

      case 'announcements': return (
        <div className="space-y-4 animate-fade-in pb-32">
           {announcements.map(ann => (
              <div key={ann.id} className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden group">
                 <div className="absolute top-0 right-0 w-2 h-full bg-primary group-hover:w-3 transition-all"></div>
                 <button onClick={() => handleDelete('announcements', ann.id)} className="absolute top-4 left-4 p-2 text-red-300 hover:text-red-500 bg-red-50 rounded-xl transition-all"><Trash2 className="w-4 h-4" /></button>
                 <div className="text-right pr-4">
                    <span className="text-[8px] font-black text-primary bg-primary/10 px-3 py-1 rounded-full uppercase tracking-widest">{new Date(ann.date_posted).toLocaleDateString()}</span>
                    <h4 className="font-black text-base text-gray-800 dark:text-white mt-3 mb-2">{ann.title}</h4>
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">{ann.content}</p>
                 </div>
              </div>
           ))}
           {announcements.length === 0 && <EmptyState icon={ShieldCheck} message="لا توجد إعلانات نشطة للمدرسة" />}
        </div>
      );

      case 'invites': return (
        <div className="space-y-4 animate-fade-in pb-32">
           <div className="bg-blue-600 p-7 rounded-[2.5rem] text-white shadow-xl shadow-blue-500/20 flex items-center justify-between">
               <div className="text-right">
                   <h3 className="font-black text-lg">نظام الدعوات الآمن</h3>
                   <p className="text-[10px] opacity-80 font-bold">أكواد انضمام مشفرة بحد استخدام زمني</p>
               </div>
               <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                   <Key className="w-7 h-7" />
               </div>
           </div>

           <div className="space-y-3">
              {invites.map(invite => {
                 const isExpired = invite.expires_at < Date.now();
                 const isFull = invite.current_uses >= invite.max_uses;
                 return (
                   <div key={invite.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm relative overflow-hidden group">
                      <div className="flex gap-2">
                        <button onClick={() => handleDelete('invites', invite.id)} className="p-3 text-red-400 bg-red-50 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                      </div>
                      <div className="text-right flex-1 px-4">
                        <div className="flex items-center justify-end gap-2 mb-1">
                           <span className={`text-[8px] font-black px-2 py-0.5 rounded-md uppercase ${isExpired || isFull ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                               {isExpired ? 'منتهي' : isFull ? 'مكتمل' : 'نشط'}
                           </span>
                           <h4 className="font-mono font-black text-primary text-base tracking-tighter">{invite.code}</h4>
                           <button 
                             onClick={(e) => {
                               e.stopPropagation();
                               navigator.clipboard.writeText(invite.code);
                               setCopiedCode(invite.code);
                               setTimeout(() => setCopiedCode(null), 2000);
                             }}
                             className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-primary"
                           >
                             {copiedCode === invite.code ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                           </button>
                        </div>
                        <p className="text-[10px] text-gray-500 font-bold">
                           {invite.role === 'teacher' ? 'كود معلمين' : invite.role === 'student' ? 'كود طلاب' : 'كود أولياء أمور'} 
                           {invite.target_class_id && ` • ${getGradeName(invite.target_class_id)}`}
                        </p>
                        <div className="flex justify-end gap-3 mt-2">
                            <span className="text-[9px] font-black text-gray-400 flex items-center gap-1"><Users className="w-3 h-3" /> {invite.current_uses} / {invite.max_uses}</span>
                            <span className="text-[9px] font-black text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(invite.expires_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                   </div>
                 );
              })}
              {invites.length === 0 && <EmptyState icon={Key} message="لم تقم بتوليد أي أكواد دعوة بعد" />}
           </div>
        </div>
      );

      case 'settings': return (
        <div className="space-y-6 animate-fade-in pb-32">
           <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
              <h3 className="font-black text-gray-800 dark:text-white flex items-center justify-end gap-2 text-base"><Settings className="w-5 h-5 text-primary" /> إعدادات المدرسة</h3>
              
              {currentSchool?.location && (
                <div className="relative w-full h-40 rounded-[2rem] overflow-hidden border border-gray-100 dark:border-gray-800 shadow-inner group">
                    <img src={`https://api.maptiler.com/maps/streets-v2/static/${currentSchool.location.lng},${currentSchool.location.lat},15/600x300.png?key=${API_KEY}&attribution=false`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="Location" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4">
                        <div className="flex items-center gap-2 text-white">
                            <MapPin className="w-4 h-4 text-emerald-400" />
                            <span className="text-xs font-black">موقع المدرسة المعتمد</span>
                        </div>
                    </div>
                </div>
              )}

              <div className="space-y-4 text-right p-5 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-2 px-2">
                      <div className="flex items-center gap-2 text-emerald-600"><Navigation className="w-4 h-4" /><h4 className="text-[10px] font-black uppercase">إحداثيات الموقع</h4></div>
                      <button onClick={() => setShowLocationPicker(true)} className="bg-primary text-white px-4 py-1.5 rounded-xl text-[10px] font-black shadow-lg shadow-primary/20 active:scale-95">تحديث الموقع</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1"><label className="text-[9px] font-black text-gray-400 mr-2 uppercase tracking-tighter">Latitude</label><input type="number" defaultValue={currentSchool?.location?.lat || ''} onBlur={async(e) => { const lat = parseFloat(e.target.value); if (!isNaN(lat)) await update(ref(db, `edu/priv_sch/list/${selectedSchoolId}/location`), { lat }); }} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-700 text-center font-mono text-xs font-black text-primary outline-none" /></div>
                      <div className="space-y-1"><label className="text-[9px] font-black text-gray-400 mr-2 uppercase tracking-tighter">Longitude</label><input type="number" defaultValue={currentSchool?.location?.lng || ''} onBlur={async(e) => { const lng = parseFloat(e.target.value); if (!isNaN(lng)) await update(ref(db, `edu/priv_sch/list/${selectedSchoolId}/location`), { lng }); }} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-700 text-center font-mono text-xs font-black text-primary outline-none" /></div>
                  </div>
              </div>

              <div className="space-y-2 text-right">
                  <label className="text-[10px] font-black text-gray-400 uppercase mr-2">كود تعريف المدرسة (للانضمام)</label>
                  <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700">
                      <input type="text" defaultValue={currentSchool?.school_code || ''} onBlur={async(e) => { const newCode = e.target.value.toUpperCase().trim(); if(newCode) await update(ref(db, `edu/priv_sch/list/${selectedSchoolId}`), { school_code: newCode }); }} className="flex-1 bg-transparent text-right font-mono font-black text-primary outline-none" placeholder="ELITE-2026" />
                      <Building2 className="w-5 h-5 text-gray-300" />
                  </div>
              </div>

              <div className="space-y-2 text-right">
                  <label className="text-[10px] font-black text-gray-400 uppercase mr-2">رسالة الترحيب للطلاب</label>
                  <textarea defaultValue={currentSchool?.welcome_msg || ''} onBlur={async(e) => await update(ref(db, `edu/priv_sch/list/${selectedSchoolId}`), { welcome_msg: e.target.value })} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl text-right font-black text-sm min-h-[120px] outline-none focus:border-primary/50 dark:text-white" placeholder="اكتب رسالة ترحيبية..." />
              </div>
           </div>
        </div>
      );

      default: return null;
    }
  };

  // --- Main Layout ---
  if (!selectedSchoolId && !loading) {
    return (
      <div className="w-full max-w-md mx-auto bg-[#F8FAFF] dark:bg-gray-950 min-h-screen flex flex-col p-6 pt-12" dir={dir}>
        <div className="flex items-center justify-between mb-8">
          <button onClick={onBack} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
             {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
          </button>
          <div className="text-right">
             <h1 className="text-xl font-black text-gray-800 dark:text-white">اختر المدرسة</h1>
             <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">Management Portal</p>
          </div>
        </div>
        <div className="relative mb-6">
           <input type="text" placeholder="ابحث عن المدرسة..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full h-14 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-5 pr-12 text-right text-xs font-bold outline-none shadow-sm dark:text-white" />
           <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        </div>
        <div className="space-y-4 overflow-y-auto no-scrollbar pb-10">
           {schools.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).map(school => (
              <button key={school.id} onClick={() => setSelectedSchoolId(school.id)} className="w-full p-5 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group active:scale-[0.98] transition-all">
                 <ChevronLeft className={`w-5 h-5 text-gray-300 group-hover:text-primary transition-colors ${dir === 'rtl' ? '' : 'rotate-180'}`} />
                 <div className="text-right flex-1 px-4">
                    <h3 className="font-black text-gray-800 dark:text-white text-sm">{school.name}</h3>
                    <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-tighter">{school.city}</p>
                 </div>
                 <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center text-primary overflow-hidden shadow-inner border border-gray-50 dark:border-gray-700">{school.logo ? <img src={school.logo} className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7" />}</div>
              </button>
           ))}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
        <div className="w-full max-w-md mx-auto h-screen flex flex-col items-center justify-center bg-white dark:bg-gray-950">
            <div className="w-20 h-20 bg-primary/5 rounded-[2.5rem] flex items-center justify-center mb-4">
                <RefreshCw className="w-10 h-10 animate-spin text-primary" />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">جاري التحميل...</p>
        </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-[#F8FAFF] dark:bg-gray-950 min-h-screen relative overflow-hidden flex flex-col" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-5 pt-12 sticky top-0 z-30 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={() => selectedSchoolId && schoolId ? onBack() : setSelectedSchoolId('')} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-gray-100 transition-all active:scale-90 shadow-sm">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
        </button>
        <div className="text-right flex-1 px-4">
           <h1 className="text-lg font-black text-gray-800 dark:text-white leading-none">لوحة الإدارة</h1>
           <div className="flex items-center justify-end gap-1.5 mt-1.5">
               <span className="text-[10px] text-primary font-black uppercase tracking-widest">{currentSchool?.name || '...' }</span>
               <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
           </div>
        </div>
        <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center text-primary overflow-hidden shadow-inner border border-primary/10">
           {currentSchool?.logo ? <img src={currentSchool.logo} className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7" />}
        </div>
      </div>

      <div className="p-4 space-y-6 flex-1 overflow-y-auto no-scrollbar">
        
        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-gray-900 p-2 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex gap-1 overflow-x-auto no-scrollbar shadow-sm">
          <TabButton id="dashboard" label="الرئيسية" icon={Layout} />
          <TabButton id="admission" label="القبول" icon={UserPlus} />
          <TabButton id="students" label="الطلاب" icon={Users} />
          <TabButton id="staff" label="الكادر" icon={Briefcase} />
          <TabButton id="curriculum" label="المواد" icon={BookOpen} />
          <TabButton id="timetable" label="الجداول" icon={Calendar} />
          <TabButton id="exams" label="امتحانات" icon={FileCheck} />
          <TabButton id="live" label="بث مباشر" icon={Video} />
          <TabButton id="financials" label="المالية" icon={CreditCard} />
          <TabButton id="announcements" label="إعلانات" icon={ShieldCheck} />
          <TabButton id="invites" label="دعوات" icon={Key} />
          <TabButton id="settings" label="إعدادات" icon={Settings} />
        </div>

        {/* Action Bar */}
        {['students', 'staff', 'curriculum', 'exams', 'live', 'announcements', 'invites'].includes(activeTab) && (
          <div className="flex gap-2 animate-slide-up">
            <button 
              onClick={() => { 
                setModalData({}); 
                let type = activeTab === 'curriculum' ? 'subject' : activeTab === 'live' ? 'live' : activeTab === 'announcements' ? 'announcement' : activeTab === 'students' ? 'student' : activeTab === 'staff' ? 'staff' : activeTab === 'invites' ? 'invites' : 'exam';
                setModalType(`add_${type}`);
                setShowModal(true); 
              }} 
              className="p-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl shadow-xl active:scale-90 transition-transform"
            >
              <Plus className="w-6 h-6" />
            </button>
            <div className="flex-1 relative">
              <input type="text" placeholder="البحث السريع..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full h-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-5 pr-12 text-right text-xs font-black outline-none shadow-sm dark:text-white" />
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            </div>
          </div>
        )}

        {renderContent()}

      </div>

      {/* --- Unified Modal System --- */}
      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-8 shadow-2xl animate-slide-up relative border border-white/20 dark:border-gray-800 max-h-[90vh] overflow-y-auto no-scrollbar">
            
            <button onClick={() => { setShowModal(false); setSelectedFile(null); }} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:rotate-90 transition-transform">
                <X className="w-6 h-6 text-gray-500" />
            </button>
            <h2 className="text-xl font-black text-gray-800 dark:text-white mb-8 text-right border-b dark:border-gray-800 pb-4">
              {modalType === 'finance' ? 'تحديث السجل المالي' : modalType === 'view_document' ? 'استعراض المستندات' : 'إدخال بيانات'}
            </h2>

            <div className="space-y-5">
              
              {/* Photo Upload for Student/Staff */}
              {(modalType.includes('student') || modalType.includes('staff')) && (
                  <div className="flex flex-col items-center mb-6">
                      <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-[2rem] flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-300 dark:border-gray-700 relative group">
                          {selectedFile ? (
                              <img src={URL.createObjectURL(selectedFile)} className="w-full h-full object-cover" alt="Preview" />
                          ) : modalData.photo ? (
                              <img src={modalData.photo} className="w-full h-full object-cover" alt="Existing" />
                          ) : (
                              <Camera className="w-8 h-8 text-gray-400" />
                          )}
                          <input type="file" accept="image/*" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" />
                      </div>
                      <p className="text-[9px] font-black text-primary mt-2 uppercase">تغيير الصورة الشخصية</p>
                  </div>
              )}

              {/* Form Fields for Students/Staff */}
              {(modalType.includes('student') || modalType.includes('staff')) && (
                <>
                  <div className="space-y-1.5 text-right">
                    <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الاسم بالكامل</label>
                    <input type="text" value={modalData.name || ''} onChange={e => handleInputChange('name', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right font-black outline-none border-2 border-transparent focus:border-primary/30 dark:text-white" placeholder="الاسم الرباعي..." />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">{modalType.includes('student') ? 'رقم القيد' : 'المسمى الوظيفي'}</label>
                        <input type="text" value={modalType.includes('student') ? (modalData.academic_id || '') : (modalData.role || '')} onChange={e => handleInputChange(modalType.includes('student') ? 'academic_id' : 'role', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-center font-black outline-none dark:text-white" placeholder="..." />
                      </div>
                      <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الصف الدراسي</label>
                        <select value={modalData.grade_id || ''} onChange={e => handleInputChange('grade_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-black outline-none dark:text-white">
                          <option value="">اختر...</option>
                          {stages.map((s) => Object.values(s.grades||{}).map((g) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                        </select>
                      </div>
                  </div>
                  <button onClick={() => { modalData.status = 'active'; handleSave(modalType.includes('student') ? 'students' : 'staff'); }} disabled={actionLoading || isUploading} className="w-full py-5 mt-4 bg-primary text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2">
                     {actionLoading || isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} حفظ البيانات
                  </button>
                </>
              )}

              {modalType === 'finance' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">إجمالي الرسوم</label>
                        <input type="number" value={modalData.financials?.total_fees || ''} onChange={e => setModalData((p:any) => ({...p, financials: {...p.financials, total_fees: e.target.value}}))} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-center font-black outline-none dark:text-white" />
                     </div>
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">المدفوع حالياً</label>
                        <input type="number" value={modalData.financials?.paid || ''} onChange={e => setModalData((p:any) => ({...p, financials: {...p.financials, paid: e.target.value}}))} className="w-full p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl text-center font-black text-emerald-600 outline-none" />
                     </div>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-3xl text-center">
                      <span className="text-[10px] font-black text-gray-400 uppercase block mb-1">المتبقي المطلوب</span>
                      <span className="text-xl font-black text-red-500">{(Number(modalData.financials?.total_fees || 0) - Number(modalData.financials?.paid || 0)).toLocaleString()} SDG</span>
                  </div>
                  <button onClick={handleFinanceUpdate} disabled={actionLoading} className="w-full py-5 mt-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-all">
                      تحديث السجل المالي
                  </button>
                </>
              )}

              {modalType === 'add_subject' && (
                <>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">اسم المادة</label>
                     <input type="text" value={modalData.name || ''} onChange={e => handleInputChange('name', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right font-black outline-none dark:text-white" />
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">المعلم المشرف</label>
                     <select value={modalData.teacher_id || ''} onChange={e => handleInputChange('teacher_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-black outline-none dark:text-white">
                        <option value="">غير محدد</option>
                        {staff.filter(s=>s.role==='teacher').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                     </select>
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الصف الدراسي</label>
                     <select value={modalData.grade_id || ''} onChange={e => handleInputChange('grade_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-black outline-none dark:text-white">
                        <option value="">اختر الصف...</option>
                        {stages.map((s) => Object.values(s.grades||{}).map((g) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                     </select>
                  </div>
                  <button onClick={() => handleSave('curriculum')} disabled={actionLoading} className="w-full py-5 mt-4 bg-primary text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-all">إدراج في المنهج</button>
                </>
              )}

              {modalType === 'view_document' && (
                  <div className="flex flex-col items-center">
                      <div className="w-full h-64 bg-gray-50 dark:bg-gray-800 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 overflow-hidden mb-6 relative shadow-inner">
                          <img src={modalData.url} alt="Document" className="w-full h-full object-contain" />
                      </div>
                      <p className="text-sm text-primary font-black mb-6 uppercase tracking-widest">{modalData.title}</p>
                      <button onClick={() => setShowModal(false)} className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-all">إغلاق</button>
                  </div>
              )}

              {(modalType === 'add_exam' || modalType === 'add_live') && (
                 <>
                   <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">العنوان</label>
                     <input type="text" value={modalData.title || ''} onChange={e => handleInputChange('title', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none dark:text-white" />
                   </div>
                   <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الصف المستهدف</label>
                     <select value={modalData.grade_id || ''} onChange={e => handleInputChange('grade_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none dark:text-white">
                        <option value="">اختر...</option>
                        {stages.map((s) => Object.values(s.grades||{}).map((g) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                     </select>
                   </div>
                   <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">{modalType === 'add_exam' ? 'التاريخ' : 'وقت البدء'}</label>
                     <input type={modalType === 'add_exam' ? 'date' : 'datetime-local'} value={modalData.date || modalData.start_time || ''} onChange={e => handleInputChange(modalType === 'add_exam' ? 'date' : 'start_time', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-center font-black outline-none dark:text-white" />
                   </div>
                   <button onClick={() => handleSave(modalType === 'add_exam' ? 'exams' : 'live_sessions')} disabled={actionLoading} className={`w-full py-5 mt-4 text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-transform ${modalType === 'add_exam' ? 'bg-indigo-600 shadow-indigo-600/30' : 'bg-red-600 shadow-red-600/30'}`}>
                     حفظ الجدولة
                  </button>
                 </>
              )}

              {modalType === 'add_announcement' && (
                <>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">العنوان</label>
                     <input type="text" value={modalData.title || ''} onChange={e => handleInputChange('title', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none dark:text-white" placeholder="هام وعاجل..." />
                  </div>
                  <div className="space-y-1.5 text-right">
                     <label className="text-[10px] font-black text-gray-400 uppercase mr-3">التفاصيل</label>
                     <textarea value={modalData.content || ''} onChange={e => handleInputChange('content', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-bold text-sm min-h-[150px] outline-none dark:text-white" placeholder="اكتب نص الإعلان هنا..." />
                  </div>
                  <button onClick={() => { modalData.date_posted = Date.now(); handleSave('announcements'); }} disabled={actionLoading || !modalData.title} className="w-full py-5 mt-4 bg-primary text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-primary/30 active:scale-95 transition-transform">نشر الإعلان للجميع</button>
                </>
              )}
              
              {modalType === 'add_invites' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">نوع الكود</label>
                        <select value={modalData.role || 'student'} onChange={e => handleInputChange('role', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none dark:text-white">
                           <option value="student">طالب</option><option value="teacher">معلم</option><option value="parent">ولي أمر</option>
                        </select>
                     </div>
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الصف</label>
                        <select value={modalData.target_class_id || ''} onChange={e => handleInputChange('target_class_id', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right text-xs font-black outline-none dark:text-white">
                           <option value="">عام</option>
                           {stages.map((s) => Object.values(s.grades||{}).map((g) => <option key={g.id} value={g.id}>{s.label} - {g.name}</option>))}
                        </select>
                     </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الاستخدامات</label>
                        <input type="number" value={modalData.max_uses || 10} onChange={e => handleInputChange('max_uses', Number(e.target.value))} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-center font-black outline-none dark:text-white" />
                     </div>
                     <div className="space-y-1.5 text-right">
                        <label className="text-[10px] font-black text-gray-400 uppercase mr-3">الصلاحية (أيام)</label>
                        <input type="number" value={modalData.expiry_days || 7} onChange={e => handleInputChange('expiry_days', Number(e.target.value))} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-center font-black outline-none dark:text-white" />
                     </div>
                  </div>
                  <button onClick={() => { const code = generateInviteCode(modalData.role || 'student'); const expiry = Date.now() + (Number(modalData.expiry_days || 7) * 24 * 60 * 60 * 1000); const inviteData = { ...modalData, code, id: code, expires_at: expiry, current_uses: 0, max_uses: Number(modalData.max_uses || 10), created_at: Date.now() }; setModalData(inviteData); handleSave('invites', code); }} disabled={actionLoading} className="w-full py-5 mt-6 bg-blue-600 text-white rounded-[2rem] font-black text-sm shadow-xl shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-3">توليد وحفظ الكود</button>
                </>
              )}

              {modalType === 'add_schedule' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5 text-right"><label className="text-[10px] font-black text-gray-400 uppercase mr-3">اليوم</label><select value={modalData.day || ''} onChange={e => handleInputChange('day', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none dark:text-white"><option value="">اختر...</option>{['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                     <div className="space-y-1.5 text-right"><label className="text-[10px] font-black text-gray-400 uppercase mr-3">الوقت</label><input type="time" value={modalData.time || ''} onChange={e => handleInputChange('time', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-center font-black outline-none dark:text-white" /></div>
                  </div>
                  <div className="space-y-1.5 text-right"><label className="text-[10px] font-black text-gray-400 uppercase mr-3">المادة</label><select value={modalData.subject || ''} onChange={e => handleInputChange('subject', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none dark:text-white"><option value="">اختر...</option>{curriculum.filter(c => c.grade_id === modalData.grade_id).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
                  <div className="space-y-1.5 text-right"><label className="text-[10px] font-black text-gray-400 uppercase mr-3">المعلم</label><input type="text" value={modalData.teacher || ''} onChange={e => handleInputChange('teacher', e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] text-right font-black outline-none dark:text-white" /></div>
                  <button onClick={() => handleSave(`schedule/${modalData.grade_id}/${modalData.day}`, `slot_${Date.now()}`)} disabled={actionLoading || !modalData.day || !modalData.time} className="w-full py-5 mt-4 bg-gray-900 dark:bg-white dark:text-gray-900 text-white rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-all">إدراج في الجدول</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Location Picker */}
      <LocationPickerModal 
        isOpen={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        initialCoords={currentSchool?.location}
        onSelect={async(lat, lng) => { await update(ref(db, `edu/priv_sch/list/${selectedSchoolId}/location`), { lat, lng }); alert("تم تحديث الموقع 📍"); }}
      />
    </div>
  );
};

export default PrivateSchoolDashboard;
