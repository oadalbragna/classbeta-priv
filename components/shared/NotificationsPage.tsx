import React, { useState, useEffect, useMemo } from 'react';
import { 
  Bell, MessageSquare, Gift, Check, ArrowRight, Video, Trash2, 
  CheckCircle2, Inbox, Archive, Filter, ChevronLeft, Zap, Star,
  Info, AlertCircle, PlayCircle, BookOpen, Clock, RefreshCw,
  Loader2
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, update, serverTimestamp, get, remove, query, limitToLast } from 'firebase/database';
import { db } from '../../firebase';

interface NotificationsPageProps {
  onBack: () => void;
  userData?: any;
  onNavigate?: (page: string, data?: any) => void;
}

type TabType = 'active' | 'archive';
type FilterType = 'all' | 'live' | 'reward' | 'chat' | 'lecture' | 'assignment';

const NotificationsPage: React.FC<NotificationsPageProps> = ({ onBack, userData, onNavigate }) => {
  const { t, dir } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [archiveNotifications, setArchiveNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const currentUid = userData?.user_id || userData?.uid || JSON.parse(localStorage.getItem('classedu_user') || '{}').uid;

  // 1. Fetch Active Notifications (Queue)
  useEffect(() => {
    if (!currentUid) return;
    setLoading(true);
    const notifRef = ref(db, `comm/notifications/queue/${currentUid}`);

    const unsubscribe = onValue(notifRef, (snapshot) => {
      if (snapshot.exists()) {
        const loaded = Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({
          id: key,
          ...val,
          message: val.body || val.message,
          read: false
        })).sort((a, b) => b.timestamp - a.timestamp);
        setNotifications(loaded);
      } else {
        setNotifications([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUid]);

  // 2. Fetch Archived Notifications (History) - Only when tab is selected
  useEffect(() => {
    if (!currentUid || activeTab !== 'archive') return;
    
    setLoading(true);
    const historyRef = query(ref(db, `comm/notifications/history/${currentUid}`), limitToLast(50));
    
    get(historyRef).then(snapshot => {
        if (snapshot.exists()) {
            const loaded = Object.entries(snapshot.val()).map(([key, val]: [string, any]) => ({
                id: key,
                ...val,
                message: val.body || val.message,
                read: true
            })).sort((a, b) => (b.archivedAt || b.timestamp) - (a.archivedAt || a.timestamp));
            setArchiveNotifications(loaded);
        } else {
            setArchiveNotifications([]);
        }
        setLoading(false);
    });
  }, [currentUid, activeTab]);

  const markAllAsRead = async () => {
    if (!currentUid || notifications.length === 0) return;
    const updates: any = {};
    notifications.forEach(n => {
        updates[`comm/notifications/queue/${currentUid}/${n.id}`] = null;
        updates[`comm/notifications/history/${currentUid}/${n.id}`] = {
            ...n,
            read: true,
            archivedAt: serverTimestamp()
        };
    });
    await update(ref(db), updates);
  };

  const markOneAsRead = async (notification: any) => {
    if (!currentUid) return;
    const updates: any = {};
    updates[`comm/notifications/queue/${currentUid}/${notification.id}`] = null;
    updates[`comm/notifications/history/${currentUid}/${notification.id}`] = {
        ...notification,
        read: true,
        archivedAt: serverTimestamp()
    };
    await update(ref(db), updates);
  };

  const deleteFromArchive = async (id: string) => {
      if(!confirm('حذف من الأرشيف نهائياً؟')) return;
      await remove(ref(db, `comm/notifications/history/${currentUid}/${id}`));
      setArchiveNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleAction = (notif: any) => {
      if (notif.actionType && onNavigate) {
          onNavigate(notif.actionType, notif.actionPayload);
      }
      if (activeTab === 'active') markOneAsRead(notif);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'live': return <Video className="w-5 h-5" />;
      case 'lecture': return <BookOpen className="w-5 h-5" />;
      case 'reward': return <Gift className="w-5 h-5" />;
      case 'chat': return <MessageSquare className="w-5 h-5" />;
      case 'assignment': return <CheckCircle2 className="w-5 h-5" />;
      default: return <Bell className="w-5 h-5" />;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'live': return 'bg-red-500 shadow-red-200';
      case 'lecture': return 'bg-purple-500 shadow-purple-200';
      case 'reward': return 'bg-yellow-500 shadow-yellow-200';
      case 'chat': return 'bg-blue-500 shadow-blue-200';
      case 'assignment': return 'bg-emerald-500 shadow-emerald-200';
      default: return 'bg-gray-500 shadow-gray-200';
    }
  };

  const filteredList = useMemo(() => {
      const targetList = activeTab === 'active' ? notifications : archiveNotifications;
      if (activeFilter === 'all') return targetList;
      return targetList.filter(n => n.type === activeFilter);
  }, [activeTab, activeFilter, notifications, archiveNotifications]);

  const formatTime = (ts: number) => {
      if (!ts) return '';
      const date = new Date(ts);
      return date.toLocaleDateString('ar-SD', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen transition-colors duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-8 border-b dark:border-gray-800 rounded-b-[2rem] shadow-sm mb-6 flex items-center justify-between sticky top-0 z-30">
        <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-500 hover:text-primary transition-all active:scale-90">
           <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">التنبيهات</h1>
            <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">Notification Center</p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Bell className="w-6 h-6" />
        </div>
      </div>

      {/* Custom Tab Bar */}
      <div className="flex bg-white dark:bg-gray-900 p-1 rounded-2xl mb-6 shadow-sm border dark:border-gray-800">
          <button 
            onClick={() => setActiveTab('active')}
            className={`flex-1 py-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${activeTab === 'active' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400'}`}
          >
              <Inbox className="w-4 h-4" />
              <span>الجديدة</span>
              {notifications.length > 0 && <span className="bg-white text-primary px-1.5 py-0.5 rounded-md text-[9px]">{notifications.length}</span>}
          </button>
          <button 
            onClick={() => setActiveTab('archive')}
            className={`flex-1 py-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${activeTab === 'archive' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400'}`}
          >
              <Archive className="w-4 h-4" />
              <span>الأرشيف</span>
          </button>
      </div>

      {/* Quick Filters */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-4 mb-2">
          {['all', 'live', 'reward', 'chat', 'lecture', 'assignment'].map((f) => (
              <button 
                key={f}
                onClick={() => setActiveFilter(f as FilterType)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black whitespace-nowrap border transition-all ${activeFilter === f ? 'bg-gray-900 text-white border-gray-900 shadow-md' : 'bg-white dark:bg-gray-900 text-gray-400 border-gray-100 dark:border-gray-800'}`}
              >
                  {f === 'all' ? 'الكل' : f.toUpperCase()}
              </button>
          ))}
      </div>

      {/* Mark All Section */}
      {activeTab === 'active' && notifications.length > 0 && (
          <div className="flex justify-end mb-4 px-2">
              <button onClick={markAllAsRead} className="text-[10px] font-black text-primary uppercase flex items-center gap-1.5 hover:underline">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark all as read
              </button>
          </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
            <div className="py-20 flex flex-col items-center gap-4 opacity-40">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <p className="text-xs font-black uppercase tracking-widest dark:text-white">Syncing Alerts...</p>
            </div>
        ) : filteredList.length === 0 ? (
            <div className="text-center py-24 bg-white dark:bg-gray-900 rounded-[2.5rem] border-2 border-dashed border-gray-100 dark:border-gray-800 animate-fade-in">
                <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Bell className="w-10 h-10 text-gray-200" />
                </div>
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">No Alerts Found</h3>
                <p className="text-[10px] text-gray-300 font-bold mt-1">Your inbox is clean!</p>
            </div>
        ) : (
            filteredList.map((notif) => (
              <div 
                key={notif.id} 
                onClick={() => handleAction(notif)}
                className={`relative group flex items-start gap-4 p-5 rounded-[2.2rem] transition-all border cursor-pointer hover:scale-[1.02] active:scale-95 ${notif.read ? 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 shadow-sm opacity-80' : 'bg-white dark:bg-gray-900 border-blue-100 dark:border-blue-900/30 shadow-xl shadow-blue-500/5'}`}
              >
                {/* Status Indicator */}
                {!notif.read && <div className="absolute top-6 right-6 w-2.5 h-2.5 bg-primary rounded-full border-2 border-white dark:border-gray-900 z-10 shadow-lg animate-pulse"></div>}

                {/* Left Actions (Quick Controls) */}
                <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {activeTab === 'active' ? (
                        <button onClick={(e) => { e.stopPropagation(); markOneAsRead(notif); }} className="p-2 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-xl hover:bg-green-100 transition-colors shadow-sm"><Check className="w-4 h-4" /></button>
                    ) : (
                        <button onClick={(e) => { e.stopPropagation(); deleteFromArchive(notif.id); }} className="p-2 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-xl hover:bg-red-100 transition-colors shadow-sm"><Trash2 className="w-4 h-4" /></button>
                    )}
                </div>

                <div className="flex-1 text-right">
                  <h3 className={`text-sm font-black mb-1.5 leading-tight ${notif.read ? 'text-gray-600 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>{notif.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold leading-relaxed">{notif.message}</p>
                  
                  <div className="flex items-center justify-end gap-3 mt-3">
                      <span className="text-[9px] text-gray-400 font-black uppercase flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          {formatTime(notif.archivedAt || notif.timestamp)}
                      </span>
                      {notif.actionType && (
                          <span className="text-[8px] bg-primary/10 text-primary px-2 py-0.5 rounded-lg font-black uppercase tracking-tighter animate-pulse">Open Now</span>
                      )}
                  </div>
                </div>

                {/* Main Icon */}
                <div className={`w-14 h-14 rounded-[1.5rem] flex items-center justify-center text-white shadow-lg shrink-0 transition-transform group-hover:rotate-12 ${getColor(notif.type)}`}>
                  {getIcon(notif.type)}
                </div>
              </div>
            ))
        )}
      </div>

      {/* Help Section */}
      <div className="mt-10 p-6 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-800 text-center opacity-60">
          <Info className="w-8 h-8 text-gray-300 mx-auto mb-3" />
          <p className="text-[10px] text-gray-400 font-bold leading-relaxed px-4">الإشعارات الجديدة تظهر في التبويب الأول، وبمجرد قراءتها أو تحديدها كمقروءة تنتقل تلقائياً إلى الأرشيف للرجوع إليها لاحقاً.</p>
      </div>
    </div>
  );
};

export default NotificationsPage;
