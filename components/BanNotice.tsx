
import React from 'react';
import { Ban, ShieldAlert, Clock, LogOut } from 'lucide-react';

interface BanNoticeProps {
  type: string;
  expiry?: string;
  onLogout: () => void;
}

const BanNotice: React.FC<BanNoticeProps> = ({ type, expiry, onLogout }) => {
  return (
    <div className="fixed inset-0 z-[100] bg-gray-900 flex items-center justify-center p-6 text-white text-right">
       <div className="max-w-md w-full space-y-8 animate-fade-in">
          <div className="flex flex-col items-center">
             <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mb-6 border-4 border-red-500/30">
                <Ban className="w-12 h-12 text-red-500" />
             </div>
             <h1 className="text-3xl font-black mb-2">عذراً، تم حظر حسابك</h1>
             <div className="h-1 w-20 bg-red-500 rounded-full mb-6"></div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
             <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <ShieldAlert className="w-5 h-5 text-red-400" />
                <div>
                   <span className="text-xs text-white/40 block">سبب الحظر</span>
                   <span className="font-bold text-sm">مخالفة سياسات المنصة ({type})</span>
                </div>
             </div>

             {expiry && (
               <div className="flex items-center justify-between">
                  <Clock className="w-5 h-5 text-yellow-400" />
                  <div>
                     <span className="text-xs text-white/40 block">تاريخ انتهاء الحظر</span>
                     <span className="font-bold text-sm text-yellow-400">{expiry}</span>
                  </div>
               </div>
             )}
          </div>

          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl">
             <p className="text-xs text-red-300 leading-relaxed font-bold">
                في حال كنت تعتقد أن هذا الحظر تم عن طريق الخطأ، يمكنك التواصل مع الدعم الفني عبر البريد الإلكتروني الخاص بالمنصة.
             </p>
          </div>

          <button 
            onClick={onLogout}
            className="w-full py-4 bg-white text-gray-900 rounded-[1.5rem] font-black text-sm flex items-center justify-center gap-3 hover:bg-gray-100 transition-all active:scale-95"
          >
             <span>تسجيل الخروج</span>
             <LogOut className="w-5 h-5" />
          </button>
       </div>
    </div>
  );
};

export default BanNotice;
