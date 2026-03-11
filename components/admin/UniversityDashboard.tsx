
import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Building2, Users, Plus, Search, Edit3, Trash2, 
  Save, X, GraduationCap, School, Loader2, ArrowLeft,
  Filter, MoreVertical, RefreshCw, UserPlus, CheckCircle2
} from 'lucide-react';
import { ref, onValue, set, remove, update, push, get, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface UniversityDashboardProps {
  onBack: () => void;
  userData?: any;
}

const UniversityDashboard: React.FC<UniversityDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  
  // State
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedUniId, setSelectedUniId] = useState<string>('');
  
  const [students, setStudents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Advanced Filtering
  const [filterCollege, setFilterCollege] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterBatch, setFilterBatch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Pagination
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 20;

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'add_student' | 'edit_student'>('add_student');
  const [modalData, setModalData] = useState<any>({});
  const [modalLoading, setModalLoading] = useState<Record<string, boolean>>({});

  // Computed
  const CURRENT_UNI_ID = selectedUniId;
  const currentUni = universities.find(u => u.university_id === selectedUniId);
  const colleges = currentUni?.colleges ? Object.values(currentUni.colleges) : [];
  
  // Derived collections for dropdowns
  const availableColleges = colleges.map((c: any) => ({ id: c.college_id, name: c.name_college, departments: c.department }));
  const selectedCollegeData = availableColleges.find((c: any) => c.id === modalData.college);
  const availableDepartments = selectedCollegeData?.departments ? Object.values(selectedCollegeData.departments).map((d: any) => ({ id: d.department_id, name: d.department_name, batches: d.batches })) : [];
  
  // Batches for the selected department
  const selectedDeptData = availableDepartments.find((d: any) => d.id === modalData.dept);
  const availableBatches = selectedDeptData?.batches ? Object.values(selectedDeptData.batches).map((b: any) => ({ id: b.batch_id, name: b.batch_name })) : [];

  // --- Initial Fetch ---
  useEffect(() => {
    setLoading(true);
    const uniRef = ref(db, 'edu/univ/universities_list');
    const unsubscribe = onValue(uniRef, (snapshot) => {
        if (snapshot.exists()) {
            const list = Object.values(snapshot.val()) as any[];
            setUniversities(list);
            if (list.length > 0 && !selectedUniId) {
                setSelectedUniId(list[0].university_id);
            }
        } else {
            setUniversities([]);
        }
        setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- Fetch Students when Uni Changes ---
  useEffect(() => {
    if (!selectedUniId) return;
    
    // We need to fetch students from all hubs related to this university
    const hubRef = ref(db, 'edu/univ/hub');
    
    get(hubRef).then((snapshot) => {
        if (snapshot.exists()) {
            const allHubs = snapshot.val();
            const uniStudents: any[] = [];
            
            Object.keys(allHubs).forEach(hubKey => {
                if (hubKey.startsWith(`${selectedUniId}_`)) {
                    const studentsNode = allHubs[hubKey].students;
                    if (studentsNode) {
                        Object.entries(studentsNode).forEach(([uid, val]: [string, any]) => {
                            uniStudents.push({
                                uid,
                                ...val,
                                hub_key: hubKey // Store hub key for updates
                            });
                        });
                    }
                }
            });
            setStudents(uniStudents);
        } else {
            setStudents([]);
        }
    });
  }, [selectedUniId, actionLoading]);

  // --- Handlers ---

  const handleStudentSave = async () => {
      if (!modalData.name || !modalData.college || !modalData.dept || !modalData.student_id || !modalData.batch) {
          return alert("البيانات ناقصة (الاسم، الكلية، القسم، الدفعة، الرقم الجامعي)");
      }
      setActionLoading(true);

      try {
          const cleanStudentId = modalData.student_id.trim();
          const cleanName = modalData.name.trim();
          const cleanEmail = (modalData.email || `${cleanStudentId}@university.edu`).trim();

          const isEdit = modalType === 'edit_student';
          const studentUid = isEdit ? modalData.user_id : push(ref(db, 'sys/users/profiles')).key as string;
          
          const batchId = modalData.batch;
          const semesterNum = parseInt(modalData.semester) || 1;
          const numHubKey = `${CURRENT_UNI_ID}_${modalData.college}_${modalData.dept}_${batchId}_${semesterNum}`;

          // --- 1. التحقق من عدم تكرار الرقم الجامعي في نفس المسار ---
          if (!isEdit) {
              const duplicateCheck = await get(ref(db, `edu/univ/hub/${numHubKey}/students`));
              if (duplicateCheck.exists()) {
                  const existingStudents = Object.values(duplicateCheck.val()) as any[];
                  if (existingStudents.some(s => s.student_id === cleanStudentId)) {
                      alert("هذا الرقم الجامعي مسجل مسبقاً في هذه الدفعة والسمستر.");
                      setActionLoading(false);
                      return;
                  }
              }
          }

          // --- 2. جلب الأسماء النصية للأرشفة ---
          const uniName = currentUni?.university_name || '';
          const collegeName = availableColleges.find(c => c.id === modalData.college)?.name || '';
          const deptName = availableDepartments.find(d => d.id === modalData.dept)?.name || '';
          const batchName = availableBatches.find(b => b.id === modalData.batch)?.name || '';

          // Data for Hub (Academic Record)
          const hubPayload = {
              student_id: cleanStudentId,
              user_id: studentUid,
              full_name: cleanName,
              email: cleanEmail,
              password: modalData.password || '123456',
              num_hub: numHubKey,
              semester_number: semesterNum,
              batch_number: batchId,
              university_id: CURRENT_UNI_ID,
              college_id: modalData.college,
              department_id: modalData.dept,
              phone_number: modalData.phone || "",
              enrollment_status: modalData.status || "active",
              // Snapshot names for archival
              academic_snapshot: {
                  university: uniName,
                  college: collegeName,
                  department: deptName,
                  batch: batchName,
                  semester: semesterNum
              },
              updated_at: Date.now(),
              updated_by: userData?.user_id || 'system'
          };

          const updates: any = {};

          // Update Hub
          const targetHubKey = numHubKey; // Use full key for better organization
          updates[`edu/univ/hub/${targetHubKey}/students/${studentUid}`] = hubPayload;

          if (isEdit) {
              // Sync to profile
              updates[`sys/users/profiles/${studentUid}/display_name`] = cleanName;
              updates[`sys/users/profiles/${studentUid}/university_data/college_id`] = modalData.college;
              updates[`sys/users/profiles/${studentUid}/university_data/department_id`] = modalData.dept;
              updates[`sys/users/profiles/${studentUid}/university_data/semester_number`] = semesterNum;
              updates[`sys/users/profiles/${studentUid}/university_data/academic_snapshot`] = hubPayload.academic_snapshot;
              updates[`sys/users/profiles/${studentUid}/num_hub`] = numHubKey;
              
              // If hub key changed (e.g. semester change), delete old one
              if (modalData.num_hub && modalData.num_hub !== numHubKey) {
                  updates[`edu/univ/hub/${modalData.num_hub}/students/${studentUid}`] = null;
              }
          } else {
              const profilePayload = {
                  user_id: studentUid,
                  username: cleanStudentId,
                  display_name: cleanName,
                  first_name: cleanName.split(' ')[0],
                  account_type: "university",
                  is_type: "student",
                  user_email: cleanEmail,
                  user_photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${studentUid}`,
                  university_data: {
                      university_id: CURRENT_UNI_ID,
                      college_id: modalData.college,
                      department_id: modalData.dept,
                      semester_number: semesterNum,
                      academic_snapshot: hubPayload.academic_snapshot
                  },
                  num_hub: numHubKey,
                  is_user_ban: "false",
                  registration_timestamp: Date.now().toString(),
                  total_likes: "0",
                  point_user: "0",
                  phone_visibility: "anyone",
                  email_visibility: "anyone",
                  birthday_visibility: "anyone",
                  search_visibility: "anyone",
                  follow_visibility: "anyone",
                  followers_visibility: "anyone",
                  friends_visibility: "anyone",
                  msg_visibility: "anyone",
                  lock_visibility: "only_me",
              };
              
              updates[`sys/users/profiles/${studentUid}`] = profilePayload;
              updates[`sys/users/settings/${studentUid}`] = {
                  lang: "ar",
                  theme: "light",
                  notifications: true,
                  sound: true,
                  primaryColor: "default",
                  reduceMotion: false,
                  updated_at: serverTimestamp()
              };
          }

          // Enriched Reference System
          updates[`edu/univ/references/${studentUid}`] = {
              hub_path: `edu/univ/hub/${targetHubKey}/students/${studentUid}`,
              hub_key: numHubKey,
              last_updated: Date.now(),
              updated_by: userData?.user_id || 'system',
              status: modalData.status || "active",
              academic_path: `${uniName} > ${collegeName} > ${deptName}`
          };

          // Admin Activity Log
          const logRef = push(ref(db, `sys/system/admin_logs/university`));
          updates[`sys/system/admin_logs/university/${logRef.key}`] = {
              action: isEdit ? 'update_student' : 'add_student',
              admin_id: userData?.user_id || 'unknown',
              admin_name: userData?.display_name || 'Admin',
              student_uid: studentUid,
              student_name: cleanName,
              num_hub: numHubKey,
              timestamp: serverTimestamp()
          };

          await update(ref(db), updates);
          
          alert(isEdit ? "تم تحديث البيانات" : "تم تسجيل الطالب");
          setShowModal(false);
          setModalData({});

      } catch (e) {
          console.error(e);
          alert("حدث خطأ");
      } finally {
          setActionLoading(false);
      }
  };

  const handleDeleteStudent = async (student: any) => {
      if (!confirm('هل أنت متأكد من حذف هذا الطالب؟')) return;
      
      try {
          const updates: any = {};
          // Remove from hub
          updates[`edu/univ/hub/${student.hub_key}/students/${student.uid}`] = null;
          // Remove from profiles
          updates[`sys/users/profiles/${student.uid}`] = null;
          updates[`sys/users/settings/${student.uid}`] = null;
          updates[`edu/univ/references/${student.uid}`] = null;
          
          await update(ref(db), updates);
          setStudents(prev => prev.filter(s => s.uid !== student.uid));
      } catch(e) {
          console.error(e);
          alert("فشل الحذف");
      }
  };

  const openEdit = (student: any) => {
      setModalType('edit_student');
      setModalData({
          user_id: student.uid,
          name: student.full_name,
          email: student.email,
          student_id: student.student_id,
          phone: student.phone_number,
          college: student.college_id,
          dept: student.department_id,
          batch: student.batch_number, // Load batch from student data
          semester: student.semester_number,
          password: student.password,
          hub_key: student.hub_key,
          num_hub: student.num_hub
      });
      setShowModal(true);
  };

  const filteredStudents = students.filter(s => {
      const matchesSearch = s.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          s.student_id?.toString().includes(searchQuery);
      const matchesCollege = filterCollege ? s.college_id === filterCollege : true;
      const matchesDept = filterDept ? s.department_id === filterDept : true;
      const matchesBatch = filterBatch ? s.batch_number === filterBatch : true;
      const matchesStatus = filterStatus === 'all' ? true : s.enrollment_status === filterStatus;
      
      return matchesSearch && matchesCollege && matchesDept && matchesBatch && matchesStatus;
  });

  const paginatedStudents = filteredStudents.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(filteredStudents.length / ITEMS_PER_PAGE);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة الجامعة</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest">University Admin</p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
           <Building2 className="w-6 h-6" />
        </div>
      </div>

      {/* University Selector */}
      <div className="p-4 bg-white dark:bg-gray-800 shadow-sm mb-4">
         <select 
            value={selectedUniId}
            onChange={(e) => setSelectedUniId(e.target.value)}
            className="w-full p-3 bg-gray-50 dark:bg-gray-700 rounded-xl text-right text-sm font-bold outline-none border border-transparent focus:border-primary/30 dark:text-white"
         >
            {universities.map(u => (
                <option key={u.university_id} value={u.university_id}>{u.university_name}</option>
            ))}
         </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 px-4 mb-4">
         <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm text-center">
            <span className="block text-2xl font-black text-primary">{students.length}</span>
            <span className="text-[10px] font-bold text-gray-400">طالب مسجل</span>
         </div>
         <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm text-center">
            <span className="block text-2xl font-black text-blue-500">{colleges.length}</span>
            <span className="text-[10px] font-bold text-gray-400">كليات</span>
         </div>
      </div>

      {/* Content */}
      <div className="px-4">
         <div className="flex gap-2 mb-2">
            <button onClick={() => { setModalType('add_student'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-3 rounded-xl shadow-lg active:scale-95 transition-all">
               <UserPlus className="w-6 h-6" />
            </button>
            <div className="flex-1 relative">
               <input 
                 type="text" 
                 placeholder="بحث عن طالب..." 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white"
               />
               <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
         </div>

         {/* Advanced Filters */}
         <div className="grid grid-cols-2 gap-2 mb-4">
            <select 
               value={filterCollege} 
               onChange={e => { setFilterCollege(e.target.value); setFilterDept(''); setFilterBatch(''); setPage(1); }}
               className="p-2 bg-white dark:bg-gray-800 border rounded-lg text-[9px] font-bold text-right outline-none dark:text-white"
            >
               <option value="">كل الكليات</option>
               {availableColleges.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select 
               value={filterStatus} 
               onChange={e => { setFilterStatus(e.target.value); setPage(1); }}
               className="p-2 bg-white dark:bg-gray-800 border rounded-lg text-[9px] font-bold text-right outline-none dark:text-white"
            >
               <option value="all">كل الحالات</option>
               <option value="active">نشط</option>
               <option value="inactive">غير نشط</option>
               <option value="graduated">خريج</option>
            </select>
         </div>

         <div className="space-y-3 pb-4">
            {loading ? (
                <div className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
            ) : paginatedStudents.length > 0 ? (
                paginatedStudents.map(student => (
                    <div key={student.uid} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group">
                        <div className="flex gap-2">
                            <button onClick={() => handleDeleteStudent(student)} className="p-2 text-red-300 hover:text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg transition-colors">
                                <Trash2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => openEdit(student)} className="p-2 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg transition-colors">
                                <Edit3 className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="text-right flex-1 px-3">
                            <h4 className="font-bold text-gray-800 dark:text-white text-sm">{student.full_name}</h4>
                            <p className="text-[10px] text-gray-400 font-mono">{student.student_id}</p>
                            <div className="flex flex-wrap justify-end gap-1 mt-1">
                                <span className="text-[8px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-gray-500">
                                    {student.college_id}
                                </span>
                                <span className="text-[8px] bg-primary/10 px-1.5 py-0.5 rounded text-primary">
                                    Sem {student.semester_number}
                                </span>
                                {student.enrollment_status === 'active' && <span className="text-[8px] bg-green-100 text-green-600 px-1.5 py-0.5 rounded">نشط</span>}
                            </div>
                        </div>
                        <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <img src={student.profile_image || `https://api.dicebear.com/7.x/identicon/svg?seed=${student.uid}`} className="w-full h-full object-cover" />
                        </div>
                    </div>
                ))
            ) : (
                <div className="text-center py-10 text-gray-400 opacity-60">
                    <Users className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-xs font-bold">لا يوجد طلاب</p>
                </div>
            )}
         </div>

         {/* Pagination */}
         {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pb-24">
               <button 
                  onClick={() => setPage(p => Math.max(1, p - 1))} 
                  disabled={page === 1}
                  className="p-2 bg-white dark:bg-gray-800 rounded-lg border disabled:opacity-30"
               >
                  {dir === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
               </button>
               <span className="text-xs font-black dark:text-white">صفحة {page} من {totalPages}</span>
               <button 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                  disabled={page === totalPages}
                  className="p-2 bg-white dark:bg-gray-800 rounded-lg border disabled:opacity-30"
               >
                  {dir === 'rtl' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
               </button>
            </div>
         )}
      </div>

      {/* Modal */}
      {showModal && (
         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2rem] p-6 shadow-2xl animate-slide-up relative border border-gray-100 dark:border-gray-800 max-h-[90vh] overflow-y-auto no-scrollbar">
               <button onClick={() => setShowModal(false)} className="absolute top-4 left-4 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                  <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
               </button>
               
               <h2 className="text-xl font-black text-gray-800 dark:text-white mb-6 text-right border-b border-gray-100 dark:border-gray-800 pb-4">
                  {modalType === 'add_student' ? 'إضافة طالب جديد' : 'تعديل بيانات الطالب'}
               </h2>

               <div className="space-y-4">
                  <div>
                     <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الاسم الرباعي</label>
                     <input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none dark:text-white" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الرقم الجامعي</label>
                        <input type="text" value={modalData.student_id || ''} onChange={e => setModalData({...modalData, student_id: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-sm font-mono outline-none dark:text-white" />
                     </div>
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">كلمة المرور</label>
                        <input type="text" value={modalData.password || ''} onChange={e => setModalData({...modalData, password: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-sm font-mono outline-none dark:text-white" placeholder="123456" />
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الكلية</label>
                        <select 
                           value={modalData.college || ''} 
                           onChange={e => setModalData({...modalData, college: e.target.value, dept: '', batch: ''})}
                           className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                        >
                           <option value="">اختر الكلية</option>
                           {availableColleges.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                     </div>
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">القسم</label>
                        <select 
                           value={modalData.dept || ''} 
                           onChange={e => setModalData({...modalData, dept: e.target.value, batch: ''})}
                           className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                           disabled={!modalData.college}
                        >
                           <option value="">اختر القسم</option>
                           {availableDepartments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الدفعة</label>
                        <div className="relative">
                            <select 
                            value={modalData.batch || ''} 
                            onChange={e => setModalData({...modalData, batch: e.target.value})}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                            disabled={!modalData.dept || modalLoading.batches}
                            >
                            <option value="">اختر الدفعة</option>
                            {availableBatches.length > 0 ? (
                                availableBatches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)
                            ) : (
                                <option value="" disabled>لا توجد دفعات</option>
                            )}
                            </select>
                            {modalLoading.batches && <div className="absolute left-2 top-1/2 -translate-y-1/2"><Loader2 className="w-3 h-3 animate-spin text-primary" /></div>}
                        </div>
                     </div>
                     <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">السمستر</label>
                        <select 
                           value={modalData.semester || ''} 
                           onChange={e => setModalData({...modalData, semester: e.target.value})}
                           className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                        >
                           {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">حالة الطالب</label>
                        <select 
                            value={modalData.status || 'active'} 
                            onChange={e => setModalData({...modalData, status: e.target.value})}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                        >
                            <option value="active">نشط</option>
                            <option value="inactive">غير نشط</option>
                            <option value="graduated">خريج</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-right text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">الهاتف</label>
                        <input type="tel" value={modalData.phone || ''} onChange={e => setModalData({...modalData, phone: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-mono outline-none dark:text-white" />
                    </div>
                  </div>

                  <button 
                    onClick={handleStudentSave}
                    disabled={actionLoading}
                    className="w-full mt-4 py-4 bg-primary text-white rounded-xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-70"
                  >
                     {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                     <span>حفظ الطالب</span>
                  </button>
               </div>
            </div>
         </div>
      )}

    </div>
  );
};

export default UniversityDashboard;
