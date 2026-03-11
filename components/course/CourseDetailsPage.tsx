import React, { useState } from 'react';
import { 
  ArrowRight, Star, Users, Clock, BookOpen, PlayCircle, CheckCircle, 
  ShieldCheck, MoreVertical, Flag, Share2, Info, TrendingUp, Award,
  ChevronLeft, Layout, Zap
} from 'lucide-react';
import ReportDialog from '../shared/ReportDialog';

interface Instructor {
  id: string;
  name: string;
  avatar: string;
  title: string;
}

interface Pricing {
  isPaid: boolean;
  originalPrice?: number;
  currentPrice?: number;
  currency: string;
  discountTag?: string;
}

interface Stats {
  rating: number;
  reviewsCount: number;
  studentsCount: number;
  lessonsCount: number;
  durationHours: number;
}

export interface CourseData {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  instructor: Instructor;
  pricing: Pricing;
  stats: Stats;
  syllabus: string[];
  targetAudience: string[];
  certificateAvailable: boolean;
}

interface CourseDetailsPageProps {
  courseData?: CourseData;
  onBack: () => void;
  onEnroll: (courseId: string) => void;
  onNavigateToProfile?: (instructorId: string) => void;
  onNavigateToCheckout?: (courseId: string) => void;
}

const CourseDetailsPage: React.FC<CourseDetailsPageProps> = ({ 
  courseData,
  onBack, 
  onEnroll, 
  onNavigateToProfile,
  onNavigateToCheckout
}) => {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'syllabus'>('info');

  // Default Mock Data if none provided
  const data: CourseData = courseData || {
    id: "python_101",
    title: "أساسيات البرمجة بلغة بايثون",
    description: "هذه الدورة مصممة للمبتدئين تماماً. ستتعلم أساسيات البرمجة، المتغيرات، الدوال، وكيفية بناء مشاريع حقيقية باستخدام لغة بايثون. لا تتطلب خبرة سابقة.",
    thumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80",
    instructor: {
      id: "dr_rafia",
      name: "د. رفيعة",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Rafia&backgroundColor=ffdfbf",
      title: "أستاذ مشارك - علوم الحاسب"
    },
    pricing: {
      isPaid: true,
      originalPrice: 6000,
      currentPrice: 4500,
      currency: "SDG",
      discountTag: "خصم 25%"
    },
    stats: {
      rating: 4.8,
      reviewsCount: 128,
      studentsCount: 1250,
      lessonsCount: 24,
      durationHours: 12
    },
    syllabus: [
      "تثبيت بايثون وإعداد بيئة العمل",
      "التعامل مع البيانات والمتغيرات",
      "بناء تطبيقات سطح المكتب",
      "التعامل مع قواعد البيانات SQL"
    ],
    targetAudience: [
      "المبتدئين تماماً في البرمجة",
      "طلاب كليات علوم الحاسب",
      "الباحثين عن تغيير مسارهم المهني"
    ],
    certificateAvailable: true
  };

  const handleEnrollClick = () => {
    if (data.pricing.isPaid && onNavigateToCheckout) {
      onNavigateToCheckout(data.id);
    } else {
      onEnroll(data.id);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-950 min-h-screen pb-24 animate-fade-in relative transition-colors duration-300">
      
      {/* Report Dialog */}
      <ReportDialog 
        isOpen={isReportOpen} 
        onClose={() => setIsReportOpen(false)} 
        type="course"
        targetName={data.title}
      />

      {/* Hero Header */}
      <div className="relative h-72 bg-gray-900 overflow-hidden">
         <img 
           src={data.thumbnail} 
           alt={data.title} 
           className="w-full h-full object-cover opacity-60 scale-105" 
         />
         <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"></div>
         
         <div className="absolute top-6 left-4 right-4 flex justify-between z-20">
            <div className="relative">
               <button 
                 onClick={() => setShowMenu(!showMenu)} 
                 className="p-2.5 bg-white/10 backdrop-blur-xl rounded-2xl text-white hover:bg-white/20 transition-all border border-white/10"
               >
                  <MoreVertical className="w-6 h-6" />
               </button>
               
               {showMenu && (
                 <div className="absolute top-14 left-0 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden w-48 animate-scale-in origin-top-left z-50 border dark:border-gray-800">
                    <button className="w-full flex items-center justify-end gap-3 px-4 py-3.5 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 border-b dark:border-gray-800">
                       <span>مشاركة الدورة</span>
                       <Share2 className="w-4 h-4 text-primary" />
                    </button>
                    <button 
                      onClick={() => { setIsReportOpen(true); setShowMenu(false); }}
                      className="w-full flex items-center justify-end gap-3 px-4 py-3.5 text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10"
                    >
                       <span>إبلاغ عن محتوى</span>
                       <Flag className="w-4 h-4" />
                    </button>
                 </div>
               )}
            </div>

            <button 
              onClick={onBack} 
              className="p-2.5 bg-white/10 backdrop-blur-xl rounded-2xl text-white hover:bg-white/20 transition-all border border-white/10"
            >
                <ArrowRight className="w-6 h-6" />
            </button>
         </div>

         {/* Floating Badge on Image */}
         <div className="absolute bottom-16 right-4 flex flex-col items-end gap-1">
            {data.pricing.discountTag && (
                <span className="bg-red-500 text-white text-[9px] font-black px-2 py-1 rounded-lg animate-pulse">
                    {data.pricing.discountTag}
                </span>
            )}
            <h1 className="text-2xl font-black text-white text-right leading-tight max-w-[80%] drop-shadow-lg">
                {data.title}
            </h1>
         </div>
      </div>

      {/* Course Info Card (Floating) */}
      <div className="px-4 -mt-10 relative z-10">
         <div className="bg-white dark:bg-gray-900 rounded-[2rem] shadow-2xl p-6 border border-gray-100 dark:border-gray-800 transition-colors">
            <div className="flex justify-between items-center mb-5">
               <div className="flex items-center gap-1.5 bg-orange-50 dark:bg-orange-900/20 text-orange-600 px-3 py-1 rounded-xl">
                  <span className="font-black text-sm">{data.stats.rating}</span>
                  <Star className="w-4 h-4 fill-current" />
                  <span className="text-[9px] font-bold text-orange-400">({data.stats.reviewsCount} تقييم)</span>
               </div>
               <span className="bg-primary/10 text-primary text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">الأكثر طلباً</span>
            </div>
            
            <div 
              className="flex items-center justify-end gap-3 mb-6 cursor-pointer bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl border border-transparent hover:border-primary/20 transition-all group"
              onClick={() => onNavigateToProfile && onNavigateToProfile(data.instructor.id)}
            >
               <div className="text-right">
                  <p className="text-sm font-black text-gray-800 dark:text-white group-hover:text-primary transition-colors">{data.instructor.name}</p>
                  <p className="text-[10px] text-gray-400 font-bold">{data.instructor.title}</p>
               </div>
               <div className="w-12 h-12 rounded-2xl bg-gray-200 dark:bg-gray-700 overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                  <img src={data.instructor.avatar} alt={data.instructor.name} className="w-full h-full object-cover" />
               </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t dark:border-gray-800 pt-5">
               <div className="flex flex-col items-center">
                  <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center mb-2">
                    <Users className="w-5 h-5 text-blue-500" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">طلاب</span>
                  <span className="text-xs font-black text-gray-800 dark:text-white">{data.stats.studentsCount}</span>
               </div>
               <div className="flex flex-col items-center">
                  <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-xl flex items-center justify-center mb-2">
                    <Clock className="w-5 h-5 text-purple-500" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">المدة</span>
                  <span className="text-xs font-black text-gray-800 dark:text-white">{data.stats.durationHours} ساعة</span>
               </div>
               <div className="flex flex-col items-center">
                  <div className="w-10 h-10 bg-green-50 dark:bg-green-900/20 rounded-xl flex items-center justify-center mb-2">
                    <BookOpen className="w-5 h-5 text-green-500" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">دروس</span>
                  <span className="text-xs font-black text-gray-800 dark:text-white">{data.stats.lessonsCount} درس</span>
               </div>
            </div>
         </div>
      </div>

      {/* Tabs */}
      <div className="flex px-4 mt-6 gap-2">
         <button 
           onClick={() => setActiveTab('info')}
           className={`flex-1 py-3 rounded-2xl text-xs font-black transition-all ${activeTab === 'info' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}
         >
            التفاصيل
         </button>
         <button 
           onClick={() => setActiveTab('syllabus')}
           className={`flex-1 py-3 rounded-2xl text-xs font-black transition-all ${activeTab === 'syllabus' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}
         >
            المنهج الدراسي
         </button>
      </div>

      {/* Dynamic Content Body */}
      <div className="p-4 space-y-8 mb-10 overflow-hidden">
         
         {activeTab === 'info' ? (
             <div className="space-y-8 animate-slide-up">
                <div className="space-y-3 text-right">
                    <div className="flex items-center justify-end gap-2 text-gray-800 dark:text-white font-black">
                        <Layout className="w-4 h-4 text-primary" />
                        <h2 className="text-lg">عن هذه الدورة</h2>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-bold leading-relaxed pr-6 border-r-2 border-gray-100 dark:border-gray-800">
                        {data.description}
                    </p>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-end gap-2 text-gray-800 dark:text-white font-black">
                        <Users className="w-4 h-4 text-primary" />
                        <h2 className="text-lg">لمن هذا الكورس؟</h2>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        {data.targetAudience.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3 bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                                <span className="text-xs font-bold text-gray-600 dark:text-gray-300 flex-1 text-right">{item}</span>
                                <div className="w-6 h-6 bg-primary/10 rounded-lg flex items-center justify-center text-primary font-black text-[10px]">
                                    {idx + 1}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {data.certificateAvailable && (
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[2rem] p-6 text-white relative overflow-hidden shadow-xl">
                        <Zap className="absolute -left-4 -top-4 w-24 h-24 text-white/10" />
                        <div className="relative z-10 flex gap-4 items-start">
                            <div className="text-right flex-1">
                                <h3 className="font-black text-lg mb-1">شهادة معتمدة</h3>
                                <p className="text-[10px] text-blue-100 font-bold leading-relaxed">احصل على شهادة إتمام موثقة من كلاس إيدو عند الانتهاء من جميع المتطلبات بنجاح.</p>
                            </div>
                            <Award className="w-10 h-10 text-yellow-400 shrink-0" />
                        </div>
                    </div>
                )}
             </div>
         ) : (
             <div className="space-y-4 animate-slide-up">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-800 flex gap-3 items-center">
                    <Info className="w-5 h-5 text-blue-500" />
                    <p className="text-[10px] font-black text-blue-700 dark:text-blue-400 text-right flex-1">يحتوي المنهج على دروس فيديو، اختبارات تفاعلية، وملفات PDF.</p>
                </div>
                {data.syllabus.map((lesson, idx) => (
                    <div key={idx} className="flex items-center gap-4 bg-white dark:bg-gray-900 p-5 rounded-3xl border border-gray-100 dark:border-gray-800 group hover:border-primary/30 transition-all">
                        <div className="text-right flex-1">
                            <h4 className="text-sm font-black text-gray-800 dark:text-white">{lesson}</h4>
                            <p className="text-[9px] text-gray-400 font-bold">الدرس رقم {idx + 1}</p>
                        </div>
                        <PlayCircle className="w-8 h-8 text-gray-200 group-hover:text-primary transition-colors" />
                    </div>
                ))}
             </div>
         )}

      </div>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800 p-5 max-w-md mx-auto flex items-center gap-4 z-40 shadow-2xl rounded-t-[2.5rem]">
         <div className="flex-1 text-right flex flex-col">
            {data.pricing.originalPrice && (
                <span className="text-[10px] text-gray-400 line-through font-bold">
                    {data.pricing.originalPrice} {data.pricing.currency}
                </span>
            )}
            <span className="text-xl font-black text-primary drop-shadow-sm">
                {data.pricing.currentPrice || 'مجاني'} {data.pricing.currentPrice ? data.pricing.currency : ''}
            </span>
         </div>
         <button 
           onClick={handleEnrollClick}
           className="bg-primary text-white py-4 px-10 rounded-2xl font-black text-sm shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
         >
            <span>{data.pricing.isPaid ? 'شراء الدورة' : 'بدء التعلم مجاناً'}</span>
            <PlayCircle className="w-5 h-5" />
         </button>
      </div>

    </div>
  );
};

export default CourseDetailsPage;
