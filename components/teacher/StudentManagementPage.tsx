
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, MessageCircle, MoreVertical, TrendingUp, UserCheck, 
  AlertCircle, ArrowLeft, Loader2, Bell, Calendar, Activity, 
  ChevronDown, Filter, UserX, UserMinus, Star
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, get, query, orderByChild, equalTo, limitToFirst, startAfter } from 'firebase/database';
import { db, auth } from '../../firebase';

interface StudentManagementPageProps {
  onBack: () => void;
  onNavigateToChat: (studentId?: string) => void;
}

const PAGE_SIZE = 20;

const StudentManagementPage: React.FC<StudentManagementPageProps> = ({ onBack, onNavigateToChat }) => {
  const { t, dir } = useTheme();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({ avgPerformance: 0, strugglingCount: 0, activeCount: 0 });
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [teacherHub, setTeacherHub] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
        if (!auth.currentUser) return;
        
        try {
            // 1. Security Check & Teacher Hub Retrieval
            const teacherSnap = await get(ref(db, `sys/users/profiles/${auth.currentUser.uid}`));
            const teacherData = teacherSnap.val();
            
            if (!teacherData || (teacherData.is_type !== 'tetcher' && teacherData.is_type !== 'admin')) {
                throw new Error("Unauthorized access");
            }

            const classHub = teacherData?.num_hub || teacherData?.private_school_data?.grade_id || teacherData?.university_data?.semester_id;
            setTeacherHub(classHub);

            if (classHub) {
                // 2. Optimized Student Query (Server-side filtering by hub)
                const usersRef = ref(db, 'sys/users/profiles');
                const studentQuery = query(usersRef, orderByChild('num_hub'), equalTo(classHub));
                const snap = await get(studentQuery);
                
                if (snap.exists()) {
                    const data = snap.val();
                    const studentList: any[] = [];
                    let totalScore = 0;
                    let struggling = 0;

                    // 3. Process each student and fetch real progress
                    for (const [uid, u] of Object.entries(data) as [string, any][]) {
                        if (u.is_type !== 'student') continue;

                        // Fetch progress data
                        const progressSnap = await get(ref(db, `sys/users/progress/${uid}`));
                        const progressData = progressSnap.val() || {};
                        
                        // Calculate performance from grades
                        const grades = progressData.grades ? Object.values(progressData.grades) : [];
                        let avgScore = 0;
                        if (grades.length > 0) {
                            const sum = grades.reduce((acc: number, curr: any) => acc + (curr.score / curr.total) * 100, 0);
                            avgScore = Math.round(sum / grades.length);
                        }

                        if (avgScore < 50 && grades.length > 0) struggling++;
                        totalScore += avgScore;

                        // Determine status & last activity
                        const lastActivity = u.last_login || Object.keys(progressData.completedLessons || {}).pop() || null;
                        
                        studentList.push({
                            id: uid,
                            name: u.display_name || 'Student',
                            idNum: u.username || 'N/A',
                            email: u.user_email || '',
                            progress: avgScore, // Using avg score as a proxy for progress
                            grade: avgScore >= 90 ? 'A' : avgScore >= 80 ? 'B' : avgScore >= 70 ? 'C' : avgScore >= 60 ? 'D' : 'F',
                            status: (Date.now() - (u.last_login || 0)) < 300000 ? 'online' : 'offline',
                            lastSeen: lastActivity,
                            avatar: u.user_photo
                        });
                    }

                    setStats({
                        avgPerformance: studentList.length > 0 ? Math.round(totalScore / studentList.length) : 0,
                        strugglingCount: struggling,
                        activeCount: studentList.filter(s => s.status === 'online').length
                    });
                    setStudents(studentList);
                } else {
                    setStudents([]);
                }
            }
        } catch (e) {
            console.error("Error fetching students:", e);
        } finally {
            setLoading(false);
        }
    };

    fetchData();
  }, []);

  // 4. Memoized Search & Filtering
  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return students.filter(s => 
        s.name.toLowerCase().includes(query) || 
        s.idNum.toLowerCase().includes(query) ||
        s.email.toLowerCase().includes(query)
    );
  }, [students, searchQuery]);

  const displayedStudents = filteredStudents.slice(0, visibleCount);

  const handleLoadMore = () => {
    setLoadingMore(true);
    setTimeout(() => {
        setVisibleCount(prev => prev + PAGE_SIZE);
        setLoadingMore(false);
    }, 500);
  };

  const sendAlert = (studentId: string) => {
      // Mock alert function
      alert(`Alert sent to student ${studentId}`);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in transition-colors duration-300" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-20 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-primary/10 transition-all">
           <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <div className="text-center">
            <h1 className="text-lg font-black text-gray-800 dark:text-white leading-tight">{t('manage_students')}</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{teacherHub || 'General Access'}</p>
        </div>
        <button className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl">
           <MoreVertical className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 p-4">
         <div className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm text-center relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 opacity-20"></div>
            <UserCheck className="w-5 h-5 text-blue-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <div className="flex items-center justify-center gap-1">
                <span className="block font-black text-xl text-gray-800 dark:text-white">{students.length}</span>
                <span className="text-[8px] text-green-500 font-bold">↑</span>
            </div>
            <span className="text-[9px] text-gray-400 font-black uppercase">{t('active_student')}</span>
         </div>
         
         <div className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm text-center relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-green-500 opacity-20"></div>
            <TrendingUp className="w-5 h-5 text-green-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <div className="flex items-center justify-center gap-1">
                <span className="block font-black text-xl text-gray-800 dark:text-white">{stats.avgPerformance}%</span>
                <span className={`text-[8px] font-bold ${stats.avgPerformance >= 70 ? 'text-green-500' : 'text-red-500'}`}>
                    {stats.avgPerformance >= 70 ? '↑' : '↓'}
                </span>
            </div>
            <span className="text-[9px] text-gray-400 font-black uppercase">{t('avg_performance')}</span>
         </div>

         <div className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm text-center relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500 opacity-20"></div>
            <AlertCircle className="w-5 h-5 text-red-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <span className="block font-black text-xl text-gray-800 dark:text-white">{stats.strugglingCount}</span>
            <span className="text-[9px] text-gray-400 font-black uppercase">{t('struggling')}</span>
         </div>
      </div>

      {/* Advanced Search & Filter */}
      <div className="px-4 mb-6">
         <div className="relative group">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="البحث بالاسم، الرقم، أو البريد..."
              className="w-full bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-[1.5rem] py-4 px-5 pr-12 focus:outline-none focus:border-primary/30 dark:text-white text-right text-xs font-bold transition-all shadow-sm group-hover:shadow-md" 
            />
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-primary transition-colors" />
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <div className="w-px h-4 bg-gray-200 dark:bg-gray-700"></div>
                <Filter className="w-4 h-4 text-gray-400 hover:text-primary cursor-pointer" />
            </div>
         </div>
      </div>

      {/* Student List */}
      <div className="px-4 space-y-4 pb-10">
         {loading ? (
             <div className="flex flex-col items-center justify-center py-20 opacity-50">
                <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest">جاري تحميل السجلات...</p>
             </div>
         ) : displayedStudents.length > 0 ? (
             <>
                {displayedStudents.map((student) => (
                    <div key={student.id} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-4 shadow-sm hover:shadow-md transition-all group">
                       
                       <div className="flex items-center gap-4">
                           {/* Avatar & Status */}
                           <div className="relative shrink-0">
                              <img src={student.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.id}`} alt={student.name} className="w-14 h-14 rounded-[1.2rem] object-cover ring-4 ring-gray-50 dark:ring-gray-800 group-hover:ring-primary/10 transition-all" />
                              <div className={`absolute -bottom-1 -right-1 w-4 h-4 border-2 border-white dark:border-gray-900 rounded-full ${student.status === 'online' ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`}></div>
                           </div>

                           {/* Info */}
                           <div className="flex-1 min-w-0 text-right">
                              <div className="flex justify-between items-start">
                                 <div className="flex flex-col items-end">
                                    <h3 className="font-black text-gray-800 dark:text-white text-sm truncate w-full group-hover:text-primary transition-colors">{student.name}</h3>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-[9px] text-gray-400 font-bold">{student.idNum}</span>
                                        <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                                        <span className={`text-[9px] font-black ${student.progress < 50 ? 'text-red-500' : 'text-green-500'}`}>
                                            {student.progress}% إنجاز
                                        </span>
                                    </div>
                                 </div>
                                 <span className={`text-[10px] px-2.5 py-1 rounded-xl font-black shadow-sm ${
                                    student.grade === 'A' ? 'bg-green-50 text-green-600 border border-green-100' :
                                    student.grade === 'B' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                                    'bg-orange-50 text-orange-600 border border-orange-100'
                                 }`}>
                                    {student.grade}
                                 </span>
                              </div>
                              
                              {/* Real Progress Bar */}
                              <div className="mt-3 flex items-center gap-3">
                                  <div className="flex-1 bg-gray-100 dark:bg-gray-800 h-2 rounded-full overflow-hidden shadow-inner">
                                     <div 
                                        className={`h-full rounded-full transition-all duration-1000 ${
                                            student.progress >= 80 ? 'bg-green-500' :
                                            student.progress >= 50 ? 'bg-blue-500' : 'bg-red-500'
                                        }`}
                                        style={{ width: `${student.progress}%` }}
                                     ></div>
                                  </div>
                                  {student.lastSeen && (
                                      <div className="flex items-center gap-1 text-[8px] text-gray-400 font-bold whitespace-nowrap">
                                          <Activity className="w-2.5 h-2.5" />
                                          <span>{new Date(student.lastSeen).toLocaleDateString()}</span>
                                      </div>
                                  )}
                              </div>
                           </div>
                       </div>

                       {/* Action Bar */}
                       <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-800 flex items-center justify-between">
                           <div className="flex gap-2">
                               <button 
                                 onClick={() => sendAlert(student.id)}
                                 className="p-2 text-orange-500 bg-orange-50 dark:bg-orange-900/20 rounded-xl hover:bg-orange-500 hover:text-white transition-all shadow-sm"
                                 title="إرسال تنبيه"
                               >
                                  <Bell className="w-4 h-4" />
                               </button>
                               <button className="p-2 text-gray-400 bg-gray-50 dark:bg-gray-800 rounded-xl hover:text-primary transition-all">
                                  <Star className="w-4 h-4" />
                               </button>
                           </div>
                           
                           <button 
                             onClick={() => onNavigateToChat(student.id)} 
                             className="px-5 py-2 bg-primary text-white rounded-2xl text-[10px] font-black flex items-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all"
                           >
                              <span>{t('contact')}</span>
                              <MessageCircle className="w-3.5 h-3.5" />
                           </button>
                       </div>

                    </div>
                ))}

                {/* Load More */}
                {filteredStudents.length > visibleCount && (
                    <button 
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="w-full py-4 bg-white dark:bg-gray-900 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-[2rem] text-xs font-black text-gray-400 hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                    >
                        {loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronDown className="w-4 h-4" />}
                        <span>عرض المزيد من الطلاب</span>
                    </button>
                )}
             </>
         ) : (
             <div className="text-center py-20 bg-white dark:bg-gray-900 rounded-[3rem] border border-dashed border-gray-200 dark:border-gray-800 animate-fade-in">
                <UserMinus className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">لا توجد نتائج مطابقة</h3>
                <p className="text-[10px] text-gray-300 font-bold px-10 mt-2">تأكد من كتابة الاسم أو رقم الطالب بشكل صحيح، أو حاول تغيير معايير التصفية.</p>
             </div>
         )}
      </div>

    </div>
  );
};

export default StudentManagementPage;

