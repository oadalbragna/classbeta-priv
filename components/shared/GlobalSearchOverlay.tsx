
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, X, BookOpen, PlayCircle, FileQuestion, Library, 
  ArrowLeft, ArrowRight, User, Zap, Clock, Star, ExternalLink,
  ChevronLeft, ChevronRight, Filter, Bookmark, GraduationCap
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface GlobalSearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: string, data?: any) => void;
  userData: any;
  dataSources: {
    subjects?: any[];
    lessons?: any[];
    exams?: any[];
    docs?: any[];
    liveSessions?: any[];
  };
}

const GlobalSearchOverlay: React.FC<GlobalSearchOverlayProps> = ({ 
  isOpen, 
  onClose, 
  onNavigate, 
  userData,
  dataSources 
}) => {
  const { dir } = useTheme();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // التأكد من أن التمرير يعمل داخل الواجهة حتى لو كانت الخلفية مغلقة
      const root = document.getElementById('root');
      if (root) root.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
      const root = document.getElementById('root');
      if (root) root.style.overflow = 'auto';
      setQuery('');
      setActiveTab('all');
    }

    return () => {
      document.body.style.overflow = 'auto';
      const root = document.getElementById('root');
      if (root) root.style.overflow = 'auto';
    };
  }, [isOpen]);

  const filteredResults = useMemo(() => {
    if (!query.trim()) return { subjects: [], lessons: [], exams: [], docs: [], live: [] };

    const q = query.toLowerCase();
    
    const subjects = (dataSources.subjects || []).filter(item => 
      item.name?.toLowerCase().includes(q) || item.code?.toLowerCase().includes(q)
    );

    const lessons = (dataSources.lessons || []).filter(item => 
      item.title?.toLowerCase().includes(q) || item.subjectName?.toLowerCase().includes(q)
    );

    const exams = (dataSources.exams || []).filter(item => 
      item.title?.toLowerCase().includes(q) || item.subjectName?.toLowerCase().includes(q)
    );

    const docs = (dataSources.docs || []).filter(item => 
      item.title?.toLowerCase().includes(q) || item.subjectName?.toLowerCase().includes(q)
    );

    const live = (dataSources.liveSessions || []).filter(item => 
      item.subject?.toLowerCase().includes(q) || item.teacher?.toLowerCase().includes(q)
    );

    return { subjects, lessons, exams, docs, live };
  }, [query, dataSources]);

  const totalResults = Object.values(filteredResults).reduce((acc, curr) => acc + curr.length, 0);

  if (!isOpen) return null;

  const ResultCard = ({ title, sub, icon: Icon, color, onClick, type }: any) => (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center gap-4 active:scale-95 transition-all group"
    >
      <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center shrink-0`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="flex-1 text-right">
        <div className="flex justify-between items-start">
            <span className="text-[8px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full uppercase tracking-widest">{type}</span>
            <ChevronLeft className={`w-4 h-4 text-gray-300 group-hover:text-primary transition-colors ${dir === 'rtl' ? '' : 'rotate-180'}`} />
        </div>
        <h4 className="font-black text-gray-800 dark:text-white text-sm mt-1 line-clamp-1">{title}</h4>
        <p className="text-[10px] text-gray-400 font-bold">{sub}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[200] bg-white dark:bg-gray-950 flex flex-col animate-fade-in" dir={dir}>
      {/* Search Header */}
      <div className="px-6 pt-12 pb-6 bg-white dark:bg-gray-900 shadow-sm z-10 shrink-0 border-b dark:border-gray-800">
        <div className="flex items-center gap-4 mb-6">
            <button 
                onClick={onClose} 
                className="p-3 bg-gray-100 dark:bg-gray-800 rounded-2xl text-gray-500 hover:text-primary transition-all active:scale-90"
            >
                {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
            </button>
            <div className="flex-1 relative">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                    autoFocus
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ابحث عن دروس، اختبارات، أو مواد..."
                    className="w-full h-14 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl px-5 pr-12 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all dark:text-white"
                />
                {query && (
                    <button 
                        onClick={() => setQuery('')}
                        className="absolute left-4 top-1/2 -translate-y-1/2 p-1 bg-gray-200 dark:bg-gray-700 rounded-full text-gray-500"
                    >
                        <X className="w-3 h-3" />
                    </button>
                )}
            </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
                { id: 'all', label: 'الكل', count: totalResults },
                { id: 'subjects', label: 'المواد', count: filteredResults.subjects.length },
                { id: 'lessons', label: 'الدروس', count: filteredResults.lessons.length },
                { id: 'exams', label: 'الاختبارات', count: filteredResults.exams.length },
                { id: 'docs', label: 'المكتبة', count: filteredResults.docs.length },
                { id: 'live', label: 'البث المباشر', count: filteredResults.live.length }
            ].map(tab => (
                <button 
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-5 py-2.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all border flex items-center gap-2 ${
                        activeTab === tab.id 
                        ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                        : 'bg-white dark:bg-gray-800 text-gray-400 border-gray-100 dark:border-gray-700'
                    }`}
                >
                    {tab.label}
                    {tab.count > 0 && <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${activeTab === tab.id ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-700'}`}>{tab.count}</span>}
                </button>
            ))}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 overscroll-contain touch-pan-y pb-32">
        {!query.trim() ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                <div className="w-24 h-24 bg-gray-50 dark:bg-gray-900 rounded-[3rem] flex items-center justify-center text-gray-200">
                    <Search className="w-12 h-12" />
                </div>
                <div>
                    <h3 className="text-base font-black text-gray-800 dark:text-white">ماذا تريد أن تتعلم اليوم؟</h3>
                    <p className="text-[11px] text-gray-400 font-bold mt-1">ابحث عن أي شيء في رحلتك التعليمية</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3 w-full max-w-[280px] mt-8">
                    {['رياضيات', 'فيزياء', 'لغة عربية', 'اختبارات'].map(tag => (
                        <button 
                            key={tag} 
                            onClick={() => setQuery(tag)}
                            className="p-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl text-[10px] font-black text-gray-500 hover:text-primary hover:border-primary/30 transition-all"
                        >
                            #{tag}
                        </button>
                    ))}
                </div>
            </div>
        ) : totalResults === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                <div className="w-24 h-24 bg-red-50 dark:bg-red-950/20 rounded-[3rem] flex items-center justify-center text-red-200">
                    <X className="w-12 h-12" />
                </div>
                <div>
                    <h3 className="text-base font-black text-gray-800 dark:text-white">لم نجد أي نتائج لبحثك</h3>
                    <p className="text-[11px] text-gray-400 font-bold mt-1">تأكد من كتابة الكلمات بشكل صحيح أو جرب كلمات أخرى</p>
                </div>
                <button onClick={() => setQuery('')} className="text-primary text-xs font-black px-6 py-3 bg-primary/10 rounded-2xl">مسح البحث</button>
            </div>
        ) : (
            <div className="space-y-6">
                {(activeTab === 'all' || activeTab === 'subjects') && filteredResults.subjects.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1">
                            <BookOpen className="w-4 h-4 text-primary" />
                            <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-tighter">المواد الدراسية</h3>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            {filteredResults.subjects.map(item => (
                                <ResultCard 
                                    key={item.id}
                                    type="مادة"
                                    title={item.name}
                                    sub={item.code || 'مقرر دراسي'}
                                    icon={BookOpen}
                                    color="bg-blue-50 text-blue-500"
                                    onClick={() => onNavigate('course-syllabus', item)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {(activeTab === 'all' || activeTab === 'lessons') && filteredResults.lessons.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1">
                            <PlayCircle className="w-4 h-4 text-primary" />
                            <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-tighter">الدروس التعليمية</h3>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            {filteredResults.lessons.map(item => (
                                <ResultCard 
                                    key={item.id}
                                    type="درس"
                                    title={item.title}
                                    sub={item.subjectName}
                                    icon={PlayCircle}
                                    color="bg-green-50 text-green-500"
                                    onClick={() => onNavigate('lecture-view', item)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {(activeTab === 'all' || activeTab === 'exams') && filteredResults.exams.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1">
                            <FileQuestion className="w-4 h-4 text-primary" />
                            <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-tighter">الاختبارات والتحديات</h3>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            {filteredResults.exams.map(item => (
                                <ResultCard 
                                    key={item.id}
                                    type="اختبار"
                                    title={item.title}
                                    sub={item.subjectName}
                                    icon={Zap}
                                    color="bg-purple-50 text-purple-500"
                                    onClick={() => onNavigate('quiz-page', item)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {(activeTab === 'all' || activeTab === 'docs') && filteredResults.docs.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1">
                            <Library className="w-4 h-4 text-primary" />
                            <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-tighter">المكتبة الرقمية</h3>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            {filteredResults.docs.map(item => (
                                <ResultCard 
                                    key={item.id}
                                    type="مستند"
                                    title={item.title}
                                    sub={item.subjectName}
                                    icon={Library}
                                    color="bg-amber-50 text-amber-500"
                                    onClick={() => onNavigate('lecture-view', item)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {(activeTab === 'all' || activeTab === 'live') && filteredResults.live.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1">
                            <Clock className="w-4 h-4 text-primary" />
                            <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-tighter">البث المباشر</h3>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            {filteredResults.live.map(item => (
                                <ResultCard 
                                    key={item.id}
                                    type="بث مباشر"
                                    title={item.subject}
                                    sub={item.teacher}
                                    icon={Clock}
                                    color="bg-red-50 text-red-500"
                                    onClick={() => onNavigate('live-class', item)}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

export default GlobalSearchOverlay;
