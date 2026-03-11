
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, Mic, Video, MessageCircle, Hand, Users, Send, Flag, MoreVertical, 
  Wifi, WifiOff, ShieldAlert, AlertCircle, RefreshCw, Loader2, MicOff, VideoOff,
  Check, CheckCheck, ChevronDown, Move, RotateCcw
} from 'lucide-react';
import ReportDialog, { ReportType } from '../shared/ReportDialog';
import { ref, push, onValue, serverTimestamp, get, update, set, off } from 'firebase/database';
import { db } from '../../firebase';

interface LiveClassPageProps {
  onLeave: () => void;
  sessionId?: string;
  courseTitle?: string;
  teacherName?: string;
}

const PROFANITY_LIST = ['كلمة_سيئة1', 'badword2']; // مثال بسيط للفلترة

const LiveClassPage: React.FC<LiveClassPageProps> = ({ 
  onLeave, 
  sessionId = "live_session_001",
  courseTitle = "محاضرة البرمجة المتقدمة",
  teacherName = "د. محمد عبيد"
}) => {
  const [showChat, setShowChat] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  
  // Connection & Stability State
  const [connectionStatus, setConnectionStatus] = useState<'stable' | 'weak' | 'reconnecting' | 'offline'>(navigator.onLine ? 'stable' : 'offline');
  const [latency, setLatency] = useState(45);
  const [isBuffering, setIsBuffering] = useState(false);
  
  // Chat State
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  
  // Floating View State
  const [floatingPos, setFloatingPos] = useState(() => {
    const saved = localStorage.getItem('live_floating_pos');
    return saved ? JSON.parse(saved) : { x: 16, y: 96 }; // Bottom-right default
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0 });

  // Local User State
  const [userUid, setUserUid] = useState<string | null>(null);
  const [userData, setUserData] = useState<any>(null);

  // Report State
  const [isReportOpen, setIsReportOpen] = useState(false);

  // 1. مراقبة حالة الاتصال
  useEffect(() => {
    const handleOnline = () => setConnectionStatus('stable');
    const handleOffline = () => setConnectionStatus('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // محاكاة تقلب جودة الشبكة
    const interval = setInterval(() => {
        if (navigator.onLine) {
            const mockLatency = Math.floor(Math.random() * 60) + 30;
            setLatency(mockLatency);
            if (mockLatency > 80) setConnectionStatus('weak');
            else setConnectionStatus('stable');
            
            // محاكاة Buffering بسيط
            if (Math.random() > 0.95) {
                setIsBuffering(true);
                setTimeout(() => setIsBuffering(false), 2000);
            }
        }
    }, 5000);

    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        clearInterval(interval);
    };
  }, []);

  // 2. التحقق من صلاحية الجلسة والمستخدم
  useEffect(() => {
    const stored = localStorage.getItem('classedu_user');
    if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.uid) {
            setUserUid(parsed.uid);
            get(ref(db, `sys/users/profiles/${parsed.uid}`)).then(snap => {
                if(snap.exists()) {
                    setUserData(snap.val());
                }
            });
            
            // تسجيل الدخول للجلسة
            const attendanceRef = ref(db, `comm/live_sessions/${sessionId}/attendance/${parsed.uid}`);
            set(attendanceRef, {
                name: parsed.display_name || 'طالب',
                joinedAt: serverTimestamp(),
                status: 'active'
            });

            return () => {
                // تحديث الحالة عند المغادرة
                update(attendanceRef, { status: 'left', leftAt: serverTimestamp() });
            };
        }
    }
  }, [sessionId]);

  // 3. إدارة الدردشة والاشتراكات
  useEffect(() => {
      const chatRef = ref(db, `comm/live_sessions/${sessionId}/chat`);
      const unsubscribe = onValue(chatRef, (snapshot) => {
          if (snapshot.exists()) {
              const data = snapshot.val();
              const list = Object.entries(data).map(([key, val]: [string, any]) => ({
                  id: key,
                  ...val
              })).sort((a, b) => a.timestamp - b.timestamp);
              
              setMessages(list);
              
              if (isAtBottom) {
                  scrollToBottom();
              } else {
                  setUnreadCount(prev => prev + 1);
              }
          }
      });
      return () => off(chatRef);
  }, [sessionId, isAtBottom]);

  const scrollToBottom = () => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setUnreadCount(0);
  };

  const handleScroll = () => {
      if (!chatContainerRef.current) return;
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      const atBottom = scrollHeight - scrollTop - clientHeight < 50;
      setIsAtBottom(atBottom);
      if (atBottom) setUnreadCount(0);
  };

  // 4. فلترة الرسائل وإرسالها
  const handleSendMessage = async () => {
      if (!inputMessage.trim() || !userUid || !userData) return;
      
      let filteredText = inputMessage;
      PROFANITY_LIST.forEach(word => {
          const reg = new RegExp(word, 'gi');
          filteredText = filteredText.replace(reg, '***');
      });

      try {
          const chatRef = ref(db, `comm/live_sessions/${sessionId}/chat`);
          await push(chatRef, {
              text: filteredText,
              sender: userData.display_name || 'طالب',
              uid: userUid,
              avatar: userData.user_photo || '',
              timestamp: serverTimestamp(),
              type: 'text'
          });
          setInputMessage('');
      } catch (e) {
          console.error(e);
      }
  };

  // 5. ميزة "رفع اليد"
  const toggleHandRaise = async () => {
    const newState = !isHandRaised;
    setIsHandRaised(newState);
    if (userUid) {
        const actionRef = ref(db, `comm/live_sessions/${sessionId}/actions/${userUid}`);
        await set(actionRef, {
            type: 'hand_raise',
            active: newState,
            timestamp: serverTimestamp(),
            userName: userData?.display_name || 'طالب'
        });
    }
  };

  // 6. التحكم في النافذة العائمة (Drag logic)
  const startDrag = (e: React.PointerEvent) => {
    setIsDragging(true);
    dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialX: floatingPos.x,
        initialY: floatingPos.y
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onDrag = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = dragRef.current.startX - e.clientX; // نستخدم الفرق لأننا نتموضع من اليمين/الأسفل
    const dy = dragRef.current.startY - e.clientY;
    
    const newPos = {
        x: Math.max(10, Math.min(window.innerWidth - 120, dragRef.current.initialX + dx)),
        y: Math.max(80, Math.min(window.innerHeight - 200, dragRef.current.initialY + dy))
    };
    setFloatingPos(newPos);
  };

  const stopDrag = () => {
    setIsDragging(false);
    localStorage.setItem('live_floating_pos', JSON.stringify(floatingPos));
  };

  // 7. نظام الإبلاغ المطور
  const handleReportSubmit = async (data: { reason: string; details: string }) => {
      if (!userUid) return;
      const reportRef = ref(db, `sys/system/reports/live_sessions/${sessionId}`);
      await push(reportRef, {
          reason: data.reason,
          details: data.details,
          reporterId: userUid,
          reporterName: userData?.display_name,
          timestamp: serverTimestamp(),
          sessionInfo: { courseTitle, teacherName }
      });
      // لا نغلق هنا مباشرة لأن ReportDialog لديه حالة Success الخاصة به
      console.log('Report saved to Firebase');
  };

  return (
    <div className="absolute inset-0 z-50 bg-gray-950 text-white flex flex-col overflow-hidden select-none" dir="rtl">
      
      <ReportDialog 
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        type="live"
        targetName={courseTitle}
        onSubmit={handleReportSubmit}
      />

      {/* Connection Reconnecting Overlay */}
      {connectionStatus === 'offline' && (
          <div className="absolute inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-10 animate-fade-in">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6 border border-red-500/30">
                  <WifiOff className="w-10 h-10 text-red-500 animate-pulse" />
              </div>
              <h2 className="text-xl font-black mb-2">انقطع الاتصال بالإنترنت</h2>
              <p className="text-sm text-gray-400 font-bold mb-8">يرجى التحقق من الشبكة، سنحاول إعادة الاتصال تلقائياً...</p>
              <button onClick={() => window.location.reload()} className="px-8 py-3 bg-white text-black rounded-2xl font-black text-xs flex items-center gap-2 active:scale-95 transition-all">
                  <RotateCcw className="w-4 h-4" /> تحديث الصفحة الآن
              </button>
          </div>
      )}

      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 pt-8 flex justify-between items-center z-40 bg-gradient-to-b from-black/90 via-black/40 to-transparent">
        <div className="flex items-center gap-3">
           <div className="bg-red-600 px-2.5 py-1 rounded-lg text-[10px] font-black animate-pulse shadow-lg shadow-red-600/20">LIVE</div>
           <div className="text-right">
             <h3 className="font-black text-sm drop-shadow-md">{courseTitle}</h3>
             <div className="flex items-center gap-2 mt-0.5">
                <p className="text-[10px] text-gray-300 font-bold opacity-80">{teacherName}</p>
                <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
                <div className={`flex items-center gap-1 text-[9px] font-black ${connectionStatus === 'stable' ? 'text-green-400' : 'text-yellow-400'}`}>
                    {connectionStatus === 'stable' ? <Wifi className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                    <span>{latency}ms</span>
                </div>
             </div>
           </div>
        </div>
        
        <div className="flex items-center gap-2">
            <div className="bg-white/10 backdrop-blur-xl px-3 py-1.5 rounded-2xl flex items-center gap-2 border border-white/10 shadow-xl">
               <span className="text-[10px] font-black tracking-tight">124</span>
               <Users className="w-3.5 h-3.5 text-gray-300" />
            </div>
            
            <div className="relative">
                <button 
                  onClick={() => setShowMenu(!showMenu)} 
                  className="bg-white/10 backdrop-blur-xl p-2 rounded-2xl hover:bg-white/20 transition-all border border-white/10"
                >
                    <MoreVertical className="w-5 h-5" />
                </button>
                {showMenu && (
                    <div className="absolute top-12 left-0 bg-white dark:bg-gray-800 rounded-2xl overflow-hidden w-40 animate-scale-in origin-top-left shadow-2xl z-50 border border-gray-100 dark:border-gray-700">
                        <button 
                          onClick={() => { setIsReportOpen(true); setShowMenu(false); }}
                          className="w-full flex items-center justify-between px-4 py-3 text-[10px] text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-black transition-colors"
                        >
                            <span>إبلاغ عن محتوى سيء</span>
                            <Flag className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Main Video Area */}
      <div className="flex-1 relative flex items-center justify-center bg-gray-950 group">
        <img 
            src="https://images.unsplash.com/photo-1544717305-2782549b5136?ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&q=80" 
            alt="Teacher" 
            className={`w-full h-full object-contain transition-all duration-700 ${isBuffering ? 'blur-sm grayscale' : 'opacity-90'}`} 
        />

        {/* Buffer / Quality Indicator */}
        {isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/20">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-12 h-12 text-primary animate-spin" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary animate-pulse">جاري التحميل...</span>
                </div>
            </div>
        )}

        {/* Quality Badge */}
        <div className="absolute top-24 right-4 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded text-[8px] font-black opacity-0 group-hover:opacity-100 transition-opacity border border-white/10">
            AUTO • 720p
        </div>
        
        {/* Floating Self View (Draggable) */}
        <div 
            onPointerDown={startDrag}
            onPointerMove={onDrag}
            onPointerUp={stopDrag}
            onPointerCancel={stopDrag}
            style={{ 
                bottom: `${floatingPos.y}px`, 
                right: `${floatingPos.x}px`,
                cursor: isDragging ? 'grabbing' : 'grab'
            }}
            className={`absolute w-32 h-44 bg-gray-800 rounded-3xl border-2 border-white/20 overflow-hidden shadow-2xl z-30 transition-transform active:scale-95 ${isDragging ? 'scale-105 shadow-primary/20' : ''}`}
        >
           <div className="w-full h-full flex items-center justify-center bg-gray-900 relative">
             {isVideoOff ? (
                 <div className="flex flex-col items-center gap-2">
                     <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center border border-white/10">
                         <VideoOff className="w-6 h-6 text-gray-500" />
                     </div>
                     <span className="text-[8px] font-black text-gray-600 uppercase">الكاميرا مغلقة</span>
                 </div>
             ) : (
                 <img src={userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=Me"} className="w-full h-full object-cover" />
             )}
             
             <div className="absolute top-2 right-2 bg-black/60 p-1 rounded-lg backdrop-blur-md">
                <Move className="w-3 h-3 text-white/40" />
             </div>
           </div>
           <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
               <span className="text-[9px] font-black text-white px-1">أنت</span>
           </div>
        </div>
      </div>

      {/* Chat Overlay */}
      {showChat && (
        <div className="absolute inset-0 z-[60] bg-black/40 backdrop-blur-sm flex justify-end">
            <div className="absolute inset-0" onClick={() => setShowChat(false)}></div>
            <div className="w-[85%] h-full bg-white dark:bg-gray-900 text-gray-800 dark:text-white flex flex-col animate-slide-in-right relative shadow-2xl">
                <div className="p-4 border-b dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                    <button onClick={() => setShowChat(false)} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-xl transition-all"><X className="w-5 h-5 text-gray-400" /></button>
                    <div className="text-right">
                        <h3 className="font-black text-sm">المحادثة المباشرة</h3>
                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">التفاعل اللحظي</p>
                    </div>
                </div>

                <div 
                    ref={chatContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50 dark:bg-gray-950 no-scrollbar relative"
                >
                    {messages.map((msg, index) => {
                        const isMe = msg.uid === userUid;
                        return (
                            <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                <img src={msg.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${msg.uid}`} className="w-8 h-8 rounded-xl object-cover border bg-white dark:bg-gray-800" />
                                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[80%]`}>
                                    <span className="text-[9px] font-black text-gray-400 mb-1 px-1">{msg.sender}</span>
                                    <div className={`px-3 py-2 rounded-2xl text-xs font-bold leading-relaxed shadow-sm ${isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-tl-none border border-gray-100 dark:border-gray-700'}`}>
                                        {msg.text}
                                    </div>
                                    <div className="flex items-center gap-1 mt-1 opacity-40">
                                        <span className="text-[8px] font-black">
                                            {new Date(msg.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                        </span>
                                        {isMe && <CheckCheck className="w-2.5 h-2.5 text-blue-400" />}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef}></div>

                    {!isAtBottom && unreadCount > 0 && (
                        <button 
                            onClick={scrollToBottom}
                            className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-primary text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 animate-bounce z-10"
                        >
                            <ChevronDown className="w-4 h-4" />
                            <span className="text-[10px] font-black">{unreadCount} رسالة جديدة</span>
                        </button>
                    )}
                </div>

                <div className="p-4 border-t dark:border-gray-800 bg-white dark:bg-gray-900">
                    <div className="flex gap-2 items-center bg-gray-100 dark:bg-gray-800 rounded-2xl px-3 py-1 border border-transparent focus-within:border-primary/30 transition-all">
                        <button onClick={handleSendMessage} className="p-2.5 bg-primary text-white rounded-xl shadow-lg shadow-primary/20 active:scale-90 transition-all">
                            <Send className="w-4 h-4 transform rotate-180" />
                        </button>
                        <input 
                            type="text" 
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                            placeholder="اكتب هنا بصوتك أو كيبوردك..." 
                            className="flex-1 bg-transparent p-3 text-right text-[11px] font-bold outline-none dark:text-white" 
                        />
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4 pb-10 flex justify-around items-center z-40 backdrop-blur-[2px]">
         <button 
            onClick={onLeave}
            className="w-14 h-14 bg-red-500/10 text-red-500 rounded-3xl hover:bg-red-500 hover:text-white transition-all flex items-center justify-center border border-red-500/20 shadow-xl active:scale-90"
            title="مغادرة"
         >
            <X className="w-7 h-7" />
         </button>

         <button 
            onClick={() => setIsVideoOff(!isVideoOff)} 
            className={`w-14 h-14 rounded-3xl transition-all flex items-center justify-center border shadow-xl active:scale-90 ${isVideoOff ? 'bg-red-500 text-white border-red-400' : 'bg-white/10 backdrop-blur-xl text-white border-white/10'}`}
         >
            {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
         </button>

         <button 
            onClick={() => setIsMuted(!isMuted)} 
            className={`w-14 h-14 rounded-3xl transition-all flex items-center justify-center border shadow-xl active:scale-90 ${isMuted ? 'bg-red-500 text-white border-red-400' : 'bg-white/10 backdrop-blur-xl text-white border-white/10'}`}
         >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
         </button>

         <button 
            onClick={toggleHandRaise}
            className={`w-14 h-14 rounded-3xl transition-all flex items-center justify-center border shadow-xl active:scale-90 ${isHandRaised ? 'bg-yellow-500 text-black border-yellow-400' : 'bg-white/10 backdrop-blur-xl text-white border-white/10'}`}
         >
            <Hand className={`w-6 h-6 ${isHandRaised ? 'animate-bounce' : 'text-yellow-400'}`} />
         </button>

         <button 
            onClick={() => setShowChat(!showChat)} 
            className={`w-14 h-14 rounded-3xl transition-all flex items-center justify-center border shadow-xl active:scale-90 relative ${showChat ? 'bg-primary text-white border-primary/40' : 'bg-white/10 backdrop-blur-xl text-white border-white/10'}`}
         >
            <MessageCircle className="w-6 h-6" />
            {!showChat && unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-4 h-4 bg-primary text-[8px] font-black rounded-full flex items-center justify-center border-2 border-black animate-pulse">
                    {unreadCount}
                </span>
            )}
         </button>
      </div>

    </div>
  );
};

export default LiveClassPage;
