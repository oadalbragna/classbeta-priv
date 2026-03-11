import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, Building2, School, Layers, Plus, Trash2, UserPlus, 
  Loader2, ChevronLeft, ChevronRight, Save, Search, Edit3, Lock, User, Hash, Key, 
  Languages, Globe, CheckCircle2, RefreshCw, Mail, Phone, GraduationCap, AtSign,
  UserCheck, Link, ChevronDown, ChevronUp, Filter, X, Calendar, AlertTriangle, Info, Eye
} from 'lucide-react';
import { ref, set, push, get, onValue, update, serverTimestamp, query, orderByChild, equalTo } from 'firebase/database';
import { db } from '../firebase';

interface AddUniversityPageProps {
  onBack: () => void;
  currentUser?: any;
}

const ITEMS_PER_PAGE = 10;

const AddUniversityPage: React.FC<AddUniversityPageProps> = ({ onBack, currentUser }) => {
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'preview'>('list');
  const [step, setStep] = useState(1);
  
  // Search & Filter States
  const [uniSearchQuery, setUniSearchQuery] = useState('');
  const [uniFilterType, setUniFilterType] = useState('all');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Data States
  const [universities, setUniversities] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form States
  const [uniData, setUniData] = useState({
    university_name: '', 
    university_id_en: '', 
    type: 'حكومية',
    full_address: '',
    email: '',
  });

  const [colleges, setColleges] = useState<any[]>([
    { 
      tempId: 'c1', 
      college_id: '', 
      college_id_name: '', 
      departments: [{ 
          tempId: 'd1', 
          department_id: '', 
          department_id_name: '',
          batches: [] as any[], 
          tempBatchName: '',
          tempBatchId: '' 
      }] 
    }
  ]);

  const [students, setStudents] = useState<any[]>([]);

  const isAdmin = currentUser?.account_type === 'owner' || currentUser?.is_type === 'admin';

  // Fetch Universities
  useEffect(() => {
    const uniRef = ref(db, 'edu/univ/universities_list');
    const unsubscribe = onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setUniversities(Object.values(data));
      } else {
        setUniversities([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setUniData({ university_name: '', university_id_en: '', type: 'حكومية', full_address: '', email: '' });
    setColleges([{ 
        tempId: 'c1', 
        college_id: '', 
        college_id_name: '', 
        departments: [{ 
            tempId: 'd1', 
            department_id: '', 
            department_id_name: '', 
            batches: [], 
            tempBatchName: '',
            tempBatchId: ''
        }] 
    }]);
    setStudents([]);
    setStudentSearchQuery('');
    setStep(1);
  };

  const sanitizeId = (val: string, prefix: string) => {
    if (!val || !val.trim()) return `${prefix}_${Date.now()}`;
    return val.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  };

  // Check for duplicate names in hierarchy
  const checkDuplicateName = (level: 'college' | 'dept', name: string, parentIdx?: number) => {
    if (level === 'college') {
      return colleges.some(c => c.college_id_name.trim() === name.trim());
    } else if (level === 'dept' && parentIdx !== undefined) {
      return colleges[parentIdx].departments.some((d: any) => d.department_id_name.trim() === name.trim());
    }
    return false;
  };

  const handleEditUni = async (uni: any) => {
    setLoading(true);
    setEditingId(uni.university_id);
    setUniData({
      university_name: uni.university_name,
      university_id_en: uni.university_id,
      type: uni.type || 'حكومية',
      full_address: uni.full_address || '',
      email: uni.email || '',
    });

    const formattedColleges = Object.values(uni.colleges || {}).map((c: any) => ({
      tempId: Math.random().toString(),
      college_id: c.college_id,
      college_id_name: c.name_college,
      departments: Object.values(c.department || {}).map((d: any) => ({
        tempId: Math.random().toString(),
        department_id: d.department_id,
        department_id_name: d.department_name,
        batches: d.batches ? Object.values(d.batches) : [], 
        tempBatchName: '',
        tempBatchId: ''
      }))
    }));
    setColleges(formattedColleges);

    // Fetch students selectively (Lazy Loading from hubs)
    try {
      const hubRef = ref(db, 'edu/univ/hub');
      const hubSnap = await get(hubRef);
      if (hubSnap.exists()) {
        const allHubs = hubSnap.val();
        let uniStudents: any[] = [];
        
        Object.keys(allHubs).forEach(hubKey => {
          if (hubKey.startsWith(`${uni.university_id}_`)) {
            const studentsNode = allHubs[hubKey].students;
            if (studentsNode) {
              Object.values(studentsNode).forEach((s: any) => {
                uniStudents.push({
                  ...s,
                  id: s.user_id,
                  student_id_manual: s.student_id,
                  user_email: s.email,
                  sync_status: 'synced',
                  expanded: false
                });
              });
            }
          }
        });
        setStudents(uniStudents);
      }
    } catch (err) {
      console.error("Error fetching students:", err);
    }

    setLoading(false);
    setViewMode('form');
    setStep(1);
  };

  const handleDeleteUni = async (uniId: string, uniName: string) => {
    if (!isAdmin) return alert("غير مصرح لك");
    if (!confirm(`تحذير خطير: هل أنت متأكد من حذف جامعة ${uniName}؟ سيتم حذف جميع البيانات المرتبطة بها والطلاب.`)) return;
    
    setLoading(true);
    try {
      // 1. Delete from list
      await set(ref(db, `edu/univ/universities_list/${uniId}`), null);
      
      // 2. Delete hubs (Ideally this should be handled by a cloud function, but we do it manually here)
      const hubRef = ref(db, 'edu/univ/hub');
      const hubSnap = await get(hubRef);
      if (hubSnap.exists()) {
        const allHubs = hubSnap.val();
        const updates: any = {};
        Object.keys(allHubs).forEach(key => {
          if (key.startsWith(`${uniId}_`)) {
            updates[`edu/univ/hub/${key}`] = null;
          }
        });
        if (Object.keys(updates).length > 0) await update(ref(db), updates);
      }
      
      alert("تم حذف الجامعة بنجاح");
    } catch (err) {
      alert("حدث خطأ أثناء الحذف");
    } finally {
      setLoading(false);
    }
  };

  const addBatchToDept = (colIdx: number, deptIdx: number) => {
      const newCols = [...colleges];
      const dept = newCols[colIdx].departments[deptIdx];
      
      if (!dept.batches) dept.batches = [];
      const name = dept.tempBatchName ? dept.tempBatchName.trim() : '';
      const manualId = dept.tempBatchId ? dept.tempBatchId.trim() : '';
      
      if (!name) return alert("يرجى إدخال اسم الدفعة");
      
      let finalId = manualId || sanitizeId(name, 'b');

      const exists = dept.batches.find((b: any) => b.batch_id === finalId);
      if (exists) return alert("يوجد دفعة بنفس المعرف (ID) مسبقاً");

      dept.batches.push({
          batch_id: finalId,
          batch_name: name
      });
      
      dept.tempBatchName = '';
      dept.tempBatchId = '';
      setColleges([...newCols]);
  };

  const handleSyncSingleStudent = async (index: number) => {
    const s = students[index];
    if (!s.full_name || !s.student_id_manual) return alert("يرجى إدخال اسم الطالب والرقم الجامعي");
    if (!s.college_id || !s.department_id || !s.batch_number) return alert("يرجى تحديد الكلية والقسم والدفعة");
    
    setLoading(true);
    const universityId = editingId || sanitizeId(uniData.university_id_en, 'uni');

    try {
        // --- Duplication Check ---
        const email = s.user_email?.trim().toLowerCase();
        const phone = s.phone_number?.trim();
        
        // 1. Check if email/phone exists in profiles
        const profilesRef = ref(db, 'sys/users/profiles');
        const profilesSnap = await get(profilesRef);
        let existingUid = null;
        
        if (profilesSnap.exists()) {
            const allProfiles = profilesSnap.val();
            const found = Object.entries(allProfiles).find(([uid, p]: [string, any]) => 
                (email && p.user_email?.toLowerCase() === email) || (phone && p.phone_number === phone)
            );
            if (found) {
                existingUid = found[0];
                if (!confirm(`تم العثور على حساب مسجل مسبقاً لهذا الطالب (UID: ${existingUid}). هل تريد ربطه بالهيكل الجامعي؟`)) {
                    setLoading(false);
                    return;
                }
            }
        }

        const studentUid = existingUid || s.user_id || push(ref(db, 'sys/users/profiles')).key;
        const numHubKey = `${universityId}_${s.college_id}_${s.department_id}_${s.batch_number}_${s.semester_number || '1'}`;
        
        const finalEmail = email || `${s.student_id_manual}@classedu.app`;
        const finalUsername = s.username || sanitizeId(s.full_name, 'u').substring(0, 15);
        const finalPassword = s.password || '123456';

        const hubData = {
          student_id: s.student_id_manual,
          user_id: studentUid,
          full_name: s.full_name,
          email: finalEmail,
          num_hub: numHubKey,
          semester_number: parseInt(s.semester_number || '1'),
          batch_number: s.batch_number, 
          university_id: universityId,
          college_id: s.college_id,
          department_id: s.department_id,
          phone_number: phone || "",
          updated_at: Date.now(),
          sync_meta: {
              synced_at: Date.now(),
              synced_by: currentUser?.display_name || 'Admin',
              status: 'success'
          }
        };

        const updates: any = {};
        updates[`edu/univ/hub/${universityId}_${s.college_id}/students/${studentUid}`] = hubData;
        
        // Only update profile if new or explicitly requested
        if (!existingUid) {
            updates[`sys/users/profiles/${studentUid}`] = {
                user_id: studentUid,
                username: finalUsername,
                display_name: s.full_name,
                user_email: finalEmail,
                account_type: "university",
                is_type: "student",
                phone_number: phone || "",
                num_hub: numHubKey,
                is_user_ban: "false",
                registration_timestamp: Date.now().toString(),
            };
        } else {
            // Update existing profile with new university data
            updates[`sys/users/profiles/${studentUid}/university_data`] = {
                college_id: s.college_id,
                department_id: s.department_id,
                university_id: universityId
            };
            updates[`sys/users/profiles/${studentUid}/num_hub`] = numHubKey;
        }

        await update(ref(db), updates);

        const newStudents = [...students];
        newStudents[index] = { ...s, user_id: studentUid, sync_status: 'synced' }; 
        setStudents(newStudents);
        alert(`تم مزامنة الطالب ${s.full_name} بنجاح`);
    } catch (err) {
        alert("حدث خطأ أثناء المزامنة");
    } finally {
        setLoading(false);
    }
  };

  const handleSyncAllStudents = async () => {
      const unsynced = students.filter(s => s.sync_status !== 'synced');
      if (unsynced.length === 0) return alert("جميع الطلاب مزامنون بالفعل");
      if (!confirm(`هل تريد محاولة مزامنة ${unsynced.length} طالب؟`)) return;
      
      setLoading(true);
      for (let i = 0; i < students.length; i++) {
          if (students[i].sync_status !== 'synced') {
              try {
                  await handleSyncSingleStudent(i);
              } catch (e) { console.error(e); }
          }
      }
      setLoading(false);
  };

  const toggleStudentExpand = (idx: number) => {
    const ns = [...students];
    ns[idx].expanded = !ns[idx].expanded;
    setStudents(ns);
  };

  const removeBatchFromDept = (cIdx: number, dIdx: number, bIdx: number) => {
    const newCols = [...colleges];
    newCols[cIdx].departments[dIdx].batches.splice(bIdx, 1);
    setColleges(newCols);
  };

  const updateBatchInput = (cIdx: number, dIdx: number, field: string, val: string) => {
    const newCols = [...colleges];
    if (field === 'name') newCols[cIdx].departments[dIdx].tempBatchName = val;
    else newCols[cIdx].departments[dIdx].tempBatchId = val;
    setColleges(newCols);
  };

  const handleFinalSave = async () => {
    if (!isAdmin) return alert("غير مصرح لك");
    if (!uniData.university_name.trim()) return alert("يرجى إدخال اسم الجامعة");
    
    setLoading(true);
    const universityId = editingId || sanitizeId(uniData.university_id_en, 'uni');
    
    try {
      const collegesObj: any = {};
      colleges.forEach((col, cIdx) => {
        const colKey = col.college_id || sanitizeId(col.college_id_name, `college_${cIdx + 1}`);
        const deptsObj: any = {};
        
        col.departments.forEach((dept: any, dIdx: number) => {
          const deptKey = dept.department_id || sanitizeId(dept.department_id_name, `dept_${dIdx + 1}`);
          const batchesObj: any = {};
          if (dept.batches) {
              dept.batches.forEach((b: any) => { batchesObj[b.batch_id] = b; });
          }

          deptsObj[deptKey] = {
            department_id: deptKey,
            department_name: dept.department_id_name || 'قسم جديد',
            batches: batchesObj
          };
        });

        collegesObj[colKey] = {
          college_id: colKey,
          name_college: col.college_id_name || 'كلية جديدة',
          department: deptsObj
        };
      });

      const uniNode = { ...uniData, university_id: universityId, colleges: collegesObj, updated_at: Date.now() };
      await update(ref(db, `edu/univ/universities_list/${universityId}`), uniNode);
      
      setViewMode('list');
      alert("تم حفظ هيكل الجامعة بنجاح.");
    } catch (err) {
      alert("خطأ في الحفظ");
    } finally {
      setLoading(false);
    }
  };

  const filteredUnis = useMemo(() => {
    return universities.filter(u => {
      const matchesSearch = u.university_name.toLowerCase().includes(uniSearchQuery.toLowerCase()) || 
                           u.university_id.toLowerCase().includes(uniSearchQuery.toLowerCase());
      const matchesType = uniFilterType === 'all' || u.type === uniFilterType;
      return matchesSearch && matchesType;
    });
  }, [universities, uniSearchQuery, uniFilterType]);

  const paginatedUnis = filteredUnis.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const InputLabel = ({ children, en }: { children?: React.ReactNode, en?: boolean }) => (
    <label className={`block text-right text-[10px] font-black mb-1.5 uppercase ${en ? 'text-blue-500' : 'text-gray-400'}`}>
      {children} {en && <span className="text-[8px]">(English ID)</span>}
    </label>
  );

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      if (!studentSearchQuery) return true;
      const q = studentSearchQuery.toLowerCase();
      return (
        (s.full_name && s.full_name.toLowerCase().includes(q)) ||
        (s.student_id_manual && s.student_id_manual.toString().includes(q)) ||
        (s.user_email && s.user_email.toLowerCase().includes(q)) ||
        (s.phone_number && s.phone_number.includes(q))
      );
    });
  }, [students, studentSearchQuery]);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col no-scrollbar transition-colors duration-300">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
         <button onClick={viewMode === 'list' ? onBack : () => setViewMode('list')} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-400" />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">{viewMode === 'list' ? 'إدارة المؤسسات' : viewMode === 'preview' ? 'معاينة الهيكل' : editingId ? 'تعديل المنشأة' : 'إلحاق منشأة'}</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">
                {viewMode === 'list' ? 'Unified Registry' : viewMode === 'preview' ? 'Final Review' : `Step ${step} of 3`}
            </p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            {viewMode === 'list' ? <Layers className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
         </div>
      </div>

      {viewMode === 'list' ? (
        <div className="p-4 space-y-4 animate-fade-in">
           {/* Filters */}
           <div className="flex gap-2">
              <button onClick={() => { resetForm(); setViewMode('form'); }} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 p-4 rounded-2xl shadow-xl active:scale-95 transition-all">
                 <Plus className="w-6 h-6" />
              </button>
              <div className="flex-1 relative h-14">
                 <input 
                   type="text" 
                   placeholder="بحث عن جامعة..." 
                   value={uniSearchQuery}
                   onChange={(e) => setUniSearchQuery(e.target.value)}
                   className="w-full h-14 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 pr-12 text-right text-sm font-bold outline-none focus:border-primary shadow-sm dark:text-white"
                 />
                 <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              </div>
           </div>

           <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {['all', 'حكومية', 'خاصة', 'معهد'].map(type => (
                  <button 
                    key={type}
                    onClick={() => setUniFilterType(type)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black whitespace-nowrap transition-all ${uniFilterType === type ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 text-gray-400 border border-gray-100 dark:border-gray-700'}`}
                  >
                      {type === 'all' ? 'الكل' : type}
                  </button>
              ))}
           </div>

           {/* List */}
           <div className="space-y-3">
              {paginatedUnis.map((uni) => (
                <div key={uni.university_id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all">
                   <div className="flex gap-2">
                      <button onClick={() => handleEditUni(uni)} className="p-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all">
                         <Edit3 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteUni(uni.university_id, uni.university_name)} className="p-2.5 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100">
                         <Trash2 className="w-4 h-4" />
                      </button>
                   </div>
                   <div className="text-right flex-1 px-4">
                      <h3 className="font-black text-gray-800 dark:text-white text-sm">{uni.university_name}</h3>
                      <p className="text-[9px] font-mono text-blue-500 uppercase">{uni.university_id}</p>
                   </div>
                   <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center text-gray-300 dark:text-gray-500">
                      <School className="w-6 h-6" />
                   </div>
                </div>
              ))}
              {universities.length === 0 && (
                <div className="text-center py-20 opacity-20 flex flex-col items-center">
                  <RefreshCw className="w-12 h-12 animate-spin mb-4 text-primary" />
                  <p className="font-black text-sm dark:text-white">جاري جلب القائمة...</p>
                </div>
              )}
           </div>

           {/* Pagination */}
           {filteredUnis.length > ITEMS_PER_PAGE && (
               <div className="flex justify-center gap-2 mt-4">
                   <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="p-2 bg-white dark:bg-gray-800 rounded-lg disabled:opacity-30"><ChevronRight className="w-4 h-4 rotate-180" /></button>
                   <span className="bg-primary/10 text-primary px-4 py-2 rounded-lg font-black text-xs">{currentPage}</span>
                   <button disabled={currentPage * ITEMS_PER_PAGE >= filteredUnis.length} onClick={() => setCurrentPage(p => p + 1)} className="p-2 bg-white dark:bg-gray-800 rounded-lg disabled:opacity-30"><ChevronLeft className="w-4 h-4 rotate-180" /></button>
               </div>
           )}
        </div>
      ) : viewMode === 'preview' ? (
          <div className="p-6 space-y-6 animate-fade-in">
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 p-4 rounded-3xl flex gap-3">
                  <Info className="w-6 h-6 text-amber-600 shrink-0" />
                  <p className="text-[10px] text-amber-800 dark:text-amber-400 font-bold leading-relaxed">
                      يرجى مراجعة هيكل الجامعة بعناية قبل الحفظ النهائي. تأكد من صحة معرفات الكليات والأقسام لضمان عمل نظام التوجيه (num_hub) بشكل صحيح.
                  </p>
              </div>

              <div className="space-y-4">
                  <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border dark:border-gray-700 shadow-sm flex items-center justify-between">
                      <div className="text-right">
                        <h3 className="text-lg font-black text-primary mb-1">{uniData.university_name}</h3>
                        <p className="text-[10px] text-gray-400 font-bold">{uniData.type} • {uniData.full_address}</p>
                      </div>
                      <button 
                        onClick={() => {
                            const testHub = `${editingId || 'test'}_${colleges[0]?.college_id || 'col'}_${colleges[0]?.departments[0]?.department_id || 'dept'}_${colleges[0]?.departments[0]?.batches[0]?.batch_id || 'batch'}_1`;
                            alert(`اختبار التوجيه (num_hub):\n${testHub}\n\nهذا هو المعرف الذي سيربط الطالب بمحتواه الدراسي.`);
                        }}
                        className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-2xl flex items-center gap-2 hover:bg-blue-100 transition-colors"
                      >
                          <Link className="w-4 h-4" />
                          <span className="text-[10px] font-black uppercase">اختبار التوجيه</span>
                      </button>
                  </div>

                  <div className="space-y-3">
                      {colleges.map((col, cIdx) => (
                          <div key={cIdx} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border dark:border-gray-700">
                              <h4 className="font-black text-gray-800 dark:text-white text-sm flex items-center gap-2">
                                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                                  {col.college_id_name}
                                  <span className="text-[8px] font-mono text-gray-400">({col.college_id})</span>
                              </h4>
                              <div className="mt-3 mr-4 space-y-2 border-r-2 border-gray-100 dark:border-gray-700 pr-3">
                                  {col.departments.map((dept: any, dIdx: number) => (
                                      <div key={dIdx} className="bg-gray-50 dark:bg-gray-900/50 p-2 rounded-xl">
                                          <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{dept.department_id_name}</p>
                                          <div className="flex flex-wrap gap-1 mt-1">
                                              {dept.batches?.map((b: any, bIdx: number) => (
                                                  <span key={bIdx} className="text-[7px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-black">{b.batch_name}</span>
                                              ))}
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      ))}
                  </div>
              </div>

              <div className="flex gap-3 pt-6">
                  <button onClick={() => setViewMode('form')} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">تعديل البيانات</button>
                  <button onClick={handleFinalSave} className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>اعتماد وحفظ نهائي</span>
                  </button>
              </div>
          </div>
      ) : (
        <div className="p-4 flex-1 overflow-y-auto no-scrollbar pb-20">
           {step === 1 && (
             <div className="space-y-4 animate-fade-in">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
                   <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">اسم الجامعة (عربي)</label>
                      <input type="text" value={uniData.university_name} onChange={e => setUniData({...uniData, university_name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right font-bold text-sm outline-none focus:ring-1 focus:ring-primary/20 dark:text-white" placeholder="مثال: جامعة النيلين" />
                   </div>
                   <div>
                      <label className="block text-right text-[10px] font-black text-blue-500 mb-1.5 uppercase tracking-widest">معرف الجامعة (English ID)</label>
                      <input type="text" value={uniData.university_id_en} onChange={e => setUniData({...uniData, university_id_en: e.target.value})} className="w-full p-4 bg-blue-50/30 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-2xl text-left font-mono text-xs outline-none dark:text-blue-300" placeholder="neelain_univ" />
                   </div>
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                         <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">نوع المنشأة</label>
                         <select value={uniData.type} onChange={e => setUniData({...uniData, type: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none dark:text-white">
                            <option value="حكومية">حكومية</option>
                            <option value="خاصة">خاصة</option>
                            <option value="معهد">معهد</option>
                         </select>
                      </div>
                      <div>
                         <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">بريد التواصل</label>
                         <input type="email" value={uniData.email} onChange={e => setUniData({...uniData, email: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left text-xs outline-none dark:text-white" placeholder="info@univ.edu" />
                      </div>
                   </div>
                </div>
                <button onClick={() => setStep(2)} className="w-full mt-6 py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                   <span>التالي: الهيكل الأكاديمي</span>
                   <ChevronLeft className="w-4 h-4" />
                </button>
             </div>
           )}

           {step === 2 && (
             <div className="space-y-6 animate-slide-in-right">
                <div className="flex justify-between items-center">
                   <h3 className="font-black text-gray-700 dark:text-gray-300">الكليات والأقسام</h3>
                   <button onClick={() => setColleges([...colleges, { tempId: Math.random().toString(), college_id: '', college_id_name: '', departments: [] }])} className="text-primary text-xs font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> إضافة كلية</button>
                </div>
                
                <div className="space-y-4">
                   {colleges.map((col, cIdx) => (
                      <div key={col.tempId} className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm relative group">
                         <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setColleges(colleges.filter((_, i) => i !== cIdx))} className="text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-2 mb-3">
                            <input type="text" value={col.college_id_name} onChange={e => { const newCols = [...colleges]; newCols[cIdx].college_id_name = e.target.value; if(!editingId) newCols[cIdx].college_id = sanitizeId(e.target.value, 'c'); setColleges(newCols); }} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-black outline-none dark:text-white" placeholder="اسم الكلية" />
                            <input type="text" value={col.college_id} onChange={e => { const newCols = [...colleges]; newCols[cIdx].college_id = e.target.value; setColleges(newCols); }} className="p-3 bg-blue-50/50 dark:bg-blue-900/20 rounded-xl text-left text-[10px] font-mono outline-none dark:text-blue-300" placeholder="college_id" />
                         </div>

                         <div className="mr-4 pr-4 border-r-2 border-gray-100 dark:border-gray-700 space-y-4">
                            {col.departments.map((dept: any, dIdx: number) => (
                               <div key={dept.tempId} className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-2xl border dark:border-gray-800">
                                  <div className="flex gap-2 items-center mb-3">
                                      <input type="text" value={dept.department_id_name} onChange={e => { const newCols = [...colleges]; newCols[cIdx].departments[dIdx].department_id_name = e.target.value; if(!editingId) newCols[cIdx].departments[dIdx].department_id = sanitizeId(e.target.value, 'd'); setColleges(newCols); }} className="flex-1 p-2 bg-white dark:bg-gray-800 rounded-lg text-right text-[10px] font-bold outline-none dark:text-white" placeholder="اسم القسم" />
                                      <input type="text" value={dept.department_id} onChange={e => { const newCols = [...colleges]; newCols[cIdx].departments[dIdx].department_id = e.target.value; setColleges(newCols); }} className="w-20 p-2 bg-white dark:bg-gray-800 rounded-lg text-left text-[8px] font-mono outline-none dark:text-blue-400" placeholder="id" />
                                      <button onClick={() => { const newCols = [...colleges]; newCols[cIdx].departments = col.departments.filter((_: any, i: number) => i !== dIdx); setColleges(newCols); }} className="text-red-300 hover:text-red-500"><X className="w-3 h-3" /></button>
                                  </div>

                                  <div className="space-y-2">
                                      <div className="flex flex-wrap gap-1.5">
                                          {dept.batches && dept.batches.map((batch: any, bIdx: number) => (
                                              <div key={bIdx} className="bg-white dark:bg-gray-800 px-2 py-1 rounded-lg text-[8px] border dark:border-gray-700 flex items-center gap-1.5 shadow-sm">
                                                  <span className="font-black text-gray-700 dark:text-gray-300">{batch.batch_name}</span>
                                                  <button onClick={() => removeBatchFromDept(cIdx, dIdx, bIdx)} className="text-red-400 hover:text-red-600"><X className="w-2.5 h-2.5" /></button>
                                              </div>
                                          ))}
                                      </div>
                                      
                                      <div className="flex gap-1 items-center bg-white dark:bg-gray-800 p-1 rounded-xl border dark:border-gray-700">
                                          <input 
                                            type="text" 
                                            placeholder="إضافة دفعة..." 
                                            value={dept.tempBatchName || ''}
                                            onChange={e => updateBatchInput(cIdx, dIdx, 'name', e.target.value)}
                                            className="flex-1 p-1.5 bg-transparent text-[9px] font-bold text-right outline-none dark:text-white"
                                          />
                                          <button onClick={() => addBatchToDept(cIdx, dIdx)} className="bg-primary text-white p-1.5 rounded-lg hover:scale-105 transition-transform"><Plus className="w-3 h-3" /></button>
                                      </div>
                                  </div>
                               </div>
                            ))}
                            <button onClick={() => { const newCols = [...colleges]; newCols[cIdx].departments.push({ tempId: Math.random().toString(), department_id: '', department_id_name: '', batches: [], tempBatchName: '', tempBatchId: '' }); setColleges(newCols); }} className="text-[9px] text-gray-400 hover:text-primary font-black flex items-center gap-1 mt-2">
                               <Plus className="w-3 h-3" /> قسم جديد لهذه الكلية
                            </button>
                         </div>
                      </div>
                   ))}
                </div>

                <div className="flex gap-3 pt-4">
                   <button onClick={() => setStep(1)} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">السابق</button>
                   <button onClick={() => setStep(3)} className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl">الاستمرار للطلاب</button>
                </div>
             </div>
           )}

           {step === 3 && (
             <div className="space-y-4 animate-slide-in-right h-full flex flex-col">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 p-4 rounded-3xl flex gap-3">
                   <UserCheck className="w-6 h-6 text-blue-500 shrink-0" />
                   <p className="text-[10px] text-blue-700 dark:text-blue-400 font-bold leading-relaxed">
                      الخطوة الأخيرة: إضافة الطلاب ومزامنتهم. سيتحقق النظام تلقائياً من وجود حسابات مسبقة لتفادي التكرار.
                   </p>
                </div>

                <div className="flex gap-2">
                   <button onClick={() => setStudents([{ id: Date.now(), full_name: '', expanded: true }, ...students])} className="bg-primary text-white p-4 rounded-2xl shadow-xl active:scale-95 transition-all"><UserPlus className="w-6 h-6" /></button>
                   <div className="flex-1 relative h-14">
                      <input type="text" value={studentSearchQuery} onChange={e => setStudentSearchQuery(e.target.value)} placeholder="بحث عن طالب..." className="w-full h-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3 pr-12 rounded-2xl text-right text-xs font-black outline-none dark:text-white shadow-sm" />
                      <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                   </div>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto no-scrollbar pb-24">
                   {filteredStudents.map((student, idx) => (
                      <div key={student.id || idx} className={`bg-white dark:bg-gray-800 border rounded-[2rem] transition-all overflow-hidden ${student.expanded ? 'border-primary/30 dark:border-primary/50 shadow-lg' : 'border-gray-100 dark:border-gray-700'}`}>
                         <div className="p-4 flex items-center justify-between cursor-pointer" onClick={() => toggleStudentExpand(idx)}>
                            <div className="flex items-center gap-3">
                               <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white text-xs font-black ${student.sync_status === 'synced' ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'}`}>
                                  {student.sync_status === 'synced' ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                               </div>
                               <div className="text-right">
                                  <h4 className="font-black text-gray-800 dark:text-white text-sm">{student.full_name || 'طالب جديد'}</h4>
                                  <p className="text-[9px] text-gray-400 font-bold">{student.student_id_manual || 'لم يحدد رقم'}</p>
                                </div>
                            </div>
                            <ChevronDown className={`w-5 h-5 text-gray-300 transition-transform ${student.expanded ? 'rotate-180' : ''}`} />
                         </div>

                         {student.expanded && (
                            <div className="p-5 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-800 space-y-4">
                               <div className="grid grid-cols-2 gap-3">
                                  <div>
                                     <label className="block text-right text-[8px] font-black text-gray-400 uppercase pr-1">الاسم الرباعي</label>
                                     <input type="text" value={student.full_name || ''} onChange={e => { const ns = [...students]; ns[idx].full_name = e.target.value; setStudents(ns); }} className="w-full p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-xs font-bold dark:text-white" />
                                  </div>
                                  <div>
                                     <label className="block text-right text-[8px] font-black text-gray-400 uppercase pr-1">الرقم الجامعي</label>
                                     <input type="text" value={student.student_id_manual || ''} onChange={e => { const ns = [...students]; ns[idx].student_id_manual = e.target.value; setStudents(ns); }} className="w-full p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-xs font-mono dark:text-white" />
                                  </div>
                               </div>
                               
                               <div className="grid grid-cols-2 gap-3">
                                  <select value={student.college_id || ''} onChange={e => { const ns = [...students]; ns[idx].college_id = e.target.value; ns[idx].department_id = ''; ns[idx].batch_number = ''; setStudents(ns); }} className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[10px] font-black dark:text-white">
                                     <option value="">الكلية</option>
                                     {colleges.map(c => <option key={c.college_id} value={c.college_id}>{c.college_id_name}</option>)}
                                  </select>
                                  <select 
                                    value={student.department_id || ''} 
                                    onChange={e => { const ns = [...students]; ns[idx].department_id = e.target.value; ns[idx].batch_number = ''; setStudents(ns); }}
                                    className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[10px] font-black dark:text-white"
                                    disabled={!student.college_id}
                                  >
                                     <option value="">القسم</option>
                                     {(() => {
                                        const selectedCol = colleges.find(c => c.college_id === student.college_id);
                                        return selectedCol?.departments?.map((d: any) => <option key={d.department_id} value={d.department_id}>{d.department_id_name}</option>);
                                     })()}
                                  </select>
                               </div>

                               <div className="grid grid-cols-3 gap-2">
                                  <select 
                                    value={student.batch_number || ''} 
                                    onChange={e => { const ns = [...students]; ns[idx].batch_number = e.target.value; setStudents(ns); }} 
                                    className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[9px] font-black dark:text-white"
                                    disabled={!student.department_id}
                                  >
                                     <option value="">الدفعة</option>
                                     {(() => {
                                        const selectedCol = colleges.find(c => c.college_id === student.college_id);
                                        const selectedDept = selectedCol?.departments?.find((d: any) => d.department_id === student.department_id);
                                        return selectedDept?.batches?.map((b: any) => <option key={b.batch_id} value={b.batch_id}>{b.batch_name}</option>);
                                     })()}
                                  </select>
                                  <select value={student.semester_number || ''} onChange={e => { const ns = [...students]; ns[idx].semester_number = e.target.value; setStudents(ns); }} className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[9px] font-black dark:text-white">
                                     <option value="">السمستر</option>
                                     {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>سمستر {n}</option>)}
                                  </select>
                                  <select value={student.gender || 'male'} onChange={e => { const ns = [...students]; ns[idx].gender = e.target.value; setStudents(ns); }} className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[9px] font-black dark:text-white">
                                     <option value="male">ذكر</option>
                                     <option value="female">أنثى</option>
                                  </select>
                               </div>

                               <div className="grid grid-cols-2 gap-3">
                                  <input type="email" placeholder="البريد (اختياري)" value={student.user_email || ''} onChange={e => { const ns = [...students]; ns[idx].user_email = e.target.value; setStudents(ns); }} className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[10px] font-mono dark:text-white" />
                                  <input type="tel" placeholder="رقم الهاتف" value={student.phone_number || ''} onChange={e => { const ns = [...students]; ns[idx].phone_number = e.target.value; setStudents(ns); }} className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-[10px] font-mono dark:text-white" />
                               </div>

                               <button onClick={() => handleSyncSingleStudent(idx)} className="w-full py-3 bg-green-600 text-white rounded-2xl text-[10px] font-black shadow-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2">
                                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                                  {student.sync_status === 'synced' ? 'تحديث البيانات' : 'مزامنة الطالب الآن'}
                               </button>
                            </div>
                         )}
                      </div>
                   ))}
                </div>

                <div className="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-gray-900 border-t dark:border-gray-800 z-50 flex gap-3">
                    <button onClick={() => setViewMode('preview')} className="flex-1 py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-xs flex items-center justify-center gap-2">
                        <Eye className="w-4 h-4" />
                        معاينة الهيكل
                    </button>
                    <button onClick={handleSyncAllStudents} className="flex-1 py-4 bg-primary text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-xl">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        مزامنة الكل
                    </button>
                </div>
             </div>
           )}
        </div>
      )}
    </div>
  );
};

export default AddUniversityPage;
