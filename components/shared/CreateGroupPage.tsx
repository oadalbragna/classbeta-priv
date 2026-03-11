
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, ArrowLeft, Camera, Lock, Unlock, Users, Globe, 
  EyeOff, CheckCircle2, Image as ImageIcon, Loader2, Shield, 
  MessageSquare, Settings, Crown, Pin, UserPlus, Check, Search, Link as LinkIcon, Plus, X, UploadCloud, Tag, BookOpen, Zap, ClipboardList
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, push, set, serverTimestamp, get, query, orderByChild, equalTo, update } from 'firebase/database';
import { db, auth } from '../../firebase';

interface CreateGroupPageProps {
  onBack: () => void;
}

type Step = 'info' | 'settings' | 'members';
type GroupCategory = 'academic' | 'recreational' | 'exams' | 'other';

const CreateGroupPage: React.FC<CreateGroupPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [currentStep, setCurrentStep] = useState<Step>('info');
  const [loading, setLoading] = useState(false);
  const [fetchingUsers, setFetchingUsers] = useState(false);

  // Group Details
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GroupCategory>('academic');
  const [coverImage, setCoverImage] = useState<string | null>(null);

  // Image Upload State
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public');
  const [joinMethod, setJoinMethod] = useState<'open' | 'approval' | 'passcode'>('open');
  const [passcode, setPasscode] = useState('');
  
  const [onlyAdminsTalk, setOnlyAdminsTalk] = useState(false);
  const [onlyAdminsPin, setOnlyAdminsPin] = useState(false);
  const [allowMemberInvite, setAllowMemberInvite] = useState(true);

  // Member Selection
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<Record<string, 'member' | 'admin'>>({});
  const [memberSearch, setMemberSearch] = useState('');
  const [manualUsername, setManualUsername] = useState('');

  const getCurrentUid = () => {
    const localUser = localStorage.getItem('classedu_user');
    return localUser ? JSON.parse(localUser).uid : null;
  };

  const uploadGroupImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
    const chatId = '1086351274';

    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('photo', file);

    try {
      const response = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();

      if (data.ok) {
        const photos = data.result.photo;
        const fileId = photos[photos.length - 1].file_id;

        const fileData = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
        const fileRes = await fileData.json();

        if (fileRes.ok) {
          const directUrl = `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`;
          setCoverImage(directUrl);
        }
      }
    } catch (err) {
      console.error("Telegram Upload Error:", err);
    } finally {
      setIsUploadingImage(false);
    }
  };

  useEffect(() => {
    if (currentStep === 'members') {
      const fetchList = async () => {
        setFetchingUsers(true);
        const uid = getCurrentUid();
        const profilesRef = ref(db, 'sys/users/profiles');
        const snap = await get(profilesRef);
        if (snap.exists()) {
          const list = Object.entries(snap.val())
            .filter(([id, u]: any) => id !== uid)
            .map(([id, u]: any) => ({ id, name: u.display_name, username: u.username, avatar: u.user_photo }));
          setAvailableUsers(list);
        }
        setFetchingUsers(false);
      };
      fetchList();
    }
  }, [currentStep]);

  const addByUsername = async () => {
    if (!manualUsername.trim()) return;
    setFetchingUsers(true);
    const q = query(ref(db, 'sys/users/profiles'), orderByChild('username'), equalTo(manualUsername.toLowerCase().trim()));
    const snap = await get(q);
    if (snap.exists()) {
      const uid = Object.keys(snap.val())[0];
      const userData = snap.val()[uid];
      if (uid === getCurrentUid()) return alert("لا يمكنك إضافة نفسك");
      
      setSelectedMembers(prev => ({ ...prev, [uid]: 'member' }));
      if (!availableUsers.find(u => u.id === uid)) {
        setAvailableUsers(prev => [...prev, { id: uid, name: userData.display_name, username: userData.username, avatar: userData.user_photo }]);
      }
      setManualUsername('');
    } else {
      alert("لم يتم العثور على مستخدم بهذا الاسم");
    }
    setFetchingUsers(false);
  };

  const handleCreate = async () => {
    const uid = getCurrentUid();
    if (!groupName || !uid) return;

    // Validation: Mandatory password for private groups
    if (privacy === 'private' && !passcode.trim()) {
        alert("يرجى إدخال كلمة سر للمجموعة الخاصة لإتمام عملية الإنشاء");
        return;
    }

    setLoading(true);
    
    try {
      const newGroupRef = push(ref(db, 'comm/groups'));
      const groupId = newGroupRef.key;
      const inviteCode = Math.random().toString(36).substring(2, 10).toUpperCase();

      // Ensure creator is added as an Admin member
      const membersObj: any = { 
          [uid]: { 
              role: 'admin', 
              joinedAt: serverTimestamp(),
              isCreator: true 
          } 
      };

      // Add selected members
      Object.entries(selectedMembers).forEach(([mid, role]) => {
        membersObj[mid] = { role, joinedAt: serverTimestamp() };
      });

      const groupData = {
        metadata: {
          name: groupName,
          description,
          category,
          icon: coverImage || `https://api.dicebear.com/7.x/identicon/svg?seed=${groupId}`,
          createdBy: uid,
          lastUpdated: serverTimestamp(),
          lastMessage: 'تم إنشاء المجموعة',
          inviteLink: `${window.location.origin}/join/${groupId}?code=${inviteCode}`,
          inviteCode
        },
        members: membersObj,
        settings: {
          privacy,
          joinMethod: privacy === 'private' ? 'passcode' : joinMethod,
          passcode: privacy === 'private' ? passcode : (joinMethod === 'passcode' ? passcode : null),
          permissions: {
            send: onlyAdminsTalk ? 'admins' : 'everyone',
            pin: onlyAdminsPin ? 'admins' : 'everyone',
            invite: allowMemberInvite ? 'everyone' : 'admins'
          }
        }
      };

      await set(newGroupRef, groupData);
      alert("تم إنشاء المجموعة بنجاح! كود الدعوة: " + inviteCode);
      onBack();
    } catch (e) {
      console.error(e);
      alert("فشل إنشاء المجموعة");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = availableUsers.filter(u => u.name.toLowerCase().includes(memberSearch.toLowerCase()) || u.username.toLowerCase().includes(memberSearch.toLowerCase()));

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-900 min-h-screen pb-24 animate-fade-in relative flex flex-col" dir={dir}>
      <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 sticky top-0 z-20 shadow-sm border-b dark:border-gray-800">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />}
        </button>
        <h1 className="text-lg font-black text-gray-800 dark:text-white">إنشاء مجموعة</h1>
        <div className="w-9"></div>
      </div>

      <div className="flex px-6 py-4 justify-between relative">
         {['البيانات', 'الإعدادات', 'الأعضاء'].map((l, i) => (
             <div key={i} className="flex flex-col items-center gap-1.5 z-10">
                 <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${ (currentStep === 'info' && i === 0) || (currentStep === 'settings' && i === 1) || (currentStep === 'members' && i === 2) ? 'bg-primary text-white scale-125 shadow-lg' : 'bg-gray-100 dark:bg-gray-800 text-gray-400' }`}>{i+1}</div>
                 <span className={`text-[9px] font-black ${ (currentStep === 'info' && i === 0) || (currentStep === 'settings' && i === 1) || (currentStep === 'members' && i === 2) ? 'text-primary' : 'text-gray-400' }`}>{l}</span>
             </div>
         ))}
         <div className="absolute top-8 left-12 right-12 h-0.5 bg-gray-100 dark:bg-gray-800 -z-0"></div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
        {currentStep === 'info' && (
          <div className="space-y-6 animate-slide-up">
             <div className="flex flex-col items-center">
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={uploadGroupImage} />
                <div 
                    onClick={() => !isUploadingImage && fileInputRef.current?.click()}
                    className="relative w-32 h-32 bg-gray-50 dark:bg-gray-800 rounded-[2.5rem] border-2 border-dashed border-primary/30 flex flex-col items-center justify-center text-gray-400 cursor-pointer overflow-hidden group hover:border-primary transition-all"
                >
                    {isUploadingImage ? (
                        <div className="flex flex-col items-center gap-2">
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                            <span className="text-[8px] font-black text-primary uppercase">جاري الرفع...</span>
                        </div>
                    ) : coverImage ? (
                        <img src={coverImage} className="w-full h-full object-cover group-hover:opacity-50 transition-opacity" alt="Preview" />
                    ) : (
                        <>
                            <UploadCloud className="w-8 h-8 text-primary/40 group-hover:scale-110 transition-transform mb-1" />
                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">رفع أيقونة</span>
                        </>
                    )}
                    {coverImage && !isUploadingImage && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Camera className="w-6 h-6 text-white" />
                        </div>
                    )}
                </div>
             </div>

             <div className="space-y-4">
                <div>
                   <label className="block text-right text-[10px] font-black text-gray-400 mb-1 px-1 uppercase tracking-widest">اسم المجموعة</label>
                   <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="مثال: طلاب البرمجة - المستوى الأول" className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-sm font-bold dark:text-white outline-none focus:ring-1 focus:ring-primary/40 transition-all shadow-inner" />
                </div>
                
                <div>
                   <label className="block text-right text-[10px] font-black text-gray-400 mb-1 px-1 uppercase tracking-widest">تصنيف المجموعة</label>
                   <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'academic', label: 'أكاديمية', icon: <BookOpen className="w-3 h-3" /> },
                        { id: 'recreational', label: 'ترفيهية', icon: <Zap className="w-3 h-3" /> },
                        { id: 'exams', label: 'اختبارات', icon: <ClipboardList className="w-3 h-3" /> },
                        { id: 'other', label: 'أخرى', icon: <Tag className="w-3 h-3" /> }
                      ].map(cat => (
                        <button 
                          key={cat.id} 
                          onClick={() => setCategory(cat.id as GroupCategory)}
                          className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 transition-all ${category === cat.id ? 'border-primary bg-primary/5 text-primary' : 'border-gray-50 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 text-gray-500'}`}
                        >
                           {cat.icon}
                           <span className="text-[10px] font-black">{cat.label}</span>
                        </button>
                      ))}
                   </div>
                </div>

                <div>
                   <label className="block text-right text-[10px] font-black text-gray-400 mb-1 px-1 uppercase tracking-widest">وصف المجموعة</label>
                   <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="عن ماذا تتحدث هذه المجموعة؟" className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-sm font-bold dark:text-white outline-none h-28 resize-none focus:ring-1 focus:ring-primary/40 transition-all shadow-inner" />
                </div>
             </div>
          </div>
        )}

        {currentStep === 'settings' && (
          <div className="space-y-6 animate-slide-up">
             <div className="bg-blue-50 dark:bg-blue-900/10 p-5 rounded-[2.5rem] border border-blue-100 dark:border-blue-800 flex items-center justify-between">
                <div className="text-right">
                   <h4 className="text-sm font-black text-blue-700 dark:text-blue-400">رابط الدعوة المباشر</h4>
                   <p className="text-[10px] text-blue-500 font-bold leading-tight">سيتم توليد رابط فريد للمجموعة تلقائياً</p>
                </div>
                <div className="w-12 h-12 bg-white dark:bg-gray-800 rounded-2xl flex items-center justify-center text-blue-500 shadow-sm"><LinkIcon className="w-6 h-6" /></div>
             </div>
             
             <div className="space-y-3">
                <h3 className="text-right text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">صلاحيات المجموعة</h3>
                <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                   <div className="text-right">
                      <span className="block text-xs font-bold text-gray-800 dark:text-white">مجموعة خاصة</span>
                      <p className="text-[9px] text-gray-400">لن تظهر في نتائج البحث العام</p>
                   </div>
                   <input type="checkbox" className="toggle toggle-primary toggle-sm" checked={privacy === 'private'} onChange={e => setPrivacy(e.target.checked ? 'private' : 'public')} />
                </div>

                {/* Show Passcode input only for private groups */}
                {privacy === 'private' && (
                    <div className="p-4 bg-primary/5 rounded-2xl border border-primary/20 animate-fade-in">
                        <label className="block text-right text-[10px] font-black text-primary mb-2 uppercase">كلمة السر المطلوبة للإنشاء *</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                value={passcode} 
                                onChange={e => setPasscode(e.target.value)} 
                                className="w-full p-3 bg-white dark:bg-gray-800 rounded-xl text-center font-black border border-primary/30 outline-none" 
                                placeholder="أدخل كلمة سر للمجموعة"
                            />
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary opacity-50" />
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                   <div className="text-right">
                      <span className="block text-xs font-bold text-gray-800 dark:text-white">قناة إرسال فقط</span>
                      <p className="text-[9px] text-gray-400">المشرفون فقط هم من يستطيعون التحدث</p>
                   </div>
                   <input type="checkbox" className="toggle toggle-primary toggle-sm" checked={onlyAdminsTalk} onChange={e => setOnlyAdminsTalk(e.target.checked)} />
                </div>
             </div>
          </div>
        )}

        {currentStep === 'members' && (
          <div className="space-y-4 animate-slide-up">
             <div className="flex gap-2">
                <input value={manualUsername} onChange={e => setManualUsername(e.target.value)} placeholder="أضف بالـ Username..." className="flex-1 p-4 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl text-xs font-bold outline-none dark:text-white" />
                <button onClick={addByUsername} className="p-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl active:scale-95 transition-all shadow-lg"><Plus className="w-5 h-5" /></button>
             </div>
             
             <div className="relative">
                <input value={memberSearch} onChange={e => setMemberSearch(e.target.value)} placeholder="بحث في الطلاب..." className="w-full p-4 pr-11 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl text-xs font-bold outline-none dark:text-white shadow-sm" />
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
             </div>

             <div className="space-y-2 max-h-64 overflow-y-auto no-scrollbar pb-10">
                {fetchingUsers ? <div className="py-10 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : filteredUsers.map(u => (
                  <div key={u.id} onClick={() => { setSelectedMembers(prev => { const n = {...prev}; if(n[u.id]) delete n[u.id]; else n[u.id] = 'member'; return n; }); }} className={`p-3 rounded-2xl flex items-center gap-3 border transition-all cursor-pointer ${selectedMembers[u.id] ? 'border-primary bg-primary/5 shadow-inner' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 shadow-sm'}`}>
                     <img src={u.avatar} className="w-10 h-10 rounded-full border border-gray-50" />
                     <div className="text-start flex-1">
                        <p className="text-xs font-black text-gray-800 dark:text-white">{u.name}</p>
                        <p className="text-[9px] text-gray-400 font-mono">@{u.username}</p>
                     </div>
                     <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedMembers[u.id] ? 'bg-primary border-primary' : 'border-gray-200'}`}>
                        {selectedMembers[u.id] && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                     </div>
                  </div>
                ))}
                {filteredUsers.length === 0 && !fetchingUsers && <div className="text-center py-20 text-gray-300 font-bold text-xs uppercase tracking-widest">No matching users</div>}
             </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white dark:bg-gray-900 border-t dark:border-gray-800 sticky bottom-0 left-0 right-0 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex gap-3">
          {currentStep !== 'info' && <button onClick={() => setCurrentStep(currentStep === 'members' ? 'settings' : 'info')} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs hover:bg-gray-200 transition-all">السابق</button>}
          <button 
            onClick={() => currentStep === 'members' ? handleCreate() : setCurrentStep(currentStep === 'info' ? 'settings' : 'members')}
            disabled={loading || !groupName || isUploadingImage || (privacy === 'private' && currentStep === 'settings' && !passcode)}
            className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 transition-all"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : currentStep === 'members' ? 'تأكيد وإنشاء المجموعة' : 'متابعة الخطوات'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateGroupPage;
