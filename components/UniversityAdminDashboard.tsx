import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, Building2, Layers, BookOpen, Plus, Trash2, 
  Edit3, Save, X, Loader2, Search, Filter, FileText, 
  Calendar, Megaphone, MoreVertical, ChevronDown, ChevronUp,
  GraduationCap, School, Users, ArrowLeft, Clock, Vote, PartyPopper, Activity,
  Settings, BellRing, Palette, Share2, Globe, Database, ClipboardList, CheckCircle,
  TrendingUp, BarChart3, UserCheck, UserX, FilePlus, Download, ExternalLink, ShieldCheck,
  FileCheck, Video, Calculator, Send, AlertCircle, Trash, DownloadCloud, LayoutGrid, Heart, Star,
  PenTool, Library, Monitor, Radio, Target, Info, ThumbsUp, ThumbsDown, QrCode, MapPin, 
  ShieldAlert, Gauge, Sparkles, Printer, UserPlus, ListChecks, History, AlertTriangle,
  MousePointer2, Zap, Ghost, Eye, Lock, Unlock, Mic2, BarChart, MessageSquarePlus, UserCog, Timer,
  Settings2, BrainCircuit, Waves, EyeOff, Presentation, Users2, ListOrdered, Bot, ShieldQuestion,
  Tag as TagIcon, Music, ChevronLeft
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import CreateQuizPage from './CreateQuizPage';
import LiveStreamDashboard from './LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';

interface UniversityAdminDashboardProps {
  onBack: () => void;
  userData?: any;
}

type MainTab = 'general' | 'content' | 'students' | 'ta_manage';
type ContentSubTab = 'schedules' | 'subjects' | 'qbank' | 'assignments' | 'exams' | 'live' | 'library' | 'lessons';

const UniversityAdminDashboard: React.FC<UniversityAdminDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const currentUid = userData?.user_id || auth.currentUser?.uid;
  const isGlobalAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  
  // بيانات الدكتور من البروفايل
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const supervisedHubs = userData?.tetcher?.tetcher_selects || [];
  const assignments = userData?.tetcher?.assignments || {};
  const tetcherUniData = userData?.tetcher?.university_data || {};

  // Navigation State
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('general');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('subjects');
  
  // Data State
  const [universitiesData, setUniversitiesData] = useState<any>(null);
  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  const [contentList, setContentList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [actionLoading, setActionLoading] = useState(false);

  // Sub-pages
  const [isCreatingQuiz, setIsCreatingQuiz] = useState(false);
  const [isManagingSchedule, setIsManagingSchedule] = useState(false);
  const [isStreaming, setIsStreaming] = useState<any>(null);

  // 1. جلب مرجع الجامعات مرة واحدة فقط لضمان الاستقرار
  useEffect(() => {
    const uniRef = ref(db, 'univ/universities_list');
    const unsubscribe = onValue(uniRef, (snap) => {
      if (snap.exists()) {
        setUniversitiesData(snap.val());
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. معالجة فك تشفير المعرفات (Hub IDs) بشكل طبيعي باستخدام useMemo لمنع الرفرش
  const decodedHubs = useMemo(() => {
    if (!universitiesData || !supervisedHubs.length || !tetcherUniData.university_id) return [];

    const uId = tetcherUniData.university_id;
    const cId = tetcherUniData.college_id;
    const dId = tetcherUniData.department_id;
    const prefix = `${uId}_${cId}_${dId}_`;

    return supervisedHubs.map((hubId: string) => {
      let batchId = "1";
      let semId = "1";

      if (hubId.startsWith(prefix)) {
        const remaining = hubId.replace(prefix, '').split('_');
        if (remaining.length >= 2) {
          batchId = remaining[0];
          semId = remaining[1];
        }
      } else {
        // Fallback للتقسيم التقليدي
        const parts = hubId.split('_');
        if (parts.length >= 5) {
          semId = parts.pop() || "1";
          batchId = parts.pop() || "1";
        }
      }

      const uni = universitiesData[uId];
      const col = uni?.colleges?.[cId];
      const dept = col?.department?.[dId];
      const batchData = dept?.batches?.[batchId];

      return {
        id: hubId,
        uniName: uni?.university_name || "جامعة غير معروفة",
        colName: col?.name_college || "كلية غير معروفة",
        deptName: dept?.department_name || "قسم غير معروف",
        batchName: batchData?.batch_name || `دفعة ${batchId}`,
        semName: `السمستر ${semId}`
      };
    });
  }, [universitiesData, supervisedHubs, tetcherUniData]);

  // تحديث الاختيار التلقائي إذا كان هناك مسار واحد فقط
  useEffect(() => {
    if (decodedHubs.length === 1 && !selectedHubId) {
      setSelectedHubId(decodedHubs[0].id);
    }
  }, [decodedHubs, selectedHubId]);

  // 3. جلب المواد بناءً على المسار المختار (ثابت وبدون تكرار)
  useEffect(() => {
    if (!selectedHubId) {
        setSubjectsList([]);
        return;
    }

    const subjectsRef = ref(db, `univ/subjects/${selectedHubId}`);
    const unsub = onValue(subjectsRef, (snap) => {
      if (snap.exists()) {
        const allSubjects = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
        if (teacherRole === 'admin' || isGlobalAdmin) {
          setSubjectsList(allSubjects);
        } else {
          setSubjectsList(allSubjects.filter(sub => assignments[`${selectedHubId}_${sub.id}`] === true));
        }
      } else {
        setSubjectsList([]);
      }
    });
    return () => unsub();
  }, [selectedHubId, teacherRole, assignments, isGlobalAdmin]);

  // جلب المحتوى التفصيلي
  useEffect(() => {
    if (!selectedHubId || !modalData.subjectId || activeTab !== 'content') return;
    const targetTab = contentSubTab === 'subjects' ? 'lessons' : contentSubTab;
    const unsub = onValue(ref(db, `univ/subjects/${selectedHubId}/${modalData.subjectId}/${targetTab}`), (snap) => {
      setContentList(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
    });
    return () => unsub();
  }, [selectedHubId, modalData.subjectId, contentSubTab, activeTab]);

  const handleSaveContent = async () => {
    if (actionLoading || teacherRole === 'viewer') return;
    setActionLoading(true);
    try {
      if (modalType === 'add_uni_subject') {
        const newSubRef = push(ref(db, `univ/subjects/${selectedHubId}`));
        await set(newSubRef, { name: modalData.name, code: modalData.code || '', createdAt: serverTimestamp(), authorUid: currentUid });
      } else {
        const targetTab = contentSubTab === 'subjects' ? 'lessons' : contentSubTab;
        await push(ref(db, `univ/subjects/${selectedHubId}/${modalData.subjectId}/${targetTab}`), { 
          ...modalData, 
          authorUid: currentUid, 
          createdAt: serverTimestamp(), 
          author: userData?.display_name || 'الدكتور' 
        });
      }
      setShowModal(false);
      setModalData({});
    } catch (e) { console.error(e); } finally { setActionLoading(false); }
  };

  // --- Views ---

  const PathPickerView = () => (
    <div className="space-y-6 animate-fade-in p-2">
      <div className="bg-primary/5 p-6 rounded-[2.5rem] border border-primary/10 mb-4 text-right">
        <h3 className="text-base font-black text-primary mb-1">المسارات الأكاديمية</h3>
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">اختر التخصص والسمستر للمتابعة</p>
      </div>
      <div className="grid grid-cols-1 gap-4">
        {decodedHubs.map((hub) => (
          <button key={hub.id} onClick={() => setSelectedHubId(hub.id)} className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2.5rem] border-2 border-transparent hover:border-primary shadow-sm hover:shadow-xl transition-all flex items-center justify-between group text-right overflow-hidden relative">
            <ChevronLeft className="w-5 h-5 text-gray-300 group-hover:text-primary rotate-180" />
            <div className="flex-1 px-4">
              <div className="flex items-center justify-end gap-2 mb-1">
                <span className="bg-primary/10 text-primary text-[9px] font-black px-2 py-0.5 rounded-lg">{hub.semName}</span>
                <h4 className="font-black text-gray-800 dark:text-white text-sm">{hub.deptName}</h4>
              </div>
              <p className="text-[10px] text-gray-400 font-bold">{hub.uniName} • {hub.colName} • {hub.batchName}</p>
            </div>
            <div className="w-14 h-14 bg-gray-50 dark:bg-gray-900 rounded-2xl flex items-center justify-center text-primary shadow-inner"><Building2 className="w-7 h-7" /></div>
          </button>
        ))}
      </div>
      {decodedHubs.length === 0 && !loading && (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed text-gray-400">
           <ShieldAlert className="w-12 h-12 mx-auto mb-3 opacity-20" />
           <p className="text-xs font-bold leading-relaxed">لم يتم العثور على مسارات مرتبطة ببياناتك.<br/>تأكد من إعداد university_data في بروفايلك.</p>
        </div>
      )}
    </div>
  );

  const DashboardMainView = () => {
    const currentHub = decodedHubs.find(h => h.id === selectedHubId);
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-gray-900 text-white p-5 rounded-[2.2rem] shadow-lg text-right relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-end gap-2 mb-2">
              <span className="bg-primary px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">{currentHub?.semName}</span>
              <h2 className="text-lg font-black">{currentHub?.deptName}</h2>
            </div>
            <p className="text-[10px] text-white/50 font-bold">{currentHub?.uniName} • {currentHub?.colName}</p>
          </div>
          <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
        </div>

        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm sticky top-[100px] z-30">
          <button onClick={() => setActiveTab('general')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'general' ? 'bg-gray-900 text-white shadow-lg' : 'text-gray-400'}`}><LayoutGrid className="w-4 h-4" /> الإحصائيات</button>
          <button onClick={() => setActiveTab('content')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'content' ? 'bg-gray-900 text-white shadow-lg' : 'text-gray-400'}`}><Layers className="w-4 h-4" /> المقررات</button>
          <button onClick={() => setActiveTab('students')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'students' ? 'bg-gray-900 text-white shadow-lg' : 'text-gray-400'}`}><Users className="w-4 h-4" /> الطلاب</button>
        </div>

        {activeTab === 'content' && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[400px]">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
              <div className="text-right">
                <h3 className="font-black text-sm dark:text-white">المواد الأكاديمية</h3>
                <p className="text-[10px] text-gray-400 font-bold">إدارة محتوى المسار الحالي</p>
              </div>
              {(isGlobalAdmin || teacherRole === 'admin') && (
                <button onClick={() => { setModalType('add_uni_subject'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-2.5 rounded-xl shadow-lg active:scale-90 transition-all"><Plus className="w-6 h-6" /></button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {subjectsList.map(sub => (
                <button key={sub.id} onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name }); setContentSubTab('subjects'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-[2rem] border-2 border-transparent hover:border-primary transition-all text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-primary shadow-inner"><BookOpen className="w-6 h-6" /></div>
                  <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (isCreatingQuiz) return <CreateQuizPage onBack={() => setIsCreatingQuiz(false)} userData={{ account_type: 'university' }} />;
  if (isManagingSchedule) return <ScheduleManagerPage onBack={() => setIsManagingSchedule(false)} hubId={selectedHubId || ''} context="university" />;
  if (isStreaming) return <LiveStreamDashboard onBack={() => setIsStreaming(null)} streamData={isStreaming} hubId={selectedHubId || ''} userData={userData} />;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-y-auto no-scrollbar animate-fade-in" dir={dir}>
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-50 shadow-sm border-b dark:border-gray-800">
        <div className="flex items-center justify-between">
          <button onClick={selectedHubId ? () => setSelectedHubId(null) : onBack} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-2xl hover:bg-primary hover:text-white transition-all shadow-sm">
            <ArrowRight className="w-5 h-5 rotate-180 text-gray-600 dark:text-gray-300" />
          </button>
          <div className="text-right">
            <h1 className="text-xl font-black text-gray-800 dark:text-white">لوحة تحكم الدكتور</h1>
            <p className="text-[9px] text-primary font-black uppercase tracking-[0.2em] mt-1">{decodedHubs.find(h => h.id === selectedHubId)?.uniName || 'التحكم الجامعي'}</p>
          </div>
          <div className="w-12 h-12 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner border border-primary/5"><GraduationCap className="w-7 h-7" /></div>
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 opacity-50">
            <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
            <p className="text-xs font-black text-gray-500 uppercase tracking-widest text-center">جاري مزامنة بيانات المسارات...</p>
          </div>
        ) : (
          <>
            {!selectedHubId && <PathPickerView />}
            {selectedHubId && !modalData.subjectId && <DashboardMainView />}
            {selectedHubId && modalData.subjectId && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-[2.2rem] border shadow-sm">
                  <button onClick={() => setModalData({ ...modalData, subjectId: null })} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-400 hover:text-primary transition-colors"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                  <div className="text-right flex-1 px-4"><h3 className="font-black text-sm dark:text-white">{modalData.subjectName}</h3><p className="text-[9px] text-gray-400 uppercase font-black">إدارة المحتوى</p></div>
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary"><Library className="w-5 h-5" /></div>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 px-1">
                  {[{ id: 'lessons', label: 'المحاضرات', icon: Library }, { id: 'assignments', label: 'التكاليف', icon: PenTool }, { id: 'exams', label: 'الاختبارات', icon: Calculator }, { id: 'live', label: 'بث حي', icon: Radio }].map(tab => (
                    <button key={tab.id} onClick={() => setContentSubTab(tab.id as any)} className={`min-w-fit px-6 py-3 rounded-2xl text-[11px] font-black flex items-center gap-2.5 transition-all shadow-sm ${ (contentSubTab === tab.id || (contentSubTab === 'subjects' && tab.id === 'lessons')) ? 'bg-primary text-white scale-105' : 'bg-white dark:bg-gray-800 text-gray-400 border'}`}><tab.icon className="w-4 h-4" /> {tab.label}</button>
                  ))}
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[450px]">
                  <div className="flex justify-between items-center mb-8 border-b pb-4">
                    <div className="text-right"><h4 className="font-black text-xs dark:text-white capitalize">قائمة {contentSubTab === 'subjects' ? 'المحاضرات' : contentSubTab.toUpperCase()}</h4><p className="text-[9px] text-gray-400 font-bold">المحتوى التعليمي المنشور</p></div>
                    {teacherRole !== 'viewer' && <button onClick={() => { if(contentSubTab === 'exams') setIsCreatingQuiz(true); else { setModalType(`add_${contentSubTab === 'subjects' ? 'lessons' : contentSubTab}`); setModalData({...modalData, title: '', videoUrl: ''}); setShowModal(true); } }} className="bg-primary text-white p-2.5 rounded-xl active:scale-95 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>}
                  </div>
                  <div className="space-y-3">
                    {contentList.map(item => (
                      <div key={item.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-3xl flex justify-between items-center border border-transparent hover:border-primary/20 transition-all group">
                        <div className="text-right">
                          <h5 className="font-black text-xs dark:text-white">{item.title || item.name}</h5>
                          <div className="flex items-center justify-end gap-1.5 mt-1 opacity-60"><span className="text-[8px] font-black">{item.author || 'الدكتور'}</span><div className="w-1 h-1 bg-gray-300 rounded-full"></div><span className="text-[8px] font-mono">{item.createdAt ? new Date(item.createdAt).toLocaleDateString('ar-EG') : ''}</span></div>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {teacherRole !== 'viewer' && (item.authorUid === currentUid || teacherRole === 'admin' || isGlobalAdmin) ? (
                            <button onClick={() => { if(confirm('حذف نهائي؟')) remove(ref(db, `univ/subjects/${selectedHubId}/${modalData.subjectId}/${contentSubTab === 'subjects' ? 'lessons' : contentSubTab}/${item.id}`)); }} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                          ) : <div className="p-2 text-gray-300"><Lock className="w-4 h-4" /></div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-8 shadow-2xl animate-slide-up relative border-t-8 border-primary max-h-[85vh] overflow-y-auto no-scrollbar">
            <button onClick={() => setShowModal(false)} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            <div className="space-y-5">
              {modalType === 'add_uni_subject' ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4 text-right">إضافة مقرر جديد</h2>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">اسم المقرر</label><input type="text" onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border outline-none focus:border-primary" placeholder="هندسة البرمجيات" /></div>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">كود المقرر (ID)</label><input type="text" onChange={e => setModalData({...modalData, code: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-left font-mono text-sm border outline-none" placeholder="CS-402" /></div>
                  <button onClick={handleSaveContent} disabled={actionLoading} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">{actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>حفظ المقرر</span></button>
                </div>
              ) : (
                <div className="space-y-4">
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4 text-right">إضافة محتوى</h2>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">عنوان المحتوى</label><input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border outline-none" placeholder="اكتب العنوان هنا..." /></div>
                  {modalType === 'add_lessons' && <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">رابط الفيديو</label><input type="text" value={modalData.videoUrl} onChange={e => setModalData({...modalData, videoUrl: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-left font-mono text-xs border outline-none" placeholder="https://youtube.com/..." /></div>}
                  <button onClick={handleSaveContent} disabled={actionLoading || !modalData.title} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">{actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>نشر المحتوى</span></button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniversityAdminDashboard;