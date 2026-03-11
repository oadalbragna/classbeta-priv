import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, History, Users, CreditCard, 
  Wallet, PieChart, Activity, ShieldCheck, Search,
  ArrowRight, Download, Filter, FileText, Briefcase, Calculator,
  ChevronDown, ChevronUp, Loader2, ArrowUpRight, ArrowDownRight,
  UserCheck, AlertTriangle, Send, CheckCircle2, MoreVertical, Plus, X as XIcon
} from 'lucide-react';
import { ref, onValue, get, serverTimestamp, update, push } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface RegistrarDashboardProps {
  userData: any;
  onBack: () => void;
}

const RegistrarDashboard: React.FC<RegistrarDashboardProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const universityId = userData?.university_data?.university_id;

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'fees' | 'salaries' | 'logs'>('overview');
  const [branding, setBranding] = useState({ logo: '', primary: '#1e3a8a' });
  
  const [finData, setFinData] = useState<any>({
    profits: 0,
    totalFees: 0,
    collectedFees: 0,
    pendingFees: 0,
    facultySalaries: 0
  });

  const [logs, setLogs] = useState<any[]>([]);
  const [studentsFees, setStudentsFees] = useState<any[]>([]);
  const [staffSalaries, setStaffSalaries] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showPayModal, setShowPayModal] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  useEffect(() => {
    if (!universityId) return;

    // Fetch Branding
    const uniRef = ref(db, `edu/univ/universities_list/${universityId}`);
    onValue(uniRef, (snap) => {
        if (snap.exists()) {
            const data = snap.val();
            setBranding({
                logo: data.branding?.logo || '',
                primary: data.branding?.primaryColor || '#1e3a8a'
            });
        }
    });

    // Fetch Financial Summary
    const finRef = ref(db, `edu/univ/finances/${universityId}/summary`);
    const unsubFin = onValue(finRef, (snap) => {
      if (snap.exists()) {
        setFinData(snap.val());
      }
      setLoading(false);
    });

    // Fetch Student Fees
    const feesRef = ref(db, `edu/univ/finances/${universityId}/student_fees`);
    const unsubFees = onValue(feesRef, (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([id, val]: any) => ({ id, ...val }));
        setStudentsFees(list);
      }
    });

    // Fetch Staff Salaries
    const salariesRef = ref(db, `edu/univ/finances/${universityId}/staff_salaries`);
    const unsubSalaries = onValue(salariesRef, (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([id, val]: any) => ({ id, ...val }));
        setStaffSalaries(list);
      }
    });

    // Fetch Logs
    const logsRef = ref(db, `edu/univ/logs/${universityId}`);
    const unsubLogs = onValue(logsRef, (snap) => {
      if (snap.exists()) {
        const data = Object.values(snap.val()).reverse().slice(0, 20);
        setLogs(data);
      }
    });

    return () => {
      unsubFin();
      unsubFees();
      unsubSalaries();
      unsubLogs();
    };
  }, [universityId]);

  const handleRegisterPayment = async () => {
    if (!showPayModal || !paymentAmount || actionLoading) return;
    setActionLoading(true);
    try {
      const amount = parseFloat(paymentAmount);
      const studentId = showPayModal.id;
      
      // Update student fee record
      const currentPaid = showPayModal.paid || 0;
      const currentDue = showPayModal.due || 0;
      const newPaid = currentPaid + amount;
      const newPending = Math.max(0, currentDue - newPaid);

      await update(ref(db, `edu/univ/finances/${universityId}/student_fees/${studentId}`), {
        paid: newPaid,
        pending: newPending,
        lastPaymentDate: serverTimestamp(),
        status: newPending === 0 ? 'paid' : 'partial'
      });

      // Update Global Stats
      await update(ref(db, `edu/univ/finances/${universityId}/summary`), {
        collectedFees: (finData.collectedFees || 0) + amount,
        pendingFees: Math.max(0, (finData.pendingFees || 0) - amount),
        profits: (finData.profits || 0) + amount
      });

      // Log Transaction
      await push(ref(db, `edu/univ/logs/${universityId}`), {
        action: 'تحصيل رسوم',
        details: `تحصيل مبلغ ${amount} SDG من الطالب ${showPayModal.name}`,
        user: userData.display_name,
        timestamp: serverTimestamp()
      });

      alert('تم تسجيل الدفع بنجاح ✅');
      setShowPayModal(null);
      setPaymentAmount('');
    } catch (e) {
      alert('خطأ في العملية');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePaySalary = async (staff: any) => {
    if (!confirm(`هل أنت متأكد من صرف راتب ${staff.name} بمبلغ ${staff.basicSalary} SDG؟`)) return;
    setActionLoading(true);
    try {
      await update(ref(db, `edu/univ/finances/${universityId}/staff_salaries/${staff.id}`), {
        lastPaidDate: serverTimestamp(),
        status: 'paid_this_month'
      });

      await update(ref(db, `edu/univ/finances/${universityId}/summary`), {
        profits: (finData.profits || 0) - staff.basicSalary
      });

      await push(ref(db, `edu/univ/logs/${universityId}`), {
        action: 'صرف راتب',
        details: `صرف راتب شهر للموظف ${staff.name} بمبلغ ${staff.basicSalary} SDG`,
        user: userData.display_name,
        timestamp: serverTimestamp()
      });

      alert('تم صرف الراتب بنجاح ✅');
    } catch (e) {
      alert('خطأ في العملية');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-64 opacity-50">
      <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
      <p className="text-xs font-bold">جاري تحميل البيانات المالية...</p>
    </div>
  );

  const arrearPercentage = finData.totalFees > 0 ? (finData.pendingFees / finData.totalFees) * 100 : 0;

  return (
    <div className="animate-fade-in pb-20" dir={dir}>
      {/* Financial Overview Header */}
      <div 
        className="p-6 rounded-b-[3rem] shadow-xl mb-6 text-white -mx-4 -mt-4 transition-all duration-700 relative overflow-hidden"
        style={{ backgroundColor: branding.primary }}
      >
         <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <Activity className="w-64 h-64 -ml-20 -mt-10 rotate-12" />
         </div>
         
         <div className="flex justify-between items-center mb-8 relative z-10">
            <button onClick={onBack} className="p-3 bg-white/10 rounded-2xl backdrop-blur-md hover:bg-white/20 transition-all"><ArrowRight className="w-6 h-6 rotate-180" /></button>
            <div className="text-right">
               <h2 className="text-xl font-black">المسجل العام</h2>
               <div className="flex items-center justify-end gap-2 mt-1 opacity-70">
                  <span className="text-[10px] font-bold uppercase tracking-widest">Financial & Records Registry</span>
                  {branding.logo && <img src={branding.logo} className="w-4 h-4 object-contain" alt="Uni" />}
               </div>
            </div>
         </div>
         
         <div className="grid grid-cols-2 gap-4 relative z-10">
            <div className="bg-white/10 backdrop-blur-md p-5 rounded-[2rem] border border-white/10 shadow-inner">
               <p className="text-[10px] font-black text-white/60 uppercase mb-1">صافي الأرباح</p>
               <h3 className="text-xl font-black">{(finData.profits || 0).toLocaleString()} <span className="text-[10px] opacity-50">SDG</span></h3>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-5 rounded-[2rem] border border-white/10 shadow-inner">
               <p className="text-[10px] font-black text-white/60 uppercase mb-1">الالتزامات (الرواتب)</p>
               <h3 className="text-xl font-black">{(finData.facultySalaries || 0).toLocaleString()} <span className="text-[10px] opacity-50">SDG</span></h3>
            </div>
         </div>

         {arrearPercentage > 30 && (
            <div className="mt-6 p-3 bg-red-500/20 border border-red-500/30 rounded-2xl flex items-center justify-between animate-pulse">
               <AlertTriangle className="w-5 h-5 text-red-200" />
               <p className="text-[10px] font-black text-red-100">تنبيه: نسبة المتأخرات المالية تجاوزت {arrearPercentage.toFixed(1)}%</p>
            </div>
         )}
      </div>

      {/* Tabs Nav */}
      <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-[2rem] border shadow-sm mb-6 sticky top-2 z-30 mx-2 backdrop-blur-md bg-opacity-90">
         {[
           { id: 'overview', label: 'المالية', icon: PieChart },
           { id: 'fees', label: 'الرسوم', icon: CreditCard },
           { id: 'salaries', label: 'المرتبات', icon: Briefcase },
           { id: 'logs', label: 'السجل', icon: History },
         ].map(tab => (
           <button 
             key={tab.id}
             onClick={() => setActiveTab(tab.id as any)} 
             className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === tab.id ? 'text-white shadow-lg scale-105' : 'text-gray-400'}`} 
             style={{ backgroundColor: activeTab === tab.id ? branding.primary : 'transparent' }}
           >
             <tab.icon className="w-4 h-4" />
             <span className="hidden sm:inline">{tab.label}</span>
           </button>
         ))}
      </div>

      <div className="px-2">
        {activeTab === 'overview' && (
          <div className="space-y-4 animate-fade-in">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex gap-2">
                      <button className="p-2.5 bg-gray-50 dark:bg-gray-900 rounded-xl"><Download className="w-4 h-4 text-gray-400" /></button>
                    </div>
                    <h3 className="font-black text-sm text-right">تحليل التدفقات</h3>
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                    <div className="p-5 bg-emerald-50 dark:bg-emerald-900/20 rounded-3xl border border-emerald-100 dark:border-emerald-800 flex items-center justify-between">
                      <div className="w-12 h-12 bg-white dark:bg-emerald-900 rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm"><TrendingUp className="w-6 h-6" /></div>
                      <div className="text-right">
                          <p className="text-[10px] font-bold text-emerald-600 uppercase">المحصل فعلياً</p>
                          <p className="text-lg font-black dark:text-white">{(finData.collectedFees || 0).toLocaleString()} SDG</p>
                      </div>
                    </div>
                    <div className="p-5 bg-amber-50 dark:bg-amber-900/20 rounded-3xl border border-amber-100 dark:border-amber-800 flex items-center justify-between">
                      <div className="w-12 h-12 bg-white dark:bg-amber-900 rounded-2xl flex items-center justify-center text-amber-600 shadow-sm"><Activity className="w-6 h-6" /></div>
                      <div className="text-right">
                          <p className="text-[10px] font-bold text-amber-600 uppercase">المتبقي في السوق</p>
                          <p className="text-lg font-black dark:text-white">{(finData.pendingFees || 0).toLocaleString()} SDG</p>
                      </div>
                    </div>
                </div>
              </div>

              {/* Monthly Stats Mockup Chart Style */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                <h3 className="font-black text-sm text-right mb-6">معدل التحصيل الشهري</h3>
                <div className="flex items-end justify-between h-32 gap-2 px-2">
                    {[40, 70, 45, 90, 65, 85].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                          <div className="w-full bg-primary/10 rounded-t-xl relative group cursor-pointer" style={{ height: `${h}%`, backgroundColor: i === 3 ? branding.primary : undefined }}>
                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[8px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">%{h}</div>
                          </div>
                          <span className="text-[8px] font-bold text-gray-400 uppercase">Month {i+1}</span>
                      </div>
                    ))}
                </div>
              </div>
          </div>
        )}

        {activeTab === 'fees' && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border shadow-sm sticky top-20 z-10">
              <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-2xl flex items-center gap-3">
                <Search className="w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="بحث عن طالب بالاسم أو الرقم..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none outline-none text-right text-xs font-bold w-full dark:text-white"
                />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] border shadow-sm overflow-hidden">
              <table className="w-full text-right">
                <thead className="bg-gray-50 dark:bg-gray-900 border-b">
                  <tr>
                    <th className="p-4 text-[10px] font-black text-gray-400">الطالب</th>
                    <th className="p-4 text-[10px] font-black text-gray-400">الرسوم/المدفوع</th>
                    <th className="p-4 text-[10px] font-black text-gray-400">الإجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {studentsFees.filter(s => s.name?.includes(searchQuery) || s.id.includes(searchQuery)).map(student => (
                    <tr key={student.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                      <td className="p-4">
                        <p className="text-[11px] font-black dark:text-white">{student.name}</p>
                        <p className="text-[9px] text-gray-400 font-mono">{student.id}</p>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-black text-primary">{student.paid?.toLocaleString()} <span className="opacity-50">/</span> {student.due?.toLocaleString()}</span>
                          <div className="w-16 h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-primary" style={{ width: `${(student.paid / student.due) * 100}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setShowPayModal(student)}
                            className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all"
                            title="تسجيل دفع"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => alert(`تم إرسال إشعار تذكير للطالب ${student.name} بنجاح 🔔`)}
                            className="p-2 bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-xl hover:bg-amber-500 hover:text-white transition-all"
                            title="إرسال إشعار"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {studentsFees.length === 0 && (
                <div className="py-20 text-center opacity-30 italic text-[10px]">لا توجد بيانات رسوم مسجلة</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'salaries' && (
          <div className="space-y-4 animate-fade-in">
            <div className="grid grid-cols-1 gap-3">
              {staffSalaries.map(staff => (
                <div key={staff.id} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm flex items-center justify-between group">
                  <div className="flex gap-3">
                    <button 
                      onClick={() => handlePaySalary(staff)}
                      disabled={staff.status === 'paid_this_month'}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${staff.status === 'paid_this_month' ? 'bg-green-100 text-green-600 opacity-50' : 'bg-primary text-white shadow-md active:scale-95'}`}
                    >
                      {staff.status === 'paid_this_month' ? 'تم الصرف' : 'صرف الراتب'}
                    </button>
                    <button className="p-2.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-xl transition-colors"><MoreVertical className="w-4 h-4" /></button>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <h4 className="font-black text-xs dark:text-white">{staff.name}</h4>
                      <div className="w-8 h-8 bg-gray-50 dark:bg-gray-900 rounded-lg flex items-center justify-center text-primary"><Users className="w-4 h-4" /></div>
                    </div>
                    <p className="text-[10px] text-gray-400 font-bold mt-1">{staff.role || 'هيئة تدريس'} • {staff.basicSalary?.toLocaleString()} SDG</p>
                    {staff.lastPaidDate && (
                      <p className="text-[8px] text-primary font-black mt-1 uppercase">آخر صرف: {new Date(staff.lastPaidDate).toLocaleDateString('ar-EG')}</p>
                    )}
                  </div>
                </div>
              ))}
              {staffSalaries.length === 0 && (
                <div className="py-20 text-center bg-white dark:bg-gray-800 rounded-[2.5rem] border opacity-30 italic text-[10px]">لا يوجد كادر وظيفي مسجل</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4 min-h-[400px]">
              <div className="text-right mb-6 border-b pb-4">
                <h3 className="font-black text-sm">السجل الجامعي</h3>
                <p className="text-[9px] text-gray-400 font-bold">تتبع كافة الإجراءات الإدارية والمالية</p>
              </div>
              
              <div className="space-y-4">
                {logs.map((log, idx) => (
                    <div key={idx} className="flex gap-4 items-start border-r-2 border-primary/20 pr-4 relative group">
                      <div className="absolute top-0 -right-[5px] w-2 h-2 bg-primary rounded-full transition-all group-hover:scale-150"></div>
                      <div className="flex-1 text-right">
                          <p className="text-[10px] font-black text-gray-800 dark:text-white">{log.action}</p>
                          <p className="text-[9px] text-gray-400 leading-relaxed mb-1">{log.details}</p>
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-[8px] font-bold text-primary bg-primary/5 px-2 py-0.5 rounded-full">{log.user}</span>
                            <span className="text-[8px] font-mono text-gray-300">{new Date(log.timestamp).toLocaleString('ar-EG')}</span>
                          </div>
                      </div>
                    </div>
                ))}
                {logs.length === 0 && (
                    <div className="text-center py-20 opacity-20">
                      <History className="w-12 h-12 mx-auto mb-2" />
                      <p className="text-xs font-black uppercase">السجل فارغ</p>
                    </div>
                )}
              </div>
          </div>
        )}
      </div>

      {/* Register Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl animate-slide-up relative">
            <button onClick={() => setShowPayModal(null)} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors"><XIcon className="w-5 h-5" /></button>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto mb-4"><Plus className="w-8 h-8" /></div>
              <h3 className="font-black text-lg">تسجيل دفعة رسوم</h3>
              <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Register Student Payment</p>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right">
                <p className="text-[10px] text-gray-400 font-bold">الطالب: <span className="text-gray-800 dark:text-white">{showPayModal.name}</span></p>
                <p className="text-[10px] text-gray-400 font-bold mt-1">المبلغ المتبقي: <span className="text-red-500 font-black">{showPayModal.pending?.toLocaleString()} SDG</span></p>
              </div>

              <div className="space-y-2">
                <label className="block text-right text-[10px] font-black text-gray-400 mr-2">المبلغ المدفوع</label>
                <input 
                  type="number" 
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00" 
                  className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center text-lg font-black border-2 border-transparent focus:border-primary outline-none transition-all dark:text-white"
                />
              </div>

              <button 
                onClick={handleRegisterPayment}
                disabled={actionLoading || !paymentAmount}
                className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
              >
                {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                <span>تأكيد وتسجيل العملية</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegistrarDashboard;
