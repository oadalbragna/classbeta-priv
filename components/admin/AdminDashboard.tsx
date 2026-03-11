import React, { useState, lazy, Suspense } from 'react';
import { 
  ShieldCheck, Users, BarChart3, AlertTriangle, Settings, Search, 
  Layout, Layers, ArrowLeft, Loader2
} from 'lucide-react';

// Lazy load views for better performance
const OverviewView = lazy(() => import('./admin-dashboard/views/OverviewView'));
const UsersView = lazy(() => import('./admin-dashboard/views/UsersView'));
const ClassesView = lazy(() => import('./admin-dashboard/views/ClassesView'));
const ReportsView = lazy(() => import('./admin-dashboard/views/ReportsView'));

interface AdminDashboardProps {
  onNavigate?: (page: string) => void;
  onBack?: () => void;
  userData?: any;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate, onBack, userData }) => {
  const [activeSection, setActiveSection] = useState<'overview' | 'users' | 'classes' | 'reports'>('overview');
  
  const BRAND = {
    LOGO_ONLY: "https://i.ibb.co/DgMWQLgj/Picsart-26-02-03-01-54-33-647.png"
  };

  const renderActiveView = () => {
    switch (activeSection) {
      case 'overview': return <OverviewView onNavigate={onNavigate || (() => {})} userData={userData} />;
      case 'users': return <UsersView userData={userData} />;
      case 'classes': return <ClassesView onNavigate={onNavigate || (() => {})} />;
      case 'reports': return <ReportsView userData={userData} />;
      default: return <OverviewView onNavigate={onNavigate || (() => {})} userData={userData} />;
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-surface dark:bg-gray-950 min-h-screen pb-24 relative overflow-y-auto no-scrollbar">
      <div className="bg-gray-900 dark:bg-black text-white p-6 pt-10 rounded-b-[3rem] shadow-2xl sticky top-0 z-40 overflow-hidden border-b border-white/5">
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
         <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary opacity-20" /></div>}>
            {renderActiveView()}
         </Suspense>
      </div>
    </div>
  );
};

export default AdminDashboard;