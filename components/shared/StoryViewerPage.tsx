import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Heart, ArrowLeft, Send, Volume2, VolumeX, Loader2, 
  Eye, MessageCircle, Trash2, ChevronUp, User, Clock, ShieldCheck,
  CheckCircle2, HelpCircle, BarChart3, Star, Zap
} from 'lucide-react';
import { ref, update, serverTimestamp, push, onValue, remove, get, runTransaction, set } from 'firebase/database';
import { db } from '../../firebase';
import { StoryItem } from '../../types';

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
  
  // Interactive States
  const [userAnswer, setUserAnswer] = useState<number | null>(null);
  const [pollVote, setPollVote] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const currentStory = stories[currentIndex] as any;
  const myUid = currentUser?.user_id || currentUser?.uid;

  // Reset interactive states when story changes
  useEffect(() => {
    setUserAnswer(null);
    setPollVote(null);
    setShowConfetti(false);
    
    // Check if user already answered this story
    if (myUid && currentStory?.type !== 'media') {
        get(ref(db, `comm/engagement/story_answers/${currentStory.id}/${myUid}`)).then(snap => {
            if (snap.exists()) {
                const data = snap.val();
                if (currentStory.type === 'quiz') setUserAnswer(data.answer);
                if (currentStory.type === 'poll') setPollVote(data.vote);
            }
        });
    }
  }, [currentIndex, myUid, currentStory?.id, currentStory?.type]);

  // تسجيل المشاهدة
  useEffect(() => {
    if (currentStory && myUid) {
        update(ref(db), { [`comm/engagement/stories/${currentStory.id}/views/${myUid}`]: true });
    }
  }, [currentStory?.id, myUid]);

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

  // Timer logic
  useEffect(() => {
    // Stop timer for interactive content (Quiz/Poll) or if paused/video
    const isInteractive = currentStory.type === 'quiz' || currentStory.type === 'poll';
    
    if (isPaused || showViewers || currentStory.type === 'video' || isInteractive) return;
    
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

  const handleQuizAnswer = async (idx: number) => {
      if (userAnswer !== null || !myUid) return;
      setUserAnswer(idx);
      
      const isCorrect = idx === currentStory.quizData?.correctIndex;
      
      // Save Answer
      await set(ref(db, `comm/engagement/story_answers/${currentStory.id}/${myUid}`), {
          answer: idx,
          isCorrect,
          timestamp: serverTimestamp()
      });

      if (isCorrect) {
          setShowConfetti(true);
          // Reward Points
          const userRef = ref(db, `sys/users/profiles/${myUid}/point_user`);
          runTransaction(userRef, (current) => (parseInt(current || "0") + 20).toString());
      }
  };

  const handlePollVote = async (idx: number) => {
      if (pollVote !== null || !myUid) return;
      setPollVote(idx);
      
      // Save Vote
      await set(ref(db, `comm/engagement/story_answers/${currentStory.id}/${myUid}`), {
          vote: idx,
          timestamp: serverTimestamp()
      });

      // Increment Poll Count
      const pollRef = ref(db, `comm/engagement/stories/${currentStory.id}/pollData/options/${idx}/votes`);
      runTransaction(pollRef, (current) => (current || 0) + 1);
      };

      const addHeart = async () => {
      if (!myUid) return;
      const newHeart = { id: Date.now(), left: Math.random() * 60 + 20 };
      setHearts(prev => [...prev, newHeart]);
      setTimeout(() => setHearts(prev => prev.filter(h => h.id !== newHeart.id)), 2000);
      update(ref(db, `comm/engagement/stories/${currentStory.id}/reactions`), { [myUid]: '❤️' });
      };
  return (
    <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center font-sans overflow-hidden select-none">
      
      <div className="relative w-full h-full max-w-[500px] bg-black shadow-2xl flex flex-col overflow-hidden sm:h-[90vh] sm:rounded-[2.5rem] sm:border sm:border-white/10">
        
        {/* Top Progress Bars */}
        <div className="absolute top-4 left-2 right-2 flex gap-1.5 z-[110]">
          {stories.map((s, idx) => (
            <div key={s.id} className="h-0.5 bg-white/20 flex-1 rounded-full overflow-hidden">
                <div className="h-full bg-white transition-all ease-linear shadow-[0_0_8px_white]" style={{ width: idx < currentIndex ? '100%' : idx === currentIndex ? `${progress}%` : '0%' }}></div>
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-8 left-0 right-0 px-4 flex justify-between items-center z-[110] bg-gradient-to-b from-black/40 to-transparent pb-10">
          <div className="flex items-center gap-3">
              <button onClick={onBack} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/10 active:scale-75 transition-all"><ArrowLeft className="w-5 h-5 text-white" /></button>
              <div className="text-left">
                  <p className="text-white text-sm font-black flex items-center gap-1">{currentStory.userName} <ShieldCheck className="w-3 h-3 text-blue-400" /></p>
                  <p className="text-white/60 text-[9px] font-bold mt-1 uppercase">Story • {currentStory.type}</p>
              </div>
          </div>
          <button onClick={onBack} className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white backdrop-blur-md border border-white/10"><X className="w-5 h-5" /></button>
        </div>

        {/* Main Content (Media) */}
        <div className="absolute inset-0 z-0 flex items-center justify-center bg-black">
          <div className="absolute inset-0 z-0 opacity-40 blur-[100px] scale-150">
              <img src={currentStory.content} className="w-full h-full object-cover" />
          </div>

          {(currentStory.type === 'image' || (currentStory.mediaType === 'image' && currentStory.content.startsWith('http'))) && (
              <img src={currentStory.content} className="w-full h-full object-contain relative z-10 animate-fade-in" alt="Story" />
          )}
          
          {(currentStory.type === 'video' || (currentStory.mediaType === 'video' && currentStory.content.startsWith('http'))) && (
              <video ref={videoRef} src={currentStory.content} className="w-full h-full object-contain relative z-10" playsInline autoPlay muted={isMuted} onEnded={nextStory} />
          )}
        </div>

        {/* Navigation Touch Zones */}
        <div className="absolute inset-0 z-20 flex pointer-events-none">
          <div className="w-1/4 h-full pointer-events-auto" onClick={prevStory}></div>
          <div className="w-1/2 h-full pointer-events-auto" onMouseDown={() => setIsPaused(true)} onMouseUp={() => setIsPaused(false)} onTouchStart={() => setIsPaused(true)} onTouchEnd={() => setIsPaused(false)}></div>
          <div className="w-1/4 h-full pointer-events-auto" onClick={nextStory}></div>
        </div>

        {/* INTERACTIVE LAYER: QUIZ/POLL (Above navigation zones) */}
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          {currentStory.type === 'quiz' && currentStory.quizData && (
              <div className="w-full px-8 flex flex-col gap-6 animate-scale-in pointer-events-auto">
                  <div className="bg-white/10 backdrop-blur-xl p-6 rounded-[2.5rem] border border-white/20 shadow-2xl text-center">
                      <div className="w-12 h-12 bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary/30">
                          <HelpCircle className="w-6 h-6 text-primary" />
                      </div>
                      <h2 className="text-xl font-black text-white leading-tight">{currentStory.quizData.question}</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-3">
                      {currentStory.quizData.options.map((opt: string, idx: number) => {
                          const isCorrect = idx === currentStory.quizData.correctIndex;
                          const isSelected = userAnswer === idx;
                          const showResult = userAnswer !== null;
                          
                          return (
                              <button 
                                  key={idx}
                                  onClick={(e) => { e.stopPropagation(); handleQuizAnswer(idx); }}
                                  disabled={showResult}
                                  className={`w-full p-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-between border-2 ${
                                      showResult 
                                          ? isCorrect ? 'bg-green-500 border-green-400 text-white' : isSelected ? 'bg-red-500 border-red-400 text-white' : 'bg-white/10 border-white/5 text-white/40'
                                          : 'bg-white/10 border-white/10 text-white hover:bg-white/20'
                                  }`}
                              >
                                  <span className="flex-1 text-right">{opt}</span>
                                  {showResult && isCorrect && <CheckCircle2 className="w-5 h-5 ml-2" />}
                              </button>
                          );
                      })}
                  </div>
                  {userAnswer !== null && (
                      <p className="text-center text-[10px] font-black uppercase tracking-widest text-white/40 animate-pulse">
                          {userAnswer === currentStory.quizData.correctIndex ? 'Excellent! +20 Points' : 'Good luck next time!'}
                      </p>
                  )}
              </div>
          )}

          {currentStory.type === 'poll' && currentStory.pollData && (
              <div className="w-full px-8 flex flex-col gap-6 animate-scale-in pointer-events-auto">
                  <div className="bg-white/10 backdrop-blur-xl p-6 rounded-[2.5rem] border border-white/20 shadow-2xl text-center">
                      <div className="w-12 h-12 bg-secondary/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-secondary/30">
                          <BarChart3 className="w-6 h-6 text-secondary" />
                      </div>
                      <h2 className="text-xl font-black text-white leading-tight">{currentStory.pollData.question}</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-3">
                      {currentStory.pollData.options.map((opt: any, idx: number) => {
                          const isSelected = pollVote === idx;
                          const showResult = pollVote !== null;
                          const totalVotes = currentStory.pollData.options.reduce((sum: number, o: any) => sum + (o.votes || 0), 0);
                          const pct = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0;

                          return (
                              <button 
                                  key={idx}
                                  onClick={(e) => { e.stopPropagation(); handlePollVote(idx); }}
                                  disabled={showResult}
                                  className={`w-full relative h-14 rounded-2xl font-bold text-sm transition-all overflow-hidden border-2 ${
                                      isSelected ? 'border-secondary bg-secondary/20' : 'border-white/10 bg-white/10'
                                  }`}
                              >
                                  {showResult && <div className="absolute inset-0 bg-secondary/30 transition-all duration-1000 ease-out" style={{ width: `${pct}%`, right: 0 }}></div>}
                                  <div className="absolute inset-0 px-4 flex items-center justify-between text-white z-10">
                                      {showResult && <span className="text-xs font-black">{pct}%</span>}
                                      <span className="flex-1 text-right">{opt.label}</span>
                                  </div>
                              </button>
                          );
                      })}
                  </div>
              </div>
          )}
        </div>

        {/* Floating Hearts */}
        <div className="absolute bottom-32 right-6 w-20 h-96 pointer-events-none z-40 flex flex-col justify-end items-end">
          {hearts.map(h => <div key={h.id} className="absolute text-red-500 animate-float-up" style={{ right: `${h.left}px` }}><Heart className="w-12 h-12 fill-current" /></div>)}
        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 pb-12 flex items-center gap-3 z-50 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex-1 relative">
                <input 
                  type="text" value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="رد على القصة..." 
                  className="w-full bg-white/10 border border-white/20 h-14 rounded-[1.8rem] px-6 text-white placeholder:text-white/40 font-bold text-sm outline-none backdrop-blur-md"
                  onFocus={() => setIsPaused(true)} onBlur={() => setIsPaused(false)}
                />
            </div>
            <button onClick={addHeart} className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-red-500 border border-white/20 backdrop-blur-md active:scale-150 transition-all"><Heart className="w-7 h-7 fill-current" /></button>
            <button onClick={nextStory} className="w-14 h-14 bg-primary text-white rounded-2xl flex items-center justify-center shadow-xl active:scale-75 transition-all"><Zap className="w-6 h-6" /></button>
        </div>

      </div>

      {showConfetti && (
          <div className="absolute inset-0 z-[150] pointer-events-none flex items-center justify-center">
              <div className="animate-ping"><Star className="w-32 h-32 text-yellow-400 fill-current" /></div>
          </div>
      )}

      <style>{`
        @keyframes float-up { 0% { transform: translateY(0) scale(0.5); opacity: 0; } 20% { opacity: 1; transform: translateY(-50px) scale(1.2); } 100% { transform: translateY(-400px) scale(1.5); opacity: 0; } }
        .animate-float-up { animation: float-up 2.5s ease-out forwards; }
        @keyframes scale-in { 0% { transform: scale(0.8); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        .animate-scale-in { animation: scale-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
      `}</style>
    </div>
  );
};

export default StoryViewerPage;
