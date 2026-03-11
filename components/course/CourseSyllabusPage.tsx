import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  ArrowRight, ChevronDown, ChevronUp, PlayCircle, CheckCircle, Lock, 
  FileText, Clock, PenTool, Award, HelpCircle, MessageCircle, BookOpen, 
  Loader2, Briefcase, Paperclip, Download, ExternalLink, Code, Layers, 
  X, Image as ImageIcon, Music, Terminal, Eye, Zap, Video, Copy, Check,
  FastForward, RotateCcw, Maximize2, AlertTriangle
} from 'lucide-react';
import { ref, onValue, get } from 'firebase/database';
import { db } from '../../firebase';

interface CourseSyllabusPageProps {
  onBack: () => void;
  onNavigateToLesson: (lessonData: any) => void;
  onNavigateToAssignment?: () => void;
  onNavigateToCertificate?: () => void;
  onNavigateToQuiz?: (quizData: any) => void;
  subjectData?: any; 
  userData?: any;
}

const CourseSyllabusPage: React.FC<CourseSyllabusPageProps> = ({ 
  onBack, onNavigateToLesson, onNavigateToAssignment, onNavigateToCertificate, onNavigateToQuiz, subjectData, userData
}) => {
  const [expandedUnit, setExpandedUnit] = useState<string | null>('default');
  const [loading, setLoading] = useState(true);
  
  // Content States
  const [content, setContent] = useState<{
    lessons: any[],
    assignments: any[],
    projects: any[],
    quizzes: any[],
    resources: any[],
    schedule: any[],
    lectures: any[],
    documents: any[],
    summaries: any[]
  }>({
    lessons: [], assignments: [], projects: [], quizzes: [],
    resources: [], schedule: [], lectures: [], documents: [], summaries: []
  });

  // Resource Viewer State
  const [viewingResource, setViewingResource] = useState<any | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [videoSpeed, setVideoSpeed] = useState(1);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());

  const openResource = (resource: any) => {
    setViewingResource(resource);
  };

  // --- 1. Routing Logic (Context-Aware) ---
  const getDataPath = useCallback(() => {
    if (!subjectData?.id) return null;
    if (subjectData.contextType === 'learner' || subjectData.type === 'learner') {
        return `edu/learner/hub/${subjectData.categoryId}/tracks/${subjectData.trackId}/subjects/${subjectData.id}`;
    }
    const hubId = subjectData.parentId || subjectData.grade || subjectData.num_hub;
    if (!hubId) return null;
    const isSchool = /^\d/.test(hubId) || subjectData.contextType === 'school';
    const basePath = isSchool ? 'sch' : 'univ';
    return `${basePath}/subjects/${hubId}/${subjectData.id}`;
  }, [subjectData]);

  // --- 2. Progress Tracker ---
  useEffect(() => {
    if (!userData?.user_id || !subjectData?.id) return;
    const hubId = subjectData.parentId || subjectData.grade || subjectData.num_hub;
    const contextId = subjectData.contextType || (/^\d/.test(hubId) ? 'school' : 'university');
    
    const progressRef = ref(db, `edu/learner/progress/${userData.user_id}/${contextId}/${subjectData.id}/completed_lessons`);
    const unsub = onValue(progressRef, (snap) => {
        if (snap.exists()) {
            setCompletedLessons(new Set(Object.keys(snap.val())));
        } else {
            setCompletedLessons(new Set());
        }
    });
    return () => unsub();
  }, [userData?.user_id, subjectData]);

  const progressPercentage = useMemo(() => {
    if (content.lessons.length === 0) return 0;
    return Math.round((completedLessons.size / content.lessons.length) * 100);
  }, [completedLessons, content.lessons]);

  // --- 2. Smart Merge Logic (Quizzes) ---
  const mergeQuizzes = useCallback((firebaseQuizzes: any[]) => {
    try {
        const localQuizzes = JSON.parse(localStorage.getItem('local_quizzes') || '[]');
        const filteredLocal = localQuizzes.filter((lq: any) => 
            lq.subjectId === subjectData.id || 
            (lq.additionalMetadata?.subjectId === subjectData.id)
        );

        const mergedMap = new Map();
        // Add Firebase versions first
        firebaseQuizzes.forEach(q => mergedMap.set(q.id, q));
        
        // Merge Local (Override only if newer or unique)
        filteredLocal.forEach((lq: any) => {
            const existing = mergedMap.get(lq.id);
            if (!existing || (lq.updatedAt > (existing.updatedAt || 0))) {
                mergedMap.set(lq.id, { ...lq, isLocal: true });
            }
        });

        return Array.from(mergedMap.values());
    } catch (e) {
        return firebaseQuizzes;
    }
  }, [subjectData?.id]);

  // --- 3. Main Data Fetcher ---
  useEffect(() => {
    const path = getDataPath();
    if (!path) {
        setLoading(false);
        return;
    }

    setLoading(true);
    const subjectsRef = ref(db, path);
    
    const unsub = onValue(subjectsRef, (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            const isLearner = subjectData.type === 'learner' || subjectData.contextType === 'learner';

            const newContent: any = {
                lessons: [], assignments: [], projects: [], quizzes: [],
                resources: [], schedule: [], lectures: [], documents: [], summaries: []
            };

            if (isLearner) {
                // Learner Structure (Units based)
                if (data.structure?.units) {
                    newContent.lessons = Object.entries(data.structure.units).map(([k, v]: [string, any]) => ({
                        id: k, ...v, type: 'unit', subjectId: subjectData.id, contextId: 'learner'
                    }));
                }
                if (data.projects) newContent.projects = Object.entries(data.projects).map(([k, v]: [string, any]) => ({ id: k, ...v }));
                if (data.resources) newContent.resources = Object.entries(data.resources).map(([k, v]: [string, any]) => ({ id: k, ...v }));
                
                const fbQuizzes = data.quizzes ? Object.entries(data.quizzes).map(([k, v]: [string, any]) => ({ id: k, ...v })) : [];
                newContent.quizzes = mergeQuizzes(fbQuizzes);

                if (data.schedule) newContent.schedule = Object.entries(data.schedule).map(([k, v]: [string, any]) => ({ id: k, ...v }));
                if (data.lectures) newContent.lectures = Object.entries(data.lectures).map(([k, v]: [string, any]) => ({ id: k, ...v, type: 'video' }));
                if (data.documents) newContent.documents = Object.entries(data.documents).map(([k, v]: [string, any]) => ({ id: k, ...v, type: 'pdf' }));
                if (data.summaries) newContent.summaries = Object.entries(data.summaries).map(([k, v]: [string, any]) => ({ id: k, ...v, type: 'pdf' }));
            } else {
                // School/Uni Structure
                if (data.lessons) {
                    newContent.lessons = Object.entries(data.lessons).map(([k, v]: [string, any]) => ({ 
                        id: k, ...v, subjectId: subjectData.id, contextId: subjectData.contextType 
                    }));
                }
                if (data.assignments) newContent.assignments = Object.entries(data.assignments).map(([k, v]: [string, any]) => ({ id: k, ...v }));
            }

            setContent(newContent);
        }
        setLoading(false);
    });

    return () => unsub();
  }, [getDataPath, mergeQuizzes, subjectData]);

  const copyCodeContent = (text: string) => {
      navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
  };

  const getIcon = (type: string, status: string) => {
    if (status === 'locked') return <Lock className="w-5 h-5 text-gray-300" />;
    if (status === 'completed') return <CheckCircle className="w-5 h-5 text-emerald-500 fill-emerald-50" />;
    switch (type) {
        case 'video': return <PlayCircle className="w-5 h-5 text-primary fill-primary/10" />;
        case 'unit': return <Layers className="w-5 h-5 text-primary" />;
        case 'project': return <Briefcase className="w-5 h-5 text-orange-600" />;
        case 'quiz': return <HelpCircle className="w-5 h-5 text-purple-500" />;
        case 'code': return <Code className="w-5 h-5 text-green-600" />;
        default: return <FileText className="w-5 h-5 text-blue-500" />;
    }
  };

  const ResourceViewer = () => {
    const videoRef = React.useRef<HTMLVideoElement>(null);
    if (!viewingResource) return null;
    const { id, type, url, codeContent, title, language } = viewingResource;

    useEffect(() => {
        if (type === 'video' && videoRef.current && id) {
            const savedTime = localStorage.getItem(`video_pos_${id}`);
            if (savedTime) videoRef.current.currentTime = parseFloat(savedTime);
        }
    }, [id, type]);

    useEffect(() => {
        if (type === 'video' && videoRef.current) {
            videoRef.current.playbackRate = videoSpeed;
        }
    }, [videoSpeed, type]);

    const handleVideoTimeUpdate = () => {
        if (videoRef.current && id) {
            localStorage.setItem(`video_pos_${id}`, videoRef.current.currentTime.toString());
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 animate-fade-in">
             <div className="absolute top-6 right-6 flex gap-3 z-10">
                {(url && type !== 'link' && type !== 'code') && (
                    <a href={url} download target="_blank" rel="noreferrer" className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors">
                        <Download className="w-6 h-6" />
                    </a>
                )}
                <button onClick={() => setViewingResource(null)} className="p-3 bg-white/10 rounded-full text-white hover:bg-red-500 transition-colors">
                    <X className="w-6 h-6" />
                </button>
             </div>

             <div className="w-full max-w-4xl bg-[#1e1e1e] rounded-[2.5rem] overflow-hidden shadow-2xl border border-gray-800 flex flex-col max-h-[85vh]">
                 <div className="p-5 border-b border-gray-700 flex justify-between items-center bg-[#252526]">
                     <div className="text-right">
                        <h3 className="text-gray-200 font-black text-sm">{title}</h3>
                        <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">{type}</p>
                     </div>
                     <div className="flex gap-2">
                        {type === 'video' && (
                            <button 
                                onClick={() => setVideoSpeed(prev => prev >= 2 ? 1 : prev + 0.5)}
                                className="bg-primary/20 text-primary border border-primary/30 px-3 py-1.5 rounded-xl text-[10px] font-black"
                            >
                                {videoSpeed}x
                            </button>
                        )}
                        {type === 'code' && (
                            <button 
                                onClick={() => copyCodeContent(codeContent)}
                                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-gray-300 px-4 py-2 rounded-xl text-xs transition-all"
                            >
                                {isCopied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                                <span className="font-bold">{isCopied ? 'تم النسخ' : 'نسخ الكود'}</span>
                            </button>
                        )}
                     </div>
                 </div>
                 
                 <div className="flex-1 overflow-auto bg-[#1e1e1e] flex items-center justify-center relative min-h-[350px]">
                    {type === 'code' && (
                        <div className="w-full h-full p-8 text-left font-mono text-sm text-[#d4d4d4] whitespace-pre overflow-auto select-text" dir="ltr">
                            {codeContent}
                        </div>
                    )}
                    {type === 'video' && (
                        <video 
                            ref={videoRef}
                            src={url} 
                            controls 
                            className="w-full h-full" 
                            autoPlay 
                            playsInline 
                            onTimeUpdate={handleVideoTimeUpdate}
                        />
                    )}
                    {type === 'audio' && (
                         <div className="w-full p-12 flex flex-col items-center gap-8">
                             <div className="w-32 h-32 bg-primary/20 rounded-full flex items-center justify-center animate-pulse shadow-2xl shadow-primary/20">
                                <Music className="w-14 h-14 text-primary" />
                             </div>
                             <audio src={url} controls className="w-full max-w-md" />
                         </div>
                    )}
                    {(type === 'pdf' || type === 'link') && (
                         <div className="text-center p-12 flex flex-col items-center animate-slide-up">
                            <div className="w-24 h-24 bg-gray-800 rounded-3xl flex items-center justify-center mb-6 shadow-inner">
                                <FileText className="w-10 h-10 text-blue-400" />
                            </div>
                            <h3 className="text-white font-black text-lg mb-2">عرض المستند</h3>
                            <p className="text-gray-400 mb-8 max-w-xs mx-auto text-xs font-bold leading-relaxed">يتطلب هذا الملف الفتح في نافذة جديدة أو تطبيق خارجي لضمان أفضل تجربة قراءة.</p>
                            <a href={url} target="_blank" rel="noreferrer" className="px-10 py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl hover:scale-105 transition-all flex items-center gap-3">
                                <span>فتح الآن</span>
                                <ExternalLink className="w-4 h-4" />
                            </a>
                         </div>
                    )}
                 </div>
             </div>
        </div>
    )
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-10 animate-fade-in relative transition-colors duration-300">
      {viewingResource && <ResourceViewer />}

      {/* Hero Banner */}
      <div className="relative h-72 bg-primary rounded-b-[4rem] overflow-hidden shadow-2xl shadow-primary/10">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent z-10"></div>
        <img 
            src={subjectData?.image || "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800"} 
            alt="Syllabus" 
            className="w-full h-full object-cover" 
        />
        
        <div className="absolute top-8 left-0 right-0 flex justify-between px-6 z-20">
            <button onClick={onBack} className="p-3 bg-white/10 backdrop-blur-xl rounded-2xl text-white hover:bg-white/20 transition-all border border-white/10">
                <ArrowRight className="w-6 h-6 rotate-180" />
            </button>
            <div className="bg-white/10 backdrop-blur-xl p-3 rounded-2xl text-white border border-white/10 shadow-sm">
                <BookOpen className="w-6 h-6" />
            </div>
        </div>

        <div className="absolute bottom-12 right-8 text-white z-20 text-right">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60 mb-2 block">Syllabus Overview</span>
            <h1 className="text-3xl font-black mb-2 drop-shadow-xl leading-tight">
                {subjectData?.name || subjectData?.subjectName || 'منهج المادة'}
            </h1>
            <div className="flex items-center justify-end gap-2 text-xs font-black text-primary bg-white/10 backdrop-blur-md px-3 py-1 rounded-full w-fit mr-auto border border-white/5">
               <Zap className="w-3 h-3 fill-current" />
               <span className="uppercase">{subjectData?.code || 'Educational Course'}</span>
            </div>
        </div>
      </div>

      {/* Progress Card */}
      <div className="px-6 -mt-10 relative z-30">
         <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-6 shadow-2xl shadow-black/5 border border-gray-100 dark:border-gray-800 transition-colors">
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full animate-pulse ${progressPercentage === 100 ? 'bg-emerald-500' : 'bg-primary'}`}></span>
                    <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Course Progress</span>
                </div>
                <span className="text-xs font-black text-primary">{progressPercentage}%</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden border border-gray-50 dark:border-gray-700 shadow-inner">
                <div className="h-full bg-primary rounded-full transition-all duration-1000 ease-out" style={{ width: `${progressPercentage}%` }}></div>
            </div>
         </div>
      </div>

      <div className="px-4 space-y-8 mt-10">

        {/* --- Schedule Section --- */}
        {content.schedule.length > 0 && (
            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-[2.5rem] p-7 text-white shadow-xl shadow-indigo-200 dark:shadow-none relative overflow-hidden group">
                <div className="relative z-10 flex items-center justify-between">
                    <div className="text-right">
                        <div className="flex items-center justify-end gap-3 mb-2">
                             <h3 className="font-black text-lg">الجدول الدراسي</h3>
                             <div className="bg-white/20 p-2.5 rounded-2xl backdrop-blur-xl border border-white/10 group-hover:scale-110 transition-transform"><Clock className="w-5 h-5" /></div>
                        </div>
                        <p className="text-[10px] text-white/70 font-bold max-w-[90%] mr-auto">تابع مواعيد المحاضرات والأنشطة الأكاديمية للمادة</p>
                    </div>
                    {content.schedule[0].url && (
                        <a href={content.schedule[0].url} target="_blank" rel="noreferrer" className="bg-white text-indigo-600 p-4 rounded-2xl shadow-2xl hover:bg-gray-50 transition-all active:scale-90">
                            <ExternalLink className="w-5 h-5" />
                        </a>
                    )}
                </div>
                <div className="absolute -top-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
            </div>
        )}

        {/* --- Video Lectures --- */}
        {content.lectures.length > 0 && (
            <div className="space-y-4">
                <div className="flex justify-between items-center px-2">
                    <button className="text-[10px] font-black text-primary uppercase">View All</button>
                    <h3 className="font-black text-gray-800 dark:text-white text-sm flex items-center gap-3">
                        المحاضرات المصورة
                        <Video className="w-4 h-4 text-red-500" />
                    </h3>
                </div>
                <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4 px-1">
                    {content.lectures.map(lecture => (
                        <div 
                            key={lecture.id}
                            onClick={() => openResource(lecture)}
                            className="min-w-[160px] w-[160px] bg-white dark:bg-gray-900 rounded-[2rem] p-4 border border-gray-100 dark:border-gray-800 shadow-sm group cursor-pointer hover:border-primary/20 transition-all"
                        >
                            <div className="w-full h-28 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-4 overflow-hidden relative shadow-inner">
                                <div className="absolute inset-0 flex items-center justify-center bg-black/5 group-hover:bg-black/20 transition-colors z-10">
                                    <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30 transform group-hover:scale-110 transition-transform">
                                        <PlayCircle className="w-6 h-6 text-white" />
                                    </div>
                                </div>
                                {lecture.image ? <img src={lecture.image} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center opacity-20"><Video className="w-10 h-10 text-primary" /></div>}
                            </div>
                            <h4 className="font-black text-xs text-gray-800 dark:text-white line-clamp-2 leading-relaxed mb-1">{lecture.title}</h4>
                            <p className="text-[9px] text-gray-400 font-bold uppercase">{lecture.duration || 'Full Lecture'}</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- Docs & Summaries --- */}
        {(content.documents.length > 0 || content.summaries.length > 0) && (
            <div className="grid grid-cols-2 gap-4">
                {content.documents.length > 0 && (
                    <div className="bg-blue-50/30 dark:bg-blue-900/10 p-5 rounded-[2.5rem] border border-blue-100 dark:border-blue-900/30">
                        <div className="flex items-center justify-end gap-2 mb-4">
                            <h3 className="font-black text-xs text-blue-800 dark:text-blue-400 uppercase tracking-widest">Documents</h3>
                            <FileText className="w-4 h-4 text-blue-600" />
                        </div>
                        <div className="space-y-2">
                            {content.documents.slice(0, 3).map(doc => (
                                <div key={doc.id} onClick={() => openResource(doc)} className="bg-white dark:bg-gray-900 p-3 rounded-2xl flex items-center gap-3 shadow-sm cursor-pointer hover:shadow-md transition-all group">
                                    <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-500 group-hover:bg-primary group-hover:text-white transition-colors"><FileText className="w-3.5 h-3.5" /></div>
                                    <span className="text-[10px] font-black text-gray-700 dark:text-gray-300 truncate flex-1 text-right">{doc.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {content.summaries.length > 0 && (
                    <div className="bg-amber-50/30 dark:bg-amber-900/10 p-5 rounded-[2.5rem] border border-amber-100 dark:border-amber-900/30">
                        <div className="flex items-center justify-end gap-2 mb-4">
                            <h3 className="font-black text-xs text-amber-800 dark:text-amber-400 uppercase tracking-widest">Summaries</h3>
                            <FileText className="w-4 h-4 text-amber-600" />
                        </div>
                        <div className="space-y-2">
                            {content.summaries.slice(0, 3).map(sum => (
                                <div key={sum.id} onClick={() => openResource(sum)} className="bg-white dark:bg-gray-900 p-3 rounded-2xl flex items-center gap-3 shadow-sm cursor-pointer hover:shadow-md transition-all group">
                                    <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-xl text-amber-500 group-hover:bg-primary group-hover:text-white transition-colors"><FileText className="w-3.5 h-3.5" /></div>
                                    <span className="text-[10px] font-black text-gray-700 dark:text-gray-300 truncate flex-1 text-right">{sum.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )}
        
        {/* Main Content List */}
        <div className="bg-white dark:bg-gray-900 rounded-[3rem] border border-gray-100 dark:border-gray-800 overflow-hidden shadow-2xl shadow-black/5 transition-all transition-colors duration-300">
            <button 
                onClick={() => setExpandedUnit(expandedUnit ? null : 'default')}
                className="w-full p-8 flex justify-between items-center bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
            >
                <div className={`p-3 rounded-2xl transition-all ${expandedUnit ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-50 dark:bg-gray-800 text-gray-300'}`}>
                    {expandedUnit ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
                <div className="text-right flex-1 pr-6">
                    <h3 className="font-black text-gray-800 dark:text-white text-lg flex items-center justify-end gap-3">
                        {subjectData?.type === 'learner' ? 'الوحدات التعليمية' : 'المحتوى الدراسي'}
                        <Layers className="w-5 h-5 text-primary" />
                    </h3>
                    <p className="text-[10px] text-gray-400 font-black mt-1 uppercase tracking-widest">{content.lessons.length} {subjectData?.type === 'learner' ? 'Units' : 'Lessons'} Available</p>
                </div>
            </button>
            
            {expandedUnit && (
                <div className="divide-y dark:divide-gray-800 px-4 pb-6">
                    {loading ? (
                        <div className="flex flex-col items-center py-12 gap-4">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            <p className="text-[10px] font-black text-gray-400 uppercase animate-pulse">Loading Course Data...</p>
                        </div>
                    ) : content.lessons.length > 0 ? (
                        content.lessons.map((lesson) => (
                            <div 
                                key={lesson.id} 
                                onClick={() => onNavigateToLesson(lesson)} 
                                className="p-5 flex items-center justify-between transition-all group cursor-pointer hover:bg-primary/5 rounded-[2rem] border border-transparent hover:border-primary/10 mb-2"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-gray-50 dark:bg-gray-800 rounded-xl flex items-center justify-center group-hover:bg-white dark:group-hover:bg-gray-700 shadow-sm transition-colors">
                                        {getIcon(lesson.type || 'video', completedLessons.has(lesson.id) ? 'completed' : 'unlocked')}
                                    </div>
                                    <ChevronLeft className="w-4 h-4 text-gray-300 group-hover:text-primary transition-colors" />
                                </div>
                                <div className="text-right flex-1 pr-4">
                                    <h4 className="text-sm font-black text-gray-800 dark:text-white group-hover:text-primary transition-all">{lesson.title}</h4>
                                    <div className="flex items-center justify-end gap-3 mt-1.5">
                                        <span className="text-[9px] text-gray-400 font-bold line-clamp-1">{lesson.description || 'اضغط لبدء المتابعة'}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-3xl flex items-center justify-center mx-auto mb-4 opacity-40">
                                <BookOpen className="w-8 h-8 text-gray-400" />
                            </div>
                            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">No Content Added Yet</p>
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* --- Quizzes / Exams --- */}
        {content.quizzes.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-[3rem] border border-gray-100 dark:border-gray-800 shadow-sm p-7 group">
                <div className="flex justify-between items-center mb-6">
                    <span className="text-[10px] font-black text-purple-500 bg-purple-50 dark:bg-purple-900/20 px-3 py-1 rounded-full uppercase tracking-wider">{content.quizzes.length} Quizzes</span>
                    <h3 className="font-black text-gray-800 dark:text-white text-base flex items-center gap-3">
                        الاختبارات والتقييم
                        <HelpCircle className="w-5 h-5 text-purple-500" />
                    </h3>
                </div>
                <div className="space-y-3">
                    {content.quizzes.map(quiz => (
                        <div 
                            key={quiz.id} 
                            className="p-5 bg-purple-50/30 dark:bg-purple-900/10 rounded-[2rem] flex justify-between items-center cursor-pointer hover:bg-purple-100/50 dark:hover:bg-purple-900/20 transition-all border border-transparent hover:border-purple-200" 
                            onClick={() => onNavigateToQuiz && onNavigateToQuiz(quiz)}
                        >
                            <PlayCircle className="w-6 h-6 text-purple-400 group-hover:scale-110 transition-transform" />
                            <div className="text-right">
                                <h4 className="text-sm font-black text-gray-800 dark:text-white mb-1">{quiz.title}</h4>
                                <div className="flex items-center justify-end gap-3">
                                    <span className="text-[9px] text-purple-600 dark:text-purple-400 font-bold">{quiz.duration ? `${quiz.duration} min` : 'No Time'}</span>
                                    <span className="w-1 h-1 bg-purple-300 rounded-full"></span>
                                    <span className="text-[9px] text-gray-400 font-black uppercase">{quiz.questions ? Object.keys(quiz.questions).length : 0} Questions</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- Resources Section --- */}
        {content.resources.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-[3rem] border border-gray-100 dark:border-gray-800 shadow-sm p-7">
                <div className="flex justify-between items-center mb-6 px-2">
                    <span className="text-[10px] font-black text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full uppercase tracking-wider">Library</span>
                    <h3 className="font-black text-gray-800 dark:text-white text-base flex items-center gap-3">
                        المرفقات والمصادر
                        <Paperclip className="w-5 h-5 text-blue-600" />
                    </h3>
                </div>
                <div className="space-y-3">
                    {content.resources.map(res => (
                        <div 
                            key={res.id} 
                            onClick={() => openResource(res)}
                            className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-[1.8rem] flex items-center gap-4 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-all group border border-transparent hover:border-blue-100 dark:hover:border-blue-900/30"
                        >
                            <div className="flex gap-2">
                                <button className="p-2.5 bg-white dark:bg-gray-800 rounded-xl text-gray-400 hover:text-primary shadow-sm group-hover:scale-110 transition-all"><Eye className="w-4 h-4" /></button>
                                {res.url && res.type !== 'code' && (
                                    <a href={res.url} download onClick={(e) => e.stopPropagation()} className="p-2.5 bg-white dark:bg-gray-800 rounded-xl text-gray-400 hover:text-green-500 shadow-sm group-hover:scale-110 transition-all"><Download className="w-4 h-4" /></a>
                                )}
                            </div>
                            <div className="text-right flex-1 min-w-0">
                                <h4 className="text-xs font-black text-gray-800 dark:text-white group-hover:text-primary transition-colors truncate">{res.title}</h4>
                                <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest mt-1">{res.type}</p>
                            </div>
                            <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-500 group-hover:text-primary transition-colors shrink-0">
                                {res.type === 'pdf' ? <FileText className="w-5 h-5" /> : res.type === 'code' ? <Terminal className="w-5 h-5" /> : <Paperclip className="w-5 h-5" />}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>

      {/* Support Action */}
      <div className="p-6 mt-8">
         <button className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2.2rem] font-black text-xs flex items-center justify-center gap-4 shadow-2xl shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all">
            <MessageCircle className="w-5 h-5 text-primary" />
            تواصل مع مدرس المادة
         </button>
      </div>
    </div>
  );
};

const ChevronLeft = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>;

export default CourseSyllabusPage;
