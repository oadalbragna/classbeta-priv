import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronDown, ChevronUp, Clock, MapPin, Download, 
  Video, Edit3, FileText, CheckCircle, Radio, Bell, 
  BellRing, CheckSquare, Square, CalendarClock, TrendingUp,
  Target, Zap, Layout, ArrowRight, ArrowLeft
} from 'lucide-react';
import { ref, onValue, set, update, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface DailyPlannerPageProps {
  onBack: () => void;
  onNavigate: (page: string, data?: any) => void;
  userData: any;
}

const DailyPlannerPage: React.FC<DailyPlannerPageProps> = ({ onBack, onNavigate, userData }) => {
  const { t, dir } = useTheme();
  
  // Day selection logic
  const today = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'satday'];
  const [selectedDayName, setSelectedDayName] = useState<string>(dayNames[today.getDay()]);
  
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // Data States
  const [lectures, setLectures] = useState<any[]>([]);
  const [personalData, setPersonalData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  const uid = userData?.user_id || userData?.uid;
  const numHub = userData?.num_hub;

  // 1. Fetch Schedule from Hub
  useEffect(() => {
    if (!numHub) {
        setLoading(false);
        return;
    }

    const stage = numHub.startsWith('1') ? 'primary' : numHub.startsWith('2') ? 'intermediate' : 'secondary';
    const scheduleRef = ref(db, `edu/school/${stage}/schedule/${numHub}/${selectedDayName}`);

    const unsub = onValue(scheduleRef, (snap) => {
        if (snap.exists()) {
            const data = snap.val();
            const list = Object.entries(data).map(([id, val]: [string, any]) => ({
                id,
                ...val,
                type: val.isLive ? 'live' : 'standard'
            })).sort((a, b) => a.time.localeCompare(b.time));
            setLectures(list);
        } else {
            setLectures([]);
        }
        setLoading(false);
    });

    return () => unsub();
  }, [numHub, selectedDayName]);

  // 2. Fetch Personal Notes & Status
  useEffect(() => {
    if (!uid) return;
    const notesRef = ref(db, `sys/users/notes/${uid}`);
    const unsub = onValue(notesRef, (snap) => {
        if (snap.exists()) setPersonalData(snap.val());
        else setPersonalData({});
    });
    return () => unsub();
  }, [uid]);

  // --- Helpers ---
  const toggleStatus = async (lectureId: string, field: 'completed' | 'reminder') => {
      const current = personalData[lectureId]?.[field] || false;
      const path = `sys/users/notes/${uid}/${lectureId}/${field}`;
      await set(ref(db, path), !current);
  };

  const saveNote = async (lectureId: string, text: string) => {
      const path = `sys/users/notes/${uid}/${lectureId}/note`;
      await set(ref(db, path), text);
  };

  const getStatus = (lecture: any) => {
      const now = new Date();
      const [h, m] = lecture.time.split(':').map(Number);
      const lectureTime = new Date();
      lectureTime.setHours(h, m, 0);

      const isFinished = personalData[lecture.id]?.completed;
      if (isFinished) return 'finished';
      
      const diff = (now.getTime() - lectureTime.getTime()) / (1000 * 60);
      if (diff >= 0 && diff < 60) return 'live';
      if (diff >= 60) return 'finished';
      return 'upcoming';
  };

  const stats = useMemo(() => {
      const total = lectures.length;
      const completed = lectures.filter(l => personalData[l.id]?.completed).length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { total, completed, pct };
  }, [lectures, personalData]);

  const filteredLectures = useMemo(() => {
      return lectures.filter(l => {
          const status = getStatus(l);
          if (activeFilter === 'all') return true;
          return status === activeFilter;
      });
  }, [lectures, activeFilter, personalData]);

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in transition-colors duration-300">
      
      {/* Header & Stats */}
      <div className="flex justify-between items-center mb-6">
         <button onClick={onBack} className="p-2.5 bg-white dark:bg-gray-900 rounded-2xl shadow-sm text-gray-400">
            <ArrowRight className={`w-5 h-5 ${dir === 'rtl' ? '' : 'rotate-180'}`} />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">المنظم اليومي</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Daily Academic Planner</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary border border-primary/5">
            <Zap className="w-6 h-6" />
         </div>
      </div>

      {/* Progress Dashboard */}
      <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-6 shadow-sm border border-gray-100 dark:border-gray-800 mb-6 relative overflow-hidden group">
         <div className="absolute -top-10 -left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors"></div>
         <div className="relative z-10">
            <div className="flex justify-between items-end mb-4">
                <div className="text-left">
                    <span className="block text-2xl font-black text-primary">{stats.pct}%</span>
                    <span className="text-[9px] text-gray-400 font-bold uppercase">إنجاز اليوم</span>
                </div>
                <div className="text-right">
                    <h3 className="text-sm font-black text-gray-800 dark:text-white">أهلاً، {userData?.display_name?.split(' ')[0]}</h3>
                    <p className="text-[10px] text-gray-400 font-bold">لديك {stats.total - stats.completed} مهام متبقية</p>
                </div>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all duration-1000 ease-out" style={{ width: `${stats.pct}%` }}></div>
            </div>
         </div>
      </div>

      {/* Days Selection Strip */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 pb-2">
          {dayNames.map((d) => (
              <button 
                key={d}
                onClick={() => setSelectedDayName(d)}
                className={`min-w-[80px] py-3 rounded-2xl text-[10px] font-black uppercase transition-all border ${selectedDayName === d ? 'bg-gray-900 text-white border-gray-900 shadow-xl' : 'bg-white dark:bg-gray-900 text-gray-400 border-gray-100 dark:border-gray-800'}`}
              >
                  {t(d)}
              </button>
          ))}
      </div>

      {/* Lectures List */}
      <div className="space-y-4">
        {filteredLectures.map((lecture) => {
          const status = getStatus(lecture);
          const pData = personalData[lecture.id] || {};
          const isExpanded = expandedId === lecture.id;

          return (
            <div 
              key={lecture.id} 
              className={`bg-white dark:bg-gray-900 rounded-[2.2rem] border transition-all duration-300 overflow-hidden ${isExpanded ? 'border-primary shadow-xl scale-[1.02]' : 'border-gray-100 dark:border-gray-800 opacity-90'}`}
            >
              <div 
                className="p-5 flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : lecture.id)}
              >
                <div className="flex items-center gap-2">
                    {status === 'live' && <div className="w-2 h-2 bg-red-500 rounded-full animate-ping"></div>}
                    <div className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase ${status === 'live' ? 'bg-red-50 text-red-500' : status === 'finished' ? 'bg-gray-50 text-gray-400' : 'bg-blue-50 text-blue-500'}`}>
                        {status}
                    </div>
                </div>
                
                <div className="text-right flex-1 px-4">
                    <h3 className={`font-black text-gray-800 dark:text-white text-sm ${pData.completed ? 'line-through opacity-50' : ''}`}>{lecture.subject}</h3>
                    <p className="text-[10px] text-gray-400 font-bold">{lecture.teacher} • {lecture.time}</p>
                </div>

                <div className="flex gap-1">
                    <button 
                        onClick={(e) => { e.stopPropagation(); toggleStatus(lecture.id, 'completed'); }}
                        className={`p-2 rounded-xl transition-all ${pData.completed ? 'bg-green-500 text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-300'}`}
                    >
                        <CheckSquare className="w-4 h-4" />
                    </button>
                </div>
              </div>

              {isExpanded && (
                  <div className="px-6 pb-6 space-y-5 animate-slide-up">
                      <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl text-[11px] font-bold text-gray-500 dark:text-gray-400 leading-relaxed text-right">
                          {lecture.topic || 'لا يوجد وصف إضافي لهذه المحاضرة.'}
                      </div>

                      <div className="space-y-2">
                          <div className="flex items-center justify-end gap-2 mb-2">
                              <span className="text-[10px] font-black text-yellow-600">ملاحظاتي الشخصية</span>
                              <FileText className="w-4 h-4 text-yellow-500" />
                          </div>
                          <textarea 
                            value={pData.note || ''}
                            onChange={(e) => saveNote(lecture.id, e.target.value)}
                            placeholder="اكتب ملاحظاتك هنا..."
                            className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[1.5rem] p-4 text-xs font-bold text-right outline-none focus:ring-2 focus:ring-yellow-400/20 dark:text-white"
                            rows={3}
                          />
                      </div>

                      {status === 'live' && (
                          <button 
                            onClick={() => onNavigate('live-class', lecture)}
                            className="w-full py-4 bg-red-600 text-white rounded-[1.5rem] font-black text-sm shadow-xl shadow-red-600/20 flex items-center justify-center gap-3 animate-pulse"
                          >
                              <Radio className="w-5 h-5" />
                              انضم للبث الآن
                          </button>
                      )}
                  </div>
              )}
            </div>
          );
        })}

        {filteredLectures.length === 0 && (
            <div className="text-center py-20 opacity-30">
                <CalendarClock className="w-16 h-16 mx-auto mb-4" />
                <p className="font-black text-sm uppercase">لا توجد محاضرات في هذا اليوم</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default DailyPlannerPage;
