import React, { useState, useRef, useEffect } from 'react';
import { X, Ticket, Search, Loader2, AlertCircle, QrCode, Camera } from 'lucide-react';
import { ref, get, query, orderByChild, equalTo } from 'firebase/database';
import { db } from '../../firebase';
import { InviterData, AccountType } from '../../types';

interface SubscriptionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  accountType: AccountType;
  onContinue: (inviter?: InviterData) => void;
}

const SubscriptionDialog: React.FC<SubscriptionDialogProps> = ({ isOpen, onClose, accountType, onContinue }) => {
  const [mode, setMode] = useState<'selection' | 'invitation' | 'qr-scan'>('selection');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // QR Scanner State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState('');

  const searchInviter = async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setError('');

    try {
      const userRef = ref(db, 'sys/users/profiles');
      // Searching in the unified /users/profiles path by username (acting as invite code)
      const q = query(userRef, orderByChild('username'), equalTo(code.toLowerCase()));
      const snapshot = await get(q);
      
      if (snapshot.exists()) {
        const users = snapshot.val();
        const uid = Object.keys(users)[0];
        const val = users[uid];
        
        // Check for expiration
        const now = Date.now();
        if (val.invite_exp && val.invite_exp !== "none" && now > Number(val.invite_exp)) {
           setError('عذراً، صلاحية كود الدعوة هذا قد انتهت.');
           setLoading(false);
           return;
        }

        const foundInviter: InviterData = {
          uid: val.user_id || uid,
          name: val.display_name || val.first_name || 'مستخدم',
          className: 'غير محدد',
          avatar: val.user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${code}`
        };
        
        onContinue(foundInviter);
      } else {
        setError('كود الدعوة غير موجود في النظام.');
      }
    } catch (err: any) {
      console.error("Invite Search Error:", err);
      if (err.message?.includes('Index not defined')) {
        setError('خطأ إعدادات: يرجى تفعيل الفهارس (Indexes) في Firebase.');
      } else {
        setError('حدث خطأ أثناء التحقق. يرجى المحاولة لاحقاً.');
      }
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        setCameraError('الكاميرا غير مدعومة في هذا المتصفح');
      }
    } catch (err) {
      console.error("Camera Error:", err);
      setCameraError('تعذر الوصول للكاميرا. تأكد من الأذونات.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (mode === 'qr-scan') {
      startCamera();
      
      // Simulate scanning success for demo purposes if no real QR library is attached
      // In a real app, we'd use a library like 'jsQR' to process video frames.
      const timer = setTimeout(() => {
         stopCamera();
         const mockCode = "MUB-123"; // Simulated scan result
         setInviteCode(mockCode);
         setMode('invitation');
         searchInviter(mockCode);
      }, 4000);

      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    } else {
      stopCamera();
    }
  }, [mode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md px-4">
      <div className="absolute inset-0" onClick={onClose}></div>
      <div className="bg-white w-full max-w-md rounded-t-[3rem] p-6 pb-12 relative z-10 shadow-2xl animate-slide-up overflow-hidden">
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6"></div>
        <button onClick={onClose} className="absolute top-6 left-6 p-2 bg-gray-50 rounded-full hover:bg-gray-100"><X className="w-5 h-5 text-gray-400" /></button>

        <div className="text-right mb-8">
           <h2 className="text-2xl font-black text-gray-800">بوابة الاشتراك</h2>
           <p className="text-gray-500 text-sm font-bold">استخدم كود الدعوة للحصول على ميزات حصرية</p>
        </div>

        {mode === 'selection' && (
          <div className="space-y-3">
             <button onClick={() => onContinue()} className="w-full py-5 bg-gray-900 text-white rounded-[1.5rem] font-black text-sm flex items-center justify-between px-8 shadow-lg active:scale-95 transition-all">
                <span>اشتراك عادي بدون دعوة</span>
             </button>
             <button onClick={() => setMode('invitation')} className="w-full py-5 bg-primary text-white rounded-[1.5rem] font-black text-sm flex items-center justify-between px-8 shadow-lg shadow-primary/30 active:scale-95 transition-all">
                <Ticket className="w-5 h-5" />
                <span>إدخال كود الدعوة يدوياً</span>
             </button>
             <button onClick={() => setMode('qr-scan')} className="w-full py-5 bg-white border-2 border-dashed border-gray-300 text-gray-600 rounded-[1.5rem] font-black text-sm flex items-center justify-between px-8 hover:bg-gray-50 active:scale-95 transition-all">
                <QrCode className="w-5 h-5" />
                <span>مسح كود QR (للدعوات)</span>
             </button>
          </div>
        )}

        {mode === 'qr-scan' && (
           <div className="flex flex-col items-center animate-fade-in pb-4">
              <div className="relative w-64 h-64 bg-black rounded-[2.5rem] overflow-hidden mb-6 shadow-2xl border-4 border-white ring-4 ring-gray-100">
                 {!cameraError ? (
                    <>
                       <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-90"></video>
                       <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-48 h-48 border-2 border-white/50 rounded-3xl relative animate-pulse flex items-center justify-center">
                             <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary rounded-tl-xl -mt-1 -ml-1"></div>
                             <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary rounded-tr-xl -mt-1 -mr-1"></div>
                             <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary rounded-bl-xl -mb-1 -ml-1"></div>
                             <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary rounded-br-xl -mb-1 -mr-1"></div>
                             <QrCode className="w-12 h-12 text-white/20" />
                          </div>
                       </div>
                       <div className="absolute bottom-6 left-0 right-0 text-center">
                          <span className="bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-4 py-1.5 rounded-full shadow-lg">
                             وجّه الكاميرا نحو كود الدعوة
                          </span>
                       </div>
                    </>
                 ) : (
                    <div className="flex flex-col items-center justify-center h-full text-white/50 p-6 text-center">
                       <Camera className="w-12 h-12 mb-3 opacity-50" />
                       <p className="text-xs font-bold leading-relaxed">{cameraError}</p>
                    </div>
                 )}
              </div>
              <button onClick={() => setMode('selection')} className="text-gray-500 font-bold text-sm hover:text-primary transition-colors bg-gray-100 px-6 py-2 rounded-xl">
                 إلغاء المسح
              </button>
           </div>
        )}

        {mode === 'invitation' && (
          <div className="space-y-6 animate-fade-in">
             <div className="relative">
                <input 
                  type="text" 
                  autoFocus
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="أدخل كود الدعوة"
                  className="w-full p-5 border-2 border-gray-100 rounded-[1.5rem] text-center font-black text-xl focus:border-primary outline-none bg-gray-50 uppercase tracking-widest placeholder:tracking-normal"
                />
                {error && (
                   <div className="mt-3 bg-red-50 text-red-600 text-[11px] font-bold p-3 rounded-xl flex items-center justify-end gap-2 animate-shake">
                      <span>{error}</span>
                      <AlertCircle className="w-4 h-4" />
                   </div>
                )}
             </div>
             <div className="flex gap-3">
                <button onClick={() => setMode('selection')} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black text-xs hover:bg-gray-200 transition-colors">إلغاء</button>
                <button onClick={() => searchInviter(inviteCode)} disabled={loading || inviteCode.length < 1} className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-primary-hover shadow-lg transition-all active:scale-95">
                   {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                   <span>تحقق من الكود</span>
                </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionDialog;