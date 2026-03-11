
import React, { useState, useEffect, useRef } from 'react';
import { Timer, Trophy, ChevronLeft, AlertTriangle, GripVertical, CheckCircle2, XCircle, Info, ChevronUp, ChevronDown, Check, Lock, ArrowLeft } from 'lucide-react';
import { QuizConfiguration, Question } from '../../types';
import { ref, set, serverTimestamp, get, onValue } from 'firebase/database';
import { db, auth } from '../../firebase';

interface QuizPageProps {
  onBack: () => void;
  quizTitle?: string;
  userData?: any;
  quizData?: QuizConfiguration; // New prop for passing dynamic data
}

const QuizPage: React.FC<QuizPageProps> = ({ onBack, quizTitle = "اختبار شامل", userData, quizData: passedQuizData }) => {
  const getCurrentUid = () => {
    if (userData?.user_id) return userData.user_id;
    if (userData?.uid) return userData.uid;
    const localUser = localStorage.getItem('classedu_user');
    return localUser ? JSON.parse(localUser).uid : null;
  };
  const currentUid = getCurrentUid();

  // Use passed data or fallback to mock
  const [quizData] = useState<QuizConfiguration>(passedQuizData || {
    id: 'q1',
    title: quizTitle,
    description: 'اختبار تجريبي شامل لقياس المستوى',
    type: 'practice',
    durationMinutes: 5,
    resultMode: 'instant',
    antiCheat: true,
    questions: [
      {
        id: 1,
        type: 'multiple-choice',
        text: 'ما هو الفعل الماضي من كلمة "يَكتُبُ"؟',
        options: ["كَتَبَ", "يَكتُبُون", "كِتابَة", "مَكتُوب"],
        correctAnswer: 0, 
        points: 2
      }
    ]
  });

  // --- State ---
  const [loading, setLoading] = useState(true);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, any>>(() => {
    const saved = localStorage.getItem(`quiz_ans_${quizData.id}_${currentUid}`);
    return saved ? JSON.parse(saved) : {};
  });
  
  // Timers & Server Sync
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [globalTimeLeft, setGlobalTimeLeft] = useState(quizData.durationMinutes * 60);
  const [questionTimeLeft, setQuestionTimeLeft] = useState<number | null>(null);
  
  const [isFinished, setIsFinished] = useState(false);
  const [alreadyTaken, setAlreadyTaken] = useState(false);
  
  // Anti-Cheat State
  const [violations, setViolations] = useState<any[]>([]);
  const [warnings, setWarnings] = useState(0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const maxWarnings = quizData.antiCheatSettings?.maxWarnings || 2;

  // Sync Server Time Offset
  useEffect(() => {
    const offsetRef = ref(db, ".info/serverTimeOffset");
    onValue(offsetRef, (snap) => setServerTimeOffset(snap.val() || 0));
  }, []);

  // Professional Session Logic: Prevent Timer Reset on Reload
  useEffect(() => {
    if (!currentUid || alreadyTaken) return;

    const quizSessionKey = `quiz_session_${quizData.id}_${currentUid}`;
    const savedSession = localStorage.getItem(quizSessionKey);
    const now = Date.now() + serverTimeOffset;

    if (savedSession) {
      const { start, initialTime } = JSON.parse(savedSession);
      const elapsedSeconds = Math.floor((now - start) / 1000);
      const remaining = initialTime - elapsedSeconds;
      
      if (remaining <= 0) {
        finishQuiz(true);
      } else {
        setStartTime(start);
        setGlobalTimeLeft(remaining);
      }
    } else {
      const start = Date.now() + serverTimeOffset;
      setStartTime(start);
      localStorage.setItem(quizSessionKey, JSON.stringify({ start, initialTime: quizData.durationMinutes * 60 }));
    }
  }, [currentUid, alreadyTaken, serverTimeOffset]);

  // Auto-Save Answers
  useEffect(() => {
    if (Object.keys(answers).length > 0) {
      localStorage.setItem(`quiz_ans_${quizData.id}_${currentUid}`, JSON.stringify(answers));
    }
  }, [answers]);

  // Anti-Cheat: Screen Resize Monitoring
  useEffect(() => {
    if (!quizData.antiCheat || isFinished) return;

    const handleResize = () => {
      if (window.innerWidth < 500 || window.innerHeight < 500) {
        logViolation('screen_resize', 'تم اكتشاف تصغير نافذة الاختبار');
        triggerWarning();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [quizData.antiCheat, isFinished]);

  const logViolation = async (type: string, detail: string) => {
    const violation = { type, detail, timestamp: Date.now() + serverTimeOffset };
    setViolations(prev => [...prev, violation]);
  };

  // Local state for reorder question manipulation
  const [reorderList, setReorderList] = useState<string[]>([]);

  // Check for previous attempts (One-time access logic)
  useEffect(() => {
      const checkEligibility = async () => {
          if (currentUid && quizData.type !== 'practice') {
              const isUniversity = userData?.account_type === 'university';
              const basePath = isUniversity ? 'edu/university' : 'edu/school';
              const subRef = ref(db, `${basePath}/assessments/submissions/${quizData.id}/${currentUid}`);
              
              const snapshot = await get(subRef);
              if (snapshot.exists()) {
                  setAlreadyTaken(true);
                  setLoading(false);
                  return;
              }
          }
          setLoading(false);
      };
      checkEligibility();
  }, [quizData.id, userData]);

  // Initialize Reorder List
  useEffect(() => {
    if (isFinished || alreadyTaken) return;
    const q = quizData.questions[currentQIndex];
    if (q && q.type === 'reorder' && q.options) {
      if (answers[q.id]) {
        setReorderList(answers[q.id]);
      } else {
        const shuffled = [...q.options].sort(() => Math.random() - 0.5);
        setReorderList(shuffled);
      }
    }
    
    // Set Question Timer if exists
    if (q.timeLimit) {
        setQuestionTimeLeft(q.timeLimit);
    } else {
        setQuestionTimeLeft(null);
    }

  }, [currentQIndex, isFinished]); 

  // --- Timer Logic (Global) ---
  useEffect(() => {
    if (isFinished || alreadyTaken || loading) return;
    
    // Only run global timer if NO question timer is active for current question
    // OR if we want global timer running in background anyway. 
    // Usually, strict per-question timing overrides global.
    const q = quizData.questions[currentQIndex];
    if (q.timeLimit) return; // Allow per-question timer to handle logic

    const timer = setInterval(() => {
      setGlobalTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishQuiz(true); 
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isFinished, currentQIndex, alreadyTaken, loading]);

  // --- Timer Logic (Per Question) ---
  useEffect(() => {
      if (isFinished || alreadyTaken || loading || questionTimeLeft === null) return;

      const timer = setInterval(() => {
          setQuestionTimeLeft((prev) => {
              if (prev !== null && prev <= 1) {
                  clearInterval(timer);
                  handleNext(true); // Auto Advance on timeout
                  return 0;
              }
              return prev !== null ? prev - 1 : null;
          });
      }, 1000);
      return () => clearInterval(timer);
  }, [currentQIndex, isFinished, questionTimeLeft, alreadyTaken, loading]);


  // --- Anti-Cheat Logic ---
  useEffect(() => {
    if (!quizData.antiCheat || isFinished || alreadyTaken || loading) return;

    const handleVisibilityChange = () => {
      if (document.hidden) triggerWarning();
    };

    const handleBlur = () => triggerWarning();
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleCopy = (e: ClipboardEvent) => e.preventDefault();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopy);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopy);
    };
  }, [quizData.antiCheat, isFinished, warnings, alreadyTaken, loading]);

  const triggerWarning = async () => {
    if (warnings >= maxWarnings) {
      logViolation('max_warnings_exceeded', 'تجاوز الحد الأقصى للتحذيرات');
      finishQuiz();
    } else {
      setWarnings(prev => prev + 1);
      setShowWarningModal(true);
      logViolation('security_alert', 'محاولة خروج من نافذة الاختبار');
    }
  };

  const finishQuiz = async (isTimeOut = false) => {
    setIsFinished(true);
    setShowWarningModal(false);
    
    // Clear Session Cache
    localStorage.removeItem(`quiz_session_${quizData.id}_${currentUid}`);
    localStorage.removeItem(`quiz_ans_${quizData.id}_${currentUid}`);

    if (isTimeOut) alert("انتهى الوقت!");

    if (currentUid) {
        const { score, totalPoints } = calculateResult();
        const isUniversity = userData?.account_type === 'university';
        const basePath = isUniversity ? 'edu/university' : 'edu/school';
        const subRef = ref(db, `${basePath}/assessments/submissions/${quizData.id}/${currentUid}`);
        
        try {
          await set(subRef, {
              answers,
              score,
              totalPoints,
              percentage: Math.round((score / totalPoints) * 100),
              startTime,
              submittedAt: Date.now() + serverTimeOffset,
              durationSeconds: Math.floor((Date.now() + serverTimeOffset - (startTime || 0)) / 1000),
              violations,
              deviceInfo: {
                userAgent: navigator.userAgent,
                screenSize: `${window.innerWidth}x${window.innerHeight}`
              },
              studentName: userData?.display_name || 'Unknown Student',
              status: quizData.resultMode === 'delayed' ? 'pending_review' : 'graded',
              examType: quizData.type
          });
        } catch (error) {
          console.error("Error saving result:", error);
        }
    }
  };

  const handleNext = (auto = false) => {
      if (currentQIndex < quizData.questions.length - 1) {
          setCurrentQIndex(prev => prev + 1);
      } else {
          finishQuiz(auto); // Finish if last question time runs out
      }
  };

  // --- Input Handlers ---
  const handleOptionSelect = (idx: number) => {
    const qId = quizData.questions[currentQIndex].id;
    setAnswers(prev => ({ ...prev, [qId]: idx }));
  };

  const handleTextInput = (val: string) => {
    const qId = quizData.questions[currentQIndex].id;
    setAnswers(prev => ({ ...prev, [qId]: val }));
  };

  const handleReorderMove = (idx: number, direction: 'up' | 'down') => {
    const newList = [...reorderList];
    if (direction === 'up' && idx > 0) {
      [newList[idx], newList[idx - 1]] = [newList[idx - 1], newList[idx]];
    } else if (direction === 'down' && idx < newList.length - 1) {
      [newList[idx], newList[idx + 1]] = [newList[idx + 1], newList[idx]];
    }
    setReorderList(newList);
    const qId = quizData.questions[currentQIndex].id;
    setAnswers(prev => ({ ...prev, [qId]: newList }));
  };

  const normalizeText = (text: string) => {
    return text.trim().toLowerCase().replace(/\s+/g, ' ');
  };

  // --- Scoring Logic ---
  const calculateResult = () => {
    let score = 0;
    let totalPoints = 0;
    
    quizData.questions.forEach(q => {
      totalPoints += q.points;
      const userAns = answers[q.id];
      
      if (q.type === 'multiple-choice') {
        if (userAns === q.correctAnswer) score += q.points;
      } else if (q.type === 'text') {
        if (typeof userAns === 'string' && typeof q.correctAnswer === 'string') {
           if (normalizeText(userAns) === normalizeText(q.correctAnswer)) score += q.points;
        }
      } else if (q.type === 'reorder') {
        if (JSON.stringify(userAns) === JSON.stringify(q.correctAnswer)) {
          score += q.points;
        }
      }
    });
    return { score, totalPoints };
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
      return <div className="min-h-screen bg-white flex items-center justify-center">Loading...</div>;
  }

  // --- Render Views ---

  if (alreadyTaken) {
      return (
        <div className="w-full h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
           <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
             <Lock className="w-12 h-12 text-red-600" />
           </div>
           <h2 className="text-2xl font-bold text-gray-800 mb-2">عذراً، لقد قمت بأداء هذا الاختبار مسبقاً</h2>
           <p className="text-gray-500 mb-8 max-w-xs">لا يسمح بإعادة المحاولة للامتحانات النصفية والنهائية.</p>
           <button onClick={onBack} className="w-full bg-primary text-white py-3.5 rounded-xl font-bold hover:bg-primary-hover">العودة</button>
        </div>
      );
  }

  if (isFinished) {
    if (quizData.resultMode === 'delayed') {
      return (
        <div className="w-full h-screen bg-white flex flex-col items-center justify-center p-6 text-center animate-fade-in">
           <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
             <CheckCircle2 className="w-12 h-12 text-green-600" />
           </div>
           <h2 className="text-2xl font-bold text-gray-800 mb-2">تم تسليم الإجابات بنجاح!</h2>
           <p className="text-gray-500 mb-8 max-w-xs">سيقوم المعلم بمراجعة إجاباتك وإصدار النتائج قريباً.</p>
           <button onClick={onBack} className="w-full bg-primary text-white py-3.5 rounded-xl font-bold hover:bg-primary-hover">العودة للرئيسية</button>
        </div>
      );
    }

    const { score, totalPoints } = calculateResult();
    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const passed = percentage >= (quizData.passingScore || 50);

    return (
      <div className="w-full h-screen bg-gray-50 flex flex-col items-center justify-center p-4 text-center animate-fade-in">
        <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-6 shadow-xl border-4 border-white ${passed ? 'bg-gradient-to-tr from-yellow-300 to-yellow-500' : 'bg-gradient-to-tr from-red-400 to-red-600'}`}>
          {passed ? <Trophy className="w-16 h-16 text-white" /> : <XCircle className="w-16 h-16 text-white" />}
        </div>
        
        <h2 className="text-3xl font-bold text-gray-800 mb-2">{passed ? 'مبروك! أحسنت' : 'حظ أوفر المرة القادمة'}</h2>
        <p className="text-gray-500 mb-8 font-medium">لقد حصلت على {score} من {totalPoints} درجة</p>
        
        <div className="w-full max-w-sm bg-white rounded-2xl p-6 mb-8 border border-gray-100 shadow-sm">
           <div className="flex justify-between items-center mb-4">
              <span className={`text-2xl font-bold ${passed ? 'text-green-500' : 'text-red-500'}`}>{percentage}%</span>
              <span className="text-sm font-bold text-gray-400">النتيجة النهائية</span>
           </div>
           <div className="w-full bg-gray-100 h-4 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-1000 ease-out ${passed ? 'bg-green-500' : 'bg-red-500'}`} 
                style={{ width: `${percentage}%` }}
              ></div>
           </div>
        </div>
        
        <button onClick={onBack} className="w-full max-w-sm bg-gray-900 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-gray-800 transition-transform active:scale-95">
          الخروج من الاختبار
        </button>
      </div>
    );
  }

  const currentQ = quizData.questions[currentQIndex];
  const isStrictTiming = currentQ.timeLimit !== undefined;

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen flex flex-col animate-fade-in relative select-none">
      
      {/* Anti-Cheat Warning Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 text-center max-w-sm w-full animate-bounce-in shadow-2xl">
             <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <AlertTriangle className="w-8 h-8 text-red-600" />
             </div>
             <h2 className="text-xl font-bold text-gray-900 mb-2">تحذير أمني!</h2>
             <p className="text-gray-600 mb-6 text-sm leading-relaxed">
               لقد اكتشف النظام محاولة للخروج من نافذة الاختبار. 
               <br/>
               هذا يعتبر انتهاكاً لقواعد الامتحان.
               <br/>
               <span className="font-bold text-red-600 mt-2 block">لديك {maxWarnings - warnings + 1} محاولات متبقية قبل الإلغاء التلقائي.</span>
             </p>
             <button 
               onClick={() => setShowWarningModal(false)} 
               className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors"
             >
               فهمت، سأعود للاختبار
             </button>
          </div>
        </div>
      )}

      {/* Header Info */}
      <div className="bg-gray-900 text-white p-4 pb-8 rounded-b-[2rem] shadow-lg z-10 transition-all duration-300">
         <div className="flex justify-between items-start mb-4">
            <div className="text-left">
               <h1 className="font-bold text-sm max-w-[150px] truncate">{quizData.title}</h1>
               <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] text-gray-400 bg-white/10 px-2 py-0.5 rounded-full">
                    سؤال {currentQIndex + 1} من {quizData.questions.length}
                  </span>
                  {startTime && (
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full animate-pulse">
                      جاري المزامنة...
                    </span>
                  )}
               </div>
            </div>
            <div className="flex flex-col items-end">
               <span className="text-[10px] text-gray-400 font-bold mb-1">
                   {isStrictTiming ? 'زمن السؤال' : 'الوقت المتبقي'}
               </span>
               <div className={`flex items-center gap-1.5 font-mono text-xl font-bold ${
                 (isStrictTiming ? questionTimeLeft! : globalTimeLeft) < 30 ? 'text-red-500 animate-pulse' : 
                 (isStrictTiming ? questionTimeLeft! : globalTimeLeft) < 60 ? 'text-orange-400' : 'text-white'
               }`}>
                  <span>{formatTime(isStrictTiming ? questionTimeLeft! : globalTimeLeft)}</span>
                  <Timer className={`w-5 h-5 ${(isStrictTiming ? questionTimeLeft! : globalTimeLeft) < 30 ? 'animate-spin' : ''}`} />
               </div>
            </div>
         </div>
         
         {/* Progress Bar (Global Question Progress) */}
         <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
           <div 
             className="h-full bg-green-400 transition-all duration-500 ease-out" 
             style={{ width: `${((currentQIndex + 1) / quizData.questions.length) * 100}%` }}
           ></div>
         </div>
         
         {/* Per-Question Time Bar */}
         {isStrictTiming && (
             <div className="mt-2 w-full h-1 bg-red-900/50 rounded-full overflow-hidden">
                 <div 
                    className="h-full bg-red-500 transition-all duration-1000 linear"
                    style={{ width: `${(questionTimeLeft! / currentQ.timeLimit!) * 100}%` }}
                 ></div>
             </div>
         )}
      </div>

      {/* Question Area */}
      <div className="flex-1 overflow-y-auto p-4 -mt-4 pt-8">
         <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 mb-6 text-left min-h-[120px] flex flex-col justify-center relative">
            <span className="absolute -top-3 left-4 bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm">
               {currentQ.points} درجات
            </span>
            <span className="text-xs text-gray-400 mb-2 font-bold block">
               {currentQ.type === 'multiple-choice' ? 'اختر الإجابة الصحيحة' : currentQ.type === 'reorder' ? 'رتب العناصر التالية' : 'أجب كتابياً'}
            </span>
            <h2 className="text-lg font-bold text-gray-800 leading-relaxed">{currentQ.text}</h2>
         </div>

         {/* Inputs */}
         <div className="space-y-3 pb-4">
            
            {/* Multiple Choice */}
            {currentQ.type === 'multiple-choice' && currentQ.options?.map((opt, i) => (
               <button
                 key={i}
                 onClick={() => handleOptionSelect(i)}
                 className={`
                   w-full p-4 rounded-xl text-left font-bold transition-all border-2 flex items-center justify-between group
                   ${answers[currentQ.id] === i 
                     ? 'border-primary bg-primary/5 text-primary shadow-sm' 
                     : 'border-transparent bg-gray-50 text-gray-600 hover:bg-gray-100'}
                 `}
               >
                 <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mr-3 ${answers[currentQ.id] === i ? 'border-primary bg-primary' : 'border-gray-300'}`}>
                    {answers[currentQ.id] === i && <Check className="w-3 h-3 text-white" />}
                 </div>
                 <span className="flex-1">{opt}</span>
               </button>
            ))}

            {/* Text Input */}
            {currentQ.type === 'text' && (
               <div className="relative">
                  <textarea 
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleTextInput(e.target.value)}
                    placeholder="اكتب إجابتك هنا..."
                    className="w-full p-4 border-2 border-gray-100 rounded-xl bg-gray-50 focus:bg-white focus:border-primary outline-none h-40 resize-none transition-all text-gray-800"
                  ></textarea>
               </div>
            )}

            {/* Reorder */}
            {currentQ.type === 'reorder' && (
               <div className="space-y-2">
                  {reorderList.map((item, idx) => (
                     <div key={idx} className="flex items-center gap-2 bg-gray-50 border border-gray-200 p-3 rounded-xl transition-all hover:shadow-sm">
                        <div className="flex flex-col gap-1">
                           <button onClick={() => handleReorderMove(idx, 'up')} disabled={idx === 0} className="text-gray-400 hover:text-primary disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
                           <button onClick={() => handleReorderMove(idx, 'down')} disabled={idx === reorderList.length - 1} className="text-gray-400 hover:text-primary disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
                        </div>
                        <span className="flex-1 font-bold text-gray-700 text-right">{item}</span>
                        <GripVertical className="w-5 h-5 text-gray-300" />
                     </div>
                  ))}
               </div>
            )}

         </div>
      </div>

      {/* Navigation Footer */}
      <div className="p-4 bg-white border-t border-gray-100 sticky bottom-0 z-20 flex justify-between items-center">
         {/* Only show 'Previous' if NO strict timing per question */}
         {!isStrictTiming && (
             <button 
               onClick={() => setCurrentQIndex(Math.max(0, currentQIndex - 1))}
               disabled={currentQIndex === 0}
               className="px-4 py-2 text-gray-500 font-bold disabled:opacity-30 hover:bg-gray-50 rounded-lg transition-colors"
             >
                السابق
             </button>
         )}
         
         <div className="flex gap-1">
            {quizData.questions.map((_, i) => (
               <div key={i} className={`w-2 h-2 rounded-full ${i === currentQIndex ? 'bg-primary' : (answers[quizData.questions[i].id] ? 'bg-green-400' : 'bg-gray-200')}`}></div>
            ))}
         </div>

         {currentQIndex === quizData.questions.length - 1 ? (
            <button 
              onClick={() => finishQuiz()}
              className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg hover:bg-green-700 transition-all active:scale-95 flex items-center gap-2"
            >
               <span>تسليم</span>
               <CheckCircle2 className="w-4 h-4" />
            </button>
         ) : (
            <button 
              onClick={() => handleNext()}
              className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg hover:bg-gray-800 transition-all active:scale-95 flex items-center gap-2"
            >
               <span>التالي</span>
               <ChevronLeft className="w-4 h-4" />
            </button>
         )}
      </div>

    </div>
  );
};

export default QuizPage;
