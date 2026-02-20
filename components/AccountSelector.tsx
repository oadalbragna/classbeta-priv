
import React, { useState } from 'react';
import { AccountType, AccountOption } from '../types';
import { GraduationCap, BookOpen, AlertCircle, User, Sparkles, Laptop } from 'lucide-react';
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
    <div className="w-full border border-primary/20 rounded-[2.5rem] p-6 bg-white shadow-sm">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 bg-secondary/10 rounded-2xl mb-4 text-secondary">
           <Sparkles className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-black text-gray-800 mb-1">اختر مسارك التعليمي</h2>
        <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">تخصيص كامل لتجربتك</p>
      </div>

      <div className="space-y-4">
        {options.map((option) => {
          const isSelected = selectedType === option.id;
          return (
            <div
              key={option.id}
              onClick={() => handleTypeSelect(option.id)}
              className={`
                relative flex items-center p-4 rounded-3xl cursor-pointer transition-all duration-300 border-2
                ${isSelected 
                  ? 'bg-primary text-white border-primary shadow-xl shadow-primary/20 scale-[1.02]' 
                  : 'bg-surface text-gray-700 border-transparent hover:border-secondary/30 hover:bg-white'
                }
              `}
            >
              <div className={`
                flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center ml-4
                ${isSelected ? 'bg-white/20 text-white' : 'bg-white text-secondary shadow-sm'}
              `}>
                {option.icon}
              </div>

              <div className="flex-1 text-right">
                <h3 className={`font-black text-sm ${isSelected ? '!text-white' : ''}`}>{option.label}</h3>
                <p className={`text-[10px] mt-1 font-bold ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>
                  {option.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {tempType && (
        <SubscriptionDialog 
          isOpen={showSubDialog} 
          onClose={() => setShowSubDialog(false)} 
          accountType={tempType} 
          onContinue={handleContinue} 
        />
      )}

      <div className="mt-8 flex items-center justify-center text-[10px] text-gray-400 font-bold gap-2 py-3 border-t border-gray-50">
        <AlertCircle className="w-3.5 h-3.5 text-secondary" />
        <span>سيتم تخصيص المحتوى بناءً على اختيارك.</span>
      </div>
    </div>
  );
};

export default AccountSelector;
