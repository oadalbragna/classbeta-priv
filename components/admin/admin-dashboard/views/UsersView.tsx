import React, { useState, useEffect } from 'react';
import { Search, Filter, Unlock, Ban, Settings, Loader2, ChevronLeft, ChevronRight, UserCheck, UserX } from 'lucide-react';
import { db, ref, onValue, update, set, push, query, limitToFirst, startAt, orderByChild } from '../../../../firebase';

interface UsersViewProps {
  userData?: any;
}

const UsersView: React.FC<UsersViewProps> = ({ userData }) => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'name' | 'email' | 'username' | 'role'>('name');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    const usersRef = ref(db, 'sys/users/profiles');
    // For simplicity in this admin view, we'll fetch a larger set or use filtering.
    // In a massive app, we'd use server-side search or specific indexes.
    const unsubscribe = onValue(usersRef, (snap: any) => {
      if (snap.exists()) {
        const data = snap.val();
        const list = Object.entries(data).map(([uid, val]: [string, any]) => ({
          uid,
          ...val
        }));
        setUsers(list);
      } else {
        setUsers([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleToggleBan = async (user: any) => {
    const isCurrentlyBanned = user.is_user_ban === "true";
    const action = isCurrentlyBanned ? 'إلغاء حظر' : 'حظر';
    const reason = !isCurrentlyBanned ? prompt('أدخل سبب الحظر:') : null;
    
    if (!isCurrentlyBanned && !reason) return;
    if (!confirm(`هل أنت متأكد من ${action} المستخدم ${user.display_name}؟`)) return;

    setActionLoading(user.uid);
    try {
      const updates: any = {};
      updates[`sys/users/profiles/${user.uid}/is_user_ban`] = isCurrentlyBanned ? "false" : "true";
      updates[`sys/users/profiles/${user.uid}/is_user_ban_reason`] = reason;
      updates[`sys/users/profiles/${user.uid}/is_user_ban_at`] = isCurrentlyBanned ? null : Date.now();
      updates[`sys/users/profiles/${user.uid}/is_user_ban_by`] = isCurrentlyBanned ? null : userData?.display_name || "Admin";

      await update(ref(db), updates);

      // Audit Log
      const logRef = push(ref(db, 'sys/system/admin_logs'));
      await set(logRef, {
        action: isCurrentlyBanned ? 'unblock_user' : 'block_user',
        targetUid: user.uid,
        targetName: user.display_name,
        adminUid: userData?.user_id,
        adminName: userData?.display_name,
        reason: reason,
        timestamp: Date.now()
      });

    } catch (err) {
      alert('فشل الإجراء. تأكد من الصلاحيات.');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter(user => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    switch (searchType) {
      case 'name': return user.display_name?.toLowerCase().includes(q);
      case 'email': return user.user_email?.toLowerCase().includes(q);
      case 'username': return user.username?.toLowerCase().includes(q);
      case 'role': return user.is_type?.toLowerCase().includes(q) || user.account_type?.toLowerCase().includes(q);
      default: return true;
    }
  });

  return (
    <div className="space-y-4 animate-fade-in">
       <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <div className="flex-1 relative">
               <input 
                 type="text" 
                 placeholder={`بحث بـ ${searchType === 'name' ? 'الاسم' : searchType === 'email' ? 'الايميل' : searchType === 'username' ? 'اسم المستخدم' : 'الدور'}...`} 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="w-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3 rounded-xl pl-10 text-left text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white" 
               />
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
            </div>
            <select 
              value={searchType}
              onChange={(e: any) => setSearchType(e.target.value)}
              className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-2 rounded-xl text-[10px] font-black outline-none dark:text-gray-300"
            >
              <option value="name">الاسم</option>
              <option value="email">الايميل</option>
              <option value="username">المعرف</option>
              <option value="role">الدور</option>
            </select>
          </div>
       </div>

       {loading ? (
         <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
       ) : (
         <div className="space-y-3">
            {filteredUsers.slice(0, 50).map(user => (
               <div key={user.uid} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group transition-all hover:border-primary/20">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center overflow-hidden border border-gray-100 dark:border-gray-600 shrink-0">
                     <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} className="w-full h-full object-cover" alt="avatar" />
                  </div>
                  
                  <div className="text-left flex-1 px-4">
                     <div className="flex items-center justify-start gap-2">
                        <h4 className="font-black text-gray-800 dark:text-white text-sm">{user.display_name}</h4>
                        {user.is_user_ban === "true" && (
                          <span className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-[8px] font-black px-1.5 py-0.5 rounded flex items-center gap-1">
                            <UserX className="w-2.5 h-2.5" />
                            محظور
                          </span>
                        )}
                        {user.account_type === 'owner' && <span className="bg-amber-100 text-amber-600 text-[8px] font-black px-1.5 py-0.5 rounded">Owner</span>}
                     </div>
                     <p className="text-[9px] text-gray-400 dark:text-gray-500 font-bold truncate">
                       {user.user_email || 'No Email'} • {user.is_type || user.account_type}
                     </p>
                  </div>

                  <div className="flex gap-2">
                     <button 
                       onClick={() => handleToggleBan(user)}
                       disabled={actionLoading === user.uid || user.account_type === 'owner'}
                       className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${user.is_user_ban === "true" ? 'bg-green-50 text-green-500 dark:bg-green-900/20' : 'bg-red-50 text-red-500 dark:bg-red-900/20'}`}
                       title={user.is_user_ban === "true" ? 'إلغاء الحظر' : 'حظر'}
                     >
                        {actionLoading === user.uid ? <Loader2 className="w-4 h-4 animate-spin" /> : (user.is_user_ban === "true" ? <Unlock className="w-4 h-4" /> : <Ban className="w-4 h-4" />)}
                     </button>
                     <button className="p-2 bg-gray-50 dark:bg-gray-700 rounded-lg text-gray-400 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                       <Settings className="w-4 h-4" />
                     </button>
                  </div>
               </div>
            ))}
            {filteredUsers.length === 0 && (
              <div className="text-center py-10 text-gray-400 dark:text-gray-600 font-bold text-xs">لا يوجد مستخدمين بهذا البحث</div>
            )}
            {filteredUsers.length > 50 && (
              <p className="text-[9px] text-gray-400 text-center font-bold italic">يتم عرض أول 50 مستخدم فقط. استخدم البحث للتخصيص.</p>
            )}
         </div>
       )}
    </div>
  );
};

export default UsersView;
