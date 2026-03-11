import React, { useState } from 'react';
import { UserPlus, UserMinus, Shield } from 'lucide-react';
import { ref, set, remove } from 'firebase/database';
import { db } from '../../../firebase';

interface TeamManagerProps {
  courseTeam: any[];
  allUsers: any[];
  basePath: string; // Path to course root
}

export const TeamManager: React.FC<TeamManagerProps> = ({
  courseTeam,
  allUsers,
  basePath
}) => {
  const [selectedUser, setSelectedUser] = useState('');
  const [role, setRole] = useState('instructor');
  const [permissions, setPermissions] = useState({
      canEditContent: true,
      canViewAnalytics: false,
      canManageStudents: false
  });

  const handleAddMember = async () => {
      if (!selectedUser) return;
      const user = allUsers.find(u => u.id === selectedUser);
      if (!user) return;

      await set(ref(db, `${basePath}/team/${selectedUser}`), {
          name: user.display_name,
          role: role,
          avatar: user.user_photo || '',
          permissions: permissions
      });
      
      setSelectedUser('');
      alert('تم إضافة العضو بنجاح');
  };

  const handleRemoveMember = async (memberId: string) => {
      if(!confirm('إزالة العضو من الفريق؟')) return;
      await remove(ref(db, `${basePath}/team/${memberId}`));
  };

  return (
    <div className="space-y-4 animate-fade-in">
        <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-2xl border dark:border-gray-800">
            <h3 className="font-bold text-xs dark:text-white mb-3">إضافة عضو جديد</h3>
            <div className="space-y-3">
                <select 
                    value={selectedUser} 
                    onChange={e => setSelectedUser(e.target.value)} 
                    className="w-full p-3 bg-white dark:bg-gray-800 rounded-xl text-xs font-bold border-none outline-none"
                >
                    <option value="">اختر المعلم...</option>
                    {allUsers.filter(u => !courseTeam.find(m => m.id === u.id)).map(u => (
                        <option key={u.id} value={u.id}>{u.display_name}</option>
                    ))}
                </select>
                
                <div className="flex gap-2">
                    <select value={role} onChange={e => setRole(e.target.value)} className="flex-1 p-3 bg-white dark:bg-gray-800 rounded-xl text-xs font-bold border-none outline-none">
                        <option value="instructor">مدرب (Instructor)</option>
                        <option value="assistant">مساعد (TA)</option>
                        <option value="reviewer">مراجع (Reviewer)</option>
                    </select>
                    <button onClick={handleAddMember} disabled={!selectedUser} className="bg-primary text-white px-6 rounded-xl font-bold text-xs shadow-sm disabled:opacity-50">إضافة</button>
                </div>

                <div className="flex gap-4 px-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={permissions.canEditContent} onChange={e => setPermissions({...permissions, canEditContent: e.target.checked})} className="toggle toggle-primary toggle-xs" />
                        <span className="text-[10px] font-bold text-gray-500">تعديل المحتوى</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={permissions.canViewAnalytics} onChange={e => setPermissions({...permissions, canViewAnalytics: e.target.checked})} className="toggle toggle-secondary toggle-xs" />
                        <span className="text-[10px] font-bold text-gray-500">الإحصائيات</span>
                    </label>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
            {courseTeam.map(member => (
                <div key={member.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-3">
                        <img src={member.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.id}`} className="w-10 h-10 rounded-xl object-cover border" alt="" />
                        <div className="text-right">
                            <p className="text-[11px] font-black text-gray-800 dark:text-white">{member.name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold uppercase">{member.role}</span>
                                {member.permissions?.canEditContent && <Shield className="w-3 h-3 text-green-500" />}
                            </div>
                        </div>
                    </div>
                    <button onClick={() => handleRemoveMember(member.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                        <UserMinus className="w-4 h-4" />
                    </button>
                </div>
            ))}
            {courseTeam.length === 0 && <p className="text-center text-[10px] text-gray-400 py-8">لا يوجد فريق عمل</p>}
        </div>
    </div>
  );
};
