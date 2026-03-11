import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Building2, Layers, Users, Edit3, Trash2, Plus, Save, X, 
  ChevronLeft, Loader2, GraduationCap, ShieldCheck, UserX, UserCheck, 
  Settings, Database, FileText, Activity, Smartphone, Check,
  ToggleLeft, ToggleRight, Palette, ArrowRight, DollarSign, TrendingUp,
  Briefcase, Calculator, History, ShieldAlert, MapPin, Target, Eye,
  Search, Info, UserPlus, Lock, Ban, UserMinus, FileSpreadsheet,
  Download, Filter, PieChart, BarChart3, AlertTriangle, Key
} from 'lucide-react';
import { ref, onValue, update, get, serverTimestamp, remove, push } from 'firebase/database';
import { db, sendPasswordResetEmail, auth } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { UniversityAdminRole } from '../../types';

interface DeanDashboardProps {
  userData: any;
  onBack: () => void;
}

const DeanDashboard: React.FC<DeanDashboardProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  
  // 1. الأمان والصلاحيات
  const universityId = userData?.university_data?.university_id || userData?.tetcher?.university_data?.university_id;
  const collegeId = userData?.university_data?.college_id || userData?.tetcher?.university_data?.college_id;
  const userRole = userData?.admin_role;
  const isDean = userRole === UniversityAdminRole.DEAN;
  const isViceDean = userRole === UniversityAdminRole.VICE_DEAN;

  if (!universityId || !collegeId) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-8 text-center bg-white dark:bg-gray-950">
         <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full flex items-center justify-center mb-6">
            <ShieldAlert className="w-10 h-10" />
         </div>
         <h2 className="text-xl font-black text-gray-800 dark:text-white">بياناتك الجامعية غير مكتملة</h2>
         <p className="text-xs text-gray-500 mt-2 max-w-xs leading-relaxed">لم يتم العثور على مرجع (جامعة/كلية) في بروفايلك. يرجى التواصل مع الإدارة العليا لربط حسابك.</p>
         <button onClick={onBack} className="mt-8 px-10 py-3 bg-gray-900 text-white rounded-2xl font-black text-xs shadow-xl active:scale-95">رجوع للرئيسية</button>
      </div>
    );
  }

  // 2. الحالات (States)
  const [loading, setLoading] = useState(true);
  const [university, setUniversity] = useState<any>(null);
  const [college, setCollege] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'departments' | 'students' | 'staff' | 'programs' | 'finances' | 'reports'>('info');
  const [uploading, setUploading] = useState<{ logo: number; image: number }>({ logo: 0, image: 0 });
  const [uniBranding, setUniBranding] = useState({ logo: '', primary: '#1e3a8a' });
  
  // Identity & College Data
  const [isEditingCollege, setIsEditingCollege] = useState(false);
  const [collegeData, setCollegeData] = useState({
    name: '',
    logo: '',
    image: '',
    themeColor: '#2563eb',
    location: '',
    description: '',
    vision: '',
    mission: ''
  });
  const [editingImage, setEditingImage] = useState<{ file: File | Blob | null; type: 'logo' | 'image'; previewUrl: string; scale: number; removeBg: boolean; } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Data States
  const [students, setStudents] = useState<any[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [staff, setStaff] = useState<any[]>([]);
  
  // Modals
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({ id: '', name: '', hod: '' });
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchForm, setBatchForm] = useState({ deptId: '', id: '', name: '' });
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [showBanModal, setShowBanModal] = useState(false);
  const [banForm, setBanForm] = useState({ duration: '7', reason: '', type: 'temporary' });
  
  // Stats per Department calculation
  const deptStats = useMemo(() => {
    const stats: Record<string, { studentCount: number; batchCount: number }> = {};
    if (college?.department) {
      Object.keys(college.department).forEach(dId => {
        const dept = college.department[dId];
        const studentCount = students.filter(s => s.university_data?.department_id === dId).length;
        stats[dId] = {
          studentCount,
          batchCount: dept.batches ? Object.keys(dept.batches).length : 0
        };
      });
    }
    return stats;
  }, [college, students]);
  
  // Finance States
  const [finData, setFinData] = useState({ profits: 0, collectedFees: 0, pendingFees: 0, facultySalaries: 0 });

  // 3. المساعدات (Helpers)
  const logAction = async (action: string, details: string) => {
    try {
      await push(ref(db, 'sys/system/logs/admin_activities'), {
        adminName: userData.display_name || 'Admin',
        adminUid: userData.uid || 'N/A',
        action,
        details,
        timestamp: serverTimestamp(),
        context: 'university_admin',
        universityId,
        collegeId
      });
    } catch (e) { console.error("Logging failed", e); }
  };

  const confirmSensitiveAction = (message: string, onConfirm: () => void) => {
    if (confirm(message)) {
      if (confirm("تأكيد نهائي: هل أنت متأكد حقاً؟")) {
        onConfirm();
      }
    }
  };

  // 4. جلب البيانات (Real-time Fetching)
  useEffect(() => {
    const unsub = onValue(ref(db, `edu/univ/universities_list/${universityId}`), (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setUniversity(data);
        if (data.branding) setUniBranding({ logo: data.branding.logo || '', primary: data.branding.primaryColor || '#1e3a8a' });
        
        const col = data.colleges?.[collegeId];
        setCollege(col);
        setCollegeData({
          name: col?.name_college || '',
          logo: col?.college_logo || '',
          image: col?.college_image || '',
          themeColor: col?.theme_color || '#2563eb',
          location: col?.location || '',
          description: col?.description || '',
          vision: col?.vision || '',
          mission: col?.mission || ''
        });
      }
      setLoading(false);
    });

    const unsubFin = onValue(ref(db, `edu/univ/finances/${universityId}`), (snap) => {
        if (snap.exists()) setFinData(snap.val());
    });

    return () => { unsub(); unsubFin(); };
  }, [universityId, collegeId]);

  useEffect(() => {
    if (activeTab === 'students') {
       const unsub = onValue(ref(db, `edu/univ/hub/${universityId}_${collegeId}/students`), (snap) => {
          setStudents(snap.exists() ? Object.values(snap.val()) : []);
       });
       return () => unsub();
    }
    if (activeTab === 'staff') {
       const unsub = onValue(ref(db, `edu/univ/staff/admins`), (snap) => {
          if (snap.exists()) {
            const allStaff = Object.values(snap.val());
            setStaff(allStaff.filter((s: any) => s.university_data?.college_id === collegeId));
          } else setStaff([]);
       });
       return () => unsub();
    }
  }, [activeTab, universityId, collegeId]);

  // 5. العمليات (Actions)
  const handleTelegramUpload = (fileBlob: Blob | File, type: 'logo' | 'image') => {
    const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
    const chatId = '1086351274';
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', fileBlob, type === 'logo' ? 'logo.png' : 'building.jpg');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.telegram.org/bot${botToken}/sendDocument`, true);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUploading(prev => ({ ...prev, [type]: Math.round((e.loaded / e.total) * 100) }));
    };
    xhr.onload = async () => {
      const data = JSON.parse(xhr.responseText);
      if (data.ok) {
        const fId = data.result.document.file_id;
        const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
        
        // التخزين المتوافق مع api/media.ts
        await update(ref(db, `sys/meta_data/safe_links/${shortId}`), { 
          id: shortId, 
          tele_file_id: fId, // الحقل المطلوب في api/media.ts
          name: type === 'logo' ? 'college_logo' : 'college_image',
          timestamp: serverTimestamp() 
        });

        const finalUrl = `${window.location.origin}/api/media?f=${shortId}`;
        if (type === 'logo') setCollegeData(prev => ({...prev, logo: finalUrl})); 
        else setCollegeData(prev => ({...prev, image: finalUrl}));
        
        setEditingImage(null);
        logAction('رفع وسائط', `تم رفع ${type === 'logo' ? 'شعار' : 'صورة'} جديدة للكلية`);
      }
      setUploading(prev => ({ ...prev, [type]: 0 }));
    };
    xhr.send(formData);
  };

  const handleUpdateCollegeIdentity = async () => {
    if (isViceDean) return alert("ليس لديك صلاحية تعديل الهوية البصرية. هذه الصلاحية للعميد فقط.");
    try {
      await update(ref(db, `edu/univ/universities_list/${universityId}/colleges/${collegeId}`), {
        name_college: collegeData.name,
        college_logo: collegeData.logo,
        college_image: collegeData.image,
        theme_color: collegeData.themeColor,
        location: collegeData.location,
        description: collegeData.description,
        vision: collegeData.vision,
        mission: collegeData.mission
      });
      setIsEditingCollege(false);
      logAction('تعديل بيانات الكلية', `تحديث معلومات وهيكل الكلية: ${collegeData.name}`);
      alert('تم حفظ البيانات بنجاح');
    } catch (e) { alert('خطأ في الحفظ'); }
  };

  const resetStudentPassword = async (email: string) => {
    if (!email) return alert("الطالب لا يملك بريداً إلكترونياً مسجلاً");
    try {
      await sendPasswordResetEmail(auth, email);
      logAction('إعادة تعيين كلمة مرور', `إرسال رابط استعادة لبريد: ${email}`);
      alert('تم إرسال رابط إعادة التعيين لبريد الطالب');
    } catch (e) { alert('فشل إرسال الرابط'); }
  };

  const handleBanStudent = async () => {
    if (!selectedStudent) return;
    const banUntil = banForm.type === 'permanent' ? 'permanent' : (Date.now() + (parseInt(banForm.duration) * 24 * 60 * 60 * 1000)).toString();
    const updates: any = {};
    updates[`edu/univ/hub/${universityId}_${collegeId}/students/${selectedStudent.user_id}/is_user_ban`] = "true";
    updates[`edu/univ/hub/${universityId}_${collegeId}/students/${selectedStudent.user_id}/ban_reason`] = banForm.reason;
    updates[`edu/univ/hub/${universityId}_${collegeId}/students/${selectedStudent.user_id}/ban_until`] = banUntil;
    updates[`sys/users/profiles/${selectedStudent.user_id}/is_user_ban`] = "true";
    
    await update(ref(db), updates);
    logAction('حظر طالب', `حظر الطالب ${selectedStudent.full_name} لسبب: ${banForm.reason}`);
    setShowBanModal(false);
    setSelectedStudent(null);
    alert('تم تنفيذ الحظر');
  };

  const unbanStudent = async (student: any) => {
    const updates: any = {};
    updates[`edu/univ/hub/${universityId}_${collegeId}/students/${student.user_id}/is_user_ban`] = "false";
    updates[`sys/users/profiles/${student.user_id}/is_user_ban`] = "false";
    await update(ref(db), updates);
    logAction('فك حظر', `إلغاء حظر الطالب ${student.full_name}`);
    alert('تم فك الحظر بنجاح');
  };

  const handleDeleteDepartment = (deptId: string) => {
    if (!isDean) return alert("هذه الصلاحية متوفرة للعميد فقط");
    const dept = college?.department?.[deptId];
    if (dept?.batches && Object.keys(dept.batches).length > 0) {
      return alert("لا يمكن حذف قسم يحتوي على دفعات/طلاب نشطين");
    }
    confirmSensitiveAction(`هل أنت متأكد من حذف قسم ${dept?.department_name} نهائياً؟`, async () => {
      await remove(ref(db, `edu/univ/universities_list/${universityId}/colleges/${collegeId}/department/${deptId}`));
      logAction('حذف قسم', `تم حذف القسم: ${dept?.department_name}`);
      alert("تم الحذف");
    });
  };

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'image') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setEditingImage({ file, type, previewUrl: reader.result as string, scale: 1, removeBg: false });
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!editingImage || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = editingImage.previewUrl;
    img.onload = () => {
      const size = editingImage.type === 'logo' ? 512 : 1024;
      canvas.width = size;
      canvas.height = editingImage.type === 'logo' ? size : (size * 9) / 16;
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      const ratio = Math.max(canvas.width / img.width, canvas.height / img.height);
      const sw = img.width * ratio * editingImage.scale;
      const sh = img.height * ratio * editingImage.scale;
      ctx?.drawImage(img, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh);
      if (editingImage.removeBg && editingImage.type === 'logo' && ctx) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < imageData.data.length; i += 4) {
          if (imageData.data[i] > 240 && imageData.data[i+1] > 240 && imageData.data[i+2] > 240) imageData.data[i+3] = 0;
        }
        ctx.putImageData(imageData, 0, 0);
      }
    };
  }, [editingImage]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-50 dark:bg-gray-950">
      <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
      <p className="text-xs font-black text-gray-400 uppercase tracking-widest">مزامنة مركز القيادة...</p>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-6 pb-24" dir={dir}>
      
      {/* 1. الترويسة العليا */}
      <div 
        className="p-4 pt-10 rounded-b-[3rem] shadow-xl text-white -mx-4 -mt-4 mb-6 sticky top-0 z-50 transition-all duration-700"
        style={{ backgroundColor: uniBranding.primary }}
      >
        <div className="flex justify-between items-center px-2">
           <button onClick={onBack} className="p-2.5 bg-white/10 rounded-xl hover:bg-white/20 transition-all">
              <ArrowRight className="w-5 h-5 rotate-180 text-white" />
           </button>
           <div className="text-right">
              <h1 className="text-lg font-black">{university?.university_name}</h1>
              <div className="flex items-center justify-end gap-2 mt-1 opacity-70">
                 <span className="text-[9px] font-bold uppercase tracking-widest">{isDean ? 'Dean Dashboard' : 'Vice Dean Office'}</span>
                 {uniBranding.logo && <img src={uniBranding.logo} className="w-4 h-4 object-contain" alt="Uni" />}
              </div>
           </div>
        </div>
      </div>

      {/* 2. بطاقة الكلية الهوية */}
      <div 
         className="p-6 rounded-[2.5rem] text-white shadow-xl mb-6 relative overflow-hidden h-56 flex flex-col justify-end transition-all duration-1000"
         style={{ backgroundColor: collegeData.themeColor, backgroundImage: collegeData.image ? `linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.3)), url(${collegeData.image})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
         <div className="relative z-10 flex justify-between items-end">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-2xl p-2 border border-white/30 flex items-center justify-center shadow-lg">
               {collegeData.logo ? <img src={collegeData.logo} className="w-full h-full object-contain" alt="Logo" /> : <Building2 className="w-10 h-10 opacity-50" />}
            </div>
            <div className="text-right max-w-[70%]">
               <span className="text-[9px] font-black bg-white/20 px-3 py-1 rounded-full uppercase mb-2 inline-block backdrop-blur-sm border border-white/10">{isDean ? 'العميد' : 'نائب العميد'}</span>
               <h2 className="text-2xl font-black drop-shadow-lg leading-tight">{collegeData.name}</h2>
               <div className="flex items-center justify-end gap-1 mt-1 opacity-80">
                  <MapPin className="w-3 h-3" />
                  <span className="text-[10px] font-bold">{collegeData.location || 'الموقع غير محدد'}</span>
               </div>
            </div>
         </div>
      </div>

      {/* 3. التبويبات الرئيسية - الشريط المتحرك */}
      <div className="flex overflow-x-auto no-scrollbar bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6 sticky top-[100px] z-40 gap-1">
         {[
            { id: 'info', icon: Palette, label: 'الكلية' },
            { id: 'departments', icon: Layers, label: 'الأقسام' },
            { id: 'students', icon: Users, label: 'الطلاب' },
            { id: 'staff', icon: Briefcase, label: 'الموظفين' },
            { id: 'programs', icon: GraduationCap, label: 'البرامج' },
            { id: 'finances', icon: DollarSign, label: 'المالية' },
            { id: 'reports', icon: BarChart3, label: 'التقارير' }
         ].map(tab => (
            <button 
                key={tab.id} 
                onClick={() => setActiveTab(tab.id as any)} 
                className={`shrink-0 px-5 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === tab.id ? 'text-white shadow-lg' : 'text-gray-400'}`}
                style={{ backgroundColor: activeTab === tab.id ? collegeData.themeColor : 'transparent' }}
            >
                <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
         ))}
      </div>

      {/* 4. محتوى التبويبات */}
      <div className="px-1">
         
         {/* تبويب الكلية */}
         {activeTab === 'info' && (
            <div className="space-y-6 animate-fade-in">
               <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-6">
                  <div className="flex justify-between items-center border-b dark:border-gray-700 pb-4">
                     <button 
                        onClick={() => setIsEditingCollege(!isEditingCollege)} 
                        className="text-[10px] font-black px-4 py-2 bg-gray-50 dark:bg-gray-700 rounded-xl" 
                        style={{ color: collegeData.themeColor }}
                     >
                        {isEditingCollege ? 'إلغاء' : 'تعديل البيانات'}
                     </button>
                     <h3 className="font-black text-sm text-gray-800 dark:text-white">إعدادات الهوية والرسالة</h3>
                  </div>

                  {!isEditingCollege ? (
                     <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                           <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right">
                              <p className="text-[9px] text-gray-400 font-bold mb-1 uppercase">الاسم الرسمي</p>
                              <p className="text-xs font-black dark:text-white">{collegeData.name}</p>
                           </div>
                           <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right">
                              <p className="text-[9px] text-gray-400 font-bold mb-1 uppercase">الموقع</p>
                              <p className="text-xs font-black dark:text-white">{collegeData.location || '—'}</p>
                           </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right">
                           <p className="text-[9px] text-gray-400 font-bold mb-1 uppercase">الوصف التعريفي</p>
                           <p className="text-xs font-bold dark:text-white leading-relaxed">{collegeData.description || 'لا يوجد وصف حالي للكلية.'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                              <div className="flex items-center justify-end gap-2 mb-2 text-blue-600">
                                 <span className="text-[10px] font-black uppercase">الرؤية</span>
                                 <Eye className="w-4 h-4" />
                              </div>
                              <p className="text-[10px] font-bold text-gray-600 dark:text-gray-400 text-right">{collegeData.vision || 'رؤية الكلية...'}</p>
                           </div>
                           <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-800/30">
                              <div className="flex items-center justify-end gap-2 mb-2 text-emerald-600">
                                 <span className="text-[10px] font-black uppercase">الرسالة</span>
                                 <Target className="w-4 h-4" />
                              </div>
                              <p className="text-[10px] font-bold text-gray-600 dark:text-gray-400 text-right">{collegeData.mission || 'رسالة الكلية...'}</p>
                           </div>
                        </div>
                     </div>
                  ) : (
                     <div className="space-y-4 animate-slide-up">
                        <div className="space-y-2">
                           <p className="text-[9px] font-black text-gray-400 text-right px-2">الاسم والموقع</p>
                           <input type="text" value={collegeData.name} onChange={e => setCollegeData({...collegeData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary" placeholder="اسم الكلية..." />
                           <input type="text" value={collegeData.location} onChange={e => setCollegeData({...collegeData, location: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary" placeholder="الموقع الجغرافي..." />
                        </div>
                        <div className="space-y-2">
                           <p className="text-[9px] font-black text-gray-400 text-right px-2">الرؤية والرسالة</p>
                           <textarea value={collegeData.vision} onChange={e => setCollegeData({...collegeData, vision: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary h-20" placeholder="رؤية الكلية..." />
                           <textarea value={collegeData.mission} onChange={e => setCollegeData({...collegeData, mission: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary h-20" placeholder="رسالة الكلية..." />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <label className="flex-1 h-24 bg-gray-50 dark:bg-gray-950 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-primary">
                              <Plus className="w-5 h-5 text-gray-400" />
                              <span className="text-[8px] font-black text-gray-400 mt-1">رفع شعار</span>
                              <input type="file" className="hidden" accept="image/*" onChange={(e) => onSelectFile(e, 'logo')} />
                           </label>
                           <label className="flex-1 h-24 bg-gray-50 dark:bg-gray-950 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-primary">
                              <Plus className="w-5 h-5 text-gray-400" />
                              <span className="text-[8px] font-black text-gray-400 mt-1">صورة البانر</span>
                              <input type="file" className="hidden" accept="image/*" onChange={(e) => onSelectFile(e, 'image')} />
                           </label>
                        </div>
                        <div className="flex gap-2 justify-end items-center bg-gray-50 dark:bg-gray-900 p-3 rounded-xl">
                           {['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed'].map(c => <button key={c} onClick={() => setCollegeData({...collegeData, themeColor: c})} className={`w-8 h-8 rounded-full border-2 ${collegeData.themeColor === c ? 'border-gray-900 dark:border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />)}
                           <input type="color" value={collegeData.themeColor} onChange={e => setCollegeData({...collegeData, themeColor: e.target.value})} className="w-8 h-8 rounded-full border-none cursor-pointer" />
                        </div>
                        <button onClick={handleUpdateCollegeIdentity} className="w-full py-4 bg-gray-900 text-white dark:bg-white dark:text-gray-900 rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"><Save className="w-5 h-5" /> حفظ جميع البيانات</button>
                     </div>
                  )}
               </div>
            </div>
         )}

         {/* تبويب الأقسام */}
         {activeTab === 'departments' && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4 animate-fade-in">
               <div className="flex justify-between items-center mb-4 border-b dark:border-gray-700 pb-4">
                  <button onClick={() => { setDeptForm({ id: '', name: '', hod: '' }); setShowDeptModal(true); }} className="p-3 bg-primary text-white rounded-xl shadow-lg active:scale-90 transition-all"><Plus className="w-6 h-6" /></button>
                  <div className="text-right">
                     <h3 className="font-black text-sm text-gray-800 dark:text-white">الهيكل التنظيمي</h3>
                     <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Departments & Branches</p>
                  </div>
               </div>
               <div className="space-y-4">
                  {college?.department && Object.values(college.department).map((dept: any) => (
                     <div key={dept.department_id} className="p-5 bg-gray-50 dark:bg-gray-900 rounded-[2rem] border border-transparent hover:border-primary/20 transition-all group relative">
                        <div className="flex justify-between items-start mb-3">
                           <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setBatchForm({ deptId: dept.department_id, id: '', name: '' }); setShowBatchModal(true); }} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Plus className="w-4 h-4" /></button>
                              <button onClick={() => { setDeptForm({ id: dept.department_id, name: dept.department_name, hod: dept.hod || '' }); setShowDeptModal(true); }} className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                              <button onClick={() => handleDeleteDepartment(dept.department_id)} className="p-2 bg-red-50 text-red-600 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                           </div>
                           <div className="text-right">
                              <h5 className="font-black text-sm dark:text-white">{dept.department_name}</h5>
                              <div className="flex items-center justify-end gap-3 mt-1 text-gray-400">
                                 <div className="flex items-center gap-1">
                                    <span className="text-[9px] font-black">{deptStats[dept.department_id]?.studentCount || 0} طالب</span>
                                    <Users className="w-3 h-3 text-primary" />
                                 </div>
                                 <div className="flex items-center gap-1">
                                    <span className="text-[10px] font-bold">{dept.hod || 'بدون رئيس'}</span>
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                 </div>
                              </div>
                           </div>
                        </div>
                        <div className="flex flex-wrap gap-2 justify-end mt-4">
                           {dept.batches && Object.values(dept.batches).map((b: any) => (
                              <div key={b.batch_id} className="bg-white dark:bg-gray-800 px-3 py-1.5 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center gap-2">
                                 <Users className="w-3 h-3 text-gray-300" />
                                 <span className="text-[10px] font-black text-gray-500">{b.batch_name}</span>
                              </div>
                           ))}
                           {(!dept.batches || Object.keys(dept.batches).length === 0) && <span className="text-[9px] text-gray-300 italic">لا توجد أقسام حالياً</span>}
                        </div>
                     </div>
                  ))}
               </div>
            </div>
         )}

         {/* تبويب الطلاب */}
         {activeTab === 'students' && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4 animate-fade-in min-h-[500px]">
               <div className="flex justify-between items-center mb-4">
                  <div className="flex gap-2">
                     <button className="p-3 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-400"><Filter className="w-5 h-5" /></button>
                  </div>
                  <div className="text-right">
                     <h3 className="font-black text-sm text-gray-800 dark:text-white">شؤون الطلاب</h3>
                     <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Student Management Hub</p>
                  </div>
               </div>
               
               <div className="relative mb-6">
                  <input type="text" placeholder="البحث بالاسم أو الرقم الجامعي..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} className="w-full h-14 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl px-5 pr-12 text-right text-xs font-bold outline-none focus:border-primary dark:text-white shadow-inner" />
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
               </div>

               <div className="space-y-3">
                  {students.filter(s => s.full_name?.toLowerCase().includes(studentSearch.toLowerCase()) || s.student_id?.includes(studentSearch)).map((student) => (
                     <div key={student.user_id} className="p-4 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 flex justify-between items-center hover:shadow-md transition-all group">
                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={() => { setSelectedStudent(student); setShowBanModal(true); }} className={`p-2.5 rounded-xl ${student.is_user_ban === "true" ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-400'}`} title="حظر">
                              <Ban className="w-4 h-4" />
                           </button>
                           {student.is_user_ban === "true" && (
                             <button onClick={() => unbanStudent(student)} className="p-2.5 bg-green-50 text-green-500 rounded-xl" title="فك الحظر"><UserCheck className="w-4 h-4" /></button>
                           )}
                           <button onClick={() => resetStudentPassword(student.email || student.username + "@univ.edu")} className="p-2.5 bg-blue-50 text-blue-500 rounded-xl" title="تصفير كلمة المرور"><Key className="w-4 h-4" /></button>
                           <button className="p-2.5 bg-purple-50 text-purple-500 rounded-xl" title="السجل الأكاديمي"><FileSpreadsheet className="w-4 h-4" /></button>
                           {isDean && (
                             <button onClick={() => { 
                               confirmSensitiveAction(`هل أنت متأكد من فصل الطالب ${student.full_name} نهائياً وإسقاط قيده؟`, async () => {
                                 await update(ref(db, `edu/univ/hub/${universityId}_${collegeId}/students/${student.user_id}`), {
                                   status: 'dismissed',
                                   is_user_ban: 'true',
                                   ban_reason: 'فصل أكاديمي نهائي بقرار من العميد'
                                 });
                                 logAction('فصل طالب', `إسقاط قيد الطالب: ${student.full_name}`);
                                 alert('تم تنفيذ قرار الفصل');
                               });
                             }} className="p-2.5 bg-orange-50 text-orange-600 rounded-xl" title="إسقاط قيد / فصل"><UserMinus className="w-4 h-4" /></button>
                           )}
                        </div>
                        <div className="text-right">
                           <h5 className="font-black text-xs dark:text-white">{student.full_name}</h5>
                           <div className="flex items-center justify-end gap-2 mt-1">
                              <span className="text-[8px] px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md font-mono text-gray-500 uppercase">{student.student_id}</span>
                              <span className={`w-2 h-2 rounded-full ${student.is_user_ban === "true" ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></span>
                           </div>
                           {student.is_user_ban === "true" && <p className="text-[7px] text-red-400 font-bold mt-1">محظور: {student.ban_reason}</p>}
                        </div>
                     </div>
                  ))}
                  {students.length === 0 && <div className="py-20 text-center opacity-30 italic text-xs">لا يوجد طلاب مسجلين في الكلية</div>}
               </div>
            </div>
         )}

         {/* تبويب الموظفين */}
         {activeTab === 'staff' && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4 animate-fade-in">
               <div className="flex justify-between items-center mb-6">
                  <button className="p-3 bg-primary text-white rounded-xl shadow-lg active:scale-95"><UserPlus className="w-5 h-5" /></button>
                  <div className="text-right">
                     <h3 className="font-black text-sm text-gray-800 dark:text-white">أعضاء هيئة التدريس</h3>
                     <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Faculty & Academic Staff</p>
                  </div>
               </div>
               <div className="grid gap-4">
                  {staff.map((member: any) => (
                     <div key={member.uid} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-[2rem] flex justify-between items-center border border-transparent hover:border-primary/10 group">
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                           <button className="p-2 bg-red-50 text-red-600 rounded-lg"><UserMinus className="w-4 h-4" /></button>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                           <div>
                              <h5 className="font-black text-xs dark:text-white">{member.display_name}</h5>
                              <p className="text-[9px] text-primary font-bold">{member.admin_role?.replace('_', ' ').toUpperCase()}</p>
                              <p className="text-[8px] text-gray-400 mt-0.5">{member.email}</p>
                           </div>
                           <div className="w-12 h-12 bg-white dark:bg-gray-800 rounded-2xl border flex items-center justify-center shadow-sm">
                              {member.user_photo ? <img src={member.user_photo} className="w-full h-full object-cover rounded-2xl" /> : <Briefcase className="w-6 h-6 text-gray-200" />}
                           </div>
                        </div>
                     </div>
                  ))}
                  {staff.length === 0 && <div className="py-20 text-center opacity-30 italic text-xs">لا يوجد طاقم إداري مسجل حالياً</div>}
               </div>
            </div>
         )}

         {/* تبويب البرامج */}
         {activeTab === 'programs' && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm animate-fade-in text-center py-20">
               <GraduationCap className="w-16 h-16 mx-auto mb-4 text-primary opacity-20" />
               <h3 className="font-black text-sm text-gray-800 dark:text-white mb-2">إدارة البرامج والمقررات</h3>
               <p className="text-xs text-gray-400 max-w-xs mx-auto mb-6">قريباً: إدارة الخطط الدراسية، توزيع الساعات المعتمدة، ومتابعة المحتوى الأكاديمي.</p>
               <button className="px-6 py-2.5 bg-gray-50 dark:bg-gray-700 text-gray-400 rounded-xl text-[10px] font-black border">فتح محرر الخطط</button>
            </div>
         )}

         {/* تبويب المالية */}
         {activeTab === 'finances' && (
            <div className="space-y-4 animate-fade-in px-1">
               <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm text-center">
                     <p className="text-[9px] font-black text-gray-400 uppercase mb-1">صافي الأرباح</p>
                     <h3 className="text-lg font-black text-green-600">{(finData.profits || 0).toLocaleString()} <span className="text-[10px]">SDG</span></h3>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm text-center">
                     <p className="text-[9px] font-black text-gray-400 uppercase mb-1">الرواتب المتوقعة</p>
                     <h3 className="text-lg font-black text-blue-600">{(finData.facultySalaries || 0).toLocaleString()} <span className="text-[10px]">SDG</span></h3>
                  </div>
               </div>
               <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                  <div className="flex justify-between items-center mb-2">
                     <button className="text-[9px] font-black text-primary px-3 py-1 bg-primary/5 rounded-lg">تصدير كشف</button>
                     <h3 className="text-right font-black text-sm text-gray-800 dark:text-white">موقف تحصيل الرسوم</h3>
                  </div>
                  <div className="space-y-3">
                     <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-transparent hover:border-green-100 transition-all">
                        <span className="text-[10px] font-black text-green-500 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full border border-green-100 dark:border-green-800/50">مكتمل التحصيل</span>
                        <div className="text-right"><p className="text-[9px] font-bold text-gray-400 mb-0.5">الرسوم المدفوعة</p><p className="text-sm font-black dark:text-white">{(finData.collectedFees || 0).toLocaleString()} SDG</p></div>
                     </div>
                     <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-transparent hover:border-red-100 transition-all">
                        <span className="text-[10px] font-black text-red-500 bg-red-50 dark:bg-red-900/20 px-3 py-1 rounded-full border border-red-100 dark:border-red-800/50">متأخرات مالية</span>
                        <div className="text-right"><p className="text-[9px] font-bold text-gray-400 mb-0.5">المبالغ المتبقية</p><p className="text-sm font-black dark:text-white">{(finData.pendingFees || 0).toLocaleString()} SDG</p></div>
                     </div>
                  </div>
               </div>
            </div>
         )}

         {/* تبويب التقارير */}
         {activeTab === 'reports' && (
            <div className="space-y-6 animate-fade-in">
               <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border shadow-sm text-center">
                     <Users className="w-5 h-5 mx-auto mb-2 text-indigo-500" />
                     <p className="text-[8px] font-black text-gray-400 mb-1">الطلاب</p>
                     <p className="text-sm font-black dark:text-white">{students.length}</p>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border shadow-sm text-center">
                     <Layers className="w-5 h-5 mx-auto mb-2 text-emerald-500" />
                     <p className="text-[8px] font-black text-gray-400 mb-1">الأقسام</p>
                     <p className="text-sm font-black dark:text-white">{college?.department ? Object.keys(college.department).length : 0}</p>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border shadow-sm text-center">
                     <Briefcase className="w-5 h-5 mx-auto mb-2 text-orange-500" />
                     <p className="text-[8px] font-black text-gray-400 mb-1">الأساتذة</p>
                     <p className="text-sm font-black dark:text-white">{staff.length}</p>
                  </div>
               </div>

               <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-6">
                  <div className="text-right border-b dark:border-gray-700 pb-4">
                     <h3 className="font-black text-sm text-gray-800 dark:text-white">التقارير التحليلية</h3>
                     <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Academic & Operational Insights</p>
                  </div>
                  
                  <div className="space-y-3">
                     <button className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl flex items-center justify-between group hover:bg-primary/5 transition-all">
                        <Download className="w-4 h-4 text-gray-300 group-hover:text-primary" />
                        <div className="text-right">
                           <p className="text-xs font-black dark:text-white">تقرير الحالة الأكاديمية العام</p>
                           <p className="text-[8px] text-gray-400 mt-0.5">PDF • تم التحديث اليوم</p>
                        </div>
                     </button>
                     <button className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl flex items-center justify-between group hover:bg-primary/5 transition-all">
                        <Download className="w-4 h-4 text-gray-300 group-hover:text-primary" />
                        <div className="text-right">
                           <p className="text-xs font-black dark:text-white">إحصائيات التسجيل والرسوم</p>
                           <p className="text-[8px] text-gray-400 mt-0.5">XLSX • كشف تفصيلي</p>
                        </div>
                     </button>
                     <button className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl flex items-center justify-between group hover:bg-primary/5 transition-all">
                        <Download className="w-4 h-4 text-gray-300 group-hover:text-primary" />
                        <div className="text-right">
                           <p className="text-xs font-black dark:text-white">سجل العمليات الإدارية (Log)</p>
                           <p className="text-[8px] text-gray-400 mt-0.5">PDF • تقرير أمني</p>
                        </div>
                     </button>
                  </div>
                  
                  <div className="p-5 bg-indigo-50 dark:bg-indigo-900/10 rounded-3xl border border-indigo-100 dark:border-indigo-800/30">
                     <div className="flex items-center justify-end gap-2 mb-4">
                        <span className="text-[10px] font-black text-indigo-900 dark:text-indigo-300">أكثر الأقسام نشاطاً</span>
                        <PieChart className="w-4 h-4 text-indigo-500" />
                     </div>
                     <div className="space-y-3">
                        {college?.department && Object.values(college.department).slice(0, 3).map((d: any, i) => (
                           <div key={d.department_id} className="space-y-1.5">
                              <div className="flex justify-between items-center text-[9px] font-black uppercase">
                                 <span className="text-gray-400">{85 - (i*15)}%</span>
                                 <span className="text-gray-800 dark:text-gray-200">{d.department_name}</span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                                 <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${85 - (i*15)}%` }}></div>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
            </div>
         )}
      </div>

      {/* 5. النوافذ المنبثقة (Modals) */}
      
      {/* استوديو الصور */}
      {editingImage && (
         <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[3rem] p-8 shadow-2xl relative">
               <button onClick={() => setEditingImage(null)} className="absolute top-6 left-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
               <div className="text-center mb-8">
                  <h3 className="text-xl font-black text-gray-800 dark:text-white">تجهيز {editingImage.type === 'logo' ? 'الشعار' : 'الصورة'}</h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black">Image Enhancement Studio</p>
               </div>
               <div className="aspect-square sm:aspect-video w-full bg-gray-100 dark:bg-gray-950 rounded-[2.5rem] overflow-hidden border-4 border-gray-50 dark:border-gray-800 flex items-center justify-center shadow-inner relative">
                  <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
               </div>
               <div className="mt-8 space-y-6">
                  <div className="flex justify-between items-center">
                     <span className="text-[10px] font-black text-primary">تحكم في التكبير: {Math.round(editingImage.scale * 100)}%</span>
                     <input type="range" min="0.5" max="3" step="0.1" value={editingImage.scale} onChange={e => setEditingImage({...editingImage, scale: parseFloat(e.target.value)})} className="w-2/3 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg accent-primary" />
                  </div>
                  {editingImage.type === 'logo' && (
                     <div className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/30">
                        <div>
                           <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-300">إزالة الخلفية البيضاء</h4>
                           <p className="text-[8px] text-indigo-400 mt-0.5">تحويل الشعار إلى شفاف تلقائياً</p>
                        </div>
                        <button onClick={() => setEditingImage({...editingImage, removeBg: !editingImage.removeBg})} className={editingImage.removeBg ? 'text-primary' : 'text-gray-300'}>
                           {editingImage.removeBg ? <ToggleRight className="w-12 h-12" /> : <ToggleLeft className="w-12 h-12" />}
                        </button>
                     </div>
                  )}
                  {uploading[editingImage.type] > 0 && (
                     <div className="space-y-2">
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] font-black text-primary animate-pulse">جاري معالجة ورفع الملف... {uploading[editingImage.type]}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden border dark:border-gray-700">
                           <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploading[editingImage.type]}%` }}></div>
                        </div>
                     </div>
                  )}
                  <button 
                     onClick={() => { if(canvasRef.current) canvasRef.current.toBlob(b => b && handleTelegramUpload(b, editingImage.type), 'image/png', 0.9); }} 
                     disabled={uploading.logo > 0 || uploading.image > 0} 
                     className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 transition-all"
                  >
                     {(uploading.logo > 0 || uploading.image > 0) ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                     <span>حفظ وإرسال للسحابة</span>
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* مودال الحظر */}
      {showBanModal && selectedStudent && (
         <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative border-t-8 border-red-500 animate-slide-up">
               <button onClick={() => { setShowBanModal(false); setSelectedStudent(null); }} className="absolute top-6 left-6 text-gray-400"><X className="w-5 h-5" /></button>
               <h3 className="text-lg font-black text-right mb-2 text-red-600">حظر طالب</h3>
               <p className="text-[10px] text-gray-400 text-right mb-6 font-bold">تقييد وصول الطالب: {selectedStudent.full_name}</p>
               
               <div className="space-y-4">
                  <div className="flex bg-gray-50 dark:bg-gray-800 p-1.5 rounded-2xl gap-1">
                     <button onClick={() => setBanForm({...banForm, type: 'permanent'})} className={`flex-1 py-2 rounded-xl text-[10px] font-black transition-all ${banForm.type === 'permanent' ? 'bg-red-500 text-white shadow-md' : 'text-gray-400'}`}>دائم</button>
                     <button onClick={() => setBanForm({...banForm, type: 'temporary'})} className={`flex-1 py-2 rounded-xl text-[10px] font-black transition-all ${banForm.type === 'temporary' ? 'bg-red-500 text-white shadow-md' : 'text-gray-400'}`}>مؤقت</button>
                  </div>
                  
                  {banForm.type === 'temporary' && (
                     <div className="space-y-1">
                        <p className="text-[9px] font-black text-gray-400 text-right px-2">مدة الحظر (بالأيام)</p>
                        <input type="number" value={banForm.duration} onChange={e => setBanForm({...banForm, duration: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-center text-sm font-black outline-none focus:border-red-500" placeholder="7" />
                     </div>
                  )}
                  
                  <div className="space-y-1">
                     <p className="text-[9px] font-black text-gray-400 text-right px-2">سبب الحظر</p>
                     <textarea value={banForm.reason} onChange={e => setBanForm({...banForm, reason: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-red-500 h-24" placeholder="اكتب سبب الحظر هنا..." />
                  </div>
                  
                  <button onClick={handleBanStudent} className="w-full py-4 bg-red-600 text-white rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 active:scale-95"><ShieldAlert className="w-5 h-5" /> تأكيد الحظر</button>
               </div>
            </div>
         </div>
      )}

      {/* مودال الأقسام */}
      {showDeptModal && (
         <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative border-t-8 border-primary animate-slide-up">
               <button onClick={() => setShowDeptModal(false)} className="absolute top-6 left-6 text-gray-400"><X className="w-5 h-5" /></button>
               <h3 className="text-lg font-black text-right mb-6">{deptForm.id ? 'تعديل القسم' : 'إضافة قسم جديد'}</h3>
               <div className="space-y-4">
                  <input type="text" value={deptForm.name} onChange={e => setDeptForm({...deptForm, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary" placeholder="اسم القسم..." />
                  <input type="text" value={deptForm.id} onChange={e => setDeptForm({...deptForm, id: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-left text-xs font-mono outline-none focus:border-primary disabled:opacity-50" placeholder="dept_id" disabled={!!deptForm.id} />
                  <input type="text" value={deptForm.hod} onChange={e => setDeptForm({...deptForm, hod: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary" placeholder="اسم رئيس القسم..." />
                  <button onClick={async () => { 
                     if(!deptForm.name || !deptForm.id) return alert('أكمل البيانات'); 
                     const dId = deptForm.id.trim().toLowerCase().replace(/\s+/g, '_'); 
                     await update(ref(db, `edu/univ/universities_list/${universityId}/colleges/${collegeId}/department/${dId}`), { 
                        department_id: dId, 
                        department_name: deptForm.name,
                        hod: deptForm.hod
                     }); 
                     logAction(deptForm.id ? 'تعديل قسم' : 'إضافة قسم', `القسم: ${deptForm.name}`);
                     setShowDeptModal(false); 
                     setDeptForm({id:'', name:'', hod:''}); 
                  }} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg flex items-center justify-center gap-2"><Save className="w-5 h-5" /> حفظ البيانات</button>
               </div>
            </div>
         </div>
      )}

      {/* مودال الدفعات */}
      {showBatchModal && (
         <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative border-t-8 border-emerald-500 animate-slide-up">
               <button onClick={() => setShowBatchModal(false)} className="absolute top-6 left-6 text-gray-400"><X className="w-5 h-5" /></button>
               <h3 className="text-lg font-black text-right mb-6 text-emerald-600">إضافة دفعة دراسية</h3>
               <div className="space-y-4">
                  <input type="text" value={batchForm.name} onChange={e => setBatchForm({...batchForm, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-emerald-500" placeholder="اسم الدفعة (مثال: دفعة 2026)..." />
                  <input type="text" value={batchForm.id} onChange={e => setBatchForm({...batchForm, id: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-left text-xs font-mono outline-none focus:border-emerald-500" placeholder="batch_id" />
                  <button onClick={async () => { 
                     if(!batchForm.name || !batchForm.id) return alert('أكمل البيانات'); 
                     const bId = batchForm.id.trim().toLowerCase().replace(/\s+/g, '_'); 
                     await update(ref(db, `edu/univ/universities_list/${universityId}/colleges/${collegeId}/department/${batchForm.deptId}/batches/${bId}`), { 
                        batch_id: bId, 
                        batch_name: batchForm.name,
                        createdAt: serverTimestamp()
                     }); 
                     logAction('إضافة دفعة', `دفعة جديدة في القسم: ${batchForm.name}`);
                     setShowBatchModal(false); 
                     setBatchForm({deptId:'', id:'', name:''}); 
                  }} className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95"><Save className="w-5 h-5" /> حفظ الدفعة</button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

export default DeanDashboard;
