import React, { useState } from 'react';
import { ArrowRight, CreditCard, Wallet, CheckCircle2, ShieldCheck, Lock, Check } from 'lucide-react';

interface CheckoutPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

const CheckoutPage: React.FC<CheckoutPageProps> = ({ onBack, onSuccess }) => {
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'card' | 'fawry'>('wallet');
  const [processing, setProcessing] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  const basePrice = 5000;
  const initialDiscount = 500;
  const [couponDiscount, setCouponDiscount] = useState(0);

  const course = {
    title: "أساسيات البرمجة بلغة بايثون",
    image: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=200"
  };

  const applyCoupon = () => {
    if (coupon.toLowerCase() === 'classedu2025') {
        setCouponDiscount(1000);
        setDiscountApplied(true);
        alert("تم تفعيل كود الخصم بنجاح!");
    } else {
        alert("كود الخصم غير صالح");
        setDiscountApplied(false);
        setCouponDiscount(0);
    }
  };

  const total = basePrice - initialDiscount - couponDiscount;

  const handlePay = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      onSuccess();
    }, 2000);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-6 animate-fade-in relative">
      
      {/* Header */}
      <div className="bg-white p-4 sticky top-0 shadow-sm z-10 flex items-center justify-between">
         <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowRight className="w-5 h-5 text-gray-600" />
         </button>
         <h1 className="text-xl font-bold text-gray-800">إتمام الشراء</h1>
         <div className="w-9"></div>
      </div>

      <div className="p-4 space-y-4">
         
         {/* Order Summary */}
         <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="font-bold text-gray-800 text-right mb-3 text-sm">ملخص الطلب</h3>
            <div className="flex gap-3 mb-4">
               <div className="flex-1 text-right">
                  <h4 className="font-bold text-gray-800 text-sm">{course.title}</h4>
                  <p className="text-xs text-gray-500">دورة كاملة • شهادة معتمدة</p>
               </div>
               <img src={course.image} alt="Course" className="w-16 h-16 rounded-lg object-cover" />
            </div>
            
            <div className="border-t border-gray-50 pt-3 space-y-2">
               <div className="flex justify-between text-sm text-gray-600">
                  <span>{basePrice.toLocaleString()} SDG</span>
                  <span>السعر الأصلي</span>
               </div>
               <div className="flex justify-between text-sm text-green-600">
                  <span>- {initialDiscount.toLocaleString()} SDG</span>
                  <span>خصم</span>
               </div>
               {discountApplied && (
                   <div className="flex justify-between text-sm text-blue-600 font-bold">
                      <span>- {couponDiscount.toLocaleString()} SDG</span>
                      <span>كوبون {coupon}</span>
                   </div>
               )}
               <div className="flex justify-between font-bold text-gray-800 pt-2 border-t border-gray-50">
                  <span>{total.toLocaleString()} SDG</span>
                  <span>الإجمالي</span>
               </div>
            </div>
         </div>

         {/* Payment Methods */}
         <div>
            <h3 className="font-bold text-gray-800 text-right mb-3 text-sm">طريقة الدفع</h3>
            <div className="space-y-3">
               <label className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${paymentMethod === 'wallet' ? 'bg-primary/5 border-primary' : 'bg-white border-gray-200'}`}>
                  <input 
                    type="radio" 
                    name="payment" 
                    checked={paymentMethod === 'wallet'}
                    onChange={() => setPaymentMethod('wallet')}
                    className="hidden"
                  />
                  <div className="flex items-center gap-3">
                     <span className="text-sm font-bold text-gray-700">المحفظة الإلكترونية</span>
                     <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                        <Wallet className="w-4 h-4" />
                     </div>
                  </div>
                  {paymentMethod === 'wallet' && <CheckCircle2 className="w-5 h-5 text-primary" />}
               </label>

               <label className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${paymentMethod === 'card' ? 'bg-primary/5 border-primary' : 'bg-white border-gray-200'}`}>
                  <input 
                    type="radio" 
                    name="payment" 
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="hidden"
                  />
                  <div className="flex items-center gap-3">
                     <span className="text-sm font-bold text-gray-700">بطاقة بنكية</span>
                     <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                        <CreditCard className="w-4 h-4" />
                     </div>
                  </div>
                  {paymentMethod === 'card' && <CheckCircle2 className="w-5 h-5 text-primary" />}
               </label>
            </div>
         </div>

         {/* Coupon */}
         <div className="bg-white p-3 rounded-xl border border-gray-100 flex gap-2">
            <button 
                onClick={applyCoupon}
                className="bg-gray-900 text-white px-4 py-2 rounded-lg text-xs font-bold active:scale-95 transition-transform"
            >
                {discountApplied ? <Check className="w-4 h-4" /> : "تطبيق"}
            </button>
            <input 
                type="text" 
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="هل لديك كود خصم؟" 
                className="flex-1 text-right outline-none text-sm bg-transparent" 
                disabled={discountApplied}
            />
         </div>

         {/* Security Note */}
         <div className="flex items-center justify-center gap-2 text-gray-400 text-xs mt-4">
            <span>مدفوعات آمنة ومشفرة 100%</span>
            <ShieldCheck className="w-4 h-4" />
         </div>

      </div>

      {/* Pay Button - Absolute */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 max-w-md mx-auto z-20">
        <button 
          onClick={handlePay}
          disabled={processing}
          className="w-full bg-primary text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
        >
           {processing ? (
              <span>جاري المعالجة...</span>
           ) : (
              <>
                 <span>دفع {total.toLocaleString()} SDG</span>
                 <Lock className="w-4 h-4" />
              </>
           )}
        </button>
      </div>

    </div>
  );
};

export default CheckoutPage;