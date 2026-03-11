import React, { useState, useEffect } from 'react';
import { ArrowRight, QrCode, ShieldCheck, Building2, School, User } from 'lucide-react';
import { ref, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolIDCardProps {
  userData: any;
  onBack: () => void;
}

const PrivateSchoolIDCard: React.FC<PrivateSchoolIDCardProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const [schoolInfo, setSchoolInfo] = useState<any>(null);
  
  const schoolId = userData?.private_school_data?.school_id;

  useEffect(() => {
    if (schoolId) {
      get(ref(db, `edu/priv_sch/list/${schoolId}`)).then(snap => {
        if (snap.exists()) setSchoolInfo(snap.val());
      });
    }
  }, [schoolId]);

  const primaryColor = schoolInfo?.primary_color || '#0F7143';

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in flex flex-col items-center p-6" dir={dir}>
      <div className="w-full flex justify-between items-center mb-10">
         <button onClick={onBack} className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-gray-500">
            <ArrowRight className="w-5 h-5" />
         </button>
         <h2 className="text-sm font-black text-gray-800 dark:text-white">بطاقة الهوية الرقمية</h2>
         <div className="w-9"></div>
      </div>

      {/* ID Card Design */}
      <div className="w-full aspect-[1.6/1] bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl relative overflow-hidden border border-gray-100 dark:border-gray-800 flex flex-col">
         {/* Top Branding Bar */}
         <div className="h-16 flex items-center justify-between px-6 text-white" style={{ backgroundColor: primaryColor }}>
            <div className="text-right">
               <h3 className="text-[10px] font-black uppercase tracking-widest leading-none mb-1">{schoolInfo?.name || 'STUDENT ID'}</h3>
               <p className="text-[8px] opacity-80 font-bold uppercase">Academic Year 2024/2025</p>
            </div>
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-md">
               {schoolInfo?.logo ? <img src={schoolInfo.logo} className="w-full h-full object-cover" /> : <Building2 className="w-6 h-6" />}
            </div>
         </div>

         {/* Card Content */}
         <div className="flex-1 flex p-6 gap-6 items-center">
            {/* Photo */}
            <div className="w-28 h-28 rounded-3xl border-4 border-gray-50 dark:border-gray-800 shadow-lg overflow-hidden shrink-0">
               <img src={userData?.user_photo} className="w-full h-full object-cover" alt="Student" />
            </div>

            {/* Details */}
            <div className="flex-1 text-right space-y-2">
               <div>
                  <label className="block text-[8px] font-black text-gray-400 uppercase">اسم الطالب</label>
                  <span className="text-sm font-black text-gray-800 dark:text-white">{userData?.display_name}</span>
               </div>
               <div className="grid grid-cols-2 gap-2">
                  <div>
                     <label className="block text-[8px] font-black text-gray-400 uppercase">المرحلة</label>
                     <span className="text-[10px] font-black text-gray-700 dark:text-gray-300 uppercase">{userData?.private_school_data?.stage_id}</span>
                  </div>
                  <div>
                     <label className="block text-[8px] font-black text-gray-400 uppercase">الصف</label>
                     <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">{userData?.private_school_data?.grade_id}</span>
                  </div>
               </div>
               <div>
                  <label className="block text-[8px] font-black text-gray-400 uppercase">الرقم الأكاديمي</label>
                  <span className="text-xs font-mono font-black text-primary" style={{ color: primaryColor }}>{userData?.username || 'ID-0000'}</span>
               </div>
            </div>
         </div>

         {/* Bottom Bar with QR */}
         <div className="bg-gray-50 dark:bg-black/20 h-14 flex items-center justify-between px-6 border-t dark:border-gray-800">
            <div className="flex items-center gap-2">
               <ShieldCheck className="w-4 h-4 text-green-500" />
               <span className="text-[8px] font-black text-gray-400 uppercase">Verified Student</span>
            </div>
            <div className="w-10 h-10 bg-white p-1 rounded-lg shadow-sm">
               <QrCode className="w-full h-full text-gray-800" />
            </div>
         </div>
      </div>

      <p className="mt-8 text-center text-[10px] text-gray-400 font-bold max-w-[250px] leading-relaxed">
         هذه البطاقة رقمية ومعتمدة داخل تطبيق ClassEdu. يرجى إبرازها عند الطلب من قبل إدارة المدرسة.
      </p>

      <button onClick={() => window.print()} className="mt-10 px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-xs shadow-xl active:scale-95 transition-all">
         تنزيل البطاقة (PDF)
      </button>
    </div>
  );
};

export default PrivateSchoolIDCard;
