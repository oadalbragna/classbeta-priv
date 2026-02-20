import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Building2, School, Layers, Plus, Trash2, UserPlus, 
  Loader2, ChevronLeft, Save, Search, Edit3, Lock, User, Hash, Key, 
  Languages, Globe, CheckCircle2, RefreshCw, Mail, Phone, GraduationCap, AtSign,
  UserCheck, Link, ChevronDown, ChevronUp, Filter, X, Calendar
} from 'lucide-react';
import { ref, set, push, get, onValue, update, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';

interface AddUniversityPageProps {
  onBack: () => void;
  currentUser?: any;
}

const AddUniversityPage: React.FC<AddUniversityPageProps> = ({ onBack, currentUser }) => {
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [step, setStep] = useState(1);
  
  // Search States
  const [uniSearchQuery, setUniSearchQuery] = useState('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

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

  // Fetch Universities on Mount
  useEffect(() => {
    const uniRef = ref(db, 'univ/universities_list');
    const unsubscribe = onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) {
        setUniversities(Object.values(snapshot.val()));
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
    return val.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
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

    // Restore Colleges Structure with Batches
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

    // FETCH STUDENTS
    try {
      const hubRef = ref(db, 'univ/hub');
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

  const toggleStudentExpand = (index: number) => {
    const newStudents = [...students];
    newStudents[index].expanded = !newStudents[index].expanded;
    setStudents(newStudents);
  };

  // Helper to add batch to a specific department
  const addBatchToDept = (colIdx: number, deptIdx: number) => {
      const newCols = JSON.parse(JSON.stringify(colleges));
      const dept = newCols[colIdx].departments[deptIdx];
      
      if (!dept.batches) dept.batches = [];
      const name = dept.tempBatchName ? dept.tempBatchName.trim() : '';
      const manualId = dept.tempBatchId ? dept.tempBatchId.trim() : '';
      
      if (!name) return alert("يرجى إدخال اسم الدفعة");
      
      let finalId = manualId;
      if (!finalId) {
          const slug = name.replace(/\s+/g, '_').toLowerCase().replace(/[^a-z0-9_]/g, '');
          finalId = slug && slug.length > 2 ? slug : `b_${Date.now()}`;
      } else {
          finalId = finalId.replace(/\s+/g, '_');
      }

      const exists = dept.batches.find((b: any) => b.batch_id === finalId);
      if (exists) return alert("يوجد دفعة بنفس المعرف (ID) مسبقاً");

      dept.batches.push({
          batch_id: finalId,
          batch_name: name
      });
      
      dept.tempBatchName = '';
      dept.tempBatchId = '';
      setColleges(newCols);
  };

  const removeBatchFromDept = (colIdx: number, deptIdx: number, batchIdx: number) => {
      const newCols = JSON.parse(JSON.stringify(colleges));
      const dept = newCols[colIdx].departments[deptIdx];
      if (dept.batches) {
          dept.batches.splice(batchIdx, 1);
      }
      setColleges(newCols);
  };

  const updateBatchInput = (colIdx: number, deptIdx: number, field: 'name' | 'id', value: string) => {
      const newCols = [...colleges];
      const newCol = { ...newCols[colIdx] };
      newCol.departments = [...newCol.departments];
      const targetDept = newCol.departments[deptIdx];
      
      if (field === 'name') targetDept.tempBatchName = value;
      if (field === 'id') targetDept.tempBatchId = value;
      
      newCols[colIdx] = newCol;
      setColleges(newCols);
  };

  const handleSyncSingleStudent = async (index: number) => {
    const s = students[index];
    if (!s.full_name || !s.student_id_manual) return alert("يرجى إدخال اسم الطالب والرقم الجامعي");
    if (!s.college_id || !s.department_id || !s.batch_number) return alert("يرجى تحديد الكلية والقسم والدفعة");
    if (s.password && s.password.length < 6) return alert("كلمة المرور يجب أن تكون 6 خانات على الأقل");

    setLoading(true);
    const universityId = editingId || sanitizeId(uniData.university_id_en, 'uni');

    try {
        const colKey = s.college_id;
        const deptKey = s.department_id;
        
        let studentUid = s.user_id;
        const isNewLocal = !studentUid || (typeof studentUid === 'number') || (String(studentUid).length < 20 && !String(studentUid).includes('-'));
        
        if (isNewLocal) {
            studentUid = push(ref(db, 'users/profiles')).key as string;
        }

        const batchNum = s.batch_number;
        const semesterNum = s.semester_number || '1';
        
        const numHubKey = `${universityId}_${colKey}_${deptKey}_${batchNum}_${semesterNum}`;
        
        const finalEmail = s.user_email || `${s.student_id_manual}@classedu.app`;
        const finalUsername = s.username || sanitizeId(s.full_name, 'u').substring(0, 15);
        const finalPassword = s.password || '123456';
        const finalPhone = s.phone_number || "";
        const finalGuardianPhone = s.guardian_phone || "";
        const finalGuardianId = s.guardian_id || "";
        const firstName = s.full_name.split(' ')[0] || "Student";
        const lastName = s.full_name.split(' ').slice(1).join(' ') || "";
        const gender = s.gender || 'male';

        const hubData = {
          student_id: s.student_id_manual,
          user_id: studentUid,
          full_name: s.full_name,
          email: finalEmail,
          password: finalPassword,
          num_hub: numHubKey,
          semester_number: parseInt(semesterNum),
          batch_number: batchNum, 
          university_id: universityId,
          college_id: colKey,
          department_id: deptKey,
          phone_number: finalPhone,
          guardian_phone: finalGuardianPhone,
          guardian_id: finalGuardianId,
          gender: gender,
          updated_at: Date.now()
        };

        const userProfileData = {
          user_id: studentUid,
          username: finalUsername,
          display_name: s.full_name,
          first_name: firstName,
          last_name: lastName,
          user_email: finalEmail,
          account_type: "university",
          is_type: "student",
          phone_number: finalPhone,
          gender: gender,
          user_photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${studentUid}`,
          bio: "default",
          university_data: {
            college_id: colKey,
            department_id: deptKey,
            university_id: universityId
          },
          num_hub: numHubKey,
          phone_visibility: "anyone",
          email_visibility: "anyone",
          birthday_visibility: "anyone",
          search_visibility: "anyone",
          follow_visibility: "anyone",
          followers_visibility: "anyone",
          friends_visibility: "anyone",
          msg_visibility: "anyone",
          lock_visibility: "only_me",
          is_user_ban: "false",
          registration_timestamp: Date.now().toString(),
          guardian_id: finalGuardianId,
          guardian_phone: finalGuardianPhone,
          point_user: "0",
          invite: "false",
          invite_key: "null",
        };

        const userSettingsData = {
            lang: "ar",
            theme: "light",
            notifications: true,
            sound: true,
            primaryColor: "default",
            reduceMotion: false,
            updated_at: serverTimestamp()
        };

        const updates: any = {};
        updates[`univ/hub/${universityId}_${colKey}/students/${studentUid}`] = hubData;
        updates[`users/profiles/${studentUid}`] = userProfileData;
        updates[`users/settings/${studentUid}`] = userSettingsData;
        updates[`education/university/references/${studentUid}`] = {
            hub_path: `univ/hub/${universityId}_${colKey}/students/${studentUid}`
        };

        await update(ref(db), updates);

        const newStudents = [...students];
        newStudents[index] = { 
            ...newStudents[index], 
            user_id: studentUid,
            user_email: finalEmail,
            username: finalUsername
        }; 
        setStudents(newStudents);

        alert(`تم ${isNewLocal ? 'إنشاء' : 'تحديث'} بيانات الطالب: ${s.full_name} بنجاح`);
    } catch (err) {
        console.error(err);
        alert("حدث خطأ أثناء تحديث بيانات الطالب");
    } finally {
        setLoading(false);
    }
  };

  const handleFinalSave = async () => {
    if (!uniData.university_name.trim()) return alert("يرجى إدخال اسم الجامعة");
    
    setLoading(true);
    const universityId = editingId || sanitizeId(uniData.university_id_en, 'uni');
    
    try {
      const collegesObj: any = {};
      colleges.forEach((col, cIdx) => {
        const colKey = sanitizeId(col.college_id, `college_${cIdx + 1}`);
        const deptsObj: any = {};
        
        col.departments.forEach((dept: any, dIdx: number) => {
          const deptKey = sanitizeId(dept.department_id, `dept_${dIdx + 1}`);
          
          const batchesObj: any = {};
          if (dept.batches && dept.batches.length > 0) {
              dept.batches.forEach((b: any) => {
                  batchesObj[b.batch_id] = {
                      batch_id: b.batch_id,
                      batch_name: b.batch_name
                  };
              });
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

      const uniNode = {
        ...uniData,
        university_id: universityId,
        colleges: collegesObj,
        updated_at: Date.now()
      };
      
      await update(ref(db, `univ/universities_list/${universityId}`), uniNode);

      alert("تم حفظ هيكل الجامعة بنجاح.");
      
    } catch (err) {
      console.error(err);
      alert("خطأ في الحفظ");
    } finally {
      setLoading(false);
    }
  };

  const InputLabel = ({ children, en }: { children?: React.ReactNode, en?: boolean }) => (
    <label className={`block text-right text-[10px] font-black mb-1.5 uppercase ${en ? 'text-blue-500' : 'text-gray-400'}`}>
      {children} {en && <span className="text-[8px]">(English ID)</span>}
    </label>
  );

  const filteredStudents = students.filter(s => {
    if (!studentSearchQuery) return true;
    const q = studentSearchQuery.toLowerCase();
    return (
      (s.full_name && s.full_name.toLowerCase().includes(q)) ||
      (s.student_id_manual && s.student_id_manual.toString().includes(q)) ||
      (s.user_email && s.user_email.toLowerCase().includes(q)) ||
      (s.phone_number && s.phone_number.includes(q))
    );
  });

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-24 flex flex-col no-scrollbar">
      {/* Header */}
      <div className="bg-white p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 flex items-center justify-between">
         <button onClick={viewMode === 'list' ? onBack : () => setViewMode('list')} className="p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
            <ArrowRight className="w-5 h-5 text-gray-500" />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800">{viewMode === 'list' ? 'إدارة المؤسسات' : editingId ? 'تعديل المنشأة' : 'إلحاق منشأة'}</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">{viewMode === 'list' ? 'Unified Registry' : `Step ${step} of 3`}</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            {viewMode === 'list' ? <Layers className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
         </div>
      </div>

      {viewMode === 'list' ? (
        <div className="p-4 space-y-4 animate-fade-in">
           {/* Search & Add */}
           <div className="flex gap-2">
              <button onClick={() => { resetForm(); setViewMode('form'); }} className="bg-gray-900 text-white p-4 rounded-2xl shadow-xl active:scale-95 transition-all">
                 <Plus className="w-6 h-6" />
              </button>
              <div className="flex-1 relative h-14">
                 <input 
                   type="text" 
                   placeholder="بحث عن جامعة..." 
                   value={uniSearchQuery}
                   onChange={(e) => setUniSearchQuery(e.target.value)}
                   className="w-full h-12 bg-white border border-gray-100 rounded-2xl px-4 pr-12 text-right text-sm font-bold outline-none focus:border-primary shadow-sm"
                 />
                 <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              </div>
           </div>

           {/* List */}
           <div className="space-y-3">
              {universities.filter(u => u.university_name.includes(uniSearchQuery)).map((uni) => (
                <div key={uni.university_id} className="bg-white p-4 rounded-[2rem] border border-gray-100 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all">
                   <button onClick={() => handleEditUni(uni)} className="p-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all">
                      <Edit3 className="w-4 h-4" />
                   </button>
                   <div className="text-right flex-1 px-4">
                      <h3 className="font-black text-gray-800 text-sm">{uni.university_name}</h3>
                      <p className="text-[9px] font-mono text-blue-500 uppercase">{uni.university_id}</p>
                   </div>
                   <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300">
                      <School className="w-6 h-6" />
                   </div>
                </div>
              ))}
              {universities.length === 0 && (
                <div className="text-center py-20 opacity-20 flex flex-col items-center">
                  <RefreshCw className="w-12 h-12 animate-spin mb-4" />
                  <p className="font-black text-sm">جاري جلب القائمة...</p>
                </div>
              )}
           </div>
        </div>
      ) : (
        <div className="p-4 flex-1">
           {/* Step 1 & 2 omitted for brevity (same as before) */}
           {step === 1 && (
             <div className="space-y-4 animate-fade-in">
                <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-4">
                   <div>
                      <InputLabel>اسم الجامعة/المعهد (عربي)</InputLabel>
                      <input type="text" value={uniData.university_name} onChange={e => setUniData({...uniData, university_name: e.target.value})} className="w-full p-4 bg-white border border-gray-100 rounded-2xl text-right font-bold text-sm outline-none focus:border-primary/20" placeholder="جامعة السودان" />
                   </div>
                   <div>
                      <InputLabel en>University ID (English)</InputLabel>
                      <input type="text" value={uniData.university_id_en} onChange={e => setUniData({...uniData, university_id_en: e.target.value})} className="w-full p-4 bg-blue-50/30 border border-blue-100 rounded-2xl text-left font-mono text-xs outline-none" placeholder="sudanu_sd" />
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
                   <h3 className="font-black text-gray-700">الكليات والأقسام</h3>
                   <button onClick={() => setColleges([...colleges, { tempId: Math.random().toString(), college_id: '', college_id_name: '', departments: [] }])} className="text-primary text-xs font-bold">+ إضافة كلية</button>
                </div>
                
                <div className="space-y-4">
                   {colleges.map((col, cIdx) => (
                      <div key={col.tempId} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm relative group">
                         <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setColleges(colleges.filter((_, i) => i !== cIdx))} className="text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-2 mb-3">
                            <input type="text" value={col.college_id_name} onChange={e => { const newCols = [...colleges]; newCols[cIdx].college_id_name = e.target.value; setColleges(newCols); }} className="p-2 bg-gray-50 rounded-lg text-right text-xs outline-none focus:bg-white border border-transparent focus:border-primary/20" placeholder="اسم الكلية (عربي)" />
                            <input type="text" value={col.college_id} onChange={e => { const newCols = [...colleges]; newCols[cIdx].college_id = e.target.value; setColleges(newCols); }} className="p-2 bg-blue-50/50 rounded-lg text-left text-[10px] font-mono outline-none focus:bg-white border border-transparent focus:border-blue-200" placeholder="college_id" />
                         </div>

                         <div className="pl-4 border-l-2 border-gray-100 space-y-4">
                            {col.departments.map((dept: any, dIdx: number) => (
                               <div key={dept.tempId} className="bg-gray-50 p-2 rounded-xl">
                                  <div className="flex gap-2 items-center mb-2">
                                      <input type="text" value={dept.department_id_name} onChange={e => { const newCols = [...colleges]; newCols[cIdx].departments[dIdx].department_id_name = e.target.value; setColleges(newCols); }} className="flex-1 p-2 bg-white rounded-lg text-right text-xs outline-none border border-transparent focus:border-primary/20" placeholder="اسم القسم" />
                                      <input type="text" value={dept.department_id} onChange={e => { const newCols = [...colleges]; newCols[cIdx].departments[dIdx].department_id = e.target.value; setColleges(newCols); }} className="w-20 p-2 bg-white rounded-lg text-left text-[10px] font-mono outline-none border border-transparent focus:border-blue-200" placeholder="dept_id" />
                                      <button onClick={() => { const newCols = [...colleges]; newCols[cIdx].departments = col.departments.filter((_: any, i: number) => i !== dIdx); setColleges(newCols); }} className="text-red-300 hover:text-red-500"><X className="w-3 h-3" /></button>
                                  </div>

                                  <div className="pr-2 border-r-2 border-gray-200 mt-2">
                                      <div className="flex justify-between items-center mb-2">
                                          <p className="text-[9px] text-gray-400 font-bold">الدفعات (Batches)</p>
                                      </div>
                                      
                                      <div className="flex flex-wrap gap-2 mb-3">
                                          {dept.batches && dept.batches.map((batch: any, bIdx: number) => (
                                              <div key={bIdx} className="bg-white px-2 py-1.5 rounded-lg text-[9px] border border-gray-200 flex items-center gap-2 shadow-sm">
                                                  <div className="flex flex-col text-right">
                                                      <span className="font-bold text-gray-700">{batch.batch_name}</span>
                                                      <span className="text-[7px] text-gray-400 font-mono">ID: {batch.batch_id}</span>
                                                  </div>
                                                  <button onClick={() => removeBatchFromDept(cIdx, dIdx, bIdx)} className="text-red-400 hover:bg-red-50 rounded p-0.5"><X className="w-3 h-3" /></button>
                                              </div>
                                          ))}
                                      </div>
                                      
                                      <div className="flex gap-1 items-start bg-white p-1 rounded-lg border border-gray-200">
                                          <div className="flex flex-col flex-1 gap-1">
                                              <input 
                                                type="text" 
                                                placeholder="اسم الدفعة" 
                                                value={dept.tempBatchName || ''}
                                                onChange={e => updateBatchInput(cIdx, dIdx, 'name', e.target.value)}
                                                className="w-full p-1.5 bg-gray-50 text-[10px] rounded border-none outline-none focus:ring-1 focus:ring-primary/20 text-right"
                                              />
                                              <input 
                                                type="text" 
                                                placeholder="ID (اختياري)" 
                                                value={dept.tempBatchId || ''}
                                                onChange={e => updateBatchInput(cIdx, dIdx, 'id', e.target.value)}
                                                className="w-full p-1.5 bg-gray-50 text-[10px] rounded border-none outline-none focus:ring-1 focus:ring-primary/20 text-left font-mono"
                                              />
                                          </div>
                                          <button onClick={() => addBatchToDept(cIdx, dIdx)} className="bg-primary text-white p-2 rounded-lg h-full flex items-center justify-center hover:bg-primary-hover transition-colors"><Plus className="w-4 h-4" /></button>
                                      </div>
                                  </div>
                               </div>
                            ))}
                            <button onClick={() => { const newCols = [...colleges]; newCols[cIdx].departments.push({ tempId: Math.random().toString(), department_id: '', department_id_name: '', batches: [], tempBatchName: '', tempBatchId: '' }); setColleges(newCols); }} className="text-[10px] text-gray-400 hover:text-primary font-bold flex items-center gap-1 mt-2">
                               <Plus className="w-3 h-3" /> قسم جديد
                            </button>
                         </div>
                      </div>
                   ))}
                </div>

                <div className="flex gap-3 pt-4">
                   <button onClick={() => setStep(1)} className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-xl font-bold text-xs">السابق</button>
                   <button onClick={() => { handleFinalSave(); setStep(3); }} className="flex-[2] py-3 bg-primary text-white rounded-xl font-bold text-xs shadow-lg">حفظ الهيكل ومتابعة</button>
                </div>
             </div>
           )}

           {/* Step 3: Students */}
           {step === 3 && (
             <div className="space-y-4 animate-slide-in-right h-full flex flex-col">
                <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl flex gap-2 items-start">
                   <UserCheck className="w-5 h-5 text-blue-500 mt-0.5" />
                   <p className="text-[10px] text-blue-700 leading-relaxed">
                      يتم حفظ هيكل الجامعة أولاً، ثم يمكنك إضافة الطلاب ومزامنتهم بشكل فردي لضمان الدقة.
                   </p>
                </div>

                <div className="flex gap-2">
                   <button onClick={() => setStudents([{ id: Date.now(), full_name: '', expanded: true }, ...students])} className="bg-primary text-white p-3 rounded-xl shadow-lg active:scale-95"><UserPlus className="w-5 h-5" /></button>
                   <div className="flex-1 relative">
                      <input type="text" value={studentSearchQuery} onChange={e => setStudentSearchQuery(e.target.value)} placeholder="بحث عن طالب..." className="w-full bg-white border border-gray-200 p-3 pr-10 rounded-xl text-right text-xs font-bold outline-none" />
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                   </div>
                </div>

                <div className="space-y-3 overflow-y-auto no-scrollbar pb-20">
                   {filteredStudents.map((student, idx) => (
                      <div key={student.id || idx} className={`bg-white border rounded-2xl transition-all overflow-hidden ${student.expanded ? 'border-primary/30 shadow-md' : 'border-gray-100'}`}>
                         <div className="p-3 flex items-center justify-between cursor-pointer" onClick={() => toggleStudentExpand(idx)}>
                            <div className="flex items-center gap-3">
                               <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${student.user_id ? 'bg-green-500' : 'bg-gray-300'}`}>
                                  {idx + 1}
                               </div>
                               <div className="text-right">
                                  <h4 className="font-bold text-gray-800 text-sm">{student.full_name || 'طالب جديد'}</h4>
                                  <p className="text-[9px] text-gray-400 font-mono">{student.student_id_manual || 'No ID'}</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                               {student.user_id && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                               {student.expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                            </div>
                         </div>

                         {student.expanded && (
                            <div className="p-4 bg-gray-50 border-t border-gray-100 space-y-3">
                               <div className="grid grid-cols-2 gap-2">
                                  <input type="text" placeholder="الاسم الرباعي" value={student.full_name || ''} onChange={e => { const ns = [...students]; ns[idx].full_name = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs" />
                                  <input type="text" placeholder="الرقم الجامعي" value={student.student_id_manual || ''} onChange={e => { const ns = [...students]; ns[idx].student_id_manual = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-mono text-left" />
                               </div>
                               
                               <div className="grid grid-cols-2 gap-2">
                                  <select value={student.college_id || ''} onChange={e => { const ns = [...students]; ns[idx].college_id = e.target.value; ns[idx].department_id = ''; ns[idx].batch_number = ''; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-bold">
                                     <option value="">اختر الكلية</option>
                                     {colleges.map(c => <option key={c.college_id} value={c.college_id}>{c.college_id_name}</option>)}
                                  </select>
                                  <select 
                                    value={student.department_id || ''} 
                                    onChange={e => { const ns = [...students]; ns[idx].department_id = e.target.value; ns[idx].batch_number = ''; setStudents(ns); }}
                                    className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-bold"
                                    disabled={!student.college_id}
                                  >
                                     <option value="">القسم</option>
                                     {(() => {
                                        const selectedCol = colleges.find(c => c.college_id === student.college_id);
                                        return selectedCol?.departments?.map((d: any) => <option key={d.department_id} value={d.department_id}>{d.department_id_name}</option>);
                                     })()}
                                  </select>
                               </div>

                               <div className="grid grid-cols-2 gap-2">
                                  <select 
                                    value={student.batch_number || ''} 
                                    onChange={e => { const ns = [...students]; ns[idx].batch_number = e.target.value; setStudents(ns); }} 
                                    className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-bold"
                                    disabled={!student.department_id}
                                  >
                                     <option value="">الدفعة</option>
                                     {(() => {
                                        const selectedCol = colleges.find(c => c.college_id === student.college_id);
                                        const selectedDept = selectedCol?.departments?.find((d: any) => d.department_id === student.department_id);
                                        return selectedDept?.batches?.map((b: any) => <option key={b.batch_id} value={b.batch_id}>{b.batch_name}</option>);
                                     })()}
                                  </select>
                                  <select value={student.semester_number || ''} onChange={e => { const ns = [...students]; ns[idx].semester_number = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-bold">
                                     <option value="">السمستر</option>
                                     {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>سمستر {n}</option>)}
                                  </select>
                               </div>

                               <div className="grid grid-cols-2 gap-2">
                                  <input type="email" placeholder="البريد الإلكتروني" value={student.user_email || ''} onChange={e => { const ns = [...students]; ns[idx].user_email = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-mono text-left" />
                                  <input type="password" placeholder="كلمة المرور (اختياري)" value={student.password || ''} onChange={e => { const ns = [...students]; ns[idx].password = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-mono text-left" />
                               </div>

                               <div className="grid grid-cols-2 gap-2">
                                  <input type="tel" placeholder="رقم الهاتف" value={student.phone_number || ''} onChange={e => { const ns = [...students]; ns[idx].phone_number = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-mono text-left" />
                                  <select value={student.gender || 'male'} onChange={e => { const ns = [...students]; ns[idx].gender = e.target.value; setStudents(ns); }} className="p-2 bg-white rounded-lg border border-gray-200 text-xs font-bold">
                                     <option value="male">ذكر</option>
                                     <option value="female">أنثى</option>
                                  </select>
                               </div>

                               <button onClick={() => handleSyncSingleStudent(idx)} className="w-full py-2.5 bg-green-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-green-700 transition-colors flex items-center justify-center gap-2">
                                  <RefreshCw className="w-3 h-3" />
                                  مزامنة الطالب
                               </button>
                            </div>
                         )}
                      </div>
                   ))}
                </div>
             </div>
           )}
        </div>
      )}
    </div>
  );
};

export default AddUniversityPage;