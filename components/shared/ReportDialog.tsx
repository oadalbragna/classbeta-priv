import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';

export type ReportType = 'user' | 'group' | 'lecture' | 'course' | 'comment' | 'live' | 'bot' | 'other';

interface ReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  type: ReportType;
  targetName: string; // The name of the person/group/course being reported
  onSubmit?: (data: { reason: string; details: string }) => void;
}

const ReportDialog: React.FC<ReportDialogProps> = ({ isOpen, onClose, type, targetName, onSubmit }) => {
  const [step, setStep] = useState<'reason' | 'details' | 'success'>('reason');
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dynamic reasons based on the type provided
  const getReasons = () => {
    switch (type) {
      case 'user': // For Private Chat
        return [
          "رسائل مخلة للآداب",
          "إساءة أو شتائم",
          "يزعجني / Spam",
          "حساب وهمي / انتحال شخصية",
          "أخرى"
        ];
      case 'group': // For Group Chat
        return [
          "محتوى غير لائق / مخل",
          "إساءة أو تنمر",
          "غش أو احتيال",
          "نشر معلومات مضللة",
          "أخرى"
        ];
      case 'lecture':
      case 'course':
        return [
          "محتوى لا يعمل / جودة سيئة",
          "محتوى مسروق / حقوق ملكية",
          "معلومات خاطئة",
          "محتوى غير أخلاقي",
          "أخرى"
        ];
      case 'live':
        return [
           "عنف أو إيذاء",
           "محتوى إباحي",
           "خطاب كراهية",
           "مشاكل في البث / تقطيع",
           "أخرى"
        ];
      case 'comment':
        return [
           "تعليق مسيء / تنمر",
           "بريد عشوائي / إعلانات",
           "معلومات مضللة",
           "ألفاظ نابية",
           "أخرى"
        ];
      case 'bot':
        return [
           "معلومات غير دقيقة",
           "إجابة متحيزة",
           "محتوى ضار أو غير آمن",
           "لا يفهم السياق",
           "أخرى"
        ];
      default:
        return ["محتوى غير لائق", "احتيال", "أخرى"];
    }
  };

  const reasons = getReasons();

  // Reset state when dialog opens
  useEffect(() => {
    if (isOpen) {
      setStep('reason');
      setSelectedReason(null);
      setDetails('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleSubmit = () => {
    setIsSubmitting(true);
    if (onSubmit) {
      onSubmit({ reason: selectedReason || 'أخرى', details });
    }
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setStep('success');
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>

      {/* Dialog Panel */}
      <div className={`
        bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-2xl p-6 relative z-10 shadow-2xl transform transition-transform duration-300 ease-out
        ${isOpen ? 'translate-y-0' : 'translate-y-full'}
      `}>
        
        {/* Close Handle / Button */}
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 sm:hidden"></div>
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors hidden sm:block"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>

        {/* Content */}
        {step === 'reason' && (
          <div className="animate-fade-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-3 border-4 border-red-50">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-800">الإبلاغ عن مخالفة</h2>
              <p className="text-sm text-gray-500 mt-1">
                الابلاغ عن: <span className="font-bold text-gray-700">{targetName}</span>
              </p>
            </div>

            <div className="space-y-3 mb-6">
              {reasons.map((reason, idx) => (
                <button
                  key={idx}
                  onClick={() => { setSelectedReason(reason); setStep('details'); }}
                  className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:border-red-200 hover:bg-red-50 transition-all group text-right"
                >
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-red-400 rotate-180" />
                  <span className="font-bold text-gray-700 group-hover:text-red-700">{reason}</span>
                </button>
              ))}
            </div>
            
            <button onClick={onClose} className="w-full py-3 text-gray-500 font-bold text-sm">إلغاء</button>
          </div>
        )}

        {step === 'details' && (
          <div className="animate-slide-in-right">
            <div className="flex items-center gap-2 mb-4 cursor-pointer" onClick={() => setStep('reason')}>
               <ChevronRight className="w-5 h-5 text-gray-400" />
               <span className="text-sm text-gray-500 font-bold">رجوع</span>
            </div>

            <h3 className="text-lg font-bold text-gray-800 text-right mb-2">{selectedReason}</h3>
            <p className="text-xs text-gray-500 text-right mb-4">هل تريد إضافة تفاصيل أخرى لمساعدتنا؟ (اختياري)</p>

            <textarea 
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="اكتب توضيحاً للمشكلة..."
              className="w-full p-4 border border-gray-200 rounded-xl bg-gray-50 h-32 focus:outline-none focus:ring-1 focus:ring-red-500 focus:bg-white text-right resize-none mb-6"
            ></textarea>

            <button 
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full bg-red-600 text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-red-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isSubmitting ? 'جاري الإرسال...' : 'تأكيد الإبلاغ'}
            </button>
          </div>
        )}

        {step === 'success' && (
          <div className="text-center py-8 animate-scale-in">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">تم استلام البلاغ</h2>
            <p className="text-gray-500 text-sm px-8 mb-8 leading-relaxed">
              شكراً لمساعدتنا في الحفاظ على بيئة آمنة. سيقوم فريقنا بمراجعة البلاغ واتخاذ الإجراء اللازم.
            </p>
            <button 
              onClick={onClose}
              className="w-full bg-gray-100 text-gray-800 py-3.5 rounded-xl font-bold hover:bg-gray-200 transition-all"
            >
              حسناً، فهمت
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default ReportDialog;