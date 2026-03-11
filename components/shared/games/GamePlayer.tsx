import React, { useState, useEffect, useCallback } from 'react';
import { 
  X, Check, ChevronUp, Move, Sparkles, Smile, Trophy, Star, Image as ImageIcon, Loader2, CheckCircle2, 
  ArrowRight, ArrowLeft, Link2, Grid, Type, AlertCircle
} from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';

interface GamePlayerProps {
  game: any;
  series: any;
  uid: string;
  onComplete: (score: number) => void;
  onBack: () => void;
}

const GamePlayer: React.FC<GamePlayerProps> = ({ game, series, uid, onComplete, onBack }) => {
    const { dir } = useTheme();
    
    // Data Preparation
    const challenges = React.useMemo(() => 
        series.challenges ? Object.values(series.challenges).sort((a: any, b: any) => (a.order || 0) - (b.order || 0)) : [], 
    [series]);

    // Game State
    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0); // التحفيز: سلسلة الإجابات الصحيحة
    
    // Inputs State
    const [userInput, setUserInput] = useState('');
    const [userOrder, setUserOrder] = useState<any[]>([]);
    const [userPairs, setUserPairs] = useState<Record<string, string>>({}); // {leftId: rightId}
    const [selectedPair, setSelectedPair] = useState<{ side: 'left' | 'right', id: string } | null>(null);
    
    // Feedback State
    const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
    const [showStars, setShowStars] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [isLoadingImage, setIsLoadingImage] = useState(true);

    const currentChallenge = challenges[currentIndex] as any;

    // Reset State on Question Change
    useEffect(() => {
        if (currentChallenge?.type === 'ordering' || currentChallenge?.type === 'letter_ordering') {
            const items = currentChallenge.type === 'letter_ordering' 
                ? currentChallenge.correctAnswer.split('') 
                : (Array.isArray(currentChallenge.correctAnswer) ? currentChallenge.correctAnswer : []);
            // Shuffle properly
            setUserOrder([...items].sort(() => Math.random() - 0.5));
        }
        setUserInput('');
        setUserPairs({});
        setSelectedPair(null);
        setFeedback('none');
        setShowStars(false);
    }, [currentIndex, currentChallenge]);

    // Answer Verification Logic
    const handleAnswer = useCallback((answer: any) => {
        let isCorrect = false;

        // Normalization Helper
        const normalize = (val: any) => String(val).trim().toLowerCase();

        if (currentChallenge.type === 'multiple_choice' || currentChallenge.type === 'image_match') {
            const opts = currentChallenge.options || [];
            const selectedOpt = opts.find((o: any) => {
                const ansVal = typeof answer === 'object' ? (answer.id || answer.text || answer.image) : answer;
                const optVal = typeof o === 'object' ? (o.id || o.text || o.image) : o;
                return ansVal === optVal;
            });
            if (selectedOpt && (selectedOpt.isCorrect || currentChallenge.correctAnswer === selectedOpt.id)) isCorrect = true;
            else if (typeof answer === 'number' && currentChallenge.correctAnswer === answer) isCorrect = true;
        } 
        else if (currentChallenge.type === 'ordering') {
            isCorrect = JSON.stringify(answer.map((i:any)=>typeof i === 'object' ? i.text : i)) === JSON.stringify(currentChallenge.correctAnswer.map((i:any)=>typeof i === 'object' ? i.text : i));
        }
        else if (currentChallenge.type === 'letter_ordering') {
            isCorrect = answer.join('') === currentChallenge.correctAnswer;
        }
        else if (currentChallenge.type === 'pair_matching') {
            // Check if all pairs are correctly matched
            const pairs = currentChallenge.pairs || [];
            isCorrect = pairs.every((p: any) => answer[p.id] === p.id);
        }
        else if (currentChallenge.type === 'true_false') {
            isCorrect = answer === currentChallenge.correctAnswer;
        }
        else if (currentChallenge.type === 'complete_word') {
             const target = currentChallenge.wordData?.full || currentChallenge.correctAnswer;
             isCorrect = normalize(answer) === normalize(target);
        }
        else {
            isCorrect = normalize(answer) === normalize(currentChallenge.correctAnswer);
        }

        if (isCorrect) {
            const points = 10 + (streak * 2); // Bonus points for streak
            setScore(s => s + points);
            setStreak(s => s + 1);
            setFeedback('correct');
            setShowStars(true);
            
            // Audio Feedback (Optional - browser policy might block)
            // const audio = new Audio('/sounds/correct.mp3'); audio.play().catch(()=>{});

            setTimeout(() => setShowStars(false), 2000);
        } else {
            setStreak(0);
            setFeedback('wrong');
        }

        // Delay for transition
        setTimeout(() => {
            setFeedback('none');
            if (currentIndex < challenges.length - 1) {
                setCurrentIndex(i => i + 1);
            } else {
                setIsFinished(true);
            }
        }, 1500);
    }, [currentChallenge, streak, challenges.length, currentIndex]);

    const toggleOrderItem = (idx: number) => {
        if (idx > 0) {
            const newOrder = [...userOrder];
            // Swap
            [newOrder[idx], newOrder[idx - 1]] = [newOrder[idx - 1], newOrder[idx]];
            setUserOrder(newOrder);
        }
    };

    // --- Renderers ---

    const renderCompleteWord = () => {
        const wordData = currentChallenge.wordData;
        if (!wordData) return null;
        const chars = wordData.full.split('');
        const missing = wordData.missingIndices || [];
        
        return (
            <div className="flex flex-col items-center gap-8 w-full animate-fade-in">
                <div className="flex gap-2 justify-center flex-wrap" dir="ltr">
                    {chars.map((char: string, i: number) => (
                        <div key={i} className={`w-12 h-16 rounded-2xl flex items-center justify-center text-3xl font-black shadow-lg transition-all ${missing.includes(i) ? 'bg-white/10 text-transparent border-2 border-white/30 border-dashed animate-pulse' : 'bg-white text-gray-900'}`}>
                            {missing.includes(i) ? '?' : char}
                        </div>
                    ))}
                </div>
                <div className="w-full max-w-xs">
                    <input 
                        type="text" 
                        value={userInput}
                        onChange={(e) => {
                            setUserInput(e.target.value);
                            if(e.target.value === wordData.full) handleAnswer(wordData.full);
                        }}
                        className="w-full p-5 bg-white/10 border-2 border-white/20 rounded-3xl text-center text-2xl font-black text-white outline-none focus:border-white transition-all placeholder-white/30"
                        placeholder="اكتب الكلمة هنا"
                        autoFocus
                    />
                </div>
            </div>
        );
    }

    const renderLetterOrdering = () => {
        const toggleLetter = (idx: number) => {
            const newOrder = [...userOrder];
            if (idx > 0) [newOrder[idx], newOrder[idx-1]] = [newOrder[idx-1], newOrder[idx]];
            setUserOrder(newOrder);
        };

        return (
            <div className="flex flex-col items-center gap-10 w-full animate-fade-in">
                <div className="flex gap-3 justify-center flex-wrap">
                    {userOrder.map((char, i) => (
                        <button 
                            key={i} 
                            onClick={() => toggleLetter(i)}
                            className="w-14 h-16 bg-white rounded-2xl flex items-center justify-center text-3xl font-black text-blue-900 shadow-xl border-b-4 border-gray-200 active:scale-90 active:border-b-0 transition-all"
                        >
                            {char}
                        </button>
                    ))}
                </div>
                <button 
                    onClick={() => handleAnswer(userOrder)}
                    className="w-full max-w-xs py-5 bg-blue-600 text-white rounded-[2.5rem] font-black text-lg shadow-xl flex items-center justify-center gap-2 active:scale-95"
                >
                    <Check className="w-6 h-6" /> تأكيد الترتيب
                </button>
            </div>
        );
    }

    const renderPairMatching = () => {
        const pairs = currentChallenge.pairs || [];
        const leftSide = pairs.map((p: any) => ({ id: p.id, ...p.left }));
        const rightSide = [...pairs].map((p: any) => ({ id: p.id, ...p.right })).sort(() => Math.random() - 0.5);

        const onSelect = (side: 'left' | 'right', id: string) => {
            if (!selectedPair) {
                setSelectedPair({ side, id });
            } else if (selectedPair.side !== side) {
                // Match attempted
                const newPairs = { ...userPairs };
                if (side === 'right') newPairs[selectedPair.id] = id;
                else newPairs[id] = selectedPair.id;
                
                setUserPairs(newPairs);
                setSelectedPair(null);

                // Auto-submit if all matched
                if (Object.keys(newPairs).length === pairs.length) {
                    setTimeout(() => handleAnswer(newPairs), 500);
                }
            } else {
                setSelectedPair({ side, id });
            }
        };

        return (
            <div className="grid grid-cols-2 gap-8 w-full animate-fade-in">
                <div className="space-y-4">
                    {leftSide.map((item: any) => (
                        <button 
                            key={item.id}
                            onClick={() => onSelect('left', item.id)}
                            className={`w-full p-4 rounded-3xl border-2 transition-all flex flex-col items-center gap-2 ${userPairs[item.id] ? 'bg-green-500 border-green-500 text-white opacity-50' : selectedPair?.id === item.id && selectedPair.side === 'left' ? 'bg-blue-600 border-blue-600 text-white scale-105 shadow-lg' : 'bg-white border-gray-100 text-blue-900 shadow-sm'}`}
                            disabled={!!userPairs[item.id]}
                        >
                            {item.image && <img src={item.image} className="w-full h-20 object-cover rounded-xl" />}
                            {item.text && <span className="text-xs font-black">{item.text}</span>}
                        </button>
                    ))}
                </div>
                <div className="space-y-4">
                    {rightSide.map((item: any) => {
                        const isMatched = Object.values(userPairs).includes(item.id);
                        return (
                            <button 
                                key={item.id}
                                onClick={() => onSelect('right', item.id)}
                                className={`w-full p-4 rounded-3xl border-2 transition-all flex flex-col items-center gap-2 ${isMatched ? 'bg-green-500 border-green-500 text-white opacity-50' : selectedPair?.id === item.id && selectedPair.side === 'right' ? 'bg-blue-600 border-blue-600 text-white scale-105 shadow-lg' : 'bg-white border-gray-100 text-blue-900 shadow-sm'}`}
                                disabled={isMatched}
                            >
                                {item.image && <img src={item.image} className="w-full h-20 object-cover rounded-xl" />}
                                {item.text && <span className="text-xs font-black">{item.text}</span>}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (isFinished) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-green-400 to-blue-500 flex flex-col items-center justify-center p-8 text-white animate-fade-in relative overflow-hidden">
                <div className="absolute inset-0 z-0">
                    {[...Array(20)].map((_,i)=>(
                        <Star key={i} className="absolute text-yellow-300/20 animate-pulse" style={{ top: `${Math.random()*100}%`, left: `${Math.random()*100}%`, transform: `scale(${Math.random()+0.5})` }} />
                    ))}
                </div>
                <div className="relative z-10 text-center">
                    <Trophy className="w-32 h-32 mb-6 mx-auto animate-bounce text-yellow-300 drop-shadow-[0_0_20px_rgba(253,224,71,0.5)]" />
                    <h2 className="text-4xl font-black mb-2">رائع جداً! 🌟</h2>
                    <p className="text-lg opacity-80 mb-10">لقد تجاوزت التحدي ببراعة</p>
                    <div className="bg-white/20 backdrop-blur-xl rounded-[3.5rem] p-10 w-full max-w-sm mx-auto text-center mb-12 border border-white/30 shadow-2xl">
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60">النقاط المكتسبة</span>
                        <h3 className="text-6xl font-black mt-3 flex items-center justify-center gap-3">+{score} <Sparkles className="w-8 h-8 text-yellow-300" /></h3>
                    </div>
                    <button onClick={() => onComplete(score)} className="w-full py-6 bg-white text-primary rounded-[2.5rem] font-black text-lg shadow-2xl active:scale-95 hover:scale-105 transition-all">استلام المكافأة والعودة</button>
                </div>
            </div>
        );
    }

    if (!currentChallenge) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-400">
                <p>جاري تحميل التحدي...</p>
            </div>
        );
    }

    return (
        <div className={`min-h-screen flex flex-col transition-colors duration-500 p-6 relative overflow-hidden ${
            feedback === 'correct' ? 'bg-green-400' : feedback === 'wrong' ? 'bg-red-400' : 'bg-gradient-to-br from-blue-400 via-cyan-300 to-indigo-400'
        }`}>
            {/* Background Bubbles */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] -left-[10%] w-64 h-64 bg-white/20 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-[-10%] -right-[10%] w-80 h-80 bg-yellow-200/20 rounded-full blur-3xl"></div>
            </div>

            {/* Header */}
            <div className="relative z-10 flex justify-between items-center mb-8 text-white bg-white/20 p-4 rounded-[2rem] backdrop-blur-md border border-white/30 shadow-lg">
                <button onClick={onBack} className="p-2.5 bg-white/30 rounded-2xl hover:bg-white/50 transition-all active:scale-90 shadow-sm"><X className="w-6 h-6 text-blue-900" /></button>
                <div className="flex-1 px-6">
                    <div className="h-4 w-full bg-blue-900/10 rounded-full overflow-hidden border border-white/20 p-1 shadow-inner">
                        <div className="h-full bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(251,191,36,0.5)]" style={{ width: `${((currentIndex + 1) / challenges.length) * 100}%` }}></div>
                    </div>
                </div>
                <div className="bg-blue-600 text-white px-4 py-1.5 rounded-2xl text-xs font-black shadow-md border border-blue-400/30 font-mono">{currentIndex + 1} / {challenges.length}</div>
            </div>

            {/* Challenge Content */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center w-full max-w-xl mx-auto pb-10">
                <div className={`w-full bg-white/90 backdrop-blur-xl rounded-[3.5rem] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border-4 border-white transition-all duration-300 transform ${feedback !== 'none' ? 'scale-95 opacity-50' : 'scale-100 opacity-100'}`}>
                    
                    {/* Media Grid */}
                    {currentChallenge.media && currentChallenge.media.length > 0 && (
                        <div className={`grid gap-4 mb-8 ${currentChallenge.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} max-w-md mx-auto`}>
                            {currentChallenge.media.map((img: string, idx: number) => (
                                <div key={idx} className="rounded-[2rem] overflow-hidden shadow-xl border-4 border-white aspect-video bg-blue-50 group hover:scale-105 transition-all duration-500 relative">
                                    <img 
                                        src={img} 
                                        className="w-full h-full object-cover" 
                                        alt={`Q ${idx}`}
                                        onLoad={() => setIsLoadingImage(false)} 
                                    />
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="mb-8">
                        <span className="bg-blue-100 text-blue-600 px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest inline-block shadow-sm mb-4">
                            {currentChallenge.type.replace('_', ' ')}
                        </span>
                        <h2 className="text-2xl font-black text-blue-900 leading-relaxed px-4 dir-auto">
                            {currentChallenge.question}
                        </h2>
                    </div>

                    {/* --- Dynamic Inputs --- */}

                    {/* 1. Multiple Choice */}
                    {currentChallenge.type === 'multiple_choice' && (
                        <div className={`grid gap-4 ${currentChallenge.options?.some((o:any) => o.image) ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {currentChallenge.options?.map((opt: any, i: number) => (
                                <button 
                                    key={i} 
                                    onClick={() => handleAnswer(opt)}
                                    className="w-full p-5 bg-white hover:bg-blue-50 rounded-[2.5rem] border-2 border-blue-50 shadow-sm hover:shadow-md hover:border-blue-200 text-blue-900 font-bold text-lg active:scale-95 transition-all flex flex-col items-center gap-3 group relative overflow-hidden"
                                >
                                    {opt.image && (
                                        <div className="w-full h-32 rounded-[1.8rem] overflow-hidden bg-gray-100 mb-1 shadow-inner">
                                            <img src={opt.image} className="w-full h-full object-cover" />
                                        </div>
                                    )}
                                    {(opt.text || (!opt.image && typeof opt === 'string')) && (
                                        <span className="px-4">{opt.text || opt}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* 2. Image Match */}
                    {currentChallenge.type === 'image_match' && (
                        <div className="grid grid-cols-2 gap-5 w-full max-w-sm mx-auto">
                            {currentChallenge.options?.map((opt: any, i: number) => (
                                <button 
                                    key={i} 
                                    onClick={() => handleAnswer(opt)}
                                    className="aspect-square rounded-[2.5rem] overflow-hidden border-4 border-white hover:border-blue-400 hover:scale-105 transition-all active:scale-90 shadow-xl bg-blue-50"
                                >
                                    <img src={opt.image || opt} className="w-full h-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* 3. Ordering */}
                    {currentChallenge.type === 'ordering' && (
                        <div className="space-y-4 w-full max-w-sm mx-auto">
                            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4 flex items-center justify-center gap-2">
                                <Move className="w-3 h-3" /> انقر للتبديل للأعلى
                            </p>
                            <div className="space-y-3">
                                {userOrder.map((item, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => toggleOrderItem(i)}
                                        className="w-full p-4 bg-gray-50 border-2 border-gray-100 rounded-[2rem] text-xl font-black text-blue-900 flex items-center justify-between group active:scale-95 transition-all shadow-sm hover:bg-white hover:border-blue-300"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-xs font-black shadow-lg shadow-blue-200">#{i + 1}</div>
                                            {String(item).startsWith('http') ? (
                                                <img src={item} className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-sm" />
                                            ) : <span>{item}</span>}
                                        </div>
                                        <ChevronUp className="w-5 h-5 text-blue-300 group-hover:text-blue-600" />
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => handleAnswer(userOrder)} className="w-full py-5 bg-blue-600 text-white rounded-[2.5rem] font-black shadow-xl mt-8 flex items-center justify-center gap-2 active:scale-95 hover:bg-blue-700 transition-all">
                                <Check className="w-6 h-6" /> تأكيد الترتيب
                            </button>
                        </div>
                    )}

                    {/* 4. Complete Word */}
                    {currentChallenge.type === 'complete_word' && renderCompleteWord()}

                    {/* 5. Written */}
                    {currentChallenge.type === 'written' && (
                        <div className="space-y-8 w-full max-w-xs mx-auto">
                            <input 
                                type="text"
                                value={userInput}
                                onChange={e => setUserInput(e.target.value)}
                                className="w-full bg-blue-50 border-4 border-blue-100 rounded-[2.5rem] p-6 text-center text-3xl font-black outline-none focus:border-blue-400 focus:bg-white transition-all text-blue-900 placeholder-blue-200 shadow-inner"
                                placeholder="؟"
                                autoFocus
                            />
                            <button onClick={() => handleAnswer(userInput)} className="w-full py-5 bg-blue-600 text-white rounded-[2.5rem] font-black shadow-xl active:scale-95 hover:bg-blue-700 transition-all">تأكيد الإجابة</button>
                        </div>
                    )}

                    {/* 6. Letter Ordering */}
                    {currentChallenge.type === 'letter_ordering' && renderLetterOrdering()}

                    {/* 7. Pair Matching */}
                    {currentChallenge.type === 'pair_matching' && renderPairMatching()}

                    {/* 8. True / False */}
                    {currentChallenge.type === 'true_false' && (
                        <div className="flex gap-6 w-full max-w-md mx-auto">
                            <button 
                                onClick={() => handleAnswer(true)}
                                className="flex-1 py-10 bg-white hover:bg-green-50 rounded-[3rem] border-4 border-green-100 flex flex-col items-center gap-4 transition-all active:scale-95 shadow-sm"
                            >
                                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg"><Check className="w-8 h-8" /></div>
                                <span className="text-2xl font-black text-green-600">صح</span>
                            </button>
                            <button 
                                onClick={() => handleAnswer(false)}
                                className="flex-1 py-10 bg-white hover:bg-red-50 rounded-[3rem] border-4 border-red-100 flex flex-col items-center gap-4 transition-all active:scale-95 shadow-sm"
                            >
                                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg"><X className="w-8 h-8" /></div>
                                <span className="text-2xl font-black text-red-600">خطأ</span>
                            </button>
                        </div>
                    )}

                </div>
            </div>

            {/* Feedback Overlay */}
            {feedback !== 'none' && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none animate-scale-in">
                    <div className={`p-10 rounded-[4rem] backdrop-blur-2xl border-4 flex flex-col items-center gap-4 shadow-[0_0_50px_rgba(0,0,0,0.3)] ${feedback === 'correct' ? 'bg-green-500/80 border-white' : 'bg-red-500/80 border-white'}`}>
                        {feedback === 'correct' ? (
                            <>
                                <Smile className="w-24 h-24 text-white" />
                                {showStars && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        {[...Array(12)].map((_, i) => (
                                            <Sparkles 
                                                key={i} 
                                                className="absolute text-yellow-300 animate-ping" 
                                                style={{ 
                                                    top: `${Math.random() * 100}%`, 
                                                    left: `${Math.random() * 100}%`,
                                                    animationDelay: `${Math.random() * 0.5}s`
                                                }} 
                                            />
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : <X className="w-24 h-24 text-white" />}
                        <h2 className="text-4xl font-black text-white">{feedback === 'correct' ? 'أحسنت! 🌟' : 'حاول مرة أخرى 🔁'}</h2>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GamePlayer;
