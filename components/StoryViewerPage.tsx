
import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Heart, ArrowLeft, Send, Volume2, VolumeX, Loader2, 
  Eye, MessageCircle, Trash2, ChevronUp, User, Clock, ShieldCheck
} from 'lucide-react';
import { ref, update, serverTimestamp, push, onValue, remove, get } from 'firebase/database';
import { db } from '../firebase';
import { StoryItem } from '../types';

interface StoryViewerPageProps {
  onBack: () => void;
  onNavigate?: (page: string, data?: any) => void;
  stories: StoryItem[];
  startIndex: number;
  currentUser: any;
}

const StoryViewerPage: React.FC<StoryViewerPageProps> = ({ onBack, onNavigate, stories, startIndex, currentUser }) => {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [hearts, setHearts] = useState<{id: number, left: number}[]>([]);
  const [showViewers, setShowViewers] = useState(false);
  const [viewersList, setViewersList] = useState<any[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const currentStory = stories[currentIndex] as any;
  const myUid = currentUser?.user_id || currentUser?.uid;

  // تسجيل المشاهدة
  useEffect(() => {
    if (currentStory && myUid) {
        update(ref(db), { [`communication/stories/${currentStory.id}/views/${myUid}`]: true });
    }
  }, [currentStory, myUid]);

  // جلب قائمة المشاهدين (لصاحب القصة فقط)
  useEffect(() => {
    if (currentStory && currentStory.uid === myUid) {
        const viewsRef = ref(db, `communication/stories/${currentStory.id}/views`);
        const unsub = onValue(viewsRef, async (snap) => {
            if (snap.exists()) {
                const uids = Object.keys(snap.val());
                const promises = uids.map(async (uid) => {
                    const profileSnap = await get(ref(db, `users/profiles/${uid}`));
                    return profileSnap.exists() ? { uid, ...profileSnap.val() } : { uid, display_name: 'طالب غير معروف' };
                });
                const profiles = await Promise.all(promises);
                setViewersList(profiles);
            } else {
                setViewersList([]);
            }
        });
        return () => unsub();
    }
  }, [currentStory, myUid]);

  const nextStory = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setProgress(0);
      setShowViewers(false);
    } else {
      onBack();
    }
  };

  const prevStory = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setProgress(0);
      setShowViewers(false);
    }
  };

  // دالة الحذف المطورة لمسح الملف من تيليجرام والبيانات من فيربيس
  const handleDeleteStory = async () => {
    if (!currentUser || isDeleting) return;
    if (!confirm('هل تود حذف قصتك نهائياً من المنصة وسحابة تيليجرام؟')) return;

    setIsDeleting(true);
    setIsPaused(true);

    try {
        const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
        const chatId = '1086351274';

        // 1. حذف من تيليجرام إذا وجد معرف الرسالة
        if (currentStory.tgMessageId) {
            try {
                await fetch(`https://api.telegram.org/bot${botToken}/deleteMessage?chat_id=${chatId}&message_id=${currentStory.tgMessageId}`);
                console.log("Deleted from Telegram Cloud");
            } catch (tgErr) {
                console.warn("Telegram deletion failed or message already gone", tgErr);
            }
        }

        // 2. حذف من Firebase
        await remove(ref(db, `communication/stories/${currentStory.id}`));
        
        alert("تم حذف القصة والملف المرفق بنجاح");
        
        // الانتقال للقصة التالية أو العودة
        if (stories.length === 1) onBack();
        else nextStory();
        
    } catch (e) {
        console.error("Delete Story Error:", e);
        alert("حدث خطأ أثناء محاولة الحذف من النظام");
    } finally {
        setIsDeleting(false);
        setIsPaused(false);
    }
  };

  // Timer logic
  useEffect(() => {
    if (isPaused || showViewers || currentStory.type === 'video') return;
    const duration = 5000;
    const intervalTime = 30;
    const step = 100 / (duration / intervalTime);

    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          nextStory();
          return 100;
        }
        return prev + step;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [currentIndex, isPaused, showViewers, currentStory.type]);

  const handleVideoTimeUpdate = () => {
    if (videoRef.current && !isPaused && !showViewers) {
        const d = videoRef.current.duration;
        const c = videoRef.current.currentTime;
        if (d > 0) setProgress((c / d) * 100);
    }
  };

  const addHeart = async () => {
    if (!myUid) return;
    const newHeart = { id: Date.now(), left: Math.random() * 60 + 20 };
    setHearts(prev => [...prev, newHeart]);
    setTimeout(() => setHearts(prev => prev.filter(h => h.id !== newHeart.id)), 2000);
    update(ref(db, `communication/stories/${currentStory.id}/reactions`), { [myUid]: '❤️' });
  };

  const sendReply = async () => {
      if (!replyText.trim() || !currentUser) return;
      const targetUid = currentStory.uid;
      const chatId = [myUid, targetUid].sort().join('_');
      
      try {
          await push(ref(db, `communication/private_chats/${chatId}/messages`), {
              text: `الرد على قصتك: ${replyText}`,
              senderId: myUid,
              senderName: currentUser.display_name || 'مستخدم',
              timestamp: serverTimestamp(),
              type: 'text'
          });
          setReplyText('');
          alert("تم إرسال الرد");
      } catch(e) { console.error(e); }
  };

  const isMyStory = currentStory.uid === myUid;

  return (
    <div className="absolute inset-0 z-[100] bg-black flex flex-col h-full w-full font-sans overflow-hidden select-none">
      
      {/* مؤشرات التقدم العلوية */}
      <div className="absolute top-4 left-2 right-2 flex gap-1.5 z-[110]">
        {stories.map((s, idx) => (
           <div key={s.id} className="h-0.5 bg-white/20 flex-1 rounded-full overflow-hidden">
              <div className="h-full bg-white transition-all ease-linear shadow-[0_0_8px_white]" style={{ width: idx < currentIndex ? '100%' : idx === currentIndex ? `${progress}%` : '0%' }}></div>
           </div>
        ))}
      </div>

      {/* الرأس (Header) */}
      <div className="absolute top-8 left-0 right-0 px-4 flex justify-between items-center z-[110] bg-gradient-to-b from-black/40 to-transparent pb-10">
         <div className="flex items-center gap-3">
            <button onClick={onBack} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/10 active:scale-75 transition-all"><ArrowLeft className="w-5 h-5 text-white" /></button>
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate && onNavigate('public-profile', { user_id: currentStory.uid })}>
               <div className="relative p-0.5 bg-gradient-to-tr from-primary to-secondary rounded-full">
                  <img src={currentStory.userAvatar} className="w-10 h-10 rounded-full border-2 border-black object-cover" alt="User" />
               </div>
               <div className="text-left">
                  <p className="text-white text-sm font-black leading-none flex items-center gap-1">
                    {currentStory.userName}
                    <ShieldCheck className="w-3 h-3 text-blue-400 fill-blue-50/20" />
                  </p>
                  <p className="text-white/60 text-[9px] font-bold mt-1 uppercase tracking-wider">{new Date(currentStory.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</p>
               </div>
            </div>
         </div>
         <div className="flex items-center gap-2">
            {isMyStory && (
                <button 
                    onClick={handleDeleteStory} 
                    disabled={isDeleting}
                    className="w-10 h-10 bg-red-500/20 text-red-500 rounded-full backdrop-blur-md border border-red-500/20 flex items-center justify-center active:scale-90 transition-all"
                >
                    {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                </button>
            )}
            <button onClick={onBack} className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white backdrop-blur-md border border-white/10"><X className="w-5 h-5" /></button>
         </div>
      </div>

      {/* المحتوى الرئيسي */}
      <div className="absolute inset-0 z-0 flex items-center justify-center bg-black">
         {/* خلفية مموهة للجمالية */}
         <div className="absolute inset-0 z-0 opacity-40 blur-[100px] scale-150">
             <img src={currentStory.content} className="w-full h-full object-cover" />
         </div>

         {isBuffering && <div className="absolute z-20"><Loader2 className="w-12 h-12 text-white animate-spin opacity-30" /></div>}
         
         {currentStory.type === 'text' && (
            <div className="w-full h-full flex items-center justify-center p-10 text-center relative z-10" style={{ backgroundColor: currentStory.background || '#111' }}>
               <h1 className="text-white text-4xl font-black leading-tight drop-shadow-2xl" style={{ color: currentStory.textColor || '#fff' }}>{currentStory.content}</h1>
            </div>
         )}

         {currentStory.type === 'image' && (
            <img src={currentStory.content} className="w-full h-full object-contain relative z-10 animate-fade-in" alt="Story" onLoad={() => setIsBuffering(false)} />
         )}

         {currentStory.type === 'video' && (
            <video ref={videoRef} src={currentStory.content} className="w-full h-full object-contain relative z-10" playsInline autoPlay muted={isMuted} onTimeUpdate={handleVideoTimeUpdate} onEnded={nextStory} onWaiting={() => setIsBuffering(true)} onPlaying={() => setIsBuffering(false)} />
         )}
      </div>

      {/* مناطق اللمس للتنقل */}
      <div className="absolute inset-0 z-20 flex">
         <div className="w-1/4 h-full" onClick={prevStory}></div>
         <div className="w-1/2 h-full" onMouseDown={() => setIsPaused(true)} onMouseUp={() => setIsPaused(false)} onTouchStart={() => setIsPaused(true)} onTouchEnd={() => setIsPaused(false)}></div>
         <div className="w-1/4 h-full" onClick={nextStory}></div>
      </div>

      {/* قلوب متحركة */}
      <div className="absolute bottom-32 right-6 w-20 h-96 pointer-events-none z-40 flex flex-col justify-end items-end">
         {hearts.map(h => (
            <div key={h.id} className="absolute text-red-500 animate-float-up" style={{ right: `${h.left}px` }}>
               <Heart className="w-12 h-12 fill-current drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]" />
            </div>
         ))}
      </div>

      {/* التذييل (Footer) */}
      <div className="absolute bottom-0 left-0 right-0 p-4 pb-12 flex flex-col items-center gap-4 z-50 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
        
        {/* سحب للأعلى لرؤية المشاهدين (لصاحب القصة) */}
        {isMyStory && !showViewers && (
            <button 
                onClick={() => setShowViewers(true)}
                className="flex flex-col items-center gap-1 animate-bounce opacity-80 mb-2"
            >
                <ChevronUp className="w-5 h-5 text-white" />
                <div className="flex items-center gap-2 bg-white/20 px-4 py-1.5 rounded-full backdrop-blur-md border border-white/10">
                    <Eye className="w-3.5 h-3.5 text-white" />
                    <span className="text-[10px] font-black text-white">{viewersList.length} مشاهدة</span>
                </div>
            </button>
        )}

        {!isMyStory && (
            <div className="flex items-center gap-3 w-full animate-slide-up">
                <div className="flex-1 relative">
                    <input 
                      type="text" 
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      placeholder="رد على القصة..." 
                      className="w-full bg-white/10 border border-white/20 h-14 rounded-[1.8rem] px-6 text-white placeholder:text-white/40 focus:bg-white/20 transition-all font-bold text-sm outline-none backdrop-blur-md"
                      onFocus={() => setIsPaused(true)}
                      onBlur={() => setIsPaused(false)}
                    />
                </div>
                <button onClick={addHeart} className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-red-500 border border-white/20 backdrop-blur-md active:scale-75 transition-all group">
                    <Heart className="w-7 h-7 fill-current group-active:scale-150 transition-transform" />
                </button>
                <button onClick={sendReply} disabled={!replyText.trim()} className="w-14 h-14 bg-primary text-white rounded-2xl flex items-center justify-center shadow-xl shadow-primary/20 active:scale-75 transition-all disabled:opacity-50">
                    <Send className="w-6 h-6 rotate-180" />
                </button>
            </div>
        )}
      </div>

      {/* لوحة المشاهدين (Viewers Bottom Sheet) */}
      {showViewers && (
          <div className="absolute inset-0 z-[120] flex flex-col justify-end animate-fade-in">
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowViewers(false)}></div>
              <div className="relative bg-white dark:bg-gray-900 rounded-t-[3rem] h-[60vh] flex flex-col p-6 animate-slide-up shadow-[0_-20px_50px_rgba(0,0,0,0.5)] border-t border-white/10">
                  <div className="w-12 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full mx-auto mb-6 shrink-0"></div>
                  <div className="flex justify-between items-center mb-6 px-2 shrink-0">
                      <h3 className="text-xl font-black text-gray-800 dark:text-white flex items-center gap-3">
                        المشاهدات
                        <span className="bg-primary/10 text-primary px-3 py-0.5 rounded-full text-xs">{viewersList.length}</span>
                      </h3>
                      <button onClick={() => setShowViewers(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400"><X className="w-5 h-5" /></button>
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 px-2">
                      {viewersList.map(viewer => (
                          <div key={viewer.uid} className="flex items-center justify-between group">
                              <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate && onNavigate('public-profile', { user_id: viewer.uid })}>
                                  <img src={viewer.user_photo} className="w-12 h-12 rounded-2xl object-cover border-2 border-gray-50 shadow-sm" />
                                  <div className="text-right">
                                      <h4 className="text-sm font-black text-gray-800 dark:text-white">{viewer.display_name}</h4>
                                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">@{viewer.username}</p>
                                  </div>
                              </div>
                              <div className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400">
                                  <Clock className="w-4 h-4" />
                              </div>
                          </div>
                      ))}
                      {viewersList.length === 0 && (
                          <div className="h-full flex flex-col items-center justify-center text-gray-300 opacity-50">
                              <Eye className="w-20 h-20 mb-4" />
                              <p className="font-black text-sm uppercase tracking-widest">لا توجد مشاهدات حتى الآن</p>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      <style>{`
        @keyframes float-up { 
          0% { transform: translateY(0) scale(0.5) rotate(0deg); opacity: 0; } 
          20% { opacity: 1; transform: translateY(-50px) scale(1.2) rotate(15deg); } 
          100% { transform: translateY(-400px) scale(1.5) rotate(-15deg); opacity: 0; } 
        }
        .animate-float-up { animation: float-up 2.5s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default StoryViewerPage;
