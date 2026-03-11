import React from 'react';
import { LayoutGrid, UserCog, UserPlus, Calendar, Plus, BookOpen, Edit3, Trash2, AlertCircle } from 'lucide-react';
import { ref, remove } from 'firebase/database';
import { db } from '../../../firebase';

interface SupervisorViewProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isUniAdmin: boolean;
  subjectsList: any[];
  allTeachers: any[];
  setModalType: (type: string) => void;
  setModalData: (data: any) => void;
  setShowModal: (show: boolean) => void;
  setIsManagingSchedule: (managing: boolean) => void;
  hubId: string;
  setSubTab: (tab: any) => void;
}

const SupervisorView: React.FC<SupervisorViewProps> = ({
  activeTab,
  setActiveTab,
  isUniAdmin,
  subjectsList,
  allTeachers,
  setModalType,
  setModalData,
  setShowModal,
  setIsManagingSchedule,
  hubId,
  setSubTab,
}) => (
  <div className="p-2 space-y-6 animate-fade-in text-right">
      <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm sticky top-[100px] z-30">
          <button onClick={() => setActiveTab('content')} className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'content' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><LayoutGrid className="w-4 h-4" /> المواد والمقررات</button>
          {isUniAdmin && (
              <button onClick={() => setActiveTab('assignments')} className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'assignments' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><UserCog className="w-4 h-4" /> تعيين المحاضرين</button>
          )}
      </div>

      {activeTab === 'assignments' ? (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[400px]">
              <h3 className="font-black text-sm text-gray-800 dark:text-white mb-6">تعيين الدكاترة والمحاضرين للمواد</h3>
              <div className="space-y-3">
                  {subjectsList.map(sub => {
                      const assignedTeacher = allTeachers.find(t => t.user_id === sub.assigned_teacher || t.id === sub.assigned_teacher);
                      return (
                          <div key={sub.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-3xl flex justify-between items-center group">
                              <div className="text-right">
                                  <h4 className="font-black text-xs dark:text-white">{sub.name || sub.title}</h4>
                                  <p className="text-[9px] text-gray-400">{assignedTeacher ? `د. ${assignedTeacher.display_name}` : 'شاغر - لم يتم التعيين'}</p>
                              </div>
                              <button onClick={() => { setModalType('assign_teacher'); setModalData({ subjectId: sub.id, subjectName: sub.name || sub.title }); setShowModal(true); }} className="p-2.5 bg-primary text-white rounded-xl shadow-md active:scale-95 transition-all flex items-center gap-2">
                                  <UserPlus className="w-4 h-4" />
                                  <span className="text-[10px] font-black">تعيين</span>
                              </button>
                          </div>
                      );
                  })}
              </div>
          </div>
      ) : (
          <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                      <div className="text-right">
                          <h3 className="font-black text-sm">المواد والمقررات</h3>
                          <p className="text-[10px] text-gray-400 font-bold uppercase">إدارة التفرعات الأكاديمية</p>
                      </div>
                      {isUniAdmin && (
                          <div className="flex gap-2">
                              <button onClick={() => setIsManagingSchedule(true)} className="bg-gray-100 dark:bg-gray-700 text-gray-500 p-2.5 rounded-xl active:scale-90 transition-all shadow-sm" title="إدارة الجداول"><Calendar className="w-5 h-5" /></button>
                              <button onClick={() => { setModalType('add_uni_subject'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-2.5 rounded-xl active:scale-90 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>
                          </div>
                      )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      {subjectsList.map(sub => (
                          <div key={sub.id} className="relative group">
                              <button onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name || sub.title }); setSubTab('lessons'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-transparent hover:border-primary transition-all text-center flex flex-col items-center gap-2">
                                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-primary shadow-inner">
                                      <BookOpen className="w-6 h-6" />
                                  </div>
                                  <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name || sub.title}</span>
                              </button>
                              {isUniAdmin && (
                                  <div className="absolute top-2 left-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button onClick={() => { setModalType('add_uni_subject'); setModalData({ ...sub, id: sub.id }); setShowModal(true); }} className="p-1.5 text-blue-400 hover:text-blue-600 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Edit3 className="w-3.5 h-3.5" /></button>
                                      <button onClick={() => { if(confirm('حذف المادة؟')) remove(ref(db, `edu/univ/subjects/${hubId}/${sub.id}`)); }} className="p-1.5 text-red-300 hover:text-red-500 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Trash2 className="w-3.5 h-3.5" /></button>
                                  </div>
                              )}
                          </div>
                      ))}
                  </div>
                  {subjectsList.length === 0 && (
                      <div className="text-center py-20 text-gray-300">
                          <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-20" />
                          <p className="text-xs font-bold">لا توجد مواد مضافة لهذا المسار</p>
                      </div>
                  )}
              </div>
          </div>
      )}
  </div>
);

export default SupervisorView;
