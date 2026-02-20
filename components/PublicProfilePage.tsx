
import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, MapPin, Users, Star, MessageCircle, UserPlus, 
  BookOpen, Check, Share2, Award, MoreVertical, Flag, BellOff, 
  GraduationCap, Calendar, TrendingUp, Zap, LayoutGrid, CheckCircle2, ShieldCheck, Heart, UserMinus, UserCheck, X,
  Building2, PieChart, ShieldAlert, Trophy, Clock, Smile, Sparkles, Hash, Mail, Phone, Book, Palette, Globe, PenTool, Beaker, Atom, Activity,
  Loader2, Info, School, Layers, FileText, ClipboardList, Lock, EyeOff, thumbsUp, LogIn, Bookmark
} from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { auth, db } from '../firebase';
import { ref, update, get, serverTimestamp, set, onValue, remove, push } from 'firebase/database';
import { useTheme } from '../contexts/ThemeContext';

interface PublicProfilePageProps {
  onBack: () => void;
  onNavigateToChat?: (chatId: string) => void;
  profileData?: any;
}

const PublicProfilePage: React.FC<PublicProfilePageProps> = ({ onBack, onNavigateToChat, profileData: initialData }) => {
  const { dir } = useTheme();
  const [profile, setProfile] = useState<any>(initialData);
  const [friendStatus, setFriendStatus] = useState<'none' | 'sent' | 'received' | 'friends'>('none');
  const [activeTab, setActiveTab] = useState<'about' | 'activity' | 'academic'>('about');
  const [showMenu, setShowMenu] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [loading, setLoading] = useState(!initialData?.display_name);
  const [className, setClassName] = useState('');
  const [myUid, setMyUid] = useState<string | null>(null);

  // 1. جلب البيانات الكاملة والتحقق من هوية الزائر
  useEffect(() => {
    const targetUid = initialData?.user_id || initialData?.uid || initialData?.id;
    if (!targetUid) return;

    setMyUid(auth.currentUser?.uid || null);

    const profileRef = ref(db, `users/profiles/${targetUid}`);
    const unsub = onValue(profileRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setProfile({ ...data, id: targetUid });
        
        if (data.num_hub) {
            get(ref(db, `sch/levels/${data.num_hub}`)).then(lSnap => {
                if (lSnap.exists()) setClassName(lSnap.val().nm_ar);
            });
        }
      }
      setLoading(false);
    });

    return () => unsub();
  }, [initialData]);

  // 2. التحقق من علاقة الصداقة لتحديد مستوى الرؤية
  useEffect(() => {
    if (!auth.currentUser || !profile?.user_id) return;
    const currentMyUid = auth.currentUser.uid;
    const targetUid = profile.user_id;

    const friendsRef = ref(db, `engagement/social_graph/friends/${currentMyUid}/${targetUid}`);
    const unsubFriends = onValue(friendsRef, (snap) => {
        if (snap.exists()) setFriendStatus('friends');
        else {
            get(ref(db, `engagement/social_graph/requests/${targetUid}/${currentMyUid}`)).then(s => {
                if (s.exists()) setFriendStatus('sent');
                else {
                    get(ref(db, `engagement/social_graph/requests/${currentMyUid}/${targetUid}`)).then(r => {
                        if (r.exists()) setFriendStatus('received');
                        else setFriendStatus('none');
                    });
                }
            });
        }
    });

    return () => unsubFriends();
  }, [profile]);

  // 3. محرك الخصوصية (Privacy Engine)
  const canSee = (visibilityKey: string) => {
      if (!profile) return false;
      const level = profile[visibilityKey] || 'anyone';
      const isSelf = myUid === profile.user_id;
      const isFriend = friendStatus === 'friends';

      if (isSelf) return true;
      if (level === 'anyone') return true;
      if (level === 'friends' && isFriend) return true;
      return false; // level === 'only_me'
  };

  const isProfileLocked = useMemo(() => {
      if (!profile) return false;
      if (myUid === profile.user_id) return false;
      return profile.lock_visibility === 'only_me' && friendStatus !== 'friends';
  }, [profile, myUid, friendStatus]);

  // 4. تحديد التخصص بذكاء
  const stage = useMemo(() => {
    if (profile?.account_type === 'university' || profile?.is_type === 'university') return 'university';
    const hub = String(profile?.num_hub || '');
    if (hub.startsWith('1')) return 'primary';
    if (hub.startsWith('2')) return 'intermediate';
    if (hub.startsWith('3')) return 'secondary';
    return 'personal';
  }, [profile]);

  const ThemeConfig = {
    primary: { color: 'text-green-600', bg: 'bg-green-50', gradient: 'from-green-500 to-emerald-600', icon: <Smile className="w-5 h-5" />, label: 'ابتدائي' },
    intermediate: { color: 'text-orange-600', bg: 'bg-orange-50', gradient: 'from-orange-400 to-pink-500', icon: <Zap className="w-5 h-5" />, label: 'متوسط' },
    secondary: { color: 'text-blue-600', bg: 'bg-blue-50', gradient: 'from-blue-600 to-indigo-700', icon: <GraduationCap className="w-5 h-5" />, label: 'ثانوي' },
    university: { color: 'text-emerald-600', bg: 'bg-emerald-50', gradient: 'from-emerald-700 to-gray-900', icon: <Building2 className="w-5 h-5" />, label: 'جامعي' },
    personal: { color: 'text-purple-600', bg: 'bg-purple-50', gradient: 'from-purple-600 to-indigo-600', icon: <UserCheck className="w-5 h-5" />, label: 'مستخدم' }
  }[stage] || { color: 'text-gray-600', bg: 'bg-gray-50', gradient: 'from-gray-500 to-gray-700', icon: <UserCheck className="w-5 h-5" />, label: 'مستخدم' };

  // --- Functions ---
  const handleFriendAction = async () => {
    if (!auth.currentUser || !profile?.user_id) return;
    const targetUid = profile.user_id;
    if (myUid === targetUid) return;

    try {
        if (friendStatus === 'none') {
            await set(ref(db, `engagement/social_graph/requests/${targetUid}/${myUid}`), { fromUID: myUid, timestamp: serverTimestamp() });
        } else if (friendStatus === 'sent') {
            await remove(ref(db, `engagement/social_graph/requests/${targetUid}/${myUid}`));
        } else if (friendStatus === 'received') {
            const updates: any = {};
            updates[`engagement/social_graph/requests/${myUid}/${targetUid}`] = null;
            updates[`engagement/social_graph/friends/${myUid}/${targetUid}`] = { since: serverTimestamp() };
            updates[`engagement/social_graph/friends/${targetUid}/${myUid}`] = { since: serverTimestamp() };
            await update(ref(db), updates);
        } else if (friendStatus === 'friends') {
            if(!confirm('إلغاء الصداقة؟')) return;
            const updates: any = {};
            updates[`engagement/social_graph/friends/${myUid}/${targetUid}`] = null;
            updates[`engagement/social_graph/friends/${targetUid}/${myUid}`] = null;
            await update(ref(db), updates);
        }
    } catch (e) { console.error(e); }
  };

  const handleStartChat = async () => {
      const currentMyUid = auth.currentUser?.uid;
      const targetUid = profile?.user_id || profile?.id;
      if (!currentMyUid || !targetUid) return;
      
      const chatId = [currentMyUid, targetUid].sort().join('_');
      
      const metaRef = ref(db, `communication/private_chats/${chatId}/metadata`);
      const snap = await get(metaRef);
      
      if (!snap.exists()) {
          await set(metaRef, {
              participants: { [currentMyUid]: true, [targetUid]: true },
              createdAt: serverTimestamp(),
              lastUpdated: serverTimestamp(),
              lastMessage: 'بداية المحادثة',
              lastMessageSenderId: currentMyUid,
              chatType: 'private'
          });
          
          const firstMsgRef = push(ref(db, `communication/private_chats/${chatId}/messages`));
          await set(firstMsgRef, {
              text: 'بدأت المحادثة الآن',
              type: 'system',
              timestamp: serverTimestamp()
          });
      }

      if (onNavigateToChat) onNavigateToChat(chatId);
  };

  // التعديل رقم (80): توليد رابط الملف الشخصي باسم المستخدم
  const handleCopyProfileLink = () => {
    if (!profile?.username) return;
    const profileUrl = `${window.location.origin}/u/${profile.username}`;
    navigator.clipboard.writeText(profileUrl);
    alert('تم نسخ رابط الملف الشخصي: ' + profile.username);
    setShowMenu(false);
  };

  if (loading) return <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900"><Loader2 className="w-10 h-10 animate-spin text-primary" /><p className="text-xs font-black text-gray-400 mt-4 uppercase">Loading Digital Profile...</p></div>;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-10 animate-fade-in relative no-scrollbar overflow-y-auto" dir={dir}>
      
      <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type="user" targetName={profile.display_name} />

      {/* Header & Cover */}
      <div className="relative h-60 overflow-hidden">
         <img src={profile.cover || "https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=800&q=80"} alt="Cover" className="w-full h-full object-cover" />
         <div className={`absolute inset-0 bg-gradient-to-t ${ThemeConfig.gradient} opacity-40`}></div>
         <div className="absolute top-4 left-0 right-0 flex justify-between px-4 z-20">
            <button onClick={onBack} className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl text-white border border-white/10 active:scale-90 transition-all"><ArrowRight className="w-5 h-5 rotate-180" /></button>
            <div className="relative">
                <button onClick={() => setShowMenu(!showMenu)} className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl text-white border border-white/10 active:scale-90"><MoreVertical className="w-5 h-5" /></button>
            </div>
         </div>
      </div>

      {/* Profile Card Overlay */}
      <div className="px-5 -mt-24 relative z-10">
         <div className="bg-white dark:bg-gray-900 rounded-[2.8rem] p-6 shadow-2xl border border-gray-100 dark:border-gray-800 text-center relative overflow-hidden">
            
            <div className={`absolute top-0 right-0 ${ThemeConfig.bg} ${ThemeConfig.color} px-6 py-2.5 rounded-bl-[2.5rem] text-[10px] font-black uppercase tracking-widest border-l border-b border-gray-100 dark:border-gray-800 flex items-center gap-2 shadow-sm`}>
                {ThemeConfig.icon}
                {ThemeConfig.label}
            </div>

            <div className="flex flex-col items-center pt-6">
                <div className="relative mb-4">
                   <div className={`w-32 h-32 rounded-[2.5rem] p-1 bg-white dark:bg-gray-800 shadow-2xl border-4 border-gray-50 dark:border-gray-700 overflow-hidden transform rotate-2`}>
                      <img src={profile.user_photo} alt="Avatar" className="w-full h-full object-cover rounded-[2rem]" />
                   </div>
                   <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-white dark:border-gray-900 animate-pulse"></div>
                </div>
                
                <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
                   {profile.display_name}
                   {profile.is_verified && <CheckCircle2 className="w-5 h-5 text-blue-500 fill-blue-50" />}
                </h1>
                <p className="text-xs text-gray-400 font-black mt-1 dir-ltr opacity-60">@{profile.username}</p>
                
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                   {className && <span className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-[10px] px-4 py-1.5 rounded-full font-black border border-gray-200 dark:border-gray-700 shadow-sm">{className}</span>}
                   {profile.is_type === 'tetcher' && <span className="bg-blue-50 text-blue-600 text-[10px] px-4 py-1.5 rounded-full font-black border border-blue-100 shadow-sm flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> معلم ممارس</span>}
                </div>

                {/* Quick Stats Grid (4 Attributes) */}
                <div className="grid grid-cols-4 gap-2 w-full mt-8 border-t border-b border-gray-50 dark:border-gray-800 py-6">
                   <div className="text-center">
                      <span className="block text-sm font-black text-gray-800 dark:text-white">{profile.point_user || 0}</span>
                      <span className="text-[8px] text-gray-400 font-bold uppercase tracking-tighter">نقاطي</span>
                   </div>
                   <div className="text-center border-r dark:border-gray-800">
                      <span className="block text-sm font-black text-gray-800 dark:text-white">{profile.total_likes || 0}</span>
                      <span className="text-[8px] text-gray-400 font-bold uppercase tracking-tighter">إعجاب</span>
                   </div>
                   <div className="text-center border-r dark:border-gray-800">
                      <span className="block text-sm font-black text-gray-800 dark:text-white">{profile.total_saves || 0}</span>
                      <span className="text-[8px] text-gray-400 font-bold uppercase tracking-tighter">محفوظات</span>
                   </div>
                   <div className="text-center border-r dark:border-gray-800">
                      <span className="block text-sm font-black text-gray-800 dark:text-white">{profile.total_login || 0}</span>
                      <span className="text-[8px] text-gray-400 font-bold uppercase tracking-tighter">زيارة</span>
                   </div>
                </div>

                <div className="w-full flex gap-3 mt-8">
                   <button 
                     onClick={handleFriendAction}
                     className={`flex-1 py-4 rounded-2xl font-black text-xs shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 ${
                        friendStatus === 'friends' ? 'bg-gray-100 text-green-600' :
                        friendStatus === 'sent' ? 'bg-gray-50 text-gray-400' :
                        friendStatus === 'received' ? 'bg-blue-600 text-white' :
                        `bg-gray-900 text-white dark:bg-white dark:text-gray-900`
                     }`}
                   >
                      {friendStatus === 'friends' ? <><UserCheck className="w-4 h-4" /> أصدقاء</> :
                       friendStatus === 'sent' ? <><X className="w-4 h-4" /> إلغاء الطلب</> :
                       friendStatus === 'received' ? <><UserPlus className="w-4 h-4" /> قبول</> :
                       <><UserPlus className="w-4 h-4" /> إضافة صديق</>}
                   </button>
                   {canSee('msg_visibility') && (
                     <button onClick={handleStartChat} className="p-4 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl shadow-lg border border-blue-100 dark:border-blue-800 active:scale-95 transition-all">
                         <MessageCircle className="w-6 h-6" />
                     </button>
                   )}
                </div>
            </div>
         </div>
      </div>

      {/* Main Content Area */}
      <div className="px-5 mt-8">
         {isProfileLocked ? (
             <div className="bg-white dark:bg-gray-900 p-10 rounded-[3rem] text-center border-2 border-dashed border-gray-200 dark:border-gray-800 animate-slide-up flex flex-col items-center">
                 <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 text-gray-400">
                    <Lock className="w-10 h-10" />
                 </div>
                 <h3 className="text-lg font-black text-gray-800 dark:text-white mb-2">هذا الملف الشخصي مقفل</h3>
                 <p className="text-xs text-gray-400 font-bold leading-relaxed px-4">قام المستخدم بقفل ملفه الشخصي، يمكنك رؤية المزيد فقط عند قبول طلب الصداقة.</p>
                 <button onClick={handleFriendAction} className="mt-8 text-primary font-black text-xs hover:underline flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    إرسال طلب صداقة للفتح
                 </button>
             </div>
         ) : (
             <>
                 <div className="flex bg-white dark:bg-gray-900 p-1.5 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm mb-8">
                    {[
                       { id: 'about', label: 'حول', icon: <Info className="w-4 h-4" /> },
                       { id: 'academic', label: 'الأكاديمي', icon: <BookOpen className="w-4 h-4" /> },
                       { id: 'activity', label: 'النشاط', icon: <TrendingUp className="w-4 h-4" /> }
                    ].map(tab => (
                       <button 
                         key={tab.id}
                         onClick={() => setActiveTab(tab.id as any)}
                         className={`flex-1 py-3.5 rounded-[1.5rem] text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === tab.id ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl' : 'text-gray-400'}`}
                       >
                          {tab.icon}
                          {tab.label}
                       </button>
                    ))}
                 </div>

                 {activeTab === 'about' && (
                    <div className="space-y-4 animate-slide-up">
                       <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm text-right relative">
                          <h3 className="font-black text-gray-800 dark:text-white text-xs mb-3 flex items-center justify-end gap-2"><FileText className="w-4 h-4 text-primary" /> النبذة التعريفية</h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-bold">{profile.bio && profile.bio !== 'default' ? profile.bio : 'لا توجد نبذة تعريفية متاحة حالياً.'}</p>
                       </div>
                       
                       <div className="grid grid-cols-1 gap-3">
                          {canSee('email_visibility') && (
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border shadow-sm flex items-center justify-between">
                                <span className="text-[10px] font-black dark:text-white">{profile.user_email}</span>
                                <div className="flex items-center gap-3">
                                   <span className="text-[9px] text-gray-400 font-bold uppercase">البريد</span>
                                   <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center"><Mail className="w-4 h-4" /></div>
                                </div>
                            </div>
                          )}
                          {canSee('phone_visibility') && profile.phone_number && (
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border shadow-sm flex items-center justify-between">
                                <span className="text-[10px] font-black dark:text-white dir-ltr">{profile.phone_number}</span>
                                <div className="flex items-center gap-3">
                                   <span className="text-[9px] text-gray-400 font-bold uppercase">الهاتف</span>
                                   <div className="w-8 h-8 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-500 flex items-center justify-center"><Phone className="w-4 h-4" /></div>
                                </div>
                            </div>
                          )}
                          {canSee('birthday_visibility') && profile.birthday && (
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border shadow-sm flex items-center justify-between">
                                <span className="text-[10px] font-black dark:text-white">{profile.birthday}</span>
                                <div className="flex items-center gap-3">
                                   <span className="text-[9px] text-gray-400 font-bold uppercase">تاريخ الميلاد</span>
                                   <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center"><Calendar className="w-4 h-4" /></div>
                                </div>
                            </div>
                          )}
                       </div>
                    </div>
                 )}

                 {activeTab === 'academic' && (
                    <div className="space-y-5 animate-slide-up pb-10">
                        {stage === 'university' ? (
                            <div className="space-y-4">
                                <div className="bg-emerald-900 text-white p-6 rounded-[2.5rem] shadow-xl text-center relative overflow-hidden">
                                    <span className="text-[10px] font-black uppercase opacity-60 tracking-widest">المعدل التراكمي (GPA)</span>
                                    <h2 className="text-5xl font-black mt-2 tracking-tighter">{profile.cgpa || '3.85'}</h2>
                                    <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
                                </div>
                                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.8rem] border shadow-sm space-y-4">
                                    <h4 className="text-right font-black text-[10px] text-gray-400 mb-2 uppercase tracking-[0.2em]">المسار الأكاديمي</h4>
                                    {[
                                        { label: 'الكلية', val: profile.university_data?.college_id || 'الطب والجراحة', icon: <School className="w-4 h-4" /> },
                                        { label: 'القسم', val: profile.university_data?.department_id || 'الطب البشري', icon: <Layers className="w-4 h-4" /> },
                                        { label: 'الدفعة', val: profile.batch_number || '21', icon: <Users className="w-4 h-4" /> }
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                                            <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                                                {item.icon}
                                                <span className="text-xs font-black">{item.val}</span>
                                            </div>
                                            <span className="text-[10px] text-gray-400 font-black">{item.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : stage === 'primary' ? (
                            <div className="space-y-4">
                                <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-xl text-center relative overflow-hidden">
                                    <h3 className="font-black text-gray-800 dark:text-white text-base mb-6">حصالة النجوم 🌟</h3>
                                    <div className="flex justify-center gap-3 mb-8">
                                        {[1,2,3,4,5].map(i => <Star key={i} className={`w-10 h-10 ${i <= 4 ? 'text-yellow-400 fill-yellow-400 animate-pulse' : 'text-gray-100 dark:text-gray-800'}`} />)}
                                    </div>
                                    <div className="bg-green-50 dark:bg-green-900/20 py-5 rounded-[2rem] text-green-700 dark:text-green-300 font-black text-3xl">
                                        {profile.point_user || 0} نقطة
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm text-center">
                                        <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-3" />
                                        <span className="block font-black text-gray-800 dark:text-white text-xs">الأول على الفصل</span>
                                    </div>
                                    <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm text-center">
                                        <Award className="w-8 h-8 text-blue-500 mx-auto mb-3" />
                                        <span className="block font-black text-gray-800 dark:text-white text-xs">وسام المثابرة</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-gray-900 p-7 rounded-[2.8rem] border shadow-xl relative overflow-hidden">
                                <div className={`absolute top-0 right-0 w-2 h-full ${stage === 'secondary' ? 'bg-blue-600' : 'bg-orange-500'}`}></div>
                                <div className="flex justify-between items-end">
                                    <div className="text-left">
                                        <span className="text-5xl font-black text-gray-800 dark:text-white">96%</span>
                                        <p className="text-[10px] text-gray-400 font-black uppercase mt-1">الالتزام بالواجبات</p>
                                    </div>
                                    <div className="text-right">
                                        <h3 className="font-black text-gray-800 dark:text-white text-sm">معدل الإنجاز</h3>
                                        <p className="text-[10px] text-gray-400 font-bold mt-1 bg-gray-50 dark:bg-gray-800 px-3 py-1 rounded-full border">مستوى: متفوق</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                 )}

                 {activeTab === 'activity' && (
                    <div className="text-center py-24 opacity-30 flex flex-col items-center">
                       <Activity className="w-20 h-20 text-gray-400 mb-6" />
                       <p className="text-sm font-black text-gray-500 uppercase tracking-[0.3em]">لا يوجد نشاط اجتماعي حديث</p>
                    </div>
                 )}
             </>
         )}
      </div>

      {/* Fixed Context Menu */}
      {showMenu && (
        <div className="fixed inset-0 z-50 bg-black/10" onClick={() => setShowMenu(false)}>
           <div className="absolute top-16 right-4 w-56 bg-white dark:bg-gray-800 rounded-[2rem] shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden animate-scale-in origin-top-right">
              <button onClick={handleCopyProfileLink} className="w-full p-4 text-right text-xs font-black hover:bg-gray-50 flex items-center justify-end gap-3 dark:text-white border-b dark:border-gray-700">
                <Share2 className="w-4 h-4 text-gray-400" />
                نسخ رابط الملف الشخصي
              </button>
              <button onClick={() => setIsReportOpen(true)} className="w-full p-4 text-right text-xs font-black hover:bg-red-50 text-red-500 flex items-center justify-end gap-3"><Flag className="w-4 h-4" /> إبلاغ عن المستخدم</button>
           </div>
        </div>
      )}
    </div>
  );
};

export default PublicProfilePage;
