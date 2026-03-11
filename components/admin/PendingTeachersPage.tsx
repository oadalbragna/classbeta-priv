
import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, CheckCircle2, XCircle, Loader2, User, BookOpen, 
  ShieldAlert, School, ChevronDown, ChevronUp, AlertCircle, ArrowLeft, MessageSquare, Save, FileText 
} from 'lucide-react';
import { ref, onValue, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PendingTeachersPageProps {
  onBack: () => void;
}

const PendingTeachersPage: React.FC<PendingTeachersPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'teachers' | 'students'>('teachers');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [pendingTeachers, setPendingTeachers] = useState<any[]>([]);
  const [pendingStudents, setPendingStudents] = useState<any[]>([]);
  const [classNames, setClassNames] = useState<Record<string, string>>({});
  const [universitiesData, setUniversitiesData] = useState<any>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // State to track admin decisions per teacher/class
  // Structure: { [teacherUid]: { [classId]: { action: 'approve'|'reject', reason: '' } } }
  const [decisions, setDecisions] = useState<Record<string, Record<string, { action: string, reason: string }>>>({});

  // 1. Fetch Class Names & Universities Data
  useEffect(() => {
    // School Levels
    get(ref(db, 'edu/sch/levels')).then((snap) => {
        if(snap.exists()) {
            const data = snap.val();
            const mapping: Record<string, string> = {};
            Object.keys(data).forEach(key => {
                mapping[key] = data[key].nm_ar;
            });
            setClassNames(mapping);
        }
    });

    // Universities List
    get(ref(db, 'edu/univ/universities_list')).then((snap) => {
        if(snap.exists()) {
            setUniversitiesData(snap.val());
        }
    });
  }, []);

  // Fetch Pending Requests (Teachers & Students)
  useEffect(() => {
    const usersRef = ref(db, 'sys/users/profiles');
    
    const unsubscribe = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const teacherList: any[] = [];
        const studentList: any[] = [];

        Object.entries(data).forEach(([uid, val]: [string, any]) => {
            if (val.is_type === 'tetcher') {
                const tetcherData = val.tetcher || {};
                const requestsObj = tetcherData.tetcher_requests || {};
                const formattedRequests: any[] = [];
                let hasRequests = false;

                Object.entries(requestsObj).forEach(([id, value]: [string, any]) => {
                    hasRequests = true;
                    const status = typeof value === 'object' ? value.status : value;
                    formattedRequests.push({ id, status, message: typeof value === 'object' ? value.message : '', rejectionReason: typeof value === 'object' ? value.rejection_reason : '' });
                });

                if (tetcherData.teacher_status === 'pending_approval' || hasRequests) {
                    teacherList.push({ uid, ...val, requests: formattedRequests });
                }
            } else if (val.is_type === 'student' && val.private_school_data?.registration_status === 'pending_approval') {
                studentList.push({ uid, ...val });
            }
        });

        setPendingTeachers(teacherList);
        setPendingStudents(studentList);
      } else {
        setPendingTeachers([]);
        setPendingStudents([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleStudentApproval = async (student: any, status: 'active' | 'rejected') => {
      setProcessingId(student.uid);
      try {
          const updates: any = {};
          const sid = student.private_school_data?.school_id;
          
          updates[`sys/users/profiles/${student.uid}/private_school_data/registration_status`] = status;
          if (status === 'active') {
              updates[`sys/users/profiles/${student.uid}/num_hub`] = student.private_school_data?.grade_id || 'default';
          }
          
          if (sid) {
              updates[`edu/priv_sch/data/${sid}/students/${student.uid}/status`] = status;
          }

          await update(ref(db), updates);
          alert(status === 'active' ? 'تم تفعيل حساب الطالب بنجاح' : 'تم رفض طلب الطالب');
      } catch (e) {
          alert('خطأ في معالجة الطلب');
      } finally {
          setProcessingId(null);
      }
  };

  const handleDecisionChange = (teacherId: string, classId: string, type: 'action' | 'reason', value: string) => {
      setDecisions(prev => {
          const teacherDecisions = prev[teacherId] || {};
          const classDecision = teacherDecisions[classId] || { action: 'none', reason: '' };
          
          return {
              ...prev,
              [teacherId]: {
                  ...teacherDecisions,
                  [classId]: {
                      ...classDecision,
                      [type]: value
                  }
              }
          };
      });
  };

  // Helper to format University Hub ID
  const getReadableName = (id: string) => {
      // Check if it's a University ID by trying to match with Universities Data
      if (universitiesData && Object.keys(universitiesData).length > 0) {
          const unis = Object.values(universitiesData) as any[];
          
          let matchedUni: any = null;
          let remainingPath = "";
          
          for (const uni of unis) {
              const prefix = uni.university_id + "_";
              if (id.startsWith(prefix)) {
                  matchedUni = uni;
                  remainingPath = id.substring(prefix.length);
                  break; 
              }
          }
          
          if (matchedUni) {
              // 2. Find College
              let matchedCol: any = null;
              if (matchedUni.colleges) {
                  const cols = Object.values(matchedUni.colleges) as any[];
                  for (const col of cols) {
                      const prefix = col.college_id + "_";
                      if (remainingPath.startsWith(prefix)) {
                          matchedCol = col;
                          remainingPath = remainingPath.substring(prefix.length);
                          break;
                      }
                  }
              }
              
              if (!matchedCol) return `${matchedUni.university_name} - (كلية غير معروفة)`;

              // 3. Find Department
              let matchedDept: any = null;
              if (matchedCol.department) {
                  const depts = Object.values(matchedCol.department) as any[];
                  for (const dept of depts) {
                      const prefix = dept.department_id + "_";
                      if (remainingPath.startsWith(prefix)) {
                          matchedDept = dept;
                          remainingPath = remainingPath.substring(prefix.length);
                          break;
                      }
                  }
              }

              if (!matchedDept) return `${matchedUni.university_name} - ${matchedCol.name_college} - (قسم غير معروف)`;

              // 4. Find Batch and Semester
              let matchedBatch: any = null;
              let semesterNum = "";
              
              if (matchedDept.batches) {
                  const batches = Object.values(matchedDept.batches) as any[];
                  for (const batch of batches) {
                      const prefix = batch.batch_id + "_";
                      if (remainingPath.startsWith(prefix)) {
                          const rest = remainingPath.substring(prefix.length);
                          if (!isNaN(Number(rest))) {
                              matchedBatch = batch;
                              semesterNum = rest;
                              break;
                          }
                      }
                  }
              }

              let result = `${matchedUni.university_name} / ${matchedCol.name_college} / ${matchedDept.department_name}`;
              if (matchedBatch) result += ` / ${matchedBatch.batch_name}`;
              if (semesterNum) result += ` / سمستر ${semesterNum}`;
              return result;
          }
      }

      // Fallback to school classes or raw ID
      return classNames[id] || (id === 'general_courses' ? 'مدرب عام (كورسات)' : id);
  };

  const saveTeacherDecisions = async (teacher: any) => {
      const teacherDecisions = decisions[teacher.uid];
      if (!teacherDecisions) return;

      setProcessingId(teacher.uid);
      const updates: any = {};
      const tetcherPath = `sys/users/profiles/${teacher.uid}/tetcher`;
      
      const currentRequests = teacher.tetcher?.tetcher_requests || {};
      const currentSelects = teacher.tetcher?.tetcher_selects || [];
      
      const newSelects = [...currentSelects];
      const newRequests = { ...currentRequests }; 

      let hasApprovedAny = false;

      // Iterate through decisions made in UI
      Object.keys(teacherDecisions).forEach(classId => {
          const decision = teacherDecisions[classId];
          
          if (decision.action === 'approve') {
              hasApprovedAny = true;
              
              // 1. Add to selects (Approved list) if not present
              if (!newSelects.includes(classId)) {
                  newSelects.push(classId);
              }
              
              // 2. REMOVE from requests (as requested)
              updates[`${tetcherPath}/tetcher_requests/${classId}`] = null;
              delete newRequests[classId]; 

          } else if (decision.action === 'reject') {
              const rejectionData = {
                  status: 'rejected',
                  rejection_reason: decision.reason || 'تم الرفض من قبل الإدارة',
                  updatedAt: Date.now()
              };
              updates[`${tetcherPath}/tetcher_requests/${classId}`] = rejectionData;
              
              const idx = newSelects.indexOf(classId);
              if (idx > -1) newSelects.splice(idx, 1);
          }
      });

      // Update Selects List in User Profile
      updates[`${tetcherPath}/tetcher_selects`] = newSelects;
      
      // If approved any, ensure status is active
      if (hasApprovedAny || teacher.tetcher?.teacher_status === 'active') {
          updates[`${tetcherPath}/teacher_status`] = 'active';
          updates[`sys/users/profiles/${teacher.uid}/is_type`] = 'tetcher'; 
          
          if (!teacher.tetcher?.tetcher_role) {
             updates[`${tetcherPath}/tetcher_role`] = 'editor';
          }

          // === MOVE DATA TO EDUCATION PATHS ===
          const staffPayload = {
              uid: teacher.uid,
              fullName: teacher.display_name,
              email: teacher.user_email,
              phone: teacher.phone_number,
              status: 'active',
              updatedAt: Date.now()
          };

          if (teacher.account_type === 'school') {
              updates[`edu/school/staff/teachers/${teacher.uid}`] = {
                  ...staffPayload,
                  subject: 'General' // Default, admin should edit later
              };
          } else if (teacher.account_type === 'university') {
              updates[`edu/university/staff/professors/${teacher.uid}`] = {
                  ...staffPayload,
                  specialization: 'General'
              };
          } else if (teacher.account_type === 'personal') {
              // Learner/Course Instructor
              updates[`edu/learner/staff/instructors/${teacher.uid}`] = {
                  ...staffPayload,
                  expertise: 'General'
              };
          }
      }

      try {
          await update(ref(db), updates);
          
          // Clear decisions for this teacher from local state
          setDecisions(prev => {
              const newState = { ...prev };
              delete newState[teacher.uid];
              return newState;
          });
          setExpandedId(null);
          alert('تم حفظ القرارات وتحديث بيانات المعلم');
          
      } catch (e) {
          console.error(e);
          alert('حدث خطأ أثناء الحفظ');
      } finally {
          setProcessingId(null);
      }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">طلبات المعلمين</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest">Pending Approvals</p>
        </div>
        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/20 rounded-2xl flex items-center justify-center text-orange-600">
           <AlertCircle className="w-6 h-6" />
        </div>
      </div>

      <div className="p-4 space-y-4">
         {/* Tab Selector */}
         <div className="flex bg-gray-200 dark:bg-gray-800 p-1 rounded-2xl mb-4">
             <button onClick={() => setActiveTab('teachers')} className={`flex-1 py-3 rounded-xl text-[10px] font-black transition-all ${activeTab === 'teachers' ? 'bg-white dark:bg-gray-700 shadow-md text-primary' : 'text-gray-500'}`}>المعلمين ({pendingTeachers.length})</button>
             <button onClick={() => setActiveTab('students')} className={`flex-1 py-3 rounded-xl text-[10px] font-black transition-all ${activeTab === 'students' ? 'bg-white dark:bg-gray-700 shadow-md text-primary' : 'text-gray-500'}`}>الطلاب ({pendingStudents.length})</button>
         </div>

         {loading ? (
             <div className="flex flex-col items-center justify-center py-20 opacity-50">
                <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
                <p className="text-xs font-black text-gray-500">جاري تحميل الطلبات...</p>
             </div>
         ) : activeTab === 'teachers' ? (
             pendingTeachers.length > 0 ? (
                 pendingTeachers.map(teacher => (
                     <div key={teacher.uid} className="bg-white dark:bg-gray-800 rounded-[1.5rem] border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                         <div className="p-4 flex items-center gap-3 border-b border-gray-50 dark:border-gray-700">
                             <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                                 <img src={teacher.user_photo} alt={teacher.display_name} className="w-full h-full object-cover" />
                             </div>
                             <div className="flex-1 text-right">
                                 <h3 className="font-black text-sm text-gray-800 dark:text-white">{teacher.display_name}</h3>
                                 <p className="text-[10px] text-gray-400 font-mono mb-1">{teacher.user_email}</p>
                                 <div className="flex gap-2">
                                    <span className={`bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[9px] font-bold border border-blue-100`}>
                                        {teacher.account_type === 'school' ? 'مدرسي' : teacher.account_type === 'university' ? 'جامعي' : 'كورسات'}
                                    </span>
                                    <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded text-[9px] font-bold border border-orange-100">
                                        {teacher.requests?.length || 0} طلبات معلقة
                                    </span>
                                 </div>
                             </div>
                         </div>

                         {/* Requests List */}
                         <div className="bg-gray-50 dark:bg-gray-900/50 p-3">
                             <button 
                               onClick={() => setExpandedId(expandedId === teacher.uid ? null : teacher.uid)}
                               className="w-full flex items-center justify-between text-xs font-bold text-gray-500 mb-2"
                             >
                                 <span>جهات الطلب ({teacher.requests.length})</span>
                                 {expandedId === teacher.uid ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                             </button>
                             
                             {expandedId === teacher.uid && (
                                 <div className="space-y-3 animate-slide-up pb-2">
                                     {teacher.requests.map((req: any) => {
                                         const currentDecision = decisions[teacher.uid]?.[req.id]?.action;
                                         const currentReason = decisions[teacher.uid]?.[req.id]?.reason || '';

                                         return (
                                             <div key={req.id} className="bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                                                 <div className="flex items-start justify-between mb-2">
                                                     <div className="flex items-start gap-2">
                                                         <School className="w-4 h-4 text-gray-400 mt-0.5" />
                                                         <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 leading-relaxed max-w-[200px] text-right">
                                                             {getReadableName(req.id)}
                                                         </span>
                                                     </div>
                                                     {/* Status Badge */}
                                                     <span className={`text-[9px] px-2 py-0.5 rounded font-black whitespace-nowrap ${
                                                         req.status === 'pending' ? 'bg-yellow-100 text-yellow-600' :
                                                         req.status === 'approved' ? 'bg-green-100 text-green-600' : 
                                                         'bg-red-100 text-red-600'
                                                     }`}>
                                                         {req.status === 'pending' ? 'جديد' : req.status === 'approved' ? 'سابقاً: مقبول' : 'سابقاً: مرفوض'}
                                                     </span>
                                                 </div>

                                                 {/* Decision Controls */}
                                                 <div className="space-y-2">
                                                     <div className="flex gap-2">
                                                         <button 
                                                             onClick={() => handleDecisionChange(teacher.uid, req.id, 'action', 'approve')}
                                                             className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${currentDecision === 'approve' ? 'bg-green-500 text-white border-green-500' : 'bg-gray-50 text-gray-500 border-gray-200'}`}
                                                         >
                                                             موافقة
                                                         </button>
                                                         <button 
                                                             onClick={() => handleDecisionChange(teacher.uid, req.id, 'action', 'reject')}
                                                             className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${currentDecision === 'reject' ? 'bg-red-500 text-white border-red-500' : 'bg-gray-50 text-gray-500 border-gray-200'}`}
                                                         >
                                                             رفض
                                                         </button>
                                                     </div>
                                                     
                                                     {currentDecision === 'reject' && (
                                                         <input 
                                                             type="text" 
                                                             placeholder="سبب الرفض (اختياري)" 
                                                             value={currentReason}
                                                             onChange={(e) => handleDecisionChange(teacher.uid, req.id, 'reason', e.target.value)}
                                                             className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-[10px] outline-none focus:border-red-300"
                                                         />
                                                     )}
                                                 </div>
                                             </div>
                                         );
                                     })}
                                     
                                     <button 
                                         onClick={() => saveTeacherDecisions(teacher)}
                                         disabled={!decisions[teacher.uid] || processingId === teacher.uid}
                                         className="w-full py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                                     >
                                         {processingId === teacher.uid ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                         <span>حفظ القرارات</span>
                                     </button>
                                 </div>
                             )}
                         </div>
                     </div>
                 ))
             ) : (
                 <div className="text-center py-20 opacity-60">
                     <ShieldAlert className="w-16 h-16 text-gray-300 mx-auto mb-3" />
                     <h3 className="text-gray-800 dark:text-white font-bold">لا توجد طلبات معلقة</h3>
                 </div>
             )
         ) : (
             pendingStudents.length > 0 ? (
                 pendingStudents.map(student => (
                     <div key={student.uid} className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col gap-4">
                         <div className="flex items-center gap-3">
                             <img src={student.user_photo} className="w-14 h-14 rounded-2xl object-cover" />
                             <div className="text-right flex-1">
                                 <h3 className="font-black text-sm text-gray-800 dark:text-white">{student.display_name}</h3>
                                 <p className="text-[10px] text-gray-400 font-bold">{student.private_school_data?.grade_id} • Trust: {student.private_school_data?.trust_score}</p>
                             </div>
                             <div className="flex flex-col gap-1">
                                 <a href={student.private_school_data?.face_fingerprint_url} target="_blank" className="p-2 bg-blue-50 text-blue-600 rounded-lg"><User className="w-4 h-4" /></a>
                                 <a href={student.private_school_data?.id_document_url} target="_blank" className="p-2 bg-purple-50 text-purple-600 rounded-lg"><FileText className="w-4 h-4" /></a>
                             </div>
                         </div>
                         <div className="flex gap-2">
                             <button onClick={() => handleStudentApproval(student, 'rejected')} disabled={processingId === student.uid} className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-xl text-xs font-bold">رفض</button>
                             <button onClick={() => handleStudentApproval(student, 'active')} disabled={processingId === student.uid} className="flex-[2] py-3 bg-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/20">تفعيل الحساب</button>
                         </div>
                     </div>
                 ))
             ) : (
                 <div className="text-center py-20 opacity-60">
                     <ShieldAlert className="w-16 h-16 text-gray-300 mx-auto mb-3" />
                     <h3 className="text-gray-800 dark:text-white font-bold">لا توجد طلبات طلاب</h3>
                 </div>
             )
         )}
      </div>
    </div>
  );
};

export default PendingTeachersPage;
