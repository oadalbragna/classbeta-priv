import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ArrowRight, Users, Plus, Search, Edit3, Trash2, Shield, 
  Save, X, GraduationCap, Briefcase, UserCog, School, Building2,
  Loader2, ArrowLeft, WifiOff, Check, Layers, UserPlus, History,
  CheckCircle2, AlertCircle, ToggleLeft, ToggleRight, BookOpen,
  AtSign, Key
} from 'lucide-react';
import { ref, onValue, set, remove, update, push, get, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { StaffCategory, StaffRole, StaffMember, StaffContext, UniversityAdminRole, StaffPermissions } from '../../types';
import PendingTeachersPage from './PendingTeachersPage';

interface StaffManagementPageProps {
  onBack: () => void;
  userData?: any; // The admin/owner performing actions
}

const DEFAULT_PERMISSIONS: StaffPermissions = {
  canCreate: true,
  canEdit: true,
  canDelete: false,
  canPublish: true,
  canManageStaff: false
};

const CONTEXT_CONFIGS: Record<StaffContext | 'courses', any> = {
  school: {
    label: 'تعليم عام',
    icon: School,
    theme: 'blue',
    categories: [
      { id: 'teachers', label: 'المعلمين', icon: Briefcase, color: 'text-blue-600' },
      { id: 'admins', label: 'الإدارة المدرسية', icon: Shield, color: 'text-indigo-600' },
      { id: 'counselors', label: 'المشرفين', icon: UserCog, color: 'text-purple-600' },
      { id: 'founders', label: 'المؤسسين', icon: Building2, color: 'text-amber-600' },
      { id: 'students', label: 'الطلاب', icon: Users, color: 'text-emerald-600' },
    ],
    hubLabel: 'تحديد الفصول الدراسية'
  },
  university: {
    label: 'تعليم جامعي',
    icon: Building2,
    theme: 'indigo',
    categories: [
      { id: 'professors', label: 'هيئة التدريس', icon: GraduationCap, color: 'text-indigo-600' },
      { id: 'assistants', label: 'المعيدين', icon: UserCog, color: 'text-cyan-600' },
      { id: 'admins', label: 'إدارة الجامعة', icon: Shield, color: 'text-rose-600' },
      { id: 'founders', label: 'مجلس الأمناء', icon: Building2, color: 'text-amber-600' },
    ],
    hubLabel: 'تحديد الكليات والأقسام'
  },
  private_school: {
    label: 'مدرسة خاصة',
    icon: Layers,
    theme: 'orange',
    categories: [
      { id: 'teachers', label: 'المعلمين', icon: Briefcase, color: 'text-orange-600' },
      { id: 'admins', label: 'إدارة المدرسة', icon: Shield, color: 'text-red-600' },
      { id: 'counselors', label: 'المشرفين التربويين', icon: UserCog, color: 'text-pink-600' },
      { id: 'founders', label: 'الملاك والمؤسسين', icon: Building2, color: 'text-amber-600' },
    ],
    hubLabel: 'تحديد تبعية المدرسة'
  },
  courses: {
    label: 'مركز دورات',
    icon: BookOpen,
    theme: 'emerald',
    categories: [
      { id: 'teachers', label: 'المدربين', icon: Briefcase, color: 'text-emerald-600' },
      { id: 'supervisors', label: 'المشرفين', icon: Shield, color: 'text-teal-600' },
      { id: 'members', label: 'المنضمين', icon: Users, color: 'text-sky-600' },
      { id: 'founders', label: 'أصحاب المركز', icon: Building2, color: 'text-amber-600' },
      { id: 'requests', label: 'طلبات الانضمام', icon: UserPlus, color: 'text-orange-600' },
    ],
    hubLabel: 'تحديد المسارات التدريبية'
  }
};

const StaffManagementPage: React.FC<StaffManagementPageProps> = ({ onBack, userData: currentAdmin }) => {
  const { dir } = useTheme();
  
  // Context State
  const [context, setContext] = useState<StaffContext | 'courses'>('school');
  const [activeTab, setActiveTab] = useState<StaffCategory | 'members' | 'supervisors' | 'students' | 'requests' | 'founders'>('teachers');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [showPendingPage, setShowPendingPage] = useState(false);
  
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Reset entity when switching context
  useEffect(() => {
    setSelectedEntityId(null);
    setActiveTab('teachers');
  }, [context]);
  const [availableClasses, setAvailableClasses] = useState<any[]>([]); 
  const [universities, setUniversities] = useState<any[]>([]); 
  const [privateSchools, setPrivateSchools] = useState<any[]>([]); 
  
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState<{show: boolean, uid: string}>({show: false, uid: ''});

  const [formData, setFormData] = useState<any>({
    uid: '',
    fullName: '',
    username: '',
    password: '',
    email: '',
    phone: '',
    subject: '',
    specialization: '',
    faculty: '',
    department: '',
    jobTitle: '',
    adminRole: '',
    universityRole: '' as UniversityAdminRole | '',
    status: 'active',
    permissions: { ...DEFAULT_PERMISSIONS },
    classAccess: {} 
  });

  const [uniSelection, setUniSelection] = useState({ uniId: '', colId: '', deptId: '', batchId: '', semId: '' });
  const [psSelection, setPsSelection] = useState({ schoolId: '', stageId: '', gradeId: '' });

  // Sync selection with selected entity
  useEffect(() => {
    if (context === 'university' && selectedEntityId) {
        setUniSelection(prev => ({ ...prev, uniId: selectedEntityId }));
    }
    if (context === 'private_school' && selectedEntityId) {
        setPsSelection(prev => ({ ...prev, schoolId: selectedEntityId }));
    }
  }, [selectedEntityId, context]);

  // Memoized Filtered List for better performance
  const filteredStaff = useMemo(() => {
    return staffList.filter(s => {
      const matchesSearch = s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (s as any).username?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [staffList, searchQuery, statusFilter]);

  // Centralized Transaction Handler
  const performStaffTransaction = useCallback(async (uid: string, profileUpdates: any, staffUpdates: any, permUpdates: any, isNew: boolean) => {
    const finalUpdates: any = {};
    
    // Path 1: Main Profiles
    Object.entries(profileUpdates).forEach(([k, v]) => finalUpdates[`sys/users/profiles/${uid}/${k}`] = v);
    
    // Path 2: Context Staff Node (Hierarchical)
    const staffPath = selectedEntityId 
        ? `edu/${context}/${selectedEntityId}/staff/${activeTab}/${uid}`
        : `edu/${context}/staff/${activeTab}/${uid}`;

    finalUpdates[staffPath] = {
      ...staffUpdates,
      updatedAt: Date.now()
    };
    
    // Path 3: Central Permissions Node
    const permPath = selectedEntityId
        ? `edu/${context}/${selectedEntityId}/staff/permissions/${uid}`
        : `edu/${context}/staff/permissions/${uid}`;

    finalUpdates[permPath] = {
      ...permUpdates,
      assignedAt: Date.now()
    };

    // Special Roles Sync
    if (activeTab === 'teachers' || activeTab === 'professors' || activeTab === 'assistants') {
        finalUpdates[`sys/users/profiles/${uid}/tetcher/tetcher_role`] = permUpdates.role;
        finalUpdates[`sys/users/profiles/${uid}/tetcher/teacher_status`] = 'active';
        finalUpdates[`sys/users/profiles/${uid}/tetcher/tetcher_selects`] = Object.keys(permUpdates.classAccess || {});
    }

    // Founders & High-Level Admins
    if (activeTab === 'founders') {
        finalUpdates[`sys/users/profiles/${uid}/account_type`] = 'owner';
        finalUpdates[`sys/users/profiles/${uid}/is_type`] = 'admin';
        finalUpdates[`edu/${context}/founders/${uid}`] = true;
    }

    // Special: Admin Role sync for University/Private School
    if (activeTab === 'admins') {
      if (context === 'university' && formData.universityRole) {
        finalUpdates[`sys/users/profiles/${uid}/admin_role`] = formData.universityRole;
      }
      if (context === 'private_school' && formData.jobTitle) {
        finalUpdates[`sys/users/profiles/${uid}/private_school_role`] = formData.jobTitle;
      }
    }

    // Path 4: Audit Log
    const logRef = push(ref(db, 'sys/system/staff_logs'));
    finalUpdates[`sys/system/staff_logs/${logRef.key}`] = {
      action: isNew ? 'CREATE_STAFF' : 'UPDATE_STAFF',
      targetUid: uid,
      adminUid: currentAdmin?.user_id || 'unknown',
      adminName: currentAdmin?.display_name || 'Admin',
      context,
      category: activeTab,
      timestamp: Date.now(),
      details: { role: permUpdates.role, category: activeTab }
    };

    await update(ref(db), finalUpdates);
  }, [activeTab, context, currentAdmin, formData.universityRole, formData.jobTitle, selectedEntityId]);

  useEffect(() => {
    const levelsRef = ref(db, 'edu/sch/levels');
    onValue(levelsRef, (snap) => {
      if (snap.exists()) setAvailableClasses(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, name: v.nm_ar })));
    });
    onValue(ref(db, 'edu/univ/universities_list'), (snap) => {
      if (snap.exists()) setUniversities(Object.values(snap.val()));
    });
    onValue(ref(db, 'edu/priv_sch/list'), (snap) => {
      if (snap.exists()) setPrivateSchools(Object.values(snap.val()));
    });
  }, []);

  // Filters for Students/Members
  const [levelFilter, setLevelFilter] = useState<'1' | '2' | '3' | ''>(''); // 1: الابتدائي, 2: المتوسط, 3: الثانوي
  const [semesterFilter, setSemesterFilter] = useState<'1' | '2' | ''>('');

  // Sync Staff List
  useEffect(() => {
    if ((context === 'university' || context === 'private_school') && !selectedEntityId) {
        setStaffList([]);
        setLoading(false);
        return;
    }

    setLoading(true);
    let path = `edu/${context}/staff/${activeTab}`;
    
    // For specific institutions, scope the path
    if (selectedEntityId) {
        path = `edu/${context}/${selectedEntityId}/staff/${activeTab}`;
    }

    // Custom paths for students/members/requests
    if (activeTab === 'students') path = `sys/users/profiles`; 
    if (activeTab === 'members') path = `edu/courses/members`;
    if (activeTab === 'requests') path = `edu/courses/requests`;

    const staffRef = ref(db, path);
    return onValue(staffRef, (snapshot) => {
      let list: any[] = [];
      if (snapshot.exists()) {
          const data = snapshot.val();
          if (activeTab === 'students') {
              list = Object.entries(data)
                .map(([uid, v]: [string, any]) => ({ uid, ...v, fullName: v.display_name, email: v.user_email }))
                .filter((u: any) => u.is_type === 'student');
              
              if (levelFilter) list = list.filter((u: any) => String(u.num_hub).startsWith(levelFilter));
              if (semesterFilter) list = list.filter((u: any) => u.semester === semesterFilter || String(u.num_hub).includes(`_s${semesterFilter}`));
          } else {
              list = Object.entries(data).map(([k, v]: any) => ({ uid: k, ...v }));
          }
      }
      setStaffList(list as StaffMember[]);
      setLoading(false);
    });
  }, [context, activeTab, levelFilter, semesterFilter, selectedEntityId]);

  const handleStudentAction = async (student: StaffMember, action: 'invite_admin' | 'invite_supervisor' | 'attach_manually') => {
      setSaveLoading(true);
      try {
          const updates: any = {};
          const notificationRef = push(ref(db, `comm/notifications/${student.uid}`));
          
          if (action === 'invite_admin') {
              updates[`comm/notifications/${student.uid}/${notificationRef.key}`] = {
                  title: 'دعوة إدارية',
                  message: 'تمت دعوتك للانضمام إلى الإدارة المدرسية',
                  type: 'admin_invite',
                  context: context,
                  timestamp: serverTimestamp()
              };
          } else if (action === 'invite_supervisor') {
              updates[`comm/notifications/${student.uid}/${notificationRef.key}`] = {
                  title: 'دعوة إشراف',
                  message: 'تمت دعوتك للعمل كمشرف تربوي',
                  type: 'supervisor_invite',
                  context: context,
                  timestamp: serverTimestamp()
              };
          }

          await update(ref(db), updates);
          alert('تم إرسال الدعوة بنجاح');
      } catch (e) {
          alert('فشل في إرسال الدعوة');
      } finally {
          setSaveLoading(false);
      }
  };

  const handleSave = async () => {
    if (!formData.fullName || !formData.email || !formData.username) return alert('بيانات ناقصة');
    
    setSaveLoading(true);
    try {
      const uid = isEditing ? formData.uid : push(ref(db, 'sys/users/profiles')).key as string;
      
      const profileUpdates: any = {
        username: formData.username,
        display_name: formData.fullName,
        user_email: formData.email,
        phone_number: formData.phone,
        account_type: context,
        is_type: (activeTab === 'admins' || activeTab === 'counselors') ? 'admin' : 'tetcher'
      };

      if (formData.password) profileUpdates.password = formData.password;
      if (!isEditing) {
        profileUpdates.user_photo = `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`;
        profileUpdates.is_user_ban = "false";
        profileUpdates.registration_timestamp = Date.now().toString();
      }

      const staffUpdates = {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        status: formData.status,
        ...(context === 'university' ? {
          specialization: formData.specialization,
          faculty: formData.faculty,
          department: formData.department,
          universityRole: formData.universityRole
        } : {
          subject: formData.subject,
          jobTitle: formData.jobTitle
        })
      };

      const permUpdates = {
        role: formData.permissions.canManageStaff ? 'admin' : (formData.permissions.canEdit ? 'editor' : 'viewer'),
        category: activeTab,
        context: context,
        permissions: formData.permissions,
        classAccess: formData.classAccess
      };

      await performStaffTransaction(uid, profileUpdates, staffUpdates, permUpdates, !isEditing);
      
      setShowForm(false);
      resetForm();
      alert('تم الحفظ بنجاح');
    } catch (e) {
      alert('فشل الحفظ');
    } finally {
      setSaveLoading(false);
    }
  };

  const openEdit = async (staff: StaffMember) => {
    setLoading(true);
    try {
      const permPath = selectedEntityId
        ? `edu/${context}/${selectedEntityId}/staff/permissions/${staff.uid}`
        : `edu/${context}/staff/permissions/${staff.uid}`;

      const [profileSnap, permSnap] = await Promise.all([
        get(ref(db, `sys/users/profiles/${staff.uid}`)),
        get(ref(db, permPath))
      ]);

      const profile = profileSnap.val() || {};
      const perms = permSnap.val() || {};

      setFormData({
        uid: staff.uid,
        fullName: profile.display_name || staff.fullName,
        email: profile.user_email || staff.email,
        username: profile.username || '',
        phone: profile.phone_number || staff.phone,
        password: '',
        status: staff.status || 'active',
        permissions: perms.permissions || { ...DEFAULT_PERMISSIONS },
        classAccess: perms.classAccess || {},
        subject: (staff as any).subject || '',
        jobTitle: (staff as any).jobTitle || '',
        specialization: (staff as any).specialization || '',
        faculty: (staff as any).faculty || '',
        department: (staff as any).department || '',
        universityRole: profile.admin_role || (staff as any).universityRole || '',
      });
      setIsEditing(true);
      setShowForm(true);
    } catch (e) {
      alert('خطأ في استرجاع البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (uid: string) => {
    setLoading(true);
    try {
        const updates: any = {};
        const staffPath = selectedEntityId 
            ? `edu/${context}/${selectedEntityId}/staff/${activeTab}/${uid}`
            : `edu/${context}/staff/${activeTab}/${uid}`;

        const permPath = selectedEntityId
            ? `edu/${context}/${selectedEntityId}/staff/permissions/${uid}`
            : `edu/${context}/staff/permissions/${uid}`;

        updates[staffPath] = null;
        updates[permPath] = null;
        updates[`sys/users/profiles/${uid}`] = null;
        
        // Log Deletion
        const logRef = push(ref(db, 'sys/system/staff_logs'));
        updates[`sys/system/staff_logs/${logRef.key}`] = {
          action: 'DELETE_STAFF',
          targetUid: uid,
          adminUid: currentAdmin?.user_id || 'unknown',
          adminName: currentAdmin?.display_name || 'Admin',
          context,
          category: activeTab,
          timestamp: Date.now()
        };

        await update(ref(db), updates);
        alert('تم الحذف وتوثيق العملية');
    } catch (e) { alert('فشل الحذف'); } finally { setLoading(false); }
  };

  const resetForm = () => {
    setFormData({
      uid: '', fullName: '', username: '', password: '', email: '', phone: '', status: 'active',
      permissions: { ...DEFAULT_PERMISSIONS }, classAccess: {}, subject: '', jobTitle: '',
      specialization: '', faculty: '', department: '', adminRole: '', universityRole: ''
    });
    setIsEditing(false);
  };

  const togglePermission = (key: keyof StaffPermissions) => {
    setFormData((prev: any) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] }
    }));
  };

  const handleAddUniHub = () => {
    if (!uniSelection.uniId || !uniSelection.colId || !uniSelection.deptId || !uniSelection.batchId || !uniSelection.semId) return;
    const hubId = `${uniSelection.uniId}_${uniSelection.colId}_${uniSelection.deptId}_${uniSelection.batchId}_${uniSelection.semId}`;
    setFormData((prev: any) => ({
      ...prev,
      classAccess: { ...prev.classAccess, [hubId]: 'editor' }
    }));
  };

  if (showPendingPage) return <PendingTeachersPage onBack={() => setShowPendingPage(false)} />;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة الكادر</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest">{CONTEXT_CONFIGS[context].label}</p>
        </div>
        <button onClick={() => setShowPendingPage(true)} className="w-10 h-10 bg-orange-100 dark:bg-orange-900/20 rounded-2xl flex items-center justify-center text-orange-600 relative">
           <UserPlus className="w-6 h-6" />
           <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
        </button>
      </div>

      <div className="p-4 pb-0">
         <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl flex gap-1 shadow-inner">
            {(Object.keys(CONTEXT_CONFIGS) as (StaffContext | 'courses')[]).map(ctx => {
                const Config = CONTEXT_CONFIGS[ctx];
                const isActive = context === ctx;
                return (
                    <button 
                        key={ctx} 
                        onClick={() => { setContext(ctx); setActiveTab('teachers'); }} 
                        className={`flex-1 py-3 rounded-xl text-[10px] font-black flex flex-col items-center justify-center gap-1 transition-all duration-300 ${isActive ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white scale-[1.02]' : 'text-gray-400 hover:text-gray-500'}`}
                    >
                        <Config.icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-gray-300'}`} /> 
                        {Config.label}
                    </button>
                );
            })}
         </div>
      </div>

      {/* Entity Selection (University/Private School) */}
      {(context === 'university' || context === 'private_school') && !selectedEntityId ? (
         <div className="p-4 space-y-4 animate-slide-in-up">
            <div className="flex items-center justify-between mb-4 bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm">
                <div className="text-right">
                    <h2 className="text-sm font-black text-gray-800 dark:text-white">اختر المؤسسة للإدارة</h2>
                    <p className="text-[10px] text-gray-400 font-bold">يرجى تحديد {context === 'university' ? 'الجامعة' : 'المدرسة'} للتحكم في كادرها</p>
                </div>
                <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                    {context === 'university' ? <GraduationCap className="w-5 h-5" /> : <School className="w-5 h-5" />}
                </div>
            </div>
            
            <div className="grid grid-cols-1 gap-3">
               {(context === 'university' ? universities : privateSchools).map((entity: any) => (
                  <button 
                     key={entity.university_id || entity.id} 
                     onClick={() => setSelectedEntityId(entity.university_id || entity.id)}
                     className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm hover:border-primary/50 hover:shadow-md transition-all flex items-center justify-between group"
                  >
                     <div className="w-10 h-10 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <ArrowRight className={`w-5 h-5 transition-transform ${dir === 'rtl' ? 'rotate-180 group-hover:translate-x-[-4px]' : 'group-hover:translate-x-4'}`} />
                     </div>
                     <div className="text-right flex-1 px-4">
                        <h3 className="font-black text-gray-800 dark:text-white text-sm">{entity.university_name || entity.name}</h3>
                        <p className="text-[10px] text-gray-400 font-bold">{entity.full_address || entity.city}</p>
                     </div>
                     <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-white dark:border-gray-800 shadow-inner">
                        <img 
                            src={entity.logo || `https://api.dicebear.com/7.x/initials/svg?seed=${entity.university_name || entity.name}`} 
                            className="w-full h-full object-cover" 
                            alt="Logo"
                        />
                     </div>
                  </button>
               ))}
               
               {(context === 'university' ? universities : privateSchools).length === 0 && (
                  <div className="py-20 flex flex-col items-center justify-center text-center px-10">
                      <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                          <WifiOff className="w-10 h-10 text-gray-300" />
                      </div>
                      <h3 className="text-sm font-black text-gray-800 dark:text-white mb-2">لا توجد مؤسسات مسجلة</h3>
                      <p className="text-[10px] text-gray-400 font-bold leading-relaxed">لم يتم العثور على أي {context === 'university' ? 'جامعات' : 'مدارس خاصة'} في النظام حالياً.</p>
                  </div>
               )}
            </div>
         </div>
      ) : (
         <>
            {/* Quick Stats & Filters */}
            {selectedEntityId && (
                <div className="px-4 mt-2">
                    <div className="bg-primary/5 dark:bg-primary/10 p-4 rounded-[2rem] border border-primary/10 flex items-center justify-between shadow-sm">
                        <button onClick={() => setSelectedEntityId(null)} className="p-2 bg-white dark:bg-gray-800 text-primary rounded-xl text-[9px] font-black border border-primary/20 shadow-sm active:scale-95 transition-all">تغيير المؤسسة</button>
                        <div className="text-right">
                           <h3 className="text-xs font-black text-primary">إدارة كوادر: {
                               context === 'university' 
                               ? universities.find(u => u.university_id === selectedEntityId)?.university_name 
                               : privateSchools.find(s => s.id === selectedEntityId)?.name
                           }</h3>
                           <p className="text-[8px] text-primary/60 font-bold uppercase tracking-widest">{CONTEXT_CONFIGS[context].label}</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="px-4 mt-6">
         <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-xs font-black text-gray-400 uppercase tracking-widest">إحصائيات الكادر</h2>
            <div className="flex gap-1.5">
               {['all', 'active', 'inactive'].map((f) => (
                  <button key={f} onClick={() => setStatusFilter(f as any)} className={`px-2.5 py-1 rounded-lg text-[9px] font-black transition-all ${statusFilter === f ? 'bg-primary text-white shadow-sm' : 'bg-white dark:bg-gray-800 text-gray-400 border border-gray-100 dark:border-gray-700'}`}>
                     {f === 'all' ? 'الكل' : f === 'active' ? 'نشط' : 'معلق'}
                  </button>
               ))}
            </div>
         </div>
         <div className="grid grid-cols-3 gap-2.5">
            {[
               { label: 'إجمالي القوة', value: staffList.length, icon: Users, color: 'blue', bg: 'bg-blue-50 dark:bg-blue-900/20' },
               { label: 'نشط الآن', value: staffList.filter(s => s.status === 'active').length, icon: CheckCircle2, color: 'green', bg: 'bg-green-50 dark:bg-green-900/20' },
               { label: 'بانتظار الموافقة', value: '0', icon: UserPlus, color: 'orange', bg: 'bg-orange-50 dark:bg-orange-900/20' }
            ].map((stat, i) => (
               <div key={i} className={`${stat.bg} p-3.5 rounded-[1.75rem] border border-white dark:border-gray-700 shadow-sm flex flex-col items-center justify-center text-center group hover:scale-[1.02] transition-transform`}>
                  <div className={`w-8 h-8 rounded-2xl ${stat.bg} flex items-center justify-center mb-2 shadow-inner`}>
                     <stat.icon className={`w-4 h-4 text-${stat.color}-500 group-hover:animate-pulse`} />
                  </div>
                  <span className="text-lg font-black text-gray-800 dark:text-white leading-none mb-1">{stat.value}</span>
                  <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">{stat.label}</span>
               </div>
            ))}
         </div>
      </div>

      <div className="p-2 border-b dark:border-gray-800 flex gap-2 overflow-x-auto no-scrollbar mt-6 sticky top-[80px] z-20 bg-gray-50/90 dark:bg-gray-900/90 backdrop-blur-xl">
         {((context === 'university' || context === 'private_school') && !selectedEntityId) ? null : CONTEXT_CONFIGS[context].categories.map((cat: any) => (
            <button key={cat.id} onClick={() => { setActiveTab(cat.id as StaffCategory); setShowForm(false); }} className={`flex-1 min-w-fit px-5 py-2.5 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all duration-300 ${activeTab === cat.id ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-lg scale-95' : 'text-gray-500 hover:bg-white dark:hover:bg-gray-800'}`}>
               <cat.icon className={`w-3.5 h-3.5 ${activeTab === cat.id ? 'text-white dark:text-gray-900' : cat.color || 'text-gray-400'}`} /> 
               <span>{cat.label}</span>
            </button>
         ))}
      </div>

      <div className="p-4">
         {((context === 'university' || context === 'private_school') && !selectedEntityId) ? null : (
             <>
                 {activeTab === 'students' && (
                     <div className="mb-4 space-y-2">
                        {/* Students Filter Logic */}
                     </div>
                 )}

                 <div className="flex gap-2 mb-4">
                    <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-primary text-white p-3 rounded-xl shadow-lg active:scale-95 transition-all"><Plus className="w-6 h-6" /></button>
                    <div className="flex-1 relative">
                       <input type="text" placeholder="بحث..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white" />
                       <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                 </div>

                 {loading ? (
                    <div className="flex flex-col items-center justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary mb-2" /><p className="text-xs font-bold text-gray-500">جاري التحميل...</p></div>
                 ) : (
                    <div className="space-y-3">
                       {filteredStaff.map((staff) => (
                          <div key={staff.uid} className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-all flex items-center justify-between group relative overflow-hidden">
                             {staff.status === 'inactive' && <div className="absolute inset-0 bg-gray-50/50 dark:bg-gray-900/50 backdrop-blur-[1px] z-0"></div>}
                             
                             <div className="flex gap-1 z-10">
                                {['students', 'requests', 'members'].includes(activeTab) ? (
                                    <div className="flex gap-1">
                                        <button onClick={() => handleStudentAction(staff, 'invite_admin')} className="p-2.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-2xl text-[8px] font-black border border-blue-100 dark:border-blue-800 shadow-sm active:scale-95 transition-all">دعوة إدارية</button>
                                        <button onClick={() => handleStudentAction(staff, 'invite_supervisor')} className="p-2.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl text-[8px] font-black border border-indigo-100 dark:border-indigo-800 shadow-sm active:scale-95 transition-all">دعوة إشراف</button>
                                    </div>
                                ) : (
                                    <div className="flex gap-1">
                                        <button onClick={() => setShowConfirmDelete({show: true, uid: staff.uid})} className="p-3 bg-red-50 dark:bg-red-900/20 text-red-400 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-2xl transition-all border border-transparent hover:border-red-200 active:scale-90"><Trash2 className="w-4.5 h-4.5" /></button>
                                        <button onClick={() => openEdit(staff)} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-400 hover:text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-2xl transition-all border border-transparent hover:border-blue-200 active:scale-90"><Edit3 className="w-4.5 h-4.5" /></button>
                                    </div>
                                )}
                             </div>
                             
                             <div className="text-right flex-1 px-4 z-10">
                                <div className="flex items-center justify-end gap-2 mb-0.5">
                                   {staff.status === 'active' ? 
                                      <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> : 
                                      <span className="w-1.5 h-1.5 bg-gray-300 rounded-full"></span>
                                   }
                                   <h4 className="font-black text-gray-800 dark:text-white text-sm leading-tight">{staff.fullName}</h4>
                                </div>
                                <div className="flex flex-wrap justify-end gap-1.5 items-center">
                                   <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-700/50 px-2 py-0.5 rounded-full border border-gray-100 dark:border-gray-600">{(staff as any).jobTitle || (staff as any).specialization || (CONTEXT_CONFIGS[context].categories.find((c: any) => c.id === activeTab)?.label)}</span>
                                   <span className="text-[9px] font-mono text-primary/70">{(staff as any).username || staff.email?.split('@')[0]}</span>
                                </div>
                             </div>

                             <div className="relative z-10">
                                <div className="w-11 h-11 bg-gray-100 dark:bg-gray-700 rounded-2xl flex items-center justify-center p-0.5 border-2 border-white dark:border-gray-800 shadow-sm overflow-hidden ring-2 ring-gray-50 dark:ring-gray-900">
                                   <img 
                                      src={(staff as any).user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${staff.uid}`} 
                                      className="w-full h-full rounded-xl object-cover" 
                                      alt={staff.fullName}
                                   />
                                </div>
                                {staff.status === 'active' && (
                                   <div className="absolute -bottom-1 -right-1 bg-green-500 border-2 border-white dark:border-gray-800 w-3 h-3 rounded-full"></div>
                                )}
                             </div>
                          </div>
                       ))}
                    </div>
                 )}
             </>
         )}
      </div>

   </>
)}

      {showConfirmDelete.show && (
         <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
            <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl border border-red-100 dark:border-red-900/30 text-center scale-up-center">
               <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500 animate-bounce">
                  <AlertCircle className="w-8 h-8" />
               </div>
               <h3 className="text-xl font-black text-gray-800 dark:text-white mb-2">حذف نهائي للكادر؟</h3>
               <p className="text-[10px] text-gray-400 font-bold mb-8 leading-relaxed">سيؤدي هذا الإجراء إلى إزالة العضو تماماً من النظام، وإلغاء كافة صلاحياته وتوثيق العملية في سجل الحذف.</p>
               <div className="flex gap-3">
                  <button onClick={() => setShowConfirmDelete({show: false, uid: ''})} className="flex-1 py-4 bg-gray-50 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs hover:bg-gray-100 transition-all">تراجع</button>
                  <button onClick={() => { handleDelete(showConfirmDelete.uid); setShowConfirmDelete({show: false, uid: ''}); }} className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-black text-xs shadow-lg shadow-red-500/30 active:scale-95 transition-all">تأكيد الحذف</button>
               </div>
            </div>
         </div>
      )}

      {showForm && (
         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl animate-slide-up border border-gray-100 dark:border-gray-800 max-h-[90vh] overflow-y-auto no-scrollbar scroll-smooth">
               
               <div className="flex justify-between items-center mb-6 border-b dark:border-gray-800 pb-4">
                  <button onClick={() => setShowForm(false)} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-500 hover:text-white transition-all shadow-sm"><X className="w-5 h-5" /></button>
                  <div className="text-right">
                     <h2 className="text-xl font-black text-gray-800 dark:text-white">{isEditing ? 'تحديث الكادر' : 'إضافة عضو كادر'}</h2>
                     <p className="text-[9px] text-primary font-bold uppercase tracking-widest">{activeTab} - {context}</p>
                  </div>
               </div>

               <div className="space-y-6">
                  {/* Status Toggle Card */}
                  <div className={`p-4 rounded-[2rem] border transition-all ${formData.status === 'active' ? 'bg-green-50/50 dark:bg-green-900/10 border-green-100 dark:border-green-800' : 'bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-800'}`}>
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                           <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${formData.status === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-600' : 'bg-red-100 dark:bg-red-900/30 text-red-600'}`}>
                              {formData.status === 'active' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                           </div>
                           <div className="text-right">
                              <h3 className="text-xs font-black text-gray-800 dark:text-white">{formData.status === 'active' ? 'الحساب مفعل' : 'الحساب معلق'}</h3>
                              <p className="text-[8px] text-gray-400 font-bold">يتحكم في إمكانية تسجيل الدخول</p>
                           </div>
                        </div>
                        <button onClick={() => setFormData({...formData, status: formData.status === 'active' ? 'inactive' : 'active'})} className={`p-1 w-12 h-6 rounded-full transition-all relative ${formData.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}>
                           <div className={`absolute top-1 bg-white w-4 h-4 rounded-full transition-all ${formData.status === 'active' ? 'right-1' : 'right-7'}`}></div>
                        </button>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                     <div className="space-y-1">
                        <label className="text-[9px] font-black text-gray-400 pr-2 block text-right">الاسم الرباعي الرسمي</label>
                        <input type="text" placeholder="أدخل الاسم بالكامل" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold outline-none dark:text-white border border-transparent focus:border-primary/30 transition-all shadow-inner" />
                     </div>
                     
                     {activeTab === 'founders' ? (
                        <div className="space-y-2 p-4 bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800 rounded-[2rem]">
                           <div className="flex items-center justify-between mb-2">
                              <Shield className="w-5 h-5 text-amber-600" />
                              <label className="text-[10px] font-black text-amber-700 uppercase pr-1 block text-right">المسمى السيادي للمؤسس</label>
                           </div>
                           <input type="text" placeholder="مثلاً: المالك، رئيس مجلس الإدارة، الشريك المؤسس" value={formData.jobTitle} onChange={e => setFormData({...formData, jobTitle: e.target.value})} className="w-full p-4 bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-800 rounded-2xl text-right text-xs font-black outline-none dark:text-amber-500 shadow-sm" />
                        </div>
                     ) : context === 'university' && activeTab === 'admins' && (
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-gray-400 uppercase pr-1 block text-right">المنصب الإداري الجامعي</label>
                           <select 
                              value={formData.universityRole} 
                              onChange={e => setFormData({...formData, universityRole: e.target.value})}
                              className="w-full p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl text-right text-xs font-black outline-none dark:text-white appearance-none shadow-sm"
                           >
                              <option value="">اختر المنصب</option>
                              <option value={UniversityAdminRole.DEAN}>عميد كلية</option>
                              <option value={UniversityAdminRole.VICE_DEAN}>نائب عميد</option>
                              <option value={UniversityAdminRole.REGISTRAR}>مسجل الكلية</option>
                              <option value={UniversityAdminRole.ACADEMIC_AFFAIRS}>عميد الشؤون العلمية</option>
                              <option value={UniversityAdminRole.FINANCIAL_OFFICER}>المراقب المالي</option>
                              <option value={UniversityAdminRole.DEPARTMENT_HEAD}>رئيس قسم</option>
                           </select>
                        </div>
                     )}

                     <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                           <label className="text-[9px] font-black text-gray-400 pr-2 block text-right">اسم المستخدم</label>
                           <div className="relative">
                              <input type="text" placeholder="username" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full p-4 bg-gray-100 dark:bg-gray-800/50 rounded-2xl text-left font-mono text-[10px] outline-none dark:text-white border-2 border-transparent focus:border-primary/20 transition-all shadow-inner" disabled={isEditing} />
                              <AtSign className="absolute right-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
                           </div>
                        </div>
                        <div className="space-y-1">
                           <label className="text-[9px] font-black text-gray-400 pr-2 block text-right">كلمة المرور</label>
                           <div className="relative">
                              <input type="text" placeholder="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-4 bg-gray-100 dark:bg-gray-800/50 rounded-2xl text-left font-mono text-[10px] outline-none dark:text-white border-2 border-transparent focus:border-primary/20 transition-all shadow-inner" />
                              <Key className="absolute right-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
                           </div>
                        </div>
                     </div>

                     <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                           <label className="text-[9px] font-black text-gray-400 pr-2 block text-right">رقم الهاتف</label>
                           <input type="tel" placeholder="09xxxxxxx" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-left font-mono text-[10px] outline-none dark:text-white border border-transparent focus:border-primary/30 transition-all shadow-inner" />
                        </div>
                        <div className="space-y-1">
                           <label className="text-[9px] font-black text-gray-400 pr-2 block text-right">البريد الإلكتروني</label>
                           <input type="email" placeholder="email@example.com" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-left font-mono text-[10px] outline-none dark:text-white border border-transparent focus:border-primary/30 transition-all shadow-inner" />
                        </div>
                     </div>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-[2rem] border border-blue-100 dark:border-blue-800">
                     <div className="flex items-center justify-between mb-4">
                        <div className="text-right">
                           <h3 className="text-xs font-black text-blue-700 dark:text-blue-400">مصفوفة الصلاحيات (ACL)</h3>
                           <p className="text-[8px] text-blue-500">تحكم دقيق في قدرات العضو</p>
                        </div>
                        <Shield className="w-6 h-6 text-blue-600" />
                     </div>
                     
                     <div className="grid grid-cols-2 gap-2">
                        {[
                           { key: 'canCreate', label: 'إضافة محتوى' },
                           { key: 'canEdit', label: 'تعديل المحتوى' },
                           { key: 'canPublish', label: 'نشر مباشر' },
                           { key: 'canDelete', label: 'حذف عناصر' },
                           { key: 'canManageStaff', label: 'إدارة الكوادر', risk: true }
                        ].map((perm: any) => (
                           <button key={perm.key} onClick={() => togglePermission(perm.key)} className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${formData.permissions[perm.key] ? 'bg-white dark:bg-gray-800 border-blue-500 shadow-sm' : 'bg-transparent border-blue-100 dark:border-blue-900 opacity-50'}`}>
                              {formData.permissions[perm.key] ? <ToggleRight className="w-5 h-5 text-blue-600" /> : <ToggleLeft className="w-5 h-5 text-gray-300" />}
                              <span className={`text-[9px] font-black ${perm.risk ? 'text-red-500' : 'text-gray-600 dark:text-gray-300'}`}>{perm.label}</span>
                           </button>
                        ))}
                     </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700">
                     <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 text-right">{CONTEXT_CONFIGS[context].hubLabel}</h3>
                     
                     {context === 'school' && (
                        <div className="max-h-32 overflow-y-auto no-scrollbar grid grid-cols-2 gap-2">
                           {availableClasses.map(cls => {
                              const level = formData.classAccess[cls.id];
                              return (
                                 <div key={cls.id} className={`p-2 rounded-xl border flex flex-col gap-1 transition-all ${level ? 'border-primary bg-primary/5' : 'border-gray-200'}`}>
                                    <div className="flex items-center justify-between">
                                       <button onClick={() => {
                                          const newAccess = { ...formData.classAccess };
                                          if (level) delete newAccess[cls.id];
                                          else newAccess[cls.id] = 'editor';
                                          setFormData({...formData, classAccess: newAccess});
                                       }} className={`w-4 h-4 rounded border flex items-center justify-center ${level ? 'bg-primary border-primary' : 'border-gray-300'}`}>
                                          {level && <Check className="w-3 h-3 text-white" />}
                                       </button>
                                       <span className="text-[9px] font-black truncate">{cls.name}</span>
                                    </div>
                                    {level && (
                                       <select value={level} onChange={e => setFormData({...formData, classAccess: { ...formData.classAccess, [cls.id]: e.target.value }})} className="text-[8px] bg-white dark:bg-gray-900 border-none p-1 rounded font-bold dark:text-white">
                                          <option value="editor">محرر</option>
                                          <option value="viewer">مشاهد</option>
                                       </select>
                                    )}
                                 </div>
                              );
                           })}
                        </div>
                     )}

                     {context === 'university' && (
                        <div className="space-y-4">
                           <div className="bg-white dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                              <div className="flex items-center justify-between mb-3 pb-3 border-b dark:border-gray-800">
                                 <div className="text-right">
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase">الجامعة المحددة</h4>
                                    <p className="text-xs font-black text-primary">{universities.find(u => u.university_id === selectedEntityId)?.university_name}</p>
                                 </div>
                                 <Building2 className="w-5 h-5 text-gray-300" />
                              </div>

                              <div className="grid grid-cols-2 gap-3 mb-3">
                                 <div className="space-y-1">
                                    <label className="text-[9px] font-black text-gray-400 pr-1 block text-right">الكلية</label>
                                    <select value={uniSelection.colId} onChange={e => setUniSelection({...uniSelection, colId: e.target.value, deptId: '', batchId: '', semId: ''})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none dark:text-white border border-transparent focus:border-primary/20 transition-all">
                                       <option value="">اختر الكلية</option>
                                       {universities.find(u => u.university_id === selectedEntityId)?.colleges && Object.values(universities.find(u => u.university_id === selectedEntityId).colleges).map((c: any) => <option key={c.college_id} value={c.college_id}>{c.name_college}</option>)}
                                    </select>
                                 </div>
                                 <div className="space-y-1">
                                    <label className="text-[9px] font-black text-gray-400 pr-1 block text-right">القسم/التخصص</label>
                                    <select value={uniSelection.deptId} onChange={e => setUniSelection({...uniSelection, deptId: e.target.value, batchId: '', semId: ''})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none dark:text-white border border-transparent focus:border-primary/20 transition-all" disabled={!uniSelection.colId}>
                                       <option value="">اختر القسم</option>
                                       {(() => {
                                          const col = Object.values(universities.find(u => u.university_id === selectedEntityId)?.colleges || {}).find((c: any) => c.college_id === uniSelection.colId) as any;
                                          return col?.department && Object.values(col.department).map((d: any) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>);
                                       })()}
                                    </select>
                                 </div>
                              </div>

                              <div className="flex gap-2">
                                 <div className="flex-1 space-y-1">
                                    <label className="text-[9px] font-black text-gray-400 pr-1 block text-right">الدفعة</label>
                                    <select value={uniSelection.batchId} onChange={e => setUniSelection({...uniSelection, batchId: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none dark:text-white border border-transparent focus:border-primary/20 transition-all" disabled={!uniSelection.deptId}>
                                       <option value="">اختر الدفعة</option>
                                       {(() => {
                                          const col = Object.values(universities.find(u => u.university_id === selectedEntityId)?.colleges || {}).find((c: any) => c.college_id === uniSelection.colId) as any;
                                          const dept = col?.department?.[uniSelection.deptId];
                                          return dept?.batches && Object.values(dept.batches).map((b: any) => <option key={b.batch_id} value={b.batch_id}>{b.batch_name}</option>);
                                       })()}
                                    </select>
                                 </div>
                                 <div className="w-24 space-y-1">
                                    <label className="text-[9px] font-black text-gray-400 pr-1 block text-right">السمستر</label>
                                    <select value={uniSelection.semId} onChange={e => setUniSelection({...uniSelection, semId: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none dark:text-white border border-transparent focus:border-primary/20 transition-all" disabled={!uniSelection.batchId}>
                                       <option value="">--</option>
                                       {[1,2,3,4,5,6,7,8,9,10,11,12].map(num => <option key={num} value={num}>{num}</option>)}
                                    </select>
                                 </div>
                                 <button onClick={handleAddUniHub} className="mt-5 p-3.5 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 active:scale-90 transition-all"><Plus className="w-5 h-5" /></button>
                              </div>
                           </div>

                           <div className="flex flex-wrap gap-2 mt-2">
                              {Object.entries(formData.classAccess).map(([id, level]: any) => (
                                 <div key={id} className="bg-primary/5 dark:bg-primary/10 text-primary p-2.5 rounded-2xl border border-primary/10 flex items-center gap-2 group hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-all cursor-default">
                                    <Layers className="w-3 h-3 opacity-50" />
                                    <div className="text-right">
                                       <p className="text-[8px] font-black leading-none mb-0.5">{id.split('_').slice(1, -2).join(' / ')}</p>
                                       <p className="text-[7px] font-bold opacity-60">دفعة #{id.split('_').slice(-2, -1)} - سمستر {id.split('_').slice(-1)}</p>
                                    </div>
                                    <X className="w-3 h-3 cursor-pointer ml-1" onClick={() => {
                                       const next = { ...formData.classAccess };
                                       delete next[id];
                                       setFormData({...formData, classAccess: next});
                                    }} />
                                 </div>
                              ))}
                           </div>
                        </div>
                     )}

                     {context === 'private_school' && (
                        <div className="space-y-4">
                           <div className="bg-white dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                              <div className="flex items-center justify-between mb-3 pb-3 border-b dark:border-gray-800">
                                 <div className="text-right">
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase">المدرسة المحددة</h4>
                                    <p className="text-xs font-black text-primary">{privateSchools.find(s => s.id === selectedEntityId)?.name}</p>
                                 </div>
                                 <School className="w-5 h-5 text-gray-300" />
                              </div>

                              <div className="grid grid-cols-2 gap-3 mb-3">
                                 <div className="space-y-1">
                                    <label className="text-[9px] font-black text-gray-400 pr-1 block text-right">المرحلة الدراسية</label>
                                    <select value={psSelection.stageId} onChange={e => setPsSelection({...psSelection, stageId: e.target.value, gradeId: ''})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none dark:text-white border border-transparent focus:border-primary/20 transition-all">
                                       <option value="">اختر المرحلة</option>
                                       {(() => {
                                          const sch = privateSchools.find(s => s.id === selectedEntityId);
                                          return sch?.stages && Object.values(sch.stages).map((s: any) => <option key={s.id} value={s.id}>{s.label}</option>);
                                       })()}
                                    </select>
                                 </div>
                                 <div className="space-y-1">
                                    <label className="text-[9px] font-black text-gray-400 pr-1 block text-right">الصف الدراسي</label>
                                    <select value={psSelection.gradeId} onChange={e => setPsSelection({...psSelection, gradeId: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none dark:text-white border border-transparent focus:border-primary/20 transition-all" disabled={!psSelection.stageId}>
                                       <option value="">اختر الصف</option>
                                       {(() => {
                                          const sch = privateSchools.find(s => s.id === selectedEntityId);
                                          const stage = sch?.stages?.[psSelection.stageId];
                                          return stage?.grades && Object.values(stage.grades).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>);
                                       })()}
                                    </select>
                                 </div>
                              </div>
                              <button onClick={() => {
                                 if (!psSelection.schoolId || !psSelection.stageId || !psSelection.gradeId) return;
                                 const hubId = `${psSelection.schoolId}_${psSelection.stageId}_${psSelection.gradeId}`;
                                 setFormData({...formData, classAccess: { ...formData.classAccess, [hubId]: 'editor' }});
                              }} className="w-full py-3.5 bg-primary text-white rounded-2xl text-[10px] font-black shadow-lg shadow-primary/20 active:scale-95 transition-all">إضافة نطاق وصول للمدرسة</button>
                           </div>

                           <div className="flex flex-wrap gap-2 mt-2">
                              {Object.entries(formData.classAccess).map(([id, level]: any) => (
                                 <div key={id} className="bg-primary/5 dark:bg-primary/10 text-primary p-2.5 rounded-2xl border border-primary/10 flex items-center gap-2 group hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-all cursor-default">
                                    <School className="w-3 h-3 opacity-50" />
                                    <div className="text-right">
                                       <p className="text-[8px] font-black leading-none mb-0.5">{id.split('_').slice(1).join(' / ')}</p>
                                       <p className="text-[7px] font-bold opacity-60">نطاق مدرسي مفعل</p>
                                    </div>
                                    <X className="w-3 h-3 cursor-pointer ml-1" onClick={() => {
                                       const next = { ...formData.classAccess };
                                       delete next[id];
                                       setFormData({...formData, classAccess: next});
                                    }} />
                                 </div>
                              ))}
                           </div>
                        </div>
                     )}
                  </div>

                  <button onClick={handleSave} disabled={saveLoading} className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">
                     {saveLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                     حفظ وتوثيق الصلاحيات
                  </button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

export default StaffManagementPage;
