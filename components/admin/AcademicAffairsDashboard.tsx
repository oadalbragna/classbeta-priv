import React, { useState } from 'react';
import { 
  Calendar, ClipboardList, FileCheck, Users, 
  Clock, MapPin, Printer, BellRing, Save, 
  ArrowRight, LayoutGrid, CheckCircle2, History
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const AcademicAffairsDashboard: React.FC<{ userData: any; onBack: () => void }> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'schedules' | 'exams' | 'attendance'>('schedules');

  return (
    <div className="animate-fade-in" dir={dir}>
      <div className="bg-blue-600 p-6 rounded-[2.5rem] text-white shadow-xl mb-6 flex justify-between items-center overflow-hidden relative">
         <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
         <Calendar className="w-12 h-12 opacity-30" />
         <div className="text-right">
            <h2 className="text-xl font-black">إدارة الشؤون العلمية</h2>
            <p className="text-[10px] opacity-80 font-bold tracking-widest uppercase">Academic Affairs</p>
         </div>
      </div>

      <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6">
         <button onClick={() => setActiveTab('schedules')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'schedules' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400'}`}>الجداول</button>
         <button onClick={() => setActiveTab('exams')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'exams' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400'}`}>الامتحانات</button>
         <button onClick={() => setActiveTab('attendance')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all ${activeTab === 'attendance' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400'}`}>النتائج</button>
      </div>

      {activeTab === 'schedules' && (
         <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm flex flex-col items-center justify-center py-20 opacity-40">
               <Calendar className="w-12 h-12 mb-4 text-blue-500" />
               <p className="text-xs font-black">إعداد وإدارة الجداول الدراسية</p>
            </div>
         </div>
      )}

      {activeTab === 'exams' && (
         <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm flex flex-col items-center justify-center py-20 opacity-40">
               <ClipboardList className="w-12 h-12 mb-4 text-blue-500" />
               <p className="text-xs font-black">تنظيم لجان الامتحانات وتوزيع القاعات</p>
            </div>
         </div>
      )}

      {activeTab === 'attendance' && (
         <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm flex flex-col items-center justify-center py-20 opacity-40">
               <FileCheck className="w-12 h-12 mb-4 text-blue-500" />
               <p className="text-xs font-black">مراجعة وإعلان النتائج النهائية</p>
            </div>
         </div>
      )}
    </div>
  );
};

export default AcademicAffairsDashboard;
