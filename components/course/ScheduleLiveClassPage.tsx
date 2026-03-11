import React, { useState } from 'react';
import { ArrowRight, Calendar, Clock, Radio, Users, Check } from 'lucide-react';

interface ScheduleLiveClassPageProps {
  onBack: () => void;
}

const ScheduleLiveClassPage: React.FC<ScheduleLiveClassPageProps> = ({ onBack }) => {
  const [scheduled, setScheduled] = useState(false);

  const handleSchedule = () => {
    setScheduled(true);
    setTimeout(() => {
      onBack();
    }, 2000);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen pb-6 animate-fade-in">
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">جدولة حصة مباشرة</h1>
        <div className="w-9"></div>
      </div>

      <div className="p-4 space-y-6">
        
        {/* Title Input */}
        <div>
          <label className="block text-right text-sm font-bold text-gray-700 mb-2">عنوان الحصة</label>
          <input 
            type="text" 
            placeholder="مثال: مراجعة الوحدة الأولى" 
            className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 focus:border-primary focus:bg-white outline-none" 
          />
        </div>

        {/* Subject Select */}
        <div>
           <label className="block text-right text-sm font-bold text-gray-700 mb-2">المادة / الصف</label>
           <select className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 outline-none text-gray-600">
             <option>الرياضيات - خامس ابتدائي</option>
             <option>العلوم - أول متوسط</option>
             <option>اللغة العربية - ثالث ثانوي</option>
             <option>الفيزياء - ثاني ثانوي</option>
             <option>الكيمياء - ثالث ثانوي</option>
           </select>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-3">
           <div>
              <label className="block text-right text-sm font-bold text-gray-700 mb-2">التاريخ</label>
              <div className="relative">
                 <input type="date" className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 focus:border-primary outline-none" />
                 <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
           </div>
           <div>
              <label className="block text-right text-sm font-bold text-gray-700 mb-2">الوقت</label>
              <div className="relative">
                 <input type="time" className="w-full p-3 border border-gray-200 rounded-xl text-right bg-gray-50 focus:border-primary outline-none" />
                 <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
           </div>
        </div>

        {/* Duration Chips */}
        <div>
           <label className="block text-right text-sm font-bold text-gray-700 mb-2">مدة الحصة</label>
           <div className="flex gap-2 flex-row-reverse">
              <button className="flex-1 py-2 rounded-lg border border-primary bg-primary/5 text-primary text-sm font-bold">45 دقيقة</button>
              <button className="flex-1 py-2 rounded-lg border border-gray-200 bg-white text-gray-600 text-sm hover:border-gray-300">60 دقيقة</button>
              <button className="flex-1 py-2 rounded-lg border border-gray-200 bg-white text-gray-600 text-sm hover:border-gray-300">90 دقيقة</button>
           </div>
        </div>

        {/* Target Audience */}
        <div className="bg-gray-50 p-4 rounded-xl flex items-center justify-between border border-gray-100">
           <div className="w-10 h-6 bg-green-500 rounded-full relative cursor-pointer">
              <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
           </div>
           <div className="text-right">
              <span className="block font-bold text-sm text-gray-800">تنبيه طلاب الفصل</span>
              <span className="text-xs text-gray-500">سيصل إشعار لـ 35 طالب</span>
           </div>
           <Users className="w-6 h-6 text-gray-400" />
        </div>

      </div>

      <div className="p-4 mt-auto">
        <button 
          onClick={handleSchedule}
          disabled={scheduled}
          className={`w-full py-3.5 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 
             ${scheduled ? 'bg-green-500 text-white' : 'bg-primary text-white hover:bg-primary-hover'}
          `}
        >
          {scheduled ? (
             <>
               <span>تمت الجدولة بنجاح</span>
               <Check className="w-5 h-5" />
             </>
          ) : (
             <>
               <span>تأكيد الموعد</span>
               <Radio className="w-5 h-5" />
             </>
          )}
        </button>
      </div>
    </div>
  );
};

export default ScheduleLiveClassPage;