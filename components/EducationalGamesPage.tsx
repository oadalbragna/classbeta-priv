
import React, { useState, useEffect } from 'react';
import { ArrowRight, Calculator, RefreshCw, Trophy, Star, CheckCircle, XCircle, Brain, Smile } from 'lucide-react';

interface EducationalGamesPageProps {
  onBack: () => void;
}

const EducationalGamesPage: React.FC<EducationalGamesPageProps> = ({ onBack }) => {
  const [activeGame, setActiveGame] = useState<'menu' | 'math' | 'memory'>('menu');
  const [score, setScore] = useState(0);

  // --- Math Game State ---
  const [mathProblem, setMathProblem] = useState({ q: '', a: 0, options: [0,0,0] });
  const [mathFeedback, setMathFeedback] = useState<'correct' | 'wrong' | null>(null);

  const generateMathProblem = () => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const isAdd = Math.random() > 0.5;
    const answer = isAdd ? num1 + num2 : num1 * num2; // Simple Add or Multiply
    const question = isAdd ? `${num1} + ${num2} = ?` : `${num1} × ${num2} = ?`;
    
    // Generate distractors
    const opt1 = answer + Math.floor(Math.random() * 5) + 1;
    const opt2 = Math.max(0, answer - Math.floor(Math.random() * 5) - 1);
    
    const options = [answer, opt1, opt2].sort(() => Math.random() - 0.5);
    
    setMathProblem({ q: question, a: answer, options });
    setMathFeedback(null);
  };

  const checkMathAnswer = (val: number) => {
    if (val === mathProblem.a) {
      setMathFeedback('correct');
      setScore(prev => prev + 10);
      setTimeout(generateMathProblem, 1000);
    } else {
      setMathFeedback('wrong');
    }
  };

  // --- Menu View ---
  if (activeGame === 'menu') {
    return (
      <div className="w-full max-w-md mx-auto bg-[#FFF9F0] min-h-screen p-6 animate-fade-in flex flex-col">
         <div className="flex items-center justify-between mb-8">
            <button onClick={onBack} className="p-3 bg-white rounded-full shadow-md text-gray-500 hover:text-primary">
               <ArrowRight className="w-6 h-6" />
            </button>
            <div className="bg-yellow-400 text-white px-4 py-2 rounded-full font-black shadow-md flex items-center gap-2">
               <Star className="w-5 h-5 fill-current" />
               <span>{score} نقطة</span>
            </div>
         </div>

         <h1 className="text-3xl font-black text-center text-gray-800 mb-2">منطقة الألعاب 🎮</h1>
         <p className="text-center text-gray-500 font-bold mb-8">تعلم واستمتع في نفس الوقت!</p>

         <div className="space-y-4">
            <button 
              onClick={() => { setActiveGame('math'); generateMathProblem(); }}
              className="w-full bg-blue-500 text-white p-6 rounded-[2rem] shadow-xl transform transition-transform hover:scale-105 active:scale-95 flex items-center gap-4 border-b-8 border-blue-700"
            >
               <div className="bg-white/20 p-4 rounded-2xl">
                  <Calculator className="w-10 h-10 text-white" />
               </div>
               <div className="text-right">
                  <h2 className="text-2xl font-black">عبقري الرياضيات</h2>
                  <p className="text-blue-100 font-bold text-sm">جمع وضرب سريع</p>
               </div>
            </button>

            <button 
              onClick={() => alert('قريباً...')}
              className="w-full bg-purple-500 text-white p-6 rounded-[2rem] shadow-xl transform transition-transform hover:scale-105 active:scale-95 flex items-center gap-4 border-b-8 border-purple-700"
            >
               <div className="bg-white/20 p-4 rounded-2xl">
                  <Brain className="w-10 h-10 text-white" />
               </div>
               <div className="text-right">
                  <h2 className="text-2xl font-black">اختبار الذاكرة</h2>
                  <p className="text-purple-100 font-bold text-sm">تذكر أماكن الصور</p>
               </div>
            </button>
         </div>
      </div>
    );
  }

  // --- Math Game View ---
  if (activeGame === 'math') {
    return (
      <div className="w-full max-w-md mx-auto bg-blue-50 min-h-screen p-6 animate-slide-up flex flex-col items-center justify-center relative overflow-hidden">
         <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/graphy.png')] opacity-10"></div>
         
         <button onClick={() => setActiveGame('menu')} className="absolute top-6 right-6 p-3 bg-white rounded-full shadow-sm text-gray-400 hover:text-red-500 z-10">
            <ArrowRight className="w-6 h-6 rotate-180" />
         </button>

         <div className="bg-white w-full rounded-[3rem] p-8 shadow-2xl border-4 border-blue-200 text-center relative z-10">
            <div className="mb-6">
               <span className="bg-blue-100 text-blue-600 px-4 py-1 rounded-full font-black text-sm">سؤال الرياضيات</span>
            </div>
            
            <h2 className="text-5xl font-black text-gray-800 mb-10 dir-ltr font-mono">{mathProblem.q}</h2>

            <div className="grid grid-cols-1 gap-4">
               {mathProblem.options.map((opt, i) => (
                  <button 
                    key={i}
                    onClick={() => checkMathAnswer(opt)}
                    className="w-full py-4 bg-gray-50 hover:bg-blue-500 hover:text-white border-2 border-gray-200 rounded-2xl text-2xl font-black transition-all shadow-sm active:scale-95"
                  >
                     {opt}
                  </button>
               ))}
            </div>

            {mathFeedback && (
               <div className={`absolute inset-0 rounded-[2.5rem] flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm animate-scale-in`}>
                  {mathFeedback === 'correct' ? (
                     <>
                        <CheckCircle className="w-24 h-24 text-green-500 mb-4 animate-bounce" />
                        <h3 className="text-3xl font-black text-green-600">إجابة صحيحة! 🎉</h3>
                        <p className="text-gray-500 font-bold mt-2">+10 نقاط</p>
                     </>
                  ) : (
                     <>
                        <XCircle className="w-24 h-24 text-red-500 mb-4 animate-shake" />
                        <h3 className="text-3xl font-black text-red-600">حاول مرة أخرى 😅</h3>
                     </>
                  )}
               </div>
            )}
         </div>
      </div>
    );
  }

  return null;
};

export default EducationalGamesPage;
