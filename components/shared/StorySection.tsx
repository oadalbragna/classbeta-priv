
import React, { useEffect, useState } from 'react';
import { Plus, Loader2, Sparkles } from 'lucide-react';
import { ref, onValue, query, orderByChild } from 'firebase/database';
import { db } from '../../firebase';
import { StoryItem } from '../../types';

interface StorySectionProps {
  onViewStory: (stories: StoryItem[], startIndex: number) => void;
  onCreateStory: () => void;
  currentUser: any;
}

const StorySection: React.FC<StorySectionProps> = ({ onViewStory, onCreateStory, currentUser }) => {
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storiesRef = ref(db, 'comm/engagement/stories');
    const q = query(storiesRef, orderByChild('timestamp'));

    const unsub = onValue(q, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const now = Date.now();
        const activeStories = Object.entries(data)
          .map(([id, val]: [string, any]) => ({ id, ...val }))
          .filter(s => s.timestamp > now - 86400000)
          .sort((a, b) => b.timestamp - a.timestamp);
        
        setStories(activeStories);
      } else {
        setStories([]);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const userGroups = stories.reduce((acc: any, story) => {
    if (!acc[story.uid]) acc[story.uid] = [];
    acc[story.uid].push(story);
    return acc;
  }, {});

  const sortedUsers = Object.keys(userGroups).sort((a, b) => {
      const myId = currentUser?.user_id || currentUser?.uid;
      if (a === myId) return -1;
      if (b === myId) return 1;
      return 0;
  });

  return (
    <div className="flex gap-4 overflow-x-auto no-scrollbar py-6 px-2">
      {/* زر إضافة قصة بتصميم مميز */}
      <div className="flex flex-col items-center gap-2 shrink-0">
        <button 
          onClick={onCreateStory}
          className="w-16 h-16 rounded-[1.8rem] bg-gradient-to-tr from-primary to-secondary p-0.5 shadow-lg active:scale-90 transition-all group"
        >
          <div className="w-full h-full rounded-[1.6rem] bg-white dark:bg-gray-900 flex items-center justify-center relative overflow-hidden">
            {currentUser?.user_photo ? (
               <img src={currentUser.user_photo} className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform" alt="Me" />
            ) : (
               <Plus className="w-6 h-6 text-primary" />
            )}
            <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
               <Plus className="w-6 h-6 text-primary group-hover:rotate-90 transition-transform" />
            </div>
          </div>
        </button>
        <span className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-tighter">قصتك</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center px-4">
          <Loader2 className="w-6 h-6 animate-spin text-primary opacity-20" />
        </div>
      ) : (
        sortedUsers.map(uid => {
          const userStories = userGroups[uid];
          const firstStory = userStories[0];
          const myId = currentUser?.user_id || currentUser?.uid;
          const allViewed = userStories.every((s: any) => s.views?.[myId]);

          return (
            <div 
              key={uid} 
              onClick={() => onViewStory(userStories, 0)}
              className="flex flex-col items-center gap-2 shrink-0 cursor-pointer animate-fade-in group"
            >
              <div className={`w-16 h-16 rounded-[1.8rem] p-0.5 transition-all duration-500 ${
                  allViewed 
                  ? 'bg-gray-200 dark:bg-gray-800' 
                  : 'bg-gradient-to-tr from-primary via-secondary to-green-400 p-[2px] shadow-md shadow-primary/20'
              }`}>
                <div className="w-full h-full rounded-[1.6rem] bg-white dark:bg-gray-900 p-0.5 overflow-hidden">
                    <img 
                      src={firstStory.userAvatar} 
                      className="w-full h-full rounded-[1.4rem] object-cover group-hover:scale-110 transition-transform duration-700" 
                      alt={firstStory.userName} 
                    />
                </div>
              </div>
              <div className="flex flex-col items-center">
                  <span className="text-[10px] font-black text-gray-700 dark:text-gray-300 truncate w-16 text-center leading-tight">
                    {uid === myId ? 'أنت' : firstStory.userName.split(' ')[0]}
                  </span>
                  {!allViewed && <div className="w-1 h-1 bg-primary rounded-full mt-1 animate-pulse"></div>}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default StorySection;
