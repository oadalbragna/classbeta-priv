import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Check, 
  Settings, ArrowRight, MoreVertical, Flag, Heart, Smile, Star, Zap
} from 'lucide-react';

interface LectureVideoPlayerProps {
  src: string;
  title: string;
  onBack: () => void;
  onReport: () => void;
  onComplete: () => void;
  onTimeUpdate?: (time: number) => void;
}

export const LectureVideoPlayer = forwardRef<any, LectureVideoPlayerProps>(({
  src, title, onBack, onReport, onComplete, onTimeUpdate
}, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  useImperativeHandle(ref, () => ({
    seekTo: (time: number) => {
        if (videoRef.current) {
            videoRef.current.currentTime = time;
            videoRef.current.play();
        }
    },
    getCurrentTime: () => videoRef.current?.currentTime || 0
  }));

  // Live Reactions State
  const [reactions, setReactions] = useState<{id: number, emoji: React.ReactNode, left: number}[]>([]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => {
        setCurrentTime(video.currentTime);
        if (onTimeUpdate) onTimeUpdate(video.currentTime);
    };
    const updateDuration = () => setDuration(video.duration);
    const onEnded = () => { setIsPlaying(false); onComplete(); };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateDuration);
    video.addEventListener('ended', onEnded);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);

    return () => {
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateDuration);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, [onComplete, onTimeUpdate]);

  const togglePlay = () => {
    if (videoRef.current?.paused) videoRef.current.play();
    else videoRef.current?.pause();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
    else document.exitFullscreen();
  };

  const addReaction = (emoji: React.ReactNode) => {
      const id = Date.now();
      const left = Math.random() * 80 + 10;
      setReactions(prev => [...prev, { id, emoji, left }]);
      setTimeout(() => setReactions(prev => prev.filter(r => r.id !== id)), 2000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div ref={containerRef} className={`relative w-full bg-black group shrink-0 shadow-xl overflow-hidden ${isFullscreen ? 'h-full flex items-center justify-center' : 'aspect-video rounded-b-[2rem]'}`}>
        <video ref={videoRef} src={src} className="w-full h-full object-contain" onClick={togglePlay} playsInline />
        
        <div className="absolute inset-0 pointer-events-none z-20">
            {reactions.map(r => (
                <div key={r.id} className="absolute bottom-0 animate-float-up opacity-0" style={{ left: `${r.left}%` }}>
                    {r.emoji}
                </div>
            ))}
        </div>

        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-30">
           <button onClick={onBack} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20"><ArrowRight className="w-5 h-5 rotate-180" /></button>
           <div className="relative">
              <button onClick={() => setShowMenu(!showMenu)} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20"><MoreVertical className="w-5 h-5" /></button>
              {showMenu && (
                 <div className="absolute top-10 right-0 bg-white dark:bg-gray-800 rounded-xl shadow-xl w-40 overflow-hidden text-black dark:text-white border dark:border-gray-700 animate-scale-in">
                    <button onClick={onReport} className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Flag className="w-4 h-4" /><span>إبلاغ</span></button>
                 </div>
              )}
           </div>
        </div>

        <div className="absolute bottom-16 right-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
            <button onClick={() => addReaction(<Heart className="w-6 h-6 text-red-500 fill-current" />)} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:scale-125 transition-transform"><Heart className="w-5 h-5" /></button>
            <button onClick={() => addReaction(<Smile className="w-6 h-6 text-yellow-400 fill-current" />)} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:scale-125 transition-transform"><Smile className="w-5 h-5" /></button>
            <button onClick={() => addReaction(<Zap className="w-6 h-6 text-blue-400 fill-current" />)} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:scale-125 transition-transform"><Zap className="w-5 h-5" /></button>
        </div>

        {!isPlaying && (
          <button onClick={togglePlay} className="absolute inset-0 flex items-center justify-center z-10">
            <div className="w-16 h-16 bg-primary/80 backdrop-blur-md text-white rounded-full flex items-center justify-center shadow-2xl scale-110 hover:scale-125 transition-transform"><Play className="w-8 h-8 fill-current ml-1" /></div>
          </button>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity z-30">
           <input type="range" min={0} max={duration || 100} value={currentTime} onChange={e => { if(videoRef.current) videoRef.current.currentTime = Number(e.target.value); }} className="w-full h-1 bg-gray-600 rounded-full appearance-none cursor-pointer accent-primary" />
           <div className="flex justify-between items-center text-white">
              <div className="flex items-center gap-4">
                 <button onClick={togglePlay}>{isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}</button>
                 <button onClick={() => { setIsMuted(!isMuted); if(videoRef.current) videoRef.current.muted = !isMuted; }}>{isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}</button>
                 <span className="text-[10px] font-mono opacity-80" dir="ltr">{formatTime(currentTime)} / {formatTime(duration)}</span>
              </div>
              <div className="flex items-center gap-4">
                 <div className="relative">
                    <button onClick={() => setShowSettings(!showSettings)} className="text-[10px] font-black bg-white/20 px-2 py-1 rounded-lg hover:bg-white/30">{speed}x</button>
                    {showSettings && (
                      <div className="absolute bottom-8 right-0 bg-black/90 backdrop-blur-xl rounded-xl overflow-hidden w-24 border border-white/10 shadow-2xl">
                         {[0.5, 1.0, 1.5, 2.0].map(s => (
                           <button key={s} onClick={() => { setSpeed(s); if(videoRef.current) videoRef.current.playbackRate = s; setShowSettings(false); }} className={`w-full py-2 text-[10px] font-bold hover:bg-white/10 flex justify-between px-3 ${speed === s ? 'text-primary' : 'text-white'}`}><span>{s}x</span>{speed === s && <Check className="w-3 h-3" />}</button>
                         ))}
                      </div>
                    )}
                 </div>
                 <button onClick={toggleFullscreen}>{isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}</button>
              </div>
           </div>
        </div>
    </div>
  );
});
