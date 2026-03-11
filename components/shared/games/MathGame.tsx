import React, { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import { ref, runTransaction } from 'firebase/database';
import { db } from '../../../firebase';

interface MathGameProps {
  onBack: () => void;
  uid: string;
  onScoreUpdate: (points: number) => void;
}

export const MathGame: React.FC<MathGameProps> = ({ onBack, uid, onScoreUpdate }) => {
  const [mathProblem, setMathProblem] = useState({ q: '', a: 0, options: [0,0,0] });
  const [mathFeedback, setMathFeedback] = useState<'correct' | 'wrong' | null>(null);

  const generateMathProblem = () => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const isAdd = Math.random() > 0.5;
    const answer = isAdd ? num1 + num2 : num1 * num2;
    const question = isAdd ? `${num1} + ${num2} = ?` : `${num1} × ${num2} = ?`;
    
    const opt1 = answer + Math.floor(Math.random() * 5) + 1;
    const opt2 = Math.max(0, answer - Math.floor(Math.random() * 5) - 1);
    const options = [answer, opt1, opt2].sort(() => Math.random() - 0.5);
    
    setMathProblem({ q: question, a: answer, options });
    setMathFeedback(null);
  };

  useEffect(() => {
    generateMathProblem();
  }, []);

  const checkMathAnswer = async (val: number) => {
    if (val === mathProblem.a) {
      setMathFeedback('correct');
      onScoreUpdate(10);
      
      // Real Firebase Points Update
      if (uid) {
          const userRef = ref(db, `sys/users/profiles/${uid}/point_user`);
          runTransaction(userRef, (currentPoints) => {
              return (parseInt(currentPoints || "0") + 10).toString();
          });
      }

      setTimeout(generateMathProblem, 1000);
    } else {
      setMathFeedback('wrong');
      setTimeout(() => setMathFeedback(null), 1000);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-blue-50 dark:bg-blue-900/20 min-h-screen p-6 animate-slide-up flex flex-col items-center justify-center relative overflow-hidden transition-colors">
         <button onClick={onBack} className="absolute top-6 right-6 p-3 bg-white dark:bg-gray-800 rounded-full shadow-sm text-gray-400 hover:text-red-500 z-10 transition-colors">
            <ArrowRight className="w-6 h-6 rotate-180" />
         </button>

         <div className="bg-white dark:bg-gray-900 w-full rounded-[3rem] p-8 shadow-2xl border-4 border-blue-200 dark:border-blue-800 text-center relative z-10">
            <div className="mb-6">
               <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-4 py-1 rounded-full font-black text-sm uppercase tracking-widest">Math Challenge</span>
            </div>
            
            <h2 className="text-5xl font-black text-gray-800 dark:text-white mb-10 dir-ltr font-mono">{mathProblem.q}</h2>

            <div className="grid grid-cols-1 gap-4">
               {mathProblem.options.map((opt, i) => (
                  <button 
                    key={i}
                    onClick={() => checkMathAnswer(opt)}
                    className="w-full py-5 bg-gray-50 dark:bg-gray-800 hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600 border-2 border-gray-100 dark:border-gray-700 rounded-2xl text-2xl font-black transition-all shadow-sm active:scale-95 dark:text-white"
                  >
                     {opt}
                  </button>
               ))}
            </div>

            {mathFeedback && (
               <div className={`absolute inset-0 rounded-[2.5rem] flex flex-col items-center justify-center bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm animate-scale-in`}>
                  {mathFeedback === 'correct' ? (
                     <>
                        <CheckCircle className="w-24 h-24 text-green-500 mb-4 animate-bounce" />
                        <h3 className="text-3xl font-black text-green-600">رائع! 🎉</h3>
                        <p className="text-gray-500 dark:text-gray-400 font-bold mt-2">+10 نقاط إضافية</p>
                     </>
                  ) : (
                     <>
                        <XCircle className="w-24 h-24 text-red-500 mb-4 animate-shake" />
                        <h3 className="text-3xl font-black text-red-600">حاول مرة أخرى!</h3>
                     </>
                  )}
               </div>
            )}
         </div>
      </div>
  );
};
