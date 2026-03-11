
import React, { useState } from 'react';
import { X, Search, UserSearch, Mail, Phone, Fingerprint, Loader2, AlertCircle, CheckCircle2, ArrowLeft, AtSign, Building2 } from 'lucide-react';
import { ref, get, query, orderByChild, equalTo } from 'firebase/database';
import { db } from '../../firebase';

interface ForgotPasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  isUniversityMode?: boolean;
}

const ForgotPasswordDialog: React.FC<ForgotPasswordDialogProps> = ({ isOpen, onClose, isUniversityMode }) => {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [foundAccount, setFoundAccount] = useState<any>(null);

  const searchAccount = async () => {
    const input = identifier.trim();
    if (!input) return;
    
    setLoading(true);
    setError('');
    setFoundAccount(null);

    try {
      const usersRef = ref(db, 'sys/users/profiles');
      let snap = null;
      const isPotentiallyUID = !input.includes('.') && !input.includes('@') && input.length > 20;

      if (isPotentiallyUID) {
        const directSnap = await get(ref(db, `sys/users/profiles/${input}`));
        if (directSnap.exists()) {
          setFoundAccount(directSnap.val());
          setLoading(false);
          return;
        }
      }

      if (input.includes('@')) {
        snap = await get(query(usersRef, orderByChild('user_email'), equalTo(input)));
      } else if (isNaN(Number(input))) {
        snap = await get(query(usersRef, orderByChild('username'), equalTo(input.toLowerCase())));
      } else {
        snap = await get(query(usersRef, orderByChild('phone_number'), equalTo(input)));
      }

      if (snap && snap.exists()) {
        const data = snap.val();
        const firstKey = Object.keys(data)[0];
        setFoundAccount(data[firstKey]);
      } else {
        setError('عذراً، لم يتم العثور على أي حساب بهذه البيانات في نظام ClassEdu.');
      }
    } catch (err: any) {
      console.error("Search Error:", err);
      setError('حدث خطأ أثناء البحث. تأكد من صحة البيانات المدخلة.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="absolute inset-0" onClick={onClose}></div>
      
      <div className="bg-white w-full max-w-md rounded-t-[3rem] p-8 pb-12 relative z-10 shadow-2xl transform animate-slide-up border-t border-white/20">
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8"></div>
        
        <button onClick={onClose} className="absolute top-8 left-8 p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition-colors">
           <X className="w-5 h-5 text-gray-400" />
        </button>

        {isUniversityMode ? (
          <div className="animate-fade-in text-center py-6">
             <div className="w-20 h-20 bg-orange-50 text-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <Building2 className="w-10 h-10" />
             </div>
             <h3 className="text-xl font-black text-gray-800 mb-2">النظام الجامعي</h3>
             <p className="text-sm text-gray-500 font-bold leading-relaxed mb-8 px-4">
                عذراً، لإعادة تعيين كلمة مرور الحساب الجامعي، يرجى مراجعة 
                <span className="text-primary mx-1">إدارة شؤون الطلاب</span> 
                في كليتك مباشرة لتحديث بيانات دخولك.
             </p>
             <button onClick={onClose} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-all">
                فهمت ذلك
             </button>
          </div>
        ) : foundAccount ? (
          <div className="animate-fade-in text-center">
             <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-primary" />
             </div>
             <h3 className="text-xl font-black text-gray-800 mb-2">تم العثور على الحساب!</h3>
             <p className="text-sm text-gray-500 font-bold mb-8">أهلاً بك، {foundAccount.first_name || 'عضو المنصة'}</p>
             
             <div className="bg-surface p-4 rounded-2xl mb-8 flex items-center gap-4 text-right border border-gray-100">
                <img 
                  src={foundAccount.user_photo || "https://firebasestorage.googleapis.com/v0/b/bragna-high-school.appspot.com/o/Datausers%2FProfile%2FMale.png?alt=media"} 
                  className="w-14 h-14 rounded-xl object-cover border-2 border-white shadow-sm" 
                  alt="Avatar" 
                />
                <div className="flex-1">
                   <p className="text-xs font-black text-gray-800">{foundAccount.display_name}</p>
                   <p className="text-[10px] text-gray-400 font-bold dir-ltr text-right">{foundAccount.user_email}</p>
                   <p className="text-[9px] text-primary font-black mt-1">@{foundAccount.username}</p>
                </div>
             </div>

             <div className="space-y-3">
                <button className="w-full py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 hover:bg-primary-hover active:scale-95 transition-all">
                   إرسال رابط إعادة التعيين للبريد
                </button>
                <button 
                  onClick={() => { setFoundAccount(null); setIdentifier(''); }}
                  className="w-full py-4 bg-gray-100 text-gray-600 rounded-2xl font-black text-xs flex items-center justify-center gap-2 hover:bg-gray-200 transition-all"
                >
                   <ArrowLeft className="w-4 h-4" />
                   ليس حسابي؟ ابحث مجدداً
                </button>
             </div>
          </div>
        ) : (
          <div className="animate-fade-in">
             <div className="text-right mb-8">
                <h2 className="text-2xl font-black text-gray-800 tracking-tight">استعادة الوصول</h2>
                <p className="text-gray-500 text-xs font-bold mt-1">ابحث عن حسابك باستخدام البريد، رقم الهاتف، أو اسم المستخدم</p>
             </div>

             <div className="space-y-6">
                <div className="relative group">
                   <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors">
                      <UserSearch className="w-6 h-6" />
                   </div>
                   <input 
                     type="text" 
                     value={identifier}
                     onChange={(e) => setIdentifier(e.target.value)}
                     placeholder="البريد، الهاتف، أو اسم المستخدم..."
                     className="w-full p-5 pr-14 border-2 border-gray-100 rounded-[1.5rem] text-right font-bold text-sm focus:border-primary focus:bg-white outline-none bg-surface transition-all"
                   />
                </div>

                <div className="grid grid-cols-4 gap-2">
                   <div className="p-3 bg-blue-50 rounded-2xl flex flex-col items-center gap-1 border border-blue-100">
                      <AtSign className="w-4 h-4 text-blue-500" />
                      <span className="text-[8px] font-black text-blue-600 uppercase">بريد</span>
                   </div>
                   <div className="p-3 bg-secondary/5 rounded-2xl flex flex-col items-center gap-1 border border-secondary/10">
                      <Phone className="w-4 h-4 text-secondary" />
                      <span className="text-[8px] font-black text-secondary uppercase">هاتف</span>
                   </div>
                   <div className="p-3 bg-purple-50 rounded-2xl flex flex-col items-center gap-1 border border-purple-100">
                      <AtSign className="w-4 h-4 text-purple-500" />
                      <span className="text-[8px] font-black text-purple-600 uppercase">اسم</span>
                   </div>
                   <div className="p-3 bg-gray-50 rounded-2xl flex flex-col items-center gap-1 border border-gray-100">
                      <Fingerprint className="w-4 h-4 text-gray-500" />
                      <span className="text-[8px] font-black text-gray-600 uppercase">UID</span>
                   </div>
                </div>

                {error && (
                   <div className="bg-red-50 text-red-600 text-[10px] font-bold p-4 rounded-2xl flex items-center justify-end gap-2 border border-red-100 animate-shake">
                      <span>{error}</span>
                      <AlertCircle className="w-4 h-4" />
                   </div>
                )}

                <button 
                  onClick={searchAccount}
                  disabled={loading || !identifier.trim()}
                  className="w-full py-5 bg-primary text-white rounded-[1.5rem] font-black text-sm flex items-center justify-center gap-3 shadow-xl shadow-primary/20 hover:bg-primary-hover transition-all active:scale-95 disabled:opacity-50"
                >
                   {loading ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                   ) : (
                      <>
                        <span>ابحث عن حسابي</span>
                        <Search className="w-5 h-5" />
                      </>
                   )}
                </button>
             </div>
             
             <p className="mt-8 text-center text-[10px] text-gray-400 font-bold leading-relaxed px-10">
                سيتم مطابقة البيانات المدخلة مع قاعدة بيانات المنصة الموحدة للعثور على ملفك الشخصي.
             </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordDialog;
