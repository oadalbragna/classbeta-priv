import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, Trophy, Medal, Crown, ArrowLeft, Star, TrendingUp, 
  ChevronUp, Zap, Award, Loader2, Info, Search
} from 'lucide-react';
import { ref, onValue, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../../firebase';

interface LeaderboardPageProps {
  onBack: () => void;
  userData?: any;
}

interface Student {
  id: string;
  name: string;
  points: number;
  avatar: string;
  rank: number;
  level: number;
  achievementsCount?: number;
}

const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ onBack, userData }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'monthly' | 'all-time'>('all-time');

  const currentUserUid = userData?.user_id || userData?.uid;

  // --- Real-time Data Fetching ---
  useEffect(() => {
    setLoading(true);
    const usersRef = ref(db, 'sys/users/profiles');
    // Fetch top 50 users based on points
    const topUsersQuery = query(usersRef, orderByChild('point_user'), limitToLast(50));

    const unsubscribe = onValue(topUsersQuery, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const loadedStudents: Student[] = Object.entries(data)
          .map(([uid, profile]: [string, any]) => ({
            id: uid,
            name: profile.display_name || "مستخدم مجهول",
            points: parseInt(profile.point_user || "0"),
            avatar: profile.user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`,
            rank: 0, // Will be calculated after sorting
            level: Math.floor(parseInt(profile.point_user || "0") / 1000) + 1,
            achievementsCount: profile.achievements ? Object.keys(profile.achievements).length : 0
          }))
          .sort((a, b) => b.points - a.points); // Reverse because Firebase doesn't support DESC

        // Assign Rank
        const rankedStudents = loadedStudents.map((s, idx) => ({ ...s, rank: idx + 1 }));
        setStudents(rankedStudents);
      } else {
        setStudents([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const topThree = students.slice(0, 3);
  const others = students.slice(3);

  // Find Current User Position
  const myRankInfo = useMemo(() => {
    const myIndex = students.findIndex(s => s.id === currentUserUid);
    if (myIndex === -1) return null;
    
    const me = students[myIndex];
    const nextPerson = myIndex > 0 ? students[myIndex - 1] : null;
    
    return {
      rank: me.rank,
      points: me.points,
      diffToNext: nextPerson ? nextPerson.points - me.points : 0,
      nextName: nextPerson ? nextPerson.name : ''
    };
  }, [students, currentUserUid]);

  const getRankBadge = (rank: number) => {
    if (rank <= 3) return "bg-primary text-white";
    if (rank <= 10) return "bg-yellow-100 text-yellow-700 border-yellow-200"; // Top 10
    if (rank <= 25) return "bg-blue-50 text-blue-600 border-blue-100"; // Silver
    return "bg-gray-50 text-gray-400 border-gray-100";
  };

  const getBadgeIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-4 h-4 text-yellow-400" />;
    if (rank <= 3) return <Medal className="w-4 h-4 text-orange-400" />;
    if (rank <= 10) return <Zap className="w-3 h-3 text-yellow-500" />;
    return null;
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in relative transition-colors duration-300">
      
      {/* Header with Background */}
      <div className="bg-primary h-64 rounded-b-[4rem] relative overflow-hidden shadow-2xl shadow-primary/20">
         <div className="absolute inset-0 bg-black/10"></div>
         <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
         
         <div className="absolute top-8 left-6 z-20">
            <button onClick={onBack} className="p-3 bg-white/10 backdrop-blur-xl rounded-2xl text-white hover:bg-white/20 transition-all border border-white/10">
                <ArrowLeft className="w-6 h-6" />
            </button>
         </div>

         <div className="absolute inset-0 flex flex-col items-center justify-center text-white pb-16">
            <div className="w-16 h-16 bg-yellow-400/20 backdrop-blur-xl rounded-3xl flex items-center justify-center mb-4 border border-yellow-400/30 animate-pulse">
                <Trophy className="w-10 h-10 text-yellow-300 drop-shadow-lg" />
            </div>
            <h1 className="text-3xl font-black tracking-tight">قاعة المشاهير</h1>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70 mt-1">Hall of Fame</p>
         </div>

         {/* Tabs Filter */}
         <div className="absolute bottom-16 left-0 right-0 flex justify-center px-8">
            <div className="bg-white/10 backdrop-blur-md p-1 rounded-2xl flex w-full border border-white/10">
                <button 
                  onClick={() => setActiveTab('all-time')}
                  className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === 'all-time' ? 'bg-white text-primary shadow-lg' : 'text-white/60'}`}
                >
                    كل الأوقات
                </button>
                <button 
                  onClick={() => setActiveTab('monthly')}
                  className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === 'monthly' ? 'bg-white text-primary shadow-lg' : 'text-white/60'}`}
                >
                    هذا الشهر
                </button>
            </div>
         </div>
      </div>

      {/* Podium Section */}
      {!loading && topThree.length >= 3 && (
        <div className="flex justify-center items-end -mt-12 mb-10 px-4 gap-3 relative z-10">
           {/* 2nd Place */}
           <div className="flex flex-col items-center animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="w-16 h-16 rounded-3xl border-2 border-gray-300 bg-white dark:bg-gray-800 p-1 mb-3 relative shadow-xl">
                  <img src={topThree[1].avatar} className="w-full h-full object-cover rounded-2xl" alt="2nd" />
                  <div className="absolute -bottom-2 -right-2 w-7 h-7 bg-gray-400 rounded-xl flex items-center justify-center text-white text-xs font-black border-2 border-white dark:border-gray-900">2</div>
              </div>
              <div className="text-center mb-2">
                  <p className="text-[10px] font-black text-gray-800 dark:text-white truncate w-20">{topThree[1].name}</p>
                  <p className="text-[9px] font-bold text-primary">{topThree[1].points} pts</p>
              </div>
              <div className="w-20 h-20 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-t-[1.5rem] shadow-sm flex flex-col items-center pt-2">
                  <div className="w-1 h-8 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
              </div>
           </div>

           {/* 1st Place */}
           <div className="flex flex-col items-center z-10 -mb-4 animate-slide-up">
              <div className="relative mb-4">
                  <Crown className="w-10 h-10 text-yellow-400 absolute -top-8 left-1/2 -translate-x-1/2 drop-shadow-xl animate-bounce" />
                  <div className="w-24 h-24 rounded-[2rem] border-4 border-yellow-400 bg-white dark:bg-gray-800 p-1 relative shadow-2xl">
                      <img src={topThree[0].avatar} className="w-full h-full object-cover rounded-[1.5rem]" alt="1st" />
                      <div className="absolute -bottom-2 -right-2 w-9 h-9 bg-yellow-400 rounded-[1rem] flex items-center justify-center text-white text-sm font-black border-2 border-white dark:border-gray-900">1</div>
                  </div>
              </div>
              <div className="text-center mb-3">
                  <p className="text-sm font-black text-gray-900 dark:text-white">{topThree[0].name}</p>
                  <div className="flex items-center justify-center gap-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-current" />
                    <p className="text-xs font-black text-primary">{topThree[0].points} pts</p>
                  </div>
              </div>
              <div className="w-28 h-32 bg-white dark:bg-gray-900 border border-yellow-100 dark:border-yellow-900/20 rounded-t-[2.5rem] shadow-xl flex flex-col items-center pt-4">
                  <Trophy className="w-12 h-12 text-yellow-400/10" />
                  <span className="text-[8px] font-black text-yellow-500/40 uppercase tracking-widest mt-2">Champion</span>
              </div>
           </div>

           {/* 3rd Place */}
           <div className="flex flex-col items-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="w-16 h-16 rounded-3xl border-2 border-orange-300 bg-white dark:bg-gray-800 p-1 mb-3 relative shadow-xl">
                  <img src={topThree[2].avatar} className="w-full h-full object-cover rounded-2xl" alt="3rd" />
                  <div className="absolute -bottom-2 -right-2 w-7 h-7 bg-orange-400 rounded-xl flex items-center justify-center text-white text-xs font-black border-2 border-white dark:border-gray-900">3</div>
              </div>
              <div className="text-center mb-2">
                  <p className="text-[10px] font-black text-gray-800 dark:text-white truncate w-20">{topThree[2].name}</p>
                  <p className="text-[9px] font-bold text-primary">{topThree[2].points} pts</p>
              </div>
              <div className="w-20 h-16 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-t-[1.5rem] shadow-sm flex flex-col items-center pt-2">
                  <div className="w-1 h-4 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
              </div>
           </div>
        </div>
      )}

      {/* List Section */}
      <div className="px-4 space-y-3 pb-32">
         {loading ? (
            <div className="py-20 flex flex-col items-center gap-4 opacity-40">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <p className="text-xs font-black uppercase tracking-widest dark:text-white">جاري حساب الترتيب...</p>
            </div>
         ) : (
            others.map((student) => (
                <div key={student.id} className="bg-white dark:bg-gray-900 p-4 rounded-3xl flex items-center justify-between shadow-sm border border-gray-50 dark:border-gray-800 group hover:border-primary/20 transition-all">
                   <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-800 p-0.5 overflow-hidden border dark:border-gray-700">
                            <img src={student.avatar} className="w-full h-full object-cover rounded-[0.9rem]" alt={student.name} />
                        </div>
                        <div className="absolute -top-1 -left-1 w-5 h-5 bg-white dark:bg-gray-800 rounded-lg shadow-sm flex items-center justify-center text-[10px] font-black text-gray-400 border dark:border-gray-700">
                            {student.level}
                        </div>
                      </div>
                      <div className="text-right">
                         <h4 className="text-sm font-black text-gray-800 dark:text-white group-hover:text-primary transition-colors">{student.name}</h4>
                         <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] font-black text-primary">{student.points.toLocaleString()} pts</span>
                            <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
                            <span className="text-[9px] font-bold text-gray-400 uppercase">{student.achievementsCount} Badges</span>
                         </div>
                      </div>
                   </div>
                   
                   <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border transition-all ${getRankBadge(student.rank)}`}>
                      {getBadgeIcon(student.rank) || <span className="text-xs font-black">#{student.rank}</span>}
                   </div>
                </div>
            ))
         )}
      </div>

      {/* Current User Fixed Bar */}
      {!loading && myRankInfo && (
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800 p-5 shadow-2xl z-50 rounded-t-[2.5rem]">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-2xl border-2 border-primary p-0.5 overflow-hidden">
                        <img src={userData?.user_photo || topThree[0]?.avatar} className="w-full h-full object-cover rounded-[0.9rem]" alt="Me" />
                    </div>
                    <div className="absolute -top-2 -right-2 bg-primary text-white text-[8px] font-black px-1.5 py-0.5 rounded-full border-2 border-white dark:border-gray-900">YOU</div>
                  </div>
                  <div className="text-right">
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-0.5">Current Standing</p>
                      <p className="text-base font-black text-gray-800 dark:text-white">{myRankInfo.points.toLocaleString()} <span className="text-[10px] text-primary">Points</span></p>
                  </div>
              </div>
              
              <div className="flex flex-col items-end gap-1">
                  <div className={`px-4 py-2 rounded-2xl border flex items-center gap-2 ${getRankBadge(myRankInfo.rank)}`}>
                      <span className="text-base font-black italic">#{myRankInfo.rank}</span>
                      {getBadgeIcon(myRankInfo.rank)}
                  </div>
                  {myRankInfo.diffToNext > 0 && (
                    <p className="text-[8px] font-black text-gray-400 text-right uppercase">
                        Need <span className="text-primary">{myRankInfo.diffToNext} pts</span> to beat <span className="text-gray-600 dark:text-gray-300">{myRankInfo.nextName}</span>
                    </p>
                  )}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default LeaderboardPage;
