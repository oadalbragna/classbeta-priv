
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  ArrowRight, Layers, BookOpen, Plus, Trash2, Edit3, Save, X, Loader2, 
  Search, Filter, FileText, Calendar, Megaphone, MoreVertical, 
  ChevronDown, ChevronUp, ChevronLeft, GraduationCap, School, Users, ArrowLeft, 
  Clock, PlayCircle, Radio, Target, Info, CheckCircle2, ShieldAlert,
  Settings, LayoutGrid, PenTool, Library, Monitor, Calculator, Send, 
  AlertCircle, Sparkles, Wand2, Star, Smile, Frown, Book, Palette, 
  Gamepad2, UserPlus, ListChecks, Award, Download, Trophy, Crown, ShieldCheck, 
  UserCog, UserCheck, Briefcase, Lock, Image as ImageIcon, Link as LinkIcon, Code, UploadCloud, File as FileIcon, Video as VideoIcon,
  Lightbulb, Paperclip, Check, Mic, MessageSquare, Eye, BarChart3, RefreshCw, AlertTriangle, ToggleRight, ToggleLeft, History as HistoryIcon,
  Layout, Type, AlignRight, StickyNote, FileCheck, Headphones, ExternalLink, MoveUp, MoveDown
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import CreateQuizPage from '../teacher/CreateQuizPage';
import LiveStreamDashboard from '../shared/LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';
import EducationalGamesManager from '../shared/games/EducationalGamesManager';
import { ImageProcessingService } from '../../services/ImageProcessingService';

import { STAGES_DATA } from '../../constants/educationalData';

export type StageType = 'primary' | 'intermediate' | 'secondary';

interface StageAdminDashboardProps {
  onBack: () => void;
  userData?: any;
  stage: StageType;
}

const ErrorView: React.FC<{ message: string }> = ({ message }) => (
  <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
    <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
      <ShieldAlert className="w-10 h-10" />
    </div>
    <h2 className="text-xl font-black text-gray-800 mb-2">تنبيه أمني</h2>
    <p className="text-sm text-gray-500 mb-6">{message}</p>
    <button onClick={() => window.location.reload()} className="px-8 py-3 bg-primary text-white rounded-xl font-black shadow-lg">إعادة المحاولة</button>
  </div>
);

type AdminMode = 'selection' | 'supervisor' | 'teacher' | 'settings';

const StageAdminDashboard: React.FC<StageAdminDashboardProps> = ({ onBack, userData, stage }) => {
  const { dir } = useTheme();
  const currentUid = userData?.user_id || auth.currentUser?.uid;
  const isGlobalAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  
  // صلاحية المعلم الحالية
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const supervisedHubs = userData?.tetcher?.tetcher_selects || [];

  // Stage Configuration
  const stageConfig = useMemo(() => {
    const config = {
      primary: { level: '1', label: STAGES_DATA.primary.label, path: 'edu/sch/primary', seed: null },
      intermediate: { level: '2', label: STAGES_DATA.intermediate.label, path: 'edu/sch/intermediate', seed: STAGES_DATA.intermediate.subjects },
      secondary: { level: '3', label: STAGES_DATA.secondary.label, path: 'edu/sch/secondary', seed: STAGES_DATA.secondary.subjects },
    };
    return config[stage];
  }, [stage]);


  // Navigation State
  const [adminMode, setAdminMode] = useState<AdminMode>('selection');
  const [activeTab, setActiveTab] = useState<'content' | 'assignments' | 'students' | 'global'>('content');
  const [subTab, setSubTab] = useState<string>('lessons');
  
  // Data State
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [levels, setLevels] = useState<any[]>([]);
  const [dataList, setDataList] = useState<any[]>([]);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  const [lessonsList, setLessonsList] = useState<any[]>([]);
  const [quizzesList, setQuizzesList] = useState<any[]>([]);
  
  // Global Settings State
  const [globalConfig, setGlobalConfig] = useState<any>({ welcomeMessage: '', welcomeImage: '' });
  const [examSettings, setExamSettings] = useState<any>({ examName: '', examDate: '', examTime: '', enabled: false });
  const [newsList, setNewsList] = useState<any[]>([]);
  const [newNewsText, setNewNewsText] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  
  // Analytics State
  const [analytics, setAnalytics] = useState({
    totalStudents: 0,
    averageGrade: 0,
    passRate: 0,
    activeTeachers: 0
  });

  // Fetch exam settings
  useEffect(() => {
    const examRef = ref(db, `${stageConfig.path}/exam_settings`);
    return onValue(examRef, (snap) => {
      if (snap.exists()) setExamSettings(snap.val());
    });
  }, [stageConfig.path]);

  // Fetch Analytics (Mocked for now but structure is ready)
  useEffect(() => {
    if (adminMode === 'supervisor') {
      setAnalytics({
        totalStudents: 156,
        averageGrade: 84.5,
        passRate: 92,
        activeTeachers: allTeachers.length
      });
    }
  }, [adminMode, allTeachers.length]);

  const logAdminAction = async (action: string, details: any) => {
    try {
      const logRef = push(ref(db, 'sys/system/admin_logs'));
      await set(logRef, {
        adminUid: currentUid,
        adminName: userData?.display_name || 'Admin',
        action,
        stage,
        timestamp: serverTimestamp(),
        ...details
      });
    } catch (e) {
      console.error("Failed to log action", e);
    }
  };

  const handleSaveExamSettings = async () => {
    setActionLoading(true);
    try {
      await update(ref(db, `${stageConfig.path}/exam_settings`), examSettings);
      await logAdminAction('UPDATE_EXAM_SETTINGS', examSettings);
      alert('تم حفظ إعدادات الامتحان والعد التنازلي بنجاح');
    } catch (e) {
      alert('فشل حفظ الإعدادات');
    } finally {
      setActionLoading(false);
    }
  };
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [uploadingState, setUploadingState] = useState<'none' | 'cover' | 'video' | 'attachment'>('none');

  // Attachment State for Form
  const [tempAttachment, setTempAttachment] = useState({ type: 'file', name: '', url: '', code: '' });
  const [attachmentTab, setAttachmentTab] = useState<'file' | 'link' | 'code'>('file');

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Sub-pages
  const [isCreatingQuiz, setIsCreatingQuiz] = useState(false);
  const [editingQuizData, setEditingQuizData] = useState<any>(null);
  const [isManagingSchedule, setIsManagingSchedule] = useState(false);
  const [isManagingGames, setIsManagingGames] = useState(false);
  const [isStreaming, setIsStreaming] = useState<any>(null);

  // Search & Filter
  const [summarySearchQuery, setSummarySearchQuery] = useState('');
  const [summaryStatusFilter, setSummaryStatusFilter] = useState('all');

  // Manual Refresh
  const handleRefresh = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  // Permission Check
  useEffect(() => {
    if (!isGlobalAdmin && teacherRole === 'viewer' && supervisedHubs.length === 0) {
      setError('عذراً، لا تملك صلاحية الدخول لهذه المرحلة.');
    } else {
      setError(null);
    }
  }, [isGlobalAdmin, teacherRole, supervisedHubs]);

  // 1. Fetch supervised levels
  useEffect(() => {
    setLoading(true);
    const levelsRef = ref(db, 'edu/sch/levels');
    
    const unsubscribe = onValue(levelsRef, (snap) => {
      try {
        if (snap.exists()) {
          let list = Object.entries(snap.val())
            .filter(([_, v]: any) => String(v.level) === stageConfig.level) 
            .map(([k, v]: any) => ({ id: k, ...v }));
          
          if (!isGlobalAdmin) {
              list = list.filter(lvl => supervisedHubs.includes(lvl.id));
          }
          
          setLevels(list);
          if (list.length === 1 && !selectedClassId) {
              setSelectedClassId(list[0].id);
          }
        } else {
          setLevels([]);
        }
      } catch (err) {
        console.error("Error fetching levels:", err);
        setError("حدث خطأ أثناء تحميل الفصول الدراسية.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [isGlobalAdmin, supervisedHubs, stageConfig.level, refreshKey]);

  // 2. Fetch subjects for selected level
  useEffect(() => {
    if (!selectedClassId) {
        setSubjectsList([]);
        return;
    }
    
    const subjectsRef = ref(db, `edu/sch/subjects/${selectedClassId}`);
    const unsubscribe = onValue(subjectsRef, (snap) => {
        try {
          if (snap.exists()) {
              setSubjectsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
          } else {
              setSubjectsList([]);
          }
        } catch (err) {
          console.error("Error fetching subjects:", err);
        }
    });

    return () => unsubscribe();
  }, [selectedClassId, refreshKey]);

  // 3. Fetch lessons list independently for assignment/quiz linking
  useEffect(() => {
    if (!selectedClassId || !modalData.subjectId) {
        setLessonsList([]);
        return;
    }
    
    const lessonsRef = ref(db, `edu/sch/subjects/${selectedClassId}/${modalData.subjectId}/lessons`);
    const unsubscribe = onValue(lessonsRef, (snap) => {
        if (snap.exists()) {
            setLessonsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
        } else {
            setLessonsList([]);
        }
    });

    return () => unsubscribe();
  }, [selectedClassId, modalData.subjectId, refreshKey]);

  // 4. Fetch quizzes list independently
  useEffect(() => {
    if (!selectedClassId || !modalData.subjectId) {
        setQuizzesList([]);
        return;
    }
    
    const quizzesRef = ref(db, `edu/sch/subjects/${selectedClassId}/${modalData.subjectId}/exams`);
    const unsubscribe = onValue(quizzesRef, (snap) => {
        if (snap.exists()) {
            setQuizzesList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v, isQuiz: true })));
        } else {
            setQuizzesList([]);
        }
    });

    return () => unsubscribe();
  }, [selectedClassId, modalData.subjectId, refreshKey]);

  // 5. Fetch detailed content
  useEffect(() => {
      if (!selectedClassId || !modalData.subjectId || activeTab !== 'content') return;
      
      const path = subTab === 'schedule' 
          ? `${stageConfig.path}/schedule/${selectedClassId}` 
          : `edu/sch/subjects/${selectedClassId}/${modalData.subjectId}/${subTab}`;
          
      const unsubscribe = onValue(ref(db, path), (snap) => {
          try {
            let list: any[] = [];
            if (snap.exists()) {
                if (subTab === 'schedule') {
                    const dailyGroups: Record<string, any[]> = {};
                    Object.entries(snap.val()).forEach(([day, slots]: any) => {
                        if (slots && typeof slots === 'object') {
                          Object.entries(slots).forEach(([id, data]: any) => {
                              const item = { id, day, ...data };
                              list.push(item);
                              if (!dailyGroups[day]) dailyGroups[day] = [];
                              dailyGroups[day].push(item);
                          });
                        }
                    });
                    
                    // Conflict Detection: Mark items that overlap in time on the same day
                    list = list.map(item => {
                        const hasConflict = dailyGroups[item.day]?.some(other => other.id !== item.id && other.time === item.time);
                        return { ...item, hasConflict };
                    });

                    // Improved sorting by time
                    list.sort((a, b) => {
                      const timeToNum = (t: string) => {
                        if (!t) return 0;
                        const [h, m] = t.split(':').map(Number);
                        return h * 60 + m;
                      };
                      return timeToNum(a.time) - timeToNum(b.time);
                    });
                } else {
                    list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
                }
            }
            
            if (subTab === 'exams') {
                try {
                    const localQuizzes = JSON.parse(localStorage.getItem('local_quizzes') || '[]');
                    const filteredLocal = localQuizzes.filter((lq: any) => 
                        lq.subjectId === modalData.subjectId
                    );
                    const firebaseIds = new Set(list.map(q => q.id));
                    filteredLocal.forEach((lq: any) => {
                        if (!firebaseIds.has(lq.id)) {
                            list.push({ ...lq, isLocal: true });
                        }
                    });
                } catch (e) {}
            }
            setDataList(list);
          } catch (err) {
            console.error("Error fetching content detail:", err);
          }
      });

      return () => unsubscribe();
  }, [selectedClassId, modalData.subjectId, subTab, activeTab, stageConfig.path, refreshKey]);

  // Fetch global settings
  useEffect(() => {
      if (adminMode === 'settings') {
          const configRef = ref(db, `${stageConfig.path}/mission`);
          onValue(configRef, (snap) => {
              if (snap.exists()) setGlobalConfig(snap.val());
          });

          const newsRef = ref(db, `${stageConfig.path}/news`);
          onValue(newsRef, (snap) => {
              if (snap.exists()) {
                  setNewsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
              } else {
                  setNewsList([]);
              }
          });
      }
  }, [adminMode, stageConfig.path, refreshKey]);

  // Fetch teachers
  useEffect(() => {
      if (adminMode === 'supervisor') {
          const teachersQuery = query(ref(db, 'sys/users/profiles'), orderByChild('is_type'), equalTo('tetcher'));
          onValue(teachersQuery, (snap) => {
              if (snap.exists()) {
                  setAllTeachers(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
              }
          });
      }
  }, [adminMode, refreshKey]);


// --- Logic Functions with Error Handling ---

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'cover' | 'video' | 'attachment' | 'global') => {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploadingState(type === 'global' ? 'cover' : type);
      
      try {
          const result = await ImageProcessingService.uploadToTelegram(file);

          if (type === 'cover') {
              setModalData((prev: any) => ({ ...prev, image: result.url }));
          } else if (type === 'video') {
              setModalData((prev: any) => ({ ...prev, videoUrl: result.url, videoName: result.fileName }));
          } else if (type === 'attachment') {
              setModalData((prev: any) => ({ ...prev, url: result.url, fileName: result.fileName }));
          } else if (type === 'global') {
              setGlobalConfig((prev: any) => ({ ...prev, image: result.url }));
          }
      } catch (err) {
          console.error("Upload error:", err);
          alert("حدث خطأ أثناء رفع الملف.");
      } finally {
          setUploadingState('none');
      }
  };

  const handleSaveContent = async () => {
      if (actionLoading || teacherRole === 'viewer') return;
      setActionLoading(true);
      
      try {
        const hubId = selectedClassId;
        const { subjectId, subjectName, ...pureData } = modalData;
        
        const subjectModalType = `add_${stage}_subject`;
        if (modalType === subjectModalType && (isGlobalAdmin || teacherRole === 'admin')) {
            const payload = { 
                name: modalData.name, 
                code: modalData.code || '', 
                visibility: modalData.visibility || 'public',
                updatedAt: serverTimestamp()
            };

            if (modalData.id) {
                await update(ref(db, `edu/sch/subjects/${hubId}/${modalData.id}`), payload);
            } else {
                const newSubRef = push(ref(db, `edu/sch/subjects/${hubId}`));
                await set(newSubRef, { 
                    ...payload,
                    createdAt: serverTimestamp(), 
                    authorUid: currentUid 
                });
            }
            setShowModal(false);
            return;
        }

        let collectionName = subTab;
        const finalPath = subTab === 'schedule' 
            ? `${stageConfig.path}/schedule/${hubId}/${modalData.day || 'sunday'}` 
            : `edu/sch/subjects/${hubId}/${subjectId}/${collectionName}`;
        
        const selectedLevel = levels.find(l => l.id === hubId);
        
        const payload = { 
            ...pureData, 
            visibility: modalData.visibility || 'public',
            num_hub: selectedLevel?.num_hub || '', 
            authorUid: currentUid, 
            createdAt: modalData.createdAt || serverTimestamp(),
            updatedAt: serverTimestamp(), 
            author: userData?.display_name || 'مشرف المرحلة',
            publishAt: modalData.publishAt ? new Date(modalData.publishAt).getTime() : serverTimestamp(),
            // Assignment specific fields
            ...(subTab === 'assignments' && !modalData.id ? {
                submissionsCount: 0,
                pendingCorrection: 0,
                avgGrade: 0,
                status: 'active',
                isAssignment: true,
                maxPoints: modalData.maxPoints || 10,
                expReward: modalData.expReward || 50
            } : {})
        };
        
        if (modalData.id) {
            await update(ref(db, `${finalPath}/${modalData.id}`), payload);
            await logAdminAction('UPDATE_CONTENT', { path: finalPath, itemId: modalData.id, subTab });
        } else {
            const newRef = push(ref(db, finalPath));
            await set(newRef, payload);
            await logAdminAction('CREATE_CONTENT', { path: finalPath, itemId: newRef.key, subTab });
        }
        setShowModal(false);
        setModalData({});
      } catch (err) {
          console.error("Save error:", err);
          alert("خطأ في مزامنة البيانات مع الفصل الدراسي");
      } finally {
          setActionLoading(false);
      }
  };

  const handleDeleteContent = async (item: any) => {
      if(teacherRole === 'viewer' || !confirm('حذف نهائي؟')) return;
      
      try {
        let path = '';
        if (subTab === 'schedule') {
            path = `${stageConfig.path}/schedule/${selectedClassId}/${item.day}/${item.id}`;
        } else {
            path = `edu/sch/subjects/${selectedClassId}/${modalData.subjectId}/${subTab}/${item.id}`;
        }
        await remove(ref(db, path));
      } catch (err) {
        console.error("Delete error:", err);
        alert("حدث خطأ أثناء الحذف.");
      }
  };

  const seedSubjects = async () => {
      if (!selectedClassId) return alert('يرجى اختيار صف أولاً');
      if (!stageConfig.seed) return alert('لا تتوفر مقررات قياسية لهذه المرحلة حالياً');
      if (!confirm(`هل تريد إضافة المقررات الدراسية القياسية لـ ${stageConfig.label} لهذا الصف؟`)) return;
      
      setActionLoading(true);
      try {
          const subjectsRef = ref(db, `edu/sch/subjects/${selectedClassId}`);
          for (const sub of stageConfig.seed) {
              const newSubRef = push(subjectsRef);
              await set(newSubRef, {
                  name: sub.name,
                  code: sub.id,
                  createdAt: serverTimestamp(),
                  authorUid: currentUid,
                  visibility: 'public'
              });
          }
          alert('تم إضافة المقررات بنجاح');
      } catch (e) {
          alert('حدث خطأ أثناء إضافة المقررات');
      } finally {
          setActionLoading(false);
      }
  };

  // --- Views ---

  const LoadingView = () => (
    <div className="flex flex-col items-center justify-center py-40 opacity-50">
        <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
        <p className="text-xs font-black text-gray-500 uppercase tracking-widest">مزامنة البيانات الآمنة...</p>
    </div>
  );

  const ErrorView = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center py-20 px-10 text-center animate-fade-in">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6">
            <ShieldAlert className="w-10 h-10" />
        </div>
        <h3 className="text-lg font-black text-gray-800 dark:text-white mb-2">تنبيه صلاحيات</h3>
        <p className="text-xs text-gray-400 font-bold leading-relaxed">{message}</p>
        <button onClick={onBack} className="mt-8 px-8 py-3 bg-gray-900 text-white rounded-2xl text-xs font-black shadow-xl active:scale-95 transition-all flex items-center gap-2">
            <ArrowRight className="w-4 h-4 rotate-180" />
            العودة للقائمة الرئيسية
        </button>
    </div>
  );

  const EmptyStateView = ({ icon: Icon, message }: { icon: any, message: string }) => (
    <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed animate-fade-in">
        <Icon className="w-12 h-12 text-gray-200 mx-auto mb-3" />
        <p className="text-xs font-bold text-gray-400 px-10">{message}</p>
        <button onClick={handleRefresh} className="mt-4 text-primary text-[10px] font-black flex items-center gap-1 mx-auto">
          <RefreshCw className="w-3 h-3" /> تحديث البيانات
        </button>
    </div>
  );

  const ClassPickerView = () => (
    <div className="space-y-6 animate-fade-in p-2">
        <div className="bg-primary/5 p-5 rounded-[2rem] border border-primary/10 mb-4">
            <h3 className="text-sm font-black text-primary mb-1">اختيار الفصل الدراسي</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">يرجى اختيار أحد الفصول التي تشرف عليها</p>
        </div>
        <div className="grid grid-cols-1 gap-3">
            {levels.map((lvl) => (
                <button 
                  key={lvl.id}
                  onClick={() => setSelectedClassId(lvl.id)}
                  className="w-full p-6 bg-white dark:bg-gray-800 rounded-[2rem] border-2 border-transparent hover:border-primary shadow-sm hover:shadow-lg transition-all flex items-center justify-between group"
                >
                    <ChevronLeft className="w-5 h-5 text-gray-300 group-hover:text-primary rotate-180" />
                    <div className="text-right">
                        <h4 className="font-black text-gray-800 dark:text-white text-base">{lvl.nm_ar}</h4>
                        <p className="text-[10px] text-gray-400 font-bold uppercase">{lvl.nm_en} • {lvl.num_hub}</p>
                    </div>
                    <div className="w-14 h-14 bg-gray-50 dark:bg-gray-900 rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-inner">
                        <School className="w-7 h-7" />
                    </div>
                </button>
            ))}
        </div>
        {levels.length === 0 && !loading && (
            <EmptyStateView icon={ShieldAlert} message={`عذراً، لا تملك صلاحية الإشراف على أي فصول في ${stageConfig.label} حالياً.`} />
        )}
    </div>
  );

  const ModeSelectionView = () => (
    <div className="p-6 space-y-6 animate-fade-in flex flex-col justify-center min-h-[80vh]">
        <div className="text-center mb-10">
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">إدارة {stageConfig.label}</h2>
            <p className="text-sm text-gray-400 font-bold">يرجى اختيار مسار الإدارة للمتابعة</p>
        </div>
        <div className="grid grid-cols-1 gap-4">
            {isGlobalAdmin && (
                <button onClick={() => setAdminMode('settings')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-purple-100 hover:border-purple-500 shadow-sm hover:shadow-xl transition-all text-right overflow-hidden">
                    <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Settings className="w-32 h-32" /></div>
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-16 h-16 bg-purple-50 rounded-3xl flex items-center justify-center text-purple-600 group-hover:scale-110 transition-transform"><Wand2 className="w-8 h-8" /></div>
                        <div>
                            <h3 className="text-xl font-black text-gray-800 dark:text-white">إعدادات الواجهة الرئيسية</h3>
                            <p className="text-xs text-gray-400 font-bold mt-1">تعديل الأخبار، الترحيب، والعناصر العامة</p>
                        </div>
                    </div>
                </button>
            )}
            {isGlobalAdmin && (
                <button onClick={() => setAdminMode('supervisor')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-primary/10 hover:border-primary shadow-sm hover:shadow-xl transition-all text-right overflow-hidden">
                    <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Crown className="w-32 h-32" /></div>
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform"><ShieldCheck className="w-8 h-8" /></div>
                        <div>
                            <h3 className="text-xl font-black text-gray-800 dark:text-white">إشراف الفصول والمواد</h3>
                            <p className="text-xs text-gray-400 font-bold mt-1">تحكم شامل في الهيكل والمواد والتعيينات</p>
                        </div>
                    </div>
                </button>
            )}
            <button onClick={() => setAdminMode('teacher')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-secondary/10 hover:border-secondary shadow-sm hover:shadow-xl transition-all text-right overflow-hidden">
                <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><PenTool className="w-32 h-32" /></div>
                <div className="flex items-center gap-5 relative z-10">
                    <div className="w-16 h-16 bg-secondary/10 rounded-3xl flex items-center justify-center text-secondary group-hover:scale-110 transition-transform"><Briefcase className="w-8 h-8" /></div>
                    <div>
                        <h3 className="text-xl font-black text-gray-800 dark:text-white">لوحة المعلم ({teacherRole === 'admin' ? 'مشرف عام' : teacherRole === 'editor' ? 'محرر' : 'مشاهد'})</h3>
                        <p className="text-xs text-gray-400 font-bold mt-1">إدارة المحتوى المباشر للطلاب</p>
                    </div>
                </div>
            </button>
        </div>
    </div>
  );

  const SupervisorView = () => (
    <div className="p-2 space-y-6 animate-fade-in">
        {/* Analytics Summary */}
        <div className="grid grid-cols-4 gap-2 px-2">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-blue-50 dark:border-blue-900/20 shadow-sm flex flex-col items-center">
                <Users className="w-5 h-5 text-blue-500 mb-1" />
                <span className="text-xs font-black dark:text-white">{analytics.totalStudents}</span>
                <span className="text-[8px] text-gray-400 font-bold">طالب</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-emerald-50 dark:border-emerald-900/20 shadow-sm flex flex-col items-center">
                <BookOpen className="w-5 h-5 text-emerald-500 mb-1" />
                <span className="text-xs font-black dark:text-white">{subjectsList.length}</span>
                <span className="text-[8px] text-gray-400 font-bold">مقرر</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-purple-50 dark:border-purple-900/20 shadow-sm flex flex-col items-center">
                <Award className="w-5 h-5 text-purple-500 mb-1" />
                <span className="text-xs font-black dark:text-white">{analytics.passRate}%</span>
                <span className="text-[8px] text-gray-400 font-bold">نسبة النجاح</span>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-orange-50 dark:border-orange-900/20 shadow-sm flex flex-col items-center">
                <Target className="w-5 h-5 text-orange-500 mb-1" />
                <span className="text-xs font-black dark:text-white">{analytics.averageGrade}</span>
                <span className="text-[8px] text-gray-400 font-bold">المعدل</span>
            </div>
        </div>

        {/* Performance Metrics Card */}
        <div className="px-2">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden group">
                <div className="flex justify-between items-center relative z-10">
                    <div className="text-right">
                        <h4 className="font-black text-xs text-gray-800 dark:text-white mb-1">تحليل تقدم المرحلة</h4>
                        <div className="flex items-center justify-end gap-2">
                            <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-0.5">
                                <ChevronUp className="w-3 h-3" /> 12%
                            </span>
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">Completion Rate</p>
                        </div>
                    </div>
                    <div className="w-12 h-12 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin-slow flex items-center justify-center">
                        <span className="text-[10px] font-black dark:text-white">74%</span>
                    </div>
                </div>
                <div className="mt-4 h-1.5 w-full bg-gray-50 dark:bg-gray-900 rounded-full overflow-hidden flex gap-0.5 p-0.5">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '74%' }}></div>
                    <div className="h-full bg-orange-400 rounded-full" style={{ width: '12%' }}></div>
                    <div className="h-full bg-gray-200 dark:bg-gray-700 rounded-full flex-1"></div>
                </div>
                <div className="flex justify-between items-center mt-2 px-1">
                    <span className="text-[8px] font-bold text-gray-400 uppercase">Inactive (14%)</span>
                    <span className="text-[8px] font-bold text-orange-400 uppercase">On Track (12%)</span>
                    <span className="text-[8px] font-bold text-emerald-500 uppercase">Advanced (74%)</span>
                </div>
            </div>
        </div>

        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm sticky top-[100px] z-30">
            <button onClick={() => setActiveTab('content')} className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'content' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><LayoutGrid className="w-4 h-4" /> المواد والمقررات</button>
            {isGlobalAdmin && (
                <button onClick={() => setActiveTab('assignments')} className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'assignments' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><UserCog className="w-4 h-4" /> تعيين المعلمين</button>
            )}
        </div>

        {activeTab === 'assignments' ? (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[400px]">
                <h3 className="font-black text-sm text-gray-800 dark:text-white mb-6">تعيين المعلمين للمواد</h3>
                <div className="space-y-3">
                    {subjectsList.map(sub => (
                        <div key={sub.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-3xl flex justify-between items-center group">
                            <div className="text-right">
                                <h4 className="font-black text-xs dark:text-white">{sub.name}</h4>
                                <p className="text-[9px] text-gray-400">{sub.assigned_teacher ? 'معلم معين' : 'شاغر - لم يتم التعيين'}</p>
                            </div>
                            <button onClick={() => { setModalType('assign_teacher'); setModalData({ subjectId: sub.id, subjectName: sub.name }); setShowModal(true); }} className="p-2.5 bg-primary text-white rounded-xl shadow-md active:scale-95 transition-all flex items-center gap-2">
                                <UserPlus className="w-4 h-4" />
                                <span className="text-[10px] font-black">تعيين</span>
                            </button>
                        </div>
                    ))}
                    {subjectsList.length === 0 && <p className="text-center py-10 text-[10px] text-gray-400">لا توجد مواد دراسية لتعيين المعلمين.</p>}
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
                        {(isGlobalAdmin || teacherRole === 'admin') && (
                            <div className="flex gap-2">
                                <button onClick={() => setIsManagingSchedule(true)} className="bg-gray-100 dark:bg-gray-700 text-gray-500 p-2.5 rounded-xl active:scale-90 transition-all shadow-sm" title="إدارة الجداول"><Calendar className="w-5 h-5" /></button>
                                <button onClick={() => { setModalType(`add_${stage}_subject`); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-2.5 rounded-xl active:scale-90 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {subjectsList.map(sub => (
                            <div key={sub.id} className="relative group">
                                <button onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name }); setSubTab('lessons'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-transparent hover:border-primary transition-all text-center flex flex-col items-center gap-2">
                                    <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-primary shadow-inner">
                                        <BookOpen className="w-6 h-6" />
                                    </div>
                                    <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name}</span>
                                    {sub.visibility && sub.visibility !== 'public' && (
                                        <span className={`text-[7px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                                            sub.visibility === 'soon' ? 'bg-orange-100 text-orange-600' : 
                                            sub.visibility === 'admins' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
                                        }`}>
                                            {sub.visibility === 'soon' ? 'قريبا' : sub.visibility === 'admins' ? 'للمشرفين' : 'مخفي'}
                                        </span>
                                    )}
                                </button>
                                {(isGlobalAdmin || teacherRole === 'admin') && (
                                    <div className="absolute top-2 left-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => { setModalType(`add_${stage}_subject`); setModalData({ ...sub, id: sub.id }); setShowModal(true); }} className="p-1.5 text-blue-400 hover:text-blue-600 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Edit3 className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => { if(confirm('حذف المادة؟')) remove(ref(db, `edu/sch/subjects/${selectedClassId}/${sub.id}`)); }} className="p-1.5 text-red-300 hover:text-red-500 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    {subjectsList.length === 0 && (
                        <EmptyStateView icon={AlertCircle} message="لا توجد مواد مضافة لهذا الصف" />
                    )}
                </div>
            </div>
        )}
    </div>
  );

  const SubjectContentDetailView = () => (
      <div className="p-2 space-y-6 animate-fade-in">
          <div className="flex items-center justify-between mb-4 bg-white dark:bg-gray-800 p-4 rounded-[2rem] border shadow-sm">
              <button onClick={() => setModalData({ ...modalData, subjectId: null })} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-400 hover:text-primary transition-colors">
                  <ArrowRight className="w-5 h-5 rotate-180" />
              </button>
              <div className="text-right">
                  <h3 className="font-black text-sm dark:text-white">{modalData.subjectName}</h3>
                  <p className="text-[9px] text-gray-400 uppercase font-black">إدارة المحتوى</p>
              </div>
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary"><Library className="w-5 h-5" /></div>
          </div>
          
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 px-1">
                {[
                  { id: 'lessons', label: 'الدروس', icon: Library, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'assignments', label: 'الواجبات', icon: PenTool, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'exams', label: 'الاختبارات', icon: Calculator, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'archive', label: 'أرشيف الامتحانات', icon: HistoryIcon, stages: ['secondary'] },
                  { id: 'schedule', label: 'جدول الحصص', icon: Calendar, stages: ['intermediate', 'secondary'] },
                  { id: 'documents', label: 'المستندات', icon: FileText, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'summaries', label: 'الملخصات', icon: FileText, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'live', label: 'البث المباشر', icon: Radio, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'games', label: 'ألعاب تعليمية', icon: Gamepad2, stages: ['primary', 'intermediate', 'secondary'] },
                  { id: 'attendance', label: 'الحضور والغياب', icon: ListChecks, stages: ['intermediate', 'secondary'] },
                  { id: 'behavior', label: 'تتبع السلوك', icon: Smile, stages: ['intermediate', 'secondary'] },
                  { id: 'reports', label: 'التقارير والإحصائيات', icon: BarChart3, stages: ['intermediate', 'secondary'] }
                ].filter(tab => tab.stages.includes(stage)).map(tab => (
                    <button key={tab.id} onClick={() => {
                        if (tab.id === 'games') setIsManagingGames(true);
                        else setSubTab(tab.id);
                    }} className={`min-w-fit px-5 py-3 rounded-[1.5rem] text-[11px] font-black flex items-center gap-2.5 transition-all shadow-sm ${subTab === tab.id ? 'bg-primary text-white scale-105' : 'bg-white dark:bg-gray-800 text-gray-400 border'}`}>
                        <tab.icon className="w-4 h-4" /> {tab.label}
                    </button>
                ))}
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[450px]">
              <div className="flex justify-between items-center mb-6">
                 <div className="text-right">
                    <h4 className="font-black text-xs dark:text-white capitalize">{subTab === 'summaries' ? 'نظام إدارة الملخصات الأكاديمية' : `قائمة ${subTab}`}</h4>
                    <p className="text-[9px] text-gray-400 font-bold">المحتوى المنشور حالياً</p>
                 </div>
                 {teacherRole !== 'viewer' && subTab !== 'attendance' && subTab !== 'reports' && (
                     <button onClick={() => { 
                         if(subTab === 'exams') {
                            setEditingQuizData(null);
                            setIsCreatingQuiz(true);
                         } else { 
                            setModalType(`add_${subTab}`); 
                            setModalData({
                                ...modalData, 
                                title: '', 
                                author: '', 
                                description: '', 
                                status: 'active', 
                                fileType: 'pdf', 
                                views: 0, 
                                downloads: 0, 
                                attachments: [], 
                                blocks: [], 
                                objectives: [], 
                                aids: [], 
                                activities: [], 
                                difficulty: 'medium', 
                                allowComments: true,
                                id: null, 
                                day: 'sunday', 
                                time: '', 
                                subject: '', 
                                teacher: '', 
                                gameType: 'upload', 
                                streamPlatform: 'zoom'
                            }); 
                            setShowModal(true); 
                         }
                     }} className="bg-primary text-white p-2.5 rounded-xl active:scale-95 transition-all shadow-lg shadow-primary/20"><Plus className="w-6 h-6" /></button>
                 )}
              </div>

              {(subTab === 'summaries' || subTab === 'documents') && (
                  <div className="space-y-4 mb-8 animate-fade-in">
                      <div className="relative group">
                          <input 
                            type="text" 
                            placeholder="ابحث بالعنوان أو اسم الأستاذ..." 
                            value={summarySearchQuery}
                            onChange={(e) => setSummarySearchQuery(e.target.value)}
                            className="w-full p-4 pr-12 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-black border-2 border-transparent focus:border-primary/30 outline-none transition-all"
                          />
                          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
                      </div>
                  </div>
              )}

              {subTab === 'attendance' && (
                  <div className="text-center py-20 bg-blue-50/30 dark:bg-blue-900/10 rounded-[2.5rem] border-2 border-dashed border-blue-100 dark:border-blue-900/30 animate-fade-in">
                      <ListChecks className="w-16 h-16 mx-auto mb-4 text-blue-400 opacity-50" />
                      <h4 className="text-sm font-black text-blue-600 dark:text-blue-400 mb-2">نظام إدارة الحضور والغياب</h4>
                      <p className="text-[10px] text-gray-500 font-bold px-10">يمكنك هنا تتبع حضور الطلاب في الحصص والدروس لهذا المقرر. هذه الميزة قيد التفعيل حالياً.</p>
                      <button className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black shadow-lg shadow-blue-600/20 active:scale-95 transition-all">فتح سجل التحضير</button>
                  </div>
              )}

              {subTab === 'behavior' && (
                  <div className="text-center py-20 bg-orange-50/30 dark:bg-orange-900/10 rounded-[2.5rem] border-2 border-dashed border-orange-100 dark:border-orange-900/30 animate-fade-in">
                      <Smile className="w-16 h-16 mx-auto mb-4 text-orange-400 opacity-50" />
                      <h4 className="text-sm font-black text-orange-600 dark:text-orange-400 mb-2">نظام تتبع السلوك الطلابي</h4>
                      <p className="text-[10px] text-gray-500 font-bold px-10">سجل الملاحظات السلوكية، التميز، أو التنبيهات التربوية للطلاب في هذه المرحلة.</p>
                      <button className="mt-6 px-6 py-2 bg-orange-600 text-white rounded-xl text-[10px] font-black shadow-lg shadow-orange-600/20 active:scale-95 transition-all">إضافة ملاحظة سلوكية</button>
                  </div>
              )}

              {subTab === 'reports' && (
                  <div className="text-center py-20 bg-emerald-50/30 dark:bg-emerald-900/10 rounded-[2.5rem] border-2 border-dashed border-emerald-100 dark:border-emerald-900/30 animate-fade-in">
                      <BarChart3 className="w-16 h-16 mx-auto mb-4 text-emerald-400 opacity-50" />
                      <h4 className="text-sm font-black text-emerald-600 dark:text-emerald-400 mb-2">التقارير والإحصائيات الأكاديمية</h4>
                      <p className="text-[10px] text-gray-500 font-bold px-10">عرض تقارير الأداء، درجات الاختبارات، وتفاعل الطلاب مع المحتوى التعليمي للمرحلة.</p>
                      <div className="mt-6 grid grid-cols-2 gap-2 px-6">
                         <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-emerald-100"><span className="block text-[8px] text-gray-400 font-black">متوسط التفاعل</span><span className="text-sm font-black text-emerald-600">88%</span></div>
                         <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-emerald-100"><span className="block text-[8px] text-gray-400 font-black">نسبة الإنجاز</span><span className="text-sm font-black text-emerald-600">74%</span></div>
                      </div>
                  </div>
              )}

              {loading ? <LoadingView /> : subTab !== 'attendance' && subTab !== 'reports' && (
                  <div className="space-y-4">
                      {subTab !== 'attendance' && subTab !== 'reports' && dataList
                        .filter(item => {
                            const types = ['summaries', 'documents', 'games', 'assignments', 'live', 'exams'];
                            if (types.includes(subTab)) {
                                return (item.title || '').toLowerCase().includes(summarySearchQuery.toLowerCase()) || 
                                       (item.authorName || item.author || '').toLowerCase().includes(summarySearchQuery.toLowerCase());
                            }
                            return true;
                        })
                        .map(item => (
                            <div key={item.id} className="p-1 bg-white dark:bg-gray-800 rounded-[2.2rem] border-2 shadow-sm flex items-center transition-all group overflow-hidden border-transparent hover:border-primary/20">
                                <div className="w-20 h-28 shrink-0 relative overflow-hidden rounded-[1.8rem] m-1 shadow-inner bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
                                    {item.image ? (
                                        <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center text-primary/20">
                                            {subTab === 'live' ? <Radio className="w-10 h-10" /> : subTab === 'games' ? <Gamepad2 className="w-10 h-10" /> : subTab === 'exams' ? <Calculator className="w-10 h-10" /> : subTab === 'archive' ? <HistoryIcon className="w-10 h-10" /> : <FileText className="w-10 h-10" />}
                                        </div>
                                    )}
                                    {item.type === 'mock' && (
                                        <div className="absolute top-1 right-1 bg-orange-500 text-white text-[6px] font-black px-1.5 py-0.5 rounded-full uppercase">Mock</div>
                                    )}
                                </div>
                                <div className="flex-1 px-4 text-right py-2">
                                    <div className="flex justify-between items-start">
                                        <div className="flex gap-1">
                                            {item.hasConflict && <div className="p-1.5 text-amber-500 animate-pulse" title="تعارض في التوقيت!"><AlertTriangle className="w-4 h-4" /></div>}
                                            {teacherRole !== 'viewer' && (item.authorUid === currentUid || isGlobalAdmin) && (
                                                <>
                                                    <button onClick={() => handleEditContent(item)} className="p-1.5 text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"><Edit3 className="w-3.5 h-3.5" /></button>
                                                    <button onClick={() => handleDeleteContent(item)} className="p-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                                                </>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <h5 className="font-black text-[13px] dark:text-white leading-tight truncate max-w-[150px]">{item.title || item.name || item.subject}</h5>
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-gray-500 font-bold mt-1">
                                        {subTab === 'schedule' ? `المعلم: ${item.teacher || 'غير محدد'}` : `بواسطة: ${item.authorName || item.author || 'المشرف'}`}
                                    </p>
                                    <div className="flex items-center justify-end gap-1.5 mt-2">
                                        <span className="text-[7px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter bg-blue-50 text-blue-600">{item.fileType || subTab}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                      {dataList.length === 0 && (
                          <EmptyStateView icon={Library} message="لم يتم إضافة محتوى في هذا القسم بعد" />
                      )}
                  </div>
              )}
          </div>
      </div>
  );

  const GlobalSettingsView = () => (
      <div className="p-4 space-y-6 animate-fade-in">
          {/* Exam Countdown Settings */}
          <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-6 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                  <Clock className="w-40 h-40 -ml-10 -mt-10 rotate-12" />
              </div>
              <div className="relative z-10">
                  <div className="flex justify-between items-center mb-6">
                      <div className="text-right">
                          <h3 className="font-black text-lg">عداد امتحانات الشهادة</h3>
                          <p className="text-[10px] text-white/60 font-bold uppercase">Exam Countdown System</p>
                      </div>
                      <div 
                        className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-all ${examSettings.enabled ? 'bg-green-400' : 'bg-white/20'}`}
                        onClick={() => setExamSettings({...examSettings, enabled: !examSettings.enabled})}
                      >
                          <div className={`w-4 h-4 bg-white rounded-full transition-all ${examSettings.enabled ? (dir === 'rtl' ? '-translate-x-6' : 'translate-x-6') : 'translate-x-0'}`}></div>
                      </div>
                  </div>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="block text-right text-[10px] font-black text-white/40 mb-1 uppercase">اسم الامتحان / الدورة</label>
                          <input 
                            type="text" 
                            value={examSettings.examName} 
                            onChange={e => setExamSettings({...examSettings, examName: e.target.value})} 
                            className="w-full p-3 bg-white/10 border border-white/10 rounded-xl text-right text-xs font-bold outline-none placeholder:text-white/20"
                            placeholder="مثلاً: امتحانات الشهادة الثانوية 2026"
                          />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                          <div>
                              <label className="block text-right text-[10px] font-black text-white/40 mb-1 uppercase">التاريخ</label>
                              <input 
                                type="date" 
                                value={examSettings.examDate} 
                                onChange={e => setExamSettings({...examSettings, examDate: e.target.value})} 
                                className="w-full p-3 bg-white/10 border border-white/10 rounded-xl text-center text-xs font-bold outline-none"
                              />
                          </div>
                          <div>
                              <label className="block text-right text-[10px] font-black text-white/40 mb-1 uppercase">الوقت</label>
                              <input 
                                type="time" 
                                value={examSettings.examTime} 
                                onChange={e => setExamSettings({...examSettings, examTime: e.target.value})} 
                                className="w-full p-3 bg-white/10 border border-white/10 rounded-xl text-center text-xs font-bold outline-none"
                              />
                          </div>
                      </div>
                      <button 
                        onClick={handleSaveExamSettings}
                        disabled={actionLoading}
                        className="w-full py-3 bg-white text-indigo-600 rounded-2xl text-xs font-black shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                          {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          تفعيل وحفظ العداد
                      </button>
                  </div>
              </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
              <h3 className="font-black text-sm mb-4">الرسالة الترحيبية (Mission)</h3>
              <div className="space-y-4">
                  <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1">نص الترحيب</label>
                      <textarea value={globalConfig.text} onChange={e => setGlobalConfig({...globalConfig, text: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-xs font-bold border-none outline-none h-24 resize-none" placeholder={`اكتب رسالة ترحيبية لـ ${stageConfig.label}...`} />
                  </div>
                  <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1">صورة الترحيب</label>
                      <div className="flex gap-2">
                          <input type="text" value={globalConfig.image || ''} onChange={e => setGlobalConfig({...globalConfig, image: e.target.value})} className="flex-1 p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-[10px] font-mono border-none outline-none" placeholder="رابط الصورة..." />
                          <button onClick={() => fileInputRef.current?.click()} className="p-3 bg-purple-50 text-purple-600 rounded-xl active:scale-95 transition-all">
                              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'global')} />
                              {uploadingState === 'cover' ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
                          </button>
                      </div>
                  </div>
                  <button onClick={() => { update(ref(db, `${stageConfig.path}/mission`), globalConfig); alert('تم الحفظ'); }} className="w-full py-3 bg-purple-600 text-white rounded-2xl text-xs font-black shadow-lg active:scale-95 transition-all">تحديث الإعدادات العامة</button>
              </div>
          </div>

          {stageConfig.seed && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                <h3 className="font-black text-sm mb-4">إدارة المقررات (Seed)</h3>
                <p className="text-[10px] text-gray-400 font-bold mb-4">إضافة جميع المقررات الدراسية القياسية لـ {stageConfig.label} لهذا الصف بضغطة واحدة.</p>
                <button 
                  onClick={seedSubjects} 
                  disabled={!selectedClassId || actionLoading}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl text-xs font-black shadow-lg active:scale-95 transition-all disabled:opacity-50"
                >
                    {actionLoading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : `إضافة المقررات القياسية (${stage === 'secondary' ? 'ثانوي' : stage === 'intermediate' ? 'متوسط' : 'ابتدائي'})`}
                </button>
            </div>
          )}

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
              <h3 className="font-black text-sm mb-4">شريط الأخبار (News)</h3>
              <div className="flex gap-2 mb-4">
                  <input type="text" value={newNewsText} onChange={e => setNewNewsText(e.target.value)} placeholder="خبر جديد..." className="flex-1 p-3 bg-gray-50 dark:bg-gray-950 border-none rounded-xl text-xs outline-none" />
                  <button onClick={() => { if(newNewsText) { push(ref(db, `${stageConfig.path}/news`), { text: newNewsText, active: true, date: Date.now() }); setNewNewsText(''); } }} className="bg-primary text-white p-3 px-6 rounded-xl text-xs font-black shadow-sm">إضافة</button>
              </div>
              <div className="space-y-2">
                  {newsList.map(item => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl group">
                          <button onClick={() => remove(ref(db, `${stageConfig.path}/news/${item.id}`))} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4" /></button>
                          <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 text-right flex-1 truncate">{item.text}</span>
                      </div>
                  ))}
              </div>
          </div>
      </div>
  );

  const handleEditContent = (item: any) => {
      if (teacherRole === 'viewer') return;
      if (subTab === 'exams') {
          setEditingQuizData(item);
          setIsCreatingQuiz(true);
      } else {
          setModalData({
              ...item,
              subjectId: modalData.subjectId, 
              subjectName: modalData.subjectName
          });
          setModalType(`add_${subTab}`);
          setShowModal(true);
      }
  };

  if (error) return <ErrorView message={error} />;
  if (isCreatingQuiz) {
      const selectedLevel = levels.find(l => l.id === selectedClassId);
      return (
          <CreateQuizPage 
            onBack={() => { setIsCreatingQuiz(false); setEditingQuizData(null); }} 
            userData={userData} 
            additionalMetadata={{ 
                hubId: selectedClassId, 
                subjectId: modalData.subjectId,
                num_hub: selectedLevel?.num_hub || '',
                author: userData?.display_name || 'مشرف المرحلة',
                authorUid: currentUid
            }} 
            quizData={editingQuizData} 
          />
      );
  }
  if (isManagingSchedule) return <ScheduleManagerPage onBack={() => setIsManagingSchedule(false)} hubId={selectedClassId} context="school" />;
  if (isManagingGames) return <EducationalGamesManager onBack={() => setIsManagingGames(false)} hubId={selectedClassId} stage={stage} />;
  if (isStreaming) return <LiveStreamDashboard onBack={() => setIsStreaming(null)} streamData={isStreaming} hubId={selectedClassId} userData={userData} />;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Dynamic Navigation Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-10 sticky top-0 z-[45] shadow-sm border-b flex items-center justify-between transition-all">
        <button onClick={selectedClassId || adminMode !== 'selection' ? () => { setSelectedClassId(''); setAdminMode('selection'); } : onBack} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-primary hover:text-white transition-all">
          <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
          <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة {stageConfig.label}</h1>
          <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">
              {adminMode === 'supervisor' ? 'الإشراف والتحكم' : adminMode === 'settings' ? 'تخصيص الواجهة' : 'لوحة المعلم الممارس'}
          </p>
        </div>
        <div className="w-12 h-12 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner border border-primary/5">
          <School className="w-7 h-7" />
        </div>
      </div>

      <div className="p-4">
        {selectedClassId && adminMode !== 'settings' && (
            <div className="mb-4 bg-white dark:bg-gray-800 p-4 rounded-[2rem] border shadow-sm animate-slide-down space-y-4">
                {(isGlobalAdmin || supervisedHubs.length > 1) && !modalData.subjectId && (
                    <div>
                        <div className="flex items-center justify-between mb-2 px-1">
                            <span className="text-[9px] font-black text-gray-400 uppercase">تبديل الصف الدراسي</span>
                            <div className="flex gap-2">
                                <button onClick={handleRefresh} className="p-1 text-primary hover:bg-primary/5 rounded-full transition-all"><RefreshCw className="w-3.5 h-3.5" /></button>
                                <Layers className="w-3.5 h-3.5 text-primary" />
                            </div>
                        </div>
                        <select 
                            value={selectedClassId} 
                            onChange={(e) => setSelectedClassId(e.target.value)} 
                            className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-xs font-black dark:text-white border-none outline-none focus:ring-1 focus:ring-primary/20 transition-all"
                        >
                            {levels.map(lvl => <option key={lvl.id} value={lvl.id}>{lvl.nm_ar}</option>)}
                        </select>
                    </div>
                )}
            </div>
        )}

        {loading ? <LoadingView /> : (
            <>
                {adminMode === 'selection' && !selectedClassId && <ModeSelectionView />}
                {adminMode === 'settings' && <GlobalSettingsView />}
                {adminMode !== 'selection' && adminMode !== 'settings' && !selectedClassId && <ClassPickerView />}
                {selectedClassId && !modalData.subjectId && <SupervisorView />}
                {selectedClassId && modalData.subjectId && <SubjectContentDetailView />}
            </>
        )}
      </div>

      {showModal && (
          <div className="fixed inset-0 z-[100]">
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setShowModal(false)} />
              <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-[2.5rem] max-h-[90vh] flex flex-col animate-slide-up shadow-[0_-10px_40px_rgba(0,0,0,0.3)] border-t border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between items-center p-6 pb-4 border-b border-gray-100 dark:border-gray-800">
                      <button onClick={() => setShowModal(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
                      <div className="text-right">
                          <h2 className="text-lg font-black text-gray-800 dark:text-white uppercase tracking-tight">إدارة المحتوى</h2>
                          <p className="text-[9px] text-primary font-bold uppercase tracking-widest">{subTab === 'archive' ? 'Exam Archive' : 'Creator Studio'}</p>
                      </div>
                      <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner"><Sparkles className="w-6 h-6" /></div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                      {modalType === 'assign_teacher' ? (
                          <div className="space-y-6">
                               <div className="bg-primary/5 p-4 rounded-2xl text-right border border-primary/10"><p className="text-xs font-black text-primary">تعيين معلم لمادة: {modalData.subjectName}</p></div>
                               <select value={modalData.teacherId || ''} onChange={e => setModalData({...modalData, teacherId: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none">
                                   <option value="">اختر المعلم من القائمة...</option>
                                   {allTeachers.map(t => <option key={t.id} value={t.id}>{t.display_name} (@{t.username})</option>)}
                               </select>
                          </div>
                      ) : modalType.includes('_subject') ? (
                          <div className="space-y-5">
                              <div><label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">اسم المادة</label><input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="مثلاً: التربية الإسلامية" /></div>
                              <div><label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">كود المادة (اختياري)</label><input type="text" value={modalData.code || ''} onChange={e => setModalData({...modalData, code: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="ISL-1" /></div>
                          </div>
                      ) : subTab === 'assignments' ? (
                         <div className="space-y-8 animate-fade-in pb-10">
                             {/* 1. Basic Info & Linkage */}
                             <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 space-y-4">
                                 <div className="flex items-center gap-2 mb-2">
                                     <FileCheck className="w-4 h-4 text-primary" />
                                     <h3 className="text-[11px] font-black text-gray-400 uppercase">معلومات الواجب والارتباط</h3>
                                 </div>
                                 <div className="grid grid-cols-2 gap-3">
                                     <div className="col-span-2">
                                         <label className="block text-right text-[9px] font-black text-gray-400 mb-1">عنوان الواجب</label>
                                         <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30" placeholder="مثلاً: حل تمارين جمع الأعداد" />
                                     </div>
                                     <div className="col-span-2">
                                         <label className="block text-right text-[9px] font-black text-gray-400 mb-1">الدرس المرتبط</label>
                                         <select value={modalData.lessonId || ''} onChange={e => setModalData({...modalData, lessonId: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30">
                                             <option value="">-- اختر الدرس --</option>
                                             {lessonsList.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
                                         </select>
                                     </div>

                                     <div>
                                         <label className="block text-right text-[9px] font-black text-gray-400 mb-1">تاريخ النشر</label>
                                         <input type="datetime-local" value={modalData.publishAt ? new Date(modalData.publishAt).toISOString().slice(0, 16) : ''} onChange={e => setModalData({...modalData, publishAt: new Date(e.target.value).getTime()})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-center text-[10px] font-bold outline-none" />
                                     </div>
                                     <div>
                                         <label className="block text-right text-[9px] font-black text-gray-400 mb-1">آخر موعد للتسليم</label>
                                         <input type="datetime-local" value={modalData.deadline ? new Date(modalData.deadline).toISOString().slice(0, 16) : ''} onChange={e => setModalData({...modalData, deadline: new Date(e.target.value).getTime()})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-center text-[10px] font-bold outline-none" />
                                     </div>
                                 </div>
                                 <div>
                                     <label className="block text-right text-[9px] font-black text-gray-400 mb-1">شرح المطلوب من الطالب</label>
                                     <textarea value={modalData.description || ''} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none h-20 resize-none border border-transparent focus:border-primary/30" placeholder="اكتب تفاصيل الواجب هنا..." />
                                 </div>
                             </div>

                             {/* 2. Assignment Type & Submission Method */}
                             <div className="grid grid-cols-2 gap-4">
                                 <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm">
                                     <h4 className="text-[10px] font-black text-gray-400 mb-4 uppercase flex items-center gap-2 justify-end">نوع الواجب <Layers className="w-3 h-3" /></h4>
                                     <div className="space-y-2">
                                         {[
                                             { id: 'written', label: 'أسئلة كتابية', icon: AlignRight },
                                             { id: 'worksheet', label: 'حل ورقة عمل', icon: FileText },
                                             { id: 'photo', label: 'رفع صورة للحل', icon: ImageIcon },
                                             { id: 'video', label: 'نشاط عملي فيديو', icon: VideoIcon },
                                             { id: 'audio', label: 'تسجيل صوتي', icon: Mic },
                                             { id: 'game', label: 'لعبة تعليمية', icon: Gamepad2 }
                                         ].map(type => (
                                             <button key={type.id} onClick={() => setModalData({...modalData, type: type.id})} className={`w-full p-3 rounded-xl border flex items-center justify-between transition-all ${modalData.type === type.id ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-gray-900 border-transparent text-gray-500'}`}>
                                                 <type.icon className="w-3.5 h-3.5" />
                                                 <span className="text-[10px] font-black">{type.label}</span>
                                             </button>
                                         ))}
                                     </div>
                                 </div>
                                 <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm">
                                     <h4 className="text-[10px] font-black text-gray-400 mb-4 uppercase flex items-center gap-2 justify-end">طريقة التسليم <Send className="w-3 h-3" /></h4>
                                     <div className="space-y-2">
                                         {[
                                             { id: 'text', label: 'كتابة نص' },
                                             { id: 'pdf', label: 'ملف PDF' },
                                             { id: 'image', label: 'صورة' },
                                             { id: 'video', label: 'فيديو' },
                                             { id: 'multi', label: 'عدة ملفات' }
                                         ].map(method => (
                                             <label key={method.id} className="flex items-center justify-end gap-2 cursor-pointer group">
                                                 <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 group-hover:text-primary">{method.label}</span>
                                                 <input 
                                                   type="checkbox" 
                                                   checked={(modalData.submissionMethods || []).includes(method.id)}
                                                   onChange={e => {
                                                       const methods = modalData.submissionMethods || [];
                                                       setModalData({...modalData, submissionMethods: e.target.checked ? [...methods, method.id] : methods.filter((m: string) => m !== method.id)});
                                                   }}
                                                   className="w-3.5 h-3.5 rounded border-gray-300 text-primary"
                                                 />
                                             </label>
                                         ))}
                                     </div>
                                 </div>
                             </div>

                             {/* 3. Grading & Gamification */}
                             <div className="bg-gray-900 text-white p-6 rounded-[2.5rem] shadow-xl space-y-6">
                                 <div className="grid grid-cols-2 gap-4">
                                     <div>
                                         <label className="block text-right text-[9px] font-black text-white/40 mb-2 uppercase">الدرجة الكاملة</label>
                                         <input type="number" value={modalData.maxPoints || 10} onChange={e => setModalData({...modalData, maxPoints: parseInt(e.target.value)})} className="w-full p-3 bg-white/10 rounded-xl text-center text-xs font-bold outline-none border border-white/10" />
                                     </div>
                                     <div>
                                         <label className="block text-right text-[9px] font-black text-white/40 mb-2 uppercase">نقاط تحفيزية (EXP)</label>
                                         <input type="number" value={modalData.expReward || 50} onChange={e => setModalData({...modalData, expReward: parseInt(e.target.value)})} className="w-full p-3 bg-white/10 rounded-xl text-center text-xs font-bold outline-none border border-white/10" />
                                     </div>
                                 </div>
                                 <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                                     <select value={modalData.gradingMethod || 'manual'} onChange={e => setModalData({...modalData, gradingMethod: e.target.value})} className="bg-transparent text-xs font-black outline-none border-none">
                                         <option value="manual" className="text-gray-800">تصحيح يدوي</option>
                                         <option value="auto" className="text-gray-800">تصحيح تلقائي</option>
                                     </select>
                                     <div className="text-right">
                                         <span className="text-[10px] font-black block">طريقة التصحيح</span>
                                         <span className="text-[8px] text-white/40 font-bold uppercase">Grading System</span>
                                     </div>
                                 </div>
                             </div>

                             {/* 4. Advanced Settings */}
                             <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm space-y-4">
                                 <h4 className="text-[10px] font-black text-gray-400 uppercase flex items-center gap-2 justify-end">إعدادات الواجب المتقدمة <Settings className="w-3 h-3" /></h4>
                                 {[
                                     { id: 'allowEdit', label: 'السماح بتعديل الحل قبل الموعد', sub: 'Editable submission' },
                                     { id: 'multiAttempt', label: 'السماح بأكثر من محاولة', sub: 'Multiple attempts' },
                                     { id: 'showSolution', label: 'إظهار الحل الصحيح بعد التصحيح', sub: 'Instant feedback' },
                                     { id: 'bestSolution', label: 'ترشيح لأفضل حل في الأسبوع', sub: 'Hall of fame' }
                                 ].map(setting => (
                                     <div key={setting.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl">
                                         <div className={`w-9 h-4.5 rounded-full p-1 cursor-pointer transition-all ${modalData[setting.id] ? 'bg-primary' : 'bg-gray-300'}`} onClick={() => setModalData({...modalData, [setting.id]: !modalData[setting.id]})}>
                                             <div className={`w-2.5 h-2.5 bg-white rounded-full transition-all ${modalData[setting.id] ? (dir === 'rtl' ? '-translate-x-4.5' : 'translate-x-4.5') : 'translate-x-0'}`}></div>
                                         </div>
                                         <div className="text-right">
                                             <span className="text-[10px] font-black block">{setting.label}</span>
                                             <span className="text-[8px] text-gray-400 font-bold uppercase">{setting.sub}</span>
                                         </div>
                                     </div>
                                 ))}
                             </div>
                         </div>
                      ) : subTab === 'lessons' ? (

                          <div className="space-y-8 animate-fade-in pb-10">
                              {/* 1. Basic Information */}
                              <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800 space-y-4">
                                  <div className="flex items-center gap-2 mb-2">
                                      <Info className="w-4 h-4 text-primary" />
                                      <h3 className="text-[11px] font-black text-gray-400 uppercase">المعلومات الأساسية</h3>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                      <div className="col-span-2">
                                          <label className="block text-right text-[9px] font-black text-gray-400 mb-1">عنوان الدرس</label>
                                          <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30" placeholder="مثلاً: جمع الأعداد المكونة من رقمين" />
                                      </div>
                                      <div>
                                          <label className="block text-right text-[9px] font-black text-gray-400 mb-1">رقم الدرس</label>
                                          <input type="number" value={modalData.lessonNumber || ''} onChange={e => setModalData({...modalData, lessonNumber: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-center text-xs font-bold outline-none border border-transparent focus:border-primary/30" placeholder="3" />
                                      </div>
                                      <div>
                                          <label className="block text-right text-[9px] font-black text-gray-400 mb-1">الوحدة / الفصل</label>
                                          <input type="text" value={modalData.unit || ''} onChange={e => setModalData({...modalData, unit: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-transparent focus:border-primary/30" placeholder="الفصل الأول" />
                                      </div>
                                  </div>
                                  <div>
                                      <label className="block text-right text-[9px] font-black text-gray-400 mb-1">وصف مختصر</label>
                                      <textarea value={modalData.description || ''} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none h-16 resize-none border border-transparent focus:border-primary/30" placeholder="نبذة عن محتوى الدرس..." />
                                  </div>
                                  <div>
                                      <label className="block text-right text-[9px] font-black text-gray-400 mb-1">تاريخ النشر</label>
                                      <input type="datetime-local" value={modalData.publishAt ? new Date(modalData.publishAt).toISOString().slice(0, 16) : ''} onChange={e => setModalData({...modalData, publishAt: new Date(e.target.value).getTime()})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-center text-[10px] font-bold outline-none" />
                                  </div>
                                  <div className="pt-2">
                                      <button 
                                        onClick={() => {
                                            const lessonTitle = modalData.title;
                                            setSubTab('assignments');
                                            setModalType('add_assignments');
                                            setModalData({
                                                ...modalData,
                                                title: `واجب: ${lessonTitle || ''}`,
                                                lessonId: modalData.id || 'pending',
                                                isAssignment: true
                                            });
                                        }}
                                        className="w-full py-3 bg-primary/10 text-primary rounded-xl text-[10px] font-black border border-dashed border-primary/30 flex items-center justify-center gap-2 hover:bg-primary/20 transition-all"
                                      >
                                          <Plus className="w-3.5 h-3.5" /> إضافة واجب مرتبط بهذا الدرس
                                      </button>
                                  </div>
                              </div>

                              {/* 2. Content Blocks System */}
                              <div className="space-y-4">
                                  <div className="flex items-center justify-between px-1">
                                      <div className="flex items-center gap-2">
                                          <Layout className="w-4 h-4 text-primary" />
                                          <h3 className="text-[11px] font-black text-gray-400 uppercase">محتوى الدرس (Blocks)</h3>
                                      </div>
                                      <span className="text-[9px] font-bold text-primary bg-primary/5 px-2 py-0.5 rounded-full">مرن وقابل للتوسيع</span>
                                  </div>

                                  <div className="space-y-3">
                                      {(modalData.blocks || []).map((block: any, index: number) => (
                                          <div key={block.id} className="relative bg-white dark:bg-gray-800 p-4 rounded-2xl border-2 border-gray-50 dark:border-gray-700 shadow-sm group animate-scale-in">
                                              <div className="absolute -top-3 -right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                  <button onClick={() => {
                                                      const newBlocks = [...(modalData.blocks || [])];
                                                      if (index > 0) [newBlocks[index], newBlocks[index-1]] = [newBlocks[index-1], newBlocks[index]];
                                                      setModalData({...modalData, blocks: newBlocks});
                                                  }} className="p-1.5 bg-white dark:bg-gray-700 rounded-lg shadow-sm border text-gray-400 hover:text-primary"><MoveUp className="w-3 h-3" /></button>
                                                  <button onClick={() => {
                                                      const newBlocks = [...(modalData.blocks || [])];
                                                      if (index < newBlocks.length - 1) [newBlocks[index], newBlocks[index+1]] = [newBlocks[index+1], newBlocks[index]];
                                                      setModalData({...modalData, blocks: newBlocks});
                                                  }} className="p-1.5 bg-white dark:bg-gray-700 rounded-lg shadow-sm border text-gray-400 hover:text-primary"><MoveDown className="w-3 h-3" /></button>
                                                  <button onClick={() => {
                                                      const newBlocks = (modalData.blocks || []).filter((_: any, i: number) => i !== index);
                                                      setModalData({...modalData, blocks: newBlocks});
                                                  }} className="p-1.5 bg-red-50 text-red-500 rounded-lg shadow-sm border border-red-100"><Trash2 className="w-3 h-3" /></button>
                                              </div>

                                              <div className="flex items-center gap-3 mb-3 pb-2 border-b border-gray-50 dark:border-gray-700">
                                                  <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary">
                                                      {block.type === 'video' && <VideoIcon className="w-4 h-4" />}
                                                      {block.type === 'pdf' && <FileText className="w-4 h-4" />}
                                                      {block.type === 'image' && <ImageIcon className="w-4 h-4" />}
                                                      {block.type === 'audio' && <Mic className="w-4 h-4" />}
                                                      {block.type === 'text' && <AlignRight className="w-4 h-4" />}
                                                      {block.type === 'link' && <LinkIcon className="w-4 h-4" />}
                                                  </div>
                                                  <span className="text-[10px] font-black text-gray-500 uppercase">{block.type} Block</span>
                                              </div>

                                              {/* Dynamic Block Input */}
                                              {block.type === 'text' ? (
                                                  <textarea 
                                                    value={block.content || ''} 
                                                    onChange={e => {
                                                        const newBlocks = [...(modalData.blocks || [])];
                                                        newBlocks[index].content = e.target.value;
                                                        setModalData({...modalData, blocks: newBlocks});
                                                    }}
                                                    className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none h-24"
                                                    placeholder="اكتب الشرح هنا..."
                                                  />
                                              ) : block.type === 'link' ? (
                                                  <input 
                                                    type="url" 
                                                    value={block.url || ''} 
                                                    onChange={e => {
                                                        const newBlocks = [...(modalData.blocks || [])];
                                                        newBlocks[index].url = e.target.value;
                                                        setModalData({...modalData, blocks: newBlocks});
                                                    }}
                                                    className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left font-mono text-[10px] outline-none"
                                                    placeholder="https://youtube.com/..."
                                                  />
                                              ) : (
                                                  <div className="flex items-center gap-2">
                                                      <input 
                                                        type="text" 
                                                        value={block.url || ''} 
                                                        readOnly
                                                        className="flex-1 p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left font-mono text-[9px] outline-none"
                                                        placeholder="رابط الملف المرفوع..."
                                                      />
                                                      <button onClick={() => {
                                                          const input = document.createElement('input');
                                                          input.type = 'file';
                                                          input.accept = block.type === 'video' ? 'video/*' : block.type === 'pdf' ? '.pdf' : block.type === 'image' ? 'image/*' : 'audio/*';
                                                          input.onchange = async (e: any) => {
                                                              const file = e.target.files?.[0];
                                                              if (!file) return;
                                                              setUploadingState(block.type as any);
                                                              try {
                                                                  const res = await ImageProcessingService.uploadToTelegram(file);
                                                                  const newBlocks = [...(modalData.blocks || [])];
                                                                  newBlocks[index].url = res.url;
                                                                  newBlocks[index].fileName = res.fileName;
                                                                  setModalData({...modalData, blocks: newBlocks});
                                                              } catch (err) { alert("خطأ في الرفع"); }
                                                              finally { setUploadingState('none'); }
                                                          };
                                                          input.click();
                                                      }} className="p-3 bg-primary text-white rounded-xl active:scale-95 transition-all shadow-sm">
                                                          {uploadingState === block.type ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                                                      </button>
                                                  </div>
                                              )}
                                          </div>
                                      ))}

                                      <div className="grid grid-cols-3 gap-2 mt-4">
                                          {[
                                              { type: 'video', icon: VideoIcon, label: 'فيديو' },
                                              { type: 'pdf', icon: FileText, label: 'PDF' },
                                              { type: 'image', icon: ImageIcon, label: 'صورة' },
                                              { type: 'audio', icon: Mic, label: 'صوت' },
                                              { type: 'text', icon: AlignRight, label: 'نص' },
                                              { type: 'link', icon: LinkIcon, label: 'رابط' }
                                          ].map(btn => (
                                              <button key={btn.type} onClick={() => setModalData({...modalData, blocks: [...(modalData.blocks || []), { id: Date.now().toString(), type: btn.type, url: '', content: '' }]})} className="flex flex-col items-center justify-center p-3 bg-white dark:bg-gray-800 rounded-2xl border-2 border-dashed border-gray-100 dark:border-gray-700 hover:border-primary/40 hover:bg-primary/5 transition-all gap-1 group">
                                                  <btn.icon className="w-4 h-4 text-gray-400 group-hover:text-primary" />
                                                  <span className="text-[9px] font-black text-gray-500 group-hover:text-primary">{btn.label}</span>
                                              </button>
                                          ))}
                                      </div>
                                  </div>
                              </div>

                              {/* 3. Objectives */}
                              <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm">
                                  <div className="flex items-center gap-2 mb-4">
                                      <Target className="w-4 h-4 text-emerald-500" />
                                      <h3 className="text-[11px] font-black text-gray-400 uppercase">أهداف الدرس</h3>
                                  </div>
                                  <div className="space-y-2">
                                      {(modalData.objectives || []).map((obj: string, i: number) => (
                                          <div key={i} className="flex gap-2">
                                              <button onClick={() => setModalData({...modalData, objectives: modalData.objectives.filter((_: any, idx: number) => idx !== i)})} className="text-red-300 hover:text-red-500"><X className="w-4 h-4" /></button>
                                              <input type="text" value={obj} readOnly className="flex-1 p-2 bg-gray-50 dark:bg-gray-900 rounded-lg text-right text-[10px] font-bold" />
                                          </div>
                                      ))}
                                      <div className="flex gap-2">
                                          <input 
                                            type="text" 
                                            id="new-objective"
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') {
                                                    const val = (e.target as HTMLInputElement).value;
                                                    if (val) {
                                                        setModalData({...modalData, objectives: [...(modalData.objectives || []), val]});
                                                        (e.target as HTMLInputElement).value = '';
                                                    }
                                                }
                                            }}
                                            className="flex-1 p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-[10px] font-bold outline-none border-2 border-transparent focus:border-emerald-500/20" 
                                            placeholder="أضف هدفاً جديداً واضغط Enter..." 
                                          />
                                          <button onClick={() => {
                                              const el = document.getElementById('new-objective') as HTMLInputElement;
                                              if (el.value) {
                                                  setModalData({...modalData, objectives: [...(modalData.objectives || []), el.value]});
                                                  el.value = '';
                                              }
                                          }} className="p-3 bg-emerald-500 text-white rounded-xl shadow-sm"><Plus className="w-4 h-4" /></button>
                                      </div>
                                  </div>
                              </div>

                              {/* 4. Teaching Aids & Activities */}
                              <div className="grid grid-cols-2 gap-3">
                                  <div className="bg-white dark:bg-gray-800 p-4 rounded-[1.8rem] border shadow-sm">
                                      <h4 className="text-[9px] font-black text-gray-400 mb-3 uppercase flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-purple-500" /> الوسائل التعليمية</h4>
                                      <div className="space-y-2">
                                          {['صور', 'فيديو', 'تجربة عملية', 'لعبة تعليمية'].map(aid => (
                                              <label key={aid} className="flex items-center justify-end gap-2 cursor-pointer group">
                                                  <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 group-hover:text-primary">{aid}</span>
                                                  <input 
                                                    type="checkbox" 
                                                    checked={(modalData.aids || []).includes(aid)}
                                                    onChange={e => {
                                                        const aids = modalData.aids || [];
                                                        setModalData({...modalData, aids: e.target.checked ? [...aids, aid] : aids.filter((a: string) => a !== aid)});
                                                    }}
                                                    className="w-3.5 h-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                                                  />
                                              </label>
                                          ))}
                                      </div>
                                  </div>
                                  <div className="bg-white dark:bg-gray-800 p-4 rounded-[1.8rem] border shadow-sm">
                                      <h4 className="text-[9px] font-black text-gray-400 mb-3 uppercase flex items-center gap-1.5"><Gamepad2 className="w-3 h-3 text-secondary" /> الأنشطة المقترحة</h4>
                                      <div className="space-y-2">
                                          {['سؤال تفاعلي', 'واجب منزلي', 'نشاط عملي'].map(act => (
                                              <label key={act} className="flex items-center justify-end gap-2 cursor-pointer group">
                                                  <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 group-hover:text-secondary">{act}</span>
                                                  <input 
                                                    type="checkbox" 
                                                    checked={(modalData.activities || []).includes(act)}
                                                    onChange={e => {
                                                        const acts = modalData.activities || [];
                                                        setModalData({...modalData, activities: e.target.checked ? [...acts, act] : acts.filter((a: string) => a !== act)});
                                                    }}
                                                    className="w-3.5 h-3.5 rounded border-gray-300 text-secondary focus:ring-secondary"
                                                  />
                                              </label>
                                          ))}
                                      </div>
                                  </div>
                              </div>

                              {/* 5. Difficulty & Settings */}
                              <div className="bg-gray-900 text-white p-6 rounded-[2.5rem] shadow-xl space-y-6">
                                  <div className="grid grid-cols-2 gap-4">
                                      <div>
                                          <label className="block text-right text-[9px] font-black text-white/40 mb-2 uppercase">مستوى الصعوبة</label>
                                          <select value={modalData.difficulty || 'medium'} onChange={e => setModalData({...modalData, difficulty: e.target.value})} className="w-full p-3 bg-white/10 rounded-xl text-right text-xs font-bold outline-none border border-white/10">
                                              <option value="easy" className="text-gray-800">سهل</option>
                                              <option value="medium" className="text-gray-800">متوسط</option>
                                              <option value="hard" className="text-gray-800">متقدم</option>
                                          </select>
                                      </div>
                                      <div>
                                          <label className="block text-right text-[9px] font-black text-white/40 mb-2 uppercase">اختبار مرتبط</label>
                                          <select value={modalData.quizId || ''} onChange={e => setModalData({...modalData, quizId: e.target.value})} className="w-full p-3 bg-white/10 rounded-xl text-right text-xs font-bold outline-none border border-white/10">
                                              <option value="" className="text-gray-800">بدون اختبار</option>
                                              {quizzesList.map(q => <option key={q.id} value={q.id} className="text-gray-800">{q.title}</option>)}
                                          </select>
                                      </div>
                                  </div>
                                  
                                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                                      <div 
                                        className={`w-10 h-5 rounded-full p-1 cursor-pointer transition-all ${modalData.allowComments ? 'bg-emerald-500' : 'bg-white/20'}`}
                                        onClick={() => setModalData({...modalData, allowComments: !modalData.allowComments})}
                                      >
                                          <div className={`w-3 h-3 bg-white rounded-full transition-all ${modalData.allowComments ? (dir === 'rtl' ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'}`}></div>
                                      </div>
                                      <div className="text-right">
                                          <span className="text-[10px] font-black block">السماح بالتعليقات</span>
                                          <span className="text-[8px] text-white/40 font-bold uppercase">Community Interaction</span>
                                      </div>
                                  </div>
                              </div>

                              {/* 6. Attachments */}
                              <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border shadow-sm">
                                  <div className="flex items-center justify-between mb-4">
                                      <button onClick={() => {
                                          const input = document.createElement('input');
                                          input.type = 'file';
                                          input.onchange = async (e: any) => {
                                              const file = e.target.files?.[0];
                                              if (!file) return;
                                              setUploadingState('attachment');
                                              try {
                                                  const res = await ImageProcessingService.uploadToTelegram(file);
                                                  setModalData({...modalData, attachments: [...(modalData.attachments || []), { name: res.fileName, url: res.url, type: 'file' }]});
                                              } catch (err) { alert("خطأ في الرفع"); }
                                              finally { setUploadingState('none'); }
                                          };
                                          input.click();
                                      }} className="p-2 text-primary hover:bg-primary/5 rounded-xl transition-all"><Plus className="w-5 h-5" /></button>
                                      <div className="flex items-center gap-2">
                                          <Paperclip className="w-4 h-4 text-gray-400" />
                                          <h3 className="text-[11px] font-black text-gray-400 uppercase">مرفقات إضافية (ملخصات، واجبات)</h3>
                                      </div>
                                  </div>
                                  <div className="space-y-2">
                                      {(modalData.attachments || []).map((att: any, i: number) => (
                                          <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-950 rounded-xl border border-gray-100 dark:border-gray-800 group">
                                              <button onClick={() => setModalData({...modalData, attachments: modalData.attachments.filter((_: any, idx: number) => idx !== i)})} className="p-1.5 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-3.5 h-3.5" /></button>
                                              <div className="text-right">
                                                  <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 block truncate max-w-[150px]">{att.name}</span>
                                                  <span className="text-[8px] text-gray-400 font-black uppercase tracking-widest">{att.type}</span>
                                              </div>
                                          </div>
                                      ))}
                                      {uploadingState === 'attachment' && (
                                          <div className="flex items-center justify-center p-4 bg-gray-50 dark:bg-gray-950 rounded-xl border border-dashed">
                                              <Loader2 className="w-5 h-5 text-primary animate-spin" />
                                          </div>
                                      )}
                                  </div>
                              </div>
                          </div>
                      ) : (
                          <div className="space-y-6 animate-fade-in">
                              <div className="flex gap-4">
                                  <div onClick={() => fileInputRef.current?.click()} className="w-24 h-32 bg-gray-50 dark:bg-gray-950 rounded-[1.8rem] border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-all relative overflow-hidden shrink-0 shadow-inner">
                                      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'cover')} />
                                      {uploadingState === 'cover' ? <Loader2 className="w-6 h-6 text-primary animate-spin" /> : modalData.image ? <img src={modalData.image} className="w-full h-full object-cover" /> : <ImageIcon className="w-8 h-8 text-gray-300" />}
                                  </div>
                                  <div className="flex-1 space-y-3">
                                      <div><label className="block text-right text-[9px] font-black text-gray-400 mb-1">العنوان</label><input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" placeholder="اكتب العنوان هنا..." /></div>
                                      <div><label className="block text-right text-[9px] font-black text-gray-400 mb-1">المعد / المحاضر</label><input type="text" value={modalData.authorName || modalData.instructor || ''} onChange={e => setModalData({...modalData, authorName: e.target.value, instructor: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border-none outline-none dark:text-white" placeholder="الاسم الظاهر للطلاب..." /></div>
                                  </div>
                              </div>
                              <textarea value={modalData.description || ''} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none h-20 resize-none" placeholder="وصف المحتوى..." />
                              
                              {subTab === 'exams' && (
                                  <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl border border-orange-100">
                                      <div className="flex items-center justify-between">
                                          <button onClick={() => setModalData({...modalData, type: modalData.type === 'mock' ? 'practice' : 'mock'})} className={`transition-all ${modalData.type === 'mock' ? 'text-orange-500' : 'text-gray-300'}`}>
                                              {modalData.type === 'mock' ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10" />}
                                          </button>
                                          <div className="text-right">
                                              <span className="text-xs font-black text-orange-700 dark:text-orange-400 block">وضع الامتحان التجريبي (Mock)</span>
                                              <span className="text-[9px] text-orange-600/60 font-bold">محاكاة للامتحانات النهائية</span>
                                          </div>
                                      </div>
                                  </div>
                              )}

                              {modalType === 'add_schedule' && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-3">
                                    <select value={modalData.day || 'sunday'} onChange={e => setModalData({...modalData, day: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold outline-none"><option value="sunday">الأحد</option><option value="monday">الاثنين</option><option value="tuesday">الثلاثاء</option><option value="wednesday">الأربعاء</option><option value="thursday">الخميس</option></select>
                                    <input type="time" value={modalData.time || ''} onChange={e => setModalData({...modalData, time: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold outline-none" />
                                  </div>
                                  <input type="text" value={modalData.teacher || ''} onChange={e => setModalData({...modalData, teacher: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold outline-none" placeholder="اسم المعلم" />
                                </div>
                              )}
                          </div>
                      )}
                  </div>
                  <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-b-[2.5rem] mt-auto sticky bottom-0">
                      <button onClick={handleSaveContent} disabled={actionLoading} className="w-full py-4 bg-primary text-white rounded-[1.8rem] font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">
                          {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                          <span>حفظ البيانات</span>
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default StageAdminDashboard;
