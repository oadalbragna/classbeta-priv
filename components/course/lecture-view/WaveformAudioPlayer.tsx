import React, { useState, useRef } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface WaveformAudioPlayerProps {
  src: string;
  onPlay?: () => void;
  onTimeUpdate?: (time: number) => void;
}

export const WaveformAudioPlayer: React.FC<WaveformAudioPlayerProps> = ({ src, onPlay, onTimeUpdate }) => {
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
                        if (onPlay) onPlay();
                    })
                    .catch(e => console.error("Audio play error:", e));
            } else {
                audio.pause();
                setIsPlaying(false);
            }
        }
    };

    const handleTimeUpdate = () => {
        const audio = audioRef.current;
        if (!audio) return;
        setProgress((audio.currentTime / audio.duration) * 100);
        if (onTimeUpdate) onTimeUpdate(audio.currentTime);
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
                onTimeUpdate={handleTimeUpdate} 
                onEnded={() => setIsPlaying(false)} 
            />
            <div className="flex items-center gap-2 px-1">
                <button onClick={togglePlay} className="w-10 h-10 bg-primary text-white rounded-2xl flex items-center justify-center shrink-0 active:scale-90 transition-all">
                    {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current mr-0.5" />}
                </button>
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
