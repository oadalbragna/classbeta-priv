import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, History, Users, CreditCard, 
  Wallet, PieChart, Activity, ShieldCheck, Search,
  ArrowRight, Download, Filter, FileText, Briefcase, Calculator,
  ChevronDown, ChevronUp, Loader2, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import { ref, onValue, get, serverTimestamp, update } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface RegistrarDashboardProps {
  userData: any;
  onBack: () => void;
}

const RegistrarDashboard: React.FC<RegistrarDashboardProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const universityId = userData?.university_data?.university_id;

  const [loading, setLoading] = useState(true);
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
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  useEffect(() => {
    if (!universityId) return;

    // Fetch Branding
    const uniRef = ref(db, `univ/universities_list/${universityId}`);
    onValue(uniRef, (snap) => {
        if (snap.exists()) {
            const data = snap.val();
            setBranding({
                logo: data.branding?.logo || '',
                primary: data.branding?.primaryColor || '#1e3a8a'
            });
        }
    });

    const finRef = ref(db, `univ/finances/${universityId}`);
    const unsubFin = onValue(finRef, (snap) => {
      if (snap.exists()) {
        setFinData(snap.val());
      }
      setLoading(false);
    });

    const logsRef = ref(db, `univ/logs/${universityId}`);
    const unsubLogs = onValue(logsRef, (snap) => {
      if (snap.exists()) {
        const data = Object.values(snap.val()).reverse().slice(0, 20);
        setLogs(data);
      }
    });

    return () => {
      unsubFin();
      unsubLogs();
    };
  }, [universityId]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-64 opacity-50">
      <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
      <p className="text-xs font-bold">جاري تحميل البيانات المالية...</p>
    </div>
  );

  return (
    <div className="animate-fade-in" dir={dir}>
      {/* Financial Overview Header */}
      <div 
        className="p-6 rounded-b-[2.5rem] shadow-xl mb-6 text-white -mx-4 -mt-4 transition-all duration-700"
        style={{ backgroundColor: branding.primary }}
      >
         <div className="flex justify-between items-center mb-6">
            <button onClick={onBack} className="p-2.5 bg-white/10 rounded-xl"><ArrowRight className="w-5 h-5 rotate-180" /></button>
            <div className="text-right">
               <h2 className="text-lg font-black">السجل المالي الجامعي</h2>
               <div className="flex items-center justify-end gap-2 mt-1 opacity-70">
                  <span className="text-[10px] font-bold uppercase tracking-widest">Financial Registry</span>
                  {branding.logo && <img src={branding.logo} className="w-4 h-4 object-contain" alt="Uni" />}
               </div>
            </div>
         </div>
         
         <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-3xl border border-white/10">
               <p className="text-[9px] font-black text-white/60 uppercase mb-1">إجمالي الأرباح</p>
               <h3 className="text-lg font-black">{finData.profits.toLocaleString()} SDG</h3>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-3xl border border-white/10">
               <p className="text-[9px] font-black text-white/60 uppercase mb-1">مرتبات الهيئة</p>
               <h3 className="text-lg font-black">{finData.facultySalaries.toLocaleString()} SDG</h3>
            </div>
         </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6 sticky top-0 z-20">
         <button onClick={() => setActiveTab('overview')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'overview' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'overview' ? branding.primary : 'transparent' }}>المالية</button>
         <button onClick={() => setActiveTab('fees')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'fees' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'fees' ? branding.primary : 'transparent' }}>الرسوم</button>
         <button onClick={() => setActiveTab('salaries')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'salaries' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'salaries' ? branding.primary : 'transparent' }}>المرتبات</button>
         <button onClick={() => setActiveTab('logs')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'logs' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'logs' ? branding.primary : 'transparent' }}>السجل</button>
      </div>

      {activeTab === 'overview' && (
         <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
               <div className="flex justify-between items-center mb-6">
                  <div className="flex gap-2">
                     <button className="p-2 bg-gray-50 rounded-xl"><Filter className="w-4 h-4 text-gray-400" /></button>
                     <button className="p-2 bg-gray-50 rounded-xl"><Download className="w-4 h-4 text-gray-400" /></button>
                  </div>
                  <h3 className="font-black text-sm text-right">الموقف المالي العام</h3>
               </div>
               
               <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl">
                     <div className="flex items-center gap-2 text-green-500 font-bold text-xs"><ArrowUpRight className="w-4 h-4" /> 12%</div>
                     <div className="text-right">
                        <p className="text-[10px] font-bold text-gray-400">الرسوم المحصلة</p>
                        <p className="text-sm font-black dark:text-white">{finData.collectedFees.toLocaleString()} SDG</p>
                     </div>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl">
                     <div className="flex items-center gap-2 text-red-500 font-bold text-xs"><ArrowDownRight className="w-4 h-4" /> 5%</div>
                     <div className="text-right">
                        <p className="text-[10px] font-bold text-gray-400">الرسوم المتبقية</p>
                        <p className="text-sm font-black dark:text-white">{finData.pendingFees.toLocaleString()} SDG</p>
                     </div>
                  </div>
               </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
               <h3 className="font-black text-sm text-right mb-4">أحدث العمليات</h3>
               <div className="space-y-3">
                  {recentTransactions.length > 0 ? recentTransactions.map((tx: any, idx: number) => (
                     <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                        <span className="text-[10px] font-black text-green-600">+{tx.amount} SDG</span>
                        <div className="text-right">
                           <p className="text-[10px] font-bold">{tx.description}</p>
                           <p className="text-[8px] text-gray-400 font-mono">{tx.date}</p>
                        </div>
                     </div>
                  )) : (
                     <div className="text-center py-10 opacity-30 italic text-[10px]">لا توجد عمليات مسجلة</div>
                  )}
               </div>
            </div>
         </div>
      )}

      {activeTab === 'logs' && (
         <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4 min-h-[400px]">
            <div className="text-right mb-6 border-b pb-4">
               <h3 className="font-black text-sm">السجل الجامعي</h3>
               <p className="text-[9px] text-gray-400 font-bold">تتبع كافة الإجراءات الإدارية</p>
            </div>
            
            <div className="space-y-4">
               {logs.map((log, idx) => (
                  <div key={idx} className="flex gap-4 items-start border-r-2 border-primary/20 pr-4 relative">
                     <div className="absolute top-0 -right-[5px] w-2 h-2 bg-primary rounded-full"></div>
                     <div className="flex-1 text-right">
                        <p className="text-[10px] font-black text-gray-800 dark:text-white">{log.action}</p>
                        <p className="text-[9px] text-gray-400 leading-relaxed mb-1">{log.details}</p>
                        <div className="flex items-center justify-end gap-2">
                           <span className="text-[8px] font-bold text-primary">{log.user}</span>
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

      {/* Fees & Salaries could be detailed lists of students/faculty with pay/status toggles */}
      {(activeTab === 'fees' || activeTab === 'salaries') && (
         <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[400px] flex flex-col items-center justify-center opacity-40">
            <Calculator className="w-12 h-12 mb-4" />
            <p className="text-xs font-black">جاري تطوير لوحة التحكم التفصيلية للـ {activeTab === 'fees' ? 'رسوم' : 'مرتبات'}</p>
         </div>
      )}
    </div>
  );
};

export default RegistrarDashboard;
