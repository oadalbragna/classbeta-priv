import React, { useState, useEffect } from 'react';
import { 
  Building2, Users, Layers, BookOpen, UserCheck, 
  Trash2, Plus, Save, X, Edit3, GraduationCap,
  MessageSquare, FilePlus, ShieldCheck, Loader2
} from 'lucide-react';
import { ref, onValue, update, get } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

const DepartmentHeadDashboard: React.FC<{ userData: any; onBack: () => void }> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const uniId = userData?.university_data?.university_id;
  const colId = userData?.university_data?.college_id;
  const deptId = userData?.university_data?.department_id;

  const [activeTab, setActiveTab] = useState<'faculty' | 'courses' | 'students'>('faculty');
  const [faculty, setFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uniId) return;
    // Fetch staff related to this department only
    const staffRef = ref(db, `education/university/staff/professors`);
    onValue(staffRef, (snap) => {
      if (snap.exists()) {
        const list = Object.values(snap.val()).filter((s: any) => 
            s.university_data?.department_id === deptId || s.department === deptId
        );
        setFaculty(list);
      }
      setLoading(false);
    });
  }, [uniId, colId, deptId]);

  return (
    <div className="animate-fade-in" dir={dir}>
      <div className="bg-emerald-600 p-6 rounded-[2.5rem] text-white shadow-xl mb-6 flex justify-between items-center">
         <Building2 className="w-12 h-12 opacity-20" />
         <div className="text-right">
            <h2 className="text-lg font-black">لوحة تحكم رئيس القسم</h2>
            <p className="text-[10px] opacity-80 font-bold uppercase tracking-widest">{deptId}</p>
         </div>
      </div>

      <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6">
         <button onClick={() => setActiveTab('faculty')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'faculty' ? 'bg-emerald-600 text-white' : 'text-gray-400'}`}>أعضاء القسم</button>
         <button onClick={() => setActiveTab('courses')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'courses' ? 'bg-emerald-600 text-white' : 'text-gray-400'}`}>المقررات</button>
         <button onClick={() => setActiveTab('students')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'students' ? 'bg-emerald-600 text-white' : 'text-gray-400'}`}>طلاب التخصص</button>
      </div>

      {activeTab === 'faculty' && (
         <div className="space-y-4">
            <div className="flex justify-between items-center px-4">
               <button className="bg-emerald-100 text-emerald-600 p-2 rounded-xl"><Plus className="w-5 h-5" /></button>
               <h3 className="font-black text-xs">توزيع المقررات والمسؤوليات</h3>
            </div>
            
            <div className="space-y-3">
               {faculty.map((member, idx) => (
                  <div key={idx} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between">
                     <button className="text-xs text-blue-500 font-bold">تعديل المهام</button>
                     <div className="text-right">
                        <p className="text-xs font-black dark:text-white">{member.fullName}</p>
                        <p className="text-[9px] text-gray-400">{member.specialization || 'أستاذ مادة'}</p>
                     </div>
                  </div>
               ))}
            </div>
         </div>
      )}

      {activeTab === 'courses' && (
         <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm flex flex-col items-center justify-center py-20 opacity-40">
            <BookOpen className="w-12 h-12 mb-4 text-emerald-500" />
            <p className="text-xs font-black">إدارة وتطوير مناهج القسم</p>
         </div>
      )}
    </div>
  );
};

export default DepartmentHeadDashboard;
