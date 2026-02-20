
import React, { useState, useEffect } from 'react';
import { ArrowRight, History, Search, Trash2, Loader2, Calendar, User, Info, Building2, School } from 'lucide-react';
import { ref, onValue, remove, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface AdminLogsPageProps {
  onBack: () => void;
}

const AdminLogsPage: React.FC<AdminLogsPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const logsRef = ref(db, 'system/logs/admin_activities');
    const q = query(logsRef, orderByChild('timestamp'), limitToLast(100));

    const unsubscribe = onValue(q, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val()).map(([k, v]: any) => ({
          id: k,
          ...v
        })).reverse();
        setLogs(list);
      } else {
        setLogs([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearLogs = async () => {
      if(!confirm("هل أنت متأكد من مسح جميع السجلات؟ لا يمكن التراجع عن هذا الإجراء.")) return;
      try {
          await remove(ref(db, 'system/logs/admin_activities'));
          setLogs([]);
      } catch (e) { alert("فشل المسح"); }
  };

  const filteredLogs = logs.filter(log => 
    log.adminName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.details?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.action?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 animate-fade-in" dir="rtl">
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 transition-colors">
           <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">سجل النشاط الإداري</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-widest">Admin Audit Logs</p>
        </div>
        <button onClick={clearLogs} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors">
           <Trash2 className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4">
          <div className="relative mb-6">
              <input 
                type="text" 
                placeholder="بحث في السجلات (اسم، عملية، تفاصيل)..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>

          {loading ? (
              <div className="flex flex-col items-center justify-center py-20 opacity-50">
                  <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
                  <p className="text-xs font-bold text-gray-500">جاري تحميل السجلات...</p>
              </div>
          ) : (
              <div className="space-y-4">
                  {filteredLogs.map((log) => (
                      <div key={log.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden group">
                          <div className={`absolute top-0 right-0 w-1 h-full ${log.action === 'حذف' ? 'bg-red-500' : 'bg-primary'}`}></div>
                          
                          <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center gap-2">
                                  <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${log.context === 'primary_admin' ? 'bg-yellow-100 text-yellow-600' : 'bg-purple-100 text-purple-600'}`}>
                                      {log.context === 'primary_admin' ? 'ابتدائي' : 'جامعي'}
                                  </span>
                                  <span className="text-[10px] text-gray-400 font-bold">{new Date(log.timestamp).toLocaleString('ar-EG')}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-black text-gray-800 dark:text-white">{log.adminName}</span>
                                  <div className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                      <User className="w-3 h-3 text-gray-400" />
                                  </div>
                              </div>
                          </div>

                          <div className="text-right">
                              <p className="text-xs text-gray-700 dark:text-gray-300 font-bold mb-2">
                                  <span className={`font-black ml-1 ${log.action === 'حذف' ? 'text-red-500' : 'text-primary'}`}>{log.action}:</span>
                                  {log.details}
                              </p>
                              <div className="flex items-center justify-end gap-1.5 opacity-40 text-[9px] font-mono">
                                  <span className="truncate max-w-[150px]">{log.adminUid}</span>
                                  <Info className="w-3 h-3" />
                              </div>
                          </div>
                      </div>
                  ))}

                  {filteredLogs.length === 0 && (
                      <div className="text-center py-20 text-gray-400 opacity-60">
                          <History className="w-16 h-16 mx-auto mb-3" />
                          <p className="text-sm font-bold">لا توجد سجلات مطابقة</p>
                      </div>
                  )}
              </div>
          )}
      </div>
    </div>
  );
};

export default AdminLogsPage;
