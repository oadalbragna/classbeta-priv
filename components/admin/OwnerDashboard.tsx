import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  ShieldAlert, Database, Server, Settings, Users, 
  DollarSign, Terminal, ArrowRight,
  Cpu, HardDrive, Lock, ShieldCheck, Activity,
  Save, RefreshCw, AlertCircle, TrendingUp, CreditCard,
  ToggleLeft, ToggleRight, Radio, Search, MessageSquare, Power, LogOut,
  ChevronDown, Download, Shield, Eye, Trash2, Filter, Info, AlertTriangle,
  History, PieChart, BarChart, ExternalLink, Mail, CheckCircle2, X, UserX
} from 'lucide-react';
import { ref, onValue, push, set, serverTimestamp, update, get, query, limitToLast, orderByChild } from 'firebase/database';
import { db, auth } from '../../firebase';

interface OwnerDashboardProps {
  onBack: () => void;
  onNavigate?: (page: string) => void;
}

type LogType = 'system' | 'security' | 'financial' | 'auth' | 'error';

interface SystemLog {
  id: string;
  type: LogType;
  message: string;
  timestamp: number;
  uid?: string;
  ip?: string;
}

const OwnerDashboard: React.FC<OwnerDashboardProps> = ({ onBack, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'system' | 'security' | 'financial' | 'database'>('system');
  const [maintenanceConfig, setMaintenanceMode] = useState({ active: false, type: 'full', message: '', timestamp: 0 });
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [logFilter, setLogFilter] = useState<LogType | 'all'>('all');
  const [isVerifying, setIsVerifying] = useState<{ active: boolean; action: () => void; message: string }>({ active: false, action: () => {}, message: '' });
  const [verificationInput, setVerificationInput] = useState('');
  
  const logEndRef = useRef<HTMLDivElement>(null);

  // Load Real System Logs
  useEffect(() => {
    const logsRef = ref(db, 'sys/system/logs');
    const logsQuery = query(logsRef, limitToLast(50));
    
    const unsubscribe = onValue(logsQuery, (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
        setSystemLogs(list.reverse());
      }
    });

    // Load Maintenance Config
    const maintenanceRef = ref(db, 'sys/system/settings/maintenance');
    onValue(maintenanceRef, (snap) => {
      if (snap.exists()) setMaintenanceMode(snap.val());
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [systemLogs]);

  // --- Security Helpers ---

  const logAudit = async (action: string, details: any) => {
    const auditRef = push(ref(db, 'sys/system/audit_logs'));
    await set(auditRef, {
      action,
      details,
      timestamp: serverTimestamp(),
      performedBy: auth.currentUser?.uid,
      role: 'owner'
    });
  };

  const confirmAction = (message: string, action: () => void) => {
    setIsVerifying({ active: true, action, message });
    setVerificationInput('');
  };

  const handleVerify = () => {
    // In a real app, this would verify owner password or 2FA token
    if (verificationInput === 'ADMIN123') {
      isVerifying.action();
      setIsVerifying({ active: false, action: () => {}, message: '' });
    } else {
      alert("رمز التحقق غير صحيح!");
    }
  };

  // --- Logic Functions ---

  const toggleMaintenance = async (type: string) => {
    const newConfig = {
      ...maintenanceConfig,
      active: !maintenanceConfig.active,
      type,
      timestamp: Date.now(),
      performedBy: auth.currentUser?.uid
    };
    await update(ref(db, 'sys/system/settings/maintenance'), newConfig);
    logAudit('toggle_maintenance', { enabled: !maintenanceConfig.active, type });
  };

  const sendBroadcast = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const message = formData.get('message') as string;
    const severity = formData.get('severity') as string;
    
    if (!message) return;

    const broadcastRef = push(ref(db, 'sys/system/broadcasts'));
    await set(broadcastRef, {
      message,
      severity,
      timestamp: serverTimestamp(),
      author: auth.currentUser?.uid,
      active: true
    });
    
    (e.target as any).reset();
    alert("تم إرسال التنبيه بنجاح");
    logAudit('send_broadcast', { message, severity });
  };

  const handlePanic = () => {
    confirmAction("هل أنت متأكد من رغبتك في إيقاف جميع خوادم المنصة فوراً؟ سيتم قطع الاتصال عن جميع المستخدمين.", async () => {
      await update(ref(db, 'sys/system/settings'), { panic_mode: true, platform_status: 'down' });
      logAudit('panic_button_activated', { timestamp: Date.now() });
      alert("Panic Mode Activated. Platform offline.");
    });
  };

  const handleBanUser = (uid: string) => {
    confirmAction(`حظر المستخدم ${uid} بشكل نهائي وإيقاف الجلسات النشطة؟`, async () => {
      await update(ref(db, `sys/users/profiles/${uid}`), { 
        is_user_ban: "true", 
        ban_timestamp: serverTimestamp(),
        force_logout: true 
      });
      logAudit('ban_user', { targetUid: uid });
    });
  };

  // --- Views ---

  const SystemView = () => (
    <div className="space-y-6 animate-fade-in">
      {/* Real-time Health Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl relative overflow-hidden">
           <div className="absolute top-0 right-0 p-2 opacity-10"><Activity className="w-12 h-12" /></div>
           <span className="text-[10px] text-white/40 block font-bold mb-1 uppercase">استجابة API</span>
           <span className="text-lg font-black text-green-400">120ms</span>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
           <span className="text-[10px] text-white/40 block font-bold mb-1 uppercase">المستخدمين النشطين</span>
           <div className="flex items-center gap-2">
              <span className="text-lg font-black">1,402</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
           </div>
        </div>
      </div>

      {/* Persistence Controls */}
      <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5 space-y-4">
         <div className="flex justify-between items-center mb-2">
            <Settings className="w-4 h-4 text-white/20" />
            <h3 className="font-black text-sm text-white">التحكم بالنظام (Runtime)</h3>
         </div>
         
         <div className="flex items-center justify-between p-3 bg-black/20 rounded-2xl border border-white/5">
             <div className="flex gap-2">
                <button 
                  onClick={() => confirmAction("تغيير وضع الصيانة؟", () => toggleMaintenance('full'))} 
                  className={`${maintenanceConfig.active && maintenanceConfig.type === 'full' ? 'text-red-500' : 'text-gray-600'} transition-all active:scale-90`}
                >
                   {maintenanceConfig.active ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                </button>
             </div>
             <div className="text-right">
                <span className="block font-bold text-xs text-white">صيانة كاملة (Offline)</span>
                <p className="text-[9px] text-white/40 leading-tight">إغلاق المنصة بالكامل لعرض رسالة الصيانة فقط.</p>
             </div>
         </div>

         <div className="flex items-center justify-between p-3 bg-black/20 rounded-2xl border border-white/5">
             <div className="flex gap-2">
                <button 
                  onClick={() => confirmAction("تعطيل التسجيل؟", () => toggleMaintenance('registration'))}
                  className="text-gray-600"
                >
                   <ToggleLeft className="w-8 h-8" />
                </button>
             </div>
             <div className="text-right">
                <span className="block font-bold text-xs text-white">إيقاف التسجيل فقط</span>
                <p className="text-[9px] text-white/40 leading-tight">منع المستخدمين الجدد من إنشاء حسابات.</p>
             </div>
         </div>
      </div>

      {/* Advanced Broadcast */}
      <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
         <h3 className="font-black text-sm text-white text-right mb-4 flex items-center justify-end gap-2">
            بث رسالة فورية (Broadcaster)
            <Radio className="w-4 h-4 text-red-500" />
         </h3>
         <form onSubmit={sendBroadcast} className="space-y-3">
            <textarea 
              name="message"
              placeholder="اكتب نص التنبيه هنا..." 
              className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-right text-xs text-white focus:outline-none focus:border-primary/50 h-20 resize-none"
            />
            <div className="flex gap-2">
               <select name="severity" className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 text-right text-[10px] font-black text-white outline-none">
                  <option value="info">Info (Blue)</option>
                  <option value="warning">Warning (Yellow)</option>
                  <option value="critical">Critical (Red)</option>
               </select>
               <button type="submit" className="bg-primary text-black px-6 py-2 rounded-lg text-xs font-black hover:brightness-110 transition-all">
                  نشر الآن
               </button>
            </div>
         </form>
      </div>

      {/* Terminal with Filtering */}
      <div className="bg-black border border-white/10 rounded-2xl p-4 font-mono text-[9px] text-green-400/80 shadow-2xl relative">
        <div className="flex justify-between items-center mb-3 border-b border-white/5 pb-2">
           <div className="flex gap-2">
              <button onClick={() => setLogFilter('all')} className={`px-2 py-0.5 rounded ${logFilter === 'all' ? 'bg-white/10' : 'opacity-40'}`}>ALL</button>
              <button onClick={() => setLogFilter('error')} className={`px-2 py-0.5 rounded ${logFilter === 'error' ? 'bg-red-500/20 text-red-400' : 'opacity-40'}`}>ERR</button>
              <button onClick={() => setLogFilter('security')} className={`px-2 py-0.5 rounded ${logFilter === 'security' ? 'bg-blue-500/20 text-blue-400' : 'opacity-40'}`}>SEC</button>
           </div>
           <div className="flex items-center gap-2">
              <span className="text-white/20 text-[8px] font-black uppercase tracking-widest">System Logs</span>
              <button onClick={() => {
                const blob = new Blob([JSON.stringify(systemLogs, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a'); a.href = url; a.download = `logs_${Date.now()}.json`; a.click();
              }} className="text-white/20 hover:text-white transition-colors"><Download className="w-3 h-3" /></button>
           </div>
        </div>
        <div className="h-40 overflow-y-auto no-scrollbar space-y-1 dir-ltr">
           {systemLogs.filter(l => logFilter === 'all' || l.type === logFilter).map((log) => (
             <div key={log.id} className="flex gap-2">
                <span className="text-white/20">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                <span className={`${log.type === 'error' ? 'text-red-400' : log.type === 'security' ? 'text-blue-400' : 'text-green-400'}`}>
                   {log.message}
                </span>
             </div>
           ))}
           <div ref={logEndRef}></div>
        </div>
      </div>

      <button onClick={handlePanic} className="w-full bg-red-600/10 hover:bg-red-600/20 border border-red-600/30 p-4 rounded-2xl flex items-center justify-between transition-all group">
          <Power className="w-5 h-5 text-red-500 group-hover:scale-110 transition-transform" />
          <div className="text-right">
             <h4 className="text-xs font-black text-red-500">Panic Button</h4>
             <p className="text-[9px] text-red-400/60">إيقاف كلي وفوري للمنصة (الطوارئ القصوى)</p>
          </div>
      </button>
    </div>
  );

  const SecurityView = () => (
    <div className="space-y-6 animate-fade-in">
       {/* Security Score */}
       <div className="bg-gradient-to-br from-blue-900 to-black p-6 rounded-[2.5rem] border border-blue-500/20 relative overflow-hidden">
          <div className="absolute -left-10 -bottom-10 opacity-10"><Shield className="w-40 h-40" /></div>
          <div className="flex justify-between items-center relative z-10">
             <div className="text-left">
                <span className="text-[10px] font-black text-blue-400 uppercase">Protection Level</span>
                <h2 className="text-3xl font-black">98.2%</h2>
             </div>
             <ShieldCheck className="w-12 h-12 text-blue-500" />
          </div>
       </div>

       {/* User Management */}
       <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-5">
          <h3 className="font-black text-sm text-white text-right mb-4">إدارة الوصول (Identity Control)</h3>
          <div className="relative mb-4">
             <input 
               type="text" 
               placeholder="البحث بالـ UID أو البريد الإلكتروني..." 
               className="w-full bg-black/30 border border-white/10 rounded-xl py-3 px-4 pr-10 text-right text-xs text-white focus:outline-none focus:border-primary/50"
             />
             <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          </div>
          <div className="grid grid-cols-2 gap-2">
             <button onClick={() => confirmAction("إرسال رابط استعادة كلمة المرور؟", () => alert("Email Sent"))} className="bg-white/5 border border-white/10 p-3 rounded-xl flex flex-col items-center gap-2 hover:bg-white/10 transition-all">
                <Mail className="w-5 h-5 text-blue-400" />
                <span className="text-[9px] font-black uppercase">Email Reset</span>
             </button>
             <button onClick={() => handleBanUser('target_uid')} className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl flex flex-col items-center gap-2 hover:bg-red-500/20 transition-all group">
                <UserX className="w-5 h-5 text-red-500 group-hover:scale-110 transition-transform" />
                <span className="text-[9px] font-black uppercase text-red-500">Global Ban</span>
             </button>
          </div>
       </div>

       {/* Audit Trail */}
       <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-5">
          <div className="flex justify-between items-center mb-4">
             <button className="text-[10px] text-primary font-bold">View All</button>
             <h3 className="font-black text-sm text-white flex items-center gap-2">
                سجل التدقيق (Audit Trail)
                <History className="w-4 h-4 text-white/40" />
             </h3>
          </div>
          <div className="space-y-3">
             {[1, 2, 3].map(i => (
                <div key={i} className="p-3 bg-black/20 rounded-2xl border border-white/5 flex flex-col gap-1 text-right">
                   <div className="flex justify-between items-center">
                      <span className="text-[8px] text-white/30 font-mono">12:44:02 - 12/02</span>
                      <span className="text-[9px] font-black text-blue-400">ADMIN_LOGIN</span>
                   </div>
                   <p className="text-[10px] text-white/70">المسؤول ADM-992 قام بتسجيل الدخول من IP: 192.168.1.1</p>
                </div>
             ))}
          </div>
       </div>
    </div>
  );

  const FinancialView = () => (
    <div className="space-y-6 animate-fade-in">
       {/* Comparative Revenue */}
       <div className="bg-gradient-to-r from-emerald-600 to-teal-800 p-6 rounded-[2.5rem] relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
          <div className="relative z-10 text-right">
             <div className="flex items-center justify-end gap-2 mb-1">
                <span className="text-[10px] text-white/60 font-black">إجمالي الإيرادات (الشهر الحالي)</span>
                <TrendingUp className="w-3 h-3 text-white/60" />
             </div>
             <h2 className="text-4xl font-black text-white">$52,840.00</h2>
             <div className="mt-4 flex items-center justify-end gap-3">
                <div className="bg-white/10 px-3 py-1 rounded-full backdrop-blur-md">
                   <span className="text-[9px] font-black text-emerald-300">+12.4% vs Last Month</span>
                </div>
             </div>
          </div>
       </div>

       {/* KPIs */}
       <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/5 border border-white/10 p-5 rounded-3xl text-right relative group hover:border-primary/30 transition-all">
             <div className="mb-3 text-primary"><Users className="w-5 h-5" /></div>
             <span className="block text-2xl font-black text-white">420</span>
             <span className="text-[9px] text-white/40 font-black uppercase">متوسط الربح/معلم</span>
          </div>
          <div className="bg-white/5 border border-white/10 p-5 rounded-3xl text-right relative group hover:border-primary/30 transition-all">
             <div className="mb-3 text-blue-400"><CreditCard className="w-5 h-5" /></div>
             <span className="block text-2xl font-black text-white">12.5%</span>
             <span className="text-[9px] text-white/40 font-black uppercase">نسبة العمولات</span>
          </div>
       </div>

       {/* Data Visualization Mock */}
       <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-6 h-48 flex flex-col justify-end gap-2 relative">
          <div className="absolute top-6 right-6 flex flex-col items-end">
             <h4 className="text-xs font-black">نمو الإيرادات</h4>
             <p className="text-[8px] text-white/30 font-bold uppercase">Weekly Trend Analysis</p>
          </div>
          <div className="flex items-end justify-between h-20 gap-2">
             {[40, 60, 35, 90, 55, 75, 85].map((h, i) => (
                <div key={i} className="flex-1 bg-primary/20 rounded-t-lg relative group hover:bg-primary/40 transition-all" style={{ height: `${h}%` }}>
                   <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-[8px] font-bold text-primary transition-opacity">${h}k</div>
                </div>
             ))}
          </div>
          <div className="flex justify-between px-1">
             {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="text-[8px] text-white/20 font-black">{d}</span>)}
          </div>
       </div>
    </div>
  );

  const DatabaseView = () => (
    <div className="space-y-6 animate-fade-in">
       {/* DB Health */}
       <div className="bg-white/5 border border-white/10 p-6 rounded-[2.5rem] space-y-4">
          <div className="flex justify-between items-center">
             <div className="bg-blue-500/20 p-2 rounded-xl text-blue-400"><Database className="w-5 h-5" /></div>
             <div className="text-right">
                <h3 className="text-sm font-black">تحليل التخزين (Storage Analytics)</h3>
                <p className="text-[9px] text-white/30 font-mono">Bucket: platform-root-v3</p>
             </div>
          </div>
          
          <div className="space-y-3">
             {[
               { label: 'سجلات المستخدمين', val: 12040, size: '450MB', color: 'bg-blue-500' },
               { label: 'محتوى المواد والدروس', val: 8293, size: '2.4GB', color: 'bg-primary' },
               { label: 'الملفات والمرفقات', val: 15402, size: '12.8GB', color: 'bg-purple-500' }
             ].map((item, i) => (
                <div key={i} className="space-y-1.5">
                   <div className="flex justify-between text-[10px] font-black">
                      <span className="text-white/40">{item.size} • {item.val.toLocaleString()} nodes</span>
                      <span>{item.label}</span>
                   </div>
                   <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color}`} style={{ width: i === 0 ? '20%' : i === 1 ? '40%' : '70%' }}></div>
                   </div>
                </div>
             ))}
          </div>
       </div>

       {/* Maintenance Actions */}
       <div className="grid grid-cols-1 gap-3">
          <button onClick={() => confirmAction("بدء عملية النسخ الاحتياطي الكامل؟", () => alert("Backup Started"))} className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-all group">
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-[9px] text-green-500 font-black">Ready</span>
             </div>
             <div className="text-right">
                <span className="block text-xs font-black text-white group-hover:text-primary transition-colors">Full System Backup</span>
                <span className="text-[9px] text-white/40">تصدير كافة البيانات بصيغة JSON + Media</span>
             </div>
          </button>

          <button onClick={() => confirmAction("بدء مزامنة الفهارس؟ قد يؤثر على سرعة الاستعلامات.", () => alert("Indexing..."))} className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-all">
             <RefreshCw className="w-5 h-5 text-blue-400 group-hover:rotate-180 transition-transform duration-700" />
             <div className="text-right">
                <span className="block text-xs font-black text-white">Re-index Databases</span>
                <span className="text-[9px] text-white/40">تحسين سرعة البحث وفهرسة num_hub</span>
             </div>
          </button>

          <button onClick={() => confirmAction("استعادة النظام من نسخة سابقة؟ هذا الإجراء سيقوم بمسح البيانات الحالية!", () => alert("Restoring..."))} className="w-full bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center justify-between hover:bg-red-500/20 transition-all">
             <AlertTriangle className="w-5 h-5 text-red-500" />
             <div className="text-right">
                <span className="block text-xs font-black text-red-500">System Restore</span>
                <span className="text-[9px] text-red-400/60">استرجاع بيانات المنصة من نقطة زمنية سابقة</span>
             </div>
          </button>
       </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto pb-24 bg-[#0a0a0a] min-h-screen animate-fade-in text-white overflow-y-auto no-scrollbar relative">
      {/* Verification Overlay */}
      {isVerifying.active && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-xl bg-black/80 animate-fade-in">
           <div className="bg-[#111] border border-white/10 rounded-[2.5rem] p-8 w-full max-w-sm text-center shadow-2xl space-y-6">
              <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto">
                 <ShieldAlert className="w-8 h-8 animate-pulse" />
              </div>
              <div>
                 <h3 className="text-lg font-black text-white mb-2">تأكيد الإجراء الخطير</h3>
                 <p className="text-xs text-white/50 leading-relaxed">{isVerifying.message}</p>
              </div>
              <div className="space-y-3">
                 <label className="block text-[10px] font-black text-white/30 uppercase tracking-widest">Verify Owner Password</label>
                 <input 
                   type="password"
                   value={verificationInput}
                   onChange={e => setVerificationInput(e.target.value)}
                   className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 text-center font-black tracking-widest outline-none focus:border-primary/50"
                   placeholder="••••••••"
                 />
              </div>
              <div className="flex gap-3">
                 <button onClick={() => setIsVerifying({ active: false, action: () => {}, message: '' })} className="flex-1 py-4 rounded-2xl bg-white/5 font-black text-xs text-white/40 hover:bg-white/10 transition-all">إلغاء</button>
                 <button onClick={handleVerify} className="flex-1 py-4 rounded-2xl bg-red-600 font-black text-xs text-white shadow-lg shadow-red-600/20 active:scale-95 transition-all">تأكيد التنفيذ</button>
              </div>
           </div>
        </div>
      )}

      {/* Header */}
      <div className="p-6 bg-black border-b border-white/10 sticky top-0 z-20 backdrop-blur-md">
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            <button onClick={onBack} className="p-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <ArrowRight className="w-5 h-5" />
            </button>
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); window.location.reload(); }}
              className="p-2.5 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all active:scale-95 border border-red-500/20"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-black text-primary flex items-center justify-end gap-2 tracking-tight">
              Platform Root
              <ShieldCheck className="w-6 h-6 text-primary" />
            </h1>
            <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.3em]">Owner Control Plane</p>
          </div>
        </div>

        {/* Dynamic Nav */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 flex-row-reverse">
          {[
            { id: 'system', label: 'النظام', icon: <Terminal className="w-4 h-4" /> },
            { id: 'security', label: 'الأمان', icon: <Lock className="w-4 h-4" /> },
            { id: 'financial', label: 'المالية', icon: <DollarSign className="w-4 h-4" /> },
            { id: 'database', label: 'البيانات', icon: <Database className="w-4 h-4" /> },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-5 py-2.5 rounded-xl text-[11px] font-black flex items-center gap-2 border transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-primary text-black border-primary shadow-lg shadow-primary/20' : 'bg-white/5 border-white/10 text-white/40'}`}
            >
              {tab.label}
              {tab.icon}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
         {activeTab === 'system' && <SystemView />}
         {activeTab === 'security' && <SecurityView />}
         {activeTab === 'financial' && <FinancialView />}
         {activeTab === 'database' && <DatabaseView />}
      </div>
    </div>
  );
};

export default OwnerDashboard;