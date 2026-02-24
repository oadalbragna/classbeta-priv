import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, Database, Server, Settings, Users, 
  DollarSign, Terminal, ArrowRight,
  Cpu, HardDrive, Lock, ShieldCheck, Activity,
  Save, RefreshCw, AlertCircle, TrendingUp, CreditCard,
  ToggleLeft, ToggleRight, Radio, Search, MessageSquare, Power, LogOut
} from 'lucide-react';

interface OwnerDashboardProps {
  onBack: () => void;
  onNavigate?: (page: string) => void;
}

const OwnerDashboard: React.FC<OwnerDashboardProps> = ({ onBack, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'system' | 'security' | 'financial' | 'database'>('system');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    "> [Core] initializing platform v3.0.0...",
    "> [Auth] root access granted to device ID: 4421-SX",
    "> [DB] 12 pending student registrations cleared.",
  ]);
  
  const logEndRef = useRef<HTMLDivElement>(null);

  // Simulate Live Logs
  useEffect(() => {
    const interval = setInterval(() => {
      const newLogs = [
        "> [API] GET /api/v1/users - 200 OK",
        "> [System] CPU Load: 24%",
        "> [DB] Backup verified successfully.",
        "> [Sec] Blocked suspicious IP: 192.168.x.x",
        "> [Pay] Transaction verified: #TX99283",
        "> [Sync] Cloud nodes synchronized."
      ];
      const randomLog = newLogs[Math.floor(Math.random() * newLogs.length)];
      setLogs(prev => [...prev.slice(-8), randomLog]); // Keep last 9 logs
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // --- Views ---

  const SystemView = () => (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
           <div className="mb-2 text-green-500"><Server className="w-5 h-5" /></div>
           <span className="text-[10px] text-white/40 block font-bold mb-1">حالة السيرفر</span>
           <span className="text-lg font-black">مستقر</span>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
           <div className="mb-2 text-blue-500"><Cpu className="w-5 h-5" /></div>
           <span className="text-[10px] text-white/40 block font-bold mb-1">استهلاك المعالج</span>
           <span className="text-lg font-black">24%</span>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
           <div className="mb-2 text-purple-500"><HardDrive className="w-5 h-5" /></div>
           <span className="text-[10px] text-white/40 block font-bold mb-1">الذاكرة</span>
           <span className="text-lg font-black">1.2GB</span>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
           <div className="mb-2 text-orange-500"><Activity className="w-5 h-5" /></div>
           <span className="text-[10px] text-white/40 block font-bold mb-1">وقت التشغيل</span>
           <span className="text-lg font-black">15d 4h</span>
        </div>
      </div>

      {/* Global Controls */}
      <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5 space-y-4">
         <h3 className="font-black text-sm text-white text-right mb-2">التحكم بالنظام Global Controls</h3>
         
         <button 
           onClick={() => onNavigate && onNavigate('system-settings')}
           className="w-full bg-primary/10 hover:bg-primary/20 border border-primary/20 p-4 rounded-2xl flex items-center justify-between transition-all group"
         >
             <Settings className="w-5 h-5 text-primary group-hover:rotate-90 transition-transform" />
             <div className="text-right">
                <span className="block font-bold text-xs text-primary">إعدادات الهوية والنظام</span>
                <span className="text-[9px] text-primary/60">تغيير اسم التطبيق، الشعار، ووضع الصيانة</span>
             </div>
         </button>

         <div className="flex items-center justify-between p-2 hover:bg-white/5 rounded-xl transition-colors">
             <button onClick={() => setMaintenanceMode(!maintenanceMode)} className={`${maintenanceMode ? 'text-red-500' : 'text-gray-500'} transition-colors`}>
                {maintenanceMode ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
             </button>
             <div className="text-right">
                <span className="block font-bold text-xs text-white">وضع الصيانة (Maintenance)</span>
                <span className="text-[9px] text-white/40">إيقاف الموقع لجميع المستخدمين</span>
             </div>
         </div>

         <div className="flex items-center justify-between p-2 hover:bg-white/5 rounded-xl transition-colors">
             <button className="text-green-500">
                <ToggleRight className="w-8 h-8" />
             </button>
             <div className="text-right">
                <span className="block font-bold text-xs text-white">تسجيل المستخدمين الجدد</span>
                <span className="text-[9px] text-white/40">السماح بإنشاء حسابات جديدة</span>
             </div>
         </div>
      </div>

      {/* Broadcast Alert */}
      <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
         <h3 className="font-black text-sm text-white text-right mb-3 flex items-center justify-end gap-2">
            إرسال تنبيه عام
            <Radio className="w-4 h-4 text-red-500 animate-pulse" />
         </h3>
         <div className="flex gap-2">
            <button className="bg-red-500 hover:bg-red-600 text-white p-3 rounded-xl transition-colors">
               <MessageSquare className="w-5 h-5" />
            </button>
            <input 
              type="text" 
              placeholder="اكتب رسالة لتظهر لجميع المستخدمين..." 
              className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 text-right text-xs text-white focus:outline-none focus:border-red-500/50"
            />
         </div>
      </div>

      {/* Terminal */}
      <div className="bg-black border border-white/10 rounded-2xl p-4 font-mono text-[9px] text-green-400/80 h-40 overflow-y-auto no-scrollbar shadow-inner relative">
        <div className="absolute top-2 right-2 text-white/20 text-[8px] font-black uppercase">Terminal v1.0</div>
        <div className="flex flex-col gap-1 dir-ltr">
           {logs.map((log, i) => (
             <p key={i} className="truncate">{log}</p>
           ))}
           <div ref={logEndRef}></div>
        </div>
      </div>

      {/* Emergency */}
      <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between">
          <button className="bg-red-600 px-4 py-2 rounded-lg text-[10px] font-black hover:bg-red-700 transition-colors flex items-center gap-2">
             <Power className="w-4 h-4" />
             إغلاق كلي
          </button>
          <div className="text-right">
             <h4 className="text-xs font-black text-red-500">وضع الطوارئ (Panic)</h4>
             <p className="text-[9px] text-red-400/60">إيقاف كافة خوادم المنصة فوراً</p>
          </div>
      </div>
    </div>
  );

  const SecurityView = () => (
    <div className="space-y-6 animate-fade-in">
       {/* Security Status */}
       <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-2xl flex items-center justify-between">
          <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center text-green-500">
             <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="text-right">
             <h3 className="font-bold text-sm text-green-400">النظام آمن</h3>
             <p className="text-[10px] text-green-400/60">آخر فحص: منذ 5 دقائق</p>
          </div>
       </div>

       {/* User Lookup */}
       <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
          <h3 className="font-black text-sm text-white text-right mb-3">بحث وتحكم في المستخدمين</h3>
          <div className="relative mb-4">
             <input 
               type="text" 
               placeholder="بحث بـ ID أو البريد الإلكتروني..." 
               className="w-full bg-black/30 border border-white/10 rounded-xl py-3 px-4 pr-10 text-right text-xs text-white focus:outline-none focus:border-primary/50"
             />
             <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          </div>
          <div className="flex gap-2">
             <button className="flex-1 bg-red-500/10 border border-red-500/30 text-red-500 py-2 rounded-lg text-[10px] font-bold hover:bg-red-500/20 transition-colors">
                حظر المستخدم
             </button>
             <button className="flex-1 bg-blue-500/10 border border-blue-500/30 text-blue-500 py-2 rounded-lg text-[10px] font-bold hover:bg-blue-500/20 transition-colors">
                إعادة تعيين كلمة المرور
             </button>
          </div>
       </div>

       {/* Admins List */}
       <div className="bg-white/5 border border-white/10 rounded-[2rem] p-6">
          <div className="flex justify-between items-center mb-4">
             <button className="text-[10px] text-primary font-bold hover:underline">+ إضافة</button>
             <h3 className="font-black text-sm text-white">المسؤولين (Admins)</h3>
          </div>
          <div className="space-y-3">
             {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center justify-between p-3 bg-black/20 rounded-xl border border-white/5">
                   <div className="flex gap-2">
                      <button className="text-red-400 hover:text-red-500 font-bold text-[10px]">تجميد</button>
                      <button className="text-white/40"><Settings className="w-4 h-4" /></button>
                   </div>
                   <div className="text-right">
                      <p className="text-xs font-bold text-white">مسؤول النظام {i}</p>
                      <p className="text-[9px] text-white/30">ID: ADM-{990+i}</p>
                   </div>
                </div>
             ))}
          </div>
       </div>

       {/* Audit Log */}
       <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
          <h3 className="font-black text-sm text-white text-right mb-4">سجل العمليات المشبوهة</h3>
          <div className="space-y-2">
             <div className="flex justify-between items-center text-[10px] text-white/60 p-2 hover:bg-white/5 rounded-lg">
                <span className="text-red-400 font-bold">Failed Login</span>
                <span>IP: 45.22.19.12</span>
             </div>
             <div className="flex justify-between items-center text-[10px] text-white/60 p-2 hover:bg-white/5 rounded-lg">
                <span className="text-orange-400 font-bold">High Traffic</span>
                <span>API Gateway</span>
             </div>
          </div>
       </div>
    </div>
  );

  const FinancialView = () => (
    <div className="space-y-6 animate-fade-in">
       {/* Total Revenue */}
       <div className="bg-gradient-to-r from-yellow-600 to-yellow-800 p-6 rounded-[2.5rem] relative overflow-hidden shadow-lg">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
          <div className="relative z-10 text-right">
             <p className="text-[10px] text-white/70 font-black uppercase tracking-widest mb-1">صافي الأرباح</p>
             <h2 className="text-4xl font-black text-white mb-2">$45,200</h2>
             <div className="flex items-center justify-end gap-1 text-xs text-white/90 font-bold">
                <span>+8% هذا الشهر</span>
                <TrendingUp className="w-4 h-4" />
             </div>
          </div>
       </div>

       {/* Quick Stats */}
       <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl text-right">
             <DollarSign className="w-5 h-5 text-green-400 mb-2 ml-auto" />
             <span className="block text-2xl font-bold text-white">1,205</span>
             <span className="text-[10px] text-white/40 font-bold">اشتراك نشط</span>
          </div>
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl text-right">
             <CreditCard className="w-5 h-5 text-blue-400 mb-2 ml-auto" />
             <span className="block text-2xl font-bold text-white">$12k</span>
             <span className="text-[10px] text-white/40 font-bold">عمولات المعلمين</span>
          </div>
       </div>

       {/* Transactions List */}
       <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
          <h3 className="font-black text-sm text-white text-right mb-4">آخر العمليات</h3>
          <div className="space-y-3">
             {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center justify-between p-3 border-b border-white/5 last:border-0">
                   <span className="text-green-400 font-mono text-xs font-bold">+$40.00</span>
                   <div className="text-right">
                      <p className="text-xs font-bold text-white">اشتراك طالب جديد</p>
                      <p className="text-[9px] text-white/30">منذ {i * 10} دقائق</p>
                   </div>
                </div>
             ))}
          </div>
       </div>
    </div>
  );

  const DatabaseView = () => (
    <div className="space-y-6 animate-fade-in">
       {/* DB Status */}
       <div className="bg-blue-500/10 border border-blue-500/20 p-5 rounded-[2rem] text-right">
          <div className="flex justify-between items-start mb-4">
             <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-400">
                <Database className="w-6 h-6" />
             </div>
             <div>
                <h3 className="font-bold text-white">Firebase RTDB</h3>
                <p className="text-[10px] text-white/50 font-mono">us-central1</p>
             </div>
          </div>
          <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden mb-1">
             <div className="h-full bg-blue-500 w-[45%]"></div>
          </div>
          <p className="text-[10px] text-white/40">45% Storage Used (4.5GB / 10GB)</p>
       </div>

       {/* Actions */}
       <div className="space-y-3">
          <button className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors group">
             <Save className="w-5 h-5 text-gray-400 group-hover:text-white" />
             <div className="text-right">
                <span className="block text-xs font-bold text-white">نسخة احتياطية يدوية</span>
                <span className="text-[9px] text-white/40">آخر نسخة: اليوم 04:00 ص</span>
             </div>
          </button>
          
          <button className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors group">
             <RefreshCw className="w-5 h-5 text-gray-400 group-hover:text-white" />
             <div className="text-right">
                <span className="block text-xs font-bold text-white">مزامنة البيانات</span>
                <span className="text-[9px] text-white/40">تحديث الكاش والفهارس</span>
             </div>
          </button>

          <button className="w-full bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center justify-between hover:bg-red-500/20 transition-colors group">
             <AlertCircle className="w-5 h-5 text-red-400" />
             <div className="text-right">
                <span className="block text-xs font-bold text-red-400">إفراغ الكاش (Clear Cache)</span>
                <span className="text-[9px] text-red-400/60">إجراء خطير - يؤثر على الأداء</span>
             </div>
          </button>
       </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto pb-24 bg-gray-900 min-h-screen animate-fade-in text-white overflow-y-auto no-scrollbar">
      {/* Header */}
      <div className="p-6 bg-black/40 border-b border-white/10 sticky top-0 z-20 backdrop-blur-md">
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            <button onClick={onBack} className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <ArrowRight className="w-5 h-5" />
            </button>
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); window.location.reload(); }}
              className="p-2 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all active:scale-95 border border-red-500/20"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-black text-primary flex items-center justify-end gap-2">
              لوحة المالك (Owner)
              <ShieldAlert className="w-6 h-6" />
            </h1>
            <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Platform Root Access</p>
          </div>
        </div>

        {/* Top Nav */}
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
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-primary text-black border-primary' : 'bg-white/5 border-white/10 text-white/60'}`}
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