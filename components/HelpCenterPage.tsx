import React, { useState } from 'react';
import { ArrowRight, Search, ChevronDown, ChevronUp, MessageCircle, Mail, Phone, FileQuestion, Book } from 'lucide-react';

interface HelpCenterPageProps {
  onBack: () => void;
}

const HelpCenterPage: React.FC<HelpCenterPageProps> = ({ onBack }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    { id: 1, q: "كيف يمكنني شحن رصيد المحفظة؟", a: "يمكنك شحن المحفظة عن طريق التحويل البنكي أو عبر تطبيق بنكك، ثم رفع الإيصال من صفحة المحفظة." },
    { id: 2, q: "هل الشهادات معتمدة؟", a: "نعم، جميع الشهادات الصادرة من المنصة معتمدة من الجهات التعليمية الشريكة ويمكن التحقق منها عبر رمز QR." },
    { id: 3, q: "كيف أتواصل مع المعلم؟", a: "يمكنك التواصل مع المعلم مباشرة عبر ميزة الدردشة المتاحة في صفحة الدورة أو الملف الشخصي للمعلم." },
    { id: 4, q: "نسيت كلمة المرور، ماذا أفعل؟", a: "يمكنك استعادة كلمة المرور من صفحة تسجيل الدخول بالضغط على 'نسيت كلمة المرور' واتباع التعليمات المرسلة لبريدك." },
  ];

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-6 animate-fade-in">
      
      {/* Header with Search */}
      <div className="bg-primary pb-8 pt-4 px-4 rounded-b-[2.5rem]">
         <div className="flex items-center justify-between mb-6 text-white">
            <button onClick={onBack} className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors">
               <ArrowRight className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold">مركز المساعدة</h1>
            <div className="w-9"></div>
         </div>
         
         <div className="relative">
            <input 
              type="text" 
              placeholder="كيف يمكننا مساعدتك؟" 
              className="w-full bg-white rounded-xl py-3 px-4 pr-10 text-right text-sm focus:outline-none shadow-lg text-gray-800"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
         </div>
      </div>

      <div className="px-4 -mt-4">
         {/* Categories */}
         <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-white p-3 rounded-xl shadow-sm text-center flex flex-col items-center">
               <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-2">
                  <FileQuestion className="w-5 h-5" />
               </div>
               <span className="text-xs font-bold text-gray-700">أسئلة عامة</span>
            </div>
            <div className="bg-white p-3 rounded-xl shadow-sm text-center flex flex-col items-center">
               <div className="w-10 h-10 bg-green-50 text-green-500 rounded-full flex items-center justify-center mb-2">
                  <Book className="w-5 h-5" />
               </div>
               <span className="text-xs font-bold text-gray-700">الدورات</span>
            </div>
            <div className="bg-white p-3 rounded-xl shadow-sm text-center flex flex-col items-center">
               <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center mb-2">
                  <MessageCircle className="w-5 h-5" />
               </div>
               <span className="text-xs font-bold text-gray-700">الشكاوى</span>
            </div>
         </div>

         {/* FAQs */}
         <div className="space-y-3 mb-8">
            <h3 className="font-bold text-gray-800 text-right mb-2">الأسئلة الشائعة</h3>
            {faqs.map((faq) => (
               <div key={faq.id} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  <button 
                    onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
                    className="w-full p-4 flex justify-between items-center text-right hover:bg-gray-50 transition-colors"
                  >
                     <div className={`p-1 rounded-full ${openFaq === faq.id ? 'bg-primary/10 text-primary' : 'text-gray-400'}`}>
                        {openFaq === faq.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                     </div>
                     <span className="font-bold text-gray-700 text-sm flex-1 mr-3">{faq.q}</span>
                  </button>
                  {openFaq === faq.id && (
                     <div className="px-4 pb-4 pt-0 text-right">
                        <p className="text-sm text-gray-500 leading-relaxed bg-gray-50 p-3 rounded-lg">{faq.a}</p>
                     </div>
                  )}
               </div>
            ))}
         </div>

         {/* Contact Support */}
         <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6">
            <h3 className="font-bold text-gray-800 text-right mb-4">لا تزال بحاجة للمساعدة؟</h3>
            <div className="space-y-3">
               <button className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-primary/30 transition-colors group">
                  <div className="w-8 h-8 bg-green-50 text-green-600 rounded-full flex items-center justify-center group-hover:bg-green-600 group-hover:text-white transition-colors">
                     <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="text-right flex-1 mr-3">
                     <span className="block font-bold text-gray-700 text-sm">محادثة مباشرة</span>
                     <span className="text-xs text-gray-400">متاح 24/7</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 rotate-180" />
               </button>

               <button className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-primary/30 transition-colors group">
                  <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                     <Mail className="w-4 h-4" />
                  </div>
                  <div className="text-right flex-1 mr-3">
                     <span className="block font-bold text-gray-700 text-sm">راسلنا عبر البريد</span>
                     <span className="text-xs text-gray-400">الرد خلال 24 ساعة</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 rotate-180" />
               </button>
               
               <button className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-primary/30 transition-colors group">
                  <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
                     <Phone className="w-4 h-4" />
                  </div>
                  <div className="text-right flex-1 mr-3">
                     <span className="block font-bold text-gray-700 text-sm">اتصل بنا</span>
                     <span className="text-xs text-gray-400">أوقات العمل الرسمية</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 rotate-180" />
               </button>
            </div>
         </div>

      </div>
    </div>
  );
};

export default HelpCenterPage;