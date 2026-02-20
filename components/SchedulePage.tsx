
import React, { useState, useEffect } from 'react';
// Added Loader2 to imports
import { Calendar as CalendarIcon, Clock, Radio, Bell, User, ChevronRight, BookOpen, GraduationCap, ChevronLeft, MapPin, AlertCircle, Info, Calendar, Loader2 } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase';

interface SchedulePageProps {
  onNavigate: (page: string) => void;
  userData?: any;
}

const SchedulePage: React.FC<SchedulePageProps> = ({ onNavigate, userData }) => {
  const { t, dir, lang } = useTheme();
  
  // State
  const [schedules, setSchedules] = useState<any[]>([]);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('Sunday');
  const [hubId, setHubId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Construct Hub ID based on user type
  useEffect(() => {
      if (userData?.account_type === 'university' && userData.university_data) {
          const { university_id, college_id, department_id, semester_number } = userData.university_data;
          const batch = userData.batch_number || '1';
          const sem = userData.semester_number || '1';
          if (userData.num_hub) {
              setHubId(userData.num_hub);
          } else if (university_id && college_id && department_id) {
              setHubId(`${university_id}_${college_id}_${department_id}_${batch}_${sem}`);
          }
      } else if (userData?.account_type === 'school' && userData.num_hub) {
          setHubId(userData.num_hub);
      }
  }, [userData]);

  // Fetch Schedules from central path
  useEffect(() => {
      if (!hubId) {
          setLoading(false);
          return;
      }

      setLoading(true);
      const basePath = userData?.account_type === 'university' 
          ? `education/university/curriculum/${hubId}/schedules`
          : `education/school/primary/schedules/${hubId}`;

      const unsub = onValue(ref(db, basePath), (snap) => {
          if (snap.exists()) {
              const data = snap.val();
              const list = Object.entries(data).map(([k, v]: any) => ({
                  id: k,
                  ...v
              }));
              setSchedules(list);
              if (list.length > 0 && !activeScheduleId) {
                  setActiveScheduleId(list[0].id);
              }
          } else {
              setSchedules([]);
          }
          setLoading(false);
      });

      return () => unsub();
  }, [hubId, userData]);

  const activeSchedule = schedules.find(s => s.id === activeScheduleId);
  const dailyItems = activeSchedule?.items 
      ? Object.values(activeSchedule.items).filter((item: any) => item.day === selectedDay).sort((a: any, b: any) => (a.startTime || '').localeCompare(b.startTime || ''))
      : [];

  const weekDays = [
    { id: 'Sunday', name: t('sunday') },
    { id: 'Monday', name: t('monday') },
    { id: 'Tuesday', name: t('tuesday') },
    { id: 'Wednesday', name: t('wednesday') },
    { id: 'Thursday', name: t('thursday') },
    { id: 'Friday', name: t('friday') },
    { id: 'Saturday', name: t('saturday') },
  ];

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in transition-colors duration-300" dir={dir}>
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="p-2 bg-emerald-500/10 rounded-2xl"><CalendarIcon className="w-5 h-5 text-emerald-600" /></div>
        <div className="text-center">
            <h1 className="text-xl font-black text-gray-800 dark:text-white">{t('study_schedule')}</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{activeSchedule?.info?.name || 'قائمة الجداول'}</p>
        </div>
        <button onClick={() => onNavigate('notifications')} className="p-2 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-400"><Bell className="w-5 h-5" /></button>
      </div>

      {/* Multiple Schedule Selector */}
      {schedules.length > 1 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 pb-2">
              {schedules.map(sch => (
                  <button
                    key={sch.id}
                    onClick={() => setActiveScheduleId(sch.id)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all border ${activeScheduleId === sch.id ? 'bg-gray-900 text-white border-gray-900 shadow-lg' : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-100 dark:border-gray-700'}`}
                  >
                      {sch.info?.name}
                  </button>
              ))}
          </div>
      )}

      {/* Active Schedule Info */}
      {activeSchedule && (
          <div className="bg-white dark:bg-gray-900 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-800 mb-6 shadow-sm">
              <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">{activeSchedule.ui?.icon || '📅'}</div>
                      <h3 className="font-black text-gray-800 dark:text-white text-sm">{activeSchedule.info?.name}</h3>
                  </div>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-2 py-1 rounded-lg font-black uppercase">{activeSchedule.info?.type}</span>
              </div>
              <p className="text-[10px] text-gray-400 font-bold leading-relaxed">{activeSchedule.info?.major} • {activeSchedule.info?.college}</p>
          </div>
      )}

      {/* Week Day Picker */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 pb-2">
         {weekDays.map((day) => (
            <button 
              key={day.id}
              onClick={() => setSelectedDay(day.id)}
              className={`flex flex-col items-center justify-center min-w-[70px] h-16 rounded-[1.5rem] transition-all border-2
                ${selectedDay === day.id 
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xl shadow-emerald-500/20 scale-105' 
                  : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-transparent hover:border-emerald-200'}
              `}
            >
               <span className={`text-[10px] font-black ${selectedDay === day.id ? 'text-white/90' : 'text-gray-400'}`}>
                  {day.name}
               </span>
            </button>
         ))}
      </div>

      {/* Lessons List */}
      <div className="space-y-4">
         {loading ? (
             <div className="flex flex-col items-center justify-center py-20 opacity-50"><Loader2 className="w-10 h-10 animate-spin text-emerald-500 mb-2" /><p className="text-xs font-black">جاري تحديث البيانات...</p></div>
         ) : dailyItems.length > 0 ? (
            dailyItems.map((item: any, idx: number) => (
               <div key={idx} className="bg-white dark:bg-gray-900 rounded-[2rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800 relative overflow-hidden group hover:border-emerald-200 transition-all">
                  <div className={`absolute top-0 right-0 w-1.5 h-full ${item.type === 'Exam' ? 'bg-red-500' : item.type === 'Lab' ? 'bg-blue-500' : 'bg-emerald-500'}`}></div>
                  <div className="flex justify-between items-start mb-4">
                     <div className="text-right">
                        <h3 className="text-sm font-black text-gray-800 dark:text-white mb-1">{item.subjectName}</h3>
                        <div className="flex items-center justify-end gap-1.5">
                            <p className="text-[10px] text-gray-400 font-bold">{item.instructor}</p>
                            <User className="w-3 h-3 text-gray-300" />
                        </div>
                        {item.location && (
                            <div className="flex items-center justify-end gap-1.5 mt-1">
                                <p className="text-[10px] text-gray-400 font-bold">{item.location}</p>
                                <MapPin className="w-3 h-3 text-gray-300" />
                            </div>
                        )}
                     </div>
                     <div className="flex flex-col items-start gap-2">
                        <div className="bg-gray-100 dark:bg-gray-800 text-gray-500 px-3 py-1 rounded-full text-[9px] font-black">{item.type || 'محاضرة'}</div>
                        <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-black mt-1 dir-ltr"><Clock className="w-3.5 h-3.5" /><span>{item.startTime} - {item.endTime}</span></div>
                     </div>
                  </div>
               </div>
            ))
         ) : (
            <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-10 text-center border border-dashed border-gray-200 dark:border-gray-800">
               <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4"><Calendar className="w-8 h-8 text-gray-200 dark:text-gray-700" /></div>
               <h3 className="font-black text-gray-400 text-sm">لا توجد حصص مجدولة لهذا اليوم</h3>
            </div>
         )}
      </div>
    </div>
  );
};

export default SchedulePage;
