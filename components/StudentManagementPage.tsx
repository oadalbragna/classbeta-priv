
import React, { useState, useEffect } from 'react';
import { ArrowRight, Search, MessageCircle, MoreVertical, TrendingUp, UserCheck, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ref, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../firebase';

interface StudentManagementPageProps {
  onBack: () => void;
  onNavigateToChat: () => void;
}

const StudentManagementPage: React.FC<StudentManagementPageProps> = ({ onBack, onNavigateToChat }) => {
  const { t, dir } = useTheme();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchStudents = async () => {
        if (!auth.currentUser) return;
        
        try {
            // 1. Get Teacher Profile to find their assigned hub/class
            const teacherSnap = await get(ref(db, `users/profiles/${auth.currentUser.uid}`));
            const teacherData = teacherSnap.val();
            
            // Assume teacher has 'num_hub' or similar assigning them to a class
            // For now, if no num_hub, we might default to listing all students (admin view) or show none
            const classHub = teacherData?.num_hub;

            if (classHub) {
                // Query students in this hub
                const usersRef = ref(db, 'users/profiles');
                const q = query(usersRef, orderByChild('num_hub'), equalTo(classHub));
                const snap = await get(q);
                
                if (snap.exists()) {
                    const data = snap.val();
                    const list = Object.values(data).filter((u: any) => u.is_type === 'student').map((u: any, idx) => ({
                        id: u.user_id || idx,
                        name: u.display_name,
                        idNum: u.username || 'N/A',
                        progress: Math.floor(Math.random() * 100), // Mock progress for now
                        grade: ['A', 'B', 'C'][Math.floor(Math.random() * 3)], // Mock grade
                        status: 'active',
                        avatar: u.user_photo
                    }));
                    setStudents(list);
                } else {
                    setStudents([]);
                }
            } else {
                // If no class assigned, set empty
                setStudents([]); 
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    fetchStudents();
  }, []);

  const filteredStudents = students.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-900 min-h-full pb-6 animate-fade-in transition-colors duration-300">
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 z-10">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
           <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">{t('manage_students')}</h1>
        <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
           <MoreVertical className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 p-4">
         <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl border border-blue-100 dark:border-blue-800 text-center">
            <UserCheck className="w-5 h-5 text-blue-500 mx-auto mb-1" />
            <span className="block font-bold text-lg text-gray-800 dark:text-white">{students.length}</span>
            <span className="text-[10px] text-gray-500 dark:text-gray-400">{t('active_student')}</span>
         </div>
         <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-xl border border-green-100 dark:border-green-800 text-center">
            <TrendingUp className="w-5 h-5 text-green-500 mx-auto mb-1" />
            <span className="block font-bold text-lg text-gray-800 dark:text-white">85%</span>
            <span className="text-[10px] text-gray-500 dark:text-gray-400">{t('avg_performance')}</span>
         </div>
         <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-800 text-center">
            <AlertCircle className="w-5 h-5 text-red-500 mx-auto mb-1" />
            <span className="block font-bold text-lg text-gray-800 dark:text-white">0</span>
            <span className="text-[10px] text-gray-500 dark:text-gray-400">{t('struggling')}</span>
         </div>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
         <div className="relative">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_student')}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 px-4 focus:outline-none focus:border-primary dark:text-white text-left pl-10" 
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
         </div>
      </div>

      {/* Student List */}
      <div className="px-4 space-y-3 pb-20">
         {loading ? (
             <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
         ) : filteredStudents.length > 0 ? (
             filteredStudents.map((student) => (
                <div key={student.id} className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 shadow-sm flex items-center justify-between transition-colors">
                   
                   <div className="relative shrink-0">
                      <img src={student.avatar} alt={student.name} className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-gray-600" />
                      {student.status === 'active' && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></div>}
                   </div>

                   <div className="flex-1 mx-3 text-left">
                      <div className="flex justify-between items-center mb-1">
                         <h3 className="font-bold text-gray-800 dark:text-white text-sm">{student.name}</h3>
                         <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                            {student.grade}
                         </span>
                      </div>
                      <p className="text-[10px] text-gray-400 mb-2">{student.idNum}</p>
                      
                      {/* Progress Bar */}
                      <div className="w-full bg-gray-100 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                         <div 
                            className="h-full rounded-full bg-green-500" 
                            style={{ width: `${student.progress}%` }}
                         ></div>
                      </div>
                   </div>

                   <button onClick={onNavigateToChat} className="p-2 text-primary bg-primary/5 dark:bg-primary/20 rounded-full hover:bg-primary hover:text-white transition-colors">
                      <MessageCircle className="w-5 h-5" />
                   </button>

                </div>
             ))
         ) : (
             <div className="text-center py-10 text-gray-400">لا يوجد طلاب في هذا الفصل</div>
         )}
      </div>

    </div>
  );
};

export default StudentManagementPage;
