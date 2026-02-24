
import React, { useState } from 'react';
import { AccountType, AccountOption } from '../types';
import { GraduationCap, BookOpen, AlertCircle, User, Sparkles, Laptop, Building2 } from 'lucide-react';
import SubscriptionDialog from './SubscriptionDialog';
import { InviterData } from '../types';

interface AccountSelectorProps {
  selectedType: AccountType | null;
  onSelect: (type: AccountType, inviter?: InviterData) => void;
}

const AccountSelector: React.FC<AccountSelectorProps> = ({ selectedType, onSelect }) => {
  const [showSubDialog, setShowSubDialog] = useState(false);
  const [tempType, setTempType] = useState<AccountType | null>(null);

  const options: AccountOption[] = [
    {
      id: AccountType.STUDENT,
      label: 'طالب مدرسي',
      description: 'لطلاب المراحل (الابتدائي - المتوسط - الثانوي)',
      icon: <GraduationCap className="w-6 h-6" />,
    },
    {
      id: AccountType.UNIVERSITY,
      label: 'طالب جامعي',
      description: 'لطلاب الجامعات والكليات والمعاهد',
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      id: AccountType.PRIVATE_SCHOOL,
      label: 'مدرسة خاصة / دولية',
      description: 'نظام إداري متكامل للمدارس، الطلاب، وأولياء الأمور',
      icon: <Building2 className="w-6 h-6" />,
    },
    {
      id: AccountType.USER,
      label: 'متعلم ذاتي / كورسات',
      description: 'تعلم البرمجة، اللغات، والتصميم (مسار حر)',
      icon: <Laptop className="w-6 h-6" />,
    },
    {
      id: AccountType.TEACHER,
      label: 'معلم / مدرب',
      description: 'للمعلمين لإدارة الفصول ورفع الدورات',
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
      {/* Brand Header Accent for the selector area */}
      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-xl shadow-black/5 border border-gray-100 dark:border-gray-700 relative overflow-hidden transition-all duration-500"
           style={{ transform: 'skewX(-4deg)' }}>
        
        {/* Subtle Top Accent */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#0F7143] via-[#39B54A] to-[#0F7143]"></div>
        
        {/* Content Wrapper (Counter-Skew) */}
        <div className="p-6 relative z-10" style={{ transform: 'skewX(4deg)' }}>
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#0F7143] to-[#39B54A] rounded-2xl mb-4 text-white shadow-lg rotate-3 relative group">
               <Sparkles className="w-8 h-8 -rotate-3 group-hover:rotate-0 transition-transform" />
               <div className="absolute inset-0 bg-[#39B54A] rounded-2xl rotate-12 -z-10 opacity-30 blur-sm"></div>
            </div>
            <h2 className="text-xl font-black text-primary dark:text-white mb-1">اختر مسارك التعليمي</h2>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-black uppercase tracking-widest">تخصيص كامل لتجربتك في ClassEdu</p>
          </div>

          <div className="space-y-3">
            {options.map((option) => {
              const isSelected = selectedType === option.id;
              return (
                <div
                  key={option.id}
                  onClick={() => handleTypeSelect(option.id)}
                  className={`
                    relative flex items-center p-4 rounded-2xl cursor-pointer transition-all duration-300 border-2 group
                    ${isSelected 
                      ? 'bg-gradient-to-r from-[#0F7143] to-[#39B54A] text-white border-primary shadow-lg shadow-primary/20 scale-[1.02]' 
                      : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-100 dark:border-gray-800 hover:border-primary/30 hover:bg-white dark:hover:bg-gray-800'
                    }
                  `}
                >
                  <div className={`
                    flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ml-4 transition-transform group-hover:scale-110
                    ${isSelected ? 'bg-white/20 text-white' : 'bg-white dark:bg-gray-800 text-primary shadow-sm border border-gray-100 dark:border-gray-700'}
                  `}>
                    {option.icon}
                  </div>

                  <div className="flex-1 text-right">
                    <h3 className={`font-black text-sm ${isSelected ? 'text-white' : 'text-gray-800 dark:text-gray-100'}`}>{option.label}</h3>
                    <p className={`text-[9px] mt-0.5 font-bold ${isSelected ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}`}>
                      {option.description}
                    </p>
                  </div>
                  
                  {isSelected && (
                    <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-8 bg-white/30 rounded-full"></div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-center text-[9px] text-gray-400 font-black gap-2 py-4 border-t border-gray-50 dark:border-gray-800 uppercase tracking-widest">
            <AlertCircle className="w-3.5 h-3.5 text-secondary" />
            <span>سيتم تخصيص المحتوى بناءً على اختيارك.</span>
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
