
import React, { useState, useEffect } from 'react';
import { Gamepad2, Zap, BrainCircuit, Bookmark, PlayCircle, Loader2, AlertCircle } from 'lucide-react';
import { ref, onValue, query, orderByChild } from 'firebase/database';
import { db, auth } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface EntertainmentPageProps {
  onNavigate: (page: string) => void;
  userData?: any;
}

const EntertainmentPage: React.FC<EntertainmentPageProps> = ({ onNavigate, userData }) => {
  const { t, dir } = useTheme();
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const uid = userData?.user_id || auth.currentUser?.uid;
    
    if (!uid) {
        setLoading(false);
        return;
    }

    // Updated Path: users/library/{uid}
    const libraryRef = ref(db, `sys/users/library/${uid}`);
    const libraryQuery = query(libraryRef, orderByChild('savedAt')); 

    const unsubscribe = onValue(libraryQuery, (snapshot) => {
      try {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const formattedItems = Object.entries(data).map(([key, value]: [string, any]) => ({
            id: key,
            ...value
          })).reverse();
          
          setSavedItems(formattedItems);
        } else {
          setSavedItems([]);
        }
        setError(null);
      } catch (err) {
        console.error("Data Processing Error:", err);
        setError(t('error'));
      } finally {
        setLoading(false);
      }
    }, (firebaseError) => {
      console.error("Firebase Sync Error:", firebaseError);
      setError(t('error'));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [t, userData]);

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-white dark:bg-gray-900 min-h-screen transition-colors duration-300" dir={dir}>
      
      {/* Header & Title */}
      <div 
        onClick={() => onNavigate('wallet')}
        className={`bg-gradient-to-bl ${dir === 'rtl' ? 'from-primary to-green-600' : 'from-green-600 to-primary'} rounded-2xl p-5 text-white shadow-lg mb-6 relative overflow-hidden cursor-pointer transform transition-transform hover:scale-[1.02]`}
      >
        <div className={`absolute top-0 ${dir === 'rtl' ? 'left-0' : 'right-0'} w-32 h-32 bg-white/10 rounded-full ${dir === 'rtl' ? '-ml-10' : '-mr-10'} -mt-10 blur-2xl`}></div>
        <div className="relative z-10 flex justify-between items-start">
           <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
             <Bookmark className="w-6 h-6 text-white" />
           </div>
           <div className="text-start">
             <h2 className="text-2xl font-black mb-1">{t('saved')}</h2>
             <p className="text-xs opacity-90 font-bold">{t('saved_desc')}</p>
           </div>
        </div>
      </div>

      {/* Saved Library Section */}
      <div className="mb-8">
        <h2 className={`font-bold text-gray-800 dark:text-white mb-4 text-lg flex items-center justify-start gap-2`}>
            <Bookmark className="w-5 h-5 text-primary" />
            <span>{t('my_library')}</span>
        </h2>
        
        {loading ? (
            <div className="flex justify-center py-10">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
        ) : error ? (
            <div className="text-center py-8 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-800 flex flex-col items-center">
                <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
                <p className="text-red-600 dark:text-red-400 text-xs font-bold">{error}</p>
            </div>
        ) : savedItems.length > 0 ? (
          <div className="space-y-3 animate-fade-in">
            {savedItems.map((item) => (
              <div 
                key={item.id}
                onClick={() => onNavigate('lecture-view')}
                className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3 rounded-xl flex gap-3 shadow-sm hover:border-primary/50 transition-colors cursor-pointer"
              >
                 <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 relative">
                    <img src={item.image || "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=200"} alt={item.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                        <PlayCircle className="w-8 h-8 text-white opacity-80" />
                    </div>
                 </div>
                 <div className="flex-1 text-start flex flex-col justify-between">
                    <div>
                        <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-1">{item.title}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-bold">{item.instructor || 'ClassEdu'}</p>
                    </div>
                    
                    {item.progress > 0 ? (
                        <div className="mt-2">
                            <div className="flex justify-between text-[10px] text-gray-400 mb-1 font-bold">
                                <span>{item.progress}%</span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                                <div className="h-full bg-primary" style={{ width: `${item.progress}%` }}></div>
                            </div>
                        </div>
                    ) : (
                        <div className={`mt-2 flex ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
                            <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full font-black">START</span>
                        </div>
                    )}
                 </div>
              </div>
            ))}
            <button 
                onClick={() => onNavigate('course-market')}
                className="w-full py-3 text-sm text-primary font-black bg-primary/5 dark:bg-primary/10 rounded-xl border border-dashed border-primary/30 hover:bg-primary/10 transition-colors"
            >
                {t('browse_more')}
            </button>
          </div>
        ) : (
            <div className="text-center py-8 bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                <Bookmark className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 dark:text-gray-400 text-sm font-bold">{t('no_saved')}</p>
                <button onClick={() => onNavigate('course-market')} className="text-primary text-xs font-black mt-2 hover:underline">{t('course_market')}</button>
            </div>
        )}
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800 my-6"></div>

      {/* Entertainment / Games Section */}
      <h2 className={`font-bold text-gray-800 dark:text-white mb-4 text-lg flex items-center justify-start gap-2`}>
        <Gamepad2 className="w-5 h-5 text-gray-400" />
        <span>{t('edu_games')}</span>
      </h2>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl border border-purple-100 dark:border-purple-800 flex flex-col items-center text-center">
           <div className="w-12 h-12 bg-purple-100 dark:bg-purple-800/50 rounded-full flex items-center justify-center mb-3 text-purple-600 dark:text-purple-400">
             <BrainCircuit className="w-6 h-6" />
           </div>
           <h3 className="font-bold text-gray-700 dark:text-gray-200 text-sm">{t('iq_challenge')}</h3>
           <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 font-bold">{t('iq_desc')}</p>
           <button 
             onClick={() => onNavigate('quiz-page')}
             className="mt-3 bg-purple-600 text-white text-xs py-1.5 px-4 rounded-full w-full active:scale-95 transition-transform font-black"
            >
              {t('play')}
            </button>
        </div>

        <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl border border-orange-100 dark:border-orange-800 flex flex-col items-center text-center">
           <div className="w-12 h-12 bg-orange-100 dark:bg-orange-800/50 rounded-full flex items-center justify-center mb-3 text-orange-600 dark:text-orange-400">
             <Zap className="w-6 h-6" />
           </div>
           <h3 className="font-bold text-gray-700 dark:text-gray-200 text-sm">{t('quick_wit')}</h3>
           <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 font-bold">{t('quick_wit_desc')}</p>
           <button 
             onClick={() => onNavigate('quiz-page')}
             className="mt-3 bg-orange-500 text-white text-xs py-1.5 px-4 rounded-full w-full active:scale-95 transition-transform font-black"
           >
             {t('play')}
           </button>
        </div>
      </div>

    </div>
  );
};

export default EntertainmentPage;
