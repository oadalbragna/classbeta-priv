
import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowRight, Play, Pause, Download, MessageCircle, FileText, 
  Share2, ThumbsUp, Star, MoreVertical, Send, Bookmark, Flag, 
  MoreHorizontal, BellOff, AtSign, User, Clock, Settings, Volume2, VolumeX, Maximize, Minimize, Check,
  UserPlus, UserCheck, Paperclip, Video, ExternalLink, RotateCcw
} from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { db } from '../firebase';
import { ref, set, remove, onValue, push, serverTimestamp, query, orderByChild, limitToLast, get, runTransaction } from 'firebase/database';

interface LectureViewPageProps {
  onBack: () => void;
  lectureTitle?: string;
  lectureId?: string; 
  userData?: any;
  lessonData?: any; 
}

interface Comment {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    senderAvatar: string;
    timestamp: number;
    likes: number;
}

interface Note {
  id: number;
  time: number; 
  text: string;
  date: string;
}

// --- Local WaveformAudioPlayer Component ---
const WaveformAudioPlayer = ({ src, onPlay }: { src: string, onPlay: () => void }) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [speed, setSpeed] = useState(1);

    const togglePlay = () => {
        const audio = audioRef.current;
        if (audio) {
            if (audio.paused) {
                audio.play()
                    .then(() => {
                        setIsPlaying(true);
                        onPlay();
                    })
                    .catch(e => console.error("Audio play error:", e));
            } else {
                audio.pause();
                setIsPlaying(false);
            }
        }
    };

    const handleRewind = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (audioRef.current) {
            audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5);
        }
    };

    const toggleSpeed = (e: React.MouseEvent) => {
        e.stopPropagation();
        const speeds = [1, 1.5, 2];
        const nextSpeed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
        setSpeed(nextSpeed);
        if (audioRef.current) audioRef.current.playbackRate = nextSpeed;
    };

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!audioRef.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const pct = x / rect.width;
        audioRef.current.currentTime = pct * audioRef.current.duration;
    };

    return (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-2 rounded-[1.8rem] flex flex-col gap-2 w-full shadow-lg select-none">
            <audio 
                ref={audioRef} 
                src={src} 
                onTimeUpdate={() => setProgress((audioRef.current?.currentTime || 0) / (audioRef.current?.duration || 1) * 100)} 
                onEnded={() => setIsPlaying(false)} 
            />
            <div className="flex items-center gap-2 px-1">
                <button onClick={togglePlay} className="w-10 h-10 bg-primary text-white rounded-2xl flex items-center justify-center shrink-0 active:scale-90 transition-all">{isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current mr-0.5" />}</button>
                <div className="flex-1 h-8 flex items-end gap-1 px-1 overflow-hidden cursor-pointer" onClick={handleProgressClick}>
                    {Array.from({ length: 24 }).map((_, i) => (
                        <div key={i} className={`flex-1 rounded-full transition-all ${progress > (i*4.1) ? 'bg-primary' : 'bg-gray-100 dark:bg-gray-800'}`} style={{ height: `${20 + Math.random() * 80}%` }}></div>
                    ))}
                </div>
                <div className="flex gap-1 shrink-0">
                    <button onClick={handleRewind} className="w-8 h-8 bg-gray-50 dark:bg-gray-800 text-gray-400 rounded-xl flex items-center justify-center active:bg-primary active:text-white transition-all">
                        <RotateCcw className="w-4 h-4" />
                    </button>
                    <button onClick={toggleSpeed} className="px-2 h-8 bg-gray-50 dark:bg-gray-800 text-primary rounded-xl flex items-center justify-center text-[10px] font-black active:scale-90 transition-all">
                        {speed}x
                    </button>
                </div>
            </div>
        </div>
    );
};

const LectureViewPage: React.FC<LectureViewPageProps> = ({ 
    onBack, 
    lectureTitle = "درس تعليمي", 
    lectureId: propId,
    userData,
    lessonData
}) => {
  const [activeTab, setActiveTab] = useState<'comments' | 'docs' | 'notes'>('comments');
  
  // Use passed lesson data or fallback
  const lessonId = lessonData?.id || propId || 'default_lesson';
  const displayTitle = lessonData?.title || lessonData?.name || lectureTitle;
  const videoUrl = lessonData?.videoUrl || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
  const attachments = lessonData?.attachments ? Object.values(lessonData.attachments) : []; 

  // --- Video State ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSettings, setShowSettings] = useState(false);

  // --- Interaction State ---
  const [comment, setComment] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  
  // --- Notes State ---
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  
  // Report Dialog States
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportConfig, setReportConfig] = useState<{type: ReportType, name: string}>({ type: 'lecture', name: '' });
  
  const [showMenu, setShowMenu] = useState(false);
  const [activeCommentMenu, setActiveCommentMenu] = useState<string | null>(null);

  // Comments State (Real Data)
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [userFollowStatus, setUserFollowStatus] = useState<Record<string, boolean>>({});
  const [isFinished, setIsFinished] = useState(false);

  // Use local data or props (No Firebase Auth check directly)
  const currentUserUid = userData?.user_id || userData?.uid;

  // 1. Fetch Interaction Status (Like/Save/Count)
  useEffect(() => {
    if (!currentUserUid) return;

    // Check Saved
    const savedRef = ref(db, `users/library/${currentUserUid}/${lessonId}`);
    onValue(savedRef, (snap) => setIsSaved(snap.exists()));

    // Check Liked
    const likedRef = ref(db, `engagement/likes/${lessonId}/${currentUserUid}`);
    onValue(likedRef, (snap) => setIsLiked(snap.val() === true));

    // Get Total Likes Count
    const likesCountRef = ref(db, `engagement/likes_count/${lessonId}`);
    onValue(likesCountRef, (snap) => setLikesCount(snap.val() || 0));

    // Check Finished Progress
    const contextId = lessonData?.contextId || 'general';
    const subjectId = lessonData?.subjectId;
    if (subjectId) {
        const finishedRef = ref(db, `users/progress/${currentUserUid}/${contextId}/${subjectId}/completed_lessons/${lessonId}`);
        onValue(finishedRef, (snap) => setIsFinished(snap.exists()));
    }

  }, [lessonId, currentUserUid, lessonData]);


  // 2. Fetch Comments
  useEffect(() => {
    const commentsRef = ref(db, `engagement/comments/${lessonId}`);
    // Limit to last 50 for performance
    const q = query(commentsRef, orderByChild('timestamp'), limitToLast(50));

    const unsubscribe = onValue(q, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const loadedComments = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key,
          ...val
        })).sort((a, b) => b.timestamp - a.timestamp); // Newest first
        setCommentsList(loadedComments);
        
        // Check follow status for authors
        loadedComments.forEach(c => checkFollowStatus(c.senderId));
      } else {
        setCommentsList([]);
      }
    });

    return () => unsubscribe();
  }, [lessonId]);

  const checkFollowStatus = async (targetUid: string) => {
      if (!currentUserUid || targetUid === currentUserUid) return;
      const friendRef = ref(db, `engagement/social_graph/friends/${currentUserUid}/${targetUid}`);
      const snap = await get(friendRef);
      if (snap.exists()) {
          setUserFollowStatus(prev => ({ ...prev, [targetUid]: true }));
      }
  };

  // --- Video Logic ---
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => setCurrentTime(video.currentTime);
    const updateDuration = () => setDuration(video.duration);
    const onEnd = () => {
        setIsPlaying(false);
        if (!isFinished) handleComplete();
    };
    // Listen to actual video state
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateDuration);
    video.addEventListener('ended', onEnd);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);

    return () => {
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateDuration);
      video.removeEventListener('ended', onEnd);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, [isFinished, lessonData, currentUserUid]); // Added dependencies for auto-complete

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(e => console.error("Play error:", e));
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  const changeSpeed = (speed: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      setPlaybackSpeed(speed);
      setShowSettings(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const jumpToTime = (timeInSeconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = timeInSeconds;
      videoRef.current.play().catch(e => console.error("Seek play error:", e));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Notes Logic (Local Only as requested) ---
  const addNote = () => {
    if (!newNoteText.trim()) return;
    const currentVideoTime = videoRef.current ? Math.floor(videoRef.current.currentTime) : 0;
    
    const note: Note = {
      id: Date.now(),
      time: currentVideoTime,
      text: newNoteText,
      date: "الآن"
    };
    
    setNotes([note, ...notes]);
    setNewNoteText('');
  };

  // --- Interaction Handlers ---

  const handleComplete = async () => {
    if (!currentUserUid || !lessonId || !lessonData?.subjectId) return;
    
    const contextId = lessonData.contextId || 'general';
    const completeRef = ref(db, `users/progress/${currentUserUid}/${contextId}/${lessonData.subjectId}/completed_lessons/${lessonId}`);
    
    try {
        if (isFinished) {
            await remove(completeRef);
        } else {
            await set(completeRef, true);
        }
    } catch (e) {
        console.error("Error toggling complete:", e);
    }
  };

  const handleLike = async () => {
      if (!currentUserUid) return alert("يرجى تسجيل الدخول");
      const likePath = `engagement/likes/${lessonId}/${currentUserUid}`;
      const countPath = `engagement/likes_count/${lessonId}`;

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
    const libraryRef = ref(db, `users/library/${currentUserUid}/${lessonId}`);

    try {
        if (isSaved) {
            await remove(libraryRef);
        } else {
            await set(libraryRef, {
                id: lessonId,
                title: displayTitle,
                type: 'lesson',
                savedAt: Date.now(),
                progress: currentTime / duration * 100 || 0,
                image: lessonData?.image || "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&q=80" 
            });
        }
    } catch (e) {
        console.error("Error toggling save:", e);
    }
  };

  const handleShare = async () => {
      const shareData = {
          title: displayTitle,
          text: `شاهد هذا الدرس المميز على منصة ClassEdu: ${displayTitle}`,
          url: window.location.href // Or deep link if app
      };

      if (navigator.share) {
          try {
              await navigator.share(shareData);
          } catch (e) { console.log('Share canceled'); }
      } else {
          navigator.clipboard.writeText(shareData.url);
          alert("تم نسخ الرابط للحافظة");
      }
  };

  const submitComment = async () => {
    if (!comment.trim() || !currentUserUid) return;
    
    try {
      const commentsRef = ref(db, `engagement/comments/${lessonId}`);
      await push(commentsRef, {
        senderId: currentUserUid,
        senderName: userData?.display_name || 'مستخدم',
        senderAvatar: userData?.user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUserUid}`,
        text: comment,
        timestamp: serverTimestamp(),
        likes: 0
      });
      setComment('');
    } catch (error) {
      console.error("Failed to post comment:", error);
    }
  };

  const handleFollowUser = async (targetUid: string) => {
      if (!currentUserUid || targetUid === currentUserUid) return;
      
      try {
          if (userFollowStatus[targetUid]) {
              // Unfollow logic (remove friend)
              if(!confirm("إلغاء المتابعة؟")) return;
              await remove(ref(db, `engagement/social_graph/friends/${currentUserUid}/${targetUid}`));
              setUserFollowStatus(prev => ({ ...prev, [targetUid]: false }));
          } else {
              // Send Request
              await set(ref(db, `engagement/social_graph/requests/${targetUid}/${currentUserUid}`), {
                  fromUID: currentUserUid,
                  timestamp: serverTimestamp()
              });
              alert("تم إرسال طلب المتابعة");
          }
      } catch (e) {
          console.error(e);
      }
  };

  const handleReport = (type: ReportType, name: string) => {
    setReportConfig({ type, name });
    setIsReportOpen(true);
    setShowMenu(false);
    setActiveCommentMenu(null);
  };

  const renderCommentText = (text: string) => {
    return text.split(' ').map((word, idx) => {
      if (word.startsWith('@')) {
        return <span key={idx} className="text-blue-600 dark:text-blue-400 font-bold mx-0.5 cursor-pointer hover:underline">{word}</span>;
      }
      return word + ' ';
    });
  };

  // Helper for attachments display
  const getAttachmentIcon = (type: string) => {
      if (type === 'pdf') return <FileText className="w-5 h-5 text-red-500" />;
      if (type === 'video') return <Video className="w-5 h-5 text-purple-500" />;
      if (type === 'link') return <ExternalLink className="w-5 h-5 text-blue-500" />;
      return <Paperclip className="w-5 h-5 text-gray-500" />;
  };

  return (
    <div className="w-full h-full bg-gray-50 dark:bg-gray-950 flex flex-col relative animate-fade-in overflow-hidden transition-colors duration-300">
      
      <ReportDialog 
        isOpen={isReportOpen} 
        onClose={() => setIsReportOpen(false)} 
        type={reportConfig.type}
        targetName={reportConfig.name}
      />

      {/* --- Interactive Video Player --- */}
      <div 
        ref={playerContainerRef} 
        className={`relative w-full bg-black group shrink-0 shadow-lg ${isFullscreen ? 'h-full z-50 flex items-center justify-center' : 'aspect-video'}`}
      >
        <video 
          ref={videoRef}
          src={videoUrl}
          className="w-full h-full object-contain"
          onClick={togglePlay}
          playsInline
        />
        
        {/* Overlay Controls */}
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
           <button onClick={onBack} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20">
             <ArrowRight className="w-5 h-5 rotate-180" />
           </button>
           
           <div className="relative">
              <button onClick={() => setShowMenu(!showMenu)} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20">
                 <MoreVertical className="w-5 h-5" />
              </button>
              {showMenu && (
                 <div className="absolute top-10 right-0 bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden w-40 animate-scale-in origin-top-right text-black dark:text-white border border-gray-100 dark:border-gray-700">
                    <button 
                      onClick={() => handleReport('lecture', displayTitle)}
                      className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                       <span>إبلاغ عن محتوى</span>
                       <Flag className="w-4 h-4" />
                    </button>
                 </div>
              )}
           </div>
        </div>

        {/* Center Play Button */}
        {!isPlaying && (
          <button 
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center z-0"
          >
            <div className="w-16 h-16 bg-black/40 backdrop-blur-sm text-white rounded-full flex items-center justify-center shadow-lg border border-white/20 hover:scale-110 transition-transform">
              <Play className="w-8 h-8 fill-current ml-1" />
            </div>
          </button>
        )}

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
           <div className="relative w-full h-1 group/bar cursor-pointer flex items-center">
              <input 
                type="range" 
                min={0} 
                max={duration || 100} 
                value={currentTime} 
                onChange={handleSeek}
                className="absolute w-full h-full opacity-0 cursor-pointer z-20"
              />
              <div className="w-full h-1 bg-gray-600 rounded-full overflow-hidden relative">
                 <div 
                   className="h-full bg-primary absolute top-0 left-0" 
                   style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                 ></div>
              </div>
              <div 
                className="absolute w-3 h-3 bg-white rounded-full shadow-sm z-10 pointer-events-none transition-all"
                style={{ left: `calc(${(currentTime / (duration || 1)) * 100}% - 6px)` }}
              ></div>
           </div>
           
           <div className="flex justify-between items-center text-white">
              <div className="flex items-center gap-3">
                 <button onClick={togglePlay}>
                   {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                 </button>
                 <button onClick={toggleMute}>
                   {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                 </button>
                 <span className="text-xs font-mono select-none" dir="ltr">
                   {formatTime(currentTime)} / {formatTime(duration)}
                 </span>
              </div>
              
              <div className="flex items-center gap-3 relative">
                 <div className="relative">
                    <button 
                      onClick={() => setShowSettings(!showSettings)}
                      className="text-xs bg-white/20 px-2 py-1 rounded hover:bg-white/30 transition-colors font-bold w-12"
                    >
                      {playbackSpeed}x
                    </button>
                    {showSettings && (
                      <div className="absolute bottom-8 right-0 bg-black/90 backdrop-blur-md rounded-lg overflow-hidden w-24 shadow-xl border border-white/10 animate-scale-in">
                         {[0.5, 1.0, 1.5, 2.0].map(speed => (
                           <button 
                             key={speed}
                             onClick={() => changeSpeed(speed)}
                             className={`w-full text-center py-2 text-xs hover:bg-white/20 flex justify-between px-3 ${playbackSpeed === speed ? 'text-primary font-bold' : 'text-white'}`}
                           >
                             <span>{speed}x</span>
                             {playbackSpeed === speed && <Check className="w-3 h-3" />}
                           </button>
                         ))}
                      </div>
                    )}
                 </div>

                 <button onClick={toggleFullscreen}>
                   {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                 </button>
              </div>
           </div>
        </div>
      </div>

      {/* --- Action Bar --- */}
      <div className="bg-white dark:bg-gray-900 p-4 shadow-sm border-b border-gray-100 dark:border-gray-800 z-10 transition-colors">
        <h1 className="text-lg font-bold text-gray-800 dark:text-white text-left leading-tight mb-3">{displayTitle}</h1>
        
        <div className="flex items-center justify-between gap-2">
           <div className="flex gap-2 w-full">
              <button 
                onClick={handleLike}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isLiked ? 'bg-primary text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
              >
                 <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                 <span className="text-xs font-bold">{likesCount > 0 ? likesCount : 'أعجبني'}</span>
              </button>

              <button 
                onClick={handleComplete}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isFinished ? 'bg-emerald-500 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
              >
                 <Check className={`w-4 h-4 ${isFinished ? 'stroke-[3px]' : ''}`} />
                 <span className="text-xs font-bold">{isFinished ? 'مكتمل' : 'إكمال'}</span>
              </button>
              
              <button 
                onClick={handleSave}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isSaved ? 'bg-yellow-400 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
              >
                 <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                 <span className="text-xs font-bold">{isSaved ? 'تم الحفظ' : 'حفظ'}</span>
              </button>

              <button onClick={handleShare} className="flex-1 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-xl flex items-center justify-center gap-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all active:scale-95">
                 <Share2 className="w-4 h-4" />
                 <span className="text-xs font-bold">مشاركة</span>
              </button>
           </div>
        </div>
      </div>

      {/* --- Tabs --- */}
      <div className="flex bg-white dark:bg-gray-900 px-2 pt-2 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-10 transition-colors">
        <button 
          onClick={() => setActiveTab('comments')}
          className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'comments' ? 'border-primary text-primary' : 'border-transparent text-gray-400 dark:text-gray-500'}`}
        >
          <span>المناقشة</span>
          <span className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded text-[10px]">{commentsList.length}</span>
        </button>
        <button 
          onClick={() => setActiveTab('docs')}
          className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'docs' ? 'border-primary text-primary' : 'border-transparent text-gray-400 dark:text-gray-500'}`}
        >
          <span>المرفقات</span>
          <span className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded text-[10px]">{attachments.length}</span>
        </button>
        <button 
          onClick={() => setActiveTab('notes')}
          className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'notes' ? 'border-primary text-primary' : 'border-transparent text-gray-400 dark:text-gray-500'}`}
        >
          <span>ملاحظاتي</span>
        </button>
      </div>

      {/* --- Content Area --- */}
      <div className="flex-1 bg-gray-50 dark:bg-gray-950 p-4 overflow-y-auto no-scrollbar transition-colors">
        
        {/* Tab: Comments */}
        {activeTab === 'comments' && (
          <div className="space-y-4 pb-20">
             {/* Comments List */}
             {commentsList.map(comment => (
               <div key={comment.id} className="flex gap-3 flex-row group animate-slide-up">
                  <div className="shrink-0 relative">
                      <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden border border-gray-100 dark:border-gray-700">
                        <img src={comment.senderAvatar} alt={comment.senderName} className="w-full h-full object-cover" />
                      </div>
                      {comment.senderId !== currentUserUid && (
                          <button 
                             onClick={() => handleFollowUser(comment.senderId)}
                             className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border border-white shadow-sm ${userFollowStatus[comment.senderId] ? 'bg-green-500 text-white' : 'bg-primary text-white'}`}
                             title={userFollowStatus[comment.senderId] ? "صديق" : "متابعة"}
                          >
                             {userFollowStatus[comment.senderId] ? <UserCheck className="w-2.5 h-2.5" /> : <UserPlus className="w-2.5 h-2.5" />}
                          </button>
                      )}
                  </div>
                  
                  <div className="flex-1">
                     <div className="bg-white dark:bg-gray-900 p-3 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-gray-800 relative">
                        <div className="flex justify-between items-center mb-1">
                           <div className="flex items-center gap-1">
                             <h4 className="font-bold text-xs text-gray-800 dark:text-white">{comment.senderName}</h4>
                           </div>
                           <span className="text-[10px] text-gray-400">{new Date(comment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed text-left dir-ltr">
                          {renderCommentText(comment.text)}
                        </p>

                        {/* Comment Actions Menu Trigger */}
                        <button 
                          onClick={() => setActiveCommentMenu(activeCommentMenu === comment.id ? null : comment.id)}
                          className="absolute top-2 right-2 text-gray-300 hover:text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                     </div>

                     {/* Comment Interactions */}
                     <div className="flex items-center gap-4 mt-1 px-2 text-xs text-gray-500 justify-start">
                        <button className="font-bold hover:text-primary">رد</button>
                        <button className="flex items-center gap-1 hover:text-red-500">
                           <span>{comment.likes || 0}</span>
                           <ThumbsUp className="w-3 h-3" />
                        </button>
                     </div>
                  </div>

                  {/* Comment Context Menu */}
                  {activeCommentMenu === comment.id && (
                    <div className="absolute right-8 mt-8 bg-white dark:bg-gray-800 shadow-xl border border-gray-100 dark:border-gray-700 rounded-lg z-10 w-32 overflow-hidden animate-scale-in">
                        <button 
                          onClick={() => handleReport('comment', `تعليق ${comment.senderName}`)}
                          className="w-full text-right px-4 py-2 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-end gap-2"
                        >
                          <span>إبلاغ</span>
                          <Flag className="w-3 h-3" />
                        </button>
                    </div>
                  )}
               </div>
             ))}

             {commentsList.length === 0 && (
                 <div className="text-center py-10 text-gray-400">
                     <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-20" />
                     <p className="text-xs font-bold">كن أول من يعلق!</p>
                 </div>
             )}
          </div>
        )}

        {/* Tab: Docs */}
        {activeTab === 'docs' && (
          <div className="space-y-3 pb-4">
             {attachments.length > 0 ? (
                 attachments.map((att: any, idx: number) => (
                    <div key={idx} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl flex items-center justify-between shadow-sm hover:border-primary/30 transition-all cursor-pointer" onClick={() => window.open(att.url, '_blank')}>
                        <div className="flex items-center gap-3">
                           <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-500 w-10 h-10 rounded-lg flex items-center justify-center">
                              {getAttachmentIcon(att.type)}
                           </div>
                           <div className="text-left">
                              <h4 className="font-bold text-sm text-gray-800 dark:text-white truncate max-w-[200px]">{att.name}</h4>
                              <p className="text-[10px] text-gray-400 font-bold uppercase">{att.type || 'FILE'}</p>
                           </div>
                        </div>
                        <button className="bg-gray-50 dark:bg-gray-800 p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors">
                           <Download className="w-5 h-5" />
                        </button>
                    </div>
                 ))
             ) : (
                 <div className="text-center py-10 text-gray-400">
                     <Paperclip className="w-12 h-12 mx-auto mb-2 opacity-20" />
                     <p className="text-xs font-bold">لا توجد مرفقات لهذا الدرس</p>
                 </div>
             )}
          </div>
        )}

        {/* Tab: Notes */}
        {activeTab === 'notes' && (
          <div className="space-y-4 pb-20">
             <div className="bg-white dark:bg-gray-900 p-3 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <textarea 
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="أضف ملاحظة شخصية عند توقيت الفيديو..." 
                  className="w-full bg-transparent text-sm p-2 outline-none resize-none h-20 text-left placeholder:text-right dark:text-white placeholder:text-gray-400"
                />
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                   <span className="text-xs font-mono text-gray-400 bg-gray-50 dark:bg-gray-800 px-2 py-1 rounded">
                      {formatTime(currentTime)}
                   </span>
                   <button 
                     onClick={addNote}
                     disabled={!newNoteText.trim()}
                     className="bg-primary text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm hover:bg-green-700 disabled:opacity-50 transition-colors"
                   >
                      حفظ الملاحظة
                   </button>
                </div>
             </div>

             {notes.map(note => (
               <div key={note.id} className="bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-900/30 p-4 rounded-2xl relative animate-slide-up">
                  <div className="flex justify-between items-center mb-2">
                     <span className="text-[10px] text-gray-400">{note.date}</span>
                     <button 
                       onClick={() => jumpToTime(note.time)}
                       className="flex items-center gap-1 text-xs font-bold text-primary bg-white dark:bg-gray-900 px-2 py-1 rounded border border-primary/20 hover:bg-primary hover:text-white transition-colors"
                     >
                        <Play className="w-3 h-3" />
                        <span className="dir-ltr">{formatTime(note.time)}</span>
                     </button>
                  </div>
                  <p className="text-sm text-gray-800 dark:text-gray-200 font-medium text-right leading-relaxed">{note.text}</p>
               </div>
             ))}
          </div>
        )}

      </div>

      {/* Floating Comment Input (Only in Comments Tab) */}
      {activeTab === 'comments' && (
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex items-center gap-2 z-20 transition-colors">
           <button className="bg-primary text-white p-3 rounded-xl shadow-lg hover:bg-green-700 transition-colors" onClick={submitComment}>
              <Send className="w-5 h-5 rotate-180" />
           </button>
           <input 
             type="text" 
             value={comment}
             onChange={(e) => setComment(e.target.value)}
             placeholder="أضف تعليقاً..." 
             className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-xl px-4 py-3 text-right text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all dark:text-white placeholder:text-gray-400"
             onKeyPress={(e) => e.key === 'Enter' && submitComment()}
           />
        </div>
      )}

    </div>
  );
};

export default LectureViewPage;
