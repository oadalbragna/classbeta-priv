import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, ThumbsUp, Bookmark, Share2, Check, MessageCircle, FileText, 
  Paperclip, Download, MoreHorizontal, Flag, Users, Clock, BookOpen, Radio, PlayCircle,
  Headphones, ImageIcon, LinkIcon, AlignRight, ExternalLink, Info, Target, Sparkles, 
  ChevronLeft, ChevronRight, X, Maximize2, Layout, StickyNote, Layers,
  ZoomIn, ZoomOut, RotateCw, Move, Save, Copy, Grid, Minimize2, Trash2
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, runTransaction, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import ReportDialog, { ReportType } from '../shared/ReportDialog';

// Import Refactored Components
import { LectureVideoPlayer } from './lecture-view/LectureVideoPlayer';
import { WaveformAudioPlayer } from './lecture-view/WaveformAudioPlayer';
import { CommentSection } from './lecture-view/CommentSection';

interface LectureViewPageProps {
  onBack: () => void;
  lectureTitle?: string;
  lectureId?: string; 
  userData?: any;
  lessonData?: any; 
}

// --- Advanced Reader Components ---

const AdvancedPDFReader: React.FC<{ url: string, title: string, onBack: () => void }> = ({ url, title, onBack }) => {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  return (
    <div className="fixed inset-0 z-[110] bg-gray-900 flex flex-col animate-slide-up">
      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-gray-900/90 backdrop-blur-md z-20">
        <div className="flex gap-2">
            <button onClick={onBack} className="p-2 bg-white/10 rounded-xl text-white hover:bg-white/20 transition-all"><X className="w-5 h-5" /></button>
            <button onClick={() => window.open(url, '_blank')} className="p-2 bg-primary text-white rounded-xl shadow-lg flex items-center gap-2 px-4 hover:bg-primary/90 transition-all">
                <Download className="w-4 h-4" /> <span className="text-xs font-bold hidden md:block">تحميل</span>
            </button>
        </div>
        <div className="text-right">
          <h3 className="font-black text-xs text-white truncate max-w-[200px]">{title}</h3>
          <p className="text-[8px] text-gray-400 font-bold uppercase tracking-widest">Advanced PDF Viewer</p>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden flex">
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 bg-black/60 backdrop-blur-xl p-2 rounded-2xl border border-white/10 z-30">
              <button onClick={() => setScale(s => Math.min(s + 0.1, 3))} className="p-3 bg-white/10 text-white rounded-xl hover:bg-white/20"><ZoomIn className="w-5 h-5" /></button>
              <button onClick={() => setScale(s => Math.max(s - 0.1, 0.5))} className="p-3 bg-white/10 text-white rounded-xl hover:bg-white/20"><ZoomOut className="w-5 h-5" /></button>
              <div className="w-full h-[1px] bg-white/10 my-1"></div>
              <button onClick={() => setRotation(r => r + 90)} className="p-3 bg-white/10 text-white rounded-xl hover:bg-white/20"><RotateCw className="w-5 h-5" /></button>
              <button onClick={() => { setScale(1); setRotation(0); }} className="p-3 bg-white/10 text-white rounded-xl hover:bg-white/20"><Grid className="w-5 h-5" /></button>
          </div>

          <div className="flex-1 overflow-auto bg-gray-800 flex items-center justify-center p-8 relative">
              <div 
                style={{ 
                    transform: `scale(${scale}) rotate(${rotation}deg)`, 
                    transition: 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                    transformOrigin: 'center center'
                }} 
                className="shadow-2xl shadow-black/50 bg-white"
              >
                  <iframe 
                    src={`https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`} 
                    className="w-[800px] h-[1100px] border-none bg-white" 
                    title={title}
                  />
              </div>
          </div>
      </div>
    </div>
  );
};

const FullscreenImageViewer: React.FC<{ url: string, onClose: () => void }> = ({ url, onClose }) => {
    const [scale, setScale] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStart = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        setPosition({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
    };

    const handleMouseUp = () => setIsDragging(false);

    const handleSave = async () => {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = `image-${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (e) { alert("فشل تحميل الصورة"); }
    };

    return (
        <div className="fixed inset-0 z-[120] bg-black flex flex-col animate-scale-in">
            <div className="absolute top-4 right-4 z-50 flex gap-2">
                <button onClick={handleSave} className="p-3 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20"><Save className="w-5 h-5" /></button>
                <button onClick={onClose} className="p-3 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-red-500/20 hover:text-red-500"><X className="w-5 h-5" /></button>
            </div>

            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-50 bg-black/40 backdrop-blur-md p-2 rounded-2xl border border-white/10">
                <button onClick={() => setScale(s => s + 0.2)} className="p-3 bg-white/10 rounded-xl text-white hover:bg-primary"><ZoomIn className="w-5 h-5" /></button>
                <button onClick={() => setScale(s => Math.max(0.5, s - 0.2))} className="p-3 bg-white/10 rounded-xl text-white hover:bg-primary"><ZoomOut className="w-5 h-5" /></button>
                <button onClick={() => setRotation(r => r + 90)} className="p-3 bg-white/10 rounded-xl text-white hover:bg-primary"><RotateCw className="w-5 h-5" /></button>
                <button onClick={() => { setScale(1); setPosition({x:0,y:0}); setRotation(0); }} className="p-3 bg-white/10 rounded-xl text-white hover:bg-primary"><Maximize2 className="w-5 h-5" /></button>
            </div>

            <div 
                className="flex-1 w-full h-full overflow-hidden flex items-center justify-center cursor-move"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                <img 
                    src={url} 
                    alt="Fullscreen"
                    className="max-w-none transition-transform duration-100 ease-out select-none pointer-events-none"
                    style={{ 
                        transform: `translate(${position.x}px, ${position.y}px) scale(${scale}) rotate(${rotation}deg)`,
                        maxHeight: '90vh',
                        maxWidth: '90vw'
                    }}
                />
            </div>
        </div>
    );
};

const TextReader: React.FC<{ content: string, title: string, onBack: () => void }> = ({ content, title, onBack }) => {
  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    alert("تم نسخ النص بالكامل");
  };
  return (
    <div className="fixed inset-0 z-[110] bg-white dark:bg-gray-950 flex flex-col animate-slide-up">
      <div className="p-4 pt-10 border-b dark:border-gray-800 flex items-center justify-between bg-white/80 dark:bg-gray-900/80 backdrop-blur-md">
        <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-500"><ArrowRight className="w-5 h-5 rotate-180" /></button>
        <div className="text-right">
          <h3 className="font-black text-xs dark:text-white">{title}</h3>
          <p className="text-[8px] text-secondary font-black uppercase tracking-widest">شرح تفصيلي</p>
        </div>
        <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center text-secondary shadow-inner"><AlignRight className="w-5 h-5" /></div>
      </div>
      <div className="flex-1 overflow-y-auto p-6 md:p-10 bg-gray-50/50 dark:bg-gray-950/50">
        <div className="max-w-2xl mx-auto bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] shadow-sm border dark:border-gray-800">
          <div className="flex items-center gap-2 mb-6 border-b pb-4 dark:border-gray-800">
              <Sparkles className="w-5 h-5 text-secondary" />
              <h4 className="text-[11px] font-black text-gray-400 uppercase">ملخص الدرس والمعلومات الهامة</h4>
          </div>
          <div className="text-right leading-[1.8] text-gray-700 dark:text-gray-300 font-bold text-sm whitespace-pre-wrap selection:bg-secondary/20">
            {content}
          </div>
        </div>
      </div>
      <div className="p-4 border-t dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md flex gap-2">
          <button onClick={handleCopy} className="flex-1 py-3.5 bg-gray-900 text-white rounded-2xl text-[10px] font-black shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2">
            <Bookmark className="w-4 h-4" /> نسخ النص بالكامل
          </button>
          <button onClick={onBack} className="flex-1 py-3.5 bg-secondary text-white rounded-2xl text-[10px] font-black shadow-lg shadow-secondary/20 active:scale-95 transition-all uppercase tracking-widest">إغلاق القارئ</button>
      </div>
    </div>
  );
};

const LectureViewPage: React.FC<LectureViewPageProps> = ({ 
    onBack, userData, lessonData, lectureId: propId, lectureTitle = "درس تعليمي" 
}) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'comments' | 'docs' | 'notes' | 'info'>('info');
  const [activeBlockView, setActiveBlockView] = useState<{type: string, data: any} | null>(null);
  const [currentMedia, setCurrentMedia] = useState<{type: string, url: string} | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const videoPlayerRef = useRef<any>(null);
  const [pendingSeekTime, setPendingSeekTime] = useState<number | null>(null);

  // Core Data
  const lessonId = lessonData?.id || propId || 'default_lesson';
  const displayTitle = lessonData?.title || lessonData?.name || lectureTitle;
  const blocks = lessonData?.blocks || [];
  const objectives = lessonData?.objectives || [];
  const attachments = lessonData?.attachments ? Object.values(lessonData.attachments) : [];
  const currentUserUid = userData?.user_id || userData?.uid;

  // Interaction State
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  
  // Comments & Social
  const [commentsList, setCommentsList] = useState<any[]>([]);
  const [userFollowStatus, setUserFollowStatus] = useState<Record<string, boolean>>({});
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportConfig, setReportConfig] = useState<{type: ReportType, name: string}>({ type: 'lecture', name: '' });

  // Notes State
  const [notes, setNotes] = useState<any[]>([]);
  const [newNoteText, setNewNoteText] = useState('');

  // 1. Fetch Interactions & Progress
  useEffect(() => {
    if (!currentUserUid || !lessonId) return;

    onValue(ref(db, `sys/users/library/${currentUserUid}/${lessonId}`), (snap) => setIsSaved(snap.exists()));
    onValue(ref(db, `comm/engagement/likes/${lessonId}/${currentUserUid}`), (snap) => setIsLiked(snap.val() === true));
    onValue(ref(db, `comm/engagement/likes_count/${lessonId}`), (snap) => setLikesCount(snap.val() || 0));

    const subjectId = lessonData?.subjectId;
    if (subjectId) {
        const contextId = lessonData?.contextId || 'general';
        onValue(ref(db, `edu/learner/progress/${currentUserUid}/${contextId}/${subjectId}/completed_lessons/${lessonId}`), (snap) => setIsFinished(snap.exists()));
    }
  }, [lessonId, currentUserUid, lessonData]);

  // 2. Fetch Comments
  useEffect(() => {
    const unsub = onValue(ref(db, `comm/engagement/comments/${lessonId}`), (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val()).map(([k, v]: any) => ({ id: k, ...v })).sort((a, b) => b.timestamp - a.timestamp);
        setCommentsList(list);
        list.forEach(c => checkFollowStatus(c.senderId));
      } else setCommentsList([]);
    });
    return () => unsub();
  }, [lessonId]);

  // 3. Fetch Notes
  useEffect(() => {
    if (!currentUserUid || !lessonId) return;
    const unsub = onValue(ref(db, `sys/users/notes/${currentUserUid}/${lessonId}`), (snap) => {
        if (snap.exists()) {
            setNotes(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })).sort((a, b) => a.time - b.time));
        } else setNotes([]);
    });
    return () => unsub();
  }, [lessonId, currentUserUid]);

  const checkFollowStatus = async (targetUid: string) => {
      if (!currentUserUid || targetUid === currentUserUid || userFollowStatus[targetUid]) return;
      const snap = await get(ref(db, `comm/engagement/social_graph/friends/${currentUserUid}/${targetUid}`));
      if (snap.exists()) setUserFollowStatus(prev => ({ ...prev, [targetUid]: true }));
  };

  // Initialize Media
  useEffect(() => {
    if (lessonData?.videoUrl) setCurrentMedia({ type: 'video', url: lessonData.videoUrl });
    else if (blocks.length > 0) {
        const firstMedia = blocks.find((b: any) => ['video', 'audio', 'image'].includes(b.type));
        if (firstMedia) setCurrentMedia({ type: firstMedia.type, url: firstMedia.url });
    }
  }, [lessonData, blocks]);

  useEffect(() => {
      if (pendingSeekTime !== null && currentMedia?.type === 'video' && videoPlayerRef.current) {
          const timer = setTimeout(() => {
              if (videoPlayerRef.current?.seekTo) {
                  videoPlayerRef.current.seekTo(pendingSeekTime);
                  setPendingSeekTime(null);
              }
          }, 500);
          return () => clearTimeout(timer);
      }
  }, [currentMedia, pendingSeekTime]);

  const handleComplete = async () => {
    if (!currentUserUid || !lessonId || !lessonData?.subjectId || isFinished) return;
    const contextId = lessonData.contextId || 'general';
    await set(ref(db, `edu/learner/progress/${currentUserUid}/${contextId}/${lessonData.subjectId}/completed_lessons/${lessonId}`), true);
  };

  const handleLike = async () => {
      if (!currentUserUid) return alert("يرجى تسجيل الدخول");
      const likePath = `comm/engagement/likes/${lessonId}/${currentUserUid}`;
      const countPath = `comm/engagement/likes_count/${lessonId}`;
      if (isLiked) {
          await remove(ref(db, likePath));
          await runTransaction(ref(db, countPath), (current) => (current || 0) - 1);
      } else {
          await set(ref(db, likePath), true);
          await runTransaction(ref(db, countPath), (current) => (current || 0) + 1);
      }
  };

  const handleSave = async () => {
    if (!currentUserUid) return alert("يرجى تسجيل الدخول للحفظ");
    const refPath = ref(db, `sys/users/library/${currentUserUid}/${lessonId}`);
    if (isSaved) await remove(refPath);
    else await set(refPath, { id: lessonId, title: displayTitle, type: 'lesson', savedAt: Date.now(), image: lessonData?.image || "" });
  };

  const handleReport = (type: ReportType, name: string) => {
    setReportConfig({ type, name });
    setIsReportOpen(true);
  };

  const handleSaveNote = async () => {
    if (!newNoteText.trim()) return;
    const noteRef = push(ref(db, `sys/users/notes/${currentUserUid}/${lessonId}`));
    await set(noteRef, {
        text: newNoteText,
        time: currentTime,
        timestamp: serverTimestamp()
    });
    setNewNoteText('');
  };

  const handleSeekTo = (time: number) => {
    if (currentMedia?.type === 'video') {
        if (videoPlayerRef.current?.seekTo) {
            videoPlayerRef.current.seekTo(time);
        }
    } else {
        const videoBlock = blocks.find((b: any) => b.type === 'video');
        if (videoBlock) {
            setPendingSeekTime(time);
            setCurrentMedia({ type: 'video', url: videoBlock.url });
            setActiveBlockView(null);
        } else if (lessonData?.videoUrl) {
            setPendingSeekTime(time);
            setCurrentMedia({ type: 'video', url: lessonData.videoUrl });
            setActiveBlockView(null);
        } else {
            alert("لا يوجد فيديو في هذا الدرس للانتقال إليه.");
        }
    }
  };

  return (
    <div className="w-full h-full bg-gray-50 dark:bg-gray-950 flex flex-col relative animate-fade-in overflow-hidden transition-colors">
      <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type={reportConfig.type} targetName={reportConfig.name} />
      
      {activeBlockView?.type === 'pdf' && <AdvancedPDFReader url={activeBlockView.data.url} title={displayTitle} onBack={() => setActiveBlockView(null)} />}
      {activeBlockView?.type === 'text' && <TextReader content={activeBlockView.data.content} title={displayTitle} onBack={() => setActiveBlockView(null)} />}
      {fullscreenImage && <FullscreenImageViewer url={fullscreenImage} onClose={() => setFullscreenImage(null)} />}

      <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
        {currentMedia?.type === 'video' ? (
            <LectureVideoPlayer 
                ref={videoPlayerRef}
                src={currentMedia.url} 
                title={displayTitle} 
                onBack={onBack} 
                onReport={() => handleReport('lecture', displayTitle)} 
                onComplete={handleComplete} 
                onTimeUpdate={(time: number) => setCurrentTime(time)}
            />
        ) : currentMedia?.type === 'audio' ? (
            <div className="w-full h-full bg-gradient-to-br from-indigo-900 to-primary flex flex-col items-center justify-center p-10 animate-fade-in">
                <button onClick={onBack} className="absolute top-10 right-6 p-2.5 bg-white/10 text-white rounded-xl backdrop-blur-md active:scale-95 transition-all z-20"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                <div className="w-24 h-24 bg-white/20 backdrop-blur-xl rounded-[2.5rem] flex items-center justify-center text-white mb-6 animate-pulse">
                    <Headphones className="w-12 h-12" />
                </div>
                <div className="text-center mb-10">
                    <h3 className="text-white font-black text-sm mb-1">{displayTitle}</h3>
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest">Audio Lecture Player</p>
                </div>
                <WaveformAudioPlayer src={currentMedia.url} onTimeUpdate={(time: number) => setCurrentTime(time)} />
            </div>
        ) : currentMedia?.type === 'image' ? (
            <div 
                className="w-full h-full bg-gray-900 flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer"
                onClick={() => setFullscreenImage(currentMedia.url)}
            >
                <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="absolute top-10 right-6 p-2.5 bg-white/10 text-white rounded-xl backdrop-blur-md active:scale-95 transition-all z-20"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                <div className="flex-1 w-full flex items-center justify-center p-4">
                    <img src={currentMedia.url} alt="Media" className="max-w-full max-h-full object-contain shadow-2xl rounded-lg" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 pointer-events-none">
                    <span className="bg-black/60 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2">
                        <Maximize2 className="w-4 h-4" /> اضغط للعرض الكامل
                    </span>
                </div>
            </div>
        ) : (
            <div className="text-center text-white/20 p-10 flex flex-col items-center">
                <PlayCircle className="w-16 h-16 mb-4" />
                <p className="text-xs font-black">اختر محتوى لبدء العرض</p>
            </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-900 p-5 shadow-sm border-b dark:border-gray-800 z-10">
        <div className="flex justify-between items-start mb-4">
            <div className="text-right">
                <h1 className="text-base font-black text-gray-800 dark:text-white leading-tight">{displayTitle}</h1>
                <div className="flex items-center justify-end gap-2 mt-1">
                    <span className="text-[9px] text-gray-400 font-bold">{lessonData?.lessonNumber ? `الدرس ${lessonData.lessonNumber}` : 'محتوى أكاديمي'}</span>
                    <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
                    <span className="text-[9px] text-primary font-black">{lessonData?.unit || 'قسم عام'}</span>
                </div>
            </div>
            <div className="flex gap-2">
                <button onClick={handleSave} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isSaved ? 'bg-yellow-400 text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-400'}`}>
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                </button>
                <button onClick={handleLike} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isLiked ? 'bg-primary text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-400'}`}>
                    <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>
            </div>
        </div>
        <button onClick={handleComplete} disabled={isFinished} className={`w-full py-3.5 rounded-2xl flex items-center justify-center gap-2.5 transition-all text-[11px] font-black ${isFinished ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-gray-900 text-white'}`}>
            <Check className="w-4 h-4" />
            <span>{isFinished ? 'تم إكمال هذا الدرس بنجاح' : 'تحديد الدرس كمكتمل'}</span>
        </button>
      </div>

      <div className="flex bg-white dark:bg-gray-900 px-2 pt-2 border-b dark:border-gray-800 sticky top-0 z-10 overflow-x-auto no-scrollbar">
        {[
            { id: 'info', label: 'المحتوى', icon: Layout },
            { id: 'comments', label: 'المناقشة', icon: MessageCircle, badge: commentsList.length },
            { id: 'docs', label: 'المرفقات', icon: Paperclip, badge: attachments.length },
            { id: 'notes', label: 'ملاحظاتي', icon: StickyNote }
        ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`min-w-[80px] flex-1 py-3 text-[10px] font-black border-b-2 transition-all flex items-center justify-center gap-1.5 ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-gray-400'}`}>
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && <span className="bg-gray-50 dark:bg-gray-800 px-1 py-0.5 rounded-md text-[8px]">{tab.badge}</span>}
            </button>
        ))}
      </div>

      <div className="flex-1 bg-gray-50 dark:bg-gray-950 overflow-y-auto no-scrollbar">
        {activeTab === 'info' && (
            <div className="p-4 space-y-6 animate-fade-in pb-10">
                {objectives.length > 0 && (
                    <div className="bg-emerald-50 dark:bg-emerald-900/10 p-5 rounded-[2rem] border border-emerald-100 dark:border-emerald-900/30">
                        <div className="flex items-center justify-end gap-2 mb-4">
                            <h4 className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase">ماذا سنتعلم؟</h4>
                            <Target className="w-4 h-4 text-emerald-500" />
                        </div>
                        <div className="space-y-2">
                            {objectives.map((obj: string, i: number) => (
                                <div key={i} className="flex items-start justify-end gap-2">
                                    <p className="text-[11px] font-bold text-gray-600 dark:text-gray-400 text-right">{obj}</p>
                                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-1.5 shrink-0"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                <div className="space-y-3">
                    {blocks.map((block: any) => (
                        <div key={block.id} onClick={() => {
                              if (['video', 'audio', 'image'].includes(block.type)) setCurrentMedia({ type: block.type, url: block.url });
                              else if (block.type === 'pdf' || block.type === 'text') setActiveBlockView({ type: block.type, data: block });
                              else if (block.type === 'link') window.open(block.url, '_blank');
                          }}
                          className={`p-4 rounded-[1.8rem] border-2 flex items-center justify-between transition-all cursor-pointer group ${currentMedia?.url === block.url ? 'bg-primary/5 border-primary shadow-sm' : 'bg-white dark:bg-gray-900 border-transparent hover:border-gray-200 dark:hover:border-gray-800'}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-inner transition-colors ${currentMedia?.url === block.url ? 'bg-primary text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-400 group-hover:text-primary'}`}>
                                    {block.type === 'video' && <PlayCircle className="w-5 h-5" />}
                                    {block.type === 'audio' && <Headphones className="w-5 h-5" />}
                                    {block.type === 'pdf' && <FileText className="w-5 h-5" />}
                                    {block.type === 'image' && <ImageIcon className="w-5 h-5" />}
                                    {block.type === 'text' && <AlignRight className="w-5 h-5" />}
                                    {block.type === 'link' && <LinkIcon className="w-5 h-5" />}
                                </div>
                                <div className="text-right">
                                    <h5 className={`text-[11px] font-black ${currentMedia?.url === block.url ? 'text-primary' : 'text-gray-800 dark:text-white'}`}>{block.type === 'video' ? 'شرح الفيديو' : block.type === 'audio' ? 'شرح صوتي' : block.type === 'pdf' ? 'ملخص PDF' : block.type === 'image' ? 'وسيلة تعليمية' : block.type === 'text' ? 'محتوى نصي' : 'رابط خارجي'}</h5>
                                    <p className="text-[8px] text-gray-400 font-bold uppercase tracking-widest">{block.type}</p>
                                </div>
                            </div>
                            <div className={`p-1.5 rounded-lg transition-transform group-hover:translate-x-1 ${currentMedia?.url === block.url ? 'bg-primary/10 text-primary' : 'text-gray-300'}`}><ChevronRight className="w-4 h-4 rotate-180" /></div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {activeTab === 'comments' && (
            <CommentSection 
                comments={commentsList} 
                currentUserUid={currentUserUid} 
                userFollowStatus={userFollowStatus} 
                lessonId={lessonId}
                onPostComment={(text, options = {}) => {
                    const refC = ref(db, `comm/engagement/comments/${lessonId}`);
                    push(refC, { senderId: currentUserUid, senderName: userData?.display_name || 'مستخدم', senderAvatar: userData?.user_photo || '', text, timestamp: serverTimestamp(), likes: 0, parentId: options.parentId || null, replyToName: options.replyToName || null, mentions: options.mentions || [] });
                }}
                onFollowUser={async (uid) => {
                    if (userFollowStatus[uid]) return;
                    await set(ref(db, `comm/engagement/social_graph/requests/${uid}/${currentUserUid}`), { fromUID: currentUserUid, timestamp: serverTimestamp() });
                    alert("تم إرسال طلب المتابعة");
                }}
                onReport={handleReport}
            />
        )}

        {activeTab === 'notes' && (
            <div className="p-4 space-y-4 animate-fade-in pb-20">
                <div className="bg-white dark:bg-gray-900 p-4 rounded-[1.8rem] border dark:border-gray-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-1 rounded-lg">الزمن الحالي: {Math.floor(currentTime / 60)}:{(Math.floor(currentTime % 60)).toString().padStart(2, '0')}</span>
                        <h4 className="text-[10px] font-black text-gray-400 uppercase">إضافة ملاحظة زمنية</h4>
                    </div>
                    <textarea value={newNoteText} onChange={e => setNewNoteText(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold outline-none h-24 resize-none mb-3" placeholder="اكتب ملاحظتك هنا..." />
                    <button onClick={handleSaveNote} className="w-full py-3 bg-primary text-white rounded-xl text-[10px] font-black shadow-lg shadow-primary/20 active:scale-95 transition-all">حفظ الملاحظة</button>
                </div>
                <div className="space-y-3">
                    {notes.map((note: any) => (
                        <div key={note.id} className="bg-white dark:bg-gray-900 p-4 rounded-2xl border dark:border-gray-800 shadow-sm flex items-start justify-between group active:scale-[0.98] transition-all cursor-pointer" onClick={() => handleSeekTo(note.time)}>
                            <div className="flex flex-col items-center gap-1 shrink-0">
                                <div className="w-10 h-10 bg-primary/5 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors"><Clock className="w-5 h-5" /></div>
                                <span className="text-[8px] font-black text-primary">{Math.floor(note.time / 60)}:{(Math.floor(note.time % 60)).toString().padStart(2, '0')}</span>
                            </div>
                            <div className="text-right flex-1 px-4"><p className="text-[11px] font-bold text-gray-700 dark:text-gray-300 leading-relaxed">{note.text}</p></div>
                            <button onClick={(e) => { e.stopPropagation(); remove(ref(db, `sys/users/notes/${currentUserUid}/${lessonId}/${note.id}`)); }} className="p-1.5 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {activeTab === 'docs' && (
            <div className="p-4 space-y-3 animate-fade-in">
                {attachments.map((att: any, idx: number) => (
                    <div key={idx} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border dark:border-gray-800 shadow-sm flex items-center justify-between group active:scale-[0.98] transition-all" onClick={() => window.open(att.url, '_blank')}>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-primary/5 rounded-[1.2rem] flex items-center justify-center text-primary shadow-inner group-hover:bg-primary group-hover:text-white transition-colors"><FileText className="w-6 h-6" /></div>
                            <div className="text-right">
                                <h4 className="font-black text-xs dark:text-white mb-1 truncate max-w-[180px]">{att.name}</h4>
                                <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">{att.type || 'DOC'}</p>
                            </div>
                        </div>
                        <Download className="w-5 h-5 text-gray-200 group-hover:text-primary transition-colors" />
                    </div>
                ))}
                {attachments.length === 0 && <p className="text-center py-10 text-xs font-bold text-gray-400">لا توجد مرفقات</p>}
            </div>
        )}
      </div>
    </div>
  );
};

export default LectureViewPage;
