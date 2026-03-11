import React, { useState } from 'react';
import { 
  ArrowRight, MessageCircle, UserPlus, Check, Share2, Award, MoreVertical, Flag, 
  GraduationCap, TrendingUp, UserCheck, X, Building2, Layers, Mail, Phone, 
  Info, School, FileText, Lock, QrCode, Search, ChevronLeft, BookOpen, Globe, 
  Briefcase, Landmark, ShieldCheck, Star, MapPin, FileCheck
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface UniversityProfileProps {
  profile: any;
  friendStatus: string;
  onBack: () => void;
  onFriendAction: () => void;
  onChat: () => void;
  canSee: (key: string) => boolean;
  isLocked: boolean;
  onCopyLink: () => void;
  onReport: () => void;
}

const UniversityProfilePage: React.FC<UniversityProfileProps> = ({
  profile, friendStatus, onBack, onFriendAction, onChat, canSee, isLocked, onCopyLink, onReport
}) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'overview' | 'academic' | 'social'>('overview');

  // استخراج الهوية البصرية (في الواقع يتم جلبها من قاعدة البيانات)
  const uniBranding = profile.university_data?.branding || {
    primaryColor: '#0F7143', // لون الجامعة الافتراضي
    secondaryColor: '#047857',
    logo: 'https://i.ibb.co/TxDkzjFk/banner.png'
  };

  const collegeBranding = profile.university_data?.college_branding || {
    accentColor: '#2563eb', // لون الكلية الخاص (مثلاً الطب)
    buildingPhoto: 'https://images.unsplash.com/photo-1562774053-701939374585?w=800&q=80',
    collegeLogo: 'https://cdn-icons-png.flaticon.com/512/2942/2942789.png'
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-950 min-h-screen pb-24 relative overflow-x-hidden no-scrollbar font-sans" dir={dir} style={{ '--uni-main': uniBranding.primaryColor } as any}>
      
      {/* 1. University Frame Layer (The Backdrop) */}
      <div className="relative h-96 overflow-hidden">
         {/* College Building Photo - The Primary Visual Identity */}
         <img 
           src={collegeBranding.buildingPhoto} 
           alt="College Building" 
           className="w-full h-full object-cover transform scale-105" 
         />
         {/* Dynamic Gradient Overlay based on College Color */}
         <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 dark:from-gray-950 dark:via-transparent to-transparent"></div>
         <div 
            className="absolute inset-0 opacity-60" 
            style={{ background: `linear-gradient(to bottom, transparent, ${collegeBranding.accentColor}22)` }}
         ></div>

         {/* Navigation & ClassEdu Branding */}
         <div className="absolute top-8 left-0 right-0 flex justify-between items-center px-6 z-20">
            <button onClick={onBack} className="w-11 h-11 flex items-center justify-center bg-white/20 backdrop-blur-xl rounded-2xl text-white border border-white/30 shadow-2xl active:scale-90 transition-all">
              <ChevronLeft className={`w-6 h-6 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex flex-col items-end">
               <img src="https://i.ibb.co/TxDkzjFk/banner.png" alt="ClassEdu" className="h-5 object-contain brightness-0 invert opacity-80" />
               <span className="text-[7px] font-black text-white/60 tracking-[0.3em] uppercase mt-1">Platform Partner</span>
            </div>
         </div>

         {/* University Logo (The Institutional Frame) */}
         <div className="absolute top-24 left-6 flex items-center gap-3 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 shadow-2xl">
            <div className="w-6 h-6 bg-white rounded-lg p-1">
               <img src={uniBranding.logo} alt="Uni Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-[9px] font-black text-white uppercase tracking-wider">{profile.university_data?.university_id || 'State University'}</span>
         </div>
      </div>

      {/* 2. College Identity Layer (The Floating Core) */}
      <div className="px-6 -mt-32 relative z-10">
         <div className="bg-white/80 dark:bg-gray-900/90 backdrop-blur-2xl rounded-[3rem] p-8 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.15)] border border-white dark:border-gray-800 text-center relative overflow-hidden">
            
            {/* College Specific Logo Floating */}
            <div className="absolute -top-4 -right-4 w-20 h-20 bg-white dark:bg-gray-800 rounded-full p-4 shadow-xl border border-gray-50 dark:border-gray-700 animate-float">
               <img src={collegeBranding.collegeLogo} alt="College Logo" className="w-full h-full object-contain" />
            </div>

            <div className="flex flex-col items-center">
               <div className="relative mb-6">
                  <div 
                    className="w-32 h-32 rounded-[2.8rem] p-1 shadow-2xl transform rotate-3 transition-transform hover:rotate-0 duration-500"
                    style={{ background: `linear-gradient(135deg, ${uniBranding.primaryColor}, ${collegeBranding.accentColor})` }}
                  >
                     <img src={profile.user_photo} alt="Avatar" className="w-full h-full object-cover rounded-[2.5rem] border-4 border-white dark:border-gray-900" />
                  </div>
                  <div 
                    className="absolute -bottom-2 -right-2 w-10 h-10 rounded-2xl border-4 border-white dark:border-gray-900 shadow-lg flex items-center justify-center"
                    style={{ backgroundColor: collegeBranding.accentColor }}
                  >
                     <GraduationCap className="w-5 h-5 text-white" />
                  </div>
               </div>

               <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center justify-center gap-2">
                  {profile.display_name}
                  {profile.is_verified && <div className="bg-blue-500 text-white p-0.5 rounded-full"><Check className="w-3 h-3 stroke-[4]" /></div>}
               </h1>
               <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Student at</span>
                  <span className="text-[10px] font-black px-3 py-1 rounded-full text-white" style={{ backgroundColor: collegeBranding.accentColor }}>
                     {profile.university_data?.college_id || 'Medical College'}
                  </span>
               </div>
            </div>

            {/* Quick Stats Integrated with Branding */}
            <div className="grid grid-cols-3 gap-3 mt-10">
               <div className="p-4 rounded-[2rem] bg-slate-50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700">
                  <span className="block text-[8px] font-black text-slate-400 uppercase mb-1">GPA</span>
                  <span className="text-xl font-black text-slate-900 dark:text-white" style={{ color: collegeBranding.accentColor }}>{profile.cgpa || '3.85'}</span>
               </div>
               <div className="p-4 rounded-[2rem] text-white shadow-lg" style={{ backgroundColor: uniBranding.primaryColor }}>
                  <span className="block text-[8px] font-black uppercase opacity-60 mb-1">Points</span>
                  <span className="text-xl font-black">{profile.point_user || 0}</span>
               </div>
               <div className="p-4 rounded-[2rem] bg-slate-50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700">
                  <span className="block text-[8px] font-black text-slate-400 uppercase mb-1">Rank</span>
                  <span className="text-xl font-black text-slate-900 dark:text-white">#12</span>
               </div>
            </div>

            {/* Actions with College Accent */}
            <div className="flex flex-col gap-3 mt-10">
               <button 
                 onClick={onFriendAction}
                 className="w-full py-5 rounded-3xl font-black text-xs text-white shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-3"
                 style={{ background: `linear-gradient(135deg, ${uniBranding.primaryColor}, ${collegeBranding.accentColor})` }}
               >
                 {friendStatus === 'friends' ? <UserCheck className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                 {friendStatus === 'friends' ? 'أصدقاء أكاديميين' : 'تواصل جامعياً'}
               </button>
               
               <button 
                 onClick={() => {
                    // Navigate to results with student ID
                    (window as any).handleNavigate?.('results', { targetStudentId: profile.university_data?.student_id });
                 }}
                 className="w-full py-4 rounded-3xl font-black text-[10px] text-gray-600 dark:text-gray-300 border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-emerald-500 hover:text-emerald-600 transition-all flex items-center justify-center gap-2"
               >
                 <FileCheck className="w-4 h-4" />
                 استعلام عن النتيجة الأكاديمية
               </button>
            </div>
         </div>
      </div>

      {/* 3. Detailed Academic Content Area */}
      <div className="px-6 mt-10">
         <div className="flex bg-white dark:bg-gray-900 p-2 rounded-[2.5rem] flex gap-2 shadow-sm border border-slate-50 dark:border-gray-800">
            {['overview', 'academic', 'social'].map(tab => (
               <button 
                 key={tab}
                 onClick={() => setActiveTab(tab as any)}
                 className={`flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400'}`}
               >
                  {tab}
               </button>
            ))}
         </div>

         <div className="mt-8">
            {isLocked ? (
                <div className="bg-white dark:bg-gray-900 p-10 rounded-[2.5rem] text-center border-2 border-dashed border-slate-100 dark:border-gray-800 shadow-sm">
                   <Lock className="w-12 h-12 text-emerald-600 mx-auto mb-4 opacity-20" />
                   <h3 className="text-sm font-black text-slate-900 dark:text-white">الملف مقيد أكاديمياً</h3>
                   <p className="text-[10px] text-slate-400 font-bold mt-2">يرجى الاتصال بالمستخدم لرؤية كامل المسار الأكاديمي.</p>
                </div>
            ) : (
                <div className="space-y-4">
                   {activeTab === 'overview' && (
                      <div className="animate-slide-up space-y-4">
                         <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-slate-100 dark:border-gray-800 shadow-sm">
                            <h4 className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-3">Professional Bio</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bold">
                               {profile.bio && profile.bio !== 'default' ? profile.bio : 'لا توجد بيانات تعريفية مهنية متوفرة حالياً.'}
                            </p>
                         </div>
                         <div className="grid grid-cols-1 gap-3">
                            {canSee('email_visibility') && (
                               <div className="bg-white dark:bg-gray-900 p-5 rounded-3xl border border-slate-100 dark:border-gray-800 flex items-center justify-between">
                                  <span className="text-[11px] font-black text-slate-800 dark:text-white">{profile.user_email}</span>
                                  <Mail className="w-4 h-4 text-emerald-600 opacity-40" />
                               </div>
                            )}
                            {profile.university_data?.college_id && (
                                <div className="bg-white dark:bg-gray-900 p-5 rounded-3xl border border-slate-100 dark:border-gray-800 flex items-center justify-between">
                                  <span className="text-[11px] font-black text-slate-800 dark:text-white">{profile.university_data.college_id}</span>
                                  <Building2 className="w-4 h-4 text-emerald-600 opacity-40" />
                               </div>
                            )}
                         </div>
                      </div>
                   )}

                   {activeTab === 'academic' && (
                      <div className="animate-slide-up space-y-4">
                         <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl"></div>
                            <h4 className="text-[10px] font-black opacity-40 uppercase tracking-[0.3em] mb-4">Academic Progression</h4>
                            <div className="flex items-center gap-6">
                               <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-2xl">
                                  <Award className="w-8 h-8 text-white" />
                               </div>
                               <div>
                                  <span className="text-2xl font-black">Dean's List</span>
                                  <p className="text-[9px] font-bold opacity-50 mt-1 uppercase">Spring Semester 2025</p>
                               </div>
                            </div>
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white dark:bg-gray-900 p-6 rounded-[2rem] border border-slate-100 dark:border-gray-800 text-center">
                               <Layers className="w-6 h-6 text-emerald-600 mx-auto mb-3" />
                               <span className="text-[9px] font-black text-slate-400 uppercase">Department</span>
                               <p className="text-[11px] font-black mt-1 dark:text-white">{profile.university_data?.department_id || 'N/A'}</p>
                            </div>
                            <div className="bg-white dark:bg-gray-900 p-6 rounded-[2rem] border border-slate-100 dark:border-gray-800 text-center">
                               <Briefcase className="w-6 h-6 text-emerald-600 mx-auto mb-3" />
                               <span className="text-[9px] font-black text-slate-400 uppercase">Batch Year</span>
                               <p className="text-[11px] font-black mt-1 dark:text-white">{profile.batch_number || '2021'}</p>
                            </div>
                         </div>
                      </div>
                   )}
                </div>
            )}
         </div>

         {/* Brand Watermark in Footer */}
         <div className="mt-20 pb-12 flex flex-col items-center opacity-20 grayscale">
            <img src={uniBranding.logo} alt="Uni" className="h-8 object-contain mb-3" />
            <p className="text-[7px] font-black text-slate-500 uppercase tracking-[0.5em]">Institutional Identity Verified</p>
         </div>
      </div>

      <style>{`
         @keyframes float { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
         .animate-float { animation: float 5s ease-in-out infinite; }
         .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.23, 1, 0.32, 1); }
         @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default UniversityProfilePage;