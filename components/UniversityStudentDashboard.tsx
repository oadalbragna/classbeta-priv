
import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, Library, CalendarDays, FileText, Bookmark, MoreHorizontal, 
  TrendingUp, Search, Building2, Clock, AlertCircle, BookOpen, 
  CreditCard, UserCog, FileCheck, Bell, QrCode, X, MapPin, 
  ChevronRight, PieChart, Download, DollarSign, Wallet, Calculator, Plus, Trash2, Calendar,
  PartyPopper, Vote, Bus, Coffee, Briefcase, Music, Bot, Trophy, Mic2
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ref, get, onValue } from 'firebase/database';
import { db } from '../firebase';

interface UniversityStudentDashboardProps {
  onNavigate: (page: string) => void;
  userData: any;
}

const UniversityStudentDashboard: React.FC<UniversityStudentDashboardProps> = ({ onNavigate, userData }) => {
  const { t, dir } = useTheme();
  const [showIdCard, setShowIdCard] = useState(false);
  const [showGPACalc, setShowGPACalc] = useState(false);
  const [realStudentData, setRealStudentData] = useState<any>(null);
  
  // Dynamic Data States
  const [events, setEvents] = useState<any[]>([]);
  const [polls, setPolls] = useState<any[]>([]);
  const [todaysClasses, setTodaysClasses] = useState<any[]>([]);
  const [hubId, setHubId] = useState<string | null>(null);

  // Fetch Real Student Data from Hub
  useEffect(() => {
    if (userData?.university_data) {
        const { university_id, college_id, department_id } = userData.university_data;
        const studentUid = userData.user_id;
        
        if (university_id && college_id && studentUid) {
            const hubRef = ref(db, `univ/hub/${university_id}_${college_id}/students/${studentUid}`);
            onValue(hubRef, (snapshot) => {
                if (snapshot.exists()) {
                    const val = snapshot.val();
                    setRealStudentData(val);
                    if(val.department_id && val.batch_number && val.semester_number) {
                        setHubId(`${university_id}_${college_id}_${val.department_id}_${val.batch_number}_${val.semester_number}`);
                    }
                }
            });
        }
    }
  }, [userData]);

  // Fetch Hub Data (Events, Union, Schedule)
  useEffect(() => {
      if (!hubId) return;

      // 1. Fetch Events
      const eventsRef = ref(db, `education/university/curriculum/${hubId}/events`);
      onValue(eventsRef, (snap) => {
          if (snap.exists()) {
              const list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
              setEvents(list);
          } else { setEvents([]); }
      });

      // 2. Fetch Polls (Union)
      const unionRef = ref(db, `education/university/curriculum/${hubId}/union`);
      onValue(unionRef, (snap) => {
          if (snap.exists()) {
              const list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
              setPolls(list);
          } else { setPolls([]); }
      });

      // 3. Fetch Schedule (New Logic: Plural 'schedules')
      const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' }); // e.g. "Sunday"
      const schedulesRef = ref(db, `education/university/curriculum/${hubId}/schedules`);
      
      onValue(schedulesRef, (snap) => {
          if (snap.exists()) {
              const schedules = snap.val();
              const todayItems: any[] = [];

              Object.values(schedules).forEach((schedule: any) => {
                  if (schedule.items) {
                      Object.values(schedule.items).forEach((item: any) => {
                          if (item.day === dayName) {
                              todayItems.push({
                                  ...item,
                                  scheduleName: schedule.info?.name,
                                  scheduleType: schedule.info?.type
                              });
                          }
                      });
                  }
              });
              
              todayItems.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
              setTodaysClasses(todayItems);
          } else { 
              setTodaysClasses([]); 
          }
      });

  }, [hubId]);

  const displayData = realStudentData || userData;
  const attendance = displayData?.attendance_stats || { present: 0, absent: 0, late: 0 };
  const totalAttendance = attendance.present + attendance.absent + attendance.late;
  const attendancePercent = totalAttendance > 0 ? Math.round((attendance.present / totalAttendance) * 100) : 100;

  const [gpaCourses, setGpaCourses] = useState([
    { id: 1, hours: 3, grade: 4.0 },
    { id: 2, hours: 2, grade: 3.5 },
    { id: 3, hours: 3, grade: 3.0 },
  ]);

  const calculateGPA = () => {
    const totalPoints = gpaCourses.reduce((acc, curr) => acc + (curr.hours * curr.grade), 0);
    const totalHours = gpaCourses.reduce((acc, curr) => acc + curr.hours, 0);
    return totalHours ? (totalPoints / totalHours).toFixed(2) : '0.00';
  };

  const addGpaCourse = () => {
    setGpaCourses([...gpaCourses, { id: Date.now(), hours: 3, grade: 4.0 }]);
  };

  const removeGpaCourse = (id: number) => {
    setGpaCourses(gpaCourses.filter(c => c.id !== id));
  };

  const updateGpaCourse = (id: number, field: 'hours' | 'grade', value: number) => {
    setGpaCourses(gpaCourses.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in" dir={dir}>
      {showIdCard && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in" onClick={() => setShowIdCard(false)}>
           <div className="bg-white rounded-[2.5rem] w-full max-w-sm overflow-hidden relative shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="h-32 bg-[#064E3B] relative">
                 <button onClick={() => setShowIdCard(false)} className="absolute top-5 left-5 w-10 h-10 bg-black/20 hover:bg-black/30 rounded-full flex items-center justify-center text-white transition-colors backdrop-blur-sm"><X className="w-5 h-5" /></button>
              </div>
              <div className="relative -mt-16 flex justify-center mb-3">
                 <div className="w-28 h-28 rounded-full border-[6px] border-white bg-gray-100 overflow-hidden shadow-sm">
                    <img src={displayData?.user_photo || displayData?.profile_image} className="w-full h-full object-cover" alt="Student" />
                 </div>
              </div>
              <div className="pb-10 px-6 text-center">
                 <h2 className="text-2xl font-black text-gray-900 mb-1 uppercase tracking-tight">{displayData?.display_name || displayData?.full_name || "اسم الطالب"}</h2>
                 <p className="text-sm text-gray-500 font-bold mb-6 font-mono opacity-80">@{displayData?.username || "student_id"}</p>
                 <div className="flex justify-center gap-3 mb-8">
                    <span className="bg-gray-100 text-gray-700 px-5 py-2 rounded-full text-sm font-black font-mono tracking-wider shadow-sm">{displayData?.student_id || "2025xxx"}</span>
                    <span className="bg-[#E6F4EA] text-[#064E3B] px-5 py-2 rounded-full text-sm font-black shadow-sm">السمستر {displayData?.semester_number || 1}</span>
                 </div>
                 <div className="bg-gray-50/50 p-8 rounded-[2.5rem] border-2 border-dashed border-gray-200 mb-5 mx-2 flex items-center justify-center"><QrCode className="w-32 h-32 text-gray-800" strokeWidth={1.5} /></div>
                 <p className="text-[11px] text-gray-400 font-medium">صالح للعام الأكاديمي {displayData?.academic_year || '2025-2026'}</p>
              </div>
           </div>
        </div>
      )}

      {showGPACalc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fade-in" onClick={() => setShowGPACalc(false)}>
           <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 relative animate-slide-up" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-lg font-black text-gray-800 dark:text-white">حاسبة المعدل الفصلي</h3>
                 <button onClick={() => setShowGPACalc(false)} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-2xl mb-6 text-center border border-emerald-100 dark:border-emerald-800">
                 <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest">المعدل المتوقع (GPA)</span>
                 <span className="block text-4xl font-black text-emerald-700 dark:text-emerald-300 mt-1">{calculateGPA()}</span>
              </div>
              <div className="space-y-3 max-h-[40vh] overflow-y-auto no-scrollbar mb-4">
                 {gpaCourses.map((course, idx) => (
                    <div key={course.id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                       <span className="text-xs font-bold text-gray-400 w-6">{idx + 1}</span>
                       <div className="flex-1">
                          <label className="text-[9px] text-gray-400 block mb-1">الساعات</label>
                          <select value={course.hours} onChange={(e) => updateGpaCourse(course.id, 'hours', Number(e.target.value))} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-1 text-xs font-bold outline-none">{[1,2,3,4,5,6].map(h => <option key={h} value={h}>{h}</option>)}</select>
                       </div>
                       <div className="flex-1">
                          <label className="text-[9px] text-gray-400 block mb-1">الدرجة</label>
                          <select value={course.grade} onChange={(e) => updateGpaCourse(course.id, 'grade', Number(e.target.value))} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-1 text-xs font-bold outline-none"><option value={4.0}>A (4.00)</option><option value={3.5}>B+ (3.50)</option><option value={3.0}>B (3.00)</option><option value={2.5}>C+ (2.50)</option><option value={2.0}>C (2.00)</option><option value={1.5}>D+ (1.50)</option><option value={1.0}>D (1.00)</option><option value={0.0}>F (0.00)</option></select>
                       </div>
                       <button onClick={() => removeGpaCourse(course.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg mt-3"><Trash2 className="w-4 h-4" /></button>
                    </div>
                 ))}
              </div>
              <button onClick={addGpaCourse} className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl text-gray-500 font-bold text-xs flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"><Plus className="w-4 h-4" />إضافة مادة</button>
           </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="bg-emerald-900 text-white rounded-[2.5rem] p-6 mb-6 shadow-2xl relative overflow-hidden">
         <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
         <div className="relative z-10 flex justify-between items-start mb-6">
            <div className="flex gap-3 items-center">
               <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md border border-white/10 overflow-hidden shadow-inner"><img src={displayData?.user_photo || displayData?.profile_image} className="w-full h-full object-cover" alt="Profile" /></div>
               <div>
                  <h1 className="text-lg font-bold">{displayData?.display_name || displayData?.full_name}</h1>
                  <div className="flex items-center gap-2 mt-1"><span className="text-[10px] bg-emerald-800/50 px-2 py-0.5 rounded border border-emerald-700/50">{displayData?.semester_number ? `Sem ${displayData.semester_number}` : 'New Student'}</span><span className="text-[10px] text-emerald-200 font-mono">{displayData?.student_id || "No ID"}</span></div>
               </div>
            </div>
            <div className="flex gap-2">
               <button onClick={() => setShowIdCard(true)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors border border-white/10"><QrCode className="w-5 h-5 text-white" /></button>
               <button onClick={() => onNavigate('notifications')} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors relative border border-white/10"><Bell className="w-5 h-5 text-white" /><span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-emerald-900"></span></button>
            </div>
         </div>
         <div className="relative z-10 flex justify-between items-end bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm">
            <div><span className="text-[9px] text-emerald-300 font-bold uppercase tracking-widest block mb-1">المعدل التراكمي (CGPA)</span><span className="text-4xl font-black tracking-tighter">{displayData?.cgpa || '0.00'}</span></div>
            <div className="text-right"><span className="text-[9px] text-emerald-200 block mb-1">الساعات المنجزة</span><span className="text-xl font-bold">{displayData?.credit_hours || 0} <span className="text-[10px] opacity-70">/ 140</span></span></div>
         </div>
      </div>

      {/* Dynamic Today's Schedule */}
      <div className="mb-6">
         <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="font-bold text-gray-800 dark:text-white text-sm flex items-center gap-2"><CalendarDays className="w-4 h-4 text-emerald-600" />جدول اليوم</h3>
            <span className="text-[10px] text-gray-400 font-mono bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
         </div>
         {todaysClasses.length > 0 ? (
             <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {todaysClasses.map((cls, idx) => (
                   <div key={idx} className="min-w-[140px] p-3 rounded-2xl border flex flex-col justify-between bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 shadow-sm transition-all hover:border-emerald-200">
                      <div>
                         <div className="flex justify-between items-start mb-2"><span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">{cls.startTime}</span></div>
                         <h4 className="text-xs font-black mb-1 text-gray-800 dark:text-white truncate">{cls.subjectName}</h4>
                         <p className="text-[9px] text-gray-400">{cls.type === 'Lecture' ? 'محاضرة' : cls.type === 'Lab' ? 'معمل' : 'امتحان'}</p>
                      </div>
                      <div className="mt-3 flex items-center gap-1"><MapPin className="w-3 h-3 text-gray-400" /><span className="text-[9px] font-bold text-gray-500 truncate">{cls.location}</span></div>
                   </div>
                ))}
             </div>
         ) : (
             <div className="text-center py-8 text-gray-400 text-xs bg-white dark:bg-gray-900 rounded-[2rem] border border-dashed border-gray-200 dark:border-gray-800">لا توجد حصص في الجدول لليوم</div>
         )}
         <button onClick={() => onNavigate('calendar')} className="w-full mt-3 text-center text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline transition-all">عرض الجدول الكامل الدراسي</button>
      </div>

      {/* University Services */}
      <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-3 px-1">الخدمات الأكاديمية</h3>
      <div className="grid grid-cols-4 gap-2 mb-6">
         {[
            { id: 'gpa', label: 'حاسبة المعدل', icon: Calculator, color: 'text-pink-500 bg-pink-50 dark:bg-pink-900/20', action: () => setShowGPACalc(true) },
            { id: 'transcript', label: 'السجل', icon: FileCheck, color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
            { id: 'finance', label: 'الرسوم', icon: CreditCard, color: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' },
            { id: 'library', label: 'المكتبة', icon: Library, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20', action: () => onNavigate('docs') },
         ].map((service) => (
            <button key={service.id} onClick={service.action} className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors active:scale-95">
               <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${service.color} shadow-sm`}><service.icon className="w-5 h-5" /></div>
               <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 text-center leading-tight">{service.label}</span>
            </button>
         ))}
      </div>

      {/* Activities Section */}
      <div className="mb-6">
         <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-3 px-1">الحياة الجامعية</h3>
         {events.length > 0 && (
             <div className="flex gap-3 overflow-x-auto no-scrollbar pb-4">
                {events.map(event => (
                   <div key={event.id} className="min-w-[240px] h-32 rounded-[1.5rem] relative overflow-hidden group shadow-md shrink-0">
                      <img src={event.image || "https://images.unsplash.com/photo-1541339907198-e08759dfc3ef?w=400"} alt={event.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                      <div className="absolute bottom-3 right-3 text-white">
                         <span className="text-[9px] bg-white/20 backdrop-blur-md px-2 py-0.5 rounded mb-1 inline-block">{event.category}</span>
                         <h4 className="font-bold text-sm leading-tight">{event.title}</h4>
                         <p className="text-[9px] opacity-80 flex items-center gap-1 mt-0.5"><Calendar className="w-3 h-3" /> {event.date}</p>
                      </div>
                   </div>
                ))}
             </div>
         )}
         {polls.length > 0 && (
            <div className="grid grid-cols-2 gap-3 mt-2">
                <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[1.8rem] p-4 text-white relative overflow-hidden shadow-lg col-span-2">
                   <div className="relative z-10 flex justify-between items-center">
                      <div className="text-right">
                         <h4 className="font-black text-sm flex items-center justify-end gap-2 mb-1"><Vote className="w-4 h-4" />{polls[0].question}</h4>
                         <p className="text-[10px] text-white/70">{polls[0].candidates?.length || 0} مرشحين</p>
                      </div>
                      <button className="bg-white text-blue-700 px-4 py-1.5 rounded-xl text-[10px] font-black shadow-sm hover:bg-gray-100 transition-colors">تصويت</button>
                   </div>
                   <div className="absolute top-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -ml-10 -mt-10"></div>
                </div>
            </div>
         )}
      </div>
    </div>
  );
};

export default UniversityStudentDashboard;
