import React, { useRef, useState } from 'react';
import { ArrowRight, Info, Printer, QrCode, School, ShieldCheck } from 'lucide-react';
import { StudentResult, CourseGrade } from '../../../types/ARMS';

interface TranscriptViewerProps {
  student: StudentResult;
  hubId: string;
  branding?: { uniLogo?: string; uniName?: string; collegeLogo?: string; collegeName?: string } | null;
  onBack: () => void;
}

const TranscriptViewer: React.FC<TranscriptViewerProps> = ({ student, hubId, branding, onBack }) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [selectedCourse, setSelectedCourse] = useState<CourseGrade | null>(null);
  
  const getGradeClass = (grade: string) => {
    const g = grade.toUpperCase();
    if (g === 'F' || g === 'D' || g === 'D+') return 'text-red-600 bg-red-50 ring-1 ring-red-100';
    if (g.startsWith('A')) return 'text-emerald-600 bg-emerald-50 ring-1 ring-emerald-100';
    if (g.startsWith('B')) return 'text-blue-600 bg-blue-50 ring-1 ring-blue-100';
    if (g.startsWith('C')) return 'text-amber-600 bg-amber-50 ring-1 ring-amber-100';
    return 'text-gray-600 bg-gray-50 ring-1 ring-gray-100';
  };

  const getStatusArabic = (status: string) => {
    const translations: any = {
      active: 'طالب نشط',
      honor_list: 'قائمة المتفوقين',
      warning_1: 'إنذار أكاديمي أول',
      warning_2: 'إنذار أكاديمي ثاني',
      dismissal_candidate: 'مرشح للفصل',
      dismissed: 'مفصول أكاديمياً',
      suspended: 'موقوف مؤقتاً',
      withdrawn: 'منسحب'
    };
    return translations[status] || status.replace('_', ' ');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-gray-950 p-2 md:p-4 animate-fade-in text-right font-sans" dir="rtl">
      {/* Action Bar */}
      <div className="max-w-4xl mx-auto mb-4 flex justify-between items-center print:hidden">
         <button onClick={onBack} className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 rounded-xl shadow-sm text-[10px] font-black text-gray-600 hover:text-primary transition-all border border-gray-100 dark:border-gray-800">
            <ArrowRight className="w-3 h-3 rotate-180" /> العودة
         </button>
         <button onClick={() => window.print()} className="flex items-center gap-2 px-5 py-2 bg-gray-900 dark:bg-primary text-white rounded-xl shadow-lg text-[10px] font-black hover:scale-105 active:scale-95 transition-all">
            <Printer className="w-3 h-3" /> طباعة
         </button>
      </div>

      {/* The Academic Document Sheet */}
      <div ref={printRef} className="max-w-4xl mx-auto bg-white dark:bg-gray-900 shadow-2xl border border-gray-100 dark:border-gray-800 relative overflow-hidden rounded-[2rem]">
         
         {/* Background Decoration */}
         <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.04] pointer-events-none" 
              style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

         {/* 1. BRANDING HEADER - REORGANIZED */}
         <div className="relative p-6 md:p-8 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-b from-gray-50/50 to-transparent dark:from-gray-800/20">
            {/* Logos at corners */}
            <div className="absolute top-4 right-4 w-14 h-14 bg-white rounded-xl shadow-lg p-2 border border-gray-100 flex items-center justify-center transform rotate-3 z-20">
                {branding?.collegeLogo ? <img src={branding.collegeLogo} alt="College" className="w-full h-full object-contain" /> : <School className="w-8 h-8 text-primary" />}
            </div>
            <div className="absolute top-4 left-4 w-14 h-14 bg-white rounded-xl shadow-lg p-2 border border-gray-100 flex items-center justify-center transform -rotate-3 overflow-hidden z-20">
                <img src="https://i.ibb.co/TxBdhydH/top-icon.png" alt="ClassEdu" className="w-full h-full object-contain" />
            </div>

            <div className="flex flex-col items-center text-center space-y-2 relative z-10 mb-2 mt-4">
               <h2 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white tracking-tight font-uni">{branding?.uniName}</h2>
               <h3 className="text-lg md:text-xl font-bold text-primary font-college">{branding?.collegeName}</h3>
               <div className="h-0.5 w-16 bg-primary/20 rounded-full mt-2" />
            </div>
         </div>

         <div className="p-4 md:p-6 pt-0 mt-6">
            {/* 2. Student Data Summary - Redesigned */}
            <div className="flex flex-col sm:flex-row gap-6 mb-8 bg-gray-50 dark:bg-gray-800/50 p-8 rounded-[2rem] border border-gray-100 dark:border-gray-700 relative items-center">
               <div className="flex-1 w-full text-center sm:text-right space-y-4">
                  <div>
                     <p className="text-[9px] font-black text-gray-400 uppercase mb-1 tracking-wider">الاسم الكامل للطالب</p>
                     <p className="text-xl font-black text-gray-800 dark:text-white mb-1">{student.student_name}</p>
                     <p className="text-xs font-mono font-black text-primary bg-primary/5 inline-block px-3 py-1 rounded-lg">ID: {student.student_id}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-2">
                     <div>
                        <p className="text-[8px] font-black text-gray-400 uppercase mb-1 tracking-wider">التخصص الأكاديمي</p>
                        <p className="text-[11px] font-black text-gray-700 dark:text-gray-300">{student.specialization || 'غير محدد'}</p>
                     </div>
                     <div>
                        <p className="text-[8px] font-black text-gray-400 uppercase mb-1 tracking-wider">الحالة الأكاديمية</p>
                        <span className="px-3 py-1 bg-emerald-500 text-white text-[9px] font-black rounded-full shadow-sm">{getStatusArabic(student.status)}</span>
                     </div>
                  </div>
               </div>
               
               <div className="hidden sm:block h-24 w-px bg-gray-200 dark:bg-gray-700 mx-4" />
               
               <div className="flex gap-4 items-center w-full sm:w-auto justify-around sm:justify-end px-2">
                  <div className="bg-emerald-500/5 dark:bg-emerald-500/10 p-4 rounded-3xl border border-emerald-500/10 text-center min-w-[100px]">
                     <p className="text-[8px] font-black text-emerald-600 dark:text-emerald-400 mb-1 uppercase tracking-wider">المعدل الفصلي</p>
                     <p className="text-3xl font-black text-emerald-600">{(student.semester_gpa || 0).toFixed(2)}</p>
                  </div>
                  <div className="bg-primary/5 dark:bg-primary/10 p-4 rounded-3xl border border-primary/10 text-center min-w-[100px]">
                     <p className="text-[9px] font-black text-primary mb-1 uppercase tracking-wider">المعدل التراكمي</p>
                     <p className="text-3xl font-black text-primary">{student.cumulative_gpa.toFixed(2)}</p>
                  </div>
               </div>
            </div>

            {/* 3. ULTRA COMPACT TABLE */}
            <div className="mb-6">
               <div className="flex items-center justify-between mb-4 px-2">
                  <div className="flex items-center gap-2">
                     <div className="w-1.5 h-6 bg-primary rounded-full" />
                     <h3 className="font-black text-sm text-gray-800 dark:text-white tracking-tight">السجل الدراسي</h3>
                  </div>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{student.subjects?.length || 0} مقررات</p>
               </div>
               
               <div className="rounded-[1.2rem] overflow-hidden border border-gray-100 dark:border-gray-800 shadow-md">
                  <div className="overflow-x-auto scrollbar-custom">
                     <table className="w-full text-right border-collapse">
                        <thead>
                           <tr className="bg-gray-900 dark:bg-black text-white/50 font-black text-[9px] uppercase tracking-wider">
                              <th className="px-4 py-3">المادة</th>
                              <th className="px-3 py-3 text-center w-20">س</th>
                              <th className="px-3 py-3 text-center w-20">ت</th>
                              <th className="px-4 py-3 text-center w-24 text-primary">ن</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-gray-800 font-bold">
                           {student.subjects?.map((sub, idx) => (
                              <tr 
                                key={idx} 
                                onClick={() => setSelectedCourse(sub === selectedCourse ? null : sub)}
                                className={`cursor-pointer transition-all hover:bg-primary/[0.02] group ${selectedCourse === sub ? 'bg-primary/[0.05]' : ''}`}
                              >
                                 <td className="px-4 py-3 text-xs text-gray-800 dark:text-white">
                                    <div className="flex flex-col">
                                       <span className="flex items-center gap-2">
                                          <span className={`w-1 h-1 rounded-full ${selectedCourse === sub ? 'bg-primary' : 'bg-primary/20'}`} />
                                          {sub.course_name}
                                       </span>
                                       {selectedCourse === sub && (
                                          <span className="text-[9px] text-primary mt-1 font-mono flex items-center gap-1 animate-in slide-in-from-top-1 duration-200">
                                             <Info className="w-2.5 h-2.5" />
                                             كود: {sub.course_code} | الساعات: {sub.credit_hours}
                                          </span>
                                       )}
                                    </div>
                                 </td>
                                 <td className="px-3 py-3 text-center text-gray-500 font-mono text-xs">{sub.credit_hours}</td>
                                 <td className="px-3 py-3 text-center">
                                    <span className={`inline-flex items-center justify-center min-w-[28px] h-6 rounded-md font-black text-[9px] shadow-sm ${getGradeClass(sub.grade)}`}>
                                       {sub.grade}
                                    </span>
                                 </td>
                                 <td className="px-4 py-3 text-center font-black text-primary text-xs">
                                    {(sub.points * sub.credit_hours).toFixed(1)}
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>

            {/* 4. Compact Footer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6 pt-6 border-t border-dashed border-gray-100 dark:border-gray-800">
               <div className="flex gap-4 items-center bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <div className="bg-white p-2 rounded-xl shadow-md">
                    <QrCode className="w-12 h-12 text-gray-900" />
                  </div>
                  <div className="space-y-1">
                     <h4 className="font-black text-[9px] text-gray-800 dark:text-white uppercase tracking-wider">التحقق الرقمي</h4>
                     <p className="text-[8px] text-gray-400 leading-tight font-bold">
                        امسح الرمز للتأكد من صحة البيانات رسمياً.
                     </p>
                     <p className="text-[8px] font-mono text-primary font-black opacity-50 uppercase tracking-tighter truncate w-32">{hubId}</p>
                  </div>
               </div>

               <div className="flex flex-col items-center justify-center text-center space-y-2 px-4">
                  <p className="text-[8px] font-black text-gray-400 leading-tight uppercase tracking-wider">
                     مستخرج آلياً من سجلات الجامعة ولا يتطلب توقيعاً.
                  </p>
                  <div className="flex gap-1 items-center">
                     <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                     <span className="text-[7px] font-black text-emerald-500 uppercase">ClassEdu Secure v2.0</span>
                  </div>
               </div>
            </div>
         </div>

         {/* Final Bottom Bar */}
         <div className="bg-gray-900 p-3 text-center">
            <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.4em]">ARMS • ClassEdu • {new Date().toLocaleDateString('ar-EG')}</p>
         </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Reem+Kufi:wght@700&display=swap');
        
        .font-uni { font-family: 'Amiri', serif; }
        .font-college { font-family: 'Reem Kufi', sans-serif; }

        @media print {
          body { background: white !important; padding: 0 !important; }
          .print\:hidden { display: none !important; }
          .max-w-4xl { max-width: 100% !important; margin: 0 !important; border: none !important; box-shadow: none !important; }
          .rounded-[2rem], .rounded-[1.5rem], .rounded-[1.2rem], .rounded-xl { border-radius: 0 !important; }
          .shadow-2xl, .shadow-lg, .shadow-md { box-shadow: none !important; }
          .bg-white { background-color: white !important; }
        }
        .scrollbar-custom::-webkit-scrollbar {
          height: 6px;
        }
        .scrollbar-custom::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.03);
          border-radius: 10px;
        }
        .scrollbar-custom::-webkit-scrollbar-thumb {
          background: #3b82f6;
          border-radius: 10px;
          border: 1px solid transparent;
          background-clip: content-box;
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.5s ease-out; }
      `}</style>
    </div>
  );
};

export default TranscriptViewer;