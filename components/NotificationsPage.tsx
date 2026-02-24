
import React, { useState, useEffect } from 'react';
import { Bell, MessageSquare, Gift, Check, ArrowRight, Video, Trash2, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ref, onValue, update, serverTimestamp } from 'firebase/database';
import { db, auth } from '../firebase';

interface NotificationsPageProps {
  onBack: () => void;
  userData?: any;
}

const NotificationsPage: React.FC<NotificationsPageProps> = ({ onBack, userData }) => {
  const { t, dir } = useTheme();
  const getCurrentUid = () => {
    if (userData?.user_id) return userData.user_id;
    if (userData?.uid) return userData.uid;
    const localUser = localStorage.getItem('classedu_user');
    return localUser ? JSON.parse(localUser).uid : null;
  };
  const currentUid = getCurrentUid();

  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (!currentUid) return;
    const uid = currentUid;
    // Path: notifications/queue/{uid}
    const notifRef = ref(db, `notifications/queue/${uid}`);

    const unsubscribe = onValue(notifRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const loaded = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key,
          ...val,
          // Map 'body' from new structure to UI, fallback to 'message' for backward compat
          message: val.body || val.message,
          time: val.timestamp ? new Date(val.timestamp).toLocaleString() : ''
        })).sort((a, b) => b.timestamp - a.timestamp);
        setNotifications(loaded);
      } else {
        setNotifications([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const markAllAsRead = async () => {
    if (!currentUid || notifications.length === 0) return;
    const uid = currentUid;
    const updates: any = {};
    
    // Move all from queue to history
    notifications.forEach(n => {
        // Remove from queue
        updates[`notifications/queue/${uid}/${n.id}`] = null;
        // Add to history with read flag
        updates[`notifications/history/${uid}/${n.id}`] = {
            ...n,
            read: true,
            archivedAt: serverTimestamp()
        };
    });

    try {
        await update(ref(db), updates);
    } catch (e) {
        console.error("Error marking all as read:", e);
    }
  };

  const markOneAsRead = async (notification: any) => {
    if (!currentUid) return;
    const uid = currentUid;
    const updates: any = {};
    
    updates[`notifications/queue/${uid}/${notification.id}`] = null;
    updates[`notifications/history/${uid}/${notification.id}`] = {
        ...notification,
        read: true,
        archivedAt: serverTimestamp()
    };

    try {
        await update(ref(db), updates);
    } catch (e) {
        console.error("Error marking as read:", e);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'live': return <Video className="w-5 h-5 text-white" />;
      case 'lecture': return <Video className="w-5 h-5 text-white" />;
      case 'reward': return <Gift className="w-5 h-5 text-white" />;
      case 'chat': return <MessageSquare className="w-5 h-5 text-white" />;
      case 'assignment': return <CheckCircle2 className="w-5 h-5 text-white" />;
      default: return <Bell className="w-5 h-5 text-white" />;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'live': 
      case 'lecture': return 'bg-red-500';
      case 'reward': return 'bg-yellow-500';
      case 'chat': return 'bg-blue-500';
      case 'assignment': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-white dark:bg-gray-950 min-h-screen">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6 border-b border-gray-100 dark:border-gray-800 pb-4">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300" /> : <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300 rotate-180" />}
        </button>
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">{t('notifications')}</h1>
        {notifications.length > 0 && (
            <button onClick={markAllAsRead} className="text-xs text-primary font-bold flex items-center gap-1 hover:bg-primary/5 px-2 py-1 rounded transition-colors">
                <Check className="w-4 h-4" />
                <span>{t('mark_read')}</span>
            </button>
        )}
      </div>

      <div className="space-y-3">
        {notifications.length === 0 && (
            <div className="text-center py-20 text-gray-400 text-sm flex flex-col items-center gap-2">
                <Bell className="w-12 h-12 opacity-20" />
                <span>لا توجد إشعارات جديدة</span>
            </div>
        )}
        {notifications.map((notif) => (
          <div 
            key={notif.id} 
            className={`relative group flex items-start justify-end gap-3 p-4 rounded-xl transition-all border ${notif.read ? 'bg-white dark:bg-gray-900 border-transparent' : 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800'}`}
          >
            {/* Dismiss Button (Visible on Hover/Swipe) */}
            <button 
                onClick={() => markOneAsRead(notif)}
                className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 p-1.5 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-400 hover:text-green-500 transition-all"
                title="تحديد كمقروء"
            >
                <Check className="w-3 h-3" />
            </button>

            <div className="flex-1 text-right">
              <div className="flex justify-between items-start">
                 {!notif.read && <div className="w-2 h-2 bg-primary rounded-full mt-1.5"></div>}
                 <h3 className={`text-sm font-bold ${notif.read ? 'text-gray-700 dark:text-gray-300' : 'text-gray-900 dark:text-white'}`}>{notif.title}</h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{notif.message}</p>
              <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-2 block">{notif.time}</span>
            </div>

            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm shrink-0 ${getColor(notif.type)}`}>
              {getIcon(notif.type)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotificationsPage;
