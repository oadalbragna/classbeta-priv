import React, { useState } from 'react';
import { 
  ArrowRight, MessageCircle, UserPlus, Check, Share2, Award, MoreVertical, Flag, 
  GraduationCap, TrendingUp, UserCheck, X, Building2, Layers, Mail, Phone, 
  Info, School, FileText, Lock, QrCode, Search, ChevronLeft, BookOpen, Globe, 
  ShieldCheck, Star, MapPin, Trophy, Gift, Rocket, Sparkles, Smile, Heart
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface PrimaryProfileProps {
  profile: any;
  friendStatus: string;
  onBack: () => void;
  onFriendAction: () => void;
  onChat: () => void;
  canSee: (key: string) => boolean;
  isLocked: boolean;
}

const PrimaryProfilePage: React.FC<PrimaryProfileProps> = ({
  profile, friendStatus, onBack, onFriendAction, onChat, canSee, isLocked
}) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'fun' | 'academic'>('fun');

  return (
    <div className="w-full max-w-md mx-auto bg-blue-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-x-hidden no-scrollbar font-sans" dir={dir}>
      
      {/* Playful Header */}
      <div className="relative h-72 overflow-hidden bg-gradient-to-br from-blue-400 via-blue-500 to-indigo-600">
         {/* Animated Stars Backdrop */}
         <div className="absolute inset-0 opacity-20">
            {[...Array(15)].map((_, i) => (
              <Star key={i} className="absolute text-white animate-pulse" style={{ top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`, width: `${Math.random() * 20 + 10}px` }} />
            ))}
         </div>
         <div className="absolute inset-0 bg-gradient-to-t from-blue-50 dark:from-gray-950 to-transparent opacity-80"></div>
         
         <div className="absolute top-8 left-0 right-0 flex justify-between px-6 z-20">
            <button onClick={onBack} className="w-12 h-12 flex items-center justify-center bg-white/20 backdrop-blur-md rounded-2xl text-white border border-white/30 active:scale-90 shadow-xl">
              <ChevronLeft className={`w-6 h-6 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </button>
         </div>

         <div className="absolute bottom-16 left-0 right-0 text-center px-6">
            <div className="relative inline-block group">
               <div className="absolute inset-0 bg-yellow-400 rounded-[2.5rem] blur-2xl opacity-50 group-hover:opacity-100 transition-opacity"></div>
               <div className="relative w-36 h-36 rounded-[2.8rem] p-1.5 bg-white overflow-hidden shadow-2xl border-4 border-white transform hover:rotate-2 transition-transform">
                  <img src={profile.user_photo} alt="Kid Avatar" className="w-full h-full object-cover rounded-[2.2rem]" />
               </div>
               <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-yellow-400 rounded-2xl border-4 border-white dark:border-gray-950 shadow-lg flex items-center justify-center animate-bounce">
                  <Sparkles className="w-5 h-5 text-white" />
               </div>
            </div>
         </div>
      </div>

      {/* Identity Card */}
      <div className="px-6 -mt-10 relative z-10">
         <div className="bg-white dark:bg-gray-900 rounded-[3rem] p-8 shadow-2xl text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-3xl -mr-12 -mt-12"></div>
            
            <h1 className="text-3xl font-black text-blue-900 dark:text-white mb-1">{profile.display_name}</h1>
            <p className="text-sm font-black text-blue-400 opacity-60 uppercase tracking-widest">Super Student 🚀</p>

            {/* Stars Collection */}
            <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 p-6 rounded-[2.5rem] border border-blue-100 dark:border-blue-800 shadow-inner">
               <h3 className="text-blue-900 dark:text-blue-200 text-sm font-black mb-4">حصالة النجوم الرقمية ✨</h3>
               <div className="flex justify-center gap-3 mb-6">
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className={`p-2 rounded-2xl ${i <= 4 ? 'bg-yellow-400 text-white shadow-lg shadow-yellow-200' : 'bg-gray-100 dark:bg-gray-800 text-gray-300'}`}>
                       <Star className={`w-6 h-6 ${i <= 4 ? 'fill-white' : ''}`} />
                    </div>
                  ))}
               </div>
               <div className="text-4xl font-black text-blue-900 dark:text-white">
                  {profile.point_user || 0}
                  <span className="text-xs uppercase ml-3 tracking-widest opacity-60">نقطة بطل</span>
               </div>
            </div>

            {/* Fun Stats Grid */}
            <div className="grid grid-cols-2 gap-4 mt-8">
               <div className="bg-green-50 dark:bg-green-900/20 p-5 rounded-[2.5rem] border border-green-100 dark:border-green-800 flex flex-col items-center">
                  <div className="w-10 h-10 bg-green-500 rounded-2xl flex items-center justify-center text-white mb-3 shadow-lg shadow-green-100">
                     <Trophy className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black text-green-600 uppercase">الأول على الفصل</span>
               </div>
               <div className="bg-red-50 dark:bg-red-900/20 p-5 rounded-[2.5rem] border border-red-100 dark:border-red-800 flex flex-col items-center">
                  <div className="w-10 h-10 bg-red-500 rounded-2xl flex items-center justify-center text-white mb-3 shadow-lg shadow-red-100">
                     <Heart className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black text-red-600 uppercase">محبوب الجميع</span>
               </div>
            </div>

            {/* Playful Actions */}
            <div className="flex gap-4 mt-10">
               <button 
                 onClick={onFriendAction}
                 className={`flex-1 py-5 rounded-[2rem] font-black text-sm flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl ${
                   friendStatus === 'friends' ? 'bg-green-500 text-white shadow-green-200' :
                   friendStatus === 'sent' ? 'bg-gray-100 text-gray-400' :
                   friendStatus === 'received' ? 'bg-blue-500 text-white shadow-blue-200' :
                   'bg-blue-600 text-white shadow-blue-300'
                 }`}
               >
                 {friendStatus === 'friends' ? <><UserCheck className="w-5 h-5" /> أصدقاء الأبطال</> : <><UserPlus className="w-5 h-5" /> كن صديقي</>}
               </button>
               {canSee('msg_visibility') && (
                 <button onClick={onChat} className="p-5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-[2rem] shadow-xl active:scale-95 border border-blue-100">
                    <MessageCircle className="w-7 h-7" />
                 </button>
               )}
            </div>
         </div>
      </div>

      {/* Bottom Content Sections */}
      <div className="px-6 mt-10 pb-10">
         <div className="bg-white dark:bg-gray-900 rounded-[3rem] p-8 shadow-sm border border-slate-100 dark:border-gray-800">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-lg font-black text-blue-900 dark:text-white flex items-center gap-3">
                  <Rocket className="w-6 h-6 text-blue-500" /> رحلتي التعليمية
               </h3>
               <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500">
                  <Smile className="w-5 h-5" />
               </div>
            </div>
            
            <div className="space-y-6">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-yellow-50 rounded-2xl flex items-center justify-center text-yellow-500 border border-yellow-100">
                        <Gift className="w-6 h-6" />
                     </div>
                     <div>
                        <span className="block text-xs font-black text-slate-800 dark:text-white">الهدايا المفتوحة</span>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">4 جوائز تم الفوز بها</p>
                     </div>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-slate-200" />
               </div>
               <div className="flex items-center justify-between opacity-50 grayscale">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-100">
                        <Lock className="w-6 h-6" />
                     </div>
                     <div>
                        <span className="block text-xs font-black text-slate-800 dark:text-white">مستوى العباقرة</span>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">يتطلب 500 نقطة للفتح</p>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Fun Badge at bottom */}
         <div className="mt-12 flex flex-col items-center opacity-40">
            <div className="w-16 h-1 bg-blue-200 rounded-full mb-6"></div>
            <img src="https://i.ibb.co/TxDkzjFk/banner.png" alt="ClassEdu" className="h-6 object-contain" />
            <p className="text-[9px] font-black text-blue-400 uppercase tracking-[0.4em] mt-3">Hero Digital Card</p>
         </div>
      </div>

      <style>{`
        .animate-bounce { animation: bounce 2s infinite; }
        @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
      `}</style>
    </div>
  );
};

export default PrimaryProfilePage;