import React from 'react';
import { PenTool, ShieldAlert } from 'lucide-react';

interface TeacherDashboardViewProps {
  subjectsList: any[];
  setModalData: (data: any) => void;
  setSubTab: (tab: any) => void;
}

const TeacherDashboardView: React.FC<TeacherDashboardViewProps> = ({
  subjectsList,
  setModalData,
  setSubTab,
}) => (
  <div className="p-2 space-y-6 animate-fade-in text-right">
      <div className="bg-secondary/5 p-6 rounded-[2.5rem] border border-secondary/10 text-right">
          <h3 className="text-base font-black text-secondary mb-1">لوحة المحاضر</h3>
          <p className="text-[10px] text-gray-400 font-bold uppercase">إدارة المحتوى المباشر للطلاب</p>
      </div>
      
      <div className="grid grid-cols-1 gap-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
              <h4 className="font-black text-xs text-gray-400 uppercase mb-4 tracking-widest px-2">موادي الدراسية</h4>
              <div className="grid grid-cols-2 gap-3">
                  {subjectsList.map(sub => (
                      <button key={sub.id} onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name || sub.title }); setSubTab('lessons'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-transparent hover:border-secondary transition-all text-center flex flex-col items-center gap-2">
                          <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-secondary shadow-inner">
                              <PenTool className="w-6 h-6" />
                          </div>
                          <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name || sub.title}</span>
                      </button>
                  ))}
              </div>
              {subjectsList.length === 0 && (
                  <div className="text-center py-10 text-gray-300">
                      <ShieldAlert className="w-10 h-10 mx-auto mb-2 opacity-20" />
                      <p className="text-[10px] font-bold">لم يتم تعيين أي مواد لك بعد</p>
                  </div>
              )}
          </div>
      </div>
  </div>
);

export default TeacherDashboardView;
