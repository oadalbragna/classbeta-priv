import React, { useState, useEffect } from 'react';
import { Library, PenTool, Calculator, Calendar, FileText as FileIconAlt, FilePlus, Radio, ListChecks, BarChart3, ArrowRight, Plus, Loader2, Edit3, Trash2, Eye, Star, Archive as ArchiveIcon } from 'lucide-react';
import { ref, onValue, remove } from 'firebase/database';
import { db } from '../../../firebase';

interface SubjectContentDetailViewProps {
  modalData: any;
  setModalData: (data: any) => void;
  subTab: string;
  setSubTab: (tab: any) => void;
  teacherRole: string;
  isUniAdmin: boolean;
  currentUid: string;
  hubId: string;
  setModalType: (type: string) => void;
  setShowModal: (show: boolean) => void;
  setIsCreatingQuiz: (creating: boolean) => void;
  setEditingQuizData: (data: any) => void;
  handleEditContent: (item: any) => void;
  handleDeleteContent: (item: any) => void;
}

const SubjectContentDetailView: React.FC<SubjectContentDetailViewProps> = ({
  modalData,
  setModalData,
  subTab,
  setSubTab,
  teacherRole,
  isUniAdmin,
  currentUid,
  hubId,
  setModalType,
  setShowModal,
  setIsCreatingQuiz,
  setEditingQuizData,
  handleEditContent,
  handleDeleteContent,
}) => {
  const [dataList, setDataList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!modalData.subjectId || !hubId) return;
    
    setLoading(true);
    const path = subTab === 'schedule' 
      ? `edu/univ/schedules/${hubId}` 
      : `edu/univ/subjects/${hubId}/${modalData.subjectId}/${subTab}`;
    
    const unsubscribe = onValue(ref(db, path), (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
        setDataList(list);
      } else {
        setDataList([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [modalData.subjectId, subTab, hubId]);

  return (
      <div className="p-2 space-y-6 animate-fade-in text-right">
          <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border shadow-sm text-right border-gray-100 dark:border-gray-700">
              <button onClick={() => setModalData({ ...modalData, subjectId: null })} className="p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-gray-400 hover:text-primary transition-all border border-transparent hover:border-primary/20">
                  <ArrowRight className="w-6 h-6 rotate-180" />
              </button>
              <div className="text-right">
                  <h3 className="font-black text-sm dark:text-white">{modalData.subjectName}</h3>
                  <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mt-1">Content Management Portal</p>
              </div>
              <div className="w-14 h-14 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner border border-primary/10"><Library className="w-7 h-7" /></div>
          </div>
          
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 px-1 text-right">
                {[
                  { id: 'lessons', label: 'المحاضرات', icon: Library },
                  { id: 'assignments', label: 'التكليفات', icon: PenTool },
                  { id: 'exams', label: 'الاختبارات', icon: Calculator },
                  { id: 'schedule', label: 'جدول القاعات', icon: Calendar },
                  { id: 'documents', label: 'المراجع', icon: FileIconAlt },
                  { id: 'summaries', label: 'الملخصات', icon: FilePlus },
                  { id: 'live', label: 'بث مباشر', icon: Radio },
                  { id: 'attendance', label: 'رصد الحضور', icon: ListChecks },
                  { id: 'reports', label: 'تقارير المادة', icon: BarChart3 }
                ].map(tab => (
                    <button key={tab.id} onClick={() => setSubTab(tab.id as any)} className={`min-w-fit px-6 py-3.5 rounded-[1.8rem] text-[11px] font-black flex items-center gap-3 transition-all shadow-sm border ${subTab === tab.id ? 'bg-primary text-white border-primary scale-105 shadow-xl shadow-primary/20' : 'bg-white dark:bg-gray-800 text-gray-400 border-gray-100 dark:border-gray-700'}`}>
                        <tab.icon className="w-4 h-4" /> {tab.label}
                    </button>
                ))}
          </div>

          <div className="bg-white dark:bg-gray-800 p-8 rounded-[3.5rem] border shadow-sm min-h-[500px] border-gray-100 dark:border-gray-700 text-right">
              <div className="flex justify-between items-center mb-8 border-b dark:border-gray-700 pb-6">
                 {teacherRole !== 'viewer' && (
                     <button onClick={() => { 
                         if(subTab === 'exams') {
                            setEditingQuizData(null);
                            setIsCreatingQuiz(true);
                         } else { 
                            setModalType(`add_${subTab}`); 
                            setModalData({...modalData, title: '', visibility: 'public'}); 
                            setShowModal(true); 
                         }
                     }} className="bg-primary text-white p-3.5 rounded-2xl shadow-xl shadow-primary/20 active:scale-90 transition-all"><Plus className="w-7 h-7" /></button>
                 )}
                 <div className="text-right">
                    <h4 className="font-black text-xs dark:text-white capitalize">{subTab.toUpperCase()} - ستوديو المحتوى</h4>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-1">Data Management System</p>
                 </div>
              </div>

              {loading ? <div className="flex justify-center py-20 text-right"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div> : (
                  <div className="space-y-5 text-right">
                      {dataList.map(item => (
                            <div key={item.id} className="p-2 bg-white dark:bg-gray-900 rounded-[2.5rem] border-2 border-transparent shadow-sm flex items-center transition-all group overflow-hidden hover:border-primary/30 text-right border-gray-50 dark:border-gray-800">
                                <div className="w-24 h-32 shrink-0 relative overflow-hidden rounded-[2rem] m-1 shadow-inner bg-gray-50 dark:bg-gray-800 flex items-center justify-center border border-transparent group-hover:border-primary/10">
                                    {item.image ? <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" /> : <FileIconAlt className="w-12 h-12 text-primary/20" />}
                                </div>
                                <div className="flex-1 px-5 text-right py-2">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex gap-2">
                                            {teacherRole !== 'viewer' && (item.authorUid === currentUid || isUniAdmin) && (
                                                <>
                                                    <button onClick={() => handleEditContent(item)} className="p-2 text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-colors"><Edit3 className="w-4 h-4" /></button>
                                                    <button onClick={() => handleDeleteContent(item)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                                                </>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <h5 className="font-black text-[14px] dark:text-white leading-tight group-hover:text-primary transition-colors">{item.title || item.name}</h5>
                                            <p className="text-[10px] text-gray-400 font-black mt-1.5 uppercase tracking-tighter">BY: {item.author || 'ADMINISTRATOR'}</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-3 mt-4">
                                        <div className="flex items-center gap-1.5 text-[9px] font-black text-gray-400 border px-2 py-1 rounded-lg border-gray-100 dark:border-gray-700">
                                            <Eye className="w-3.5 h-3.5 text-primary" />
                                            <span>{item.views || 0} VIEWS</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[9px] font-black text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-lg border border-yellow-100 dark:border-yellow-800">
                                            <Star className="w-3.5 h-3.5 fill-current" />
                                            <span>{item.rewardStars || 10} STARS</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                      ))}
                      {dataList.length === 0 && (
                          <div className="py-24 text-center flex flex-col items-center opacity-30 italic">
                              <ArchiveIcon className="w-16 h-16 mb-4" />
                              <p className="text-xs font-black">المستودع فارغ حالياً</p>
                          </div>
                      )}
                  </div>
              )}
          </div>
      </div>
  );
};

export default SubjectContentDetailView;
