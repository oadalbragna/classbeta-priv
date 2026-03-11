
import React, { useState, useEffect } from 'react';
import { ArrowRight, TrendingUp, BookOpen, Calculator, Loader2 } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db, auth } from '../../firebase';

interface GradesPageProps {
  onBack: () => void;
  userData?: any; // To determine context
}

const GradesPage: React.FC<GradesPageProps> = ({ onBack, userData }) => {
  const [grades, setGrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const calculateGPA = () => {
    if (!grades.length) return "0.00";
    // Mock GPA logic, assume max score is 100
    const totalScore = grades.reduce((acc, curr) => acc + (curr.score || 0), 0);
    return ((totalScore / (grades.length * 100)) * 4).toFixed(2);
  };

  useEffect(() => {
    const getCurrentUid = () => {
        if (userData?.user_id) return userData.user_id;
        if (userData?.uid) return userData.uid;
        const localUser = localStorage.getItem('classedu_user');
        return localUser ? JSON.parse(localUser).uid : null;
    };
    const currentUid = getCurrentUid();

    if (!currentUid) {
        setLoading(false);
        return;
    }
    
    const uid = currentUid;
    // New Path: users/progress/{uid}
    const progressRef = ref(db, `edu/learner/progress/${uid}`);
    
    const unsubscribe = onValue(progressRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        let allGrades: any[] = [];
        
        // Iterate through contexts (school/university) and subjects
        // Structure: users/progress/uid/contextId/subjectId
        Object.keys(data).forEach(contextId => {
            const subjects = data[contextId];
            if (subjects) {
                Object.keys(subjects).forEach(subjectId => {
                    const subjectData = subjects[subjectId];
                    // Assuming subjectData contains scores, assignments, etc.
                    // Or specifically looking for 'scores' sub-node if strictly following hierarchy
                    if (subjectData.scores) {
                        // If it has explicit scores array/object
                        const scoresList = Object.values(subjectData.scores);
                        allGrades = [...allGrades, ...scoresList];
                    } else {
                        // Fallback: treat the subject entry itself as containing grade info if simplified
                        allGrades.push({
                            subjectName: subjectId, // Or map ID to name
                            ...subjectData
                        });
                    }
                });
            }
        });
        
        // If data structure is different than anticipated, just flattening what we found
        // or keeping mock data if empty for demo purposes
        if (allGrades.length === 0) {
             // Try fetching old path just in case for migration (optional)
             // setGrades([]); 
        } else {
             setGrades(allGrades);
        }
      } else {
        setGrades([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-6 animate-fade-in">
      {/* Header */}
      <div className="bg-white p-4 shadow-sm flex items-center justify-between sticky top-0 z-10">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
           <ArrowRight className="w-5 h-5 text-gray-600 rotate-180" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">سجل الدرجات</h1>
        <div className="w-9"></div>
      </div>

      <div className="p-4 space-y-6">
         {/* GPA Card */}
         <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
            <div>
               <p className="text-xs font-bold opacity-80 mb-1">المعدل التراكمي (GPA)</p>
               <h2 className="text-4xl font-black">{calculateGPA()}</h2>
            </div>
            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm">
               <Calculator className="w-8 h-8 text-white" />
            </div>
         </div>

         {/* Grades List */}
         {loading ? (
            <div className="flex justify-center py-10">
               <Loader2 className="w-10 h-10 text-primary animate-spin" />
            </div>
         ) : grades.length > 0 ? (
            <div className="space-y-3">
               {grades.map((g, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                     <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${g.score >= 50 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                           <BookOpen className="w-5 h-5" />
                        </div>
                        <div className="text-right">
                           <h4 className="font-bold text-gray-800 text-sm">{g.subjectName || 'مادة دراسية'}</h4>
                           <p className="text-[10px] text-gray-400">{g.date ? new Date(g.date).toLocaleDateString() : 'N/A'}</p>
                        </div>
                     </div>
                     <div className="text-left">
                        <span className={`block font-black text-lg ${g.score >= 50 ? 'text-green-600' : 'text-red-600'}`}>{g.score}</span>
                        <span className="text-[10px] text-gray-400 font-bold">/ {g.total || 100}</span>
                     </div>
                  </div>
               ))}
            </div>
         ) : (
            <div className="text-center py-20 opacity-50">
               <TrendingUp className="w-16 h-16 mx-auto mb-4 text-gray-300" />
               <p className="text-gray-500 font-bold">لا توجد درجات مسجلة بعد</p>
            </div>
         )}
      </div>
    </div>
  );
};

export default GradesPage;
