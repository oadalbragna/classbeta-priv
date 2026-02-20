
import React, { useState, useRef } from 'react';
import { 
  Wallet, Star, ArrowUpRight, ArrowDownLeft, RefreshCcw, RefreshCw,
  Users, QrCode, Copy, Share2, Settings, ChevronRight, 
  CreditCard, Smartphone, CheckCircle2, Clock, Camera,
  MoreVertical, Check, X, ArrowRight, ShieldCheck, Banknote, Target, ArrowLeft
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface WalletPageProps {
  onBack: () => void;
}

type SubView = 'main' | 'withdraw' | 'deposit' | 'transfer' | 'invite-settings' | 'invited-list';
type BankType = 'bankak' | 'fawry' | 'ocash' | 'balance';
type WithdrawStep = 1 | 2 | 3;

// Icons defined outside to prevent re-creation on render
const Building2 = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M16 18h.01"/></svg>;
const Zap = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const FileText = ({className}: {className?: string}) => <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>;

const WalletPage: React.FC<WalletPageProps> = ({ onBack }) => {
  const { t, dir } = useTheme();
  
  // State for View Management
  const [currentView, setCurrentView] = useState<SubView>('main');
  
  // Wallet Data
  const [balance, setBalance] = useState(25000); // SDG
  
  // Invite Settings
  const [inviteConfig, setInviteConfig] = useState({
    enabled: true,
    key: "MUB-2026",
    expiry: "month" as 'hour' | 'day' | 'month',
    link: "https://classedu.app/i/MUB-2026"
  });

  // Withdrawal State
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [selectedBank, setSelectedBank] = useState<BankType | null>(null);
  const [bankDetails, setBankDetails] = useState({ accountName: '', accountNumber: '' });
  const [withdrawProcess, setWithdrawProcess] = useState<{status: 'idle' | 'processing' | 'completed', step: WithdrawStep}>({ status: 'idle', step: 1 });

  // Invited List State (Moved to top level)
  const [invitedTab, setInvitedTab] = useState<'paid' | 'unpaid'>('paid');

  // Mock Invited Data
  const invitedUsers = [
    { id: 1, name: "أحمد محمد", status: "paid", amount: 1500, date: "20/02/2024" },
    { id: 2, name: "سارة علي", status: "unpaid", amount: 0, date: "21/02/2024" },
    { id: 3, name: "عمر خالد", status: "paid", amount: 1500, date: "22/02/2024" },
    { id: 4, name: "خالد يوسف", status: "unpaid", amount: 0, date: "22/02/2024" },
  ];

  // Mock Activities for Main View
  const recentActivities = [
    {
      id: 1,
      type: 'join',
      title: "انضمام: احمد علي",
      subtitle: "عبر كودك الخاص",
      amount: "+ 300",
      label: "نقاط دعوة",
      icon: <Users className="w-5 h-5 text-primary" />,
      bg: "bg-primary/10"
    },
    {
      id: 2,
      type: 'task',
      title: "إتمام اختبار الوحدة",
      subtitle: "منذ 3 ساعات",
      amount: "+ 100",
      label: "نشاط",
      icon: <Check className="w-5 h-5 text-blue-600" />,
      bg: "bg-blue-50"
    },
    {
      id: 3,
      type: 'payment',
      title: "اشتراك مدفوع: سارة",
      subtitle: "تم الدفع بنجاح",
      amount: "+ 1000",
      label: "عمولة",
      icon: <Banknote className="w-5 h-5 text-green-600" />,
      bg: "bg-green-50"
    }
  ];

  // Helper Functions
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("تم النسخ للحافظة");
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'ClassEdu Invite',
        text: `اشترك باستخدام كودي: ${inviteConfig.key}`,
        url: inviteConfig.link
      });
    } else {
      handleCopy(inviteConfig.link);
    }
  };

  const startWithdrawal = () => {
    if (!withdrawAmount || !selectedBank) return alert("يرجى إكمال البيانات");
    if (selectedBank !== 'balance' && (!bankDetails.accountName || !bankDetails.accountNumber)) return alert("يرجى إدخال بيانات الحساب");
    
    setWithdrawProcess({ status: 'processing', step: 1 });
    
    // Simulate Process Steps
    setTimeout(() => setWithdrawProcess(prev => ({ ...prev, step: 2 })), 2000);
    setTimeout(() => setWithdrawProcess({ status: 'completed', step: 3 }), 5000);
  };

  const saveScreenshot = () => {
    alert("تم حفظ لقطة الشاشة في المعرض (محاكاة)");
  };

  // --- SUB-COMPONENTS RENDERERS ---

  const renderHeader = (title: string, customBack?: () => void) => (
    <div className="flex items-center justify-between mb-6">
      <button onClick={customBack || onBack} className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-sm text-gray-500 hover:text-primary transition-colors">
          {dir === 'ltr' ? <ArrowLeft className="w-6 h-6" /> : <ArrowRight className="w-6 h-6" />}
      </button>
      <h1 className="text-xl font-black text-gray-800 dark:text-white">{title}</h1>
      <div className="w-9"></div>
    </div>
  );

  const renderMainView = () => (
    <div className="space-y-6 animate-fade-in pt-4">
      {/* Top Header */}
      <div className="flex justify-between items-center mb-2 px-2">
         <button onClick={onBack} className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-sm text-gray-500 hover:text-primary transition-colors">
            {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
         </button>
         <button onClick={() => setCurrentView('withdraw')} className="flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-gray-800 rounded-full shadow-sm text-xs font-black text-primary hover:bg-gray-50 transition-colors">
            <span>{balance.toLocaleString()} SDG</span>
            <Wallet className="w-4 h-4" />
         </button>
      </div>

      {/* Ambassador Program Card */}
      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden">
         <div className="absolute -top-10 -left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
         
         <div className="text-right relative z-10">
            <h2 className="text-lg font-black text-gray-900 dark:text-white mb-1">Ambassador Program</h2>
            <p className="text-xs text-gray-500 font-bold leading-relaxed max-w-[90%] ml-auto">
               ادع أصدقاءك واحصل على نقاط مجانية، وهم يحصلون على خصم 1000 جنيه
            </p>
         </div>

         {/* Invite Code Box */}
         <div className="mt-6 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-3xl p-5 relative">
            <span className="absolute -top-3 right-6 bg-white dark:bg-gray-800 px-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">Your Invite Code</span>
            
            <div className="flex items-center justify-between">
               <button 
                 onClick={() => handleCopy(inviteConfig.key)}
                 className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center text-gray-400 hover:text-primary transition-colors"
               >
                  <Copy className="w-5 h-5" />
               </button>
               <span className="text-2xl font-black text-primary tracking-wider">{inviteConfig.key}</span>
            </div>
         </div>

         {/* Action Buttons */}
         <div className="flex gap-3 mt-6">
            <button 
               onClick={() => setCurrentView('invite-settings')}
               className="flex-1 py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all"
            >
               <QrCode className="w-4 h-4" />
               <span>QR Code</span>
            </button>
            <button 
               onClick={handleShare}
               className="flex-1 py-3.5 bg-primary text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
               <Share2 className="w-4 h-4" />
               <span>Share Link</span>
            </button>
         </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
         <div className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] shadow-sm flex flex-col items-center justify-center text-center border border-gray-50 dark:border-gray-700">
            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-full flex items-center justify-center mb-2">
               <Users className="w-5 h-5" />
            </div>
            <span className="text-lg font-black text-gray-800 dark:text-white">12</span>
            <span className="text-[9px] text-gray-400 font-bold uppercase">INVITED</span>
         </div>
         <div className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] shadow-sm flex flex-col items-center justify-center text-center border border-gray-50 dark:border-gray-700">
            <div className="w-10 h-10 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-500 rounded-full flex items-center justify-center mb-2">
               <Star className="w-5 h-5 fill-current" />
            </div>
            <span className="text-lg font-black text-gray-800 dark:text-white">1200</span>
            <span className="text-[9px] text-gray-400 font-bold uppercase">EARNED</span>
         </div>
         <div className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] shadow-sm flex flex-col items-center justify-center text-center border border-gray-50 dark:border-gray-700">
            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 text-purple-500 rounded-full flex items-center justify-center mb-2">
               <Target className="w-5 h-5" />
            </div>
            <span className="text-lg font-black text-gray-800 dark:text-white">550</span>
            <span className="text-[9px] text-gray-400 font-bold uppercase">NEXT GOAL</span>
         </div>
      </div>

      {/* Recent Activity Section */}
      <div>
         <div className="flex justify-between items-center mb-4 px-2">
            <button 
               onClick={() => setCurrentView('invited-list')}
               className="text-xs font-bold text-primary hover:underline"
            >
               عرض الكل
            </button>
            <h3 className="font-black text-gray-800 dark:text-white text-sm">Recent Activity</h3>
         </div>

         <div className="space-y-3">
            {recentActivities.map(activity => (
               <div key={activity.id} className="bg-white dark:bg-gray-800 p-4 rounded-[1.5rem] shadow-sm border border-gray-50 dark:border-gray-700 flex items-center justify-between">
                  {/* Left Side (Amount) */}
                  <div className="text-left">
                     <span className="block text-sm font-black text-green-500 dir-ltr">{activity.amount}</span>
                     <span className="text-[10px] text-gray-400 font-bold">{activity.label}</span>
                  </div>

                  {/* Middle (Info) */}
                  <div className="text-right flex-1 px-4">
                     <h4 className="text-xs font-black text-gray-800 dark:text-white">{activity.title}</h4>
                     <p className="text-[10px] text-gray-400 font-medium mt-0.5">{activity.subtitle}</p>
                  </div>

                  {/* Right (Icon) */}
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${activity.bg}`}>
                     {activity.icon}
                  </div>
               </div>
            ))}
         </div>
      </div>
    </div>
  );

  const renderInviteSettings = () => (
    <div className="space-y-6 animate-slide-up">
       {renderHeader("إعدادات الدعوة", () => setCurrentView('main'))}
       
       <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 space-y-6">
          
          <div className="flex items-center justify-between">
             <div className="text-right">
                <h3 className="font-bold text-gray-800 dark:text-white text-sm">تفعيل الدعوات</h3>
                <p className="text-[10px] text-gray-400">السماح باستخدام الكود الخاص بك</p>
             </div>
             <input 
               type="checkbox" 
               checked={inviteConfig.enabled} 
               onChange={e => setInviteConfig({...inviteConfig, enabled: e.target.checked})} 
               className="toggle toggle-primary" 
             />
          </div>

          <div className="space-y-2">
             <label className="text-xs font-bold text-gray-500 block text-right">تخصيص الكود (Invite Key)</label>
             <div className="relative">
                <input 
                  type="text" 
                  value={inviteConfig.key}
                  onChange={e => setInviteConfig({...inviteConfig, key: e.target.value.toUpperCase()})}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-center font-black tracking-widest border border-gray-200 dark:border-gray-600 focus:border-primary outline-none uppercase"
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                   <QrCode className="w-5 h-5 text-gray-400" />
                </div>
             </div>
          </div>

          <div className="space-y-2">
             <label className="text-xs font-bold text-gray-500 block text-right">صلاحية الكود (Expiry)</label>
             <div className="flex gap-2">
                {[
                   { id: 'hour', label: 'ساعة واحدة' }, 
                   { id: 'day', label: 'يوم كامل' }, 
                   { id: 'month', label: 'شهر' }
                ].map(opt => (
                   <button 
                     key={opt.id}
                     onClick={() => setInviteConfig({...inviteConfig, expiry: opt.id as any})}
                     className={`flex-1 py-3 rounded-xl text-[10px] font-bold border transition-all ${inviteConfig.expiry === opt.id ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-600'}`}
                   >
                      {opt.label}
                   </button>
                ))}
             </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl flex items-start gap-3 border border-blue-100 dark:border-blue-800">
             <ShieldCheck className="w-5 h-5 text-blue-500 mt-0.5" />
             <div className="text-right">
                <p className="text-[10px] text-blue-600 dark:text-blue-300 font-bold leading-relaxed">
                   عند مشاركة الرابط، سيتم توجيه المستخدم مباشرة لصفحة التسجيل مع تعبئة بياناتك كصاحب الدعوة تلقائياً.
                </p>
             </div>
          </div>

       </div>

       <button onClick={() => { alert("تم حفظ الإعدادات"); setCurrentView('main'); }} className="w-full py-4 bg-gray-900 text-white rounded-[1.5rem] font-black text-sm shadow-xl active:scale-95 transition-all">
          حفظ التغييرات
       </button>
    </div>
  );

  const renderInvitedList = () => {
    // Uses top level state 'invitedTab' to follow rules of hooks
    const list = invitedUsers.filter(u => u.status === invitedTab);

    return (
      <div className="space-y-6 animate-slide-up h-full flex flex-col pt-4">
         {renderHeader("سجل المدعوين", () => setCurrentView('main'))}

         <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl mb-4">
            <button 
              onClick={() => setInvitedTab('paid')}
              className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${invitedTab === 'paid' ? 'bg-white shadow text-green-600' : 'text-gray-500'}`}
            >
               تم الاشتراك (مدفوع)
            </button>
            <button 
              onClick={() => setInvitedTab('unpaid')}
              className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${invitedTab === 'unpaid' ? 'bg-white shadow text-orange-500' : 'text-gray-500'}`}
            >
               معلق (غير مدفوع)
            </button>
         </div>

         <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
            {list.map(user => (
               <div key={user.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-50 dark:border-gray-700 flex justify-between items-center">
                  <div className="text-right">
                     <h4 className="font-bold text-gray-800 dark:text-white text-sm">{user.name}</h4>
                     <p className="text-[10px] text-gray-400">{user.date}</p>
                  </div>
                  {invitedTab === 'paid' ? (
                     <div className="bg-green-50 text-green-600 px-3 py-1 rounded-lg text-xs font-black dir-ltr">
                        + {user.amount} SDG
                     </div>
                  ) : (
                     <div className="bg-orange-50 text-orange-500 px-3 py-1 rounded-lg text-[10px] font-black">
                        قيد الانتظار
                     </div>
                  )}
               </div>
            ))}
            {list.length === 0 && (
               <div className="text-center py-20 text-gray-400">
                  <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-bold">لا يوجد مستخدمين في هذه القائمة</p>
               </div>
            )}
         </div>
      </div>
    );
  };

  const renderWithdraw = () => (
    <div className="space-y-6 animate-slide-up pb-10 pt-4">
       {renderHeader("سحب الرصيد", () => setCurrentView('main'))}

       {withdrawProcess.status === 'idle' ? (
         <>
            {/* Amount Input */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-sm text-center">
               <label className="text-xs text-gray-400 font-bold mb-2 block">المبلغ المراد سحبه</label>
               <div className="flex items-center justify-center gap-2 dir-ltr">
                  <input 
                    type="number" 
                    value={withdrawAmount}
                    onChange={e => setWithdrawAmount(e.target.value)}
                    placeholder="0"
                    className="text-4xl font-black text-center w-40 outline-none bg-transparent placeholder-gray-200 dark:placeholder-gray-700 dark:text-white"
                  />
                  <span className="text-xl font-bold text-gray-400">SDG</span>
               </div>
               <p className="text-[10px] text-gray-400 mt-2">الرصيد المتاح: {balance} SDG</p>
            </div>

            {/* Bank Selection */}
            <div>
               <h3 className="text-right text-sm font-bold text-gray-700 dark:text-white mb-3 px-2">اختر طريقة الاستلام</h3>
               <div className="grid grid-cols-2 gap-3">
                  {[
                     { id: 'bankak', name: 'بنكك (Bankak)', icon: <Building2 className="w-5 h-5" />, color: "text-red-600 bg-red-50" },
                     { id: 'fawry', name: 'فوري (Fawry)', icon: <Zap className="w-5 h-5" />, color: "text-blue-600 bg-blue-50" },
                     { id: 'ocash', name: 'أوكاش (O-Cash)', icon: <CreditCard className="w-5 h-5" />, color: "text-purple-600 bg-purple-50" },
                     { id: 'balance', name: 'رصيد مالي', icon: <Smartphone className="w-5 h-5" />, color: "text-green-600 bg-green-50" },
                  ].map(bank => (
                     <button 
                       key={bank.id}
                       onClick={() => setSelectedBank(bank.id as BankType)}
                       className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${selectedBank === bank.id ? 'border-primary bg-primary/5' : 'border-transparent bg-white dark:bg-gray-800 hover:border-gray-200'}`}
                     >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${bank.color}`}>
                           {bank.icon}
                        </div>
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{bank.name}</span>
                     </button>
                  ))}
               </div>
            </div>

            {/* Account Details Form */}
            {selectedBank && selectedBank !== 'balance' && (
               <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] space-y-4 animate-fade-in">
                  <div>
                     <label className="block text-right text-xs font-bold text-gray-500 mb-1">رقم الحساب</label>
                     <input 
                        type="text" 
                        value={bankDetails.accountNumber}
                        onChange={e => setBankDetails({...bankDetails, accountNumber: e.target.value})}
                        className="w-full p-3 bg-gray-50 dark:bg-gray-700 rounded-xl text-right text-sm font-bold outline-none border border-transparent focus:border-primary dark:text-white"
                        placeholder="XXXX-XXXX-XXXX"
                     />
                  </div>
                  <div>
                     <label className="block text-right text-xs font-bold text-gray-500 mb-1">اسم الحساب بالكامل</label>
                     <input 
                        type="text" 
                        value={bankDetails.accountName}
                        onChange={e => setBankDetails({...bankDetails, accountName: e.target.value})}
                        className="w-full p-3 bg-gray-50 dark:bg-gray-700 rounded-xl text-right text-sm font-bold outline-none border border-transparent focus:border-primary dark:text-white"
                        placeholder="الاسم الرباعي"
                     />
                  </div>
               </div>
            )}

            <button 
               onClick={startWithdrawal}
               className="w-full py-4 bg-primary text-white rounded-[1.5rem] font-black text-sm shadow-xl active:scale-95 transition-all mt-4"
            >
               تأكيد طلب السحب
            </button>
         </>
       ) : (
         <div className="bg-white dark:bg-gray-800 p-8 rounded-[3rem] shadow-xl text-center space-y-8 animate-scale-in">
            {/* Stepper */}
            <div className="relative flex justify-between items-center px-4">
               <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-100 -z-10"></div>
               <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 ${withdrawProcess.step >= 1 ? 'bg-primary border-primary text-white' : 'bg-white border-gray-200 text-gray-300'}`}>
                  <FileText className="w-4 h-4" />
               </div>
               <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${withdrawProcess.step >= 2 ? 'bg-yellow-500 border-yellow-500 text-white' : 'bg-white border-gray-200 text-gray-300'}`}>
                  <RefreshCw className={`w-4 h-4 ${withdrawProcess.step === 2 ? 'animate-spin' : ''}`} />
               </div>
               <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${withdrawProcess.step >= 3 ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-gray-200 text-gray-300'}`}>
                  <Check className="w-4 h-4" />
               </div>
            </div>

            <div className="space-y-2">
               <h3 className="text-xl font-black text-gray-800 dark:text-white">
                  {withdrawProcess.step === 1 ? 'الطلب مكتمل' : withdrawProcess.step === 2 ? 'قيد العملية' : 'اكتملت العملية'}
               </h3>
               <p className="text-xs text-gray-400 font-bold">
                  {withdrawProcess.step === 1 ? 'تم استلام طلب السحب بنجاح' : withdrawProcess.step === 2 ? 'جاري تحويل المبلغ لحسابك' : 'تم تحويل المبلغ بنجاح'}
               </p>
            </div>

            {withdrawProcess.step === 3 && (
               <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-2xl border border-dashed border-gray-200 dark:border-gray-600">
                  <div className="flex justify-between mb-2">
                     <span className="text-xs text-gray-500">المبلغ</span>
                     <span className="text-sm font-black text-gray-800 dark:text-white">{withdrawAmount} SDG</span>
                  </div>
                  <div className="flex justify-between mb-2">
                     <span className="text-xs text-gray-500">البنك</span>
                     <span className="text-sm font-bold text-gray-800 dark:text-white uppercase">{selectedBank}</span>
                  </div>
                  <div className="flex justify-between">
                     <span className="text-xs text-gray-500">رقم العملية</span>
                     <span className="text-xs font-mono text-gray-400">#TX-{Date.now().toString().slice(-6)}</span>
                  </div>
               </div>
            )}

            {withdrawProcess.step === 3 && (
               <button onClick={saveScreenshot} className="w-full py-3 border-2 border-gray-200 text-gray-600 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors">
                  <Camera className="w-4 h-4" />
                  حفظ الإيصال
               </button>
            )}
         </div>
       )}
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen">
       {currentView === 'main' && renderMainView()}
       {currentView === 'withdraw' && renderWithdraw()}
       {currentView === 'invite-settings' && renderInviteSettings()}
       {currentView === 'invited-list' && renderInvitedList()}
       {/* Placeholders for other views if needed */}
       {(currentView === 'deposit' || currentView === 'transfer') && (
          <div className="text-center py-20">
             {renderHeader(currentView === 'deposit' ? 'إيداع' : 'تحويل', () => setCurrentView('main'))}
             <p className="text-gray-400">هذه الميزة قادمة قريباً</p>
          </div>
       )}
    </div>
  );
};

export default WalletPage;
