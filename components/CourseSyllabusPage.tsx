
import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, ChevronDown, ChevronUp, PlayCircle, CheckCircle, Lock, 
  FileText, Clock, PenTool, Award, HelpCircle, MessageCircle, BookOpen, 
  Loader2, Briefcase, Paperclip, Download, ExternalLink, Code, Layers, 
  X, Image as ImageIcon, Music, Terminal, Eye, Zap, Video, Copy, Check
} from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase';

interface CourseSyllabusPageProps {
  onBack: () => void;
  onNavigateToLesson: (lessonData: any) => void;
  onNavigateToAssignment?: () => void;
  onNavigateToCertificate?: () => void;
  onNavigateToQuiz?: () => void;
  subjectData?: any; // Received data
}

const CourseSyllabusPage: React.FC<CourseSyllabusPageProps> = ({ 
  onBack, onNavigateToLesson, onNavigateToAssignment, onNavigateToCertificate, onNavigateToQuiz, subjectData
}) => {
  const [expandedUnit, setExpandedUnit] = useState<string | null>('default');
  
  // Content States
  const [lessons, setLessons] = useState<any[]>([]); // Acts as Units for Learner
  const [assignments, setAssignments] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [lectures, setLectures] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [summaries, setSummaries] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);

  // Resource Viewer State
  const [viewingResource, setViewingResource] = useState<any | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const openResource = (resource: any) => {
    setViewingResource(resource);
  };

  const copyCodeContent = (text: string) => {
      navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
  };

  useEffect(() => {
    if (subjectData && subjectData.id) {
        setLoading(true);
        
        let subjectsRef;
        const hubId = subjectData.parentId || subjectData.grade || subjectData.num_hub;
        const ctxId = hubId?.startsWith('1') ? 'primary' : hubId?.startsWith('2') ? 'intermediate' : hubId?.startsWith('3') ? 'secondary' : 'university';

        // 1. Determine Path based on Type
        if (subjectData.type === 'learner' && subjectData.categoryId && subjectData.trackId) {
             subjectsRef = ref(db, `education/learner/hub/${subjectData.categoryId}/tracks/${subjectData.trackId}/subjects/${subjectData.id}`); // Updated path
        } else {
             // Fallback to School/Uni Logic
             const hubId = subjectData.parentId || subjectData.grade || subjectData.num_hub;
             if (!hubId) {
                setLoading(false);
                return;
             }
             const isSchool = /^\d/.test(hubId);
             const basePath = isSchool ? 'sch' : 'univ';
             subjectsRef = ref(db, `${basePath}/subjects/${hubId}/${subjectData.id}`);
        }
        
        // 2. Fetch Data
        const unsub = onValue(subjectsRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                
                // --- Handle Learner Specific Structure ---
                if (subjectData.type === 'learner') {
                    // Map "structure/units" to lessons for display
                    if (data.structure && data.structure.units) {
                        const unitList = Object.entries(data.structure.units).map(([k, v]: [string, any]) => ({
                            id: k,
                            ...v,
                            type: 'unit',
                            subjectId: subjectData.id,
                            contextId: 'learner'
                        }));
                        setLessons(unitList);
                    } else {
                        setLessons([]);
                    }

                    // Map Projects
                    if (data.projects) {
                        setProjects(Object.entries(data.projects).map(([k, v]: [string, any]) => ({ id: k, ...v })));
                    } else { setProjects([]); }

                    // Map Quizzes
                    let quizList: any[] = [];
                    if (data.quizzes) {
                        quizList = Object.entries(data.quizzes).map(([k, v]: [string, any]) => ({ id: k, ...v }));
                    }

                    // Include Local Quizzes
                    try {
                        const localQuizzes = JSON.parse(localStorage.getItem('local_quizzes') || '[]');
                        const filteredLocal = localQuizzes.filter((lq: any) => 
                            lq.subjectId === subjectData.id || 
                            (lq.additionalMetadata && lq.additionalMetadata.subjectId === subjectData.id)
                        );
                        const firebaseIds = new Set(quizList.map(q => q.id));
                        filteredLocal.forEach((lq: any) => {
                            if (!firebaseIds.has(lq.id)) {
                                quizList.push({ ...lq, isLocal: true });
                            }
                        });
                    } catch (e) {}
                    setQuizzes(quizList);

                    // Map Resources
                    if (data.resources) {
                        setResources(Object.entries(data.resources).map(([k, v]: [string, any]) => ({ id: k, ...v })));
                    } else { setResources([]); }

                    // Map New Content Types
                    if (data.schedule) setSchedule(Object.entries(data.schedule).map(([k, v]: [string, any]) => ({ id: k, ...v })));
                    else setSchedule([]);
                    
                    if (data.lectures) setLectures(Object.entries(data.lectures).map(([k, v]: [string, any]) => ({ id: k, ...v, type: 'video' })));
                    else setLectures([]);

                    if (data.documents) setDocuments(Object.entries(data.documents).map(([k, v]: [string, any]) => ({ id: k, ...v, type: 'pdf' })));
                    else setDocuments([]);

                    if (data.summaries) setSummaries(Object.entries(data.summaries).map(([k, v]: [string, any]) => ({ id: k, ...v, type: 'pdf' })));
                    else setSummaries([]);
                    
                    setAssignments([]); // Clear standard assignments if any

                } else {
                    // --- Handle Standard School/Uni Structure ---
                    if (data.lessons) {
                        setLessons(Object.entries(data.lessons).map(([k, v]: [string, any]) => ({ 
                            id: k, 
                            ...v, 
                            subjectId: subjectData.id, 
                            contextId: ctxId 
                        })));
                    } else { setLessons([]); }

                    if (data.assignments) {
                        setAssignments(Object.entries(data.assignments).map(([k, v]: [string, any]) => ({ id: k, ...v })));
                    } else { setAssignments([]); }
                    
                    // Clear learner specific
                    setProjects([]);
                    setQuizzes([]);
                    setResources([]);
                }

            } else {
                setLessons([]);
                setAssignments([]);
                setProjects([]);
                setQuizzes([]);
                setResources([]);
            }
            setLoading(false);
        });
        return () => unsub();
    } else {
        setLoading(false);
    }
  }, [subjectData]);

  const getIcon = (type: string, status: string) => {
    if (status === 'locked') return <Lock className="w-5 h-5 text-gray-300" />;
    if (status === 'completed') return <CheckCircle className="w-5 h-5 text-emerald-500 fill-emerald-50" />;
    switch (type) {
        case 'video': return <PlayCircle className="w-5 h-5 text-primary fill-primary/10" />;
        case 'unit': return <Layers className="w-5 h-5 text-primary" />;
        case 'assignment': return <PenTool className="w-5 h-5 text-orange-500" />;
        case 'project': return <Briefcase className="w-5 h-5 text-orange-600" />;
        case 'certificate': return <Award className="w-5 h-5 text-yellow-500" />;
        case 'quiz': return <HelpCircle className="w-5 h-5 text-purple-500" />;
        case 'resource': return <Paperclip className="w-5 h-5 text-blue-500" />;
        case 'code': return <Code className="w-5 h-5 text-green-600" />;
        default: return <FileText className="w-5 h-5 text-blue-500" />;
    }
  };

  const getResourceIcon = (rType: string) => {
      switch(rType) {
          case 'pdf': return <FileText className="w-4 h-4 text-red-500" />;
          case 'code': return <Terminal className="w-4 h-4 text-green-500" />;
          case 'link': return <ExternalLink className="w-4 h-4 text-blue-500" />;
          case 'video': return <Video className="w-4 h-4 text-purple-500" />;
          case 'image': return <ImageIcon className="w-4 h-4 text-orange-500" />;
          case 'audio': return <Music className="w-4 h-4 text-pink-500" />;
          default: return <Download className="w-4 h-4 text-gray-500" />;
      }
  };

  const ResourceViewer = () => {
    if (!viewingResource) return null;
    const { type, url, codeContent, title, language } = viewingResource;

    return (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in">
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

             <div className="w-full max-w-4xl bg-[#1e1e1e] rounded-3xl overflow-hidden shadow-2xl border border-gray-800 flex flex-col max-h-[85vh]">
                 <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-[#252526]">
                     <div>
                        <h3 className="text-gray-200 font-bold text-sm font-mono">{title}</h3>
                        <p className="text-gray-500 text-xs mt-0.5">{type.toUpperCase()}</p>
                     </div>
                     {type === 'code' && (
                         <div className="flex gap-2">
                             <span className="text-[10px] uppercase font-bold text-blue-400 bg-blue-900/20 px-3 py-1.5 rounded border border-blue-800/50 self-center">
                                 {language || 'TEXT'}
                             </span>
                             <button 
                                onClick={() => copyCodeContent(codeContent)}
                                className="flex items-center gap-1 bg-white/10 hover:bg-white/20 text-gray-300 px-3 py-1.5 rounded-lg text-xs transition-colors"
                             >
                                 {isCopied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                                 {isCopied ? 'Copied' : 'Copy'}
                             </button>
                         </div>
                     )}
                 </div>
                 
                 <div className="flex-1 overflow-auto bg-[#1e1e1e] flex items-center justify-center relative min-h-[300px]">
                    {type === 'code' && (
                        <div 
                            className="w-full h-full p-6 text-left font-mono text-sm text-[#d4d4d4] whitespace-pre overflow-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent" 
                            dir="ltr"
                            style={{ lineHeight: '1.6', fontFamily: 'Consolas, Monaco, "Andale Mono", "Ubuntu Mono", monospace' }}
                        >
                            {codeContent}
                        </div>
                    )}
                    {type === 'video' && (
                        <video src={url} controls className="w-full h-full max-h-[60vh]" autoPlay playsInline />
                    )}
                    {type === 'image' && (
                        <img src={url} alt={title} className="max-w-full max-h-[70vh] object-contain" />
                    )}
                    {type === 'audio' && (
                         <div className="w-full p-10 flex flex-col items-center gap-6">
                             <div className="w-32 h-32 bg-gradient-to-tr from-purple-500 to-pink-600 rounded-full flex items-center justify-center animate-pulse shadow-lg shadow-purple-500/30">
                                <Music className="w-14 h-14 text-white" />
                             </div>
                             <audio src={url} controls className="w-full max-w-md" />
                         </div>
                    )}
                    {(type === 'pdf' || type === 'file' || type === 'link') && (
                         <div className="text-center p-10 flex flex-col items-center">
                            <div className="w-24 h-24 bg-gray-800 rounded-3xl flex items-center justify-center mb-6">
                                <FileText className="w-10 h-10 text-blue-400" />
                            </div>
                            <h3 className="text-white font-bold text-lg mb-2">ملف خارجي</h3>
                            <p className="text-gray-400 mb-8 max-w-xs mx-auto text-sm">هذا الملف يتطلب الفتح في نافذة جديدة أو تطبيق خارجي</p>
                            <a href={url} target="_blank" rel="noreferrer" className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-colors flex items-center gap-2">
                                <span>فتح الرابط</span>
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
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-10 animate-fade-in relative">
      {/* Resource Viewer Overlay */}
      {viewingResource && <ResourceViewer />}

      {/* Hero Banner */}
      <div className="relative h-64 bg-primary rounded-b-[3.5rem] overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] z-10"></div>
        <img 
            src={subjectData?.image || "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800"} 
            alt="Syllabus" 
            className="w-full h-full object-cover" 
        />
        
        <div className="absolute top-6 left-0 right-0 flex justify-between px-6 z-20">
            <button onClick={onBack} className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
                <ArrowRight className="w-6 h-6 rotate-180" />
            </button>
            <div className="flex gap-2">
                <div className="bg-white/20 backdrop-blur-md p-2 rounded-xl text-white">
                    <BookOpen className="w-5 h-5" />
                </div>
            </div>
        </div>

        <div className="absolute bottom-10 left-8 text-white z-20 text-left">
            <h1 className="text-2xl font-black mb-1 drop-shadow-lg leading-tight max-w-[250px]">
                {subjectData?.name || subjectData?.subjectName || 'منهج المادة'}
            </h1>
            <div className="flex items-center justify-start gap-2 text-xs font-bold text-white/80">
               <div className="w-1.5 h-1.5 bg-secondary rounded-full"></div>
               <span>{subjectData?.code || 'مقرر دراسي'}</span>
            </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="px-6 -mt-8 relative z-30">
         <div className="bg-white rounded-3xl p-5 shadow-xl border border-gray-100">
            <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">مدى التقدم</span>
                <span className="text-xs font-black text-primary">0% مكتمل</span>
            </div>
            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden border border-gray-50">
                <div className="h-full bg-primary rounded-full" style={{ width: '0%' }}></div>
            </div>
         </div>
      </div>

      <div className="px-4 space-y-6 mt-8">

        {/* --- Schedule Section --- */}
        {schedule.length > 0 && (
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-[2rem] p-6 text-white shadow-lg relative overflow-hidden">
                <div className="relative z-10 flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                             <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm"><Clock className="w-5 h-5" /></div>
                             <h3 className="font-black text-sm">الجدول الدراسي</h3>
                        </div>
                        <p className="text-[10px] text-white/80 font-medium max-w-[80%]">تابع مواعيد المحاضرات والأنشطة</p>
                    </div>
                    {schedule[0].url && (
                        <a href={schedule[0].url} target="_blank" rel="noreferrer" className="bg-white text-purple-600 px-4 py-2 rounded-xl text-xs font-black shadow-lg hover:scale-105 transition-transform flex items-center gap-2">
                            <span>عرض الجدول</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    )}
                </div>
                <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            </div>
        )}

        {/* --- Video Lectures --- */}
        {lectures.length > 0 && (
            <div className="space-y-3">
                <h3 className="font-black text-gray-800 text-sm px-2 flex items-center gap-2">
                    <Video className="w-4 h-4 text-red-500" />
                    المحاضرات المصورة
                </h3>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 px-1">
                    {lectures.map(lecture => (
                        <div 
                            key={lecture.id}
                            onClick={() => openResource(lecture)}
                            className="min-w-[140px] w-[140px] bg-white rounded-2xl p-3 border border-gray-100 shadow-sm group cursor-pointer hover:border-red-200 transition-all"
                        >
                            <div className="w-full h-24 bg-gray-100 rounded-xl mb-3 overflow-hidden relative">
                                <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/20 transition-colors">
                                    <PlayCircle className="w-8 h-8 text-white drop-shadow-md" />
                                </div>
                                {lecture.image ? <img src={lecture.image} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-red-50 flex items-center justify-center"><Video className="w-8 h-8 text-red-200" /></div>}
                            </div>
                            <h4 className="font-black text-[10px] text-gray-800 line-clamp-2 leading-relaxed group-hover:text-red-600">{lecture.title}</h4>
                            <p className="text-[9px] text-gray-400 mt-1 line-clamp-1">{lecture.duration || 'فيديو'}</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- Documents & Summaries --- */}
        {(documents.length > 0 || summaries.length > 0) && (
            <div className="grid grid-cols-2 gap-3">
                {documents.length > 0 && (
                    <div className="bg-blue-50/50 p-4 rounded-[2rem] border border-blue-100">
                        <div className="flex items-center gap-2 mb-3">
                            <FileText className="w-4 h-4 text-blue-600" />
                            <h3 className="font-black text-xs text-blue-800">المستندات</h3>
                        </div>
                        <div className="space-y-2">
                            {documents.map(doc => (
                                <div key={doc.id} onClick={() => openResource(doc)} className="bg-white p-2.5 rounded-xl flex items-center gap-2 shadow-sm cursor-pointer hover:shadow-md transition-all">
                                    <div className="p-1.5 bg-blue-50 rounded-lg text-blue-500"><FileText className="w-3 h-3" /></div>
                                    <span className="text-[9px] font-bold text-gray-700 truncate flex-1">{doc.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                
                {summaries.length > 0 && (
                    <div className="bg-yellow-50/50 p-4 rounded-[2rem] border border-yellow-100">
                        <div className="flex items-center gap-2 mb-3">
                            <FileText className="w-4 h-4 text-yellow-600" />
                            <h3 className="font-black text-xs text-yellow-800">الملخصات</h3>
                        </div>
                        <div className="space-y-2">
                            {summaries.map(sum => (
                                <div key={sum.id} onClick={() => openResource(sum)} className="bg-white p-2.5 rounded-xl flex items-center gap-2 shadow-sm cursor-pointer hover:shadow-md transition-all">
                                    <div className="p-1.5 bg-yellow-50 rounded-lg text-yellow-500"><FileText className="w-3 h-3" /></div>
                                    <span className="text-[9px] font-bold text-gray-700 truncate flex-1">{sum.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )}
        
        {/* Units / Lessons List */}
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm transition-all hover:shadow-md">
            <button 
                onClick={() => setExpandedUnit(expandedUnit ? null : 'default')}
                className="w-full p-6 flex justify-between items-center bg-white hover:bg-gray-50 transition-colors"
            >
                <div className="text-left flex-1 ml-4">
                    <h3 className="font-black text-gray-800 text-sm flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        {subjectData?.type === 'learner' ? 'الوحدات التعليمية' : 'الدروس'}
                    </h3>
                    <p className="text-[9px] text-gray-400 font-bold mt-0.5">{lessons.length} {subjectData?.type === 'learner' ? 'وحدة' : 'درس'} متاح</p>
                </div>
                <div className={`p-2 rounded-xl transition-all ${expandedUnit ? 'bg-primary text-white' : 'bg-gray-50 text-gray-300'}`}>
                    {expandedUnit ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
            </button>
            
            {expandedUnit && (
                <div className="divide-y divide-gray-50 px-3 pb-4">
                    {loading ? (
                        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                    ) : lessons.length > 0 ? (
                        lessons.map((lesson) => (
                            <div 
                                key={lesson.id} 
                                onClick={() => onNavigateToLesson(lesson)} // Updated to pass full lesson data
                                className={`p-4 flex flex-col transition-all group cursor-pointer hover:bg-primary/5 rounded-2xl`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="text-left flex-1 ml-3">
                                        <h4 className="text-sm font-black text-gray-800 group-hover:text-primary transition-colors">{lesson.title}</h4>
                                        <div className="flex items-center justify-start gap-3 mt-1">
                                            {lesson.description && <span className="text-[9px] text-gray-400 font-bold line-clamp-1">{lesson.description}</span>}
                                            <span className="text-[8px] text-gray-300 font-mono hidden sm:inline">
                                                {lesson.createdAt ? new Date(lesson.createdAt).toLocaleDateString('ar-EG') : ''}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {getIcon(lesson.type || 'video', 'unlocked')}
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="text-center py-6 text-xs text-gray-400 font-bold">لا يوجد محتوى مضاف بعد</p>
                    )}
                </div>
            )}
        </div>

        {/* --- Projects (Learner) --- */}
        {projects.length > 0 && (
            <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-black text-gray-800 text-sm flex items-center gap-2">
                        <div className="p-2 bg-orange-50 rounded-xl text-orange-600"><Briefcase className="w-4 h-4" /></div>
                        المشاريع العملية
                    </h3>
                    <span className="text-[9px] font-bold text-gray-400 bg-gray-50 px-2 py-0.5 rounded-lg">{projects.length} مشاريع</span>
                </div>
                <div className="space-y-3">
                    {projects.map(proj => (
                        <div key={proj.id} className="p-4 bg-orange-50/30 rounded-2xl border border-orange-100 flex flex-col group cursor-pointer hover:bg-orange-50 transition-colors" onClick={() => {/* Handle View Project Detail */}}>
                            <div className="flex justify-between items-start mb-2">
                                <h4 className="text-xs font-bold text-gray-800 group-hover:text-orange-700 transition-colors">{proj.title}</h4>
                                <Zap className="w-4 h-4 text-orange-400 group-hover:text-orange-600" />
                            </div>
                            <span className="text-[10px] text-gray-500 leading-relaxed">{proj.description || 'مشروع تطبيقي'}</span>
                            {proj.url && (
                                <a href={proj.url} target="_blank" rel="noreferrer" className="mt-3 text-[9px] text-blue-500 hover:underline flex items-center gap-1">
                                    <ExternalLink className="w-3 h-3" /> رابط المشروع / الملفات
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- Resources / Attachments (With Viewer) --- */}
        {resources.length > 0 && (
            <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-black text-gray-800 text-sm flex items-center gap-2">
                        <div className="p-2 bg-blue-50 rounded-xl text-blue-600"><Paperclip className="w-4 h-4" /></div>
                        المرفقات والمصادر
                    </h3>
                </div>
                <div className="space-y-2">
                    {resources.map(res => (
                        <div 
                            key={res.id} 
                            onClick={() => openResource(res)}
                            className="p-3 bg-gray-50 rounded-2xl flex justify-between items-center cursor-pointer hover:bg-blue-50 transition-colors group border border-transparent hover:border-blue-100"
                        >
                            <div className="flex items-center gap-3 overflow-hidden">
                                <div className="p-2 bg-white rounded-xl shadow-sm text-gray-500 group-hover:text-blue-500 transition-colors shrink-0">
                                    {getResourceIcon(res.type)}
                                </div>
                                <div className="text-left min-w-0">
                                    <h4 className="text-xs font-bold text-gray-800 group-hover:text-blue-700 truncate">{res.title}</h4>
                                    <p className="text-[9px] text-gray-400 font-mono uppercase mt-0.5">{res.type}</p>
                                </div>
                            </div>
                            
                            <div className="flex gap-2">
                                <button className="p-1.5 bg-white rounded-lg text-gray-400 hover:text-primary shadow-sm">
                                    <Eye className="w-3.5 h-3.5" />
                                </button>
                                {res.url && res.type !== 'code' && (
                                    <a href={res.url} download onClick={(e) => e.stopPropagation()} className="p-1.5 bg-white rounded-lg text-gray-400 hover:text-green-500 shadow-sm">
                                        <Download className="w-3.5 h-3.5" />
                                    </a>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- Quizzes / Exams --- */}
        {quizzes.length > 0 && (
            <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-purple-50 rounded-xl text-purple-600"><HelpCircle className="w-4 h-4" /></div>
                    <h3 className="font-black text-gray-800 text-sm">الاختبارات</h3>
                </div>
                <div className="space-y-2">
                    {quizzes.map(quiz => (
                        <div key={quiz.id} className="p-3 bg-purple-50/30 rounded-2xl flex justify-between items-center cursor-pointer hover:bg-purple-50 transition-colors" onClick={onNavigateToQuiz}>
                            <div className="text-left">
                                <h4 className="text-xs font-bold text-gray-800">{quiz.title}</h4>
                                <span className="text-[9px] text-gray-400">{quiz.duration ? `${quiz.duration} دقيقة` : 'بدون وقت'} • {quiz.questions ? Object.keys(quiz.questions).length : 0} أسئلة</span>
                            </div>
                            <PlayCircle className="w-4 h-4 text-purple-400" />
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>

      {/* Support Action */}
      <div className="p-6 mt-4">
         <button className="w-full py-4 bg-gray-900 text-white rounded-[1.8rem] font-black text-xs flex items-center justify-center gap-3 shadow-xl active:scale-[0.98] transition-all">
            <MessageCircle className="w-4 h-4 text-secondary" />
            اطرح سؤالاً على المدرس
         </button>
      </div>
    </div>
  );
};

export default CourseSyllabusPage;
