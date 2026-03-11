import React, { useState } from 'react';
import { AccountType, AccountOption } from '../../types';
import { 
  GraduationCap, BookOpen, AlertCircle, User, Sparkles, 
  Laptop, Building2, ChevronLeft, ShieldCheck, Zap, Star
} from 'lucide-react';
import SubscriptionDialog from '../shared/SubscriptionDialog';
import { InviterData } from '../../types';

interface AccountSelectorProps {
  selectedType: AccountType | null;
  onSelect: (type: AccountType, inviter?: InviterData) => void;
}

const AccountSelector: React.FC<AccountSelectorProps> = ({ selectedType, onSelect }) => {
  const [showSubDialog, setShowSubDialog] = useState(false);
  const [tempType, setTempType] = useState<AccountType | null>(null);

  // Configuration for each account type: Color, Gradient, and Hover Effects
  const typeConfigs: Record<string, { color: string, gradient: string, shadow: string, glow: string }> = {
    [AccountType.STUDENT]: { 
      color: 'blue-500', 
      gradient: 'from-blue-500 to-indigo-600', 
      shadow: 'shadow-blue-500/20',
      glow: 'bg-blue-400'
    },
    [AccountType.UNIVERSITY]: { 
      color: 'yellow-500', 
      gradient: 'from-amber-400 to-orange-500', 
      shadow: 'shadow-orange-500/20',
      glow: 'bg-amber-300'
    },
    [AccountType.PRIVATE_SCHOOL]: { 
      color: 'emerald-600', 
      gradient: 'from-emerald-600 to-teal-700', 
      shadow: 'shadow-emerald-500/20',
      glow: 'bg-emerald-400'
    },
    [AccountType.USER]: { 
      color: 'purple-500', 
      gradient: 'from-purple-500 to-indigo-700', 
      shadow: 'shadow-purple-500/20',
      glow: 'bg-purple-400'
    },
    [AccountType.TEACHER]: { 
      color: 'orange-500', 
      gradient: 'from-orange-500 to-red-600', 
      shadow: 'shadow-orange-500/20',
      glow: 'bg-orange-400'
    },
  };

  const options: AccountOption[] = [
    {
      id: AccountType.STUDENT,
      label: 'طالب مدرسي',
      description: 'المناهج الدراسية الرسمية (ابتدائي - ثانوي)',
      icon: <GraduationCap className="w-6 h-6" />,
    },
    {
      id: AccountType.UNIVERSITY,
      label: 'طالب جامعي',
      description: 'الكليات، المعاهد، والبحث العلمي المتقدم',
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      id: AccountType.PRIVATE_SCHOOL,
      label: 'مدرسة خاصة / دولية',
      description: 'نظام إدارة مؤسسي متكامل للمدارس والطلاب',
      icon: <Building2 className="w-6 h-6" />,
    },
    {
      id: AccountType.USER,
      label: 'متعلم حر / مهارات',
      description: 'البرمجة، اللغات، والتصميم (مسار التعلم الذاتي)',
      icon: <Laptop className="w-6 h-6" />,
    },
    {
      id: AccountType.TEACHER,
      label: 'معلم / مدرب',
      description: 'إدارة الفصول، رفع الدروس، ومتابعة الطلاب',
      icon: <User className="w-6 h-6" />,
    },
  ];

  const handleTypeSelect = (type: AccountType) => {
    setTempType(type);
    setShowSubDialog(true);
  };

  const handleContinue = (inviter?: InviterData) => {
    if (tempType) {
      onSelect(tempType, inviter);
      setShowSubDialog(false);
    }
  };

  return (
    <div className="w-full relative py-6">
      {/* Container with Skew Effect for Branding */}
      <div className="bg-white dark:bg-gray-900 rounded-[3rem] shadow-2xl shadow-black/5 border border-gray-100 dark:border-gray-800 relative overflow-hidden transition-all duration-500"
           style={{ transform: 'skewX(-2deg)' }}>
        
        {/* Dynamic Top Bar Glow based on selection */}
        <div className={`absolute top-0 left-0 w-full h-2 bg-gradient-to-r transition-all duration-1000 
          ${tempType ? typeConfigs[tempType].gradient : 'from-primary via-emerald-400 to-primary'}`}>
        </div>
        
        {/* Content Wrapper (Counter-Skew) */}
        <div className="p-8 relative z-10" style={{ transform: 'skewX(2deg)' }}>
          
          <div className="text-center mb-10">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-[2rem] mb-6 text-white shadow-2xl transition-all duration-700 relative group
              ${tempType ? `bg-gradient-to-br ${typeConfigs[tempType].gradient}` : 'bg-gradient-to-br from-primary to-emerald-600'}`}>
               
               {tempType === AccountType.TEACHER ? <Zap className="w-10 h-10 animate-pulse" /> : 
                tempType === AccountType.PRIVATE_SCHOOL ? <ShieldCheck className="w-10 h-10" /> :
                tempType === AccountType.USER ? <Star className="w-10 h-10 animate-spin-slow" /> :
                <Sparkles className="w-10 h-10 group-hover:rotate-12 transition-transform" />}
               
               <div className={`absolute inset-0 rounded-[2rem] rotate-12 -z-10 opacity-20 blur-md transition-all duration-700
                 ${tempType ? typeConfigs[tempType].glow : 'bg-emerald-400'}`}></div>
            </div>
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">حدد هويتك التعليمية</h2>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.3em]">Smart Onboarding Experience</p>
          </div>

          <div className="space-y-4">
            {options.map((option) => {
              const isSelected = tempType === option.id;
              const config = typeConfigs[option.id];
              
              return (
                <div
                  key={option.id}
                  onClick={() => handleTypeSelect(option.id)}
                  className={`
                    relative flex items-center p-5 rounded-[2.2rem] cursor-pointer transition-all duration-500 border-2 group overflow-hidden
                    ${isSelected 
                      ? `bg-gradient-to-r ${config.gradient} text-white border-transparent ${config.shadow} scale-[1.02]` 
                      : 'bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 border-gray-100 dark:border-gray-800 hover:border-primary/20 hover:bg-white dark:hover:bg-gray-800'
                    }
                  `}
                >
                  {/* Subtle Background Glow for unselected items on hover */}
                  {!isSelected && (
                    <div className={`absolute -right-4 -bottom-4 w-20 h-20 rounded-full opacity-0 group-hover:opacity-10 blur-2xl transition-opacity duration-500 bg-${config.color}`}></div>
                  )}

                  <div className={`
                    flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center ml-5 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3
                    ${isSelected ? 'bg-white/20 text-white shadow-inner' : 'bg-white dark:bg-gray-800 text-primary shadow-sm border border-gray-100 dark:border-gray-700'}
                  `}>
                    {React.cloneElement(option.icon as React.ReactElement<any>, { className: "w-7 h-7" })}
                  </div>

                  <div className="flex-1 text-right">
                    <h3 className={`font-black text-base ${isSelected ? 'text-white' : 'text-gray-800 dark:text-gray-100'}`}>{option.label}</h3>
                    <p className={`text-[10px] mt-1 font-bold leading-relaxed ${isSelected ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}`}>
                      {option.description}
                    </p>
                  </div>
                  
                  {isSelected && (
                    <div className="flex flex-col items-center gap-1 opacity-80 animate-slide-right">
                        <ChevronLeft className="w-5 h-5 text-white" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center gap-3 py-6 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 text-[10px] text-gray-400 font-black uppercase tracking-widest">
                <AlertCircle className="w-4 h-4 text-primary" />
                <span>سيتم بناء واجهتك بناءً على اختيارك</span>
            </div>
            <p className="text-[9px] text-gray-300 dark:text-gray-600 font-bold text-center px-10">يمكنك دائماً تغيير نوع الحساب أو إضافة هويات أخرى لاحقاً من إعدادات الملف الشخصي.</p>
          </div>
        </div>
      </div>

      {tempType && (
        <SubscriptionDialog 
          isOpen={showSubDialog} 
          onClose={() => setShowSubDialog(false)} 
          accountType={tempType} 
          onContinue={handleContinue} 
        />
      )}
    </div>
  );
};

export default AccountSelector;
