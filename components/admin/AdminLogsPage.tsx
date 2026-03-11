
import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, History, Search, Trash2, Loader2, Calendar, User, Info, 
  Download, Filter, AlertTriangle, Archive, FileText, ChevronDown
} from 'lucide-react';
import { ref, onValue, remove, query, orderByChild, limitToLast, set, get, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface AdminLogsPageProps {
  onBack: () => void;
}

const AdminLogsPage: React.FC<AdminLogsPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState({ start: '', end: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  useEffect(() => {
    const logsRef = ref(db, 'sys/system/logs/admin_activities');
    const q = query(logsRef, orderByChild('timestamp'), limitToLast(200));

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

  const archiveLogs = async () => {
      if(!confirm("سيتم نقل جميع السجلات الحالية إلى الأرشيف وتفريغ القائمة الرئيسية. هل أنت متأكد؟")) return;
      setIsArchiving(true);
      try {
          const logsRef = ref(db, 'sys/system/logs/admin_activities');
          const snapshot = await get(logsRef);
          
          if (snapshot.exists()) {
              const data = snapshot.val();
              const archiveRef = ref(db, `sys/system/logs/admin_activities_archive/${Date.now()}`);
              
              await set(archiveRef, {
                  archivedAt: serverTimestamp(),
                  data: data
              });
              
              await remove(logsRef);
              setLogs([]);
              alert("تمت أرشفة السجلات بنجاح");
          }
      } catch (e) { 
          console.error(e);
          alert("فشل الأرشفة"); 
      } finally {
          setIsArchiving(false);
      }
  };

  const exportToCSV = () => {
      if (filteredLogs.length === 0) return;
      
      const headers = ["ID", "Admin", "Admin UID", "Action", "Details", "Context", "Timestamp"];
      const rows = filteredLogs.map(log => [
          log.id,
          log.adminName,
          log.adminUid,
          log.action,
          log.details.replace(/,/g, ' - '), // avoid CSV break
          log.context,
          new Date(log.timestamp).toLocaleString('ar-EG')
      ]);

      const csvContent = "data:text/csv;charset=utf-8," 
          + "\uFEFF" // UTF-8 BOM for Excel
          + headers.join(",") + "\n" 
          + rows.map(e => e.join(",")).join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `admin_logs_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
        log.adminName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.details?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.action?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const logDate = new Date(log.timestamp).toISOString().split('T')[0];
    const matchesStart = !dateFilter.start || logDate >= dateFilter.start;
    const matchesEnd = !dateFilter.end || logDate <= dateFilter.end;

    return matchesSearch && matchesStart && matchesEnd;
  });

  const isSuspicious = (log: any) => {
      const sensitiveActions = ['حذف', 'مسح', 'Ban', 'تعديل صلاحيات', 'تغيير'];
      return sensitiveActions.some(action => log.action?.includes(action));
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 animate-fade-in" dir="rtl">
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
            <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 transition-colors">
            <ArrowRight className="w-5 h-5 rotate-180" />
            </button>
            <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">سجل الرقابة الإداري</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Master Audit & Security</p>
            </div>
            <div className="flex gap-1">
                <button onClick={exportToCSV} title="تصدير" className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors">
                    <Download className="w-5 h-5" />
                </button>
                <button onClick={archiveLogs} disabled={isArchiving} title="أرشفة السجلات" className="p-2 text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-xl transition-colors">
                    {isArchiving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Archive className="w-5 h-5" />}
                </button>
            </div>
        </div>

        <div className="flex gap-2">
            <div className="relative flex-1">
                <input 
                    type="text" 
                    placeholder="بحث في العمليات..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-11 bg-gray-50 dark:bg-gray-700 border border-transparent dark:text-white rounded-xl px-4 pr-10 text-xs font-bold outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
            <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`p-3 rounded-xl transition-all ${showFilters ? 'bg-primary text-white shadow-lg' : 'bg-gray-50 dark:bg-gray-700 text-gray-400'}`}
            >
                <Filter className="w-5 h-5" />
            </button>
        </div>

        {showFilters && (
            <div className="mt-4 grid grid-cols-2 gap-3 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-2xl animate-slide-down">
                <div className="space-y-1">
                    <label className="text-[9px] font-black text-gray-400 mr-2 uppercase">من تاريخ</label>
                    <input 
                        type="date" 
                        value={dateFilter.start} 
                        onChange={e => setDateFilter({...dateFilter, start: e.target.value})}
                        className="w-full bg-white dark:bg-gray-800 rounded-lg p-2 text-[10px] font-bold border border-gray-100 dark:border-gray-700 outline-none dark:text-white" 
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[9px] font-black text-gray-400 mr-2 uppercase">إلى تاريخ</label>
                    <input 
                        type="date" 
                        value={dateFilter.end} 
                        onChange={e => setDateFilter({...dateFilter, end: e.target.value})}
                        className="w-full bg-white dark:bg-gray-800 rounded-lg p-2 text-[10px] font-bold border border-gray-100 dark:border-gray-700 outline-none dark:text-white" 
                    />
                </div>
            </div>
        )}
      </div>

      <div className="p-4">
          {loading ? (
              <div className="flex flex-col items-center justify-center py-20 opacity-50">
                  <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
                  <p className="text-xs font-bold text-gray-500">جاري تحليل البيانات الأمنية...</p>
              </div>
          ) : (
              <div className="space-y-4">
                  <div className="flex items-center justify-between px-2 mb-2">
                      <span className="text-[10px] font-black text-gray-400">إجمالي السجلات: {filteredLogs.length}</span>
                      <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span className="text-[10px] font-black text-gray-400">عمليات حساسة</span>
                      </div>
                  </div>

                  {filteredLogs.map((log) => {
                      const suspicious = isSuspicious(log);
                      return (
                        <div key={log.id} className={`bg-white dark:bg-gray-800 p-4 rounded-2xl border ${suspicious ? 'border-red-100 dark:border-red-900/30 shadow-sm shadow-red-500/5' : 'border-gray-100 dark:border-gray-700 shadow-sm'} relative overflow-hidden group transition-all hover:scale-[1.01]`}>
                            <div className={`absolute top-0 right-0 w-1.5 h-full ${suspicious ? 'bg-red-500 animate-pulse' : 'bg-primary'}`}></div>
                            
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2">
                                    <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${log.context === 'primary_admin' ? 'bg-yellow-100 text-yellow-600' : 'bg-purple-100 text-purple-600'}`}>
                                        {log.context === 'primary_admin' ? 'ابتدائي' : 'جامعي'}
                                    </span>
                                    <span className="text-[10px] text-gray-400 font-bold">{new Date(log.timestamp).toLocaleString('ar-EG')}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="text-right">
                                        <p className="text-[11px] font-black text-gray-800 dark:text-white leading-none">{log.adminName}</p>
                                        <p className="text-[8px] font-bold text-gray-400 mt-1 uppercase tracking-tighter">ID: {log.adminUid?.slice(-8)}</p>
                                    </div>
                                    <div className="w-8 h-8 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center border border-gray-100 dark:border-gray-600">
                                        <User className="w-4 h-4 text-gray-400" />
                                    </div>
                                </div>
                            </div>

                            <div className="text-right bg-gray-50/50 dark:bg-gray-900/30 p-3 rounded-xl border border-gray-50 dark:border-gray-700/50">
                                <div className="flex items-start gap-2 justify-end mb-1">
                                    <p className={`text-[13px] font-bold ${suspicious ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
                                        <span className={`font-black ml-1 inline-flex items-center gap-1 ${suspicious ? 'text-red-500' : 'text-primary'}`}>
                                            {suspicious && <AlertTriangle className="w-3 h-3" />}
                                            {log.action}:
                                        </span>
                                        {log.details}
                                    </p>
                                </div>
                                
                                <button className="mt-3 w-full py-2 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg text-[9px] text-gray-400 font-bold hover:bg-white dark:hover:bg-gray-800 transition-all flex items-center justify-center gap-2 group/btn">
                                    <Info className="w-3 h-3 group-hover/btn:text-primary" />
                                    <span>المعرف الكامل للمسؤول: {log.adminUid}</span>
                                </button>
                            </div>
                        </div>
                      );
                  })}

                  {filteredLogs.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-20 text-gray-400 opacity-60">
                          <History className="w-16 h-16 mb-4 stroke-[1px]" />
                          <p className="text-sm font-bold">لا توجد سجلات مطابقة لمعايير البحث</p>
                          <button onClick={() => {setSearchQuery(''); setDateFilter({start:'', end:''});}} className="mt-4 text-xs text-primary font-black underline underline-offset-4">إعادة ضبط الفلاتر</button>
                      </div>
                  )}
              </div>
          )}
      </div>
    </div>
  );
};

export default AdminLogsPage;
