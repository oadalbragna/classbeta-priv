import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Save, Trash2, Plus, X, Calculator as CalcIcon, 
  Lock, Eye, EyeOff, AlertTriangle, Bug, FlaskConical, Type,
  Shield, Moon, Sun, Palette, Bell, Globe, HelpCircle, Users, UserPlus, Search, Check, Edit, 
  Zap, Monitor, Info, CheckCircle2, ChevronRight, MessageCircle, LayoutGrid, Calculator, GraduationCap, ArrowLeft,
  Smartphone, BookOpen, Gamepad2, ShieldCheck, UserCheck, Sparkles, Loader2, Calendar, Hash, AtSign, Image as ImageIcon,
  Mail, User, Volume2, Globe2, UserX, RefreshCw, ToggleLeft, ToggleRight, LogOut, Video, FileText, Key, Trophy,
  MoreVertical, Crown, Banknote, Smile, Delete, RotateCcw, Clock, CalendarDays, Edit3, UserMinus, Fingerprint, Upload, ZoomIn, ZoomOut
} from 'lucide-react';
import { update, ref, get, onValue, set, query, orderByChild, equalTo, remove, serverTimestamp, push } from 'firebase/database';
import { ref as sRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import { signOut, deleteUser } from 'firebase/auth';
import Cropper from 'https://esm.sh/react-easy-crop@^5.2.0';

// --- Shared Components ---
const Header = ({ title, onBack }: { title: string; onBack: () => void }) => {
  const { dir } = useTheme();
  return (
    <div className="flex items-center justify-between mb-6 border-b border-gray-100 dark:border-gray-800 pb-4">
      <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
        {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />}
      </button>
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">{title}</h2>
      <div className="w-9"></div>
    </div>
  );
};

const ToggleItem = ({ label, desc, checked, onChange, icon: Icon }: any) => (
  <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm transition-all hover:border-primary/20">
    <div className="flex items-center gap-3">
      {Icon && <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400"><Icon className="w-5 h-5" /></div>}
      <div className="text-right">
        <h4 className="font-bold text-gray-800 dark:text-white text-sm">{label}</h4>
        {desc && <p className="text-[10px] text-gray-400 font-bold mt-0.5">{desc}</p>}
      </div>
    </div>
    <button onClick={() => onChange(!checked)} className={`transition-colors duration-300 ${checked ? 'text-primary scale-110' : 'text-gray-300 dark:text-gray-600'}`}>
      {checked ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-gray-300" />}
    </button>
  </div>
);

// --- Image Processing Utility ---
const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

const getCroppedImg = async (imageSrc: string, pixelCrop: any): Promise<Blob> => {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) throw new Error('No 2d context');

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) throw new Error('Canvas is empty');
      resolve(blob);
    }, 'image/jpeg');
  });
};

// --- 1. Edit Profile View ---
export const EditProfileView = ({ onBack, userData }: { onBack: () => void, userData: any }) => {
  const { dir, t } = useTheme();
  const [formData, setFormData] = useState({
    firstName: userData?.first_name || '',
    lastName: userData?.last_name || '',
    displayName: userData?.display_name || '',
    username: userData?.username || '',
    bio: userData?.bio || 'default',
    gender: userData?.gender || 'male',
    birthday: userData?.birthday || '2002-01-01',
    phone: userData?.phone_number || '',
    photoUrl: userData?.user_photo || ''
  });

  const [loading, setLoading] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageToCrop(reader.result?.toString() || null);
      });
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleUploadAndCrop = async () => {
    if (!imageToCrop || !croppedAreaPixels) return;
    setLoading(true);
    
    const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
    const chatId = '1086351274';

    try {
      const croppedImageBlob = await getCroppedImg(imageToCrop, croppedAreaPixels);
      
      // 1. Upload to Telegram
      const formDataUpload = new FormData();
      formDataUpload.append('chat_id', chatId);
      formDataUpload.append('document', croppedImageBlob, `profile_${userData.user_id}_${Date.now()}.jpg`);

      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
        method: 'POST',
        body: formDataUpload
      });
      const tgData = await tgRes.json();

      if (tgData.ok) {
        const fId = tgData.result.document.file_id;
        const fileName = tgData.result.document.file_name;
        
        // 2. Get Direct URL (optional but good for metadata)
        const fileInfo = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fId}`);
        const fileRes = await fileInfo.json();
        const directUrl = fileRes.ok ? `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}` : '';

        // 3. Generate Safe Link in RTDB
        const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
        const safeLinkData = {
            id: shortId,
            name: fileName,
            direct_url: directUrl,
            tele_file_id: fId,
            category: 'profiles',
            target_id: userData.user_id,
            timestamp: serverTimestamp()
        };

        const updates: any = {};
        updates[`meta_data/safe_links/${shortId}`] = safeLinkData;
        updates[`meta_data/cloud_storage/profiles/${shortId}`] = safeLinkData;
        await update(ref(db), updates);

        // 4. Set the final profile URL to our internal gateway
        const platformSafeUrl = `${window.location.origin}/media?f=${shortId}`;
        setFormData({ ...formData, photoUrl: platformSafeUrl });
        setImageToCrop(null);
      } else {
        throw new Error(tgData.description);
      }
    } catch (e: any) {
      console.error(e);
      alert('خطأ في الرفع عبر جسر تيليجرام: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const localUser = localStorage.getItem('classedu_user');
    if(!localUser) return;
    const { uid } = JSON.parse(localUser);
    
    setLoading(true);
    try {
        await update(ref(db, `users/profiles/${uid}`), {
            first_name: formData.firstName,
            last_name: formData.lastName,
            display_name: formData.displayName,
            bio: formData.bio,
            gender: formData.gender,
            birthday: formData.birthday,
            phone_number: formData.phone,
            user_photo: formData.photoUrl
        });
        onBack();
    } catch(e) {
        console.error(e);
        alert('حدث خطأ أثناء الحفظ');
    } finally {
        setLoading(false);
    }
  };

  const CustomInput = ({ label, value, onChange, placeholder, disabled, icon: Icon }: any) => (
    <div className="w-full space-y-1.5 group">
        <label className="block text-right text-[10px] font-black text-gray-400 mb-1 mr-1 uppercase tracking-widest">{label}</label>
        <div className="relative">
            <input 
                type="text" 
                value={value} 
                onChange={(e) => onChange(e.target.value)} 
                disabled={disabled}
                placeholder={placeholder}
                className={`w-full p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-gray-100 dark:border-gray-700 focus:border-primary/50 dark:focus:border-primary/30 outline-none text-right text-sm font-bold text-gray-700 dark:text-white transition-all placeholder:text-gray-300 ${disabled ? 'opacity-60 cursor-not-allowed bg-gray-100/50 dark:bg-gray-900/50' : ''}`}
            />
            {Icon && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/30 group-focus-within:text-primary transition-colors"><Icon className="w-4 h-4" /></div>}
        </div>
    </div>
  );

  return (
    <div className="w-full bg-gray-50 dark:bg-gray-950 min-h-screen pb-32 animate-fade-in relative overflow-x-hidden">
        {/* Brand Header Accent */}
        <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-br from-[#0F7143] to-[#064e3b] -skew-y-6 -translate-y-10 origin-top-left border-b-8 border-[#39B54A]/20"></div>
        
        {/* Pattern Overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.05]" style={{
            backgroundImage: 'radial-gradient(#0F7143 0.8px, transparent 0.8px)',
            backgroundSize: '20px 20px'
        }}></div>

        <div className="relative z-10 px-4 pt-8">
            <div className="flex items-center justify-between mb-8">
               <button onClick={onBack} className="p-2 bg-white/10 backdrop-blur-md rounded-xl text-white hover:bg-white/20 transition-all active:scale-90">
                  <ArrowRight className={`w-6 h-6 ${dir === 'rtl' ? '' : 'rotate-180'}`} />
               </button>
               <div className="text-right">
                  <h1 className="text-xl font-black text-white drop-shadow-md">تعديل الملف الشخصي</h1>
                  <p className="text-[9px] text-green-100/70 font-black uppercase tracking-widest mt-1">تحديث هويتك في المنصة</p>
               </div>
            </div>
            
            {/* Avatar Section */}
            <div className="flex flex-col items-center mb-10">
                <div className="relative mb-6">
                    <div className="w-32 h-32 rounded-[2.5rem] bg-white dark:bg-gray-800 border-4 border-white dark:border-gray-700 overflow-hidden shadow-2xl rotate-2 transition-transform hover:rotate-0 group">
                        <img src={formData.photoUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="Profile" />
                    </div>
                    <label className="absolute -bottom-2 -right-2 bg-gradient-to-br from-[#0F7143] to-[#39B54A] text-white p-3 rounded-2xl border-4 border-white dark:border-gray-900 shadow-xl cursor-pointer hover:scale-110 active:scale-95 transition-all">
                        <Upload className="w-5 h-5" />
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    </label>
                </div>
                <div className="w-full max-w-xs space-y-1.5">
                    <label className="block text-center text-[9px] font-black text-gray-400 uppercase tracking-widest">رابط الصورة الشخصية</label>
                    <input 
                        type="text" 
                        value={formData.photoUrl} 
                        onChange={(e) => setFormData({...formData, photoUrl: e.target.value})}
                        placeholder="https://example.com/photo.jpg"
                        className="w-full p-3 bg-white dark:bg-gray-800/80 rounded-xl text-center text-[10px] font-bold text-primary dark:text-green-400 outline-none border-2 border-gray-100 dark:border-gray-700 focus:border-primary/30 shadow-sm"
                    />
                </div>
            </div>

            {/* Cropping Modal */}
            {imageToCrop && (
                <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-fade-in">
                    <div className="w-full max-w-md aspect-square relative rounded-3xl overflow-hidden shadow-2xl bg-gray-900 border-2 border-white/10">
                        <Cropper
                            image={imageToCrop}
                            crop={crop}
                            zoom={zoom}
                            aspect={1}
                            onCropChange={setCrop}
                            onCropComplete={onCropComplete}
                            onZoomChange={setZoom}
                            cropShape="round"
                            showGrid={false}
                        />
                    </div>
                    
                    <div className="w-full max-w-md mt-8 space-y-6">
                        <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/10">
                            <ZoomOut className="w-5 h-5 text-gray-400" />
                            <input 
                                type="range" 
                                min={1} 
                                max={3} 
                                step={0.1} 
                                value={zoom} 
                                onChange={(e) => setZoom(Number(e.target.value))}
                                className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <ZoomIn className="w-5 h-5 text-gray-400" />
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={() => setImageToCrop(null)}
                                className="flex-1 py-4 bg-white/10 text-white rounded-2xl font-black text-sm hover:bg-white/20 transition-all border border-white/5"
                            >
                                إلغاء
                            </button>
                            <button 
                                onClick={handleUploadAndCrop}
                                disabled={loading}
                                className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 flex items-center justify-center gap-2 hover:bg-primary-hover active:scale-95 transition-all disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle2 className="w-5 h-5" /> <span>قص وحفظ الصورة</span></>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-6 max-w-sm mx-auto">
                {/* Names Card */}
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl shadow-black/5 border border-gray-100 dark:border-gray-800 space-y-5"
                     style={{ transform: 'skewX(-2deg)' }}>
                    <div style={{ transform: 'skewX(2deg)' }}>
                        <h3 className="text-xs font-black text-primary dark:text-green-400 text-right border-b border-gray-50 dark:border-gray-800 pb-3 mb-4 flex items-center justify-end gap-2 uppercase tracking-widest">
                            <span>المعلومات الأساسية</span>
                            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse"></div>
                        </h3>
                        
                        <div className="flex gap-4 mb-5">
                            <CustomInput 
                                label="الاسم الثاني" 
                                value={formData.lastName} 
                                onChange={(val: string) => setFormData({...formData, lastName: val})}
                                icon={User}
                            />
                            <CustomInput 
                                label="الاسم الأول" 
                                value={formData.firstName} 
                                onChange={(val: string) => setFormData({...formData, firstName: val})}
                                icon={User}
                            />
                        </div>

                        <CustomInput 
                            label="اسم العرض الكامل" 
                            value={formData.displayName} 
                            onChange={(val: string) => setFormData({...formData, displayName: val})}
                            icon={Edit3}
                        />

                        <div className="mt-5">
                            <CustomInput 
                                label="اسم المستخدم" 
                                value={formData.username} 
                                disabled
                                icon={AtSign}
                            />
                            <p className="text-[8px] text-gray-400 mt-1.5 mr-1 font-bold">لا يمكن تغيير اسم المستخدم لأغراض أمنية</p>
                        </div>
                    </div>
                </div>

                {/* Details Card */}
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl shadow-black/5 border border-gray-100 dark:border-gray-800 space-y-5"
                     style={{ transform: 'skewX(2deg)' }}>
                    <div style={{ transform: 'skewX(-2deg)' }}>
                        <h3 className="text-xs font-black text-primary dark:text-green-400 text-right border-b border-gray-50 dark:border-gray-800 pb-3 mb-4 flex items-center justify-end gap-2 uppercase tracking-widest">
                            <span>التفاصيل الشخصية</span>
                            <div className="w-1.5 h-1.5 bg-secondary rounded-full animate-pulse"></div>
                        </h3>
                        
                        <div className="space-y-1.5 mb-5">
                            <label className="block text-right text-[10px] font-black text-gray-400 uppercase tracking-widest mr-1">النبذة التعريفية</label>
                            <textarea 
                                value={formData.bio}
                                onChange={(e) => setFormData({...formData, bio: e.target.value})}
                                className="w-full p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl text-right text-sm font-bold outline-none border-2 border-gray-100 dark:border-gray-700 focus:border-primary/50 h-28 resize-none dark:text-white shadow-inner transition-all"
                                placeholder="اكتب شيئاً عن نفسك..."
                            ></textarea>
                        </div>

                        <div className="flex gap-4 mb-5">
                            <div className="w-1/2 space-y-1.5">
                                <label className="block text-right text-[10px] font-black text-gray-400 uppercase tracking-widest mr-1">تاريخ الميلاد</label>
                                <input 
                                    type="date" 
                                    value={formData.birthday} 
                                    onChange={(e) => setFormData({...formData, birthday: e.target.value})}
                                    className="w-full p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl text-right text-sm font-bold outline-none border-2 border-gray-100 dark:border-gray-700 focus:border-primary/50 dark:text-white appearance-none"
                                />
                            </div>
                            <div className="w-1/2 space-y-1.5">
                                <label className="block text-right text-[10px] font-black text-gray-400 uppercase tracking-widest mr-1">الجنس</label>
                                <select 
                                    value={formData.gender} 
                                    onChange={(e) => setFormData({...formData, gender: e.target.value})}
                                    className="w-full p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl text-right text-sm font-bold outline-none border-2 border-gray-100 dark:border-gray-700 focus:border-primary/50 dark:text-white appearance-none"
                                >
                                    <option value="male">ذكر</option>
                                    <option value="female">أنثى</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-end gap-2">
                            <div className="flex-1">
                                <CustomInput 
                                    label="رقم الهاتف للتواصل" 
                                    value={formData.phone} 
                                    onChange={(val: string) => setFormData({...formData, phone: val})}
                                    icon={Smartphone}
                                />
                            </div>
                            <button 
                                onClick={handleSave} 
                                disabled={loading}
                                className="h-[54px] px-6 bg-gradient-to-r from-[#0F7143] to-[#39B54A] text-white rounded-2xl font-black text-xs shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-70 border-b-4 border-[#0a5231] shrink-0"
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                <span>حفظ التعديلات</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

// --- 2. Friends View ---
export const FriendsView = ({ onBack, userData, onNavigate }: { onBack: () => void, userData: any, onNavigate?: any }) => {
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const friendsRef = ref(db, `engagement/social_graph/friends/${uid}`);
    
    const unsubscribe = onValue(friendsRef, async (snapshot) => {
        if (snapshot.exists()) {
            const friendIds = Object.keys(snapshot.val());
            const promises = friendIds.map(async (fid) => {
                const pSnap = await get(ref(db, `users/profiles/${fid}`));
                return pSnap.exists() ? { id: fid, ...pSnap.val() } : null;
            });
            const results = await Promise.all(promises);
            setFriends(results.filter(Boolean));
        } else {
            setFriends([]);
        }
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleUnfriend = async (friendId: string) => {
      if(!auth.currentUser || !confirm('هل أنت متأكد من إلغاء الصداقة؟')) return;
      const uid = auth.currentUser.uid;
      try {
          const updates: any = {};
          updates[`engagement/social_graph/friends/${uid}/${friendId}`] = null;
          updates[`engagement/social_graph/friends/${friendId}/${uid}`] = null;
          await update(ref(db), updates);
      } catch (e) {
          console.error(e);
      }
  };

  return (
    <div className="w-full min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <div className="p-4 bg-white dark:bg-gray-800 shadow-sm mb-4">
         <Header title="الأصدقاء" onBack={onBack} />
         <div className="relative">
            <input type="text" placeholder="بحث في الأصدقاء..." className="w-full bg-gray-100 dark:bg-gray-700 rounded-xl py-3 px-4 pr-10 text-right text-xs font-bold outline-none dark:text-white" />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
         </div>
      </div>

      <div className="px-4 space-y-3">
         {loading ? (
             <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
         ) : friends.length > 0 ? (
             friends.map(friend => (
                 <div key={friend.id} className="bg-white dark:bg-gray-800 p-3 rounded-2xl flex items-center justify-between shadow-sm border border-gray-100 dark:border-gray-700">
                     <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate && onNavigate('public-profile', friend)}>
                         <img src={friend.user_photo} alt={friend.display_name} className="w-12 h-12 rounded-full object-cover border-2 border-gray-100" />
                         <div className="text-right">
                             <h4 className="font-bold text-gray-800 dark:text-white text-sm">{friend.display_name}</h4>
                             <p className="text-[10px] text-gray-400">@{friend.username}</p>
                         </div>
                     </div>
                     <div className="flex gap-2">
                         <button onClick={() => onNavigate && onNavigate('chat', friend.id)} className="p-2 bg-blue-50 text-blue-500 rounded-xl hover:bg-blue-100"><MessageCircle className="w-4 h-4" /></button>
                         <button onClick={() => handleUnfriend(friend.id)} className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100"><UserMinus className="w-4 h-4" /></button>
                     </div>
                 </div>
             ))
         ) : (
             <div className="text-center py-20 text-gray-400">
                <Users className="w-16 h-16 mx-auto mb-2 opacity-30" />
                <p className="font-bold text-sm">لا يوجد أصدقاء حتى الآن</p>
             </div>
         )}
      </div>
    </div>
  );
};

// --- 3. Requests View ---
export const RequestsView = ({ onBack }: { onBack: () => void }) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const reqRef = ref(db, `engagement/social_graph/requests/${uid}`);
    
    const unsubscribe = onValue(reqRef, async (snapshot) => {
        if (snapshot.exists()) {
            const reqData = snapshot.val();
            const senderIds = Object.keys(reqData);
            const promises = senderIds.map(async (sid) => {
                const pSnap = await get(ref(db, `users/profiles/${sid}`));
                return pSnap.exists() ? { id: sid, ...pSnap.val(), timestamp: reqData[sid].timestamp } : null;
            });
            const results = await Promise.all(promises);
            setRequests(results.filter(Boolean));
        } else {
            setRequests([]);
        }
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAction = async (requesterId: string, accept: boolean) => {
      if(!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const updates: any = {};
      
      updates[`engagement/social_graph/requests/${uid}/${requesterId}`] = null;
      
      if (accept) {
          updates[`engagement/social_graph/friends/${uid}/${requesterId}`] = { since: serverTimestamp() };
          updates[`engagement/social_graph/friends/${requesterId}/${uid}`] = { since: serverTimestamp() };
      }

      try {
          await update(ref(db), updates);
      } catch (e) {
          console.error(e);
      }
  };

  return (
    <div className="w-full min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <div className="p-4 bg-white dark:bg-gray-800 shadow-sm mb-4">
         <Header title="طلبات الصداقة" onBack={onBack} />
      </div>

      <div className="px-4 space-y-3">
         {loading ? (
             <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
         ) : requests.length > 0 ? (
             requests.map(req => (
                 <div key={req.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                     <div className="flex items-center gap-3 mb-4">
                         <img src={req.user_photo} alt={req.display_name} className="w-12 h-12 rounded-full object-cover border-2 border-gray-100" />
                         <div className="text-right">
                             <h4 className="font-bold text-gray-800 dark:text-white text-sm">{req.display_name}</h4>
                             <p className="text-[10px] text-gray-400">@{req.username} • منذ {new Date(req.timestamp).toLocaleDateString()}</p>
                         </div>
                     </div>
                     <div className="flex gap-3">
                         <button onClick={() => handleAction(req.id, true)} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold text-xs shadow-md active:scale-95 transition-transform">قبول</button>
                         <button onClick={() => handleAction(req.id, false)} className="flex-1 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl font-bold text-xs hover:bg-gray-200 transition-colors">رفض</button>
                     </div>
                 </div>
             ))
         ) : (
             <div className="text-center py-20 text-gray-400">
                <UserPlus className="w-16 h-16 mx-auto mb-2 opacity-30" />
                <p className="font-bold text-sm">لا توجد طلبات صداقة جديدة</p>
             </div>
         )}
      </div>
    </div>
  );
};

// --- 4. Groups View ---
export const GroupsView = ({ onBack, onNavigate }: { onBack: () => void, onNavigate?: any }) => {
    const [groups, setGroups] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const groupsRef = ref(db, 'communication/groups');
        const unsubscribe = onValue(groupsRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                const list = Object.entries(data).map(([key, val]: [string, any]) => ({
                    id: key,
                    ...val.metadata,
                    membersCount: val.members ? Object.keys(val.members).length : 0
                }));
                setGroups(list);
            } else {
                setGroups([]);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    return (
        <div className="w-full min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            <div className="p-4 bg-white dark:bg-gray-800 shadow-sm mb-4">
                <Header title="المجموعات" onBack={onBack} />
            </div>
            <div className="px-4 space-y-3">
                {loading ? <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /> : groups.map(g => (
                    <div key={g.id} onClick={() => onNavigate && onNavigate('chat', g.id)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm flex items-center justify-between cursor-pointer border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3">
                            <img src={g.icon} className="w-12 h-12 rounded-xl object-cover bg-gray-100" />
                            <div className="text-right">
                                <h4 className="font-bold text-sm text-gray-800 dark:text-white">{g.name}</h4>
                                <p className="text-[10px] text-gray-400">{g.membersCount} عضو</p>
                            </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400 rotate-180" />
                    </div>
                ))}
                {groups.length === 0 && !loading && <p className="text-center text-gray-400 text-xs mt-10">لا توجد مجموعات</p>}
            </div>
            <button onClick={() => onNavigate && onNavigate('create-group')} className="fixed bottom-6 left-6 bg-primary text-white p-4 rounded-full shadow-lg z-20">
                <Plus className="w-6 h-6" />
            </button>
        </div>
    );
};

// --- 5. Privacy View ---
export const PrivacyView = ({ onBack, userData }: { onBack: () => void, userData: any }) => {
  const [settings, setSettings] = useState({
    phone_visibility: userData?.phone_visibility || 'anyone',
    email_visibility: userData?.email_visibility || 'anyone',
    search_visibility: userData?.search_visibility || 'anyone'
  });

  const handleUpdate = async (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    const localUser = localStorage.getItem('classedu_user');
    if (localUser) {
      const { uid } = JSON.parse(localUser);
      await update(ref(db, `users/profiles/${uid}`), { [key]: value });
    }
  };

  const Option = ({ label, value, current, onSelect }: any) => (
    <button 
      onClick={() => onSelect(value)}
      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${current === value ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-600'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="animate-fade-in p-4 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <Header title="الخصوصية" onBack={onBack} />
      
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
           <div className="flex items-center gap-2 mb-3 text-primary">
              <Smartphone className="w-5 h-5" />
              <h3 className="font-bold text-sm">من يمكنه رؤية رقم هاتفي؟</h3>
           </div>
           <div className="flex gap-2">
              <Option label="الجميع" value="anyone" current={settings.phone_visibility} onSelect={(v: string) => handleUpdate('phone_visibility', v)} />
              <Option label="أصدقائي" value="friends" current={settings.phone_visibility} onSelect={(v: string) => handleUpdate('phone_visibility', v)} />
              <Option label="أنا فقط" value="only_me" current={settings.phone_visibility} onSelect={(v: string) => handleUpdate('phone_visibility', v)} />
           </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
           <div className="flex items-center gap-2 mb-3 text-blue-500">
              <Mail className="w-5 h-5" />
              <h3 className="font-bold text-sm">من يمكنه رؤية بريدي؟</h3>
           </div>
           <div className="flex gap-2">
              <Option label="الجميع" value="anyone" current={settings.email_visibility} onSelect={(v: string) => handleUpdate('email_visibility', v)} />
              <Option label="أصدقائي" value="friends" current={settings.email_visibility} onSelect={(v: string) => handleUpdate('email_visibility', v)} />
              <Option label="أنا فقط" value="only_me" current={settings.email_visibility} onSelect={(v: string) => handleUpdate('email_visibility', v)} />
           </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
           <div className="flex items-center gap-2 mb-3 text-purple-500">
              <Search className="w-5 h-5" />
              <h3 className="font-bold text-sm">الظهور في البحث</h3>
           </div>
           <div className="flex gap-2">
              <Option label="مفعل" value="anyone" current={settings.search_visibility} onSelect={(v: string) => handleUpdate('search_visibility', v)} />
              <Option label="معطل" value="nobody" current={settings.search_visibility} onSelect={(v: string) => handleUpdate('search_visibility', v)} />
           </div>
        </div>
      </div>
    </div>
  );
};

// --- 6. Change Password View ---
export const ChangePasswordView = ({ onBack }: { onBack: () => void }) => (
  <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in">
    <Header title="تغيير كلمة المرور" onBack={onBack} />
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-4">
       <input type="password" placeholder="كلمة المرور الحالية" className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-right text-sm border border-gray-200 dark:border-gray-600 outline-none" />
       <input type="password" placeholder="كلمة المرور الجديدة" className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-right text-sm border border-gray-200 dark:border-gray-600 outline-none" />
       <input type="password" placeholder="تأكيد كلمة المرور" className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-right text-sm border border-gray-200 dark:border-gray-600 outline-none" />
       <button className="w-full bg-primary text-white py-4 rounded-xl font-bold mt-4 shadow-lg">تحديث كلمة المرور</button>
    </div>
  </div>
);

// --- 7. Appearance View ---
export const AppearanceView = ({ onBack }: { onBack: () => void, userData: any }) => {
  const { theme, toggleTheme, lang, setLanguage, dir } = useTheme();
  
  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in">
      <Header title="المظهر والتخصيص" onBack={onBack} />
      
      <div className="space-y-4">
         <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm flex items-center justify-between border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600">
                  {theme === 'dark' ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
               </div>
               <span className="font-bold text-gray-700 dark:text-white">الوضع الليلي</span>
            </div>
            <button onClick={toggleTheme} className="text-primary text-2xl">
               {theme === 'dark' ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-gray-300" />}
            </button>
         </div>

         <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="font-bold text-gray-800 dark:text-white mb-4 text-right">لغة التطبيق</h3>
            <div className="flex gap-3">
               <button onClick={() => setLanguage('ar')} className={`flex-1 py-3 rounded-xl border-2 font-bold text-sm transition-all ${lang === 'ar' ? 'border-primary bg-primary/5 text-primary' : 'border-gray-100 dark:border-gray-700 text-gray-500'}`}>العربية</button>
               <button onClick={() => setLanguage('en')} className={`flex-1 py-3 rounded-xl border-2 font-bold text-sm transition-all ${lang === 'en' ? 'border-primary bg-primary/5 text-primary' : 'border-gray-100 dark:border-gray-700 text-gray-500'}`}>English</button>
            </div>
         </div>
      </div>
    </div>
  );
};

// --- 8. General Settings ---
export const GeneralSettingsView = ({ onBack, userData }: { onBack: () => void, userData: any }) => (
  <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in">
    <Header title="الإعدادات العامة" onBack={onBack} />
    <div className="space-y-3">
       <ToggleItem label="إشعارات التطبيق" desc="تلقي تنبيهات عند وجود نشاط جديد" checked={true} onChange={() => {}} icon={Bell} />
       <ToggleItem label="أصوات التطبيق" desc="تشغيل الأصوات عند النقر" checked={true} onChange={() => {}} icon={Volume2} />
       <ToggleItem label="تقليل الحركة" desc="تقليل التأثيرات البصرية للسرعة" checked={false} onChange={() => {}} icon={Zap} />
    </div>
  </div>
);

// --- 9. Calculator View ---
export const CalculatorView = ({ onBack }: { onBack: () => void }) => {
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');

  const handleClick = (val: string) => {
    if (val === '=') {
        try {
            setResult(eval(input).toString());
        } catch {
            setResult('Error');
        }
    } else if (val === 'C') {
        setInput('');
        setResult('');
    } else {
        setInput(prev => prev + val);
    }
  };

  return (
    <div className="p-4 bg-gray-900 min-h-screen animate-fade-in flex flex-col text-white">
       <Header title="الآلة الحاسبة" onBack={onBack} />
       <div className="flex-1 flex flex-col justify-end pb-10 max-w-sm mx-auto w-full">
          <div className="text-right p-4 mb-4">
             <div className="text-4xl font-light text-gray-400 mb-2">{input || '0'}</div>
             <div className="text-6xl font-bold text-white">{result}</div>
          </div>
          <div className="grid grid-cols-4 gap-3">
             {['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='].map(btn => (
                <button 
                  key={btn} 
                  onClick={() => handleClick(btn)}
                  className={`h-20 rounded-2xl text-2xl font-bold transition-all active:scale-90 ${btn === '=' ? 'bg-orange-500 col-span-2' : btn === 'C' ? 'bg-red-500' : ['/', '*', '-', '+'].includes(btn) ? 'bg-gray-700' : 'bg-gray-800'}`}
                >
                   {btn}
                </button>
             ))}
          </div>
       </div>
    </div>
  );
};

// --- 10. Access Code View ---
export const AccessCodeView = ({ onBack }: { onBack: () => void }) => (
  <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in">
    <Header title="رمز الوصول" onBack={onBack} />
    <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm text-center border border-gray-100 dark:border-gray-700 mt-10">
       <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-500">
          <Fingerprint className="w-10 h-10" />
       </div>
       <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-2">تأمين التطبيق</h3>
       <p className="text-gray-500 text-xs mb-6">قم بتعيين رمز PIN مكون من 4 أرقام لحماية حسابك</p>
       
       <div className="flex gap-3 justify-center mb-6" dir="ltr">
          {[1,2,3,4].map(i => (
             <div key={i} className="w-12 h-14 bg-gray-100 dark:bg-gray-700 rounded-xl border-2 border-transparent focus-within:border-primary flex items-center justify-center text-2xl font-bold">
                •
             </div>
          ))}
       </div>
       
       <button className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg">تعيين الرمز</button>
    </div>
  </div>
);

// --- 11. Font Size View ---
export const FontSizeView = ({ onBack }: { onBack: () => void }) => (
  <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in">
    <Header title="حجم الخط" onBack={onBack} />
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 mt-4">
       <div className="h-32 flex items-center justify-center border-b border-gray-100 dark:border-gray-700 mb-6">
          <p className="text-center text-gray-800 dark:text-white" style={{ fontSize: '18px' }}>
             هذا النص هو مثال لمعاينة حجم الخط المختار.
          </p>
       </div>
       <div className="flex items-center gap-4">
          <span className="text-xs font-bold text-gray-500">A</span>
          <input type="range" min="12" max="24" className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary" />
          <span className="text-xl font-bold text-gray-800 dark:text-white">A</span>
       </div>
    </div>
  </div>
);

// --- 12. Beta View ---
export const BetaView = ({ onBack }: { onBack: () => void }) => (
  <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-screen animate-fade-in">
    <Header title="الميزات التجريبية" onBack={onBack} />
    <div className="space-y-3">
       <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl border border-yellow-200 dark:border-yellow-800 mb-4 flex gap-3">
          <FlaskConical className="w-6 h-6 text-yellow-600 mt-1" />
          <p className="text-xs text-yellow-700 dark:text-yellow-400 leading-relaxed font-bold">
             هذه الميزات قيد التطوير وقد تكون غير مستقرة. تفعيلها يساعدنا في تحسين المنصة.
          </p>
       </div>
       <ToggleItem label="الوضع الليلي الذكي" desc="تغيير الثيم تلقائياً حسب الوقت" checked={false} onChange={() => {}} icon={Moon} />
       <ToggleItem label="ضغط البيانات" desc="توفير استهلاك الإنترنت" checked={true} onChange={() => {}} icon={Zap} />
    </div>
  </div>
);

// --- 13. Debug View ---
export const DebugView = ({ onBack }: { onBack: () => void }) => (
  <div className="p-4 bg-gray-900 min-h-screen animate-fade-in text-green-400 font-mono text-xs">
    <Header title="تصحيح الأخطاء" onBack={onBack} />
    <div className="space-y-2 mt-4 p-4 border border-green-500/30 rounded-xl bg-black/50 h-[80vh] overflow-y-auto" dir="ltr">
       <p>[INFO] App initialized v3.2.0</p>
       <p>[INFO] Firebase connected: classedu-web-0703</p>
       <p>[AUTH] User session verified: UID_8923...</p>
       <p>[WARN] Low memory warning ignored</p>
       <p>[NET] Syncing /users/profiles... OK</p>
       <p>[UI] Theme loaded: Dark</p>
    </div>
  </div>
);

// --- 14. Delete Account View ---
export const DeleteAccountView = ({ onBack }: { onBack: () => void }) => {
  const handleDelete = async () => {
     if (confirm("تحذير نهائي: هل أنت متأكد تماماً من حذف حسابك؟ ستفقد جميع بياناتك ولا يمكن التراجع عن هذا الإجراء.")) {
        const localUser = localStorage.getItem('classedu_user');
        if (localUser) {
           // In this system, we mostly rely on RTDB profiles. 
           // Real Firebase Auth delete requires recent login.
           alert("يرجى التواصل مع الدعم الفني لإتمام عملية الحذف النهائية.");
        }
     }
  };

  return (
    <div className="p-4 bg-red-50 dark:bg-red-900/10 min-h-screen animate-fade-in">
      <Header title="حذف الحساب" onBack={onBack} />
      <div className="mt-10 text-center px-6">
         <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-12 h-12 text-red-600" />
         </div>
         <h2 className="text-2xl font-black text-red-700 mb-2">منطقة الخطر</h2>
         <p className="text-sm text-red-600/80 font-bold mb-8 leading-relaxed">
            أنت على وشك حذف حسابك نهائياً. سيتم مسح جميع بياناتك، درجاتك، ومحفوظاتك من خوادمنا. هذا الإجراء لا رجعة فيه.
         </p>
         
         <button onClick={handleDelete} className="w-full bg-red-600 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-red-700 transition-all active:scale-95 flex items-center justify-center gap-2">
            <Trash2 className="w-5 h-5" />
            تأكيد الحذف النهائي
         </button>
         
         <button onClick={onBack} className="mt-4 text-gray-500 font-bold text-sm hover:underline">
            تراجع، أريد البقاء
         </button>
      </div>
    </div>
  );
};
