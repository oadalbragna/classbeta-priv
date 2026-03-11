import React, { useState, useMemo } from 'react';
import { 
  Wallet, Star, ArrowUpRight, ArrowDownLeft, RefreshCcw, RefreshCw,
  Users, QrCode, Copy, Share2, Settings, ChevronRight, 
  CreditCard, Smartphone, CheckCircle2, Clock, Camera,
  MoreVertical, Check, X, ArrowRight, ShieldCheck, Banknote, Target, ArrowLeft,
  TrendingUp, AlertCircle, Info, Zap, FileText
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface WalletPageProps {
  onBack: () => void;
}

type SubView = 'main' | 'withdraw' | 'deposit' | 'transfer' | 'invite-settings' | 'invited-list' | 'ledger';
type BankType = 'bankak' | 'fawry' | 'ocash' | 'balance';
type WithdrawStep = 1 | 2 | 3;

interface Transaction {
  id: string;
  type: 'referral_bonus' | 'withdrawal' | 'deposit' | 'task_reward' | 'purchase_commission';
  amount: number;
  status: 'confirmed' | 'pending' | 'processing' | 'failed';
  title: string;
  subtitle: string;
  createdAt: number;
}

const WalletPage: React.FC<WalletPageProps> = ({ onBack }) => {
  const { t, dir } = useTheme();
  
  // State for View Management
  const [currentView, setCurrentView] = useState<SubView>('main');
  
  // --- REAL LEDGER SYSTEM ---
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: 'txn1',
      type: 'referral_bonus',
      amount: 300,
      status: 'confirmed',
      title: "مكافأة دعوة: أحمد علي",
      subtitle: "انضمام ناجح",
      createdAt: Date.now() - 3600000 * 2
    },
    {
      id: 'txn2',
      type: 'purchase_commission',
      amount: 1000,
      status: 'pending',
      title: "عمولة شراء: سارة",
      subtitle: "في انتظار تأكيد الدفع",
      createdAt: Date.now() - 3600000 * 5
    },
    {
      id: 'txn3',
      type: 'task_reward',
      amount: 100,
      status: 'confirmed',
      title: "إتمام اختبار الوحدة",
      subtitle: "نشاط تعليمي",
      createdAt: Date.now() - 86400000
    },
    {
      id: 'txn4',
      type: 'withdrawal',
      amount: -5000,
      status: 'processing',
      title: "طلب سحب رصيد",
      subtitle: "بنكك (Bankak)",
      createdAt: Date.now() - 3600000 * 12
    }
  ]);

  // Derived Balances from Ledger
  const balances = useMemo(() => {
    const confirmed = transactions
      .filter(t => t.status === 'confirmed')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const pending = transactions
      .filter(t => t.status === 'pending')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalEarned = transactions
      .filter(t => t.amount > 0 && (t.status === 'confirmed' || t.status === 'pending'))
      .reduce((sum, t) => sum + t.amount, 0);

    return { 
      available: confirmed, 
      pending: pending,
      totalEarned: totalEarned
    };
  }, [transactions]);

  // Invite Configuration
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

  const nextGoal = 5000;
  const goalProgress = (balances.totalEarned / nextGoal) * 100;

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
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) return alert("يرجى إدخال مبلغ صحيح");
    if (amount > balances.available) return alert("عذراً، المبلغ يتجاوز الرصيد المتاح");
    if (amount < 2000) return alert("الحد الأدنى للسحب هو 2000 SDG");
    if (!selectedBank) return alert("يرجى اختيار طريقة الاستلام");
    
    setWithdrawProcess({ status: 'processing', step: 1 });
    
    // Simulate API Process
    setTimeout(() => setWithdrawProcess(prev => ({ ...prev, step: 2 })), 2000);
    setTimeout(() => {
        setWithdrawProcess({ status: 'completed', step: 3 });
        // Add to Ledger on success
        const newTxn: Transaction = {
            id: `txn_${Date.now()}`,
            type: 'withdrawal',
            amount: -amount,
            status: 'processing',
            title: "طلب سحب رصيد",
            subtitle: `${selectedBank.toUpperCase()} - جاري التنفيذ`,
            createdAt: Date.now()
        };
        setTransactions([newTxn, ...transactions]);
    }, 5000);
  };

  const renderHeader = (title: string, customBack?: () => void) => (
    <div className="flex items-center justify-between mb-6">
      <button onClick={customBack || onBack} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-500 hover:text-primary transition-colors border dark:border-gray-700">
          {dir === 'ltr' ? <ArrowLeft className="w-6 h-6" /> : <ArrowRight className="w-6 h-6" />}
      </button>
      <h1 className="text-xl font-black text-gray-800 dark:text-white">{title}</h1>
      <div className="w-12"></div>
    </div>
  );

  const renderMainView = () => (
    <div className="space-y-6 animate-fade-in pt-4">
      {/* Wallet Balance Summary */}
      <div className="bg-primary p-6 rounded-[2.5rem] shadow-2xl shadow-primary/30 relative overflow-hidden text-white">
         <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
         <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-black/10 rounded-full blur-2xl"></div>
         
         <div className="relative z-10 flex flex-col items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-1">Available Balance</span>
            <div className="flex items-baseline gap-2 mb-6">
               <h2 className="text-4xl font-black">{balances.available.toLocaleString()}</h2>
               <span className="text-sm font-bold opacity-80">SDG</span>
            </div>

            <div className="grid grid-cols-2 w-full gap-4 pt-4 border-t border-white/10">
               <div className="text-center">
                  <span className="text-[9px] font-black uppercase text-white/50 block">Pending</span>
                  <span className="text-sm font-black text-yellow-300">+{balances.pending.toLocaleString()}</span>
               </div>
               <div className="text-center border-r border-white/10">
                  <span className="text-[9px] font-black uppercase text-white/50 block">Total Earned</span>
                  <span className="text-sm font-black text-green-300">{balances.totalEarned.toLocaleString()}</span>
               </div>
            </div>
         </div>
      </div>

      {/* Ambassador Program & Goal */}
      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-6 shadow-sm border border-gray-100 dark:border-gray-700">
         <div className="flex justify-between items-start mb-6">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
               <TrendingUp className="w-6 h-6" />
            </div>
            <div className="text-right flex-1 pr-4">
               <h3 className="font-black text-gray-800 dark:text-white text-sm">برنامج السفراء</h3>
               <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Growth Hub</p>
            </div>
         </div>

         {/* Progress Bar */}
         <div className="space-y-2 mb-6">
            <div className="flex justify-between items-center text-[10px] font-black uppercase">
               <span className="text-primary">{balances.totalEarned} / {nextGoal} SDG</span>
               <span className="text-gray-400">Next Badge</span>
            </div>
            <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
               <div 
                 className="h-full bg-primary transition-all duration-1000 ease-out" 
                 style={{ width: `${Math.min(goalProgress, 100)}%` }}
               ></div>
            </div>
         </div>

         {/* Invite Code */}
         <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl flex items-center justify-between border dark:border-gray-700">
            <button 
              onClick={() => handleCopy(inviteConfig.key)}
              className="p-2.5 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-gray-400 hover:text-primary transition-colors"
            >
               <Copy className="w-4 h-4" />
            </button>
            <span className="text-lg font-black text-primary tracking-widest">{inviteConfig.key}</span>
            <button 
              onClick={handleShare}
              className="p-2.5 bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
            >
               <Share2 className="w-4 h-4" />
            </button>
         </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
         <button 
           onClick={() => setCurrentView('withdraw')}
           className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border dark:border-gray-700 shadow-sm flex items-center justify-center gap-3 hover:border-primary/30 transition-all active:scale-95"
         >
            <ArrowUpRight className="w-5 h-5 text-red-500" />
            <span className="text-xs font-black text-gray-800 dark:text-white">سحب رصيد</span>
         </button>
         <button 
           onClick={() => setCurrentView('ledger')}
           className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border dark:border-gray-700 shadow-sm flex items-center justify-center gap-3 hover:border-primary/30 transition-all active:scale-95"
         >
            <Banknote className="w-5 h-5 text-green-500" />
            <span className="text-xs font-black text-gray-800 dark:text-white">السجل المالي</span>
         </button>
      </div>

      {/* Recent Activity Mini-List */}
      <div>
         <div className="flex justify-between items-center mb-4 px-2">
            <button onClick={() => setCurrentView('ledger')} className="text-[10px] font-black text-primary uppercase">View All</button>
            <h3 className="font-black text-gray-800 dark:text-white text-sm">آخر العمليات</h3>
         </div>
         <div className="space-y-3">
            {transactions.slice(0, 3).map(txn => (
               <div key={txn.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border dark:border-gray-700 flex items-center justify-between">
                  <div className="text-left">
                     <span className={`text-sm font-black dir-ltr ${txn.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {txn.amount > 0 ? '+' : ''}{txn.amount}
                     </span>
                     <div className="flex items-center gap-1 mt-0.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${txn.status === 'confirmed' ? 'bg-green-500' : txn.status === 'pending' ? 'bg-yellow-500' : 'bg-blue-500 animate-pulse'}`}></span>
                        <span className="text-[8px] font-bold text-gray-400 uppercase">{txn.status}</span>
                     </div>
                  </div>
                  <div className="text-right flex-1 px-4">
                     <h4 className="text-xs font-black text-gray-800 dark:text-white">{txn.title}</h4>
                     <p className="text-[9px] text-gray-400 font-bold">{new Date(txn.createdAt).toLocaleDateString('ar-SD')}</p>
                  </div>
               </div>
            ))}
         </div>
      </div>
    </div>
  );

  const renderLedger = () => (
    <div className="space-y-6 animate-slide-up pt-4 h-full flex flex-col">
       {renderHeader("السجل المالي الموحد", () => setCurrentView('main'))}
       
       <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-10">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl flex gap-3 border border-blue-100 dark:border-blue-800 mb-2">
             <Info className="w-5 h-5 text-blue-500 shrink-0" />
             <p className="text-[10px] text-blue-700 dark:text-blue-300 font-bold leading-relaxed">
                يتم عرض جميع العمليات هنا. المبالغ "المعلقة" هي مكافآت في انتظار تأكيد عمليات الشراء من قبل المدعوين.
             </p>
          </div>

          {transactions.map(txn => (
             <div key={txn.id} className="bg-white dark:bg-gray-800 p-5 rounded-3xl border dark:border-gray-700 shadow-sm flex items-center justify-between">
                <div className="text-left">
                   <p className={`text-lg font-black dir-ltr ${txn.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {txn.amount > 0 ? '+' : ''}{txn.amount} <span className="text-[10px]">SDG</span>
                   </p>
                   <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase border ${
                      txn.status === 'confirmed' ? 'bg-green-50 text-green-600 border-green-100' :
                      txn.status === 'pending' ? 'bg-yellow-50 text-yellow-600 border-yellow-100' :
                      'bg-blue-50 text-blue-600 border-blue-100'
                   }`}>
                      {txn.status}
                   </span>
                </div>
                <div className="text-right flex-1 px-4">
                   <h4 className="text-sm font-black text-gray-800 dark:text-white">{txn.title}</h4>
                   <p className="text-[10px] text-gray-400 font-bold mt-1">{new Date(txn.createdAt).toLocaleString('ar-SD')}</p>
                   <p className="text-[9px] font-mono text-gray-300 mt-0.5 uppercase">TX-{txn.id}</p>
                </div>
             </div>
          ))}
       </div>
    </div>
  );

  const renderWithdraw = () => (
    <div className="space-y-6 animate-slide-up pb-10 pt-4">
       {renderHeader("سحب الأرباح", () => setCurrentView('main'))}

       {withdrawProcess.status === 'idle' ? (
         <>
            {/* Amount Input */}
            <div className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] shadow-sm text-center border dark:border-gray-700">
               <label className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-3 block">المبلغ المتاح للسحب</label>
               <div className="flex items-center justify-center gap-2 dir-ltr">
                  <input 
                    type="number" 
                    value={withdrawAmount}
                    onChange={e => setWithdrawAmount(e.target.value)}
                    placeholder="0"
                    className="text-5xl font-black text-center w-48 outline-none bg-transparent placeholder-gray-100 dark:placeholder-gray-700 dark:text-white"
                  />
                  <span className="text-xl font-black text-primary">SDG</span>
               </div>
               <div className="mt-4 inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-900 px-4 py-2 rounded-full border dark:border-gray-700">
                  <Wallet className="w-3 h-3 text-gray-400" />
                  <span className="text-[10px] font-black text-gray-500">رصيدك المتاح: {balances.available.toLocaleString()} SDG</span>
               </div>
            </div>

            {/* Warning for Pending */}
            {balances.pending > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-2xl flex gap-3 border border-yellow-100 dark:border-yellow-800">
                    <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0" />
                    <p className="text-[10px] text-yellow-700 dark:text-yellow-400 font-bold leading-relaxed">
                        لديك رصيد معلق بقيمة <span className="underline">{balances.pending} SDG</span> سيصبح متاحاً للسحب بعد تأكيد عمليات الشراء المرتبطة به.
                    </p>
                </div>
            )}

            {/* Bank Selection */}
            <div>
               <h3 className="text-right text-xs font-black text-gray-400 uppercase tracking-widest mb-4 px-2">طريقة الاستلام</h3>
               <div className="grid grid-cols-2 gap-3">
                  {[
                     { id: 'bankak', name: 'بنكك (Bankak)', icon: <ArrowUpRight className="w-5 h-5" />, color: "text-red-600 bg-red-50" },
                     { id: 'fawry', name: 'فوري (Fawry)', icon: <Zap className="w-5 h-5" />, color: "text-blue-600 bg-blue-50" },
                     { id: 'ocash', name: 'أوكاش (O-Cash)', icon: <CreditCard className="w-5 h-5" />, color: "text-purple-600 bg-purple-50" },
                     { id: 'balance', name: 'رصيد مالي', icon: <Smartphone className="w-5 h-5" />, color: "text-green-600 bg-green-50" },
                  ].map(bank => (
                     <button 
                       key={bank.id}
                       onClick={() => setSelectedBank(bank.id as BankType)}
                       className={`p-5 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-2 ${selectedBank === bank.id ? 'border-primary bg-primary/5' : 'border-transparent bg-white dark:bg-gray-800 shadow-sm hover:border-gray-200'}`}
                     >
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${bank.color}`}>
                           {bank.icon}
                        </div>
                        <span className="text-xs font-black text-gray-800 dark:text-gray-200">{bank.name}</span>
                     </button>
                  ))}
               </div>
            </div>

            {/* Account Details Form */}
            {selectedBank && selectedBank !== 'balance' && (
               <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] space-y-4 animate-fade-in border dark:border-gray-700 shadow-sm">
                  <div>
                     <label className="block text-right text-[10px] font-black text-gray-400 uppercase mb-2">رقم الحساب المستلم</label>
                     <input 
                        type="text" 
                        value={bankDetails.accountNumber}
                        onChange={e => setBankDetails({...bankDetails, accountNumber: e.target.value})}
                        className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-black outline-none border border-transparent focus:border-primary dark:text-white"
                        placeholder="XXXX-XXXX-XXXX"
                     />
                  </div>
                  <div>
                     <label className="block text-right text-[10px] font-black text-gray-400 uppercase mb-2">اسم صاحب الحساب</label>
                     <input 
                        type="text" 
                        value={bankDetails.accountName}
                        onChange={e => setBankDetails({...bankDetails, accountName: e.target.value})}
                        className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-black outline-none border border-transparent focus:border-primary dark:text-white"
                        placeholder="الاسم الرباعي كما في البنك"
                     />
                  </div>
               </div>
            )}

            <button 
               onClick={startWithdrawal}
               className="w-full py-5 bg-primary text-white rounded-[1.5rem] font-black text-sm shadow-xl shadow-primary/20 active:scale-95 transition-all mt-4"
            >
               تأكيد طلب السحب
            </button>
         </>
       ) : (
         <div className="bg-white dark:bg-gray-800 p-8 rounded-[3rem] shadow-xl text-center space-y-8 animate-scale-in border dark:border-gray-700">
            {/* Stepper UI ... same as before but with better colors */}
            <div className="relative flex justify-between items-center px-4">
               <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-100 dark:bg-gray-700 -z-10"></div>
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
                  {withdrawProcess.step === 1 ? 'الطلب مكتمل' : withdrawProcess.step === 2 ? 'قيد المراجعة' : 'اكتمل التحويل'}
               </h3>
               <p className="text-xs text-gray-400 font-bold">
                  {withdrawProcess.step === 1 ? 'تم استلام طلب السحب بنجاح' : withdrawProcess.step === 2 ? 'جاري التحقق من سجل العمليات' : 'تم تحويل المبلغ بنجاح'}
               </p>
            </div>

            {withdrawProcess.step === 3 && (
               <div className="bg-gray-50 dark:bg-gray-900 p-5 rounded-[2rem] border border-dashed border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between mb-3">
                     <span className="text-[10px] font-black text-gray-400 uppercase">Amount</span>
                     <span className="text-lg font-black text-gray-800 dark:text-white">{withdrawAmount} SDG</span>
                  </div>
                  <div className="flex justify-between mb-3">
                     <span className="text-[10px] font-black text-gray-400 uppercase">Method</span>
                     <span className="text-sm font-black text-primary uppercase">{selectedBank}</span>
                  </div>
                  <div className="flex justify-between">
                     <span className="text-[10px] font-black text-gray-400 uppercase">Reference</span>
                     <span className="text-xs font-mono text-gray-400">TX-CONF-{Date.now().toString().slice(-6)}</span>
                  </div>
               </div>
            )}

            {withdrawProcess.step === 3 && (
               <button onClick={() => setCurrentView('main')} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-all">
                  العودة للمحفظة
               </button>
            )}
         </div>
       )}
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen transition-colors duration-300">
       {currentView === 'main' && renderMainView()}
       {currentView === 'ledger' && renderLedger()}
       {currentView === 'withdraw' && renderWithdraw()}
       {(currentView === 'invite-settings' || currentView === 'deposit' || currentView === 'transfer') && (
          <div className="text-center py-20 animate-fade-in">
             {renderHeader("Coming Soon", () => setCurrentView('main'))}
             <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-[2rem] flex items-center justify-center mx-auto mb-4 text-gray-400">
                <Settings className="w-10 h-10 animate-spin-slow" />
             </div>
             <p className="text-sm font-black text-gray-400 uppercase tracking-widest">Under Construction</p>
          </div>
       )}
    </div>
  );
};

export default WalletPage;
