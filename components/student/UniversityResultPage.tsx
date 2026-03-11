import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, PieChart, User, Printer, Download, List, X, Loader2, Lock, ShieldCheck, Share2
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase';

interface UniversityResultPageProps {
  onBack: () => void;
  userData: any;
  params?: { targetStudentId?: string }; 
}

const UniversityResultPage: React.FC<UniversityResultPageProps> = ({ onBack, userData, params }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState<any>(null);
  const [results, setResults] = useState<any[]>([]);
  const [isApproved, setIsApproved] = useState(false);
  const [checkFinished, setCheckFinished] = useState(false);
  
  const targetStudentId = params?.targetStudentId || userData?.university_data?.student_id;

  useEffect(() => {
    if (userData && userData.university_data) {
        const studentUid = userData.user_id;
        const { university_id, college_id } = userData.university_data;
        
        // 1. Get student current hub path to check approval
        const hubRef = ref(db, `edu/univ/hub/${university_id}_${college_id}/students/${studentUid}`);
        onValue(hubRef, (snap) => {
            if (snap.exists()) {
                const sData = snap.val();
                const hId = `${university_id}_${college_id}_${sData.department_id}_${sData.batch_number}_${sData.semester_number}`;
                
                // 2. Check Semester Approval
                onValue(ref(db, `edu/univ/semesters/${hId}/config`), (confSnap) => {
                    const conf = confSnap.val();
                    const approved = conf?.status === 'approved';
                    setIsApproved(approved);

                    if (approved) {
                        fetchOfficialResults(hId);
                    } else {
                        setLoading(false);
                        setCheckFinished(true);
                    }
                });
            } else {
                setLoading(false);
                setCheckFinished(true);
            }
        });
    }
  }, [userData, targetStudentId]);

  const fetchOfficialResults = (hId: string) => {
      const resultsRef = ref(db, `edu/univ/semesters/${hId}/results`);
      onValue(resultsRef, (snap) => {
          if (snap.exists()) {
              const allResults = Object.values(snap.val());
              const myResult: any = allResults.find((r: any) => r.student_id === targetStudentId);
              
              if (myResult) {
                  setStudentInfo(myResult);
                  setResults(myResult.subjects || []);
              }
          }
          setLoading(false);
          setCheckFinished(true);
      });
  };

  const getGradeColor = (grade: string) => {
    if (!grade) return 'text-gray-400 bg-gray-100 border-gray-200';
    const g = grade.toUpperCase();
    if (g.startsWith('A')) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (g.startsWith('B')) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (g.startsWith('C')) return 'text-amber-600 bg-amber-50 border-amber-200';
    if (g.startsWith('D')) return 'text-yellow-600 bg-yellow-100 border-yellow-200';
    return 'text-red-600 bg-red-100 border-red-200';
  };

  const getStatusColor = (status: string) => {
      if (!status) return 'bg-blue-500';
      const s = status.toLowerCase();
      if (s === 'active' || s === 'ناجح' || s.includes('honor')) return 'bg-emerald-500';
      if (s.includes('warning') || s.includes('إنذار')) return 'bg-orange-500';
      if (s.includes('dismissed') || s.includes('فصل')) return 'bg-red-600';
      return 'bg-blue-500';
  };

  if (loading) {
      return (
          <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950">
              <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">تحميل بيانات السجل الأكاديمي...</p>
          </div>
      );
  }

  if (!isApproved && checkFinished) {
      return (
          <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
              <div className="bg-white dark:bg-gray-800 p-10 rounded-[3rem] shadow-xl max-w-sm w-full text-center border border-gray-100 dark:border-gray-700">
                  <div className="w-24 h-24 bg-amber-50 dark:bg-amber-900/20 rounded-full flex items-center justify-center mx-auto mb-6 text-amber-500 shadow-inner">
                      <Lock className="w-12 h-12" />
                  </div>
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-2">النتائج غير متاحة</h2>
                  <p className="text-xs text-gray-500 leading-relaxed mb-8">عذراً، النتائج لم تعتمد رسمياً بعد لهذا الفصل أو لا تزال قيد المراجعة والتدقيق.</p>
                  <button onClick={onBack} className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-all">العودة للرئيسية</button>
              </div>
          </div>
      );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-20 relative font-sans print:bg-white" dir={dir}>
      
              {/* Header Section */}
            <div className="bg-gray-900 p-6 pt-10 rounded-b-[3rem] shadow-xl relative overflow-hidden print:hidden border-b-4 border-primary/20">
              <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                <PieChart className="w-64 -ml-20 -mt-10 rotate-12 text-primary" />
              </div>
              
              <div className="flex justify-between items-center mb-10 relative z-10">
                <button onClick={onBack} className="p-2 bg-white/10 rounded-xl text-white backdrop-blur-md hover:bg-white/30 transition-all">
                  <ChevronLeft className="w-6 h-6 rotate-180" />
                </button>
                <div className="text-right">
                  <h1 className="text-xl font-black text-white">النتيجة الأكاديمية</h1>
                  <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-0.5">Academic Verification</p>
                </div>
              </div>
      
              {/* Student Summary Card with Logos at Corners */}
              <div className="bg-white/5 backdrop-blur-xl p-5 rounded-[2.5rem] border border-white/10 shadow-2xl relative z-10">
                  {/* Logos at corners */}
                  <div className="absolute -top-3 -right-3 w-12 h-12 bg-white rounded-xl shadow-lg p-2 border border-gray-100 flex items-center justify-center transform rotate-6">
                      <User className="w-6 h-6 text-primary" />
                  </div>
                  <div className="absolute -top-3 -left-3 w-12 h-12 bg-white rounded-xl shadow-lg p-2 border border-gray-100 flex items-center justify-center transform -rotate-6 overflow-hidden">
                      <img src="/icons/icon.png" className="w-full h-full object-contain" alt="Logo" />
                  </div>
      
                  <div className="text-center pt-4">
                      <h2 className="text-base font-black text-white truncate px-8">{studentInfo?.student_name || 'طالب جامعي'}</h2>
                      <p className="text-[10px] opacity-80 font-mono mt-1 text-primary-foreground/70 uppercase tracking-tighter">{studentInfo?.student_id || targetStudentId}</p>
                      <div className="mt-3">
                          <span className="text-[9px] bg-primary/20 text-primary border border-primary/20 px-4 py-1 rounded-full font-bold uppercase">{studentInfo?.status || 'Active'}</span>
                      </div>
                  </div>
              </div>
            </div>
      
            <div className="p-4 -mt-4 print:mt-0 print:p-0">
              {!studentInfo && checkFinished ? (
                  <div className="text-center py-24 bg-white dark:bg-gray-900 rounded-[3rem] border border-dashed border-gray-200 dark:border-gray-800 shadow-sm animate-fade-in">
                      <ShieldCheck className="w-16 h-16 text-gray-200 mx-auto mb-4 opacity-50" />
                      <h3 className="font-black text-gray-800 dark:text-white mb-2">البيانات غير موجودة</h3>
                      <p className="text-[10px] text-gray-400 font-bold px-10 leading-relaxed">لم يتم العثور على نتيجة مرتبطة بالرقم الجامعي ({targetStudentId}) في كشوفات هذا الفصل.</p>
                  </div>
              ) : (
                  <div className="space-y-6 animate-slide-up">
                      
                      {/* Academic Indicators Grid - GPA COMPARISON */}
                      <div className="bg-white dark:bg-gray-800 p-6 rounded-[3rem] border shadow-sm border-gray-100 dark:border-gray-800">
                          <div className="flex items-center justify-between mb-6">
                              <div className={`px-4 py-1.5 rounded-full text-[10px] font-black text-white shadow-lg ${getStatusColor(studentInfo.status)}`}>
                                  الحالة: {studentInfo.status}
                              </div>
                              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">GPA Metrics</h4>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 mb-4">
                              <div className="bg-emerald-500/5 dark:bg-emerald-500/10 p-5 rounded-[2.2rem] text-center border border-emerald-500/10">
                                  <p className="text-[8px] font-black text-emerald-600 dark:text-emerald-400 uppercase mb-1">المعدل الفصلي (SGPA)</p>
                                  <p className="text-3xl font-black text-emerald-600">{(studentInfo?.semester_gpa || 0).toFixed(2)}</p>
                              </div>
                              <div className="bg-primary/5 dark:bg-primary/10 p-5 rounded-[2.2rem] text-center border border-primary/10">
                                  <p className="text-[8px] font-black text-primary uppercase mb-1">المعدل التراكمي (CGPA)</p>
                                  <p className="text-3xl font-black text-primary">{(studentInfo?.cumulative_gpa || 0).toFixed(2)}</p>
                              </div>
                          </div>
      
                          <div className="bg-gray-50 dark:bg-gray-950 p-4 rounded-2xl text-center border dark:border-gray-800">
                              <p className="text-[9px] font-black text-gray-400 uppercase mb-1">إجمالي الساعات المسجلة</p>
                              <p className="text-xl font-black text-gray-800 dark:text-white">{studentInfo?.total_credits || 0} ساعة معتمدة</p>
                          </div>
                      </div>
                {/* Results Table */}
                <div className="bg-white dark:bg-gray-800 rounded-[3rem] border shadow-sm overflow-hidden border-gray-100 dark:border-gray-800">
                    <div className="p-6 border-b border-gray-50 dark:border-gray-800 flex justify-between items-center bg-gray-50/30">
                        <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-tight">تفاصيل المواد والتقديرات</h3>
                        <span className="text-[10px] font-black text-primary bg-primary/5 px-3 py-1 rounded-full">{results.length} مقررات</span>
                    </div>
                    
                    <div className="divide-y divide-gray-50 dark:divide-gray-800">
                        {results.map((res: any, i: number) => (
                            <div key={i} className="p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-2xl border flex flex-col items-center justify-center shrink-0 font-black shadow-sm ${getGradeColor(res.grade)}`}>
                                        <span className="text-base">{res.grade}</span>
                                    </div>
                                    <div className="text-right">
                                        <h4 className="text-[12px] font-black text-gray-800 dark:text-white leading-tight">{res.course_name}</h4>
                                        <p className="text-[9px] text-gray-400 font-bold uppercase mt-1">{res.course_code} • {res.credit_hours} CH</p>
                                    </div>
                                </div>
                                <div className="text-center bg-primary/5 px-3 py-1.5 rounded-xl border border-primary/5">
                                    <p className="text-[8px] font-black text-gray-400 uppercase mb-0.5">النقاط</p>
                                    <p className="text-[11px] font-black text-primary">{(res.points * res.credit_hours).toFixed(1)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex gap-3 print:hidden">
                    <button onClick={() => window.print()} className="flex-1 py-5 bg-gray-900 text-white rounded-[2rem] font-black text-xs shadow-2xl active:scale-95 flex items-center justify-center gap-3"><Printer className="w-5 h-5" /> طباعة الكشف</button>
                    <button onClick={() => alert('يمكنك الآن مشاركة النتيجة')} className="p-5 bg-white dark:bg-gray-800 rounded-[2rem] border shadow-sm text-primary active:scale-95"><Share2 className="w-6 h-6" /></button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default UniversityResultPage;
