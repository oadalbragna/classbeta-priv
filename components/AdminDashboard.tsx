import React, { useState } from 'react';
import { 
  ShieldCheck, Users, BarChart3, AlertTriangle, Settings, Search, 
  MoreVertical, CheckCircle, XCircle, TrendingUp, DollarSign, 
  Activity, ArrowRight, Ban, Unlock, Trash2, FileText, Filter, Layout,
  MessageSquare, UserX, ToggleLeft, ToggleRight, GraduationCap, School, 
  Building2, BookOpen, Plus, ChevronRight, Layers, Calculator, ShieldAlert,
  UserCheck, ArrowLeft
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate?: (page: string) => void;
  onBack?: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate, onBack }) => {
  const [activeSection, setActiveSection] = useState<'overview' | 'users' | 'classes' | 'reports' | 'settings'>('overview');
  
  const BRAND = {
    LOGO_ONLY: "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png"
  };

  const usersMock = [
    { id: 1, name: "مبارك عزوز", role: "طالب", status: "active", email: "m@edu.com" },
    { id: 2, name: "أحمد عزوز", role: "معلم", status: "active", email: "a@edu.com" },
    { id: 3, name: "د. محمد عبيد", role: "معلم", status: "blocked", email: "mo@edu.com" },
    { id: 4, name: "تونا", role: "طالب", status: "active", email: "t@edu.com" },
  ];

  const OverviewView = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-2 gap-4">
        {[
          { title: "إجمالي الطلاب", value: "15,234", icon: <Users className="w-6 h-6 text-primary" />, color: "bg-primary/5" },
          { title: "الفصول النشطة", value: "86", icon: <Layers className="w-6 h-6 text-secondary" />, color: "bg-secondary/5" },
          { title: "بلاغات", value: "23", icon: <AlertTriangle className="w-6 h-6 text-orange-500" />, color: "bg-orange-50" },
          { title: "المتصلين", value: "1,205", icon: <Activity className="w-6 h-6 text-blue-500" />, color: "bg-blue-50" },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white p-5 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col items-start">
             <div className={`p-3 rounded-2xl mb-4 ${stat.color}`}>{stat.icon}</div>
             <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">{stat.title}</span>
             <span className="text-2xl font-black text-gray-800">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="bg-white p-5 rounded-[2rem] border border-gray-100 shadow-sm">
         <h3 className="font-black text-gray-800 text-sm mb-4 text-left">إدارة المؤسسات التعليمية</h3>
         <button 
           onClick={() => onNavigate && onNavigate('add-university')}
           className="w-full py-4 bg-primary/10 text-primary rounded-2xl font-black text-xs flex items-center justify-center gap-3 hover:bg-primary hover:text-white transition-all border border-primary/20"
         >
            <Building2 className="w-4 h-4" />
            <span>إضافة جامعة جديدة للنظام</span>
         </button>
      </div>

      <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white relative overflow-hidden shadow-xl">
         <h3 className="font-black text-sm mb-4 relative z-10">توزيع المستخدمين</h3>
         <div className="space-y-3 relative z-10">
            <div className="flex justify-between items-center">
               <span className="text-[10px] font-bold text-white/60">طلاب مدارس</span>
               <span className="text-[10px] font-black text-primary">85%</span>
            </div>
            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
               <div className="h-full bg-primary w-[85%]"></div>
            </div>
         </div>
         <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl"></div>
      </div>
    </div>
  );

  const UsersView = () => (
    <div className="space-y-4 animate-fade-in">
       <div className="flex gap-2">
          <div className="flex-1 relative">
             <input type="text" placeholder="بحث عن مستخدم..." className="w-full bg-white border border-gray-100 p-3 rounded-xl pl-10 text-left text-xs font-bold outline-none focus:border-primary shadow-sm" />
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
          </div>
          <button className="bg-white p-3 rounded-xl border border-gray-100 text-gray-400 shadow-sm"><Filter className="w-5 h-5" /></button>
       </div>

       <div className="space-y-3">
          {usersMock.map(user => (
             <div key={user.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between group transition-all hover:border-primary/20">
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center overflow-hidden border border-gray-100 shrink-0">
                   <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} className="w-full h-full object-cover" alt="avatar" />
                </div>
                
                <div className="text-left flex-1 px-4">
                   <div className="flex items-center justify-start gap-2">
                      <h4 className="font-black text-gray-800 text-sm">{user.name}</h4>
                      {user.status === 'blocked' && <span className="bg-red-100 text-red-600 text-[8px] font-black px-1.5 rounded">محظور</span>}
                   </div>
                   <p className="text-[9px] text-gray-400 font-bold">{user.email} • {user.role}</p>
                </div>

                <div className="flex gap-2">
                   <button className={`p-2 rounded-lg transition-colors ${user.status === 'blocked' ? 'bg-green-50 text-green-500' : 'bg-red-50 text-red-500'}`}>
                      {user.status === 'blocked' ? <Unlock className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                   </button>
                   <button className="p-2 bg-gray-50 rounded-lg text-gray-400 hover:text-gray-700"><Settings className="w-4 h-4" /></button>
                </div>
             </div>
          ))}
       </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-surface min-h-screen pb-24 relative overflow-y-auto no-scrollbar">
      <div className="bg-gray-900 text-white p-6 pt-10 rounded-b-[3rem] shadow-2xl sticky top-0 z-40 overflow-hidden">
         <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <img src={BRAND.LOGO_ONLY} className="w-64 -ml-20 -mt-10 rotate-12" alt="bg" />
         </div>
         
         <div className="flex justify-between items-center mb-8 relative z-10">
            <div className="text-left">
               <h1 className="text-xl font-black tracking-tight">إدارة ClassEdu</h1>
               <div className="flex items-center justify-start gap-1.5 mt-1">
                  <div className="w-1.5 h-1.5 bg-secondary rounded-full animate-pulse"></div>
                  <p className="text-[9px] text-white/40 font-black uppercase tracking-[0.2em]">System Admin Dashboard</p>
               </div>
            </div>
            {onBack && (
               <button onClick={onBack} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
                  <ArrowLeft className="w-5 h-5" />
               </button>
            )}
         </div>

         <div className="flex bg-white/5 p-1 rounded-2xl backdrop-blur-xl border border-white/5 overflow-x-auto no-scrollbar relative z-10">
            {[
              { id: 'overview', label: 'الرئيسية', icon: <Layout className="w-4 h-4" /> },
              { id: 'users', label: 'المستخدمين', icon: <Users className="w-4 h-4" /> },
              { id: 'classes', label: 'الفصول', icon: <Layers className="w-4 h-4" /> },
              { id: 'reports', label: 'البلاغات', icon: <AlertTriangle className="w-4 h-4" /> },
            ].map((tab) => (
              <button 
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black transition-all flex flex-col items-center gap-1.5 min-w-[70px] ${activeSection === tab.id ? 'bg-primary text-white shadow-xl scale-[1.02]' : 'text-white/50 hover:bg-white/5'}`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
         </div>
      </div>

      <div className="p-4 pt-6">
         {activeSection === 'overview' && <OverviewView />}
         {activeSection === 'users' && <UsersView />}
         {activeSection === 'classes' && <div className="text-center py-10 text-gray-400 font-bold">جاري تحميل هيكل الفصول...</div>}
         {activeSection === 'reports' && (
            <div className="space-y-3 animate-fade-in">
               {[1, 2].map(i => (
                  <div key={i} className="bg-white p-4 rounded-2xl border-l-4 border-l-red-500 shadow-sm border border-gray-100">
                     <div className="flex justify-between items-center mb-2">
                        <span className="bg-red-50 text-red-600 text-[8px] font-black px-2 py-0.5 rounded">بلاغ محتوى</span>
                        <span className="text-[9px] text-gray-400 font-bold">منذ ساعة</span>
                     </div>
                     <p className="text-xs font-bold text-gray-800 text-left">إساءة في تعليق من المستخدم: أحمد علي</p>
                     <div className="mt-3 flex justify-start gap-2">
                        <button className="text-[10px] font-black text-red-500 hover:text-red-700">اتخاذ إجراء</button>
                        <button className="text-[10px] font-black text-gray-400 hover:text-gray-600">تجاهل</button>
                     </div>
                  </div>
               ))}
            </div>
         )}
      </div>
    </div>
  );
};

export default AdminDashboard;