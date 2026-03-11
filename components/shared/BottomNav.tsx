import React from 'react';
import { Settings, Calendar, Bookmark, MessageCircle, User, Home, BookOpen } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const { t } = useTheme();

  // Optimized RTL Order: Home and Docs on the right, Settings and Calendar on the left
  const navItems = [
    { id: 'home', icon: Home, label: t('home') },
    { id: 'docs', icon: BookOpen, label: t('docs') },
    { id: 'chat', icon: MessageCircle, label: t('chat') },
    { id: 'profile', icon: User, label: t('profile') },
    { id: 'saved', icon: Bookmark, label: t('saved') },
    { id: 'calendar', icon: Calendar, label: t('calendar') },
    { id: 'admin-menu', icon: Settings, label: t('settings') },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-100 dark:border-gray-800 pb-safe z-40 transition-transform duration-300">
      <div className="flex justify-around items-center px-1 py-2 md:py-3 max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center gap-1 transition-all p-2 rounded-xl active:scale-90 ${
                isActive 
                  ? 'text-primary' 
                  : 'text-gray-400 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <Icon 
                className={`w-6 h-6 ${isActive ? 'fill-primary/20' : ''}`} 
                strokeWidth={isActive ? 2.5 : 2} 
              />
              <span className={`text-[9px] font-black ${isActive ? 'text-primary' : 'text-gray-400'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;