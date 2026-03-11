import React, { useState } from 'react';
import { 
  DollarSign, TrendingUp, PieChart, CreditCard, 
  Wallet, FileText, Download, Save, Activity,
  Calculator, Receipt, CheckCircle, Clock, ArrowRight,
  TrendingDown, Briefcase
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const FinancialOfficerDashboard: React.FC<{ userData: any; onBack: () => void }> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'fees' | 'budget' | 'salaries'>('fees');

  return (
    <div className="animate-fade-in" dir={dir}>
      <div className="bg-amber-600 p-6 rounded-[2.5rem] text-white shadow-xl mb-6 flex justify-between items-center relative overflow-hidden">
         <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
         <DollarSign className="w-12 h-12 opacity-30" />
         <div className="text-right">
            <h2 className="text-xl font-black">الإدارة المالية الجامعية</h2>
            <p className="text-[10px] opacity-80 font-bold uppercase tracking-widest">Financial Management</p>
         </div>
      </div>

      <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6">
         <button onClick={() => setActiveTab('fees')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'fees' ? 'bg-amber-600 text-white shadow-lg' : 'text-gray-400'}`}>الرسوم</button>
         <button onClick={() => setActiveTab('budget')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'budget' ? 'bg-amber-600 text-white shadow-lg' : 'text-gray-400'}`}>الميزانية</button>
         <button onClick={() => setActiveTab('salaries')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'salaries' ? 'bg-amber-600 text-white shadow-lg' : 'text-gray-400'}`}>الرواتب</button>
      </div>

      {activeTab === 'fees' && (
         <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm flex flex-col items-center justify-center py-20 opacity-40">
               <Receipt className="w-12 h-12 mb-4 text-amber-500" />
               <p className="text-xs font-black text-center">متابعة تحصيل الرسوم الدراسية وإدارة الدفعات</p>
            </div>
         </div>
      )}

      {activeTab === 'budget' && (
         <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm flex flex-col items-center justify-center py-20 opacity-40">
               <PieChart className="w-12 h-12 mb-4 text-amber-500" />
               <p className="text-xs font-black text-center">إعداد التقارير المالية والرقابة على المصروفات</p>
            </div>
         </div>
      )}
    </div>
  );
};

export default FinancialOfficerDashboard;
