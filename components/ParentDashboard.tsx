
import React, { useState, useEffect } from 'react';
import { 
  Users, TrendingUp, AlertCircle, Calendar, ArrowRight, MessageCircle, 
  Phone, Bell, CheckCircle2, XCircle, Star, Award, ChevronDown, 
  Plus, BookOpen, Clock, Activity, ShieldAlert, CreditCard, X, Link, Check, Loader2,
  BarChart3, LayoutGrid, Megaphone, Send
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ref, onValue, query, orderByChild, equalTo, get, update, push, set, serverTimestamp } from 'firebase/database';
import { db, auth } from '../firebase';

interface ParentDashboardProps {
  onNavigate: (page: string) => void;
  onBack?: () => void;
}

const ParentDashboard: React.FC<ParentDashboardProps> = ({ onNavigate, onBack }) => {
  const { dir } = useTheme();
  
  // State
  const [children, setChildren] = useState<any[]>([]);
  const [activeChild, setActiveChild] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Child Specific Data
  const [behaviorLogs, setBehaviorLogs] = useState<any[]>([]);
  const [behaviorStats, setBehaviorStats] = useState({ positive: 0, negative: 0, total: 0 });
  const [recentNews, setRecentNews] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState({ present: 0, absent: 0, late: 0 });
  const [psFinance, setPsFinance] = useState<any>(null);
  const [psAnnouncements, setPsAnnouncements] = useState<any[]>([]);
  
  // Link Student Modal
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkCode, setLinkCode] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkStatus, setLinkStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [linkMessage, setLinkMessage] = useState('');

  // 1. Fetch Linked Children
  useEffect(() => {
    const parentUid = auth.currentUser?.uid;
    
    if (!parentUid) {
        setLoading(false);
        return;
    }
    
    // Path: users/profiles/{parentUid}/children_linked
    const linkedRef = ref(db, `users/profiles/${parentUid}/children_linked`);
    
    const unsub = onValue(linkedRef, async (snapshot) => {
        if (snapshot.exists()) {
            const linkedData = snapshot.val(); // { studentUid: true, ... }
            const childrenIds = Object.keys(linkedData);
            
            try {
                const promises = childrenIds.map(async (childUid) => {
                    const snap = await get(ref(db, `users/profiles/${childUid}`));
                    return snap.exists() ? { ...snap.val(), uid: childUid } : null;
                });
                
                const results = await Promise.all(promises);
                const validChildren = results.filter(Boolean);
                setChildren(validChildren);
                
                // Set first child as active if none selected or keep current if valid
                if (validChildren.length > 0) {
                    setActiveChild((prev: any) => {
                        if (prev && validChildren.find(c => c.uid === prev.uid)) {
                            // Update current active child data
                            return validChildren.find(c => c.uid === prev.uid);
                        }
                        return validChildren[0];
                    });
                } else {
                    setActiveChild(null);
                }
            } catch (err) {
                console.error("Error fetching children details:", err);
            }
        } else {
            setChildren([]);
            setActiveChild(null);
        }
        setLoading(false);
    }, (error) => {
        console.error("Firebase read error:", error);
        setLoading(false);
    });

    return () => unsub();
  }, []);

  // 2. Fetch Data for Active Child
  useEffect(() => {
    if (!activeChild) return;

    // A. Fetch Behavior Logs
    // Updated Path: education/school/primary/behavior_logs/{studentUid}
    const behaviorRef = ref(db, `education/school/primary/behavior_logs/${activeChild.uid}`);
    const unsubBehavior = onValue(behaviorRef, (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            const list = Object.entries(data).map(([k, v]: [string, any]) => ({ id: k, ...v })).sort((a, b) => b.timestamp - a.timestamp);
            setBehaviorLogs(list);
            
            let pos = 0;
            let neg = 0;
            list.forEach(log => {
                if (log.type === 'positive') pos++;
                else neg++; // Assume anything not positive is negative for stats
            });
            setBehaviorStats({ positive: pos, negative: neg, total: pos + neg });
        } else {
            setBehaviorLogs([]);
            setBehaviorStats({ positive: 0, negative: 0, total: 0 });
        }
    });

    // B. Fetch Assignments (Using grade from num_hub)
    const gradeId = activeChild.num_hub; 
    if (gradeId) {
        // Updated Path: education/school/primary/assignments/{gradeId}
        const assignRef = ref(db, `education/school/primary/assignments/${gradeId}`);
        const unsubAssign = onValue(assignRef, (snapshot) => {
            if (snapshot.exists()) {
                const list = Object.entries(snapshot.val()).map(([k, v]: [string, any]) => ({ id: k, ...v }));
                setAssignments(list);
            } else {
                setAssignments([]);
            }
        });
        
        // C. Simulate/Fetch Attendance (Mocking stats for visualization as detailed attendance requires query)
        setAttendanceSummary({
            present: 92,
            absent: 5,
            late: 3
        });

        // D. Fetch News
        // Updated Path: education/school/primary/news
        const newsRef = ref(db, 'education/school/primary/news');
        const unsubNews = onValue(newsRef, (snapshot) => {
            if (snapshot.exists()) {
                const list = Object.entries(snapshot.val()).map(([k, v]: [string, any]) => ({ id: k, ...v })).sort((a, b) => b.date - a.date).slice(0, 3);
                setRecentNews(list);
            }
        });

        // E. Fetch Private School Data if applicable
        let unsubPSFinance: any = null;
        let unsubPSAnnounce: any = null;

        if (activeChild.account_type === 'private_school' && activeChild.private_school_data?.school_id) {
            const schId = activeChild.private_school_data.school_id;
            
            // Fetch Financials
            const financeRef = ref(db, `priv_sch/data/${schId}/students/${activeChild.uid}/financials`);
            unsubPSFinance = onValue(financeRef, (snap) => {
                setPsFinance(snap.exists() ? snap.val() : null);
            });

            // Fetch Announcements
            const announceRef = ref(db, `priv_sch/data/${schId}/announcements`);
            unsubPSAnnounce = onValue(announceRef, (snap) => {
                if (snap.exists()) {
                    const list = Object.values(snap.val()).filter((a: any) => 
                        a.target_audience === 'all' || a.target_audience === 'parents'
                    );
                    setPsAnnouncements(list);
                } else {
                    setPsAnnouncements([]);
                }
            });
        }

        return () => {
            unsubBehavior();
            unsubAssign();
            unsubNews();
            if (unsubPSFinance) unsubPSFinance();
            if (unsubPSAnnounce) unsubPSAnnounce();
        };
    } else {
        // Just unsub behavior if no grade
        return () => unsubBehavior();
    }

  }, [activeChild]);

  // Request Link Logic (Send Request to Student)
  const handleRequestLink = async () => {
      if (!linkCode.trim() || !auth.currentUser) return;
      setLinkLoading(true);
      setLinkStatus('idle');
      setLinkMessage('');

      try {
          // 1. Find student by username/ID
          const usersRef = ref(db, 'users/profiles');
          const q = query(usersRef, orderByChild('username'), equalTo(linkCode.toLowerCase().trim()));
          const snapshot = await get(q);

          if (snapshot.exists()) {
              const data = snapshot.val();
              const studentUid = Object.keys(data)[0];
              const studentData = data[studentUid];

              if (studentData.is_type !== 'student') {
                  setLinkStatus('error');
                  setLinkMessage('هذا المعرف لا يعود لحساب طالب.');
                  setLinkLoading(false);
                  return;
              }

              // 2. Check if already linked
              const existingLink = await get(ref(db, `users/profiles/${auth.currentUser.uid}/children_linked/${studentUid}`));
              if (existingLink.exists()) {
                  setLinkStatus('error');
                  setLinkMessage('هذا الطالب مرتبط بحسابك بالفعل.');
                  setLinkLoading(false);
                  return;
              }

              // 3. Send Request to Student's Profile
              // Path: users/profiles/{studentUid}/guardian_requests/{parentUid}
              const requestRef = ref(db, `users/profiles/${studentUid}/guardian_requests/${auth.currentUser.uid}`);
              await set(requestRef, {
                  parentUid: auth.currentUser.uid,
                  parentName: auth.currentUser.displayName || "ولي أمر",
                  status: 'pending',
                  timestamp: serverTimestamp()
              });

              // 4. Send Notification to Student
              const notifRef = push(ref(db, `notifications/queue/${studentUid}`));
              await set(notifRef, {
                  title: "طلب ربط ولي أمر 👨‍👩‍👧‍👦",
                  message: `يرغب ${auth.currentUser.displayName || "ولي أمر"} في ربط حسابه بك لمتابعة أدائك.`,
                  type: "system",
                  timestamp: serverTimestamp(),
                  read: false
              });

              setLinkStatus('success');
              setLinkMessage(`تم إرسال طلب الربط للطالب ${studentData.display_name}. بانتظار موافقته.`);
              
              setTimeout(() => {
                  setShowLinkModal(false);
                  setLinkCode('');
                  setLinkStatus('idle');
                  setLinkMessage('');
              }, 3000);

          } else {
              setLinkStatus('error');
              setLinkMessage('لم يتم العثور على طالب بهذا المعرف.');
          }
      } catch (e) {
          console.error(e);
          setLinkStatus('error');
          setLinkMessage('حدث خطأ في النظام.');
      } finally {
          setLinkLoading(false);
      }
  };

  if (loading) {
      return (
          <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
              <Loader2 className="animate-spin text-primary w-8 h-8" />
          </div>
      );
  }

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6 bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 sticky top-4 z-20">
        <div className="flex items-center gap-2">
            <div className="relative cursor-pointer hover:scale-110 transition-transform" onClick={() => onNavigate('notifications')}>
                <Bell className="text-gray-600 dark:text-gray-300 w-6 h-6" />
                <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-900"></div>
            </div>
            {onBack && (
                <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-500 hover:text-primary transition-colors">
                    <ArrowRight className="w-5 h-5" />
                </button>
            )}
        </div>

        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white flex items-center justify-end gap-2">
              بوابة ولي الأمر
              <Users className="w-6 h-6 text-primary" />
           </h1>
           <p className="text-[10px] text-gray-400 font-bold">متابعة الأبناء لحظة بلحظة</p>
        </div>
      </div>

      {/* Children Selector (Top Bar) */}
      <div className="mb-6 overflow-x-auto no-scrollbar pb-2 -mx-2 px-2">
          <div className="flex gap-3">
              <button 
                onClick={() => setShowLinkModal(true)}
                className="flex flex-col items-center justify-center min-w-[70px] h-[90px] rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-400 hover:border-primary hover:text-primary transition-all shrink-0"
              >
                  <Plus className="w-6 h-6 mb-1" />
                  <span className="text-[9px] font-bold">إضافة ابن</span>
              </button>

              {children.map((child) => (
                  <button 
                    key={child.uid}
                    onClick={() => setActiveChild(child)}
                    className={`flex flex-col items-center justify-center min-w-[70px] h-[90px] rounded-2xl border-2 transition-all relative overflow-hidden shrink-0 ${activeChild?.uid === child.uid ? 'border-primary bg-primary/5 dark:bg-primary/20 shadow-md transform scale-105' : 'border-transparent bg-white dark:bg-gray-900'}`}
                  >
                      <img 
                        src={child.user_photo} 
                        alt={child.display_name} 
                        className="w-10 h-10 rounded-full object-cover mb-2 border border-gray-100" 
                      />
                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-200 truncate w-full px-1">{child.first_name}</span>
                      {activeChild?.uid === child.uid && (
                          <div className="absolute top-1 right-1 w-3 h-3 bg-primary rounded-full border-2 border-white dark:border-gray-900"></div>
                      )}
                  </button>
              ))}
          </div>
      </div>

      {/* Active Child Content */}
      {activeChild ? (
          <div className="space-y-6 animate-slide-up">
              
              {/* 1. Student Summary Card */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[2rem] p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                  <div className="relative z-10 flex items-center justify-between">
                      <div className="text-right">
                          <h2 className="text-xl font-black mb-1">{activeChild.display_name}</h2>
                          <p className="text-xs text-blue-100 font-medium mb-4">
                             {activeChild.account_type === 'private_school' ? 'مدرسة خاصة' : activeChild.account_type === 'school' ? 'طالب مدرسي' : 'طالب جامعي'}
                          </p>
                          <div className="flex gap-2">
                              <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1">
                                  <Star className="w-3 h-3 text-yellow-300 fill-current" />
                                  {activeChild.point_user || 0} نقطة
                              </span>
                              <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1">
                                  <LayoutGrid className="w-3 h-3 text-green-300" />
                                  {activeChild.num_hub ? 'منتظم' : 'جديد'}
                              </span>
                          </div>
                      </div>
                      <div className="w-20 h-20 bg-white/20 rounded-full border-4 border-white/30 overflow-hidden shadow-inner">
                          <img src={activeChild.user_photo} className="w-full h-full object-cover" />
                      </div>
                  </div>
              </div>

              {/* Weekly Digest (Automated Report) */}
              {activeChild.account_type === 'private_school' && (
                  <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-6 shadow-2xl border-t-4 border-primary relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-full h-full bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <div className="flex justify-between items-center mb-6 relative z-10">
                          <div className="bg-primary/10 text-primary px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                              حصاد الأسبوع (الأسبوع 12)
                          </div>
                          <TrendingUp className="w-5 h-5 text-primary" />
                      </div>

                      <div className="grid grid-cols-3 gap-2 mb-6 relative z-10">
                          <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                              <span className="block text-[8px] font-black text-gray-400 mb-1 uppercase tracking-tighter">نسبة الحضور</span>
                              <span className="text-sm font-black text-blue-600">98%</span>
                          </div>
                          <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                              <span className="block text-[8px] font-black text-gray-400 mb-1 uppercase tracking-tighter">معدل الدرجات</span>
                              <span className="text-sm font-black text-emerald-600">85%</span>
                          </div>
                          <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                              <span className="block text-[8px] font-black text-gray-400 mb-1 uppercase tracking-tighter">التقييم</span>
                              <span className="text-sm font-black text-orange-500">ممتاز</span>
                          </div>
                      </div>

                      <div className="bg-primary/5 p-4 rounded-2xl relative z-10 border border-primary/10">
                          <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed font-bold italic">
                              "إلتزام رائع بالحصص المباشرة هذا الأسبوع، تقدم ملحوظ في مادة الفيزياء، نوصي بمراجعة درس القوى والحركة."
                          </p>
                          <span className="block text-[8px] text-gray-400 mt-2 font-black">— تقرير المشرف الأكاديمي</span>
                      </div>
                  </div>
              )}

              {/* Private School Financial Card */}
              {activeChild.account_type === 'private_school' && psFinance && (
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-[2rem] p-5 border border-emerald-100 dark:border-emerald-800 shadow-sm animate-fade-in">
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="font-bold text-emerald-800 dark:text-emerald-400 text-sm flex items-center gap-2">
                              <CreditCard className="w-4 h-4" />
                              الحالة المالية للمدرسة
                          </h3>
                          {psFinance.remaining === 0 && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-center">
                          <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm">
                              <span className="block text-[9px] font-black text-gray-400 mb-1">المدفوع</span>
                              <span className="text-sm font-black text-emerald-600">{psFinance.paid?.toLocaleString()} SDG</span>
                          </div>
                          <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm">
                              <span className="block text-[9px] font-black text-gray-400 mb-1">المتبقي</span>
                              <span className="text-sm font-black text-red-500">{psFinance.remaining?.toLocaleString()} SDG</span>
                          </div>
                      </div>
                  </div>
              )}

              {/* School Announcements */}
              {psAnnouncements.length > 0 && (
                  <div className="space-y-3">
                      <h3 className="font-black text-gray-800 dark:text-white text-xs px-2 flex items-center gap-2">
                          <Megaphone className="w-4 h-4 text-primary" />
                          إعلانات المدرسة
                      </h3>
                      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                          {psAnnouncements.map(ann => (
                              <div key={ann.id} className="min-w-[200px] bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
                                  <h4 className="font-black text-gray-800 dark:text-white text-[11px] mb-1">{ann.title}</h4>
                                  <p className="text-[10px] text-gray-500 line-clamp-2 leading-relaxed">{ann.content}</p>
                                  <span className="text-[8px] text-gray-400 mt-2 block">{new Date(ann.date_posted).toLocaleDateString()}</span>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {/* 2. Behavior Card */}
              <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-gray-800 dark:text-white text-sm flex items-center gap-2">
                          <Activity className="w-4 h-4 text-primary" />
                          بطاقة السلوك
                      </h3>
                      <div className="flex gap-2">
                          <span className="text-[10px] font-bold text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-lg">
                              {behaviorStats.positive} إيجابي
                          </span>
                          <span className="text-[10px] font-bold text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-lg">
                              {behaviorStats.negative} سلبي
                          </span>
                      </div>
                  </div>
                  
                  {behaviorLogs.length > 0 ? (
                      <div className="space-y-4 max-h-[200px] overflow-y-auto no-scrollbar">
                          {behaviorLogs.slice(0, 3).map(log => (
                              <div key={log.id} className="flex gap-3 relative">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 z-10 ${log.type === 'positive' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                      {log.type === 'positive' ? <Star className="w-5 h-5 fill-current" /> : <ShieldAlert className="w-5 h-5" />}
                                  </div>
                                  
                                  <div className="flex-1 pb-2">
                                      <div className="flex justify-between items-start">
                                          <h4 className="text-xs font-bold text-gray-800 dark:text-white">{log.type === 'positive' ? 'تعزيز إيجابي' : 'ملاحظة سلوكية'}</h4>
                                          <span className="text-[9px] text-gray-400">{new Date(log.timestamp).toLocaleDateString('ar-EG')}</span>
                                      </div>
                                      <p className="text-[11px] text-gray-500 mt-1 bg-gray-50 dark:bg-gray-800 p-2 rounded-lg leading-relaxed">
                                          {log.note}
                                      </p>
                                  </div>
                              </div>
                          ))}
                      </div>
                  ) : (
                      <div className="text-center py-6 text-gray-400 text-xs">لا توجد ملاحظات سلوكية مسجلة</div>
                  )}
              </div>

              {/* 3. Attendance Chart (Simulated Visual) */}
              <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-gray-800 dark:text-white text-sm flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-blue-500" />
                          الحضور والغياب
                      </h3>
                      <span className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-1 rounded">آخر 30 يوم</span>
                  </div>
                  <div className="flex items-end gap-2 h-24 px-2">
                      <div className="flex-1 bg-green-500 rounded-t-lg relative group" style={{height: `${attendanceSummary.present}%`}}>
                          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-green-600">{attendanceSummary.present}%</span>
                      </div>
                      <div className="flex-1 bg-yellow-400 rounded-t-lg relative group" style={{height: `${attendanceSummary.late * 3}%`}}>
                          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-yellow-500">{attendanceSummary.late}%</span>
                      </div>
                      <div className="flex-1 bg-red-500 rounded-t-lg relative group" style={{height: `${attendanceSummary.absent * 3}%`}}>
                          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-red-500">{attendanceSummary.absent}%</span>
                      </div>
                  </div>
                  <div className="flex justify-between text-[10px] text-gray-400 mt-2 px-2">
                      <span>حضور</span>
                      <span>تأخير</span>
                      <span>غياب</span>
                  </div>
              </div>

              {/* 4. Assignments */}
              <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800">
                  <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-4 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-orange-500" />
                      الواجبات والمهام
                  </h3>
                  <div className="space-y-3">
                      {assignments.length > 0 ? assignments.slice(0, 3).map((assign) => (
                          <div key={assign.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                              <div className="flex items-center gap-3">
                                  <div className="w-2 h-8 bg-orange-400 rounded-full"></div>
                                  <div>
                                      <h4 className="text-xs font-bold text-gray-800 dark:text-white">{assign.title}</h4>
                                      <p className="text-[10px] text-gray-400">تاريخ التسليم: {assign.dueDate}</p>
                                  </div>
                              </div>
                              <span className="text-[10px] bg-white dark:bg-gray-700 px-2 py-1 rounded text-gray-500 font-bold border border-gray-100 dark:border-gray-600">
                                  {assign.subject}
                              </span>
                          </div>
                      )) : (
                          <div className="text-center py-4 text-gray-400 text-xs">لا توجد واجبات حالياً</div>
                      )}
                  </div>
              </div>

              {/* 5. Admin News / Alerts */}
              {recentNews.length > 0 && (
                  <div className="bg-orange-50 dark:bg-orange-900/10 rounded-[2rem] p-5 border border-orange-100 dark:border-orange-800/30">
                      <h3 className="font-bold text-orange-800 dark:text-orange-400 text-sm mb-3 flex items-center gap-2">
                          <MessageCircle className="w-4 h-4" />
                          رسائل الإدارة
                      </h3>
                      <div className="space-y-2">
                          {recentNews.map(news => (
                              <div key={news.id} className="bg-white dark:bg-gray-900 p-3 rounded-xl shadow-sm border border-orange-100/50 dark:border-orange-800/30">
                                  <p className="text-xs text-gray-700 dark:text-gray-200 font-medium leading-relaxed">{news.text}</p>
                                  <span className="text-[9px] text-gray-400 block mt-2 text-left">{new Date(news.date).toLocaleDateString()}</span>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {/* 6. Quick Actions */}
              <div className="grid grid-cols-2 gap-3 pb-6">
                  <button onClick={() => onNavigate('wallet')} className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col items-center gap-2 hover:border-primary/30 transition-colors">
                      <CreditCard className="w-6 h-6 text-gray-400" />
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">الرسوم الدراسية</span>
                  </button>
                  <button className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col items-center gap-2 hover:border-primary/30 transition-colors">
                      <Phone className="w-6 h-6 text-gray-400" />
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">تواصل مع الإدارة</span>
                  </button>
              </div>

          </div>
      ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
              <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                  <Users className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-700 dark:text-white">لم يتم تحديد طالب</h3>
              <p className="text-xs text-gray-400 mt-2 max-w-[250px] leading-relaxed">
                  قم باختيار أحد أبنائك من الشريط العلوي لعرض تفاصيله، أو قم بربط حساب طالب جديد باستخدام الكود التعريفي.
              </p>
              <button 
                onClick={() => setShowLinkModal(true)}
                className="mt-8 bg-primary text-white px-8 py-3 rounded-2xl font-bold text-sm shadow-lg hover:bg-primary-hover transition-colors flex items-center gap-2"
              >
                  <Plus className="w-4 h-4" />
                  ربط حساب طالب
              </button>
          </div>
      )}

      {/* Link Student Modal */}
      {showLinkModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2rem] p-6 animate-slide-up relative shadow-2xl border border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-lg font-black text-gray-800 dark:text-white">ربط حساب طالب</h3>
                      <button onClick={() => setShowLinkModal(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-gray-100">
                          <X className="w-4 h-4 text-gray-500" />
                      </button>
                  </div>
                  
                  <div className="space-y-4">
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl flex gap-3 items-start">
                          <Link className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
                          <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed font-bold">
                              أدخل اسم المستخدم (Username) أو الرقم التعريفي للطالب. سيتم إرسال طلب للطالب للموافقة.
                          </p>
                      </div>

                      <div className="relative">
                          <input 
                            type="text" 
                            placeholder="كود الطالب / اسم المستخدم" 
                            value={linkCode}
                            onChange={(e) => setLinkCode(e.target.value)}
                            className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-center text-lg font-mono font-bold outline-none focus:border-primary focus:bg-white dark:focus:bg-gray-900 dark:text-white transition-all uppercase"
                          />
                      </div>
                      
                      {linkStatus !== 'idle' && (
                          <div className={`text-xs font-bold text-center p-3 rounded-xl ${linkStatus === 'success' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                              {linkMessage}
                          </div>
                      )}

                      <button 
                        onClick={handleRequestLink}
                        disabled={!linkCode || linkLoading}
                        className="w-full py-4 bg-primary text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                          {linkLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                          <span>إرسال طلب الربط</span>
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default ParentDashboard;
