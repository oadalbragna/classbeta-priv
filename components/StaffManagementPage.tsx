import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Users, Plus, Search, Edit3, Trash2, Shield, 
  Save, X, GraduationCap, Briefcase, UserCog, School, Building2,
  Loader2, ArrowLeft, WifiOff, Check, Layers, UserPlus
} from 'lucide-react';
import { ref, onValue, set, remove, update, push, get, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import { StaffCategory, StaffRole, StaffMember, StaffContext, UniversityAdminRole } from '../types';
import PendingTeachersPage from './PendingTeachersPage'; // Import New Page

interface StaffManagementPageProps {
  onBack: () => void;
}

const StaffManagementPage: React.FC<StaffManagementPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  
  // Context State (School vs University)
  const [context, setContext] = useState<StaffContext>('school');
  const [activeTab, setActiveTab] = useState<StaffCategory>('teachers');
  const [showPendingPage, setShowPendingPage] = useState(false); // New State for Sub-Page
  
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [availableClasses, setAvailableClasses] = useState<any[]>([]); // School Classes
  const [universities, setUniversities] = useState<any[]>([]); // Universities List
  const [privateSchools, setPrivateSchools] = useState<any[]>([]); // Private Schools List
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState<{
    uid: string;
    fullName: string;
    username: string;
    password: string;
    email: string;
    phone: string;
    // Context fields
    subject: string;
    specialization: string;
    faculty: string;
    department: string;
    jobTitle: string;
    adminRole: UniversityAdminRole | '';
    permissionLevel: StaffRole;
    status: 'active' | 'inactive';
    selectedClasses: string[]; // Store num_hubs (School or Uni IDs)
  }>({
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
    permissionLevel: 'viewer',
    status: 'active',
    selectedClasses: []
  });

  // University Selection State
  const [uniSelection, setUniSelection] = useState({
    uniId: '',
    colId: '',
    deptId: '',
    batchId: '',
    semId: ''
  });

  // Private School Selection State
  const [psSelection, setPsSelection] = useState({
    schoolId: '',
    stageId: '',
    gradeId: ''
  });

  // Dynamic Categories based on Context
  const getCategories = () => {
    if (context === 'school') {
      return [
        { id: 'teachers', label: 'المعلمين', icon: <Briefcase className="w-4 h-4" /> },
        { id: 'admins', label: 'الإدارة المدرسية', icon: <Shield className="w-4 h-4" /> },
        { id: 'counselors', label: 'المشرفين', icon: <UserCog className="w-4 h-4" /> },
      ];
    } else if (context === 'private_school') {
      return [
        { id: 'teachers', label: 'المعلمين', icon: <Briefcase className="w-4 h-4" /> },
        { id: 'admins', label: 'إدارة المدرسة', icon: <Shield className="w-4 h-4" /> },
        { id: 'counselors', label: 'المشرفين التربويين', icon: <UserCog className="w-4 h-4" /> },
      ];
    } else {
      return [
        { id: 'professors', label: 'هيئة التدريس', icon: <GraduationCap className="w-4 h-4" /> },
        { id: 'assistants', label: 'المعيدين', icon: <UserCog className="w-4 h-4" /> },
        { id: 'admins', label: 'إدارة الجامعة', icon: <Shield className="w-4 h-4" /> },
      ];
    }
  };

  // Reset tab when context changes
  useEffect(() => {
    if (context === 'school' || context === 'private_school') setActiveTab('teachers');
    else setActiveTab('professors');
    setFormData(prev => ({ ...prev, selectedClasses: [] }));
  }, [context]);

  // Fetch Classes (School)
  useEffect(() => {
    const levelsRef = ref(db, 'sch/levels');
    onValue(levelsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key, 
          name: val.nm_ar
        }));
        setAvailableClasses(list);
      }
    });
  }, []);

  // Fetch Universities (University)
  useEffect(() => {
    const uniRef = ref(db, 'univ/universities_list');
    onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.values(snapshot.val());
        setUniversities(list);
      }
    });
  }, []);

  // Fetch Private Schools (Private School)
  useEffect(() => {
    const psRef = ref(db, 'priv_sch/list');
    onValue(psRef, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.values(snapshot.val());
        setPrivateSchools(list);
      }
    });
  }, []);

  // Data Fetching (Staff List)
  useEffect(() => {
    setLoading(true);
    setError(null);
    const staffRef = ref(db, `education/${context}/staff/${activeTab}`);
    
    const unsubscribe = onValue(staffRef, (snapshot) => {
      try {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const formattedList = Object.entries(data).map(([key, value]: [string, any]) => ({
            uid: key,
            ...value
          })) as StaffMember[];
          setStaffList(formattedList);
        } else {
          setStaffList([]);
        }
      } catch (err) {
        console.error("Processing Error:", err);
        setError("خطأ في معالجة البيانات");
      } finally {
        setLoading(false);
      }
    }, (error) => {
      console.error("Firebase Error:", error);
      setError("فشل الاتصال بقاعدة البيانات.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [context, activeTab]);

  // Handle Save (Refactored for surgical updates)
  const handleSave = async () => {
    if (!formData.fullName || !formData.email || !formData.username) return alert('يرجى ملء البيانات الأساسية');
    
    setLoading(true);
    try {
      const uid = isEditing ? formData.uid : push(ref(db, 'users/profiles')).key as string;
      const updates: any = {};
      
      // الحقول الأساسية في البروفايل
      updates[`users/profiles/${uid}/username`] = formData.username;
      updates[`users/profiles/${uid}/display_name`] = formData.fullName;
      updates[`users/profiles/${uid}/user_email`] = formData.email;
      updates[`users/profiles/${uid}/phone_number`] = formData.phone;
      updates[`users/profiles/${uid}/account_type`] = context;

      const isTetcherType = (activeTab === 'teachers' || activeTab === 'professors' || activeTab === 'assistants');
      updates[`users/profiles/${uid}/is_type`] = isTetcherType ? 'tetcher' : 'admin';

      // تحديث كلمة المرور فقط إذا تم إدخالها
      if (formData.password) {
          updates[`users/profiles/${uid}/password`] = formData.password;
      }

      // تحديث الأجزاء المحددة داخل تفرع tetcher لجميع كوادر الجامعة أو المعلمين
      if (isTetcherType || context === 'university' || context === 'private_school') {
          updates[`users/profiles/${uid}/tetcher/tetcher_role`] = formData.permissionLevel;
          updates[`users/profiles/${uid}/tetcher/tetcher_selects`] = formData.selectedClasses;
          updates[`users/profiles/${uid}/tetcher/teacher_status`] = 'active';

          // حفظ بيانات المسار الأكاديمي الأساسي لضمان انتماء الدكتور/الموظف
          if (context === 'university' && uniSelection.uniId) {
              updates[`users/profiles/${uid}/tetcher/university_data`] = {
                  university_id: uniSelection.uniId,
                  college_id: uniSelection.colId,
                  department_id: uniSelection.deptId
              };
          }

          if (context === 'private_school' && psSelection.schoolId) {
              updates[`users/profiles/${uid}/private_school_data`] = {
                  school_id: psSelection.schoolId,
                  stage_id: psSelection.stageId,
                  grade_id: psSelection.gradeId
              };
          }
      }

      if (context === 'university' && activeTab === 'admins') {
          updates[`users/profiles/${uid}/admin_role`] = formData.adminRole;
          if (uniSelection.uniId) {
              updates[`users/profiles/${uid}/university_data`] = {
                  university_id: uniSelection.uniId,
                  college_id: uniSelection.colId,
                  department_id: uniSelection.deptId,
                  semester_id: uniSelection.semId || "1"
              };
              // Add to university specific admin list for easier indexing
              updates[`univ/admins/${uniSelection.uniId}/${uid}`] = {
                  role: formData.adminRole,
                  college_id: uniSelection.colId,
                  name: formData.fullName
              };
          }
      }

      // بيانات العضو الجديد (تضاف فقط عند الإنشاء)
      if (!isEditing) {
          updates[`users/profiles/${uid}/user_photo`] = `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`;
          updates[`users/profiles/${uid}/user_id`] = uid;
          updates[`users/profiles/${uid}/is_user_ban`] = "false";
          updates[`users/profiles/${uid}/registration_timestamp`] = Date.now().toString();
      }

      // تحديث بيانات التخصص في التعليم (Education branch)
      const staffBaseData = {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        status: formData.status,
        updatedAt: Date.now(),
        ...((context === 'school' || context === 'private_school') ? { subject: formData.subject, jobTitle: activeTab === 'admins' ? formData.jobTitle : 'Teacher' } : { specialization: formData.specialization, faculty: formData.faculty, department: formData.department, jobTitle: activeTab === 'admins' ? formData.jobTitle : 'Professor' })
      };
      
      updates[`education/${context}/staff/${activeTab}/${uid}`] = staffBaseData;
      updates[`education/${context}/staff/permissions/${uid}`] = {
        role: formData.permissionLevel,
        category: activeTab,
        context: context,
        assignedAt: Date.now()
      };

      await update(ref(db), updates);

      setShowForm(false);
      resetForm();
      alert(isEditing ? 'تم تحديث البيانات بنجاح' : 'تم إضافة العضو بنجاح');
    } catch (error) {
      console.error(error);
      alert('حدث خطأ أثناء الحفظ');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (uid: string) => {
    if (confirm('هل أنت متأكد من حذف هذا العضو؟ سيتم إزالة صلاحياته وملفه الشخصي.')) {
      try {
        const updates: any = {};
        updates[`education/${context}/staff/${activeTab}/${uid}`] = null;
        updates[`education/${context}/staff/permissions/${uid}`] = null;
        updates[`users/profiles/${uid}`] = null; 
        await update(ref(db), updates);
      } catch (error) {
        console.error(error);
      }
    }
  };

  const openEdit = (staff: StaffMember) => {
    get(ref(db, `users/profiles/${staff.uid}`)).then((snap) => {
        const profile = snap.val() || {};
        const tetcherData = profile.tetcher || {};
        const uData = tetcherData.university_data || profile.university_data || {};
        const psData = profile.private_school_data || {};
        
        setFormData({
            uid: staff.uid,
            fullName: profile.display_name || staff.fullName || '',
            email: profile.user_email || staff.email || '',
            username: profile.username || '',
            password: profile.password || '',
            phone: profile.phone_number || staff.phone || '',
            subject: (staff as any).subject || '',
            specialization: (staff as any).specialization || '',
            faculty: (staff as any).faculty || '',
            department: (staff as any).department || '',
            jobTitle: (staff as any).jobTitle || '',
            permissionLevel: tetcherData.tetcher_role || 'viewer', 
            status: staff.status || 'active',
            selectedClasses: tetcherData.tetcher_selects || []
        });

        if (context === 'university') {
            setUniSelection({
                uniId: uData.university_id || '',
                colId: uData.college_id || '',
                deptId: uData.department_id || '',
                batchId: '',
                semId: ''
            });
        }

        if (context === 'private_school') {
            setPsSelection({
                schoolId: psData.school_id || '',
                stageId: psData.stage_id || '',
                gradeId: psData.grade_id || ''
            });
        }
        
        setIsEditing(true);
        setShowForm(true);
    }).catch(err => {
        console.warn("Could not fetch full profile, using local data", err);
        setFormData({
            uid: staff.uid,
            fullName: staff.fullName || '',
            email: staff.email || '',
            username: '',
            password: '',
            phone: staff.phone || '',
            subject: (staff as any).subject || '',
            specialization: (staff as any).specialization || '',
            faculty: (staff as any).faculty || '',
            department: (staff as any).department || '',
            jobTitle: (staff as any).jobTitle || '',
            permissionLevel: 'viewer', 
            status: staff.status || 'active',
            selectedClasses: []
        });
        setIsEditing(true);
        setShowForm(true);
    });
  };

  const resetForm = () => {
    setFormData({
      uid: '', fullName: '', username: '', password: '', email: '', phone: '', subject: '', specialization: '', 
      faculty: '', department: '', jobTitle: '', permissionLevel: 'viewer', status: 'active', selectedClasses: []
    });
    setUniSelection({ uniId: '', colId: '', deptId: '', batchId: '', semId: '' });
    setPsSelection({ schoolId: '', stageId: '', gradeId: '' });
    setIsEditing(false);
  };

  const toggleClassSelection = (classId: string) => {
      setFormData(prev => {
          const current = prev.selectedClasses || [];
          if (current.includes(classId)) {
              return { ...prev, selectedClasses: current.filter(id => id !== classId) };
          } else {
              return { ...prev, selectedClasses: [...current, classId] };
          }
      });
  };

  const handleAddUniSelection = () => {
    if (!uniSelection.uniId || !uniSelection.colId || !uniSelection.deptId || !uniSelection.batchId || !uniSelection.semId) {
      alert("يرجى اختيار الجامعة، الكلية، القسم، الدفعة، والسمستر");
      return;
    }
    const hubId = `${uniSelection.uniId}_${uniSelection.colId}_${uniSelection.deptId}_${uniSelection.batchId}_${uniSelection.semId}`;
    if (!formData.selectedClasses.includes(hubId)) {
      setFormData(prev => ({
        ...prev,
        selectedClasses: [...prev.selectedClasses, hubId]
      }));
    }
  };

  const getUniSelectionLabel = (hubId: string) => {
    const parts = hubId.split('_');
    if (parts.length !== 5) return hubId;
    const [uId, cId, dId, bId, sId] = parts;
    const uni = universities.find(u => u.university_id === uId);
    const col = uni?.colleges?.[cId];
    const dept = col?.department?.[dId];
    return `${uni?.university_name || uId} - ${col?.name_college || cId} - ${dept?.department_name || dId} - Batch ${bId} (Sem ${sId})`;
  };

  const selectedUniData = universities.find(u => u.university_id === uniSelection.uniId);
  const colleges = selectedUniData?.colleges ? Object.values(selectedUniData.colleges) : [];
  const selectedColData = colleges.find((c: any) => c.college_id === uniSelection.colId) as any;
  const departments = selectedColData?.department ? Object.values(selectedColData.department) : [];
  const selectedDeptData = departments.find((d: any) => d.department_id === uniSelection.deptId) as any;
  const batches = selectedDeptData?.batches ? Object.values(selectedDeptData.batches) : [];

  const filteredStaff = staffList.filter(s => 
    s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (showPendingPage) {
      return <PendingTeachersPage onBack={() => setShowPendingPage(false)} />;
  }

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة الكادر</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest">
               {context === 'school' ? 'School Staff' : context === 'private_school' ? 'Private School Staff' : 'University Staff'}
           </p>
        </div>
        
        <button 
            onClick={() => setShowPendingPage(true)}
            className="w-10 h-10 bg-orange-100 dark:bg-orange-900/20 rounded-2xl flex items-center justify-center text-orange-600 hover:bg-orange-200 transition-colors relative"
            title="طلبات الانضمام"
        >
           <UserPlus className="w-6 h-6" />
           <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-900 animate-pulse"></span>
        </button>
      </div>

      {/* Context Switcher */}
      <div className="p-4 pb-0">
         <div className="bg-gray-200 dark:bg-gray-800 p-1 rounded-2xl flex gap-1">
            <button 
               onClick={() => setContext('school')}
               className={`flex-1 py-3 rounded-xl text-[10px] font-black flex flex-col items-center justify-center gap-1 transition-all ${context === 'school' ? 'bg-white dark:bg-gray-700 shadow-md text-primary' : 'text-gray-500'}`}
            >
               <School className="w-4 h-4" />
               مدرسي عام
            </button>
            <button 
               onClick={() => setContext('university')}
               className={`flex-1 py-3 rounded-xl text-[10px] font-black flex flex-col items-center justify-center gap-1 transition-all ${context === 'university' ? 'bg-white dark:bg-gray-700 shadow-md text-primary' : 'text-gray-500'}`}
            >
               <Building2 className="w-4 h-4" />
               جامعي
            </button>
            <button 
               onClick={() => setContext('private_school')}
               className={`flex-1 py-3 rounded-xl text-[10px] font-black flex flex-col items-center justify-center gap-1 transition-all ${context === 'private_school' ? 'bg-white dark:bg-gray-700 shadow-md text-primary' : 'text-gray-500'}`}
            >
               <Layers className="w-4 h-4" />
               مدرسة خاصة
            </button>
         </div>
      </div>

      {/* Categories Tabs */}
      <div className="bg-white dark:bg-gray-800 p-2 border-b border-gray-100 dark:border-gray-700 flex gap-2 overflow-x-auto no-scrollbar mt-4 sticky top-[80px] z-20">
         {getCategories().map((cat) => (
            <button 
              key={cat.id}
              onClick={() => { setActiveTab(cat.id as StaffCategory); setShowForm(false); }}
              className={`flex-1 min-w-fit px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${activeTab === cat.id ? 'bg-gray-900 dark:bg-gray-700 text-white shadow-md' : 'bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
            >
               {cat.icon}
               <span>{cat.label}</span>
            </button>
         ))}
      </div>

      {/* Main Content */}
      <div className="p-4">
         <div className="flex gap-2 mb-4">
            <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-primary text-white p-3 rounded-xl shadow-lg active:scale-95 transition-all">
               <Plus className="w-6 h-6" />
            </button>
            <div className="flex-1 relative">
               <input 
                 type="text" 
                 placeholder="بحث بالاسم..." 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white"
               />
               <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
         </div>

         {loading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-50">
               <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
               <p className="text-xs font-bold text-gray-500 dark:text-gray-400">جاري تحميل البيانات...</p>
            </div>
         ) : error ? (
            <div className="text-center py-10 flex flex-col items-center opacity-60">
               <WifiOff className="w-12 h-12 text-red-400 mb-2" />
               <p className="text-sm font-bold text-gray-600 dark:text-gray-300">{error}</p>
            </div>
         ) : (
            <div className="space-y-3">
               {filteredStaff.map((staff) => (
                  <div key={staff.uid} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group transition-all hover:border-primary/20">
                     <div className="flex gap-2">
                        <button onClick={() => handleDelete(staff.uid)} className="p-2 text-red-300 hover:text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg transition-colors">
                           <Trash2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => openEdit(staff)} className="p-2 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg transition-colors">
                           <Edit3 className="w-4 h-4" />
                        </button>
                     </div>
                     
                     <div className="text-right flex-1 px-3">
                        <h4 className="font-bold text-gray-800 dark:text-white text-sm">{staff.fullName}</h4>
                        <p className="text-[10px] text-gray-400 font-mono">{staff.email}</p>
                        
                        <div className="flex gap-1 mt-1 flex-wrap justify-end">
                           {(staff as any).subject && (
                              <span className="bg-blue-50 text-blue-600 text-[9px] px-2 py-0.5 rounded border border-blue-100">
                                 {(staff as any).subject}
                              </span>
                           )}
                           {(staff as any).faculty && (
                              <span className="bg-purple-50 text-purple-600 text-[9px] px-2 py-0.5 rounded border border-purple-100">
                                 {(staff as any).faculty}
                              </span>
                           )}
                           {(staff as any).jobTitle && (
                              <span className="bg-gray-100 text-gray-600 text-[9px] px-2 py-0.5 rounded border border-gray-200">
                                 {(staff as any).jobTitle}
                              </span>
                           )}
                        </div>
                     </div>

                     <div className="w-10 h-10 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center border border-gray-100 dark:border-gray-600 text-gray-400 dark:text-gray-300">
                        {context === 'private_school' ? <Layers className="w-5 h-5" /> : context === 'school' ? <Briefcase className="w-5 h-5" /> : <GraduationCap className="w-5 h-5" />}
                     </div>
                  </div>
               ))}
               {filteredStaff.length === 0 && (
                  <div className="text-center py-10 text-gray-400 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                     <Users className="w-10 h-10 mx-auto mb-2 opacity-50" />
                     <p className="text-xs font-bold">لا يوجد أعضاء في هذه القائمة</p>
                  </div>
               )}
            </div>
         )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2rem] p-6 shadow-2xl animate-slide-up relative border border-gray-100 dark:border-gray-800 max-h-[90vh] overflow-y-auto no-scrollbar">
               <button onClick={() => setShowForm(false)} className="absolute top-4 left-4 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                  <X className="w-5 h-5 text-gray-400" />
               </button>
               
               <h2 className="text-xl font-black text-gray-800 dark:text-white mb-6 text-right border-b border-gray-100 dark:border-gray-800 pb-4">
                  {isEditing ? 'تعديل بيانات العضو' : 'إضافة عضو جديد'}
               </h2>

               <div className="space-y-4 max-h-[65vh] overflow-y-auto no-scrollbar px-1">
                  
                  {/* Basic Info */}
                  <div>
                     <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الاسم الكامل</label>
                     <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="الاسم" />
                  </div>

                  {/* Credentials */}
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">اسم المستخدم</label>
                        <input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-sm font-mono outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="username" disabled={isEditing && formData.uid !== ''} />
                     </div>
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">كلمة المرور</label>
                        <input type="text" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-sm font-mono outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder={isEditing ? "(اتركه فارغاً للإبقاء)" : "******"} />
                     </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الهاتف</label>
                        <input type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="0900000000" />
                     </div>
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">البريد الإلكتروني</label>
                        <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-sm font-mono outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="email@edu.com" />
                     </div>
                  </div>

                  {/* Context Specific Fields */}
                  {(context === 'school' || context === 'private_school') && (
                     <>
                        {activeTab === 'teachers' && (
                           <div>
                              <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">المادة الدراسية</label>
                              <input type="text" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="فيزياء، رياضيات..." />
                           </div>
                        )}
                        {activeTab === 'admins' && (
                           <div>
                              <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">المسمى الوظيفي</label>
                              <input type="text" value={formData.jobTitle} onChange={e => setFormData({...formData, jobTitle: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="مدير، وكيل..." />
                           </div>
                        )}
                     </>
                  )}

                  {context === 'university' && (
                     <>
                        <div className="grid grid-cols-2 gap-3">
                           <div>
                              <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">التخصص</label>
                              <input type="text" value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="هندسة برمجيات" />
                           </div>
                           <div>
                              <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">نوع الإشراف / المسمى</label>
                              {activeTab === 'admins' ? (
                                 <select 
                                    value={formData.adminRole} 
                                    onChange={e => setFormData({...formData, adminRole: e.target.value as UniversityAdminRole})}
                                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white"
                                 >
                                    <option value="">اختر الدور الإداري</option>
                                    <option value={UniversityAdminRole.DEAN}>عميد</option>
                                    <option value={UniversityAdminRole.REGISTRAR}>مسجل</option>
                                    <option value={UniversityAdminRole.VICE_DEAN}>نائب عميد</option>
                                    <option value={UniversityAdminRole.DEPARTMENT_HEAD}>رئيس قسم</option>
                                    <option value={UniversityAdminRole.ACADEMIC_AFFAIRS}>شؤون علمية</option>
                                    <option value={UniversityAdminRole.FINANCIAL_OFFICER}>مسؤول مالي</option>
                                 </select>
                              ) : (
                                 <input type="text" value={formData.jobTitle} onChange={e => setFormData({...formData, jobTitle: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary dark:text-white" placeholder="عميد، مسجل..." />
                              )}
                           </div>
                        </div>

                        {/* Hierarchy Selection for Admins */}
                        {activeTab === 'admins' && (
                           <div className="space-y-3 p-4 bg-gray-100 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700">
                              <label className="block text-right text-xs font-black text-gray-500 mb-2">التبعية الإدارية (هرمية)</label>
                              <select 
                                 value={uniSelection.uniId}
                                 onChange={e => setUniSelection({...uniSelection, uniId: e.target.value, colId: '', deptId: ''})}
                                 className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-gray-200"
                              >
                                 <option value="">اختر الجامعة</option>
                                 {universities.map(u => <option key={u.university_id} value={u.university_id}>{u.university_name}</option>)}
                              </select>
                              <select 
                                 value={uniSelection.colId}
                                 onChange={e => setUniSelection({...uniSelection, colId: e.target.value, deptId: ''})}
                                 className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-gray-200"
                                 disabled={!uniSelection.uniId}
                              >
                                 <option value="">اختر الكلية</option>
                                 {selectedUniData?.colleges && Object.values(selectedUniData.colleges).map((c: any) => (
                                    <option key={c.college_id} value={c.college_id}>{c.name_college}</option>
                                 ))}
                              </select>
                              <select 
                                 value={uniSelection.deptId}
                                 onChange={e => setUniSelection({...uniSelection, deptId: e.target.value})}
                                 className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-gray-200"
                                 disabled={!uniSelection.colId}
                              >
                                 <option value="">اختر القسم (اختياري)</option>
                                 {selectedColData?.department && Object.values(selectedColData.department).map((d: any) => (
                                    <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                                 ))}
                              </select>
                           </div>
                        )}
                     </>
                  )}

                  {/* Permission / Role Selection */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800">
                     <label className="block text-right text-xs font-black text-blue-600 dark:text-blue-400 mb-2 flex items-center justify-end gap-2">
                        الدور والصلاحيات
                        <Shield className="w-4 h-4" />
                     </label>
                     <div className="flex gap-2">
                        {[
                           { id: 'viewer', label: 'مشاهد فقط' },
                           { id: 'editor', label: 'محرر محتوى' },
                           { id: 'admin', label: 'مشرف عام' }
                        ].map(role => (
                           <button 
                             key={role.id}
                             onClick={() => setFormData({...formData, permissionLevel: role.id as StaffRole})}
                             className={`flex-1 py-2 rounded-lg text-[10px] font-bold border transition-all ${formData.permissionLevel === role.id ? 'bg-blue-500 text-white border-blue-500' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}
                           >
                              {role.label}
                           </button>
                        ))}
                     </div>
                  </div>

                  {/* Hub Selection */}
                  {((activeTab === 'teachers' && (context === 'school' || context === 'private_school')) || (context === 'university')) && (
                      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                          
                          {context === 'school' ? (
                              <>
                                  <label className="block text-right text-xs font-black text-gray-500 dark:text-gray-300 mb-2">تحديد الفصول الدراسية (الإشراف)</label>
                                  <div className="max-h-32 overflow-y-auto no-scrollbar grid grid-cols-2 gap-2">
                                      {availableClasses.map(cls => {
                                          const isSelected = formData.selectedClasses.includes(cls.id);
                                          return (
                                              <button 
                                                key={cls.id}
                                                onClick={() => toggleClassSelection(cls.id)}
                                                className={`p-2 rounded-lg text-[10px] font-bold border flex items-center justify-between transition-all ${isSelected ? 'bg-green-50 dark:bg-green-900/20 border-green-500 text-green-700 dark:text-green-400' : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400'}`}
                                              >
                                                  <span>{cls.name}</span>
                                                  {isSelected && <Check className="w-3 h-3" />}
                                              </button>
                                          );
                                      })}
                                  </div>
                              </>
                          ) : context === 'private_school' ? (
                              <>
                                  <label className="block text-right text-xs font-black text-gray-500 dark:text-gray-300 mb-2 flex items-center gap-2">
                                      <Layers className="w-4 h-4 text-primary" />
                                      تحديد تبعية المدرسة الخاصة
                                  </label>
                                  
                                  <div className="space-y-3">
                                      <select 
                                          value={psSelection.schoolId}
                                          onChange={e => setPsSelection({...psSelection, schoolId: e.target.value, stageId: '', gradeId: ''})}
                                          className="w-full p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                      >
                                          <option value="">اختر المدرسة</option>
                                          {privateSchools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                      </select>

                                      <select 
                                          value={psSelection.stageId}
                                          onChange={e => setPsSelection({...psSelection, stageId: e.target.value, gradeId: ''})}
                                          className="w-full p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                          disabled={!psSelection.schoolId}
                                      >
                                          <option value="">اختر المرحلة</option>
                                          {(() => {
                                              const school = privateSchools.find(s => s.id === psSelection.schoolId);
                                              return school?.stages ? Object.values(school.stages).map((s: any) => <option key={s.id} value={s.id}>{s.label}</option>) : null;
                                          })()}
                                      </select>

                                      <select 
                                          value={psSelection.gradeId}
                                          onChange={e => setPsSelection({...psSelection, gradeId: e.target.value})}
                                          className="w-full p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                          disabled={!psSelection.stageId}
                                      >
                                          <option value="">اختر الصف</option>
                                          {(() => {
                                              const school = privateSchools.find(s => s.id === psSelection.schoolId);
                                              const stage = school?.stages?.[psSelection.stageId];
                                              return stage?.grades ? Object.values(stage.grades).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>) : null;
                                          })()}
                                      </select>
                                  </div>
                              </>
                          ) : (
                              <>
                                  <label className="block text-right text-xs font-black text-gray-500 dark:text-gray-300 mb-2 flex items-center gap-2">
                                      <Building2 className="w-4 h-4 text-primary" />
                                      تحديد الجامعات والكليات (الإشراف)
                                  </label>
                                  
                                  <div className="space-y-3 mb-3">
                                      <select 
                                          value={uniSelection.uniId}
                                          onChange={e => setUniSelection({...uniSelection, uniId: e.target.value, colId: '', deptId: '', batchId: '', semId: ''})}
                                          className="w-full p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                      >
                                          <option value="">اختر الجامعة</option>
                                          {universities.map(u => <option key={u.university_id} value={u.university_id}>{u.university_name}</option>)}
                                      </select>

                                      <select 
                                          value={uniSelection.colId}
                                          onChange={e => setUniSelection({...uniSelection, colId: e.target.value, deptId: '', batchId: '', semId: ''})}
                                          className="w-full p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                          disabled={!uniSelection.uniId}
                                      >
                                          <option value="">اختر الكلية</option>
                                          {selectedUniData?.colleges && Object.values(selectedUniData.colleges).map((c: any) => (
                                              <option key={c.college_id} value={c.college_id}>{c.name_college}</option>
                                          ))}
                                      </select>

                                      <select 
                                          value={uniSelection.deptId}
                                          onChange={e => setUniSelection({...uniSelection, deptId: e.target.value, batchId: '', semId: ''})}
                                          className="w-full p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                          disabled={!uniSelection.colId}
                                      >
                                          <option value="">اختر التخصص/القسم</option>
                                          {selectedColData?.department && Object.values(selectedColData.department).map((d: any) => (
                                              <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                                          ))}
                                      </select>

                                      <div className="flex gap-2">
                                          <select 
                                              value={uniSelection.batchId}
                                              onChange={e => setUniSelection({...uniSelection, batchId: e.target.value})}
                                              className="flex-1 p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                              disabled={!uniSelection.deptId}
                                          >
                                              <option value="">الدفعة</option>
                                              {batches.length > 0 ? (
                                                  batches.map((b: any) => <option key={b.batch_id} value={b.batch_id}>{b.batch_name}</option>)
                                              ) : (
                                                  Array.from({length: 30}, (_, i) => <option key={i+1} value={i+1}>الدفعة {i+1}</option>)
                                              )}
                                          </select>
                                          <select 
                                              value={uniSelection.semId}
                                              onChange={e => setUniSelection({...uniSelection, semId: e.target.value})}
                                              className="flex-1 p-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold dark:text-white"
                                              disabled={!uniSelection.batchId}
                                          >
                                              <option value="">السمستر</option>
                                              {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>سمستر {n}</option>)}
                                          </select>
                                          <button 
                                              onClick={handleAddUniSelection}
                                              disabled={!uniSelection.semId}
                                              className="bg-primary text-white p-2 rounded-lg disabled:opacity-50"
                                          >
                                              <Plus className="w-4 h-4" />
                                          </button>
                                      </div>
                                  </div>

                                  <div className="max-h-24 overflow-y-auto no-scrollbar space-y-1">
                                      {formData.selectedClasses.map(hubId => (
                                          <div key={hubId} className="flex items-center justify-between bg-green-50 dark:bg-green-900/20 p-2 rounded-lg border border-green-200 dark:border-green-800">
                                              <span className="text-[10px] font-bold text-green-700 dark:text-green-300 truncate w-4/5">{getUniSelectionLabel(hubId)}</span>
                                              <button onClick={() => toggleClassSelection(hubId)} className="text-red-400 hover:text-red-600"><X className="w-3 h-3" /></button>
                                          </div>
                                      ))}
                                  </div>
                              </>
                          )}
                      </div>
                  )}

               </div>

               <button 
                 onClick={handleSave}
                 disabled={loading}
                 className="w-full mt-6 py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-70"
               >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  <span>حفظ البيانات</span>
               </button>
            </div>
         </div>
      )}

    </div>
  );
};

export default StaffManagementPage;