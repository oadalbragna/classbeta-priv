import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Folder, FileText, Plus, BookOpen, Layers, 
  ChevronRight, Building2, School, GraduationCap, ArrowLeft, 
  Trash2, Edit3, Save, Video, PenTool, CheckCircle, Loader2,
  FileQuestion, Calendar, AlertCircle, ChevronLeft, Lock
} from 'lucide-react';
import { ref, onValue, set, push, remove, update, query, orderByChild, equalTo, get } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import CreateQuizPage from './CreateQuizPage'; // Import the full quiz creator

interface TeacherCourseManagerProps {
  onBack: () => void;
  userData: any;
}

type ViewTab = 'lessons' | 'assignments' | 'exams';

const TeacherCourseManager: React.FC<TeacherCourseManagerProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [assignedItems, setAssignedItems] = useState<any[]>([]); 
  const [selectedItem, setSelectedItem] = useState<any>(null); 
  
  // صلاحية المعلم
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';

  // Content Data
  const [activeTab, setActiveTab] = useState<ViewTab>('lessons');
  const [lessons, setLessons] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [formLoading, setFormLoading] = useState(false);
  const [isCreatingQuiz, setIsCreatingQuiz] = useState(false);

  // 1. جلب التكليفات مع مراعاة الصلاحيات (نفس المنطق المطور في Dashboard)
  useEffect(() => {
    if (userData && userData.tetcher && userData.tetcher.assignments) {
        setLoading(true);
        const keys = Object.keys(userData.tetcher.assignments);
        const uniqueHubIds = Array.from(new Set(keys.map(k => k.substring(0, k.lastIndexOf('_')))));

        const fetchDetails = async () => {
            let allItems: any[] = [];
            for (const hId of uniqueHubIds) {
                const isUniv = hId.includes('_');
                const subjectsPath = isUniv ? `univ/subjects/${hId}` : `sch/subjects/${hId}`;
                const levelPath = isUniv ? `univ/universities_list` : `sch/levels/${hId}`;

                const [sSnap, lSnap] = await Promise.all([get(ref(db, subjectsPath)), get(ref(db, levelPath))]);
                
                let className = hId;
                if (!isUniv) className = lSnap.val()?.nm_ar || hId;
                else className = `جامعي: ${hId.split('_')[0]}`;

                if (sSnap.exists()) {
                    Object.entries(sSnap.val()).forEach(([sId, sVal]: [string, any]) => {
                        const fullKey = `${hId}_${sId}`;
                        const isDirectlyAssigned = keys.includes(fullKey);

                        if (teacherRole === 'admin' || isDirectlyAssigned) {
                            allItems.push({
                                id: fullKey,
                                hubId: hId,
                                subjectId: sId,
                                subjectName: sVal.name || sVal.nm_ar || `مادة (${sId})`,
                                className: className,
                                type: isUniv ? 'university' : 'school'
                            });
                        }
                    });
                }
            }
            setAssignedItems(allItems);
            setLoading(false);
        };
        fetchDetails();
    } else {
        setLoading(false);
    }
  }, [userData, teacherRole]);

  // جلب المحتوى
  useEffect(() => {
      if (selectedItem) {
          setLoading(true);
          const { hubId, subjectId, type } = selectedItem;
          const basePath = type === 'school' ? `sch/subjects/${hubId}/${subjectId}` : `univ/subjects/${hubId}/${subjectId}`;

          onValue(ref(db, `${basePath}/lessons`), (snap) => {
              setLessons(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
          });

          const assignPath = type === 'school' ? 'education/school/homework/assignments' : 'education/university/homework/assignments';
          onValue(query(ref(db, assignPath), orderByChild('subjectId'), equalTo(subjectId)), (snap) => {
              setAssignments(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
          });

          const examsPath = type === 'school' ? 'education/school/assessments/exams' : 'education/university/assessments/exams';
          onValue(query(ref(db, examsPath), orderByChild('subjectId'), equalTo(subjectId)), (snap) => {
              setExams(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
              setLoading(false);
          });
      }
  }, [selectedItem]);

  const handleAddItem = async () => {
      if (!selectedItem || teacherRole === 'viewer') return;
      if (activeTab === 'exams') { setIsCreatingQuiz(true); return; }

      setFormLoading(true);
      try {
          const { hubId, subjectId, type } = selectedItem;
          const basePath = type === 'school' ? `sch/subjects/${hubId}/${subjectId}` : `univ/subjects/${hubId}/${subjectId}`;

          if (activeTab === 'lessons') {
              await push(ref(db, `${basePath}/lessons`), { title: formData.title, content: formData.content || '', videoUrl: formData.videoUrl || '', createdAt: Date.now(), isPublished: true, authorUid: userData.user_id });
          } else if (activeTab === 'assignments') {
              const assignPath = type === 'school' ? 'education/school/homework/assignments' : 'education/university/homework/assignments';
              await push(ref(db, assignPath), { title: formData.title, description: formData.description || '', dueDate: formData.dueDate ? new Date(formData.dueDate).getTime() : Date.now(), subjectId: subjectId, hubId: hubId, createdAt: Date.now(), authorUid: userData.user_id });
          } 
          setShowForm(false);
          setFormData({});
      } catch (e) { console.error(e); } finally { setFormLoading(false); }
  };

  const handleDelete = async (itemId: string, itemType: string, authorUid?: string) => {
      if (teacherRole === 'viewer' || !confirm('هل أنت متأكد؟')) return;
      
      // المشرف العام يحذف أي شيء، المحرر يحذف محتواه فقط
      const canDelete = teacherRole === 'admin' || authorUid === userData.user_id;
      if (!canDelete) { alert('لا تملك صلاحية حذف هذا العنصر'); return; }

      try {
          const { hubId, subjectId, type } = selectedItem;
          const basePath = type === 'school' ? `sch/subjects/${hubId}/${subjectId}` : `univ/subjects/${hubId}/${subjectId}`;

          if (itemType === 'lesson') await remove(ref(db, `${basePath}/lessons/${itemId}`));
          else if (itemType === 'assignment') await remove(ref(db, `${ (type==='school'?'education/school':'education/university') }/homework/assignments/${itemId}`));
          else if (itemType === 'exam') await remove(ref(db, `${ (type==='school'?'education/school':'education/university') }/assessments/exams/${itemId}`));
      } catch (e) { console.error(e); }
  };

  // Grouping
  const groupedByHub = assignedItems.reduce((acc: any, item) => {
    if (!acc[item.hubId]) acc[item.hubId] = { className: item.className, subjects: [] };
    acc[item.hubId].subjects.push(item);
    return acc;
  }, {});

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 relative animate-fade-in" dir={dir}>
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-30 shadow-sm border-b flex items-center justify-between">
        <button onClick={() => selectedItem ? setSelectedItem(null) : onBack()} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة مقرراتي</h1>
           <p className="text-[10px] text-primary font-black uppercase">{teacherRole}</p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><Layers className="w-6 h-6" /></div>
      </div>

      <div className="p-4">
          {!selectedItem && (
              <div className="space-y-4">
                  {Object.entries(groupedByHub).map(([hId, hub]: [string, any]) => (
                      <div key={hId} className="bg-white dark:bg-gray-800 rounded-[2rem] border shadow-sm overflow-hidden">
                          <div className="p-4 bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700">
                              <h3 className="font-black text-gray-800 dark:text-white text-sm text-right">{hub.className}</h3>
                              <p className="text-[9px] text-gray-400 text-right uppercase">HUB: {hId}</p>
                          </div>
                          <div className="p-2 space-y-1">
                              {hub.subjects.map((sub: any) => (
                                  <button key={sub.id} onClick={() => setSelectedItem(sub)} className="w-full p-4 rounded-xl flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-900 group">
                                      <ChevronLeft className="w-4 h-4 text-gray-300 rotate-180" />
                                      <span className="text-xs font-black text-gray-700 dark:text-gray-200">{sub.subjectName}</span>
                                  </button>
                              ))}
                          </div>
                      </div>
                  ))}
                  {assignedItems.length === 0 && !loading && <div className="text-center py-20 text-gray-400"><p className="text-xs font-bold">لا توجد مواد متاحة لصلاحياتك</p></div>}
              </div>
          )}

          {selectedItem && (
              <div>
                  <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-4">
                      {['lessons', 'assignments', 'exams'].map(t => (
                        <button key={t} onClick={() => setActiveTab(t as any)} className={`flex-1 py-2 rounded-lg text-xs font-bold ${activeTab === t ? 'bg-white dark:bg-gray-700 shadow text-primary' : 'text-gray-500'}`}>{t.toUpperCase()}</button>
                      ))}
                  </div>

                  <div className="space-y-3 pb-20">
                      {activeTab === 'lessons' && lessons.map(l => (
                          <div key={l.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border flex justify-between items-center shadow-sm">
                              <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl flex items-center justify-center"><Video className="w-5 h-5" /></div>
                                  <h4 className="font-bold text-sm text-gray-800 dark:text-white">{l.title}</h4>
                              </div>
                              { (teacherRole === 'admin' || l.authorUid === userData.user_id) && teacherRole !== 'viewer' ? (
                                  <button onClick={() => handleDelete(l.id, 'lesson', l.authorUid)} className="text-red-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                              ) : <Lock className="w-4 h-4 text-gray-200" />}
                          </div>
                      ))}
                      {/* ... (تكرار نفس المنطق للواجبات والاختبارات) ... */}
                  </div>

                  {teacherRole !== 'viewer' && (
                    <button onClick={() => { if(activeTab==='exams') setIsCreatingQuiz(true); else { setFormData({}); setShowForm(true); } }} className="fixed bottom-6 left-6 bg-primary text-white w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all z-20 active:scale-95">
                        <Plus className="w-6 h-6" />
                    </button>
                  )}
              </div>
          )}
      </div>
    </div>
  );
};

export default TeacherCourseManager;