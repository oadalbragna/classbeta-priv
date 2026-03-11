import React, { useState, useEffect } from 'react';
import { ArrowRight, Share2, Download, Award, ShieldCheck, Loader2 } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db, auth } from '../../firebase';

interface CertificatePageProps {
  onBack: () => void;
  userData?: any;
}

const CertificatePage: React.FC<CertificatePageProps> = ({ onBack, userData }) => {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const isUniversity = userData?.account_type === 'university';
    const basePath = isUniversity ? 'university' : 'school';
    const uid = auth.currentUser.uid;
    
    // Fetch from certificates/{uid}
    const certRef = ref(db, `${basePath}/certificates/${uid}`);
    
    const unsubscribe = onValue(certRef, (snapshot) => {
      if (snapshot.exists()) {
        setCertificates(Object.values(snapshot.val()));
      } else {
        setCertificates([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

  const CertificateCard = ({ cert }: { cert: any }) => (
    <div className="w-full aspect-[1/1.4] bg-white rounded-2xl shadow-xl border-8 border-double border-primary/20 p-6 flex flex-col items-center text-center relative overflow-hidden mb-6">
       {/* Decorative Background */}
       <div className="absolute top-0 left-0 w-32 h-32 bg-primary/5 rounded-br-full"></div>
       <div className="absolute bottom-0 right-0 w-32 h-32 bg-primary/5 rounded-tl-full"></div>
       
       <Award className="w-16 h-16 text-yellow-500 mb-4 drop-shadow-sm" />
       
       <h2 className="text-2xl font-bold text-gray-800 mb-2 font-serif">شهادة إتمام</h2>
       <p className="text-xs text-gray-500 mb-6">تشهد منصة ClassEducation بأن الطالب</p>
       
       <h3 className="text-xl font-bold text-primary mb-6 border-b-2 border-primary/20 pb-2 px-8">
         {userData?.display_name || "المستخدم"}
       </h3>
       
       <p className="text-sm text-gray-600 mb-1">قد أتم بنجاح دورة</p>
       <h4 className="font-bold text-gray-800 mb-6">{cert.courseName || 'الدورة التدريبية'}</h4>
       
       <div className="mt-auto flex justify-between w-full items-end">
          <div className="flex flex-col items-center">
             <div className="w-16 h-10 border-b border-gray-400 mb-1"></div>
             <span className="text-[10px] text-gray-400">التوقيع</span>
          </div>
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center border border-primary/30">
             <ShieldCheck className="w-8 h-8 text-primary opacity-50" />
          </div>
          <div className="flex flex-col items-center">
             <span className="text-xs font-bold text-gray-800">{new Date(cert.issueDate).toLocaleDateString()}</span>
             <span className="text-[10px] text-gray-400">التاريخ</span>
          </div>
       </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-6 animate-fade-in">
      <div className="flex items-center justify-between p-4 bg-white shadow-sm">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">الشهادات</h1>
        <button className="p-2 hover:bg-gray-100 rounded-full text-primary">
           <Share2 className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 flex flex-col items-center">
        {loading ? (
           <div className="py-20 flex flex-col items-center">
              <Loader2 className="w-10 h-10 animate-spin text-primary mb-2" />
              <p className="text-gray-400 font-bold text-sm">جاري تحميل الشهادات...</p>
           </div>
        ) : certificates.length > 0 ? (
           certificates.map((cert, idx) => (
             <div key={idx} className="w-full">
                <CertificateCard cert={cert} />
                <button className="w-full bg-primary text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-all flex items-center justify-center gap-2 mb-8">
                  <span>تحميل الشهادة (PDF)</span>
                  <Download className="w-5 h-5" />
                </button>
             </div>
           ))
        ) : (
           <div className="py-20 text-center text-gray-400">
              <Award className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="font-bold">لا توجد شهادات متاحة حالياً</p>
           </div>
        )}
      </div>
    </div>
  );
};

export default CertificatePage;