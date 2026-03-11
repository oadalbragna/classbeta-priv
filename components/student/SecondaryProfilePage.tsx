import React, { useState } from 'react';
import { 
  ArrowRight, MessageCircle, UserPlus, Check, Share2, Award, MoreVertical, Flag, 
  GraduationCap, TrendingUp, UserCheck, X, Building2, Layers, Mail, Phone, 
  Info, School, FileText, Lock, QrCode, Search, ChevronLeft, BookOpen, Globe, 
  ShieldCheck, Star, MapPin, Trophy, Clock, Zap, Activity, CheckCircle2
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface SecondaryProfileProps {
  profile: any;
  friendStatus: string;
  onBack: () => void;
  onFriendAction: () => void;
  onChat: () => void;
  canSee: (key: string) => boolean;
  isLocked: boolean;
  stage: string;
}

const SecondaryProfilePage: React.FC<SecondaryProfileProps> = ({
  profile, friendStatus, onBack, onFriendAction, onChat, canSee, isLocked, stage
}) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'info' | 'academic'>('info');

  return (
    <div className="w-full max-w-md mx-auto bg-slate-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-x-hidden no-scrollbar font-sans" dir={dir}>
      
      {/* High-Tech Academic Header */}
      <div className="relative h-64 overflow-hidden bg-slate-900">
         <div className="absolute inset-0 opacity-20">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(15,113,67,0.3),transparent_70%)] animate-pulse"></div>
         </div>
         <div className="absolute inset-0 bg-gradient-to-t from-slate-50 dark:from-gray-950 to-transparent"></div>
         
         {/* Navigation */}
         <div className="absolute top-8 left-0 right-0 flex justify-between px-6 z-20">
            <button onClick={onBack} className="w-12 h-12 flex items-center justify-center bg-white/10 backdrop-blur-xl rounded-2xl text-white border border-white/20 active:scale-90 transition-all">
              <ChevronLeft className={`w-6 h-6 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </button>
            <button className="w-12 h-12 flex items-center justify-center bg-white/10 backdrop-blur-xl rounded-2xl text-white border border-white/20 active:scale-90">
              <MoreVertical className="w-5 h-5" />
            </button>
         </div>
      </div>

      {/* Main Profile Bento Section */}
      <div className="px-6 -mt-24 relative z-10 space-y-4">
         
         {/* Identity Tile */}
         <div className="bg-white dark:bg-gray-900 rounded-[3rem] p-8 shadow-2xl border border-white/50 dark:border-gray-800 flex flex-col items-center">
            <div className="relative mb-6">
               <div className="w-32 h-32 rounded-[2.5rem] p-1 bg-gradient-to-br from-primary via-emerald-400 to-teal-500 overflow-hidden shadow-2xl transform hover:rotate-2 transition-transform duration-500">
                  <img src={profile.user_photo} alt="Student Avatar" className="w-full h-full object-cover rounded-[2.2rem] bg-white dark:bg-gray-900 border-4 border-white dark:border-gray-900" />
               </div>
               <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 rounded-2xl border-4 border-white dark:border-gray-950 shadow-lg flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
               </div>
            </div>

            <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
               {profile.display_name}
               {profile.is_verified && <CheckCircle2 className="w-5 h-5 text-blue-500 fill-blue-50" />}
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1 dir-ltr">@{profile.username}</p>
            
            <div className="mt-4 flex flex-wrap justify-center gap-2">
               <span className="bg-primary/10 text-primary text-[10px] font-black px-4 py-2 rounded-2xl border border-primary/10 uppercase tracking-wider">{stage === 'secondary' ? 'Secondary' : 'Intermediate'}</span>
               {profile.is_type === 'tetcher' && <span className="bg-blue-50 text-blue-600 text-[10px] font-black px-4 py-2 rounded-2xl border border-blue-100 flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5" /> معلم ممارس</span>}
            </div>
         </div>

         {/* Quick Actions Grid */}
         <div className="grid grid-cols-4 gap-4">
            <button 
              onClick={onFriendAction}
              className={`col-span-3 py-5 rounded-[2.5rem] font-black text-sm flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl ${
                friendStatus === 'friends' ? 'bg-white dark:bg-gray-800 text-green-600 border border-green-100 dark:border-gray-700' :
                friendStatus === 'sent' ? 'bg-slate-50 text-slate-400' :
                friendStatus === 'received' ? 'bg-blue-600 text-white' :
                'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xl'
              }`}
            >
              {friendStatus === 'friends' ? <><UserCheck className="w-5 h-5" /> أصدقاء</> : <><UserPlus className="w-5 h-5" /> إضافة صديق</>}
            </button>
            <button 
              onClick={onChat}
              className="col-span-1 bg-primary text-white rounded-[2.5rem] flex items-center justify-center active:scale-95 shadow-xl shadow-primary/20"
            >
               <MessageCircle className="w-6 h-6" />
            </button>
         </div>

         {/* Core Stats Bento */}
         <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-24 h-24 bg-primary/20 rounded-full blur-3xl group-hover:bg-primary/40 transition-colors"></div>
               <span className="block text-[9px] font-black uppercase opacity-40 tracking-[0.3em] mb-4">Achievement</span>
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary rounded-2xl flex items-center justify-center shadow-lg"><Zap className="w-5 h-5" /></div>
                  <span className="text-2xl font-black">96%</span>
               </div>
               <p className="text-[8px] font-black opacity-40 mt-3 uppercase tracking-widest">Success Rate</p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-gray-800 shadow-sm">
               <span className="block text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Education</span>
               <div className="flex items-center gap-3 text-slate-900 dark:text-white">
                  <div className="w-10 h-10 bg-slate-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center text-slate-400"><School className="w-5 h-5" /></div>
                  <span className="text-[11px] font-black">Grade 11</span>
               </div>
               <p className="text-[8px] font-black text-slate-400 mt-3 uppercase tracking-widest">Scientific Track</p>
            </div>
         </div>

         {/* Content Area */}
         <div className="bg-white dark:bg-gray-900 rounded-[3rem] p-8 shadow-sm border border-slate-100 dark:border-gray-800">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><Activity className="w-5 h-5" /></div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">Bio & Info</h3>
               </div>
            </div>
            
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bold mb-8">
               {profile.bio && profile.bio !== 'default' ? profile.bio : 'هذا الملف الشخصي يتبع المسار التعليمي المتقدم لعام 2025.'}
            </p>

            <div className="space-y-4">
               {[
                 { show: canSee('email_visibility'), label: 'Email', val: profile.user_email, icon: <Mail className="w-4 h-4" /> },
                 { show: canSee('phone_visibility') && profile.phone_number, label: 'Phone', val: profile.phone_number, icon: <Phone className="w-4 h-4" /> }
               ].filter(i => i.show).map((item, i) => (
                 <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-gray-800/50 rounded-2xl border border-slate-100/50 dark:border-gray-700">
                    <span className="text-[11px] font-black text-slate-800 dark:text-white">{item.val}</span>
                    <div className="text-slate-300">{item.icon}</div>
                 </div>
               ))}
            </div>
         </div>

         {/* Brand Footer */}
         <div className="pt-20 pb-10 text-center opacity-30">
            <div className="flex items-center justify-center gap-2 mb-2 grayscale">
               <img src="https://i.ibb.co/TxDkzjFk/banner.png" alt="ClassEdu" className="h-6 object-contain" />
            </div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.5em]">Future Leader Identity</p>
         </div>

      </div>

      <style>{`
        .animate-pulse { animation: pulse 3s infinite; }
        @keyframes pulse { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.5; } }
      `}</style>
    </div>
  );
};

export default SecondaryProfilePage;