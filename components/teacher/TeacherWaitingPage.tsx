
import React, { useState, useEffect } from 'react';
import { Loader2, CheckCircle2, XCircle, Clock, ArrowRight, RefreshCw, LogOut, Send, AlertTriangle, Trash2, LayoutDashboard } from 'lucide-react';
import { ref, onValue, get, update, remove } from 'firebase/database';
import { db, auth, signOut } from '../../firebase';

interface TeacherWaitingPageProps {
  userData: any;
  onEnterDashboard?: () => void;
}

const TeacherWaitingPage: React.FC<TeacherWaitingPageProps> = ({ userData, onEnterDashboard }) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [allRejected, setAllRejected] = useState(false);
  const [hasApproval, setHasApproval] = useState(false);
  
  // Re-request Modal State
  const [reRequestClassId, setReRequestClassId] = useState<string | null>(null);
  const [reRequestMessage, setReRequestMessage] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  // Helper to format University ID
  const formatUniversityHub = (hubId: string, uniData: any) => {
      if (!hubId || !uniData) return hubId;
      
      const unis = Object.values(uniData) as any[];
      
      // 1. Find University
      let matchedUni: any = null;
      let remainingPath = "";
      
      for (const uni of unis) {
          const prefix = uni.university_id + "_";
          if (hubId.startsWith(prefix)) {
              matchedUni = uni;
              remainingPath = hubId.substring(prefix.length);
              break; 
          }
      }
      
      if (!matchedUni) return hubId; 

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
                  // Check if rest is just a number (semester)
                  if (!isNaN(Number(rest))) {
                      matchedBatch = batch;
                      semesterNum = rest;
                      break;
                  }
              }
          }
      }

      let result = `${matchedUni.university_name} - ${matchedCol.name_college} - ${matchedDept.department_name}`;
      
      if (matchedBatch) {
          result += ` - ${matchedBatch.batch_name}`;
      }
      
      if (semesterNum) {
          result += ` - السمستر ${semesterNum}`;
      }

      return result;
  };

  useEffect(() => {
    if (!userData || !userData.tetcher) {
        setLoading(false);
        return;
    }

    const fetchRequestDetails = async () => {
        setLoading(true);
        const reqMap = userData.tetcher.tetcher_requests || {};
        const selectsList = userData.tetcher.tetcher_selects || [];
        
        // Fetch University Data for decoding
        let uniData = {};
        try {
            const uniSnap = await get(ref(db, 'edu/univ/universities_list'));
            if (uniSnap.exists()) {
                uniData = uniSnap.val();
            }
        } catch (e) { console.error("Error fetching universities", e); }

        const reqArray: any[] = [];
        const seenIds = new Set();
        
        // 1. Process Approved Classes (from tetcher_selects)
        if (Array.isArray(selectsList)) {
            for (const classId of selectsList) {
                seenIds.add(classId);
                let className = classId;
                
                try {
                    if(classId.includes('_')) {
                         className = formatUniversityHub(classId, uniData);
                    } else {
                        const snap = await get(ref(db, `edu/sch/levels/${classId}`));
                        if (snap.exists()) className = snap.val().nm_ar;
                    }
                } catch (e) { console.error(e); }

                reqArray.push({
                    id: classId,
                    name: className,
                    status: 'approved'
                });
            }
        }

        // 2. Process Requests (Pending, Rejected) from tetcher_requests
        for (const [classId, val] of Object.entries(reqMap)) {
            if (seenIds.has(classId)) continue; // Skip if already approved (in selects)

            let status = 'pending';
            let rejectionReason = '';
            
            // Handle both string and object formats
            if (typeof val === 'object' && val !== null) {
                // @ts-ignore
                status = val.status || 'pending';
                // @ts-ignore
                rejectionReason = val.rejection_reason || '';
            } else {
                status = val as string;
            }

            let className = classId;
            try {
                if(classId.includes('_')) {
                     className = formatUniversityHub(classId, uniData);
                } else {
                    const snap = await get(ref(db, `edu/sch/levels/${classId}`));
                    if (snap.exists()) className = snap.val().nm_ar;
                }
            } catch (e) { console.error(e); }

            reqArray.push({
                id: classId,
                name: className,
                status: status,
                rejectionReason
            });
        }

        const approvedCount = reqArray.filter(r => r.status === 'approved').length;
        const rejectedCount = reqArray.filter(r => r.status === 'rejected').length;
        const total = reqArray.length;

        setRequests(reqArray);
        setHasApproval(approvedCount > 0);
        setAllRejected(approvedCount === 0 && rejectedCount === total && total > 0);
        setLoading(false);
    };

    fetchRequestDetails();

    // Listen for real-time updates
    const tetcherRef = ref(db, `sys/users/profiles/${userData.user_id}/tetcher`);
    const unsubscribe = onValue(tetcherRef, (snap) => {
        if(snap.exists()) {
            // Re-fetch logic triggered by data change could be handled here or by just reloading
        }
    });

    return () => unsubscribe();
  }, [userData]);

  const handleLogout = async () => {
      localStorage.removeItem('classedu_user');
      window.location.reload();
  };

  const handleContinue = () => {
      if (onEnterDashboard) {
          onEnterDashboard();
      } else {
          window.location.reload();
      }
  };

  const handleIgnore = async (classId: string) => {
      if(!confirm("هل أنت متأكد من تجاهل هذا الفصل؟ سيتم حذفه من القائمة.")) return;
      try {
          const updates: any = {};
          updates[`sys/users/profiles/${userData.user_id}/tetcher/tetcher_requests/${classId}`] = null;
          await update(ref(db), updates);
          setRequests(prev => prev.filter(r => r.id !== classId));
      } catch(e) {
          console.error(e);
      }
  };

  const submitReRequest = async () => {
      if (!reRequestClassId || !reRequestMessage.trim()) return alert("يرجى كتابة رسالة للإدارة");
      setSubmitLoading(true);
      try {
          const updates: any = {};
          // Update request to pending with message
          updates[`sys/users/profiles/${userData.user_id}/tetcher/tetcher_requests/${reRequestClassId}`] = {
              status: 'pending',
              message: reRequestMessage,
              updatedAt: Date.now()
          };
          
          await update(ref(db), updates);
          
          // Local Update
          setRequests(prev => prev.map(r => r.id === reRequestClassId ? { ...r, status: 'pending' } : r));
          
          setReRequestClassId(null);
          setReRequestMessage('');
          alert("تم إرسال طلبك للإدارة بنجاح");
      } catch(e) {
          console.error(e);
          alert("حدث خطأ أثناء الإرسال");
      } finally {
          setSubmitLoading(false);
      }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-6 animate-fade-in text-center relative">
       
       {/* Re-Request Modal */}
       {reRequestClassId && (
           <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
               <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-[2rem] p-6 shadow-2xl animate-scale-in">
                   <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">طلب إعادة النظر</h3>
                   <p className="text-xs text-gray-500 mb-2">اكتب رسالة للإدارة توضح سبب طلبك للانضمام لهذا الفصل مجدداً.</p>
                   <textarea 
                     value={reRequestMessage}
                     onChange={(e) => setReRequestMessage(e.target.value)}
                     className="w-full p-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:border-primary h-24 resize-none mb-4"
                     placeholder="مثال: أنا معلم المادة لهذا الفصل..."
                   />
                   <div className="flex gap-2">
                       <button onClick={() => setReRequestClassId(null)} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold text-xs">إلغاء</button>
                       <button onClick={submitReRequest} disabled={submitLoading} className="flex-[2] py-3 bg-primary text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2">
                           {submitLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                           <span>إرسال الطلب</span>
                       </button>
                   </div>
               </div>
           </div>
       )}

       <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-[2rem] shadow-xl p-8 border border-gray-100 dark:border-gray-700">
           
           {/* Header Icon */}
           <div className="flex justify-center mb-6">
               <div className={`w-20 h-20 rounded-full flex items-center justify-center ${hasApproval ? 'bg-green-100 text-green-600' : allRejected ? 'bg-red-100 text-red-600' : 'bg-blue-50 text-blue-500'}`}>
                   {hasApproval ? <CheckCircle2 className="w-10 h-10" /> : allRejected ? <XCircle className="w-10 h-10" /> : <Clock className="w-10 h-10 animate-pulse" />}
               </div>
           </div>

           <h1 className="text-2xl font-black text-gray-800 dark:text-white mb-2">
               {hasApproval ? 'تمت الموافقة!' : allRejected ? 'تم رفض الطلب' : 'حالة الطلبات'}
           </h1>
           
           <p className="text-sm text-gray-500 font-bold mb-8 leading-relaxed">
               {hasApproval 
                 ? 'يمكنك الآن الدخول للفصول التي تمت الموافقة عليها. يمكنك مراجعة الطلبات المرفوضة أدناه.' 
                 : 'يرجى متابعة حالة الفصول التي طلبتها. في حال الرفض يمكنك إعادة الطلب مع توضيح السبب.'}
           </p>

           {/* List of Requests */}
           <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 mb-8 max-h-80 overflow-y-auto custom-scrollbar border border-gray-100 dark:border-gray-700">
               <h3 className="text-right text-xs font-black text-gray-400 mb-3 uppercase">قائمة الفصول</h3>
               {loading ? (
                   <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
               ) : (
                   <div className="space-y-3">
                       {requests.map(req => (
                           <div key={req.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                               <div className="flex items-center justify-between p-3">
                                   <div className="flex items-center gap-2">
                                       <span className={`text-[9px] font-black px-2 py-1 rounded-lg ${
                                           req.status === 'approved' ? 'bg-green-100 text-green-600' : 
                                           req.status === 'rejected' ? 'bg-red-100 text-red-600' : 
                                           'bg-yellow-100 text-yellow-600'
                                       }`}>
                                           {req.status === 'approved' ? 'مقبول' : req.status === 'rejected' ? 'مرفوض' : 'انتظار'}
                                       </span>
                                       <span className="text-[10px] font-bold text-gray-700 dark:text-gray-200 text-right leading-tight max-w-[180px] block">{req.name}</span>
                                   </div>
                               </div>
                               
                               {/* Actions for Rejected */}
                               {req.status === 'rejected' && (
                                   <div className="bg-red-50 dark:bg-red-900/10 p-3 border-t border-red-100 dark:border-red-900/30 text-right">
                                       {req.rejectionReason && (
                                           <div className="flex items-start gap-1.5 text-[10px] text-red-600 mb-3">
                                               <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                                               <span>سبب الرفض: {req.rejectionReason}</span>
                                           </div>
                                       )}
                                       <div className="flex gap-2">
                                           <button onClick={() => { setReRequestClassId(req.id); setReRequestMessage(''); }} className="flex-1 py-1.5 bg-white border border-red-200 rounded-lg text-[10px] font-bold text-red-500 hover:bg-red-50">
                                               إعادة الطلب
                                           </button>
                                           <button onClick={() => handleIgnore(req.id)} className="px-3 py-1.5 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-500 hover:bg-gray-200">
                                               تجاهل
                                           </button>
                                       </div>
                                   </div>
                               )}
                           </div>
                       ))}
                       {requests.length === 0 && <p className="text-xs text-gray-400">لا توجد طلبات حالياً</p>}
                   </div>
               )}
           </div>

           {/* Actions */}
           <div className="space-y-3">
               {hasApproval && (
                   <button 
                     onClick={handleContinue}
                     className="w-full py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-lg hover:bg-primary-hover transition-transform active:scale-95 flex items-center justify-center gap-2"
                   >
                       <LayoutDashboard className="w-5 h-5" />
                       <span>الدخول للوحة التحكم</span>
                   </button>
               )}
               
               <button 
                 onClick={handleLogout}
                 className="w-full py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-black text-sm hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
               >
                   <LogOut className="w-4 h-4" />
                   <span>تسجيل الخروج</span>
               </button>
           </div>

       </div>
    </div>
  );
};

export default TeacherWaitingPage;
