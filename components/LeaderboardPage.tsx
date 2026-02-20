import React from 'react';
import { ArrowRight, Trophy, Medal, Crown, ArrowLeft } from 'lucide-react';

interface LeaderboardPageProps {
  onBack: () => void;
}

const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ onBack }) => {
  const topStudents = [
    { id: 1, name: "مبارك عزوز", points: 2450, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Mubarak&backgroundColor=b6e3f4", rank: 1 },
    { id: 2, name: "تونا", points: 2300, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Tona&backgroundColor=ffdfbf", rank: 2 },
    { id: 3, name: "بيكو", points: 2150, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Bico&backgroundColor=d1d4f9", rank: 3 },
  ];

  const otherStudents = [
    { id: 4, name: "عبداللة", points: 1950, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Abdullah&backgroundColor=c0aede", rank: 4 },
    { id: 5, name: "شذي الرمان", points: 1800, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Shatha&backgroundColor=ffdfbf", rank: 5 },
    { id: 6, name: "احمد عزوز", points: 1720, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ahmed&backgroundColor=b6e3f4", rank: 6 },
    { id: 7, name: "زهور الورد", points: 1600, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Zuhour&backgroundColor=ffdfbf", rank: 7 },
  ];

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-full pb-4 animate-fade-in relative">
      {/* Header Background */}
      <div className="bg-primary h-48 rounded-b-[2.5rem] relative">
         <div className="absolute top-4 left-4 z-10">
            <button onClick={onBack} className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
                <ArrowLeft className="w-6 h-6" />
            </button>
         </div>
         <div className="absolute inset-0 flex flex-col items-center justify-center text-white pb-8">
            <Trophy className="w-12 h-12 mb-2 text-yellow-300 drop-shadow-md" />
            <h1 className="text-2xl font-bold">لوحة المتصدرين</h1>
            <p className="text-xs opacity-90">أفضل الطلاب لهذا الشهر</p>
         </div>
      </div>

      {/* Podium */}
      <div className="flex justify-center items-end -mt-16 mb-6 px-4 gap-2">
         {/* 2nd Place */}
         <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full border-2 border-gray-300 bg-gray-200 overflow-hidden mb-2 relative shadow-lg">
                <img src={topStudents[1].avatar} className="w-full h-full object-cover" alt="2nd" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs font-bold border border-white">2</div>
            </div>
            <div className="text-center mb-1">
                <p className="text-xs font-bold text-gray-800">{topStudents[1].name}</p>
                <p className="text-[10px] text-primary font-bold">{topStudents[1].points}</p>
            </div>
            <div className="w-20 h-24 bg-white/80 backdrop-blur rounded-t-xl border-t-4 border-gray-400 shadow-sm"></div>
         </div>

         {/* 1st Place */}
         <div className="flex flex-col items-center z-10 -mb-2">
            <div className="relative">
                <Crown className="w-8 h-8 text-yellow-400 absolute -top-6 left-1/2 -translate-x-1/2 drop-shadow-sm animate-bounce" />
                <div className="w-20 h-20 rounded-full border-4 border-yellow-400 bg-yellow-100 overflow-hidden mb-2 relative shadow-xl">
                    <img src={topStudents[0].avatar} className="w-full h-full object-cover" alt="1st" />
                </div>
            </div>
            <div className="text-center mb-1">
                <p className="text-sm font-bold text-gray-800">{topStudents[0].name}</p>
                <p className="text-xs text-primary font-bold">{topStudents[0].points}</p>
            </div>
            <div className="w-24 h-32 bg-white backdrop-blur rounded-t-xl border-t-4 border-yellow-400 shadow-md flex items-center justify-center">
                <Trophy className="w-10 h-10 text-yellow-400/20" />
            </div>
         </div>

         {/* 3rd Place */}
         <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full border-2 border-orange-300 bg-orange-100 overflow-hidden mb-2 relative shadow-lg">
                <img src={topStudents[2].avatar} className="w-full h-full object-cover" alt="3rd" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-orange-400 rounded-full flex items-center justify-center text-white text-xs font-bold border border-white">3</div>
            </div>
            <div className="text-center mb-1">
                <p className="text-xs font-bold text-gray-800">{topStudents[2].name}</p>
                <p className="text-[10px] text-primary font-bold">{topStudents[2].points}</p>
            </div>
            <div className="w-20 h-20 bg-white/80 backdrop-blur rounded-t-xl border-t-4 border-orange-400 shadow-sm"></div>
         </div>
      </div>

      {/* List */}
      <div className="px-4 space-y-3 pb-20">
         {otherStudents.map((student) => (
             <div key={student.id} className="bg-white p-3 rounded-xl flex items-center justify-between shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden">
                      <img src={student.avatar} className="w-full h-full object-cover" alt={student.name} />
                   </div>
                   <div className="text-left">
                      <p className="text-sm font-bold text-gray-800">{student.name}</p>
                      <p className="text-xs text-primary font-bold">{student.points} نقطة</p>
                   </div>
                </div>
                <div className="text-lg font-bold text-gray-400 w-8 text-center">#{student.rank}</div>
             </div>
         ))}
      </div>

      {/* Current User Rank Fixed Bottom - Absolute */}
      <div className="absolute bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
         <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full border-2 border-primary overflow-hidden">
                    <img src={topStudents[0].avatar} className="w-full h-full object-cover" alt="Me" />
                </div>
                <div className="text-left">
                    <p className="text-sm font-bold text-gray-800">أنت</p>
                    <p className="text-xs text-primary font-bold">2450 نقطة</p>
                </div>
            </div>
            <div className="text-lg font-bold text-gray-800">#1</div>
         </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;