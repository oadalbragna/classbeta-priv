import React, { useState, useEffect } from 'react';
import { Users, Layers, AlertTriangle, Activity, Building2, BookOpen } from 'lucide-react';
import { db, ref, onValue } from '../../../../firebase';

interface OverviewViewProps {
  onNavigate: (page: string) => void;
  userData?: any;
}

const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate, userData }) => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeClasses: 0,
    reports: 0,
    onlineUsers: 0
  });
  const [loading, setLoading] = useState(true);

  const isAdminOwner = userData?.account_type === 'owner' || userData?.admin_role === 'owner';

  useEffect(() => {
    const usersRef = ref(db, 'sys/users/profiles');
    const levelsRef = ref(db, 'edu/sch/levels');
    const reportsRef = ref(db, 'sys/system/reports');
    const onlineRef = ref(db, 'sys/system/presence');

    const unsubs = [
      onValue(usersRef, (snap: any) => {
        setStats(prev => ({ ...prev, totalStudents: snap.exists() ? Object.keys(snap.val()).length : 0 }));
      }),
      onValue(levelsRef, (snap: any) => {
        setStats(prev => ({ ...prev, activeClasses: snap.exists() ? Object.keys(snap.val()).length : 0 }));
      }),
      onValue(reportsRef, (snap: any) => {
        const reportsData = snap.val();
        const activeReports = reportsData ? Object.values(reportsData).filter((r: any) => r.status !== 'resolved').length : 0;
        setStats(prev => ({ ...prev, reports: activeReports }));
      }),
      onValue(onlineRef, (snap: any) => {
        setStats(prev => ({ ...prev, onlineUsers: snap.exists() ? Object.keys(snap.val()).length : 0 }));
      })
    ];

    setLoading(false);
    return () => unsubs.forEach(unsub => unsub());
  }, []);

  const statCards = [
    { title: "إجمالي الطلاب", value: stats.totalStudents, icon: <Users className="w-6 h-6 text-primary" />, color: "bg-primary/5" },
    { title: "الفصول النشطة", value: stats.activeClasses, icon: <Layers className="w-6 h-6 text-secondary" />, color: "bg-secondary/5" },
    { title: "بلاغات نشطة", value: stats.reports, icon: <AlertTriangle className="w-6 h-6 text-orange-500" />, color: "bg-orange-50" },
    { title: "المتصلين الآن", value: stats.onlineUsers, icon: <Activity className="w-6 h-6 text-blue-500" />, color: "bg-blue-50" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-2 gap-4">
        {statCards.map((stat, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-start">
             <div className={`p-3 rounded-2xl mb-4 ${stat.color}`}>{stat.icon}</div>
             <span className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">{stat.title}</span>
             <span className="text-2xl font-black text-gray-800 dark:text-white">
               {loading ? "..." : stat.value.toLocaleString()}
             </span>
          </div>
        ))}
      </div>

      {isAdminOwner && (
        <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm">
           <h3 className="font-black text-gray-800 dark:text-white text-sm mb-4 text-left">إدارة المؤسسات التعليمية</h3>
           <button 
             onClick={() => onNavigate('add-university')}
             className="w-full py-4 bg-primary/10 text-primary rounded-2xl font-black text-xs flex items-center justify-center gap-3 hover:bg-primary hover:text-white transition-all border border-primary/20"
           >
              <Building2 className="w-4 h-4" />
              <span>إضافة جامعة جديدة للنظام</span>
           </button>
        </div>
      )}

      <div className="bg-gray-900 dark:bg-black rounded-[2.5rem] p-6 text-white relative overflow-hidden shadow-xl border border-white/5">
         <h3 className="font-black text-sm mb-4 relative z-10">تحليل المنصة</h3>
         <div className="space-y-5 relative z-10">
            {[
              { label: 'طلاب مدارس', value: 85, color: 'bg-primary' },
              { label: 'طلاب جامعات', value: 15, color: 'bg-secondary' }
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-1">
                   <span className="text-[10px] font-bold text-white/60">{item.label}</span>
                   <span className={`text-[10px] font-black ${item.color.replace('bg-', 'text-')}`}>{item.value}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                   <div className={`h-full ${item.color}`} style={{ width: `${item.value}%` }}></div>
                </div>
              </div>
            ))}
         </div>
         <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl"></div>
      </div>
    </div>
  );
};

export default OverviewView;
