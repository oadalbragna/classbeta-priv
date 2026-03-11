import React from 'react';
import { Calculator, Crown, ShieldCheck, PenTool, Briefcase, WandIcon, Settings, LineChart } from 'lucide-react';

interface ModeSelectionViewProps {
  setAdminMode: (mode: any) => void;
  selection: any;
  isUniAdmin: boolean;
}

const ModeSelectionView: React.FC<ModeSelectionViewProps> = ({
  setAdminMode,
  selection,
  isUniAdmin,
}) => (
  <div className="p-6 grid grid-cols-1 gap-4 animate-fade-in text-right">
      <div className="text-center mb-8">
          <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">لوحة التحكم الأكاديمية</h2>
          <p className="text-sm text-gray-400 font-bold">المسار المختار: {selection.semesterId} - دفعة {selection.batchId}</p>
      </div>
      <div className="grid grid-cols-1 gap-4">
          <button onClick={() => setAdminMode('results')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-emerald-100 hover:border-emerald-500 shadow-sm transition-all text-right overflow-hidden">
              <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><LineChart className="w-32 h-32" /></div>
              <div className="flex items-center gap-5 relative z-10">
                  <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform"><Calculator className="w-8 h-8" /></div>
                  <div className="flex-1">
                      <h3 className="text-xl font-black text-gray-800 dark:text-white">شؤون الطلاب والنتائج</h3>
                      <p className="text-xs text-gray-400 font-bold mt-1">عرض الجداول، رفع ملفات JSON، وإعلام الطلاب</p>
                  </div>
              </div>
          </button>
          
          {isUniAdmin && (
              <button onClick={() => setAdminMode('supervisor')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-primary/10 hover:border-primary shadow-sm transition-all text-right overflow-hidden">
                  <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Crown className="w-32 h-32" /></div>
                  <div className="flex items-center gap-5 relative z-10">
                      <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform"><ShieldCheck className="w-8 h-8" /></div>
                      <div className="flex-1">
                          <h3 className="text-xl font-black text-gray-800 dark:text-white">إشراف المسار والمواد</h3>
                          <p className="text-xs text-gray-400 font-bold mt-1">إدارة المقررات الدراسية، تعيين الدكاترة والمحاضرين</p>
                      </div>
                  </div>
              </button>
          )}

          <button onClick={() => setAdminMode('teacher')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-secondary/10 hover:border-secondary shadow-sm transition-all text-right overflow-hidden">
              <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><PenTool className="w-32 h-32" /></div>
              <div className="flex items-center gap-5 relative z-10">
                  <div className="w-16 h-16 bg-secondary/10 rounded-3xl flex items-center justify-center text-secondary group-hover:scale-110 transition-transform"><Briefcase className="w-8 h-8" /></div>
                  <div className="flex-1">
                      <h3 className="text-xl font-black text-gray-800 dark:text-white">لوحة المحاضر</h3>
                      <p className="text-xs text-gray-400 font-bold mt-1">إضافة محاضرات، تكليفات، وبث مباشر للمسار</p>
                  </div>
              </div>
          </button>

          {isUniAdmin && (
              <button onClick={() => setAdminMode('settings')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-indigo-100 hover:border-indigo-500 shadow-sm transition-all text-right overflow-hidden">
                  <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Settings className="w-32 h-32" /></div>
                  <div className="flex items-center gap-5 relative z-10">
                      <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform"><WandIcon className="w-8 h-8" /></div>
                      <div className="flex-1">
                          <h3 className="text-xl font-black text-gray-800 dark:text-white">إعدادات الهوية والترحيب</h3>
                          <p className="text-xs text-gray-400 font-bold mt-1">تخصيص الرسالة التعريفية ورؤية الكلية</p>
                      </div>
                  </div>
              </button>
          )}
      </div>
  </div>
);

export default ModeSelectionView;
