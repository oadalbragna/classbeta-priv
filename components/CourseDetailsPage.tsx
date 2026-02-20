import React, { useState } from 'react';
import { ArrowRight, Star, Users, Clock, BookOpen, PlayCircle, CheckCircle, ShieldCheck, MoreVertical, Flag, Share2 } from 'lucide-react';
import ReportDialog from './ReportDialog';

interface CourseDetailsPageProps {
  onBack: () => void;
  onEnroll: () => void;
  onNavigateToProfile?: () => void;
  onNavigateToCheckout?: () => void;
}

const CourseDetailsPage: React.FC<CourseDetailsPageProps> = ({ 
  onBack, 
  onEnroll, 
  onNavigateToProfile,
  onNavigateToCheckout
}) => {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const isPaid = true; // Toggle for demo

  const handleEnrollClick = () => {
    if (isPaid && onNavigateToCheckout) {
      onNavigateToCheckout();
    } else {
      onEnroll();
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen pb-24 animate-fade-in relative">
      
      {/* Report Dialog */}
      <ReportDialog 
        isOpen={isReportOpen} 
        onClose={() => setIsReportOpen(false)} 
        type="course"
        targetName="أساسيات البرمجة بلغة بايثون"
      />

      {/* Hero Header */}
      <div className="relative h-64 bg-gray-900">
         <img 
           src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80" 
           alt="Cover" 
           className="w-full h-full object-cover opacity-60" 
         />
         <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
         
         <div className="absolute top-4 left-0 right-0 flex justify-between px-4 z-20">
            <div className="relative">
               <button 
                 onClick={() => setShowMenu(!showMenu)} 
                 className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors"
               >
                  <MoreVertical className="w-6 h-6" />
               </button>
               
               {showMenu && (
                 <div className="absolute top-12 left-0 bg-white rounded-xl shadow-xl overflow-hidden w-40 animate-scale-in origin-top-left">
                    <button className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-b border-gray-50">
                       <span>مشاركة الدورة</span>
                       <Share2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => { setIsReportOpen(true); setShowMenu(false); }}
                      className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50"
                    >
                       <span>إبلاغ عن محتوى</span>
                       <Flag className="w-4 h-4" />
                    </button>
                 </div>
               )}
            </div>

            <button 
              onClick={onBack} 
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors"
            >
                <ArrowRight className="w-6 h-6" />
            </button>
         </div>
      </div>

      {/* Course Info Card (Floating) */}
      <div className="px-4 -mt-12 relative z-10">
         <div className="bg-white rounded-2xl shadow-xl p-5 border border-gray-100">
            <div className="flex justify-between items-start mb-2">
               <span className="bg-yellow-100 text-yellow-700 text-[10px] font-bold px-2 py-0.5 rounded-full">الأكثر مبيعاً</span>
               <div className="flex items-center gap-1 text-orange-500">
                  <span className="font-bold text-sm">4.8</span>
                  <Star className="w-4 h-4 fill-current" />
               </div>
            </div>
            
            <h1 className="text-xl font-bold text-gray-800 text-right mb-2">أساسيات البرمجة بلغة بايثون</h1>
            
            <div 
              className="flex items-center justify-end gap-2 mb-4 cursor-pointer hover:bg-gray-50 p-1 rounded-lg transition-colors"
              onClick={onNavigateToProfile}
            >
               <div className="text-right">
                  <p className="text-sm font-bold text-gray-700">د. رفيعة</p>
                  <p className="text-xs text-gray-500">أستاذ مشارك - علوم الحاسب</p>
               </div>
               <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
                  <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Rafia&backgroundColor=ffdfbf" alt="Instructor" className="w-full h-full object-cover" />
               </div>
            </div>

            <div className="flex justify-between border-t border-gray-100 pt-4">
               <div className="flex flex-col items-center">
                  <Users className="w-5 h-5 text-gray-400 mb-1" />
                  <span className="text-xs font-bold text-gray-700">1.2k طالب</span>
               </div>
               <div className="flex flex-col items-center">
                  <Clock className="w-5 h-5 text-gray-400 mb-1" />
                  <span className="text-xs font-bold text-gray-700">12 ساعة</span>
               </div>
               <div className="flex flex-col items-center">
                  <BookOpen className="w-5 h-5 text-gray-400 mb-1" />
                  <span className="text-xs font-bold text-gray-700">24 درس</span>
               </div>
            </div>
         </div>
      </div>

      {/* Content Tabs / Description */}
      <div className="p-4 space-y-6">
         
         <div className="space-y-2 text-right">
            <h2 className="font-bold text-gray-800 text-lg">عن الدورة</h2>
            <p className="text-sm text-gray-500 leading-relaxed">
               هذه الدورة مصممة للمبتدئين تماماً. ستتعلم أساسيات البرمجة، المتغيرات، الدوال، وكيفية بناء مشاريع حقيقية باستخدام لغة بايثون. لا تتطلب خبرة سابقة.
            </p>
         </div>

         <div className="space-y-3">
            <h2 className="font-bold text-gray-800 text-lg text-right">ماذا ستتعلم؟</h2>
            <div className="grid grid-cols-1 gap-2">
               <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl">
                  <span className="text-sm text-gray-700">تثبيت بايثون وإعداد بيئة العمل</span>
                  <CheckCircle className="w-5 h-5 text-green-500 shrink-0 ml-auto" />
               </div>
               <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl">
                  <span className="text-sm text-gray-700">التعامل مع البيانات والمتغيرات</span>
                  <CheckCircle className="w-5 h-5 text-green-500 shrink-0 ml-auto" />
               </div>
               <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl">
                  <span className="text-sm text-gray-700">بناء تطبيقات سطح المكتب</span>
                  <CheckCircle className="w-5 h-5 text-green-500 shrink-0 ml-auto" />
               </div>
               <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl">
                  <span className="text-sm text-gray-700">التعامل مع قواعد البيانات SQL</span>
                  <CheckCircle className="w-5 h-5 text-green-500 shrink-0 ml-auto" />
               </div>
            </div>
         </div>

         <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3 items-start">
            <ShieldCheck className="w-6 h-6 text-blue-500 shrink-0" />
            <div className="text-right">
               <h3 className="font-bold text-gray-800 text-sm">شهادة معتمدة</h3>
               <p className="text-xs text-gray-600">احصل على شهادة إتمام موثقة عند الانتهاء من جميع الدروس والاختبارات.</p>
            </div>
         </div>

      </div>

      {/* Sticky Bottom Bar - Absolute */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 max-w-md mx-auto flex items-center gap-4 z-20">
         <div className="flex-1 text-right">
            <p className="text-xs text-gray-400 line-through">6000 SDG</p>
            <p className="text-lg font-bold text-primary">4500 SDG</p>
         </div>
         <button 
           onClick={handleEnrollClick}
           className="bg-primary text-white py-3 px-8 rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-transform active:scale-95 flex items-center gap-2"
         >
            <span>{isPaid ? 'شراء الآن' : 'انضم الآن'}</span>
            <PlayCircle className="w-5 h-5" />
         </button>
      </div>

    </div>
  );
};

export default CourseDetailsPage;