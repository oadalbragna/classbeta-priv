import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, XCircle, Loader2, Archive, MessageSquare, ShieldAlert } from 'lucide-react';
import { db, ref, onValue, update, push, set } from '../../../../firebase';

interface ReportsViewProps {
  userData?: any;
}

const ReportsView: React.FC<ReportsViewProps> = ({ userData }) => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'resolved'>('active');

  useEffect(() => {
    const reportsRef = ref(db, 'sys/system/reports');
    const unsubscribe = onValue(reportsRef, (snap: any) => {
      if (snap.exists()) {
        const data = snap.val();
        const list = Object.entries(data).map(([id, val]: [string, any]) => ({
          id,
          ...val
        }));
        setReports(list);
      } else {
        setReports([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleResolve = async (reportId: string, action: 'resolved' | 'ignored') => {
    if (!confirm(`هل تريد ${action === 'resolved' ? 'تأكيد معالجة' : 'تجاهل'} هذا البلاغ؟`)) return;

    try {
      const updates: any = {};
      updates[`sys/system/reports/${reportId}/status`] = action;
      updates[`sys/system/reports/${reportId}/resolved_at`] = Date.now();
      updates[`sys/system/reports/${reportId}/resolved_by`] = userData?.display_name || "Admin";

      await update(ref(db), updates);

      // Log Decision
      const logRef = push(ref(db, 'sys/system/admin_logs'));
      await set(logRef, {
        action: `resolve_report_${action}`,
        targetId: reportId,
        adminUid: userData?.user_id,
        adminName: userData?.display_name,
        timestamp: Date.now()
      });

    } catch (err) {
      alert('فشل تحديث البلاغ.');
    }
  };

  const filteredReports = reports.filter(r => 
    activeTab === 'active' ? r.status !== 'resolved' && r.status !== 'ignored' : r.status === 'resolved' || r.status === 'ignored'
  ).sort((a, b) => b.timestamp - a.timestamp);

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'content': return { label: 'محتوى مخالف', color: 'bg-red-50 text-red-600' };
      case 'abuse': return { label: 'إساءة استخدام', color: 'bg-orange-50 text-orange-600' };
      case 'tech': return { label: 'مشكلة تقنية', color: 'bg-blue-50 text-blue-600' };
      default: return { label: 'بلاغ عام', color: 'bg-gray-50 text-gray-600' };
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
       <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
          <button 
            onClick={() => setActiveTab('active')}
            className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${activeTab === 'active' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-400'}`}
          >
            نشطة
          </button>
          <button 
            onClick={() => setActiveTab('resolved')}
            className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${activeTab === 'resolved' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-400'}`}
          >
            الأرشيف
          </button>
       </div>

       {loading ? (
         <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
       ) : (
         <div className="space-y-3">
            {filteredReports.map(report => {
               const type = getTypeLabel(report.type);
               return (
                  <div key={report.id} className={`bg-white dark:bg-gray-800 p-4 rounded-2xl border-l-4 ${report.status === 'resolved' ? 'border-l-green-500' : 'border-l-red-500'} shadow-sm border border-gray-100 dark:border-gray-700`}>
                     <div className="flex justify-between items-center mb-2">
                        <span className={`${type.color} dark:bg-opacity-10 text-[8px] font-black px-2 py-0.5 rounded`}>{type.label}</span>
                        <span className="text-[9px] text-gray-400 font-bold">{new Date(report.timestamp).toLocaleString()}</span>
                     </div>
                     <p className="text-xs font-bold text-gray-800 dark:text-white text-left mb-2">{report.message || report.title}</p>
                     <div className="flex items-center gap-2 text-[9px] text-gray-400 mb-3">
                       <MessageSquare className="w-3 h-3" />
                       <span>البلاغ من: {report.reporterName || 'مجهول'}</span>
                     </div>
                     
                     {activeTab === 'active' ? (
                        <div className="mt-3 flex justify-start gap-2 border-t border-gray-50 dark:border-gray-700 pt-3">
                           <button 
                             onClick={() => handleResolve(report.id, 'resolved')}
                             className="text-[10px] font-black text-green-500 hover:text-green-700 flex items-center gap-1 bg-green-50 dark:bg-green-900/10 px-3 py-1.5 rounded-lg"
                           >
                             <CheckCircle className="w-3.5 h-3.5" />
                             تمت المعالجة
                           </button>
                           <button 
                             onClick={() => handleResolve(report.id, 'ignored')}
                             className="text-[10px] font-black text-gray-400 hover:text-gray-600 px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-700"
                           >
                             تجاهل
                           </button>
                        </div>
                     ) : (
                        <div className="mt-2 text-[9px] text-gray-400 font-bold border-t border-gray-50 dark:border-gray-700 pt-2">
                           {report.status === 'resolved' ? 'تمت المعالجة بواسطة: ' : 'تم التجاهل بواسطة: '} {report.resolved_by}
                        </div>
                     )}
                  </div>
               );
            })}
            {filteredReports.length === 0 && (
              <div className="text-center py-20 text-gray-400 opacity-50 flex flex-col items-center">
                 <ShieldAlert className="w-12 h-12 mb-2" />
                 <p className="text-xs font-bold">لا توجد بلاغات حالياً</p>
              </div>
            )}
         </div>
       )}
    </div>
  );
};

export default ReportsView;
