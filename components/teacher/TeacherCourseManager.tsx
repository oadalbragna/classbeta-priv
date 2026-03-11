import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, Folder, FileText, Plus, BookOpen, Layers, 
  ChevronRight, Building2, School, GraduationCap, ArrowLeft, 
  Trash2, Edit3, Save, Video, PenTool, CheckCircle, Loader2,
  FileQuestion, Calendar, AlertCircle, ChevronLeft, Lock,
  Search, TrendingUp, Users, Target, Activity, RefreshCw, Bell
} from 'lucide-react';
import { ref, onValue, set, push, remove, update, query, orderByChild, equalTo, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import CreateQuizPage from './CreateQuizPage';

interface TeacherCourseManagerProps {
  onBack: () => void;
  userData: any;
}

type ViewTab = 'lessons' | 'assignments' | 'exams';

const CACHE_KEY = 'teacher_assigned_cache';

const TeacherCourseManager: React.FC<TeacherCourseManagerProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [assignedItems, setAssignedItems] = useState<any[]>([]); 
  const [invitations, setInvitations] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null); 
  const [searchQuery, setSearchQuery] = useState('');
  
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const teacherRequests = userData?.tetcher?.tetcher_requests || {};
  
  const [activeTab, setActiveTab] = useState<ViewTab>('lessons');
  const [lessons, setLessons] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);

  // Content Counters State
  const [counters, setCounters] = useState<Record<string, any>>({});

  // 1. Fetch Assignments & Invitations
  useEffect(() => {
    const fetchAll = async () => {
        setLoading(true);
        const invList: any[] = [];
        const itemsList: any[] = [];
        const counts: Record<string, any> = {};

        // Parse Requests/Invitations
        const keys = Object.keys(teacherRequests);
        const uniqueHubIds = Array.from(new Set(keys.map(k => k.substring(0, k.lastIndexOf('_')))));

        for (const fullKey of keys) {
            const req = teacherRequests[fullKey];
            const status = typeof req === 'string' ? req : req.status;
            
            if (status === 'invited') {
                invList.push({ id: fullKey, status: 'invited' });
            }
        }
        setInvitations(invList);

        if (userData?.tetcher?.assignments) {
            const assignmentKeys = Object.keys(userData.tetcher.assignments);
            const allHubIds = Array.from(new Set(assignmentKeys.map(k => k.substring(0, k.lastIndexOf('_')))));

            for (const hId of allHubIds) {
                const isUniv = hId.includes('_');
                const subjectsPath = isUniv ? `edu/univ/subjects/${hId}` : `edu/sch/subjects/${hId}`;
                const levelPath = isUniv ? `edu/univ/universities_list` : `edu/sch/levels/${hId}`;

                const [sSnap, lSnap] = await Promise.all([get(ref(db, subjectsPath)), get(ref(db, levelPath))]);
                
                let className = hId;
                if (!isUniv) className = lSnap.val()?.nm_ar || hId;
                else className = `جامعي: ${hId.split('_')[0]}`;

                if (sSnap.exists()) {
                    Object.entries(sSnap.val()).forEach(([sId, sVal]: [string, any]) => {
                        const fullKey = `${hId}_${sId}`;
                        const isDirectlyAssigned = assignmentKeys.includes(fullKey);

                        if (teacherRole === 'admin' || isDirectlyAssigned) {
                            itemsList.push({
                                id: fullKey, hubId: hId, subjectId: sId,
                                subjectName: sVal.name || sVal.nm_ar || `مادة (${sId})`,
                                className: className, type: isUniv ? 'university' : 'school'
                            });
                            counts[fullKey] = {
                                lessons: sVal.lessons ? Object.keys(sVal.lessons).length : 0,
                                quizzes: sVal.quizzes ? Object.keys(sVal.quizzes).length : 0
                            };
                        }
                    });
                }
            }
        }
        setAssignedItems(itemsList);
        setCounters(counts);
        setLoading(false);
    };
    fetchAll();
  }, [userData, teacherRole]);

  const handleInvitation = async (key: string, action: 'accept' | 'reject') => {
      if (!userData?.user_id) return;
      setLoading(true);
      try {
          const updates: any = {};
          const tetcherPath = `sys/users/profiles/${userData.user_id}/tetcher`;
          
          if (action === 'accept') {
              updates[`${tetcherPath}/tetcher_requests/${key}`] = 'approved';
              updates[`${tetcherPath}/assignments/${key}`] = true;
              
              const currentSelects = userData.tetcher?.tetcher_selects || [];
              if (!currentSelects.includes(key)) {
                  updates[`${tetcherPath}/tetcher_selects`] = [...currentSelects, key];
              }
          } else {
              updates[`${tetcherPath}/tetcher_requests/${key}`] = {
                  status: 'rejected',
                  rejection_reason: 'تم الرفض من قبل المعلم',
                  updatedAt: Date.now()
              };
          }
          
          await update(ref(db), updates);
          alert(action === 'accept' ? 'تم قبول التكليف بنجاح' : 'تم رفض التكليف');
          window.location.reload(); // Quick refresh to update state
      } catch (e) {
          alert('خطأ في معالجة الطلب');
      } finally {
          setLoading(false);
      }
  };

  // Filter Logic ... (rest of component)

  // Content Fetching
  useEffect(() => {
      if (selectedItem) {
          const { hubId, subjectId, type } = selectedItem;
          const basePath = type === 'school' ? `edu/sch/subjects/${hubId}/${subjectId}` : `edu/univ/subjects/${hubId}/${subjectId}`;

          onValue(ref(db, `${basePath}/lessons`), (snap) => {
              setLessons(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
          });

          const assignPath = type === 'school' ? 'edu/school/homework/assignments' : 'edu/university/homework/assignments';
          onValue(query(ref(db, assignPath), orderByChild('subjectId'), equalTo(subjectId)), (snap) => {
              setAssignments(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
          });

          const examsPath = type === 'school' ? 'edu/school/assessments/exams' : 'edu/university/assessments/exams';
          onValue(query(ref(db, examsPath), orderByChild('subjectId'), equalTo(subjectId)), (snap) => {
              setExams(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
          });
      }
  }, [selectedItem]);

  // Filter Logic
  const filteredItems = useMemo(() => {
      if (!searchQuery) return assignedItems;
      const q = searchQuery.toLowerCase();
      return assignedItems.filter(i => 
          i.subjectName.toLowerCase().includes(q) || 
          i.className.toLowerCase().includes(q) ||
          i.hubId.toLowerCase().includes(q)
      );
  }, [assignedItems, searchQuery]);

  const groupedByHub = filteredItems.reduce((acc: any, item) => {
    if (!acc[item.hubId]) acc[item.hubId] = { className: item.className, subjects: [] };
    acc[item.hubId].subjects.push(item);
    return acc;
  }, {});

  const stats = useMemo(() => {
      const hubs = new Set(assignedItems.map(i => i.hubId)).size;
      return { hubs, subjects: assignedItems.length };
  }, [assignedItems]);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative animate-fade-in transition-colors duration-300" dir={dir}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={() => selectedItem ? setSelectedItem(null) : onBack()} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-500 hover:text-primary transition-all">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 rotate-180" /> : <ArrowLeft className="w-5 h-5" />}
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">
               {selectedItem ? selectedItem.subjectName : 'إدارة مقرراتي'}
           </h1>
           <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">
               {selectedItem ? selectedItem.className : `${teacherRole} level access`}
           </p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary border border-primary/5 shadow-inner">
           <Layers className="w-6 h-6" />
        </div>
      </div>

      <div className="p-4 space-y-6">
          {!selectedItem ? (
              <div className="space-y-6">
                  {/* Invitations Section (New) */}
                  {invitations.length > 0 && (
                      <div className="bg-orange-50 dark:bg-orange-900/20 border-2 border-dashed border-orange-200 dark:border-orange-800 p-5 rounded-[2.5rem] animate-slide-up">
                          <h3 className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                              <Bell className="w-3.5 h-3.5" />
                              دعوات انضمام جديدة (إدارة المناهج)
                          </h3>
                          <div className="space-y-3">
                              {invitations.map(inv => (
                                  <div key={inv.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-orange-100 dark:border-orange-900 shadow-sm">
                                      <h4 className="text-[11px] font-black text-gray-800 dark:text-white mb-3 text-right">{inv.id}</h4>
                                      <div className="flex gap-2">
                                          <button 
                                              onClick={() => handleInvitation(inv.id, 'reject')}
                                              className="flex-1 py-2 bg-red-50 text-red-600 rounded-xl text-[10px] font-black hover:bg-red-100 transition-colors"
                                          >
                                              رفض التكليف
                                          </button>
                                          <button 
                                              onClick={() => handleInvitation(inv.id, 'accept')}
                                              className="flex-1 py-2 bg-green-500 text-white rounded-xl text-[10px] font-black shadow-lg shadow-green-500/20 active:scale-95 transition-all"
                                          >
                                              قبول والبدء
                                          </button>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Quick Stats Summary */}
                  <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-500"><School className="w-5 h-5" /></div>
                          <div className="text-right"><span className="block text-lg font-black text-gray-800 dark:text-white">{stats.hubs}</span><span className="text-[8px] text-gray-400 font-bold uppercase">فصل دراسي</span></div>
                      </div>
                      <div className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-500"><BookOpen className="w-5 h-5" /></div>
                          <div className="text-right"><span className="block text-lg font-black text-gray-800 dark:text-white">{stats.subjects}</span><span className="text-[8px] text-gray-400 font-bold uppercase">مقرر دراسي</span></div>
                      </div>
                  </div>

                  {/* Search Bar */}
                  <div className="relative group">
                      <input 
                        type="text" 
                        placeholder="ابحث عن فصل أو مادة..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full p-4 pr-12 bg-white dark:bg-gray-900 rounded-2xl text-right text-xs font-bold border border-gray-100 dark:border-gray-800 shadow-sm outline-none focus:border-primary transition-all dark:text-white"
                      />
                      <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
                  </div>

                  {/* Grouped Hubs List */}
                  <div className="space-y-4">
                      {Object.entries(groupedByHub).map(([hId, hub]: [string, any]) => (
                          <div key={hId} className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden animate-slide-up">
                              <div className="p-5 bg-gray-50 dark:bg-gray-800/50 border-b dark:border-gray-800 flex justify-between items-center">
                                  <span className="text-[8px] font-mono text-gray-400 opacity-50 uppercase">{hId}</span>
                                  <h3 className="font-black text-gray-800 dark:text-white text-sm">{hub.className}</h3>
                              </div>
                              <div className="p-2 space-y-1">
                                  {hub.subjects.map((sub: any) => (
                                      <button 
                                        key={sub.id} 
                                        onClick={() => setSelectedItem(sub)} 
                                        className="w-full p-4 rounded-2xl flex items-center justify-between hover:bg-primary/5 dark:hover:bg-primary/10 transition-all group"
                                      >
                                          <div className="flex items-center gap-2">
                                              <span className="text-[9px] font-black text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-lg">
                                                  {counters[sub.id]?.lessons || 0} درس
                                              </span>
                                              <ChevronLeft className="w-4 h-4 text-gray-300 group-hover:text-primary transition-colors rotate-180" />
                                          </div>
                                          <span className="text-xs font-black text-gray-700 dark:text-gray-200 group-hover:text-primary transition-colors">{sub.subjectName}</span>
                                      </button>
                                  ))}
                              </div>
                          </div>
                      ))}
                      {assignedItems.length === 0 && !loading && (
                          <div className="text-center py-20 opacity-40 flex flex-col items-center">
                              <RefreshCw className="w-12 h-12 text-gray-300 animate-spin-slow mb-4" />
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">لا توجد تكليفات متاحة</p>
                          </div>
                      )}
                  </div>
              </div>
          ) : (
              <div className="animate-slide-up">
                  {/* Subject Detail View Controls ... */}
                  <div className="flex bg-white dark:bg-gray-900 p-1 rounded-2xl mb-6 shadow-sm border dark:border-gray-800">
                      {(['lessons', 'assignments', 'exams'] as ViewTab[]).map(t => (
                        <button 
                            key={t} 
                            onClick={() => setActiveTab(t)} 
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === t ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400'}`}
                        >
                            {t}
                        </button>
                      ))}
                  </div>

                  <div className="space-y-3 pb-24">
                      {loading ? (
                          <div className="py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                      ) : (
                          <>
                            {activeTab === 'lessons' && lessons.map(l => (
                                <div key={l.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex justify-between items-center shadow-sm hover:shadow-md transition-all group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-2xl flex items-center justify-center shadow-inner group-hover:rotate-12 transition-transform"><Video className="w-6 h-6" /></div>
                                        <div className="text-right">
                                            <h4 className="font-black text-sm text-gray-800 dark:text-white leading-tight">{l.title}</h4>
                                            <p className="text-[9px] text-gray-400 font-bold mt-1 uppercase tracking-tighter">Uploaded Lesson</p>
                                        </div>
                                    </div>
                                    <button className="p-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            ))}
                            {/* ... same for assignments and exams with specialized icons ... */}
                          </>
                      )}
                  </div>
              </div>
          )}
      </div>
    </div>
  );
};

export default TeacherCourseManager;
