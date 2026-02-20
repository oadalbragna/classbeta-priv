import React, { useState } from 'react';
import { 
  ChevronDown, ChevronUp, Clock, MapPin, Download, 
  Video, Edit3, FileText, CheckCircle, Radio, Bell, 
  BellRing, CheckSquare, Square, CalendarClock
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface DocumentsPageProps {
  onNavigate: (page: string) => void;
}

const DocumentsPage: React.FC<DocumentsPageProps> = ({ onNavigate }) => {
  const { t, dir } = useTheme();
  const [selectedDate, setSelectedDate] = useState(20);
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<number | null>(2);
  
  // States for interactive features
  const [completedIds, setCompletedIds] = useState<number[]>([1]);
  const [reminderIds, setReminderIds] = useState<number[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({
    2: ""
  });

  const weekDays = [
    { day: t('thursday'), date: 23 },
    { day: t('wednesday'), date: 22 },
    { day: t('tuesday'), date: 21, hasDot: true },
    { day: t('monday'), date: 20, active: true, hasDot: true },
    { day: t('sunday'), date: 19 },
  ];

  const filters = [
    { id: 'all', label: t('filter_all') },
    { id: 'finished', label: t('filter_finished') },
    { id: 'upcoming', label: t('filter_upcoming') },
    { id: 'live', label: t('filter_live') },
  ];

  const lectures = [
    {
      id: 1,
      title: "قواعد البيانات",
      instructor: "أ. ندي",
      time: "08:00 AM",
      status: t('filter_finished'),
      type: "finished"
    },
    {
      id: 2,
      title: "برمجة متقدمة (Java)",
      instructor: "د. محمد عبيد",
      status: t('filter_live'),
      type: "live",
      location: "قاعة افتراضية 1",
      timeRange: "09:00 AM - 11:00 AM",
      desc: "شرح مفاهيم الوراثة وتعدد الأشكال (Polymorphism).",
      attachments: [
        { name: "أكواد المحاضرة.zip", size: "1.2 MB" },
        { name: "شرح_الوراثة.pdf", size: "3.5 MB" }
      ]
    },
    {
      id: 3,
      title: "الرياضيات المتقطعة",
      instructor: "د. الصديق مبارك الصديق",
      time: "01:00 PM",
      status: t('filter_upcoming'),
      type: "upcoming"
    },
    {
        id: 4,
        title: "مشروع التخرج - جلسة نقاش",
        instructor: "لجنة الإشراف",
        time: "TBA",
        status: t('filter_upcoming'),
        type: "upcoming",
        unspecified: true
      }
  ];

  const toggleComplete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompletedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleReminder = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setReminderIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleNoteChange = (id: number, val: string) => {
    setNotes(prev => ({ ...prev, [id]: val }));
  };

  const getStatusColor = (type: string) => {
    switch(type) {
      case 'live': return 'text-red-500 bg-red-50 dark:bg-red-900/30';
      case 'finished': return 'text-gray-400 bg-gray-50 dark:bg-gray-800';
      case 'upcoming': return 'text-blue-500 bg-blue-50 dark:bg-blue-900/30';
      default: return 'text-gray-400';
    }
  };

  const getBorderColor = (type: string) => {
    switch(type) {
      case 'live': return 'border-t-4 border-t-red-400';
      case 'finished': return 'border-t-4 border-t-gray-300 dark:border-t-gray-600';
      case 'upcoming': return 'border-t-4 border-t-blue-400';
      default: return '';
    }
  }

  // Filter Logic
  const filteredLectures = lectures.filter(l => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'finished') return l.type === 'finished';
    if (activeFilter === 'upcoming') return l.type === 'upcoming';
    if (activeFilter === 'live') return l.type === 'live';
    return true;
  });

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in transition-colors duration-300">
      
      {/* Top Calendar Strip */}
      <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
        <div className={`flex justify-between items-center overflow-x-auto no-scrollbar gap-2 px-1 ${dir === 'rtl' ? 'flex-row-reverse' : 'flex-row'}`}>
          {weekDays.map((item) => (
            <div 
              key={item.date}
              onClick={() => setSelectedDate(item.date)}
              className={`flex flex-col items-center justify-center min-w-[62px] py-4 rounded-2xl cursor-pointer transition-all
                ${selectedDate === item.date ? 'bg-primary text-white shadow-xl scale-105' : 'text-gray-400 dark:text-gray-500'}
              `}
            >
              <span className={`text-[11px] font-bold mb-1 ${selectedDate === item.date ? 'opacity-90' : 'opacity-60'}`}>{item.day}</span>
              <span className="text-2xl font-black">{item.date}</span>
              {item.hasDot && (
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 ${selectedDate === item.date ? 'bg-white' : 'bg-primary'}`}></div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className={`flex gap-2 mb-6 overflow-x-auto no-scrollbar ${dir === 'rtl' ? 'flex-row-reverse' : 'flex-row'}`}>
        {filters.map(f => (
          <button 
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`px-7 py-2.5 rounded-2xl text-xs font-black transition-all border
              ${activeFilter === f.id 
                ? 'bg-gray-800 dark:bg-gray-700 text-white border-gray-800 dark:border-gray-700 shadow-lg' 
                : 'bg-white dark:bg-gray-900 text-gray-400 dark:text-gray-500 border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800'}
            `}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Section Title */}
      <div className={`flex items-center gap-2 mb-5 px-1 ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
        <h2 className="font-black text-gray-800 dark:text-white text-sm">{t('today_lectures')}</h2>
        <div className="w-2.5 h-2.5 bg-primary rounded-full"></div>
      </div>

      {/* Lectures List */}
      <div className="space-y-5">
        {filteredLectures.map((lecture) => {
          const isCompleted = completedIds.includes(lecture.id);
          const hasReminder = reminderIds.includes(lecture.id);

          return (
            <div 
              key={lecture.id} 
              className={`bg-white dark:bg-gray-900 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden transition-all duration-300
                ${expandedId === lecture.id ? 'ring-4 ring-gray-100 dark:ring-gray-800 scale-[1.01]' : 'hover:border-primary/20'}
                ${getBorderColor(lecture.type)}
                ${isCompleted ? 'opacity-70 bg-gray-50 dark:bg-gray-900/50' : ''}
              `}
            >
              {/* Header Area */}
              <div 
                className="p-5 flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedId(expandedId === lecture.id ? null : lecture.id)}
              >
                <div className="flex items-center gap-2">
                  {expandedId === lecture.id ? <ChevronUp className="w-5 h-5 text-gray-300" /> : <ChevronDown className="w-5 h-5 text-gray-300" />}
                  
                  {/* Status Tag */}
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black ${getStatusColor(lecture.type)} shadow-sm`}>
                    {lecture.type === 'live' && <Radio className="w-3.5 h-3.5 animate-pulse" />}
                    {lecture.type === 'finished' && <CheckCircle className="w-3.5 h-3.5" />}
                    {lecture.type === 'upcoming' && <Clock className="w-3.5 h-3.5" />}
                    <span>{lecture.status}</span>
                  </div>

                  {/* Quick Controls */}
                  <div className="flex items-center gap-1">
                     <button 
                        onClick={(e) => toggleComplete(lecture.id, e)} 
                        className={`p-1.5 rounded-lg transition-colors ${isCompleted ? 'text-green-500 bg-green-50 dark:bg-green-900/30' : 'text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                        title="مكتمل"
                     >
                        {isCompleted ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                     </button>
                     {lecture.type === 'upcoming' && (
                        <button 
                            onClick={(e) => toggleReminder(lecture.id, e)}
                            className={`p-1.5 rounded-lg transition-colors ${hasReminder ? 'text-primary bg-primary/10 dark:bg-primary/20' : 'text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                        >
                            {hasReminder ? <BellRing className="w-4 h-4 animate-bounce" /> : <Bell className="w-4 h-4" />}
                        </button>
                     )}
                  </div>
                </div>

                <div className={`${dir === 'rtl' ? 'text-right' : 'text-left'} flex-1`}>
                  <h3 className={`font-black text-gray-800 dark:text-white text-[15px] ${isCompleted ? 'line-through' : ''}`}>{lecture.title}</h3>
                  <div className={`flex items-center gap-1.5 mt-1 ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
                    {lecture.unspecified ? (
                        <span className="text-[10px] text-orange-400 font-black flex items-center gap-1">
                            TBA <CalendarClock className="w-3 h-3" />
                        </span>
                    ) : (
                        <span className="text-[11px] text-gray-400 dark:text-gray-500 font-bold dir-ltr">{lecture.time}</span>
                    )}
                    <span className="w-1 h-1 bg-gray-200 dark:bg-gray-700 rounded-full"></span>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 font-bold">{lecture.instructor}</p>
                  </div>
                </div>
              </div>

              {/* Expanded Content */}
              {expandedId === lecture.id && (
                <div className="px-5 pb-6 space-y-5 animate-slide-up">
                  {/* Location & Time Info */}
                  <div className="flex gap-3">
                    <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl flex items-center justify-center gap-2 border border-gray-100/50 dark:border-gray-700">
                        <span className="text-[11px] font-black text-gray-500 dark:text-gray-400 dir-ltr">{lecture.timeRange || 'TBA'}</span>
                        <Clock className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl flex items-center justify-center gap-2 border border-gray-100/50 dark:border-gray-700">
                        <span className="text-[11px] font-black text-gray-500 dark:text-gray-400">{lecture.location || 'Online'}</span>
                        <MapPin className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  {/* Description */}
                  <div className="bg-gray-50/50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100/50 dark:border-gray-700">
                    <p className={`text-[12px] text-gray-600 dark:text-gray-300 leading-relaxed font-bold opacity-80 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
                      {lecture.desc || "No description available."}
                    </p>
                  </div>

                  {/* Personal Notes (Interactive) */}
                  <div className={`bg-yellow-50/40 dark:bg-yellow-900/10 border border-yellow-100/60 dark:border-yellow-900/30 rounded-[2rem] p-5 relative ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
                    <div className={`flex items-center gap-2 mb-3 ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
                        <h4 className="text-[12px] font-black text-yellow-700 dark:text-yellow-500">{t('my_notes')}</h4>
                        <FileText className="w-4 h-4 text-yellow-600 dark:text-yellow-500" />
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-1 border border-yellow-100/40 dark:border-gray-700 shadow-inner group transition-all">
                        <textarea 
                            value={notes[lecture.id] || ""}
                            onChange={(e) => handleNoteChange(lecture.id, e.target.value)}
                            className={`w-full bg-transparent p-3 text-[11px] text-gray-700 dark:text-white font-bold placeholder:text-gray-300 dark:placeholder:text-gray-600 outline-none resize-none min-h-[100px] ${dir === 'rtl' ? 'text-right' : 'text-left'}`}
                            placeholder={t('write_note')}
                        ></textarea>
                        <div className={`absolute bottom-7 pointer-events-none ${dir === 'rtl' ? 'left-7' : 'right-7'}`}>
                          <Edit3 className="w-4 h-4 text-yellow-400 opacity-60 group-focus-within:opacity-100" />
                        </div>
                    </div>
                  </div>

                  {/* Attachments Section */}
                  {lecture.attachments && (
                    <div className="space-y-3">
                        <p className={`text-[11px] text-gray-400 font-black px-1 uppercase tracking-wider ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>{t('attached_files')}</p>
                        {lecture.attachments.map((file, i) => (
                        <div key={i} className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-2xl flex items-center justify-between group hover:border-primary/20 transition-all shadow-sm">
                            <div className="w-10 h-10 bg-primary/5 dark:bg-primary/20 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all cursor-pointer shadow-inner">
                                <Download className="w-5 h-5" />
                            </div>
                            <div className={`${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
                                <p className="text-xs font-black text-gray-700 dark:text-gray-200">{file.name}</p>
                                <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">{file.size}</p>
                            </div>
                        </div>
                        ))}
                    </div>
                  )}

                  {/* Action Button */}
                  {lecture.type === 'live' && (
                    <button 
                        onClick={() => onNavigate('live-class')}
                        className="w-full bg-[#EF4444] text-white py-5 rounded-[1.8rem] font-black text-sm flex items-center justify-center gap-3 shadow-xl shadow-red-500/30 active:scale-[0.98] transition-all mt-4"
                    >
                        <Video className="w-6 h-6" />
                        <span>{t('join_live')}</span>
                    </button>
                  )}
                  
                  {lecture.type === 'upcoming' && !lecture.unspecified && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 p-4 rounded-[1.5rem] text-center">
                        <p className="text-[11px] text-blue-700 dark:text-blue-400 font-black">Class starts soon • Turn on notifications</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        
        {filteredLectures.length === 0 && (
            <div className="text-center py-20 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-800">
                <CalendarClock className="w-12 h-12 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
                <h4 className="font-black text-gray-400 text-sm">{t('no_lectures')}</h4>
            </div>
        )}
      </div>
    </div>
  );
};

export default DocumentsPage;