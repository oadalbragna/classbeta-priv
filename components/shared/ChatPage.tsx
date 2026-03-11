
// عملية التعديل رقم (87): إضافة دالة مغادرة المجموعة مع ميزة التعيين التلقائي لمشرف بديل في حال مغادرة المسؤول الحالي.

import React, { useState, useEffect, useRef } from 'react';
import UnifiedFileUploader from './UnifiedFileUploader';
import { 
  Send, MoreVertical, Phone, Video, Image as ImageIcon, Mic, Plus, Search, 
  Users, MessageCircle, Archive, BellOff, Flag, Check, ArrowRight, ArrowLeft, 
  LogOut, Info, UserPlus, X, Shield, Trash2, Edit3, Crown, Pin, Reply, Heart, Copy, Loader2, Globe, Forward, Smile, ChevronDown, Clock, UserCheck, Paperclip, Sticker, History, PlayCircle, UploadCloud, PinOff, Music, File, Download, RotateCw, Maximize2, Eye, EyeOff, Pause, Play, Volume2,
  CheckCircle2, FastForward, SkipForward, VolumeX, FileText, Save, Share2, ShieldAlert, RotateCcw, Lock, AtSign, Camera, Settings, UserMinus, ShieldCheck, Unlock, User, MessageSquareText, Bell, PhoneOff, VideoOff, MicOff,
  RefreshCw, ClipboardList, Zap, Tag, DoorOpen, BookOpen
} from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, push, set, serverTimestamp, query, orderByChild, equalTo, update, get, remove, limitToLast, startAt, endAt } from 'firebase/database';
import { db, auth } from '../../firebase';
import { ImageProcessingService, FileCategory } from '../../services/ImageProcessingService';

// --- واجهة المكالمة الغامرة ---
const CallOverlay = ({ call, currentUser, onEnd }: { call: any, currentUser: any, onEnd: () => void }) => {
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(call.type === 'voice');
    const [callTimer, setCallTimer] = useState(0);
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    useEffect(() => {
        let interval: any;
        if (call.status === 'ongoing' && isOnline) {
            interval = setInterval(() => setCallTimer(t => t + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [call.status, isOnline]);

    const formatTime = (s: number) => {
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed inset-0 z-[500] bg-gray-900 flex flex-col items-center justify-between p-10 animate-fade-in text-white">
            <div className="absolute inset-0 opacity-20 pointer-events-none">
                <img src={call.targetAvatar} className="w-full h-full object-cover blur-3xl scale-150" alt="" />
            </div>

            <div className="relative z-10 flex flex-col items-center mt-10">
                {!isOnline && (
                    <div className="bg-red-500 text-white px-4 py-1 rounded-full text-[10px] font-black mb-4 animate-pulse flex items-center gap-2">
                        <ShieldAlert className="w-3 h-3" /> جاري إعادة الاتصال...
                    </div>
                )}
                <div className="w-32 h-32 rounded-full border-4 border-white/20 p-1 mb-6 relative">
                    <img src={call.targetAvatar} className="w-full h-full rounded-full object-cover shadow-2xl" alt="" />
                    {call.status === 'ringing' && isOnline && (
                        <div className="absolute inset-0 rounded-full border-4 border-primary animate-ping"></div>
                    )}
                </div>
                <h2 className="text-2xl font-black mb-2">{call.targetName}</h2>
                <p className="text-sm font-bold opacity-60 flex items-center gap-2">
                    {call.status === 'ringing' ? (
                        <><RefreshCw className="w-4 h-4 animate-spin" /> جاري الاتصال...</>
                    ) : (
                        <><Clock className="w-4 h-4" /> {formatTime(callTimer)}</>
                    )}
                </p>
            </div>

            {call.type === 'video' && !isVideoOff && (
                <div className="absolute inset-0 z-0 bg-black">
                     <div className="w-full h-full flex items-center justify-center">
                        <VideoOff className="w-16 h-16 text-white/10" />
                     </div>
                     <div className="absolute bottom-32 right-6 w-32 h-48 bg-gray-800 rounded-2xl border-2 border-white/20 overflow-hidden shadow-2xl">
                        <img src={currentUser.user_photo} className="w-full h-full object-cover" alt="" />
                     </div>
                </div>
            )}

            <div className="relative z-10 w-full max-w-xs flex flex-col gap-8 mb-10">
                <div className="flex justify-around items-center">
                    <button onClick={() => setIsMuted(!isMuted)} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-white text-black' : 'bg-white/10 text-white'}`}>
                        {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                    </button>
                    {call.type === 'video' && (
                        <button onClick={() => setIsVideoOff(!isVideoOff)} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isVideoOff ? 'bg-white text-black' : 'bg-white/10 text-white'}`}>
                            {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                        </button>
                    )}
                    <button className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center text-white">
                        <Volume2 className="w-6 h-6" />
                    </button>
                </div>
                <button onClick={onEnd} className="w-20 h-20 bg-red-500 text-white rounded-full flex items-center justify-center self-center shadow-2xl shadow-red-500/40 active:scale-90 transition-transform">
                    <PhoneOff className="w-8 h-8 fill-current" />
                </button>
            </div>
        </div>
    );
};

// --- واجهة استقبال المكالمة ---
const IncomingCallOverlay = ({ call, onAccept, onDecline }: any) => (
    <div className="fixed inset-x-4 top-10 z-[600] bg-white dark:bg-gray-800 rounded-[2.5rem] p-4 shadow-2xl border border-primary/20 animate-slide-down flex items-center justify-between">
        <div className="flex items-center gap-3">
            <div className="relative">
                <img src={call.callerAvatar} className="w-12 h-12 rounded-full object-cover border-2 border-primary" alt="" />
                <div className="absolute inset-0 rounded-full border-2 border-primary animate-ping"></div>
            </div>
            <div className="text-right">
                <h4 className="text-sm font-black dark:text-white">{call.callerName}</h4>
                <p className="text-[10px] text-gray-400 font-bold flex items-center gap-1">
                    {call.type === 'voice' ? <Phone className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                    مكالمة {call.type === 'voice' ? 'صوتية' : 'مرئية'} واردة...
                </p>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={onDecline} className="w-10 h-10 bg-red-100 text-red-500 rounded-full flex items-center justify-center active:scale-90 transition-transform">
                <X className="w-5 h-5" />
            </button>
            <button onClick={onAccept} className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center animate-bounce active:scale-90 transition-transform">
                <Phone className="w-5 h-5 fill-current" />
            </button>
        </div>
    </div>
);

// --- مشغل الفيديو الذكي للأبعاد ---
const AdvancedVideoPlayer = ({ src, fileName, hideDownload }: { src: string, fileName?: string, hideDownload?: boolean }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [rotation, setRotation] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [isVertical, setIsVertical] = useState(false);
    const [quality, setQuality] = useState<'auto' | '720p' | '480p'>('auto');
    const controlsTimeout = useRef<any>(null);

    // استعادة موضع المشاهدة
    useEffect(() => {
        const savedTime = localStorage.getItem(`v_pos_${src}`);
        if (savedTime && videoRef.current) {
            videoRef.current.currentTime = parseFloat(savedTime);
        }
    }, [src]);

    const handleMetadata = (e: any) => {
        const video = e.target;
        setIsVertical(video.videoHeight > video.videoWidth);
    };

    const togglePlay = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (videoRef.current) {
            if (isPlaying) videoRef.current.pause();
            else videoRef.current.play();
            setIsPlaying(!isPlaying);
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const duration = videoRef.current.duration || 1;
            setProgress((current / duration) * 100);
            // حفظ الموضع كل 5 ثوانٍ تقريباً لتجنب كثرة الكتابة
            if (Math.floor(current) % 5 === 0) {
                localStorage.setItem(`v_pos_${src}`, current.toString());
            }
        }
    };

    const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation();
        const a = document.createElement('a');
        a.href = src;
        a.download = fileName || `video_${Date.now()}.mp4`;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    return (
        <div 
            className={`relative rounded-3xl overflow-hidden bg-black group shadow-xl border border-white/10 transition-all duration-500 w-full ${isVertical ? 'aspect-[3/4]' : 'aspect-video'}`}
            onMouseMove={() => {
                setShowControls(true);
                clearTimeout(controlsTimeout.current);
                controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
            }}
            onContextMenu={(e) => e.preventDefault()}
        >
            <video 
                ref={videoRef} 
                src={src} 
                onLoadedMetadata={handleMetadata} 
                className="w-full h-full object-cover pointer-events-none" 
                style={{ transform: `rotate(${rotation}deg)` }} 
                onTimeUpdate={handleTimeUpdate} 
                playsInline 
            />
            <div className="absolute inset-0 z-10" onClick={togglePlay}></div>
            <div className={`absolute inset-0 bg-black/40 flex flex-col justify-between transition-opacity duration-500 z-20 ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
                <div className="p-3 flex justify-between items-start">
                    <div className="flex gap-2">
                        <button onClick={(e) => { e.stopPropagation(); setRotation(r => (r + 90) % 360); }} className="p-2 bg-white/10 backdrop-blur-xl rounded-xl text-white hover:bg-white/30 transition-all">
                            <RotateCw className="w-4 h-4" />
                        </button>
                        <button onClick={(e) => { 
                            e.stopPropagation(); 
                            const qList: ('auto' | '720p' | '480p')[] = ['auto', '720p', '480p'];
                            setQuality(qList[(qList.indexOf(quality) + 1) % qList.length]);
                        }} className="px-2 py-1 bg-white/10 backdrop-blur-xl rounded-lg text-[8px] font-black text-white hover:bg-white/20 uppercase">
                            {quality}
                        </button>
                    </div>
                    {!hideDownload && (
                        <button onClick={handleDownload} className="p-2 bg-primary/80 rounded-xl text-white hover:bg-primary transition-all">
                            <Save className="w-4 h-4" />
                        </button>
                    )}
                </div>
                <button onClick={togglePlay} className="self-center p-4 bg-white/20 backdrop-blur-3xl rounded-full text-white scale-100 hover:scale-110 transition-transform">
                    {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current translate-x-0.5" />}
                </button>
                <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center text-[9px] text-white font-black px-1">
                        <span>{Math.floor(videoRef.current?.currentTime || 0)}s</span>
                        <div className="flex gap-4">
                             <button onClick={(e) => { e.stopPropagation(); videoRef.current?.requestFullscreen(); }}><Maximize2 className="w-3 h-3" /></button>
                        </div>
                        <span>{Math.floor(videoRef.current?.duration || 0)}s</span>
                    </div>
                    <div className="relative w-full h-1 bg-white/20 rounded-full overflow-hidden">
                        <div className="absolute top-0 right-0 h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- مشغل الصوت الموجي المطور ---
const WaveformAudioPlayer = ({ src, onPlay }: { src: string, onPlay: () => void }) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [speed, setSpeed] = useState(() => parseFloat(localStorage.getItem('audio_speed') || '1'));

    useEffect(() => {
        const savedPos = localStorage.getItem(`a_pos_${src}`);
        if (savedPos && audioRef.current) {
            audioRef.current.currentTime = parseFloat(savedPos);
        }
    }, [src]);

    const togglePlay = () => {
        if (audioRef.current) {
            if (isPlaying) audioRef.current.pause();
            else { 
                audioRef.current.playbackRate = speed;
                audioRef.current.play(); 
                onPlay(); 
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            const current = audioRef.current.currentTime;
            const duration = audioRef.current.duration || 1;
            setProgress((current / duration) * 100);
            if (Math.floor(current) % 5 === 0) {
                localStorage.setItem(`a_pos_${src}`, current.toString());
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
        const speeds = [1, 1.25, 1.5, 2];
        const nextSpeed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
        setSpeed(nextSpeed);
        localStorage.setItem('audio_speed', nextSpeed.toString());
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
                onTimeUpdate={handleTimeUpdate} 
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

interface ChatPageProps {
  onNavigate: (page: string, data?: any) => void;
  onToggleNav?: (visible: boolean) => void;
  initialChatId?: string | null;
  userData?: any;
}

const ChatPage: React.FC<ChatPageProps> = ({ onNavigate, onToggleNav, initialChatId, userData }) => {
  const { t, dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'inbox' | 'students' | 'friends' | 'requests' | 'groups_filter'>('inbox');
  
  // التعديل رقم (86): فلاتر المجموعات
  const [groupsFilter, setGroupsFilter] = useState<'all' | 'joined' | 'mine'>('joined');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [groupPreview, setGroupPreview] = useState<any>(null);
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [groupPasswordSetting, setGroupPasswordSetting] = useState('');

  const [selectedChat, setSelectedChat] = useState<string | null>(initialChatId || null);
  const [message, setMessage] = useState('');
  const [activeOptionsMenu, setActiveOptionsMenu] = useState<string | null>(null);
  const [isWindowFocused, setIsWindowFocused] = useState(true);
  
  const [conversations, setConversations] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [classmates, setClassmates] = useState<any[]>([]);
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [replyingTo, setReplyingTo] = useState<any | null>(null);
  const [activeMessageMenu, setActiveMessageMenu] = useState<any | null>(null);
  const [activeChatContextId, setActiveChatContextId] = useState<string | null>(null);

  // --- حالات المكالمات الجديدة ---
  const [activeCall, setActiveCall] = useState<any | null>(null);
  const [incomingCall, setIncomingCall] = useState<any | null>(null);
  
  const [expandedMedia, setExpandedMedia] = useState<any | null>(null);
  const [showReactionsDetail, setShowReactionsDetail] = useState<any | null>(null);
  const [viewingMsgInfo, setViewingMsgInfo] = useState<any | null>(null); 

  const [chatSearchQuery, setChatSearchQuery] = useState('');
  
  const [viewOnceTimer, setViewOnceTimer] = useState(0); 
  const [initialDuration, setInitialDuration] = useState(0);

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<any | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);

  const [mentionListVisible, setMentionListVisible] = useState(false);
  const [mentionFilter, setMentionFilter] = useState('');
  const [availableMembers, setAvailableMembers] = useState<any[]>([]);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasMentionPending, setHasMentionPending] = useState(false);

  const [viewingGroupInfo, setViewingGroupInfo] = useState(false);
  const [fullGroupData, setFullGroupData] = useState<any>(null);
  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [groupMetadataForm, setGroupMetadataForm] = useState({ name: '', description: '', icon: '', category: 'academic' });
  const [addMemberSearch, setAddMemberSearch] = useState('');
  const [addMemberResults, setAddMemberResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [profilesCache, setProfilesCache] = useState<Record<string, { name: string, photo: string }>>({});
  const [tempChatInfo, setTempChatInfo] = useState<any>(null);
  const [isMember, setIsMember] = useState<boolean>(true);
  const [allPublicGroups, setAllPublicGroups] = useState<any[]>([]);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const recordingInterval = useRef<any>(null);
  const viewOnceInterval = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const IMAGE_VIEW_ONCE_OPTIONS = [
    { label: '2ث', value: 2 }, { label: '5ث', value: 5 }, { label: '15ث', value: 15 },
    { label: '30ث', value: 30 }, { label: '1د', value: 60 }, { label: '5د', value: 300 }, { label: 'بدون وقت', value: 0 }
  ];

  const VIDEO_VIEW_ONCE_OPTIONS = [
    { label: '5د', value: 300 }, { label: '10د', value: 600 }, { label: 'بدون وقت', value: 0 }
  ];

  const formatTimerDisplay = (seconds: number) => {
      if (seconds === 0) return 'عرض مستمر';
      if (seconds < 60) return `${seconds}ث`;
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return secs === 0 ? `${mins}د` : `${mins}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const handleFocus = () => setIsWindowFocused(true);
    const handleBlur = () => setIsWindowFocused(false);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    return () => {
        window.removeEventListener('focus', handleFocus);
        window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // --- التعديل رقم (85): الاستماع للمكالمات الواردة عبر comm/call_history في الجذر ---
  useEffect(() => {
    const uid = getCurrentUid();
    if (!uid) return;
    
    // نستمع لآخر مكالمات جارية في comm/call_history
    const callRef = query(ref(db, 'comm/call_history'), limitToLast(5));
    const unsub = onValue(callRef, (snap) => {
        if (snap.exists()) {
            const data = snap.val();
            const lastCallKey = Object.keys(data).pop()!;
            const call = data[lastCallKey];
            
            // التحقق من أن المستخدم مشارك في المكالمة ولم يقبلها بعد وهو ليس المتصل
            if (call.participants?.[uid] && call.participants[uid].role === 'receiver' && call.participants[uid].status === 'ringing' && call.participants[uid].status === 'ringing' && call.status === 'ringing') {
                setIncomingCall({ id: lastCallKey, ...call });
            }

            // تحديث حالة المكالمة النشطة
            if (activeCall && activeCall.id === lastCallKey) {
                setActiveCall({ id: lastCallKey, ...call });
                if (call.status === 'completed' || call.status === 'missed') {
                    setActiveCall(null);
                }
            }
        }
    });

    return () => unsub();
  }, [activeCall]);

  useEffect(() => {
      if (expandedMedia?.viewOnce && expandedMedia.viewOnceDuration > 0) {
          const duration = expandedMedia.viewOnceDuration;
          setViewOnceTimer(duration);
          setInitialDuration(duration);
          viewOnceInterval.current = setInterval(() => {
              setViewOnceTimer(prev => {
                  if (prev <= 1) {
                      handleMarkAsViewed(expandedMedia);
                      setExpandedMedia(null);
                      return 0;
                  }
                  return prev - 1;
              });
          }, 1000);
      } else if (expandedMedia?.viewOnce && expandedMedia.viewOnceDuration === 0) {
          setViewOnceTimer(0);
          setInitialDuration(0);
          clearInterval(viewOnceInterval.current);
      } else {
          clearInterval(viewOnceInterval.current);
      }
      return () => clearInterval(viewOnceInterval.current);
  }, [expandedMedia]);

  const handleMarkAsViewed = async (msg: any) => {
      if (!selectedChat || !msg.viewOnce) return;
      const type = selectedChat.includes('_') ? 'private_chats' : 'groups';
      await update(ref(db, `comm/${type}/${selectedChat}/messages/${msg.id}/viewedBy`), { 
          [getCurrentUid()!]: true 
      });
  };

  const getCurrentUid = () => {
    const localUser = localStorage.getItem('classedu_user');
    return localUser ? JSON.parse(localUser).uid : null;
  };

  const markMessageAsRead = async (msg: any, isLast: boolean = false) => {
    const uid = getCurrentUid();
    if (!uid || !selectedChat || msg.senderId === uid) return;
    
    if (!msg.readBy?.[uid]) {
        const type = selectedChat.includes('_') ? 'private_chats' : 'groups';
        const path = `comm/${type}/${selectedChat}`;
        
        const updates: any = {};
        updates[`${path}/messages/${msg.id}/readBy/${uid}`] = {
            timestamp: Date.now(),
            name: userData?.display_name || 'طالب',
            avatar: userData?.user_photo || ''
        };
        
        if (isLast) {
            updates[`${path}/metadata/lastUpdated`] = Date.now();
            if (type === 'private_chats') {
                updates[`${path}/metadata/participants/${uid}`] = true;
            } else {
                updates[`${path}/metadata/lastMessageReadBy/${uid}`] = true;
            }
        }

        try {
            await update(ref(db), updates);
        } catch (e) {
            console.error("Read Receipt Sync Error:", e);
        }
    }
  };

  useEffect(() => {
    if (onToggleNav) onToggleNav(selectedChat === null);
  }, [selectedChat, onToggleNav]);

  useEffect(() => {
    if (initialChatId) {
      setSelectedChat(initialChatId);
    }
  }, [initialChatId]);

  useEffect(() => {
    const uid = getCurrentUid();
    if (!uid) return;
    const syncInbox = async () => {
          const groupsRef = ref(db, 'comm/groups');
          const privateRef = ref(db, 'comm/chats');      const gSnap = await get(groupsRef);
      const pSnap = await get(privateRef);
      const loadedChats: any[] = [];
      const requests: any[] = [];

      if (gSnap.exists()) {
        gSnap.forEach((child) => {
          const group = child.val();
          if (group.members && group.members[uid]) {
            if (group.metadata?.deletedBy?.[uid]) return;

            const hasAtMention = group.metadata?.lastMessage?.includes(`@${userData?.username}`) || group.metadata?.lastMessage?.includes('@الكل');
            const rawReaders = group.metadata?.lastMessageReadBy ? Object.keys(group.metadata.lastMessageReadBy) : [];
            const isLastMessageFromMe = group.metadata?.lastMessageSenderId === uid;
            const readersCount = isLastMessageFromMe 
                ? rawReaders.filter(id => id !== uid).length 
                : 0;

            loadedChats.push({
              id: child.key, type: 'group', name: group.metadata?.name || 'مجموعة', message: group.metadata?.lastMessage || 'بداية المحادثة', timestamp: group.metadata?.lastUpdated || 0, avatar: group.metadata?.icon || `https://api.dicebear.com/7.x/identicon/svg?seed=${child.key}`, membersCount: Object.keys(group.members).length, members: group.members, hasMention: hasAtMention, 
              isMine: isLastMessageFromMe, 
              readCount: readersCount,
              clearedAt: group.metadata?.clearedBy?.[uid] || 0,
              isArchived: group.metadata?.archivedBy?.[uid] || false,
              isMuted: group.metadata?.mutedBy?.[uid] || false,
              category: group.metadata?.category || 'academic', // التعديل رقم (86)
              createdBy: group.metadata?.createdBy
            });
          }
        });
      }
      if (pSnap.exists()) {
        const privatePromises: any[] = [];
        pSnap.forEach((child) => {
          const chat = child.val();
          if (chat.metadata?.participants && chat.metadata.participants[uid] !== undefined) {
            if (chat.metadata?.deletedBy?.[uid]) return;

            const otherId = Object.keys(chat.metadata.participants).find(id => id !== uid);
            if (otherId) {
              privatePromises.push(get(ref(db, `sys/users/profiles/${otherId}`)).then(uSnap => {
                const u = uSnap.val() || {};
                const hasAtMention = chat.metadata?.lastMessage?.includes(`@${userData?.username}`);
                const isAcceptedByMe = chat.metadata.participants[uid] === true;
                const isReadByOther = chat.metadata.participants[otherId] === true;

                const chatObj = {
                  id: child.key, type: 'user', name: u.display_name || 'User', message: chat.metadata?.lastMessage || 'بداية المحادثة', timestamp: chat.metadata?.lastUpdated || 0, avatar: u.user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherId}`, otherUserId: otherId, hasMention: hasAtMention, username: u.username,
                  isMine: chat.metadata?.lastMessageSenderId === uid,
                  isRead: isReadByOther,
                  isAccepted: isAcceptedByMe,
                  clearedAt: chat.metadata?.clearedBy?.[uid] || 0,
                  isArchived: chat.metadata?.archivedBy?.[uid] || false,
                  isMuted: chat.metadata?.mutedBy?.[uid] || false
                };

                if (isAcceptedByMe) {
                    loadedChats.push(chatObj);
                } else {
                    requests.push(chatObj);
                }
              }));
            }
          }
        });
        await Promise.all(privatePromises);
      }
      setConversations(loadedChats.sort((a, b) => b.timestamp - a.timestamp));
      setPendingRequests(requests.sort((a, b) => b.timestamp - a.timestamp));
      setLoading(false);
    };
    onValue(ref(db, 'comm/groups'), syncInbox);
    onValue(ref(db, 'comm/chats'), syncInbox);
  }, [userData]);

  useEffect(() => {
      const groupsRef = ref(db, 'comm/groups');
      onValue(groupsRef, (snap) => {
          if (snap.exists()) {
              const list: any[] = [];
              snap.forEach(child => {
                  const g = child.val();
                  if (g.metadata?.isPublic !== false) {
                      list.push({
                          id: child.key,
                          type: 'group',
                          name: g.metadata?.name || 'مجموعة',
                          avatar: g.metadata?.icon || `https://api.dicebear.com/7.x/identicon/svg?seed=${child.key}`,
                          membersCount: Object.keys(g.members || {}).length,
                          category: g.metadata?.category || 'academic',
                          isMember: !!g.members?.[getCurrentUid()!]
                      });
                  }
              });
              setAllPublicGroups(list);
          }
      });
  }, []);

  useEffect(() => {
      const myUid = getCurrentUid();
      if (activeTab === 'students' && myUid) {
          setLoading(true);
          const profilesRef = ref(db, 'sys/users/profiles');
          
          let q;
          if (userData?.account_type === 'private_school' && userData.private_school_data) {
              // For Private Schools: Match by school_id AND grade_id
              q = query(profilesRef, orderByChild('private_school_data/grade_id'), equalTo(userData.private_school_data.grade_id));
          } else if (userData?.num_hub) {
              // For Regular Schools
              q = query(profilesRef, orderByChild('num_hub'), equalTo(userData.num_hub));
          } else {
              setLoading(false);
              return;
          }

          get(q).then((snap) => {
              if (snap.exists()) {
                  const data = snap.val();
                  const list = Object.entries(data)
                      .filter(([uid, val]: any) => {
                          const isNotMe = uid !== myUid;
                          const isStudent = val.is_type === 'student';
                          const isSameSchool = userData?.account_type === 'private_school' 
                              ? val.private_school_data?.school_id === userData.private_school_data.school_id 
                              : true;
                          return isNotMe && isStudent && isSameSchool;
                      }) 
                      .map(([uid, val]: any) => ({
                          id: uid,
                          name: val.display_name,
                          avatar: val.user_photo,
                          username: val.username,
                          role: 'زميل دراسة'
                      }));
                  setClassmates(list);
              } else { setClassmates([]); }
              setLoading(false);
          }).catch(() => setLoading(false));
      }
  }, [activeTab, userData]);

  useEffect(() => {
      const myUid = getCurrentUid();
      if (activeTab === 'friends' && myUid) {
          setLoading(true);
          onValue(ref(db, `comm/engagement/social_graph/friends/${myUid}`), async (snap) => {
              if (snap.exists()) {
                  const friendIds = Object.keys(snap.val());
                  const promises = friendIds.map(fid => get(ref(db, `sys/users/profiles/${fid}`)).then(s => ({ id: fid, ...s.val() })));
                  const results = await Promise.all(promises);
                  setFriendsList(results.filter(f => f && f.display_name).map(f => ({
                      id: f.id,
                      name: f.display_name,
                      avatar: f.user_photo,
                      username: f.username,
                      role: 'صديق'
                  })));
              } else { setFriendsList([]); }
              setLoading(false);
          }, () => setLoading(false));
      }
  }, [activeTab, userData]);

  const fetchSenderProfile = async (senderId: string) => {
      if (profilesCache[senderId]) return;
      try {
          const snap = await get(ref(db, `sys/users/profiles/${senderId}`));
          if (snap.exists()) {
              const u = snap.val();
              setProfilesCache(prev => ({
                  ...prev,
                  [senderId]: { name: u.display_name, photo: u.user_photo }
              }));
          }
      } catch (e) { console.error("Cache Fetch Error", e); }
  };

  useEffect(() => {
      chatMessages.forEach(msg => {
          if (msg.senderId && !profilesCache[msg.senderId]) {
              fetchSenderProfile(msg.senderId);
          }
          if (msg.replyTo?.senderId && !profilesCache[msg.replyTo.senderId]) {
              fetchSenderProfile(msg.replyTo.senderId);
          }
      });
  }, [chatMessages]);

  useEffect(() => {
    if (!selectedChat) {
        setChatMessages([]);
        setFullGroupData(null);
        setTempChatInfo(null);
        return;
    }
    
    const currentConv = conversations.find(c => c.id === selectedChat) || pendingRequests.find(c => c.id === selectedChat);
    const type = currentConv?.type || (selectedChat.includes('_') ? 'user' : 'group');
    const path = `comm/${type === 'group' ? 'groups' : 'private_chats'}/${selectedChat}`;
    
    // Reset membership status on chat change
    setIsMember(true);

    let unsubGroup: any = null;
    if (type === 'group') {
        unsubGroup = onValue(ref(db, path), (snap) => {
            if (snap.exists()) {
                const gData = snap.val();
                
                // Membership check
                const myUid = getCurrentUid();
                if (myUid && !gData.members?.[myUid] && userData?.account_type !== 'owner') {
                    setIsMember(false);
                } else {
                    setIsMember(true);
                }

                setFullGroupData({ id: selectedChat, ...gData });
                setGroupMetadataForm({
                    name: gData.metadata?.name || '',
                    description: gData.metadata?.description || '',
                    icon: gData.metadata?.icon || '',
                    category: gData.metadata?.category || 'academic'
                });

                // تحديث قائمة الأعضاء المتاحين للمنشن وعرض المعلومات
                if (gData.members) {
                    const memberIds = Object.keys(gData.members);
                    const fetchProfiles = async () => {
                        const profiles = await Promise.all(memberIds.map(async (mId) => {
                            const mSnap = await get(ref(db, `sys/users/profiles/${mId}`));
                            return mSnap.exists() ? { uid: mId, ...mSnap.val() } : null;
                        }));
                        const validProfiles = profiles.filter(p => p !== null);
                        setAvailableMembers([{ uid: 'everyone', display_name: 'الكل', username: 'الكل' }, ...validProfiles]);
                    };
                    fetchProfiles();
                }
            }
        });
    }

    if (type === 'user') {
        const myUid = getCurrentUid();
        const otherId = selectedChat.split('_').find(id => id !== myUid);
        
        if (currentConv && currentConv.otherUserId) {
            setAvailableMembers([{ uid: currentConv.otherUserId, display_name: currentConv.name, username: currentConv.username }]);
            setTempChatInfo(null);
        } else if (otherId) {
             get(ref(db, `sys/users/profiles/${otherId}`)).then(s => {
                 if (s.exists()) {
                     const u = s.val();
                     const info = { 
                        name: u.display_name, 
                        avatar: u.user_photo, 
                        type: 'user', 
                        id: selectedChat, 
                        otherUserId: otherId, 
                        username: u.username,
                        isAccepted: currentConv?.isAccepted
                     };
                     setTempChatInfo(info);
                     setAvailableMembers([{ uid: otherId, display_name: u.display_name, username: u.username }]);
                 }
             });
        }
    }

    const unsubMessages = onValue(query(ref(db, `${path}/messages`), limitToLast(100)), (snap) => {
      // Check membership for groups
      if (type === 'group') {
          get(ref(db, `${path}/members/${getCurrentUid()}`)).then(memberSnap => {
              if (!memberSnap.exists() && userData?.account_type !== 'owner') {
                  setChatMessages([{ id: 'access-denied', type: 'system', text: 'أنت لست مضافاً لهذه المجموعة. يرجى الانضمام باستخدام كود الدعوة.' }]);
                  return;
              }
          });
      }

      if (snap.exists()) {
        const msgs = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
        const userClearedAt = currentConv?.clearedAt || 0;
        const visibleMsgs = msgs.filter(m => m.timestamp > userClearedAt);

        const lastMsg = visibleMsgs[visibleMsgs.length - 1];
        setChatMessages(visibleMsgs);
        
        if (isAtBottom) {
            setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
            setUnreadCount(0);
            setHasMentionPending(false);
        } else if (lastMsg) {
            setUnreadCount(prev => prev + 1);
            if (lastMsg.text?.includes(`@${userData?.username}`) || lastMsg.text?.includes('@الكل')) {
                setHasMentionPending(true);
            }
        }
        visibleMsgs.forEach((msg, idx) => {
            if (msg.senderId !== getCurrentUid() && (!msg.readBy || !msg.readBy[getCurrentUid()!])) {
                markMessageAsRead(msg, idx === visibleMsgs.length - 1);
            }
        });
      } else { setChatMessages([]); }
    });

    return () => {
        if (unsubGroup) unsubGroup();
        unsubMessages();
    };
  }, [selectedChat, conversations, pendingRequests, isAtBottom, userData]);

  const handleScroll = () => {
      if (!scrollContainerRef.current) return;
      const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
      const atBottom = scrollHeight - scrollTop - clientHeight < 100;
      setIsAtBottom(atBottom);
      if (atBottom) {
          setUnreadCount(0);
          setHasMentionPending(false);
      }
  };

  const handleTextChange = (val: string) => {
      setMessage(val);
      const atIndex = val.lastIndexOf('@');
      if (atIndex !== -1 && (atIndex === 0 || val[atIndex - 1] === ' ')) {
          const query = val.substring(atIndex + 1);
          if (!query.includes(' ')) {
              setMentionFilter(query);
              setMentionListVisible(true);
              return;
          }
      }
      setMentionListVisible(false);
  };

  const selectMention = (user: any) => {
      const atIndex = message.lastIndexOf('@');
      const newMsg = message.substring(0, atIndex) + `@${user.username} `;
      setMessage(newMsg);
      setMentionListVisible(false);
  };

  const addSystemMessage = async (groupId: string, text: string) => {
      const sysPayload = {
          text,
          type: 'system',
          timestamp: serverTimestamp()
      };
      await push(ref(db, `comm/groups/${groupId}/messages`), sysPayload);
  };

  const handleAcceptRequest = async (chatId: string) => {
      const uid = getCurrentUid();
      if (!uid) return;
      const updates: any = {};
      updates[`comm/chats/${chatId}/metadata/participants/${uid}`] = true;
      await update(ref(db), updates);
  };

  const handleDeclineRequest = async (chatId: string) => {
      if (!confirm('هل أنت متأكد من رفض هذا الطلب؟ سيتم حذف المحادثة.')) return;
      try {
          await remove(ref(db, `comm/chats/${chatId}`));
          setSelectedChat(null);
      } catch (e) {
          console.error("Decline Error", e);
      }
  };

  const handleDeleteConversationForMe = async (conv: any) => {
      const uid = getCurrentUid();
      if (!uid || !conv) return;
      if (!confirm('هل أنت متأكد من حذف المحادثة من عندك؟')) return;
      
      const type = conv.type === 'group' ? 'groups' : 'private_chats';
      const metaPath = `comm/${type}/${conv.id}/metadata`;
      
      try {
          const updates: any = {};
          updates[`${metaPath}/clearedBy/${uid}`] = Date.now();
          updates[`${metaPath}/deletedBy/${uid}`] = true;
          await update(ref(db), updates);
          
          setActiveChatContextId(null);
          if (selectedChat === conv.id) setSelectedChat(null);
          alert('تم حذف المحادثة بنجاح.');
      } catch (e) { console.error("Delete Chat Error", e); }
  };

  const handleArchiveConversation = async (conv: any) => {
    const uid = getCurrentUid();
    if (!uid || !conv) return;
    
    const type = conv.type === 'group' ? 'groups' : 'private_chats';
    const archivePath = `comm/${type}/${conv.id}/metadata/archivedBy/${uid}`;
    
    try {
        await set(ref(db, archivePath), !conv.isArchived);
        setActiveChatContextId(null);
        alert(conv.isArchived ? 'تم إلغاء الأرشفة' : 'تمت الأرشفة بنجاح');
    } catch (e) { console.error("Archive Error", e); }
  };

  const handleMuteConversation = async (conv: any) => {
    const uid = getCurrentUid();
    if (!uid || !conv) return;
    
    const type = conv.type === 'group' ? 'groups' : 'private_chats';
    const mutePath = `comm/${type}/${conv.id}/metadata/mutedBy/${uid}`;
    
    try {
        await set(ref(db, mutePath), !conv.isMuted);
        setActiveChatContextId(null);
        alert(conv.isMuted ? 'تم إلغاء الكتم' : 'تم كتم المحادثة بنجاح');
    } catch (e) { console.error("Mute Error", e); }
  };

  // --- التعديل رقم (84): وظائف المكالمات ---
  const handleInitiateCall = async (type: 'voice' | 'video') => {
      const uid = getCurrentUid();
      if (!uid || !selectedChat) return;

      const chat = conversations.find(c => c.id === selectedChat) || tempChatInfo;
      const isPrivate = selectedChat.includes('_');
      
      const participants: any = {
          [uid]: { role: 'caller', status: 'accepted' }
      };

      if (isPrivate) {
          participants[chat.otherUserId] = { role: 'receiver', status: 'ringing' };
      } else {
          // لمكالمة جماعية، نضيف كل أعضاء المجموعة كمستقبلين
          Object.keys(chat.members || {}).forEach(mId => {
              if (mId !== uid) participants[mId] = { role: 'receiver', status: 'ringing' };
          });
      }

      const callData = {
          type,
          status: 'ringing',
          participants,
          started_at: serverTimestamp(),
          callerName: userData?.display_name || 'طالب',
          callerAvatar: userData?.user_photo || '',
          targetName: chat.name,
          targetAvatar: chat.avatar
      };

      const newCallRef = push(ref(db, 'comm/call_history'));
      await set(newCallRef, callData);
      setActiveCall({ id: newCallRef.key, ...callData });
  };

  const handleAnswerCall = async () => {
      if (!incomingCall) return;
      const uid = getCurrentUid();
      const updates: any = {};
      updates[`comm/call_history/${incomingCall.id}/status`] = 'ongoing';
      updates[`comm/call_history/${incomingCall.id}/participants/${uid}/status`] = 'accepted';
      await update(ref(db), updates);
      setActiveCall(incomingCall);
      setIncomingCall(null);
  };

  const handleDeclineCall = async () => {
      if (!incomingCall) return;
      const uid = getCurrentUid();
      const updates: any = {};
      updates[`comm/call_history/${incomingCall.id}/participants/${uid}/status`] = 'declined';
      // إذا كانت مكالمة خاصة، نغلق المكالمة بالكامل
      if (!incomingCall.id.includes('group')) {
          updates[`comm/call_history/${incomingCall.id}/status`] = 'missed';
          updates[`comm/call_history/${incomingCall.id}/ended_at`] = serverTimestamp();
      }
      await update(ref(db), updates);
      setIncomingCall(null);
  };

  const handleEndCall = async () => {
      if (!activeCall) return;
      const updates: any = {};
      updates[`comm/call_history/${activeCall.id}/status`] = 'completed';
      updates[`comm/call_history/${activeCall.id}/ended_at`] = serverTimestamp();
      await update(ref(db), updates);
      setActiveCall(null);
  };

  const handleSendMessage = async (payloadOverride?: any) => {
    const uid = getCurrentUid();
    if (!uid || !selectedChat) return;

    // Security check: Verify membership for groups before sending
    const isPrivate = selectedChat.includes('_');
    if (!isPrivate) {
        const memberSnap = await get(ref(db, `comm/groups/${selectedChat}/members/${uid}`));
        if (!memberSnap.exists() && userData?.account_type !== 'owner') {
            alert("عذراً، لا يمكنك إرسال رسائل في هذه المجموعة لأنك لست عضواً فيها.");
            return;
        }
    }

    const currentMsgText = message;
    const currentPendingMedia = pendingMedia;
    const currentReplyingTo = replyingTo;
    
    const path = `comm/${isPrivate ? 'private_chats' : 'groups'}/${selectedChat}`;
    
    if (!payloadOverride) { 
        setMessage(''); 
        setPendingMedia(null); 
        setReplyingTo(null); 
        setMentionListVisible(false); 
    }

    const mentions: string[] = [];
    if (currentMsgText.includes('@الكل')) mentions.push('everyone');
    availableMembers.forEach(m => {
        if (currentMsgText.includes(`@${m.username}`)) mentions.push(m.uid);
    });

    const now = Date.now();

    const payload = payloadOverride || {
      senderId: uid, 
      status: 'sent', 
      text: currentMsgText, 
      timestamp: now, 
      type: currentPendingMedia ? currentPendingMedia.type : 'text', 
      viewOnce: currentPendingMedia ? currentPendingMedia.viewOnce : false,
      viewOnceDuration: currentPendingMedia?.viewOnce ? (currentPendingMedia.viewOnceDuration ?? (currentPendingMedia.type === 'video' ? 300 : 60)) : 0,
      mediaUrl: currentPendingMedia ? currentPendingMedia.url : null, 
      replyTo: currentReplyingTo ? { id: currentReplyingTo.id, text: currentReplyingTo.text, senderId: currentReplyingTo.senderId } : null,
      mentions,
      readBy: { 
          [uid]: { 
              avatar: userData?.user_photo || '',
              name: userData?.display_name || 'أنا',
              timestamp: now
          } 
      } 
    };

    await push(ref(db, `${path}/messages`), payload);
    
    const metaUpdates: any = {
        lastMessage: payload.type === 'text' ? payload.text : 'وسائط', 
        lastUpdated: now,
        lastMessageSenderId: uid,
    };

    if (isPrivate) {
        metaUpdates[`participants/${uid}`] = true;
    } else {
        metaUpdates[`lastMessageReadBy/${uid}`] = true;
    }

    await update(ref(db, `${path}/metadata`), metaUpdates);
  };

  // التعديل: البحث عن المجموعة بالكود وعرض معاينة
  const handleSearchGroupByCode = async () => {
      if (!inviteCodeInput.trim()) return;
      setJoinLoading(true);
      try {
          const groupsRef = ref(db, 'comm/groups');
          const snap = await get(groupsRef);
          let found: any = null;
          if (snap.exists()) {
              snap.forEach(child => {
                  const g = child.val();
                  if (g.metadata?.inviteCode === inviteCodeInput.trim()) {
                      found = { id: child.key, ...g };
                  }
              });
          }

          if (found) {
              if (found.settings?.permissions?.inviteCodeEnabled === false) {
                  alert("كود الدعوة هذا معطل حالياً.");
                  setJoinLoading(false);
                  return;
              }

              // البحث عن الأصدقاء المشتركين
              const mutualFriends: any[] = [];
              const memberIds = Object.keys(found.members || {});
              const myUid = getCurrentUid();
              
              if (friendsList.length > 0) {
                  friendsList.forEach(f => {
                      if (memberIds.includes(f.id)) mutualFriends.push(f);
                  });
              }

              setGroupPreview({ ...found, mutualFriends });
          } else {
              alert("الكود غير صحيح.");
          }
      } catch (e) { alert("خطأ في البحث"); }
      finally { setJoinLoading(false); }
  };

  const handleConfirmJoin = async () => {
    const uid = getCurrentUid();
    if (!uid || !groupPreview) return;

    // التحقق من كلمة السر إذا كانت موجودة
    if (groupPreview.settings?.password && joinPasswordInput !== groupPreview.settings.password) {
        alert("كلمة السر غير صحيحة.");
        return;
    }

    if (groupPreview.members?.[uid]) {
        alert("أنت عضو بالفعل في هذه المجموعة.");
        setShowJoinModal(false);
        setGroupPreview(null);
        setSelectedChat(groupPreview.id);
        return;
    }

    setJoinLoading(true);
    try {
        const updates: any = {};
        updates[`comm/groups/${groupPreview.id}/members/${uid}`] = {
            role: 'member',
            joinedAt: serverTimestamp()
        };
        await update(ref(db), updates);
        await addSystemMessage(groupPreview.id, `انضم ${userData?.display_name} للمجموعة`);
        
        alert("تم الانضمام بنجاح!");
        setShowJoinModal(false);
        setGroupPreview(null);
        setJoinPasswordInput('');
        setSelectedChat(groupPreview.id);
    } catch (e) { alert("فشل الانضمام"); }
    finally { setJoinLoading(false); }
  };

  const handleUpdateGroupPassword = async () => {
    if (!selectedChat) return;
    const updates: any = {};
    updates[`comm/groups/${selectedChat}/settings/password`] = groupPasswordSetting.trim() || null;
    await update(ref(db), updates);
    alert(groupPasswordSetting ? "تم تعيين كلمة السر" : "تم إلغاء كلمة السر");
    setGroupPasswordSetting('');
  };

  const generateRandomCode = (length: number) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleRegenerateInviteCode = async () => {
    if (!selectedChat || !fullGroupData) return;
    if (!confirm('هل أنت متأكد من تغيير كود الدعوة؟ الكود القديم لن يعمل بعد الآن.')) return;
    
    const newCode = generateRandomCode(8);
    const updates: any = {};
    updates[`comm/groups/${selectedChat}/metadata/inviteCode`] = newCode;
    await update(ref(db), updates);
    await addSystemMessage(selectedChat, `قام ${userData?.display_name} بتغيير كود الدعوة للمجموعة`);
  };

  const handleToggleInviteCodeSetting = async (setting: 'inviteCodeVisible' | 'inviteCodeEnabled') => {
    if (!selectedChat || !fullGroupData) return;
    const currentVal = fullGroupData.settings?.permissions?.[setting] !== false;
    const updates: any = {};
    updates[`comm/groups/${selectedChat}/settings/permissions/${setting}`] = !currentVal;
    await update(ref(db), updates);
    
    const msg = setting === 'inviteCodeVisible' 
        ? (!currentVal ? 'تم إظهار كود الدعوة للأعضاء' : 'تم إخفاء كود الدعوة عن الأعضاء')
        : (!currentVal ? 'تم تفعيل كود الدعوة' : 'تم تعطيل كود الدعوة');
    await addSystemMessage(selectedChat, `قام ${userData?.display_name} بـ ${msg}`);
  };

  const handleUpdateGroupIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChat) return;
    
    setUploadingMedia(true);
    const formData = new FormData();
    formData.append('chat_id', '1086351274');
    formData.append('photo', file);
    
    try {
        const response = await fetch(`https://api.telegram.org/bot8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU/sendPhoto`, { method: 'POST', body: formData });
        const data = await response.json();
        if (data.ok) {
            const fileId = data.result.photo[data.result.photo.length - 1].file_id;
            const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
            const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
            
            const isDeobfuscated = localStorage.getItem('tg_deobfuscate') === 'true';
            let iconUrl = `${window.location.origin}/media?f=${shortId}`;

            if (isDeobfuscated) {
                const fileInfo = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
                const fileRes = await fileInfo.json();
                if (fileRes.ok) {
                    iconUrl = `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`;
                }
            }

            await set(ref(db, `sys/meta_data/safe_links/${shortId}`), { 
                id: shortId, 
                tele_file_id: fileId, 
                direct_url: isDeobfuscated ? iconUrl : null,
                timestamp: serverTimestamp() 
            });
            
            const updates: any = {};
            updates[`comm/groups/${selectedChat}/metadata/icon`] = iconUrl;
            await update(ref(db), updates);
            setGroupMetadataForm(prev => ({ ...prev, icon: iconUrl }));
            await addSystemMessage(selectedChat, `قام ${userData?.display_name} بتحديث صورة المجموعة`);
        }
    } catch (err) { alert("فشل تحديث الصورة"); }
    finally { setUploadingMedia(false); }
  };

  // التعديل رقم (87): دالة مغادرة المجموعة مع التعيين التلقائي لمشرف بديل
  const handleLeaveGroup = async () => {
      const uid = getCurrentUid();
      if (!uid || !fullGroupData || !selectedChat) return;
      if (!confirm('هل أنت متأكد من مغادرة المجموعة؟')) return;

      const updates: any = {};
      const members = fullGroupData.members || {};
      const memberIds = Object.keys(members);

      // التعيين التلقائي لمشرف بديل إذا كان المغادر هو المشرف الحالي
      if (members[uid]?.role === 'admin') {
          const otherMembers = memberIds
              .filter(id => id !== uid)
              .map(id => ({ id, joinedAt: members[id]?.joinedAt || 0 }))
              .sort((a, b) => a.joinedAt - b.joinedAt); // اختيار الأقدم انضماماً

          if (otherMembers.length > 0) {
              const nextAdmin = otherMembers[0];
              updates[`comm/groups/${selectedChat}/members/${nextAdmin.id}/role`] = 'admin';
              
              await addSystemMessage(selectedChat, `غادر المشرف المجموعة، وتم تعيين ${profilesCache[nextAdmin.id]?.name || 'عضو قديم'} كمشرف جديد تلقائياً.`);
          }
      }

      // إزالة العضو الحالي وتسجيل بيانات المغادرة
      updates[`comm/groups/${selectedChat}/members/${uid}`] = null;
      updates[`comm/groups/${selectedChat}/metadata/clearedBy/${uid}`] = Date.now();
      updates[`comm/groups/${selectedChat}/metadata/deletedBy/${uid}`] = true;

      try {
          await update(ref(db), updates);
          setSelectedChat(null);
          setViewingGroupInfo(false);
          alert('لقد غادرت المجموعة بنجاح.');
      } catch (e) {
          console.error("Leave Group Error:", e);
          alert("فشل في مغادرة المجموعة");
      }
  };

  const handleUpdateGroupMetadata = async () => {
    if (!selectedChat || !fullGroupData) return;
    const updates: any = {};
    updates[`comm/groups/${selectedChat}/metadata/name`] = groupMetadataForm.name;
    updates[`comm/groups/${selectedChat}/metadata/description`] = groupMetadataForm.description;
    updates[`comm/groups/${selectedChat}/metadata/icon`] = groupMetadataForm.icon;
    updates[`comm/groups/${selectedChat}/metadata/category`] = groupMetadataForm.category;
    await update(ref(db), updates);
    setIsEditingMetadata(false);
    await addSystemMessage(selectedChat, `قام ${userData?.display_name} بتحديث بيانات المجموعة`);
  };

  const handleMemberAction = async (memberUid: string, action: 'remove' | 'promote' | 'add') => {
    if (!selectedChat || !fullGroupData) return;
    const updates: any = {};
    const memberName = availableMembers.find(m => m.uid === memberUid)?.display_name || 'عضو';
    
    if (action === 'remove') {
        if (!confirm(`هل أنت متأكد من إزالة ${memberName}؟`)) return;
        updates[`comm/groups/${selectedChat}/members/${memberUid}`] = null;
        await addSystemMessage(selectedChat, `تمت إزالة ${memberName} بواسطة ${userData?.display_name}`);
    } else if (action === 'promote') {
        updates[`comm/groups/${selectedChat}/members/${memberUid}/role`] = 'admin';
        await addSystemMessage(selectedChat, `تم تعيين ${memberName} كمشرف بواسطة ${userData?.display_name}`);
    } else if (action === 'add') {
        updates[`comm/groups/${selectedChat}/members/${memberUid}`] = {
            role: 'member',
            joinedAt: serverTimestamp()
        };
        await addSystemMessage(selectedChat, `قام ${userData?.display_name} بإضافة ${memberName} للمجموعة`);
    }

    await update(ref(db), updates);
  };

  const handleToggleChatLock = async (isLocked: boolean) => {
    if (!selectedChat || !fullGroupData) return;
    const updates: any = {};
    updates[`comm/groups/${selectedChat}/settings/permissions/send`] = isLocked ? 'admins' : 'everyone';
    await update(ref(db), updates);
    await addSystemMessage(selectedChat, isLocked ? `تم قفل الدردشة بواسطة ${userData?.display_name}` : `تم فتح الدردشة بواسطة ${userData?.display_name}`);
  };

  const searchUsersForAdd = async (q: string) => {
      setAddMemberSearch(q);
      if (q.length < 2) { setAddMemberResults([]); return; }
      setSearchLoading(true);
      const profilesRef = ref(db, 'sys/users/profiles');
      const nameQuery = query(profilesRef, orderByChild('display_name'), startAt(q), endAt(q + '\uf8ff'));
      const snap = await get(nameQuery);
      if (snap.exists()) {
          const results = Object.entries(snap.val())
              .filter(([uid]) => !fullGroupData.members?.[uid])
              .map(([uid, val]: any) => ({ uid, ...val }));
          setAddMemberResults(results.slice(0, 5));
      } else {
          setAddMemberResults([]);
      }
      setSearchLoading(false);
  };

  const renderText = (text: string) => {
      if (!text) return null;
      const parts = text.split(/(@\S+)/);
      return parts.map((part, i) => {
          if (part.startsWith('@')) {
              const isMe = part === `@${userData?.username}` || part === '@الكل' || part === '@Everyone';
              return <span key={i} className={`font-black ${isMe ? 'text-yellow-300 underline decoration-2' : 'text-blue-200'}`}>{part}</span>;
          }
          return part;
      });
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement> | Blob | {url: string, type: 'image'|'video'|'audio'|'file', name: string}) => {
    let mediaFile: File | Blob | null = null;
    let preUploaded: any = null;

    if (e && typeof e === 'object' && 'url' in e) {
      preUploaded = e;
    } else if (e instanceof Blob) {
      mediaFile = e;
    } else if (e && 'target' in e) {
      mediaFile = e.target.files?.[0] || null;
    }

    if (!mediaFile && !preUploaded) return;
    if (!selectedChat) return;
    
    setUploadingMedia(true);
    
    try {
      if (preUploaded) {
        setPendingMedia({ 
            type: preUploaded.type, 
            url: preUploaded.url, 
            name: preUploaded.name, 
            viewOnce: false, 
            viewOnceDuration: preUploaded.type === 'video' ? 300 : 60 
        });
      } else if (mediaFile) {
        const isImage = mediaFile.type.startsWith('image/');
        const isVideo = mediaFile.type.startsWith('video/');
        const isAudio = mediaFile.type.startsWith('audio/');
        
        const result = await ImageProcessingService.uploadToTelegram(mediaFile, { 
            category: isImage ? 'logo' : (isVideo ? 'lecture' : 'other'),
            entityId: selectedChat,
            subPath: 'chat_media'
        });

        setPendingMedia({ 
            type: isImage ? 'image' : isVideo ? 'video' : isAudio ? 'audio' : 'file', 
            url: result.url, 
            name: result.fileName, 
            viewOnce: false, 
            viewOnceDuration: isVideo ? 300 : 60 
        });
      }
    } catch (err) { 
      console.error("Chat Upload Failed:", err);
      alert("فشل الرفع السحابي"); 
    }
    finally { setUploadingMedia(false); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => { const blob = new Blob(chunks, { type: 'audio/ogg; codecs=opus' }); handleMediaUpload(blob); };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingDuration(0);
      recordingInterval.current = setInterval(() => setRecordingDuration(d => d + 1), 1000);
    } catch (err) { alert("تعذر الميكروفون"); }
  };

  const stopRecording = () => {
    if (mediaRecorder) { mediaRecorder.stop(); setMediaRecorder(null); setIsRecording(false); clearInterval(recordingInterval.current); }
  };

  const handleAction = async (action: string, msg: any) => {
      setActiveMessageMenu(null);
      const isPrivate = selectedChat?.includes('_');
      const path = `comm/${isPrivate ? 'private_chats' : 'groups'}/${selectedChat}`;
      switch(action) {
          case 'reply': setReplyingTo(msg); break;
          case 'delete': await remove(ref(db, `${path}/messages/${msg.id}`)); break;
          case 'copy': navigator.clipboard.writeText(msg.text || msg.mediaUrl); break;
          case 'save': window.open(msg.mediaUrl, '_blank'); break;
          case 'info': setViewingMsgInfo(msg); break; 
      }
  };

  const handleReaction = async (msg: any, emoji: string) => {
      const uid = getCurrentUid();
      if(!uid) return;
      const isPrivate = selectedChat?.includes('_');
      const path = `comm/${isPrivate ? 'private_chats' : 'groups'}/${selectedChat}/messages/${msg.id}/reactions/${uid}`;
      const profileSnap = await get(ref(db, `sys/users/profiles/${uid}`));
      const p = profileSnap.val() || {};
      await update(ref(db, path), { emoji, name: p.display_name || 'طالب', avatar: p.user_photo || '' });
      setActiveMessageMenu(null);
  };

  const handleStartPrivateChat = async (targetUser: any) => {
      const myUid = getCurrentUid();
      const targetId = targetUser.user_id || targetUser.id;
      if (!myUid || !targetId) return;
      
      const chatId = [myUid, targetId].sort().join('_');
      const metaRef = ref(db, `comm/chats/${chatId}/metadata`);
      const snap = await get(metaRef);
      
      if (!snap.exists()) {
          const now = Date.now();
          await set(metaRef, {
              createdAt: now,
              lastMessage: 'بداية المحادثة',
              lastMessageSenderId: myUid,
              lastUpdated: now,
              participants: { 
                  [myUid]: true,   
                  [targetId]: false 
              }
          });
      }
      setSelectedChat(chatId);
  };

  const getCategoryIcon = (cat: string) => {
      switch(cat) {
          case 'academic': return <BookOpen className="w-3 h-3" />;
          case 'recreational': return <Zap className="w-3 h-3" />;
          case 'exams': return <ClipboardList className="w-3 h-3" />;
          default: return <Tag className="w-3 h-3" />;
      }
  };

  if (selectedChat) {
    const chat = conversations.find(c => c.id === selectedChat) || pendingRequests.find(c => c.id === selectedChat) || tempChatInfo || { name: 'المحادثة', avatar: '', type: 'user', isAccepted: true };
    const hasInput = message.trim().length > 0 || pendingMedia;
    const isAccepted = chat.isAccepted !== false;
    
    if (viewingGroupInfo && fullGroupData) {
        const isAdmin = fullGroupData.members?.[getCurrentUid()!]?.role === 'admin';
        const isOwner = fullGroupData.metadata?.createdBy === getCurrentUid();

        return (
            <div className="w-full h-full bg-gray-50 dark:bg-gray-950 absolute inset-0 z-[100] animate-fade-in flex flex-col no-scrollbar" dir={dir}>
                <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-30 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
                    <button onClick={() => setViewingGroupInfo(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl">
                        {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
                    </button>
                    <h1 className="font-black text-gray-800 dark:text-white">معلومات المجموعة</h1>
                    <div className="w-9"></div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    <div className="flex flex-col items-center">
                        <div className="relative group">
                            <img src={groupMetadataForm.icon} className="w-32 h-32 rounded-[2.5rem] object-cover border-4 border-white shadow-xl shadow-primary/10" />
                            {isAdmin && (
                                <>
                                    <input type="file" id="group-icon-input" className="hidden" accept="image/*" onChange={handleUpdateGroupIcon} />
                                    <button onClick={() => document.getElementById('group-icon-input')?.click()} className="absolute -bottom-2 -right-2 bg-primary text-white p-2.5 rounded-2xl border-4 border-gray-50 dark:border-gray-900 shadow-lg hover:scale-110 transition-transform">
                                        <Camera className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                        {isEditingMetadata ? (
                            <div className="w-full mt-6 space-y-4 animate-slide-up">
                                <input value={groupMetadataForm.name} onChange={e => setGroupMetadataForm({...groupMetadataForm, name: e.target.value})} className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl border font-bold text-right outline-none focus:ring-1 focus:ring-primary" placeholder="اسم المجموعة" />
                                <textarea value={groupMetadataForm.description} onChange={e => setGroupMetadataForm({...groupMetadataForm, description: e.target.value})} className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl border font-bold text-right outline-none h-24" placeholder="وصف المجموعة" />
                                <div className="flex gap-2">
                                    <button onClick={handleUpdateGroupMetadata} className="flex-1 py-3 bg-primary text-white rounded-xl font-black text-xs shadow-lg">حفظ التغييرات</button>
                                    <button onClick={() => setIsEditingMetadata(false)} className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-xl font-black text-xs">إلغاء</button>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center mt-6">
                                <h2 className="text-2xl font-black text-gray-800 dark:text-white flex items-center justify-center gap-2">
                                    {fullGroupData.metadata?.name}
                                    {isAdmin && <button onClick={() => setIsEditingMetadata(true)} className="p-1.5 text-gray-400 hover:text-primary"><Edit3 className="w-4 h-4" /></button>}
                                </h2>
                                <p className="text-xs text-gray-400 font-bold mt-2 leading-relaxed px-10">{fullGroupData.metadata?.description || 'لا يوجد وصف متاح'}</p>
                            </div>
                        )}
                    </div>

                    {(isAdmin || (fullGroupData.settings?.permissions?.inviteCodeVisible !== false && fullGroupData.settings?.permissions?.inviteCodeEnabled !== false)) && (
                        <div className="bg-gray-900 p-6 rounded-[2.5rem] text-white space-y-4 shadow-xl border-b-4 border-primary relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
                            <div className="flex justify-between items-center relative z-10">
                                <span className="text-xs font-black uppercase tracking-widest opacity-60">كود الدعوة للمجموعة</span>
                                <div className="flex gap-2">
                                    {isAdmin && (
                                        <button onClick={handleRegenerateInviteCode} className="p-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition-all" title="تجديد الكود"><RefreshCw className="w-4 h-4 text-primary" /></button>
                                    )}
                                    <ShieldCheck className="w-5 h-5 text-primary" />
                                </div>
                            </div>
                            <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10 relative z-10">
                                <button onClick={() => { navigator.clipboard.writeText(fullGroupData.metadata?.inviteCode); alert('تم نسخ كود المجموعة'); }} className="p-2 hover:bg-white/10 rounded-lg transition-all"><Copy className="w-5 h-5" /></button>
                                <span className="text-2xl font-black tracking-[0.3em] font-mono text-primary">{fullGroupData.metadata?.inviteCode}</span>
                            </div>
                            {isAdmin && (
                                <div className="grid grid-cols-2 gap-2 mt-2 relative z-10">
                                    <button 
                                        onClick={() => handleToggleInviteCodeSetting('inviteCodeVisible')} 
                                        className={`flex items-center justify-center gap-2 p-3 rounded-xl text-[9px] font-black transition-all ${fullGroupData.settings?.permissions?.inviteCodeVisible !== false ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}
                                    >
                                        {fullGroupData.settings?.permissions?.inviteCodeVisible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                        {fullGroupData.settings?.permissions?.inviteCodeVisible !== false ? 'ظاهر للجميع' : 'مخفي عن الأعضاء'}
                                    </button>
                                    <button 
                                        onClick={() => handleToggleInviteCodeSetting('inviteCodeEnabled')} 
                                        className={`flex items-center justify-center gap-2 p-3 rounded-xl text-[9px] font-black transition-all ${fullGroupData.settings?.permissions?.inviteCodeEnabled !== false ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}
                                    >
                                        {fullGroupData.settings?.permissions?.inviteCodeEnabled !== false ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                                        {fullGroupData.settings?.permissions?.inviteCodeEnabled !== false ? 'كود مفعل' : 'كود معطل'}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {isAdmin && (
                        <>
                            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm space-y-4">
                                <h3 className="font-black text-[10px] text-primary uppercase tracking-widest px-1">حماية المجموعة</h3>
                                <div className="space-y-3">
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            value={groupPasswordSetting} 
                                            onChange={e => setGroupPasswordSetting(e.target.value)} 
                                            placeholder={fullGroupData.settings?.password ? "كلمة السر الحالية مخفية..." : "تعيين كلمة سر جديدة..."}
                                            className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:ring-1 focus:ring-primary" 
                                        />
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={handleUpdateGroupPassword} className="flex-1 py-2.5 bg-gray-900 text-white rounded-xl font-black text-[10px] shadow-lg">تحديث القفل</button>
                                        {fullGroupData.settings?.password && (
                                            <button onClick={() => { setGroupPasswordSetting(''); handleUpdateGroupPassword(); }} className="px-4 py-2.5 bg-red-50 text-red-500 rounded-xl font-black text-[10px]">إلغاء القفل</button>
                                        )}
                                    </div>
                                    <p className="text-[8px] text-gray-400 font-bold px-1">في حال ترك الحقل فارغاً والضغط على "تحديث القفل" سيتم فتح المجموعة بدون كلمة سر.</p>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm space-y-4">
                                <h3 className="font-black text-[10px] text-primary uppercase tracking-widest px-1">صلاحيات الإدارة</h3>
                                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl">
                                    <div className="text-right">
                                        <span className="block text-xs font-bold text-gray-800 dark:text-white">قفل الدردشة</span>
                                        <p className="text-[9px] text-gray-400">المشرفون فقط يمكنهم إرسال الرسائل</p>
                                    </div>
                                    <input type="checkbox" className="toggle toggle-primary" checked={fullGroupData.settings?.permissions?.send === 'admins'} onChange={(e) => handleToggleChatLock(e.target.checked)} />
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm space-y-4">
                                <h3 className="font-black text-[10px] text-primary uppercase tracking-widest px-1">إضافة أعضاء</h3>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        value={addMemberSearch} 
                                        onChange={e => searchUsersForAdd(e.target.value)} 
                                        placeholder="ابحث عن طلاب لإضافتهم..." 
                                        className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none" 
                                    />
                                    {searchLoading && <div className="absolute left-3 top-1/2 -translate-y-1/2"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div>}
                                </div>
                                <div className="space-y-2">
                                    {addMemberResults.map(user => (
                                        <div key={user.uid} className="flex items-center justify-between p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors border border-transparent hover:border-primary/20">
                                            <button onClick={() => { handleMemberAction(user.uid, 'add'); setAddMemberSearch(''); setAddMemberResults([]); }} className="p-1.5 bg-primary text-white rounded-lg active:scale-90 transition-all"><UserPlus className="w-4 h-4" /></button>
                                            <div className="flex items-center gap-3">
                                                <div className="text-right"><p className="text-xs font-bold dark:text-white">{user.display_name}</p><p className="text-[8px] text-gray-400">@{user.username}</p></div>
                                                <img src={user.user_photo} className="w-8 h-8 rounded-lg object-cover" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    <div className="space-y-4 pb-4">
                        <div className="flex justify-between items-center px-1">
                            <h3 className="font-black text-xs text-gray-800 dark:text-white">أعضاء المجموعة ({availableMembers.length})</h3>
                        </div>
                        <div className="space-y-2">
                            {availableMembers.map(member => {
                                if (member.uid === 'everyone') return null;
                                const mRole = fullGroupData.members?.[member.uid]?.role;
                                const isMemberAdmin = mRole === 'admin';
                                const canManage = isAdmin && member.uid !== getCurrentUid() && member.uid !== fullGroupData.metadata?.createdBy;

                                return (
                                    <div key={member.uid} className="bg-white dark:bg-gray-800 p-3 rounded-2xl border shadow-sm flex items-center justify-between group">
                                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                                            {canManage && (
                                                <>
                                                    {!isMemberAdmin && <button onClick={() => handleMemberAction(member.uid, 'promote')} className="p-2 bg-blue-50 text-blue-500 rounded-xl hover:bg-blue-100" title="تعيين مشرف"><ShieldCheck className="w-4 h-4" /></button>}
                                                    <button onClick={() => handleMemberAction(member.uid, 'remove')} className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100" title="إزالة من المجموعة"><UserMinus className="w-4 h-4" /></button>
                                                </>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <h4 className="font-bold text-xs dark:text-white">{member.display_name}</h4>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    {isMemberAdmin ? <span className="bg-primary/10 text-primary text-[8px] font-black px-1.5 py-0.5 rounded-lg flex items-center gap-1"><Crown className="w-2.5 h-2.5" /> مشرف</span> : <span className="text-[8px] text-gray-400 font-bold">عضو</span>}
                                                </div>
                                            </div>
                                            <img src={member.user_photo} className="w-10 h-10 rounded-xl object-cover" />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* التعديل رقم (87): زر مغادرة المجموعة */}
                    <div className="pt-6 pb-10">
                        <button 
                            onClick={handleLeaveGroup}
                            className="w-full py-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl font-black text-xs flex items-center justify-center gap-2 border border-red-100 dark:border-red-900/30 hover:bg-red-100 transition-all active:scale-95"
                        >
                            <LogOut className="w-4 h-4" />
                            مغادرة المجموعة
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const isChatLocked = chat.type === 'group' && fullGroupData?.settings?.permissions?.send === 'admins' && fullGroupData?.members?.[getCurrentUid()!]?.role !== 'admin';

    return (
      <div className="w-full h-full flex flex-col bg-gray-50 dark:bg-gray-950 absolute inset-0 z-50 animate-fade-in select-none" dir={dir}>
        
        {activeCall && <CallOverlay call={activeCall} currentUser={userData} onEnd={handleEndCall} />}
        {incomingCall && <IncomingCallOverlay call={incomingCall} onAccept={handleAnswerCall} onDecline={handleDeclineCall} />}

        {!isWindowFocused && (
            <div className="absolute inset-0 z-[200] bg-gray-900/95 backdrop-blur-3xl flex flex-col items-center justify-center text-white p-10 text-center animate-fade-in">
                <ShieldAlert className="w-16 h-16 text-primary mb-4 animate-pulse" />
                <h2 className="text-xl font-black mb-2">منطقة محمية</h2>
                <p className="text-[10px] opacity-60 font-bold uppercase tracking-widest leading-loose text-center">المحتوى مخفي لحماية الخصوصية</p>
            </div>
        )}

        <div className="bg-white dark:bg-gray-900 p-3 flex items-center justify-between shadow-sm border-b dark:border-gray-800 relative z-40 shrink-0">
          <div className="flex items-center gap-2">
            <button onClick={() => setSelectedChat(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all active:scale-75">
              {dir === 'rtl' ? <ArrowRight className="w-6 h-6 text-gray-500" /> : <ArrowLeft className="w-6 h-6 text-gray-500" />}
            </button>
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => chat.type === 'group' && setViewingGroupInfo(true)}>
              <img src={chat.avatar} className="w-10 h-10 rounded-full object-cover bg-gray-100 shadow-sm transition-transform group-hover:scale-105" />
              <div className="text-start">
                <h3 className="font-bold text-sm text-gray-800 dark:text-white leading-none mb-1 group-hover:text-primary transition-colors">{chat.name}</h3>
                <p className="text-[9px] text-gray-400 font-black">
                    {chat.type === 'user' ? (isAccepted ? 'محادثة خاصة' : 'طلب مراسلة معلق') : `مجموعة • ${availableMembers.length} أعضاء`}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
             {isAccepted && (
                 <>
                    <button onClick={() => handleInitiateCall('video')} className="p-2 text-primary hover:bg-primary/5 rounded-xl"><Video className="w-5 h-5" /></button>
                    <button onClick={() => handleInitiateCall('voice')} className="p-2 text-primary hover:bg-primary/5 rounded-xl"><Phone className="w-5 h-5" /></button>
                 </>
             )}
             <button onClick={() => setActiveOptionsMenu('top')}><MoreVertical className="w-5 h-5 text-gray-400" /></button>
          </div>
        </div>

        <div 
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-4 space-y-5 no-scrollbar relative z-10 flex flex-col"
        >
          {!isMember ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-10 animate-fade-in">
                  <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-[2rem] flex items-center justify-center text-red-500 mb-6">
                      <ShieldAlert className="w-10 h-10" />
                  </div>
                  <h3 className="text-lg font-black text-gray-800 dark:text-white mb-2">أنت لست مضافاً لهذه المجموعة</h3>
                  <p className="text-xs text-gray-500 font-bold leading-relaxed mb-8">
                      هذه المجموعة خاصة بالأعضاء فقط. يمكنك الانضمام إليها إذا كان لديك كود الدعوة الخاص بها.
                  </p>
                  <button 
                    onClick={() => setShowJoinModal(true)}
                    className="px-8 py-4 bg-primary text-white rounded-2xl font-black text-xs shadow-xl shadow-primary/20 active:scale-95 transition-all flex items-center gap-3"
                  >
                      <DoorOpen className="w-5 h-5" />
                      انضمام باستخدام كود
                  </button>
              </div>
          ) : (
            <>
              {chatMessages.map(msg => {
                if (msg.type === 'system') {
                    return (
                        <div key={msg.id} className="flex justify-center my-4 animate-fade-in">
                            <span className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm border px-6 py-2 rounded-2xl text-[9px] font-black text-gray-400 text-center shadow-sm">
                                {msg.text}
                            </span>
                        </div>
                    );
                }

                const isMe = msg.senderId === getCurrentUid();
                const viewedByMe = msg.viewOnce && msg.viewedBy?.[getCurrentUid()!];
                const readersCount = (isMe && msg.readBy) ? Object.keys(msg.readBy).filter(id => id !== msg.senderId).length : 0;
                
                const senderProfile = profilesCache[msg.senderId] || { name: 'جاري التحميل...', photo: '' };

                const bubbleTailClass = dir === 'rtl' 
                  ? (isMe ? 'rounded-tr-none' : 'rounded-tl-none') 
                  : (isMe ? 'rounded-tl-none' : 'rounded-tr-none');

                return (
                  <div key={msg.id} id={`msg-${msg.id}`} className={`flex w-full ${isMe ? 'justify-start' : 'justify-end'}`}>
                    <div className={`flex items-end gap-2 max-w-[90%] ${isMe ? 'flex-row' : 'flex-row-reverse'}`}>
                        <img 
                            src={senderProfile.photo || `https://api.dicebear.com/7.x/identicon/svg?seed=${msg.senderId}`}
                            alt={senderProfile.name}
                            loading="lazy"
                            className="w-7 h-7 rounded-full object-cover shrink-0 cursor-pointer border border-white/50 shadow-sm bg-gray-100 hover:scale-110 transition-transform"
                            onClick={(e) => { e.stopPropagation(); onNavigate('public-profile', { user_id: msg.senderId }); }}
                        />
                        
                        <div className="flex flex-col">
                            {!isMe && chat.type === 'group' && (
                                <span 
                                    onClick={(e) => { e.stopPropagation(); onNavigate('public-profile', { user_id: msg.senderId }); }}
                                    className="text-[9px] font-black text-gray-400 mb-0.5 px-2 cursor-pointer hover:text-primary transition-colors text-right"
                                >
                                    {senderProfile.name}
                                </span>
                            )}

                            <div 
                                className={`relative p-1.5 rounded-[2rem] shadow-sm text-sm group ${bubbleTailClass} ${isMe ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-100 dark:border-gray-700'}`}
                                onClick={() => setActiveMessageMenu(msg)}
                            >
                            {msg.replyTo && (
                                <div onClick={(e) => { e.stopPropagation(); document.getElementById(`msg-${msg.replyTo.id}`)?.scrollIntoView({ behavior: 'smooth' }); }} className="mb-2 p-2 bg-black/5 rounded-2xl border-r-4 border-white/30 text-[9px] opacity-80 cursor-pointer truncate mx-1">
                                    <p className="font-black">{profilesCache[msg.replyTo.senderId]?.name || 'جاري التحميل...'}</p>
                                    <p>{msg.replyTo.text}</p>
                                </div>
                            )}
                            
                            <div onClick={(e) => e.stopPropagation()}>
                            {msg.type === 'image' && (
                                <div className="relative overflow-hidden rounded-[1.8rem] bg-gray-100 dark:bg-gray-900 border dark:border-gray-800">
                                    {viewedByMe ? (
                                        <div className="p-8 text-[9px] font-black text-gray-400 text-center italic flex flex-col items-center gap-2">
                                            <EyeOff className="w-5 h-5 opacity-20" />
                                            تم استهلاك العرض الواحد
                                        </div>
                                    ) : (
                                        <div className="relative group cursor-pointer" onClick={() => setExpandedMedia(msg)}>
                                            <img src={msg.mediaUrl} className={`max-h-[400px] w-full object-contain select-none pointer-events-none transition-all duration-700 ${msg.viewOnce ? 'blur-[40px] saturate-200 scale-110 opacity-60' : ''}`} loading="lazy" />
                                            <div className={`absolute inset-0 transition-opacity flex items-center justify-center ${msg.viewOnce ? 'bg-black/20 backdrop-blur-[2px]' : 'bg-black/10 opacity-0 group-hover:opacity-100'}`}>
                                                {msg.viewOnce ? (
                                                    <div className="bg-white/10 backdrop-blur-3xl rounded-[2rem] p-5 border border-white/20 flex flex-col items-center gap-2 shadow-2xl scale-90 group-hover:scale-100 transition-transform">
                                                        <Lock className="w-6 h-6 text-white mb-1" />
                                                        <span className="text-[8px] font-black text-white uppercase tracking-[0.2em] text-center">انقر للعرض<br/>({msg.viewOnceDuration > 0 ? formatTimerDisplay(msg.viewOnceDuration) : 'بدون وقت'})</span>
                                                    </div>
                                                ) : (
                                                    <Maximize2 className="w-8 h-8 text-white drop-shadow-md" />
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                            {msg.type === 'video' && (
                                <div className="p-0.5">
                                    {viewedByMe ? (
                                        <div className="p-8 text-[9px] font-black text-gray-400 text-center italic flex flex-col items-center gap-2 bg-gray-100 dark:bg-gray-900 rounded-[1.8rem]">
                                        <EyeOff className="w-5 h-5 opacity-20" />
                                        تم استهلاك العرض الواحد (فيديو)
                                        </div>
                                    ) : msg.viewOnce ? (
                                        <div 
                                            className="relative group cursor-pointer overflow-hidden rounded-[1.8rem] bg-gray-100 dark:bg-gray-900 border dark:border-gray-700" 
                                            onClick={() => setExpandedMedia(msg)}
                                        >
                                            <div className="aspect-video w-full flex items-center justify-center bg-black/20 backdrop-blur-xl">
                                                <Video className="w-8 h-8 text-white/20" />
                                            </div>
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                <div className="bg-white/10 backdrop-blur-3xl rounded-[2rem] p-5 border border-white/20 flex flex-col items-center gap-2 shadow-2xl scale-90 group-hover:scale-100 transition-transform">
                                                    <Lock className="w-6 h-6 text-white mb-1" />
                                                    <span className="text-[8px] font-black text-white uppercase tracking-[0.2em] text-center">انقر لعرض الفيديو<br/>({msg.viewOnceDuration > 0 ? formatTimerDisplay(msg.viewOnceDuration) : 'بدون وقت'})</span>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <AdvancedVideoPlayer src={msg.mediaUrl} fileName={msg.text} />
                                    )}
                                </div>
                            )}
                            {msg.type === 'audio' && <WaveformAudioPlayer src={msg.mediaUrl} onPlay={() => {}} />}
                            </div>

                            {msg.text && <p className={`whitespace-pre-wrap leading-relaxed px-3 ${msg.type !== 'text' ? 'mt-3 text-[10px] font-black opacity-80' : 'mt-1'}`}>{renderText(msg.text)}</p>}
                            
                            <div className="flex items-center justify-end gap-1 mt-1 px-2 opacity-40 text-[7px] font-black">
                                {isMe && readersCount > 0 && (
                                    <span className={`flex items-center gap-0.5 ${readersCount > 0 ? 'text-blue-300' : ''}`}>
                                        <Eye className="w-2 h-2" />
                                        {readersCount}
                                    </span>
                                )}
                                <span className="dir-ltr">{new Date(msg.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                {isMe && <Check className={`w-2.5 h-2.5 ${readersCount > 0 ? 'text-blue-300' : ''}`} />}
                            </div>
                            
                            {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                <div onClick={(e) => { e.stopPropagation(); setShowReactionsDetail(msg.reactions); }} className="flex gap-1 absolute -bottom-3 right-3 flex-row-reverse bg-white dark:bg-gray-700 rounded-full px-2 py-0.5 shadow-xl border border-gray-100 dark:border-gray-600 animate-scale-in cursor-pointer hover:scale-110 transition-transform">
                                    {Object.values(msg.reactions).slice(0, 3).map((r: any, i) => (<span key={i} className="text-[10px]">{r.emoji}</span>))}
                                </div>
                            )}
                            </div>
                        </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
          <div ref={messagesEndRef}></div>
        </div>

        {!isAtBottom && (
            <button 
                onClick={() => { setIsAtBottom(true); messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }}
                className="absolute bottom-24 left-1/2 -translate-x-1/2 z-40 w-12 h-12 bg-white dark:bg-gray-800 rounded-full shadow-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-center animate-bounce group"
            >
                {hasMentionPending ? (
                    <div className="relative">
                        <AtSign className="w-6 h-6 text-red-500 animate-pulse" />
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[8px] px-1 rounded-full border border-white">منشن</span>
                    </div>
                ) : unreadCount > 0 ? (
                    <div className="flex flex-col items-center">
                        <ChevronDown className="w-4 h-4 text-primary" />
                        <span className="text-[9px] font-black text-primary">{unreadCount}</span>
                    </div>
                ) : (
                    <ChevronDown className="w-6 h-6 text-gray-400 group-hover:text-primary" />
                )}
            </button>
        )}

        <div className="bg-white dark:bg-gray-900 border-t dark:border-gray-800 p-2 relative z-40 shrink-0">
          {!isAccepted && chat.type === 'user' ? (
              <div className="p-6 bg-primary/5 dark:bg-primary/20 text-center animate-fade-in rounded-t-[2.5rem] border-t border-primary/20">
                  <MessageSquareText className="w-10 h-10 text-primary mx-auto mb-3" />
                  <h4 className="text-sm font-black text-gray-800 dark:text-white mb-2">طلب مراسلة جديد</h4>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 mb-4 px-4 leading-relaxed">هل تود الرد على هذا الشخص؟ لن يتمكن من معرفة أنك قرأت الرسالة إلا بعد القبول.</p>
                  <div className="flex gap-2">
                      <button onClick={() => handleAcceptRequest(selectedChat!)} className="flex-1 py-3 bg-primary text-white rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all">موافقة</button>
                      <button onClick={() => handleDeclineRequest(selectedChat!)} className="flex-1 py-3 bg-red-500 text-white rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all">عدم الموافقة</button>
                  </div>
              </div>
          ) : isChatLocked ? (
              <div className="p-4 bg-gray-50 dark:bg-gray-800 text-center animate-fade-in">
                  <span className="text-[10px] font-black text-gray-400 flex items-center justify-center gap-2 uppercase tracking-widest">
                      <Lock className="w-3.5 h-3.5" />
                      الدردشة مقفلة بواسطة المشرفين
                  </span>
              </div>
          ) : (
              <>
                {mentionListVisible && (
                    <div className="absolute bottom-full left-4 right-4 bg-white dark:bg-gray-800 rounded-t-[2rem] shadow-2xl border border-gray-100 dark:border-gray-700 max-h-48 overflow-y-auto no-scrollbar animate-slide-up pb-2">
                        <div className="p-3 border-b dark:border-gray-700 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">الإشارة إلى عضو</div>
                        {availableMembers.filter(m => m.username.includes(mentionFilter) || m.display_name.includes(mentionFilter)).map(m => (
                            <button key={m.uid} onClick={() => selectMention(m)} className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                <img src={m.user_photo || `https://api.dicebear.com/7.x/identicon/svg?seed=${m.uid}`} className="w-8 h-8 rounded-full bg-gray-100" />
                                <div className="text-right">
                                    <p className="text-xs font-black text-gray-800 dark:text-white">{m.display_name}</p>
                                    <p className="text-[9px] text-gray-400">@{m.username}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                {replyingTo && (
                    <div className="mx-1 mb-2 p-3 bg-gray-50 dark:bg-gray-800 border-r-4 border-primary rounded-xl flex items-center justify-between shadow-sm animate-slide-up">
                        <div className="text-right truncate flex-1 px-2"><p className="text-[9px] font-black text-primary uppercase">الرد على {profilesCache[replyingTo.senderId]?.name || 'جاري التحميل...'}</p><p className="text-[10px] text-gray-500 truncate">{replyingTo.text}</p></div>
                        <button onClick={() => setReplyingTo(null)} className="p-1 text-gray-300 hover:text-red-500 transition-colors"><X className="w-4 h-4" /></button>
                    </div>
                )}

                {pendingMedia && (
                    <div className="mx-1 mb-2 p-3 bg-primary/5 dark:bg-primary/20 border-2 border-dashed border-primary/30 rounded-2xl animate-slide-up">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">{pendingMedia.type === 'image' ? <ImageIcon className="w-5 h-5" /> : <Video className="w-5 h-5" />}</div>
                                <div className="text-right">
                                    <p className="text-[9px] font-black text-primary uppercase tracking-tighter">جاهز للإرسال</p>
                                    <p className="text-[10px] font-bold text-gray-500 truncate max-w-[150px]">{pendingMedia.name}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {(pendingMedia.type === 'image' || pendingMedia.type === 'video') && (
                                    <button 
                                      onClick={() => setPendingMedia({...pendingMedia, viewOnce: !pendingMedia.viewOnce})} 
                                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${pendingMedia.viewOnce ? 'bg-primary text-white shadow-lg' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}
                                    >
                                       {pendingMedia.viewOnce ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                )}
                                <button onClick={() => setPendingMedia(null)} className="w-9 h-9 bg-red-50 text-red-500 rounded-xl flex items-center justify-center"><X className="w-4 h-4" /></button>
                            </div>
                        </div>
                        {pendingMedia.viewOnce && (pendingMedia.type === 'image' || pendingMedia.type === 'video') && (
                            <div className="pt-2 border-t border-primary/10">
                                <p className="text-[8px] font-black text-gray-400 uppercase mb-2 text-center tracking-widest">مدة التدمير الذاتي</p>
                                <div className="flex gap-1.5 overflow-x-auto no-scrollbar justify-center">
                                    {(pendingMedia.type === 'image' ? IMAGE_VIEW_ONCE_OPTIONS : VIDEO_VIEW_ONCE_OPTIONS).map(opt => (
                                        <button 
                                          key={opt.value}
                                          onClick={() => setPendingMedia({...pendingMedia, viewOnceDuration: opt.value})}
                                          className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${pendingMedia.viewOnceDuration === opt.value ? 'bg-primary text-white scale-110 shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-1.5 px-1 bg-white dark:bg-gray-900">
                  <button 
                      onClick={() => handleSendMessage()} 
                      disabled={(!message.trim() && !pendingMedia) || uploadingMedia || isRecording} 
                      className={`w-12 h-12 sheen-container flex items-center justify-center transition-all duration-500 shrink-0 active:scale-75 shadow-lg ${hasInput ? 'rounded-full bg-gradient-to-tr from-primary to-green-400 text-white rotate-[-45deg] scale-110 shadow-primary/30' : 'rounded-2xl bg-gray-50 dark:bg-gray-800 text-gray-300 scale-100'}`}
                  >
                      {hasInput && <div className="sheen-overlay"></div>}
                      <Send className={`w-5 h-5 transition-transform ${hasInput ? 'translate-x-0.5 -translate-y-0.5' : ''}`} />
                  </button>

                  <div className={`flex-1 flex items-center bg-gray-50 dark:bg-gray-800 rounded-2xl min-h-[48px] px-2 transition-all ${isRecording ? 'bg-red-50 dark:bg-red-900/20' : ''}`}>
                     {isRecording ? (
                         <div className="w-full flex items-center justify-between px-2 animate-fade-in">
                             <div className="flex items-center gap-2"><div className="w-2 h-2 bg-red-500 rounded-full animate-ping"></div><span className="text-xs font-black text-red-600 font-mono">{Math.floor(recordingDuration/60)}:{(recordingDuration%60).toString().padStart(2, '0')}</span></div>
                             <button onClick={stopRecording} className="w-8 h-8 bg-red-600 text-white rounded-xl flex items-center justify-center"><X className="w-4 h-4" /></button>
                         </div>
                     ) : (
                         <div className="w-full flex items-center">
                            <textarea value={message} onChange={(e) => handleTextChange(e.target.value)} placeholder="اكتب رسالتك..." className="flex-1 bg-transparent p-3 text-xs font-bold outline-none border-none resize-none max-h-32 dark:text-white placeholder:text-gray-300 text-right" rows={1} dir="rtl" />
                            {message.trim().length === 0 && !pendingMedia && <button onClick={startRecording} className="w-10 h-10 flex items-center justify-center text-gray-300 hover:text-primary transition-all"><Mic className="w-5 h-5" /></button>}
                         </div>
                     )}
                  </div>

                  <div className={`flex items-center gap-1 ${isRecording ? 'hidden' : 'flex'} shrink-0`}>
                      <UnifiedFileUploader
                        accept="image/*"
                        options={{ category: 'logo', entityId: selectedChat, subPath: 'chat_media' }}
                        onUploadSuccess={(result) => handleMediaUpload({ url: result.url, type: 'image', name: result.fileName })}
                        onUploadError={(err) => alert(err)}
                      >
                        {({ openPicker, isUploading }) => (
                          <button 
                            onClick={() => openPicker('gallery')}
                            disabled={isUploading}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 bg-gray-50 dark:bg-gray-800 border border-transparent hover:border-primary/20 transition-all active:scale-75"
                          >
                            {isUploading ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <ImageIcon className="w-4.5 h-4.5" />}
                          </button>
                        )}
                      </UnifiedFileUploader>

                      <UnifiedFileUploader
                        accept="video/*"
                        options={{ category: 'lecture', entityId: selectedChat, subPath: 'chat_media' }}
                        onUploadSuccess={(result) => handleMediaUpload({ url: result.url, type: 'video', name: result.fileName })}
                        onUploadError={(err) => alert(err)}
                      >
                        {({ openPicker, isUploading }) => (
                          <button 
                            onClick={() => openPicker('video')}
                            disabled={isUploading}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 bg-gray-50 dark:bg-gray-800 border border-transparent hover:border-primary/20 transition-all active:scale-75"
                          >
                            {isUploading ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <Video className="w-4.5 h-4.5" />}
                          </button>
                        )}
                      </UnifiedFileUploader>
                  </div>
                </div>
              </>
          )}
        </div>

        {expandedMedia && (
            <div className="fixed inset-0 z-[300] bg-black/98 backdrop-blur-2xl flex flex-col items-center justify-center animate-fade-in p-4 overflow-hidden" onContextMenu={(e) => e.preventDefault()}>
                {expandedMedia.viewOnce && expandedMedia.viewOnceDuration > 0 && (
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-white/10 z-[310]">
                        <div className="h-full bg-primary transition-all duration-1000 linear" style={{ width: `${(viewOnceTimer / initialDuration) * 100}%` }}></div>
                    </div>
                )}
                <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-[320]">
                    <button onClick={() => { if(expandedMedia.viewOnce) handleMarkAsViewed(expandedMedia); setExpandedMedia(null); }} className="p-3 bg-white/10 rounded-2xl text-white hover:bg-white/20 transition-all shadow-xl"><X className="w-6 h-6" /></button>
                    {expandedMedia.viewOnce && (
                        <div className="bg-primary/20 backdrop-blur-md px-4 py-2 rounded-xl border border-primary/30 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-primary animate-pulse" /><span className="text-xs font-black text-white font-mono">{formatTimerDisplay(viewOnceTimer)}</span>
                        </div>
                    )}
                    {!expandedMedia.viewOnce && <button onClick={handleAction.bind(null, 'save', expandedMedia)} className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Download className="w-6 h-6" /></button>}
                </div>
                {expandedMedia.type === 'image' ? (
                    <img src={expandedMedia.mediaUrl} className="max-w-full max-h-[85vh] object-contain shadow-2xl pointer-events-none select-none" />
                ) : (
                    <div className="w-full max-w-2xl px-4">
                        <AdvancedVideoPlayer src={expandedMedia.mediaUrl} fileName={expandedMedia.text} hideDownload={expandedMedia.viewOnce} />
                    </div>
                )}
                {expandedMedia.viewOnce && (
                    <div className="absolute bottom-10 bg-red-600/90 backdrop-blur-xl text-white px-8 py-4 rounded-[2rem] font-black text-[10px] border border-white/20 shadow-2xl animate-pulse uppercase tracking-[0.15em] flex flex-col items-center gap-1">
                        <span>{expandedMedia.viewOnceDuration > 0 ? 'سيتم تدمير المحتوى تلقائياً' : 'ميزة العرض لمرة واحدة'}</span>
                        <span className="opacity-60 text-[8px]">{expandedMedia.viewOnceDuration > 0 ? `بقي ${formatTimerDisplay(viewOnceTimer)} للعرض` : 'سيتم الإغلاق فور خروجك'}</span>
                    </div>
                )}
            </div>
        )}

        {viewingMsgInfo && (
            <div className="fixed inset-0 z-[700] flex items-center justify-center p-6 animate-fade-in backdrop-blur-md">
                <div className="absolute inset-0 bg-black/60" onClick={() => setViewingMsgInfo(null)}></div>
                <div className="bg-white dark:bg-gray-800 w-full max-w-[340px] rounded-[3rem] shadow-2xl p-6 z-10 animate-scale-in border border-gray-100 dark:border-gray-700">
                    <div className="flex justify-between items-center mb-6 border-b dark:border-gray-700 pb-4">
                        <button onClick={() => setViewingMsgInfo(null)} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-full">
                            <X className="w-4 h-4 text-gray-400" />
                        </button>
                        <h3 className="font-black text-sm text-gray-800 dark:text-white">معلومات الرسالة</h3>
                    </div>

                    <div className="space-y-6">
                        <div className="text-right">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">شوهدت بواسطة</p>
                            <div className="space-y-4 max-h-60 overflow-y-auto no-scrollbar">
                                {viewingMsgInfo.readBy && Object.entries(viewingMsgInfo.readBy).filter(([id]) => id !== viewingMsgInfo.senderId).length > 0 ? (
                                    Object.entries(viewingMsgInfo.readBy)
                                        .filter(([id]) => id !== viewingMsgInfo.senderId)
                                        .map(([uid, r]: any) => (
                                            <div key={uid} className="flex items-center justify-between group cursor-pointer" onClick={() => { setViewingMsgInfo(null); onNavigate('public-profile', { user_id: uid }); }}>
                                                <div className="text-left">
                                                    <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-lg border border-primary/10">
                                                        {new Date(r.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <div className="text-right">
                                                        <p className="text-xs font-black text-gray-800 dark:text-white leading-none">{r.name}</p>
                                                        <p className="text-[8px] text-gray-400 font-bold mt-1">طالب</p>
                                                    </div>
                                                    <img src={r.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${uid}`} className="w-10 h-10 rounded-2xl object-cover border bg-gray-50 shadow-sm" />
                                                </div>
                                            </div>
                                        ))
                                ) : (
                                    <div className="py-10 text-center opacity-40">
                                        <EyeOff className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                                        <p className="text-[10px] font-black">لا توجد مشاهدات حتى الآن</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    <button onClick={() => setViewingMsgInfo(null)} className="w-full py-4 mt-6 bg-gray-900 text-white rounded-2xl font-black text-xs shadow-lg active:scale-95 transition-all">إغلاق</button>
                </div>
            </div>
        )}

        {showReactionsDetail && (
            <div className="fixed inset-0 z-[500] flex items-center justify-center p-6 animate-fade-in backdrop-blur-sm">
                <div className="absolute inset-0 bg-black/60" onClick={() => setShowReactionsDetail(null)}></div>
                <div className="bg-white dark:bg-gray-800 w-full max-w-[320px] rounded-[3rem] shadow-2xl p-6 z-10 animate-scale-in border border-gray-100 dark:border-gray-700">
                    <h3 className="font-black text-xs text-gray-800 dark:text-white mb-6 text-center border-b dark:border-gray-700 pb-4">تفاعلات الطلاب</h3>
                    <div className="space-y-4 max-h-72 overflow-y-auto no-scrollbar">
                        {Object.entries(showReactionsDetail).map(([uid, r]: any) => (
                            <div key={uid} className="flex items-center justify-between group">
                                <div className="flex items-center gap-3">
                                    <img src={r.avatar} className="w-11 h-11 rounded-2xl border bg-gray-50 shadow-sm" />
                                    <div className="text-right"><p className="text-xs font-black text-gray-800 dark:text-white leading-none mb-1">{r.name}</p></div>
                                </div>
                                <span className="text-2xl animate-bounce">{r.emoji}</span>
                            </div>
                        ))}
                    </div>
                    <button onClick={() => setShowReactionsDetail(null)} className="w-full py-4 mt-6 bg-gray-50 dark:bg-gray-700 rounded-2xl font-black text-[10px] text-gray-400 hover:text-primary transition-colors uppercase tracking-widest">إغلاق</button>
                </div>
            </div>
        )}

        {activeMessageMenu && (
            <div className="fixed inset-0 z-[600] flex items-center justify-center p-6 animate-fade-in backdrop-blur-[2px]">
                <div className="absolute inset-0 bg-black/40" onClick={() => setActiveMessageMenu(null)}></div>
                <div className="bg-white dark:bg-gray-800 w-full max-w-[300px] rounded-[3rem] shadow-2xl p-2 z-10 animate-scale-in border border-gray-100 dark:border-gray-700">
                    <div className="flex justify-around items-center border-b dark:border-gray-700 p-4 mb-2 bg-gray-50 dark:bg-gray-900 rounded-t-[2.5rem]">
                        {['❤️', '👍', '😂', '😮', '😢', '🔥'].map(emoji => (<button key={emoji} onClick={(e) => { e.stopPropagation(); handleReaction(activeMessageMenu, emoji); }} className="text-2xl transition-transform hover:scale-150 active:scale-75">{emoji}</button>))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 p-1.5">
                        <button onClick={(e) => { e.stopPropagation(); handleAction('reply', activeMessageMenu); }} className="flex items-center justify-center gap-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-[9px] font-black text-blue-600 transition-all hover:bg-blue-100"><Reply className="w-4 h-4" /> رد</button>
                        <button onClick={(e) => { e.stopPropagation(); handleAction('copy', activeMessageMenu); }} className="flex items-center justify-center gap-2 p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl text-[9px] font-black text-gray-500 transition-all hover:bg-gray-100"><Copy className="w-4 h-4" /> نسخ</button>
                        
                        {chat.type === 'group' && activeMessageMenu.senderId === getCurrentUid() && (
                            <button onClick={(e) => { e.stopPropagation(); handleAction('info', activeMessageMenu); }} className="flex items-center justify-center gap-2 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-2xl text-[9px] font-black text-purple-600 transition-all hover:bg-purple-100 col-span-2">
                                <Info className="w-4 h-4" /> معلومات الرسالة
                            </button>
                        )}
                        
                        {activeMessageMenu.senderId === getCurrentUid() && (<button onClick={(e) => { e.stopPropagation(); handleAction('delete', activeMessageMenu); }} className="flex items-center justify-center gap-2 p-4 bg-red-50 dark:bg-red-900/20 rounded-2xl text-[9px] font-black text-red-500 transition-all hover:bg-red-100 col-span-2"><Trash2 className="w-4 h-4" /> حذف</button>)}
                    </div>
                </div>
            </div>
        )}

        {/* Join Group Modal */}
        {showJoinModal && (
            <div className="fixed inset-0 z-[700] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
                <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-0 shadow-2xl relative border border-white/10 overflow-hidden">
                    <button onClick={() => { setShowJoinModal(false); setGroupPreview(null); setInviteCodeInput(''); }} className="absolute top-4 left-4 p-2 bg-black/5 dark:bg-white/5 rounded-full z-10"><X className="w-4 h-4 text-gray-400" /></button>
                    
                    {!groupPreview ? (
                        <div className="p-8">
                            <div className="text-center mb-8">
                                <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center text-primary mx-auto mb-4 rotate-3"><DoorOpen className="w-10 h-10" /></div>
                                <h3 className="text-2xl font-black text-gray-800 dark:text-white">انضمام لمجموعة</h3>
                                <p className="text-xs text-gray-500 font-bold mt-2">أدخل كود الدعوة المكون من 8 رموز للبحث عن المجموعة</p>
                            </div>
                            <div className="space-y-6">
                                <input 
                                    type="text" 
                                    value={inviteCodeInput} 
                                    onChange={e => setInviteCodeInput(e.target.value.toUpperCase())} 
                                    className="w-full p-5 bg-gray-50 dark:bg-gray-800 rounded-[1.8rem] text-center text-2xl font-black tracking-[0.3em] border-2 border-transparent focus:border-primary/30 outline-none transition-all uppercase" 
                                    placeholder="CODE123" 
                                    maxLength={8}
                                />
                                <button 
                                    onClick={handleSearchGroupByCode}
                                    disabled={joinLoading || inviteCodeInput.length < 4}
                                    className="w-full py-5 bg-primary text-white rounded-[1.8rem] font-black shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {joinLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Search className="w-6 h-6" />}
                                    <span>ابحث عن المجموعة</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-slide-up">
                            <div className="relative h-40">
                                <img src={groupPreview.metadata?.icon} className="w-full h-full object-cover blur-sm opacity-30" />
                                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white dark:to-gray-900"></div>
                                <div className="absolute -bottom-10 right-8">
                                    <img src={groupPreview.metadata?.icon} className="w-24 h-24 rounded-[2.5rem] border-4 border-white dark:border-gray-900 shadow-2xl object-cover" />
                                </div>
                            </div>
                            <div className="p-8 pt-12 space-y-6">
                                <div className="text-right">
                                    <div className="flex items-center justify-end gap-2 mb-1">
                                        <h3 className="text-2xl font-black text-gray-800 dark:text-white">{groupPreview.metadata?.name}</h3>
                                        {groupPreview.settings?.password && <Lock className="w-4 h-4 text-primary" />}
                                    </div>
                                    <p className="text-xs text-gray-500 font-bold leading-relaxed">{groupPreview.metadata?.description || 'لا يوجد وصف متاح لهذه المجموعة'}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl text-center border border-gray-100 dark:border-gray-800">
                                        <p className="text-[10px] font-black text-gray-400 uppercase mb-1">الأعضاء</p>
                                        <p className="text-xl font-black text-primary">{Object.keys(groupPreview.members || {}).length}</p>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl text-center border border-gray-100 dark:border-gray-800">
                                        <p className="text-[10px] font-black text-gray-400 uppercase mb-1">التصنيف</p>
                                        <p className="text-xs font-black text-gray-800 dark:text-white">{groupPreview.metadata?.category === 'academic' ? 'أكاديمية' : 'ترفيهية'}</p>
                                    </div>
                                </div>

                                {groupPreview.mutualFriends?.length > 0 && (
                                    <div className="space-y-3">
                                        <p className="text-[10px] font-black text-primary uppercase tracking-widest text-right">أصدقاء متواجدون هنا ({groupPreview.mutualFriends.length})</p>
                                        <div className="flex flex-row-reverse gap-2 overflow-x-auto no-scrollbar pb-1">
                                            {groupPreview.mutualFriends.map((f: any) => (
                                                <div key={f.id} className="flex flex-col items-center gap-1 shrink-0">
                                                    <img src={f.avatar} className="w-10 h-10 rounded-xl object-cover border-2 border-primary/20" />
                                                    <span className="text-[8px] font-bold text-gray-400 max-w-[50px] truncate">{f.name.split(' ')[0]}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {groupPreview.settings?.password && (
                                    <div className="space-y-2 animate-pulse">
                                        <p className="text-[10px] font-black text-red-500 text-right uppercase tracking-widest">هذه المجموعة مقفلة بكلمة سر</p>
                                        <input 
                                            type="password" 
                                            value={joinPasswordInput} 
                                            onChange={e => setJoinPasswordInput(e.target.value)} 
                                            placeholder="أدخل كلمة السر هنا..." 
                                            className="w-full p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl text-right text-xs font-bold border border-red-100 dark:border-red-900/30 outline-none focus:ring-1 focus:ring-red-500/30"
                                        />
                                    </div>
                                )}

                                <div className="flex gap-3 pt-2">
                                    <button 
                                        onClick={handleConfirmJoin}
                                        disabled={joinLoading || (groupPreview.settings?.password && !joinPasswordInput)}
                                        className="flex-[2] py-5 bg-gray-900 text-white rounded-[1.8rem] font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
                                    >
                                        {joinLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5 text-primary" />}
                                        <span>تأكيد الانضمام للمجموعة</span>
                                    </button>
                                    <button 
                                        onClick={() => setGroupPreview(null)}
                                        className="flex-1 py-5 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-[1.8rem] font-black text-xs active:scale-95 transition-all"
                                    >
                                        إلغاء
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>
    );
  }

  const getDisplayList = () => {
      let baseList: any[] = [];
      if (activeTab === 'inbox') baseList = conversations;
      else if (activeTab === 'requests') baseList = pendingRequests;
      else if (activeTab === 'students') baseList = classmates;
      else if (activeTab === 'friends') baseList = friendsList;
      else if (activeTab === 'groups_filter') {
          // التعديل رقم (86): فرز المجموعات
          if (groupsFilter === 'all') {
              baseList = allPublicGroups;
          } else {
              baseList = conversations.filter(c => c.type === 'group');
              if (groupsFilter === 'mine') baseList = baseList.filter(c => c.createdBy === getCurrentUid());
              else if (groupsFilter === 'joined') baseList = baseList.filter(c => c.createdBy !== getCurrentUid());
          }
      }

      if (activeTab === 'inbox' || activeTab === 'groups_filter') {
          return baseList.filter(c => {
              const matchesSearch = c.name.toLowerCase().includes(chatSearchQuery.toLowerCase());
              const shouldShowByArchive = chatSearchQuery ? true : !c.isArchived;
              return matchesSearch && shouldShowByArchive;
          });
      }

      return baseList;
  };

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-white dark:bg-gray-900 min-h-full animate-fade-in" dir={dir}>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-black text-primary">المحادثات</h1>
        <button onClick={() => setShowJoinModal(true)} className="p-2 bg-primary/10 text-primary rounded-xl flex items-center gap-2 text-[10px] font-black hover:bg-primary hover:text-white transition-all">
            <Plus className="w-4 h-4" />
            انضمام لمجموعة
        </button>
      </div>
      
      {(activeTab === 'inbox' || activeTab === 'requests' || activeTab === 'groups_filter') && (
        <div className="relative mb-4">
            <input 
              type="text" 
              placeholder="ابحث في المحادثات..." 
              value={chatSearchQuery}
              onChange={(e) => setChatSearchQuery(e.target.value)}
              className="w-full p-3 pr-10 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold border border-transparent focus:border-primary outline-none dark:text-white"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        </div>
      )}

      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl mb-6 shadow-inner overflow-x-auto no-scrollbar whitespace-nowrap">
         {[
             {id: 'inbox', label: 'الكل'},
             {id: 'groups_filter', label: 'المجموعات'},
             {id: 'requests', label: `الطلبات (${pendingRequests.length})`},
             {id: 'students', label: 'الطلاب'},
             {id: 'friends', label: 'الأصدقاء'}
         ].map(tab => (
             <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex-1 px-4 py-3.5 rounded-xl text-[10px] font-black transition-all ${activeTab === tab.id ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-400'}`}>{tab.label}</button>
         ))}
      </div>

      {activeTab === 'groups_filter' && (
          <div className="flex gap-2 mb-6 px-1 animate-slide-down">
              {[
                { id: 'all', label: 'كل المجموعات' },
                { id: 'joined', label: 'منضم إليها' },
                { id: 'mine', label: 'مجموعاتي الخاصة' }
              ].map(f => (
                <button 
                    key={f.id} 
                    onClick={() => setGroupsFilter(f.id as any)}
                    className={`px-4 py-2 rounded-xl text-[9px] font-black border transition-all ${groupsFilter === f.id ? 'bg-primary/10 text-primary border-primary/20 shadow-sm' : 'bg-white dark:bg-gray-800 text-gray-400 border-gray-100 dark:border-gray-700'}`}
                >
                    {f.label}
                </button>
              ))}
          </div>
      )}

      <div className="space-y-3">
        {loading ? <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div> : (
            getDisplayList().map(c => (
                <div key={c.id} className="relative group/item">
                    <div onClick={() => {
                        if (groupsFilter === 'all' && !c.isMember) {
                            setShowJoinModal(true);
                        } else {
                            (activeTab === 'inbox' || activeTab === 'requests' || activeTab === 'groups_filter') ? setSelectedChat(c.id) : handleStartPrivateChat(c)
                        }
                    }} className={`flex items-center gap-4 p-4 rounded-[2rem] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer border border-transparent hover:border-primary/10 transition-all group shadow-sm bg-white dark:bg-gray-900 relative ${c.isArchived ? 'opacity-60 grayscale-[0.5]' : ''}`}>
                        <img src={c.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${c.id}`} className="w-14 h-14 rounded-2xl object-cover border-2 border-white dark:border-gray-700 shadow-md group-hover:rotate-3 transition-transform" />
                        <div className="flex-1 text-start">
                            <div className="flex items-center gap-1.5">
                                <h3 className="font-black text-gray-800 dark:text-white text-sm mb-1">{c.name}</h3>
                                {c.isMuted && <BellOff className="w-3 h-3 text-gray-400" />}
                                {c.type === 'group' && (
                                    <div className="flex items-center gap-1 bg-primary/5 px-1.5 py-0.5 rounded text-[8px] font-black text-primary uppercase border border-primary/10">
                                        {getCategoryIcon(c.category)}
                                        {c.category === 'academic' ? 'أكاديمية' : c.category === 'recreational' ? 'ترفيهية' : c.category === 'exams' ? 'اختبارات' : 'أخرى'}
                                    </div>
                                )}
                            </div>
                            <div className="text-[10px] text-gray-400 truncate font-bold flex items-center gap-1">
                                {groupsFilter === 'all' && !c.isMember ? (
                                    <span className="text-primary font-black flex items-center gap-1">
                                        <Plus className="w-3 h-3" />
                                        انقر للانضمام للمجموعة
                                    </span>
                                ) : (
                                    <>
                                        {c.hasMention && <AtSign className="w-2.5 h-2.5 text-primary" />}
                                        {(activeTab === 'inbox' || activeTab === 'requests' || activeTab === 'groups_filter') && c.isMine && (
                                            <span className="flex items-center gap-0.5 ml-1">
                                                {c.type === 'group' ? (
                                                    <>
                                                        <Eye className={`w-3 h-3 ${c.readCount > 0 ? 'text-blue-500' : 'text-gray-300'}`} />
                                                        <span className={`text-[8px] ${c.readCount > 0 ? 'text-blue-500' : 'text-gray-400'}`}>{c.readCount}</span>
                                                    </>
                                                ) : (
                                                    <CheckCircle2 className={`w-3 h-3 ${c.isRead ? 'text-blue-500' : 'text-gray-300'}`} />
                                                )}
                                            </span>
                                        )}
                                        <span className="truncate">{(activeTab === 'inbox' || activeTab === 'requests' || activeTab === 'groups_filter') ? c.message : c.role || `@${c.username}`}</span>
                                    </>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                            {groupsFilter === 'all' && !c.isMember ? (
                                <div className="p-2 bg-primary text-white rounded-xl shadow-lg shadow-primary/20">
                                    <Plus className="w-4 h-4" />
                                </div>
                            ) : (activeTab === 'inbox' || activeTab === 'requests' || activeTab === 'groups_filter') ? (
                                <>
                                    <span className="text-[9px] text-gray-300 font-black">{new Date(c.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                    <div className="p-1 rounded-lg bg-gray-50 dark:bg-gray-800 shadow-inner">
                                        {c.type === 'group' ? <Users className="w-3 h-3 text-primary/40" /> : <User className="w-3 h-3 text-blue-400/40" />}
                                    </div>
                                </>
                            ) : (
                                <MessageCircle className="w-5 h-5 text-primary opacity-20 group-hover:opacity-100 transition-opacity" />
                            )}
                        </div>
                        
                        {(activeTab === 'inbox' || activeTab === 'groups_filter') && (
                            <button 
                                onClick={(e) => { e.stopPropagation(); setActiveChatContextId(activeChatContextId === c.id ? null : c.id); }} 
                                className="absolute top-1/2 -translate-y-1/2 left-4 opacity-0 group-hover/item:opacity-100 p-2 bg-white dark:bg-gray-700 rounded-full shadow-lg border dark:border-gray-600 transition-opacity z-10"
                            >
                                <MoreVertical className="w-4 h-4 text-gray-400" />
                            </button>
                        )}
                    </div>

                    {activeChatContextId === c.id && (
                        <div className="absolute top-full left-10 mt-1 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-[100] w-48 overflow-hidden animate-scale-in origin-top-left">
                            <button onClick={() => handleMuteConversation(c)} className={`w-full p-3 text-right text-xs font-bold hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-end gap-3 border-b dark:border-gray-700 ${c.isMuted ? 'text-primary' : 'text-gray-700 dark:text-white'}`}>
                                {c.isMuted ? 'إلغاء الكتم' : 'كتم المحادثة'}
                                {c.isMuted ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                            </button>
                            <button onClick={() => handleArchiveConversation(c)} className={`w-full p-3 text-right text-xs font-bold hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-end gap-3 border-b dark:border-gray-700 ${c.isArchived ? 'text-primary' : 'text-gray-700 dark:text-white'}`}>
                                {c.isArchived ? 'إلغاء الأرشفة' : 'أرشفة المحادثة'}
                                <Archive className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDeleteConversationForMe(c)} className="w-full p-3 text-right text-xs font-bold hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 flex items-center justify-end gap-3 border-b dark:border-gray-700">
                                حذف المحادثة
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>
            ))
        )}
        {!loading && getDisplayList().length === 0 && (
            <div className="text-center py-20 opacity-20 flex flex-col items-center">
                <Users className="w-16 h-16 mb-4" />
                <p className="text-xs font-black uppercase tracking-[0.2em]">لا توجد بيانات متاحة</p>
            </div>
        )}
      </div>

      {activeChatContextId && <div className="fixed inset-0 z-[90]" onClick={() => setActiveChatContextId(null)}></div>}
    </div>
  );
};

export default ChatPage;
