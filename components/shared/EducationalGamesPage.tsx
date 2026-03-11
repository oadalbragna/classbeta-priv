import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Calculator, Trophy, Star, 
  Gamepad2, Loader2, ChevronLeft, Sparkles, Clock, Lock, CheckCircle2
} from 'lucide-react';
import { ref, onValue, query, orderByChild, limitToLast, get, update, set, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import GamePlayer from './games/GamePlayer';

interface EducationalGamesPageProps {
  onBack: () => void;
  userData?: any;
}

const EducationalGamesPage: React.FC<EducationalGamesPageProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [activeGameView, setActiveGameView] = useState<'menu' | 'series_selection' | 'playing'>('menu');
  const [loading, setLoading] = useState(true);
  const [games, setGames] = useState<any[]>([]);
  const [selectedGame, setSelectedGame] = useState<any>(null);
  const [selectedSeries, setSelectedSeries] = useState<any>(null);
  const [userProgress, setUserProgress] = useState<Record<string, any>>({});
  
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loadingLB, setLoadingLB] = useState(true);

  const currentUserUid = userData?.user_id || userData?.uid;
  const hubId = userData?.num_hub || userData?.private_school_data?.grade_id || 'global';

  // Derived Live Data: Ensuring selection and gameplay stay in sync with real-time Firebase state
  const currentLiveGame = games.find(g => g.id === selectedGame?.id);
  const currentLiveSeries = currentLiveGame?.series?.[selectedSeries?.id];

  // --- Fetch Games & Progress ---
  useEffect(() => {
    setLoading(true);
    const gamesRef = ref(db, `edu/games/data/${hubId}`);
    const progressRef = ref(db, `sys/users/progress/games/${currentUserUid}`);

    const unsubGames = onValue(gamesRef, (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
        // Filter for students: Show only Public and Soon
        const visibleList = list.filter(g => g.visibility === 'public' || g.visibility === 'soon');
        setGames(visibleList);
      } else {
        setGames([]);
      }
      setLoading(false);
    });

    const unsubProgress = onValue(progressRef, (snap) => {
      if (snap.exists()) setUserProgress(snap.val());
      else setUserProgress({});
    });

    return () => { unsubGames(); unsubProgress(); };
  }, [hubId, currentUserUid]);

  // --- Fetch Leaderboard ---
  useEffect(() => {
    setLoadingLB(true);
    const usersRef = ref(db, 'sys/users/profiles');
    const lbQuery = query(usersRef, orderByChild('point_user'), limitToLast(10));

    const unsub = onValue(lbQuery, (snapshot) => {
      if (snapshot.exists()) {
        const list = Object.entries(snapshot.val())
          .map(([uid, p]: [string, any]) => ({
            uid,
            name: p.display_name || 'طالب متفوق',
            points: parseInt(p.point_user || "0"),
            avatar: p.user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`
          }))
          .filter(p => p.points > 0)
          .sort((a, b) => b.points - a.points);
        setLeaderboard(list);
      }
      setLoadingLB(false);
    });
    return () => unsub();
  }, []);

  const isSeriesUnlocked = (gameId: string, seriesOrder: number) => {
    if (seriesOrder === 1) return true;
    const prevSeriesProgress = Object.values(userProgress[gameId] || {}).find((p: any) => p.order === seriesOrder - 1) as any;
    return prevSeriesProgress?.completed === true;
  };

  // --- Menu View ---
  if (activeGameView === 'menu') {
    return (
      <div className="w-full max-w-md mx-auto bg-[#F8FAFF] dark:bg-gray-950 min-h-screen p-6 animate-fade-in flex flex-col transition-colors duration-300">
         <div className="flex items-center justify-between mb-8">
            <button onClick={onBack} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-500 hover:text-primary transition-all active:scale-90">
               <ArrowRight className={`w-6 h-6 ${dir === 'rtl' ? '' : 'rotate-180'}`} />
            </button>
            <div className="bg-primary text-white px-5 py-2.5 rounded-[1.5rem] font-black shadow-lg flex items-center gap-2">
               <Trophy className="w-5 h-5 text-yellow-300" />
               <span>{userData?.point_user || 0} نقطة</span>
            </div>
         </div>

         <div className="text-center mb-8">
            <h1 className="text-3xl font-black text-gray-800 dark:text-white mb-2">عالم الألعاب 🎮</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest">Learn & Master Skills</p>
         </div>

         {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
         ) : (
            <div className="space-y-4 mb-10">
                {games.map(game => {
                    const isSoon = game.visibility === 'soon';
                    return (
                        <button 
                            key={game.id}
                            disabled={isSoon}
                            onClick={() => { setSelectedGame(game); setActiveGameView('series_selection'); }}
                            className={`w-full bg-white dark:bg-gray-900 p-1 rounded-[2.5rem] shadow-sm border border-gray-100 dark:border-gray-800 relative overflow-hidden group transition-all ${isSoon ? 'opacity-60 grayscale cursor-not-allowed' : 'active:scale-95'}`}
                        >
                            {game.coverUrl && (
                                <div className="absolute inset-0 z-0">
                                    <img src={game.coverUrl} className="w-full h-full object-cover opacity-20 group-hover:scale-105 transition-transform duration-700" />
                                    <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent dark:from-gray-900 dark:via-gray-900/90"></div>
                                </div>
                            )}

                            <div className="relative z-10 flex items-center gap-5 p-5">
                                <div className={`p-4 rounded-3xl text-3xl group-hover:scale-110 transition-transform shadow-inner ${game.coverUrl ? 'bg-white/50 backdrop-blur-md' : 'bg-primary/10'}`}>
                                    {isSoon ? <Clock className="w-8 h-8 text-orange-500" /> : (game.icon || '🎮')}
                                </div>
                                <div className="text-right flex-1">
                                    <h2 className="text-xl font-black text-gray-800 dark:text-white">{game.title} {isSoon && '(قريباً)'}</h2>
                                    <div className="flex items-center justify-end gap-2 mt-1">
                                        <span className={`text-[8px] font-black px-2 py-0.5 rounded-md uppercase ${game.difficulty === 'hard' ? 'bg-red-100 text-red-600' : game.difficulty === 'medium' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>
                                            {game.difficulty || 'Easy'}
                                        </span>
                                        <p className="text-gray-400 font-bold text-[10px] uppercase tracking-wider">{game.description}</p>
                                    </div>
                                </div>
                                {isSoon ? <Lock className="w-5 h-5 text-gray-300" /> : <ChevronLeft className={`w-5 h-5 text-gray-300 ${dir === 'rtl' ? '' : 'rotate-180'}`} />}
                            </div>
                        </button>
                    );
                })}
                
                {games.length === 0 && (
                    <div className="py-10 text-center opacity-50">
                        <Gamepad2 className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                        <p className="text-xs font-bold text-gray-400">لا توجد ألعاب متاحة حالياً</p>
                    </div>
                )}
            </div>
         )}

         {/* Mini Leaderboard */}
         <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-6 shadow-sm border border-gray-100 dark:border-gray-800 flex-1">
            <div className="flex justify-between items-center mb-5 px-2">
               <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Global Top 10</span>
               <h3 className="font-black text-gray-800 dark:text-white text-sm flex items-center gap-2">المتصدرون <Sparkles className="w-4 h-4 text-yellow-500 animate-pulse" /></h3>
            </div>

            <div className="space-y-3">
               {loadingLB ? (
                  <div className="py-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
               ) : leaderboard.length > 0 ? leaderboard.map((player, idx) => (
                  <div key={player.uid} className={`flex items-center justify-between p-3 rounded-2xl ${player.uid === currentUserUid ? 'bg-primary/5 border border-primary/20 shadow-sm' : 'bg-gray-50 dark:bg-gray-800/50'}`}>
                     <div className="text-left">
                        <span className="text-[10px] font-black text-primary">{player.points} pts</span>
                     </div>
                     <div className="flex items-center gap-3">
                        <div className="text-right">
                           <p className="text-[11px] font-black text-gray-800 dark:text-white">{player.name}</p>
                        </div>
                        <img src={player.avatar} className="w-9 h-9 rounded-xl object-cover border-2 border-white dark:border-gray-700" alt="" />
                        <span className={`text-[10px] font-black w-4 ${idx < 3 ? 'text-yellow-500' : 'text-gray-300'}`}>#{idx + 1}</span>
                     </div>
                  </div>
               )) : (
                   <p className="text-center py-10 text-[10px] text-gray-400 font-bold">لا يوجد متنافسون بعد</p>
               )}
            </div>
         </div>
      </div>
    );
  }

  if (activeGameView === 'series_selection' && currentLiveGame) {
      const seriesList = currentLiveGame.series ? Object.values(currentLiveGame.series).sort((a: any, b: any) => a.order - b.order) : [];
      
      return (
          <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen p-6 animate-fade-in flex flex-col">
              <div className="flex items-center justify-between mb-10">
                  <button onClick={() => setActiveGameView('menu')} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-500"><ArrowRight className={`w-6 h-6 ${dir === 'rtl' ? '' : 'rotate-180'}`} /></button>
                  <div className="text-right">
                      <h2 className="text-lg font-black text-gray-800 dark:text-white">{currentLiveGame.title}</h2>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">Series Progression</p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary text-2xl shadow-inner">{currentLiveGame.icon}</div>
              </div>

              <div className="space-y-4 flex-1">
                  {seriesList.map((series: any) => {
                      const unlocked = isSeriesUnlocked(currentLiveGame.id, series.order);
                      const completed = userProgress[currentLiveGame.id]?.[series.id]?.completed;

                      return (
                          <button 
                            key={series.id}
                            disabled={!unlocked}
                            onClick={() => { setSelectedSeries(series); setActiveGameView('playing'); }}
                            className={`w-full p-6 rounded-[2.5rem] border-2 transition-all flex items-center justify-between relative overflow-hidden group ${
                                unlocked 
                                ? 'bg-white dark:bg-gray-900 border-transparent shadow-sm hover:border-primary active:scale-95' 
                                : 'bg-gray-100 dark:bg-gray-800 border-transparent opacity-60 grayscale'
                            }`}
                          >
                              {!unlocked && <div className="absolute inset-0 bg-black/5 dark:bg-white/5 flex items-center justify-center z-10"><Lock className="w-8 h-8 text-gray-400" /></div>}
                              
                              <div className="flex items-center gap-4 text-right">
                                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black ${completed ? 'bg-green-500 text-white shadow-lg shadow-green-500/20' : 'bg-primary/10 text-primary'}`}>
                                      {completed ? <CheckCircle2 className="w-6 h-6" /> : series.order}
                                  </div>
                                  <div>
                                      <h3 className="font-black text-gray-800 dark:text-white text-base">{series.title}</h3>
                                      <div className="flex items-center gap-2">
                                          <p className="text-[10px] text-gray-400 font-bold uppercase">{series.challenges ? Object.keys(series.challenges).length : 0} Challenges</p>
                                          {completed && <span className="text-[8px] font-black text-green-500 bg-green-50 px-1.5 py-0.5 rounded uppercase">Done</span>}
                                      </div>
                                  </div>
                              </div>
                              
                              {unlocked && !completed && <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>}
                          </button>
                      );
                  })}
              </div>
          </div>
      );
  }

  if (activeGameView === 'playing' && currentLiveSeries) {
      return (
          <GamePlayer 
            game={currentLiveGame}
            series={currentLiveSeries}
            uid={currentUserUid}
            onComplete={async (score: number) => {
                // Update Progress
                const progressRef = ref(db, `sys/users/progress/games/${currentUserUid}/${selectedGame.id}/${selectedSeries.id}`);
                await set(progressRef, {
                    completed: true,
                    score,
                    order: selectedSeries.order,
                    timestamp: serverTimestamp()
                });
                
                // Update Global User Points
                const userRef = ref(db, `sys/users/profiles/${currentUserUid}`);
                const snap = await get(userRef);
                const currentPoints = parseInt(snap.val()?.point_user || "0");
                await update(userRef, { point_user: (currentPoints + score).toString() });

                setActiveGameView('series_selection');
            }}
            onBack={() => setActiveGameView('series_selection')}
          />
      );
  }

  return null;
};

export default EducationalGamesPage;
