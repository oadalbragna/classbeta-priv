
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, Layers, BookOpen, Plus, Trash2, Edit3, Save, X, Loader2, 
  Search, Filter, FileText, Calendar, Megaphone, MoreVertical, 
  ChevronDown, ChevronUp, ChevronLeft, GraduationCap, School, Users, ArrowLeft, 
  Clock, PlayCircle, Radio, Target, Info, CheckCircle2, ShieldAlert,
  Settings, LayoutGrid, PenTool, Library, Monitor, Calculator, Send, 
  AlertCircle, Sparkles, Wand2, Star, Smile, Frown, Book, Palette, 
  Gamepad2, UserPlus, ListChecks, Award, Download, Trophy, Crown, ShieldCheck, 
  UserCog, UserCheck, Briefcase, Lock, Image as ImageIcon, Link as LinkIcon, Code, UploadCloud, File as FileIcon, Video as VideoIcon,
  Lightbulb, Paperclip, Check, Mic, MessageSquare, Eye, BarChart3
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import CreateQuizPage from './CreateQuizPage';
import LiveStreamDashboard from './LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';

import { STAGES_DATA } from '../constants/educationalData';

interface IntermediateAdminDashboardProps {
  onBack: () => void;
  userData?: any;
}

type AdminMode = 'selection' | 'supervisor' | 'teacher' | 'settings';

const IntermediateAdminDashboard: React.FC<IntermediateAdminDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const currentUid = userData?.user_id || auth.currentUser?.uid;
  const isGlobalAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  
  // صلاحية المعلم الحالية
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const supervisedHubs = userData?.tetcher?.tetcher_selects || [];

  // Navigation State
  const [adminMode, setAdminMode] = useState<AdminMode>('selection');
  const [activeTab, setActiveTab] = useState<'content' | 'assignments' | 'students' | 'global'>('content');
  const [subTab, setSubTab] = useState<string>('lessons');
  
  // Data State
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [levels, setLevels] = useState<any[]>([]);
  const [dataList, setDataList] = useState<any[]>([]);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  
  // Global Settings State
  const [globalConfig, setGlobalConfig] = useState<any>({ welcomeMessage: '', welcomeImage: '' });
  const [newsList, setNewsList] = useState<any[]>([]);
  const [newNewsText, setNewNewsText] = useState('');
  
  const [assignedSubjects, setAssignedSubjects] = useState<any[]>([]); 
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [actionLoading, setActionLoading] = useState(false);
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
  const [editingQuizData, setEditingQuizData] = useState<any>(null); // For editing quizzes
  const [isManagingSchedule, setIsManagingSchedule] = useState(false);
  const [isStreaming, setIsStreaming] = useState<any>(null);

  // --- حالات إدارة الملخصات المطورة ---
  const [summarySearchQuery, setSummarySearchQuery] = useState('');
  const [summarySubjectFilter, setSummarySubjectFilter] = useState('all');
  const [summaryStatusFilter, setSummaryStatusFilter] = useState('all');

  // 1. جلب قائمة الفصول المشرف عليها آنياً عند الدخول
  useEffect(() => {
    setLoading(true);
    const levelsRef = ref(db, 'sch/levels');
    
    const unsubscribe = onValue(levelsRef, (snap) => {
      if (snap.exists()) {
        let list = Object.entries(snap.val())
          .filter(([_, v]: any) => String(v.level) === '2') 
          .map(([k, v]: any) => ({ id: k, ...v }));
        
        // إذا لم يكن مسؤولاً عاماً، نعرض فقط الفصول التي يملك صلاحية عليها
        if (!isGlobalAdmin) {
            list = list.filter(lvl => supervisedHubs.includes(lvl.id));
        }
        
        setLevels(list);
        
        // إذا كان يملك فصلاً واحداً فقط، نحدده تلقائياً
        if (list.length === 1 && !selectedClassId) {
            setSelectedClassId(list[0].id);
        }
      } else {
        setLevels([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isGlobalAdmin, supervisedHubs]);

  // 2. جلب مواد الفصل المحدد بشكل آني
  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  useEffect(() => {
    if (!selectedClassId) {
        setSubjectsList([]);
        return;
    }
    
    const subjectsRef = ref(db, `sch/subjects/${selectedClassId}`);
    const unsubscribe = onValue(subjectsRef, (snap) => {
        if (snap.exists()) {
            setSubjectsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
        } else {
            setSubjectsList([]);
        }
    });

    return () => unsubscribe();
  }, [selectedClassId]);

  // 3. جلب المحتوى التفصيلي للمادة المختارة آنياً
  useEffect(() => {
      if (!selectedClassId || !modalData.subjectId || activeTab !== 'content') return;
      
      const path = subTab === 'schedule' 
          ? `education/school/intermediate/schedule/${selectedClassId}` 
          : `sch/subjects/${selectedClassId}/${modalData.subjectId}/${subTab}`;
          
      const unsubscribe = onValue(ref(db, path), (snap) => {
          let list: any[] = [];
          if (snap.exists()) {
              if (subTab === 'schedule') {
                  // تجميع كل الأيام في قائمة واحدة للعرض الإداري
                  Object.entries(snap.val()).forEach(([day, slots]: any) => {
                      Object.entries(slots).forEach(([id, data]: any) => {
                          list.push({ id, day, ...data });
                      });
                  });
                  list.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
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
      });

      return () => unsubscribe();
  }, [selectedClassId, modalData.subjectId, subTab, activeTab]);

  // جلب إعدادات الواجهة العالمية للمرحلة المتوسطة
  useEffect(() => {
      if (adminMode === 'settings') {
          const configRef = ref(db, 'education/school/intermediate/mission');
          onValue(configRef, (snap) => {
              if (snap.exists()) setGlobalConfig(snap.val());
          });

          const newsRef = ref(db, 'education/school/intermediate/news');
          onValue(newsRef, (snap) => {
              if (snap.exists()) {
                  setNewsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
              } else {
                  setNewsList([]);
              }
          });
      }
  }, [adminMode]);

  // جلب المعلمين (للمشرف)
  useEffect(() => {
      if (adminMode === 'supervisor') {
          const teachersQuery = query(ref(db, 'users/profiles'), orderByChild('is_type'), equalTo('tetcher'));
          onValue(teachersQuery, (snap) => {
              if (snap.exists()) {
                  setAllTeachers(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
              }
          });
      }
  }, [adminMode]);

  // --- File Upload Logic (Telegram Bridge) ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'cover' | 'video' | 'attachment' | 'global') => {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploadingState(type === 'global' ? 'cover' : type);
      
      const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
      const chatId = '1086351274';
      
      const formData = new FormData();
      formData.append('chat_id', chatId);
      
      let method = 'sendDocument';
      if (file.type.startsWith('image/')) {
          method = 'sendPhoto';
          formData.append('photo', file);
      } else if (file.type.startsWith('video/')) {
          method = 'sendVideo';
          formData.append('video', file);
      } else {
          formData.append('document', file);
      }

      try {
          const response = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
              method: 'POST',
              body: formData
          });
          const data = await response.json();

          if (data.ok) {
              const result = data.result;
              let fileId = '';
              
              if (method === 'sendPhoto' && Array.isArray(result.photo) && result.photo.length > 0) {
                  fileId = result.photo[result.photo.length - 1].file_id;
              } else if (method === 'sendVideo' && result.video) {
                  fileId = result.video.file_id;
              } else if (result.document) {
                  fileId = result.document.file_id;
              }

              if (fileId) {
                  const fileInfoRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
                  const fileInfo = await fileInfoRes.json();

                  if (fileInfo.ok) {
                       const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
                       const directUrl = `https://api.telegram.org/file/bot${botToken}/${fileInfo.result.file_path}`;
                       
                       await set(ref(db, `meta_data/safe_links/${shortId}`), {
                           id: shortId,
                           name: file.name,
                           tele_file_id: fileId,
                           direct_url: directUrl, 
                           type: file.type,
                           timestamp: serverTimestamp()
                       });

                       const finalUrl = `${window.location.origin}/media?f=${shortId}`;

                       if (type === 'cover') {
                           setModalData((prev: any) => ({ ...prev, image: finalUrl }));
                       } else if (type === 'video') {
                           setModalData((prev: any) => ({ ...prev, videoUrl: finalUrl, videoName: file.name }));
                       } else if (type === 'attachment') {
                           setModalData((prev: any) => ({ ...prev, url: finalUrl, fileName: file.name }));
                           setTempAttachment(prev => ({ 
                               ...prev, 
                               url: finalUrl, 
                               name: file.name, 
                               type: file.type.includes('pdf') ? 'pdf' : file.type.includes('image') ? 'image' : 'file' 
                           }));
                       } else if (type === 'global') {
                           setGlobalConfig((prev: any) => ({ ...prev, image: finalUrl }));
                       }
                  }
              }
          }
      } catch (err) {
          console.error(err);
      } finally {
          setUploadingState('none');
      }
  };

  const addAttachment = () => {
      if (attachmentTab === 'code' && !tempAttachment.code) return;
      if ((attachmentTab === 'link' || attachmentTab === 'file') && !tempAttachment.url) return;

      const newAtt = {
          id: Date.now().toString(),
          type: attachmentTab === 'code' ? 'code' : tempAttachment.type || 'link',
          name: tempAttachment.name || (attachmentTab === 'code' ? 'كود برمجي' : 'رابط خارجي'),
          url: tempAttachment.url,
          codeContent: tempAttachment.code
      };

      setModalData((prev: any) => ({
          ...prev,
          attachments: [...(prev.attachments || []), newAtt]
      }));
      setTempAttachment({ type: 'file', name: '', url: '', code: '' });
  };

  const removeAttachment = (index: number) => {
      const newAtts = [...(modalData.attachments || [])];
      newAtts.splice(index, 1);
      setModalData({ ...modalData, attachments: newAtts });
  };

  const handleSaveContent = async () => {
      if (actionLoading || teacherRole === 'viewer') return;
      setActionLoading(true);
      
      const hubId = selectedClassId;
      const { subjectId, subjectName, ...pureData } = modalData; // استخراج بيانات السياق لتنقية الحمولة
      
      if (modalType === 'add_intermediate_subject' && (isGlobalAdmin || teacherRole === 'admin')) {
          const payload = { 
              name: modalData.name, 
              code: modalData.code || '', 
              visibility: modalData.visibility || 'public',
              updatedAt: serverTimestamp()
          };

          if (modalData.id) {
              await update(ref(db, `sch/subjects/${hubId}/${modalData.id}`), payload);
          } else {
              const newSubRef = push(ref(db, `sch/subjects/${hubId}`));
              await set(newSubRef, { 
                  ...payload,
                  createdAt: serverTimestamp(), 
                  authorUid: currentUid 
              });
          }
          setShowModal(false);
          setActionLoading(false);
          return;
      }

      let collectionName = subTab;
      // ... mapping logic remains same ...
      if (subTab === 'lessons') collectionName = 'lessons';
      else if (subTab === 'assignments') collectionName = 'assignments';
      else if (subTab === 'exams') collectionName = 'exams';
      else if (subTab === 'live') collectionName = 'live';
      else if (subTab === 'documents') collectionName = 'documents';
      else if (subTab === 'summaries') collectionName = 'summaries';
      else if (subTab === 'games') collectionName = 'games';
      else if (subTab === 'schedule') collectionName = 'schedule';

      // للحصص نستخدم مسار اليوم المختار
      const finalPath = subTab === 'schedule' 
          ? `education/school/intermediate/schedule/${hubId}/${modalData.day || 'sunday'}` 
          : `sch/subjects/${hubId}/${subjectId}/${collectionName}`;
      
      const selectedLevel = levels.find(l => l.id === hubId);
      
      const payload = { 
          ...pureData, 
          visibility: modalData.visibility || 'public',
          num_hub: selectedLevel?.num_hub || '', 
          authorUid: currentUid, 
          createdAt: modalData.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(), 
          author: userData?.display_name || 'مشرف المرحلة',
          publishAt: modalData.publishAt ? new Date(modalData.publishAt).getTime() : serverTimestamp()
      };
      
      try {
          if (modalData.id) {
              await update(ref(db, `${finalPath}/${modalData.id}`), payload);
          } else {
              await push(ref(db, finalPath), payload);
          }
          setShowModal(false);
          setModalData({});
      } catch (err) {
          alert("خطأ في مزامنة البيانات مع الفصل الدراسي");
      } finally {
          setActionLoading(false);
      }
  };

  const handleEditContent = (item: any) => {
      if (teacherRole === 'viewer') return;
      
      if (subTab === 'exams') {
          setEditingQuizData(item);
          setIsCreatingQuiz(true);
      } else {
          setModalData({
              ...item,
              subjectId: modalData.subjectId, // Preserve subject context
              subjectName: modalData.subjectName
          });
          setModalType(`add_${subTab}`);
          setShowModal(true);
      }
  };

  const handleDeleteContent = async (item: any) => {
      if(teacherRole === 'viewer' || !confirm('حذف نهائي؟')) return;
      
      let path = '';
      if (subTab === 'schedule') {
          path = `education/school/intermediate/schedule/${selectedClassId}/${item.day}/${item.id}`;
      } else {
          path = `sch/subjects/${selectedClassId}/${modalData.subjectId}/${subTab}/${item.id}`;
      }
      await remove(ref(db, path));
  };

  const seedIntermediateSubjects = async () => {
      if (!selectedClassId) return alert('يرجى اختيار صف أولاً');
      if (!confirm('هل تريد إضافة المقررات الدراسية القياسية للمرحلة المتوسطة لهذا الصف؟')) return;
      
      setActionLoading(true);
      try {
          const subjectsRef = ref(db, `sch/subjects/${selectedClassId}`);
          for (const sub of STAGES_DATA.intermediate.subjects) {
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
            <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed">
                <ShieldAlert className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-xs font-bold text-gray-400">عذراً، لا تملك صلاحية الإشراف على أي فصول في المرحلة المتوسطة حالياً.</p>
            </div>
        )}
    </div>
  );

  const ModeSelectionView = () => (
    <div className="p-6 space-y-6 animate-fade-in flex flex-col justify-center min-h-[80vh]">
        <div className="text-center mb-10">
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">إدارة المرحلة المتوسطة</h2>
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
                                <button onClick={() => { setModalType('add_intermediate_subject'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-2.5 rounded-xl active:scale-90 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>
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
                                        <button onClick={() => { setModalType('add_intermediate_subject'); setModalData({ ...sub, id: sub.id }); setShowModal(true); }} className="p-1.5 text-blue-400 hover:text-blue-600 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Edit3 className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => { if(confirm('حذف المادة؟')) remove(ref(db, `sch/subjects/${selectedClassId}/${sub.id}`)); }} className="p-1.5 text-red-300 hover:text-red-500 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    {subjectsList.length === 0 && (
                        <div className="text-center py-20 text-gray-300">
                            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p className="text-xs font-bold">لا توجد مواد مضافة لهذا الصف</p>
                        </div>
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
                  { id: 'lessons', label: 'الدروس', icon: Library },
                  { id: 'assignments', label: 'الواجبات', icon: PenTool },
                  { id: 'exams', label: 'الاختبارات', icon: Calculator },
                  { id: 'schedule', label: 'جدول الحصص', icon: Calendar },
                  { id: 'documents', label: 'المستندات', icon: FileText },
                  { id: 'summaries', label: 'الملخصات', icon: FileText },
                  { id: 'live', label: 'البث المباشر', icon: Radio },
                  { id: 'games', label: 'ألعاب تعليمية', icon: Gamepad2 },
                  { id: 'attendance', label: 'الحضور والغياب', icon: ListChecks },
                  { id: 'reports', label: 'التقارير والإحصائيات', icon: BarChart3 }
                ].map(tab => (
                    <button key={tab.id} onClick={() => setSubTab(tab.id)} className={`min-w-fit px-5 py-3 rounded-[1.5rem] text-[11px] font-black flex items-center gap-2.5 transition-all shadow-sm ${subTab === tab.id ? 'bg-primary text-white scale-105' : 'bg-white dark:bg-gray-800 text-gray-400 border'}`}>
                        <tab.icon className="w-4 h-4" /> {tab.label}
                    </button>
                ))}
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[450px]">
              <div className="flex justify-between items-center mb-6">
                 <div className="text-right">
                    <h4 className="font-black text-xs dark:text-white capitalize">{subTab === 'summaries' ? 'نظام إدارة الملخصات الأكاديمية' : `قائمة ${subTab === 'suggestions' ? 'الاقتراحات' : subTab}`}</h4>
                    <p className="text-[9px] text-gray-400 font-bold">{subTab === 'summaries' ? 'إدارة المحتوى والمراجع والملخصات' : 'المحتوى المنشور حالياً'}</p>
                 </div>
                 {teacherRole !== 'viewer' && subTab !== 'attendance' && subTab !== 'reports' && (
                     <button onClick={() => { 
                         if(subTab === 'exams') {
                            setEditingQuizData(null);
                            setIsCreatingQuiz(true);
                         } else { 
                            setModalType(`add_${subTab}`); 
                            setModalData({...modalData, title: '', author: '', description: '', status: 'active', fileType: 'pdf', views: 0, downloads: 0, attachments: [], id: null, day: 'sunday', time: '', subject: '', teacher: '', gameType: 'upload', streamPlatform: 'zoom'}); 
                            setShowModal(true); 
                         }
                     }} className="bg-primary text-white p-2.5 rounded-xl active:scale-95 transition-all shadow-lg shadow-primary/20"><Plus className="w-6 h-6" /></button>
                 )}
              </div>

              {subTab === 'summaries' && (
                  <div className="space-y-4 mb-8 animate-fade-in">
                      {/* Search & Filters */}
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
                      
                      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                          <button onClick={() => setSummaryStatusFilter('all')} className={`px-4 py-2 rounded-xl text-[9px] font-black transition-all ${summaryStatusFilter === 'all' ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-gray-50 dark:bg-gray-900 text-gray-400 border'}`}>الكل</button>
                          <button onClick={() => setSummaryStatusFilter('active')} className={`px-4 py-2 rounded-xl text-[9px] font-black transition-all ${summaryStatusFilter === 'active' ? 'bg-green-50 text-green-600 border border-green-200' : 'bg-gray-50 dark:bg-gray-900 text-gray-400 border'}`}>نشط</button>
                          <button onClick={() => setSummaryStatusFilter('archived')} className={`px-4 py-2 rounded-xl text-[9px] font-black transition-all ${summaryStatusFilter === 'archived' ? 'bg-orange-50 text-orange-600 border border-orange-200' : 'bg-gray-50 dark:bg-gray-900 text-gray-400 border'}`}>مؤرشف</button>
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

              {subTab === 'reports' && (
                  <div className="text-center py-20 bg-emerald-50/30 dark:bg-emerald-900/10 rounded-[2.5rem] border-2 border-dashed border-emerald-100 dark:border-emerald-900/30 animate-fade-in">
                      <BarChart3 className="w-16 h-16 mx-auto mb-4 text-emerald-400 opacity-50" />
                      <h4 className="text-sm font-black text-emerald-600 dark:text-emerald-400 mb-2">التقارير والإحصائيات الأكاديمية</h4>
                      <p className="text-[10px] text-gray-500 font-bold px-10">عرض تقارير الأداء، درجات الاختبارات، وتفاعل الطلاب مع المحتوى التعليمي للمرحلة المتوسطة.</p>
                      <div className="mt-6 grid grid-cols-2 gap-2 px-6">
                         <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-emerald-100"><span className="block text-[8px] text-gray-400 font-black">متوسط التفاعل</span><span className="text-sm font-black text-emerald-600">88%</span></div>
                         <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-emerald-100"><span className="block text-[8px] text-gray-400 font-black">نسبة الإنجاز</span><span className="text-sm font-black text-emerald-600">74%</span></div>
                      </div>
                  </div>
              )}

              {loading ? <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
                  <div className="space-y-4">
                      {subTab !== 'attendance' && subTab !== 'reports' && dataList
                        .filter(item => {
                            const types = ['summaries', 'documents', 'games', 'assignments', 'live', 'exams'];
                            if (types.includes(subTab)) {
                                const matchesSearch = (item.title || '').toLowerCase().includes(summarySearchQuery.toLowerCase()) || 
                                                     (item.authorName || item.author || '').toLowerCase().includes(summarySearchQuery.toLowerCase());
                                const matchesStatus = summaryStatusFilter === 'all' || item.status === summaryStatusFilter;
                                return matchesSearch && matchesStatus;
                            }
                            return true;
                        })
                        .map(item => {
                        const isLive = subTab === 'live';
                        const isGame = subTab === 'games';
                        const isAssignment = subTab === 'assignments';
                        const isExam = subTab === 'exams';
                        const isSchedule = subTab === 'schedule';

                        return (
                            <div key={item.id} className={`p-1 bg-white dark:bg-gray-800 rounded-[2.2rem] border-2 shadow-sm flex items-center transition-all group overflow-hidden ${item.status === 'archived' ? 'opacity-60 grayscale-[0.5] border-gray-100' : 'border-transparent hover:border-primary/20'}`}>
                                <div className="w-20 h-28 shrink-0 relative overflow-hidden rounded-[1.8rem] m-1 shadow-inner bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
                                    {item.image ? (
                                        <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                    ) : (
                                        <div className={`w-full h-full flex flex-col items-center justify-center ${isLive ? 'text-red-500/20' : isGame ? 'text-purple-500/20' : isExam ? 'text-blue-600/20' : isSchedule ? 'text-orange-500/20' : 'text-primary/20'}`}>
                                            {isLive ? <Radio className="w-10 h-10" /> : isGame ? <Gamepad2 className="w-10 h-10" /> : isExam ? <Calculator className="w-10 h-10" /> : isAssignment ? <PenTool className="w-10 h-10" /> : isSchedule ? <Calendar className="w-10 h-10" /> : <FileText className="w-10 h-10" />}
                                        </div>
                                    )}
                                    {isSchedule && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <span className="text-[8px] font-black text-orange-600 bg-orange-50 px-2 py-1 rounded-full uppercase">{item.day?.substring(0,3)}</span>
                                        </div>
                                    )}
                                    {item.isFeatured && (
                                        <div className="absolute top-0 left-0 bg-yellow-400 p-1.5 rounded-br-2xl shadow-lg z-10">
                                            <Star className="w-3.5 h-3.5 text-white fill-current animate-pulse" />
                                        </div>
                                    )}
                                    {isLive && item.status === 'live' && (
                                        <div className="absolute top-2 right-2 flex items-center gap-1 bg-red-600 px-2 py-0.5 rounded-full animate-pulse">
                                            <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                            <span className="text-[7px] font-black text-white uppercase">مباشر</span>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex-1 px-4 text-right py-2">
                                    <div className="flex justify-between items-start">
                                        <div className="flex gap-1">
                                            {teacherRole !== 'viewer' && (item.authorUid === currentUid || isGlobalAdmin) && (
                                                <>
                                                    <button onClick={() => handleEditContent(item)} className="p-1.5 text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"><Edit3 className="w-3.5 h-3.5" /></button>
                                                    <button onClick={() => handleDeleteContent(item)} className="p-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                                                </>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <h5 className="font-black text-[13px] dark:text-white leading-tight truncate max-w-[150px]">{item.title || item.name || item.subject}</h5>
                                            {item.term && <span className="text-[7px] font-black text-primary bg-primary/5 px-1.5 py-0.5 rounded-md mt-1 inline-block">ف{item.term}</span>}
                                            {isSchedule && <span className="text-[7px] font-black text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded-md mt-1 inline-block uppercase">{item.time}</span>}
                                        </div>
                                    </div>
                                    
                                    <p className="text-[10px] text-gray-500 font-bold mt-1">
                                        {isLive ? `المحاضر: ${item.instructor || 'غير محدد'}` : 
                                         isExam ? `الأسئلة: ${item.questionsCount || item.questions?.length || 0} سؤال` : 
                                         isAssignment ? `الدرجة: ${item.points || 0}` : 
                                         isSchedule ? `المعلم: ${item.teacher || 'غير محدد'}` :
                                         `بواسطة: ${item.authorName || item.author || 'المشرف'}`}
                                    </p>
                                    
                                    <div className="flex items-center justify-end gap-3 mt-3">
                                        {isExam ? (
                                            <div className="flex items-center gap-1 text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100">
                                                <Clock className="w-3 h-3" />
                                                <span>{item.duration || 0} دقيقة</span>
                                            </div>
                                        ) : isAssignment ? (
                                            <div className="flex items-center gap-1 text-[9px] font-black text-orange-500">
                                                <Calendar className="w-3 h-3" />
                                                <span>ينتهي: {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'مفتوح'}</span>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex items-center gap-1 text-[9px] font-black text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-lg border border-yellow-100">
                                                    <Star className="w-3 h-3 fill-current" />
                                                    <span>+{item.rewardStars || 5}</span>
                                                </div>
                                                <div className="flex items-center gap-1 text-[9px] font-black text-gray-400">
                                                    <Eye className="w-3 h-3 text-primary" />
                                                    <span>{item.views || 0}</span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                    
                                    <div className="flex items-center justify-end gap-1.5 mt-2">
                                        {item.visibility && item.visibility !== 'public' && (
                                            <span className={`text-[7px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                                                item.visibility === 'soon' ? 'bg-orange-100 text-orange-600' : 
                                                item.visibility === 'admins' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
                                            }`}>
                                                {item.visibility === 'soon' ? 'قريبا' : item.visibility === 'admins' ? 'للمشرفين' : 'مخفي'}
                                            </span>
                                        )}
                                        <span className={`text-[7px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                                            item.difficulty === 'hard' ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 
                                            item.difficulty === 'medium' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
                                        }`}>{item.difficulty === 'hard' ? 'تحدي' : item.difficulty === 'easy' ? 'سهل' : 'متوسط'}</span>
                                        <span className={`text-[7px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                                            isLive ? 'bg-red-50 text-red-600' : isGame ? 'bg-purple-50 text-purple-600' : isExam ? 'bg-blue-50 text-blue-600' : isAssignment ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'
                                        }`}>{item.fileType || item.category || (isLive ? 'Link' : isExam ? 'Exam' : 'Resource')}</span>
                                    </div>
                                </div>
                            </div>
                        );
                      })}
                      {dataList.length === 0 && (
                          <div className="text-center py-20 text-gray-300">
                              <Library className="w-12 h-12 mx-auto mb-3 opacity-20" />
                              <p className="text-[10px] font-bold">لم يتم إضافة محتوى في هذا القسم بعد</p>
                          </div>
                      )}
                  </div>
              )}
          </div>
      </div>
  );

  const GlobalSettingsView = () => (
      <div className="p-4 space-y-6 animate-fade-in">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
              <h3 className="font-black text-sm mb-4">الرسالة الترحيبية (Mission)</h3>
              <div className="space-y-4">
                  <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1">نص الترحيب</label>
                      <textarea value={globalConfig.text} onChange={e => setGlobalConfig({...globalConfig, text: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-xs font-bold border-none outline-none h-24 resize-none" placeholder="اكتب رسالة ترحيبية للمرحلة المتوسطة..." />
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
                  <button onClick={() => { update(ref(db, 'education/school/intermediate/mission'), globalConfig); alert('تم الحفظ'); }} className="w-full py-3 bg-purple-600 text-white rounded-2xl text-xs font-black shadow-lg active:scale-95 transition-all">تحديث الإعدادات العامة</button>
              </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
              <h3 className="font-black text-sm mb-4">إدارة المقررات (Seed)</h3>
              <p className="text-[10px] text-gray-400 font-bold mb-4">إضافة جميع المقررات الدراسية القياسية للمرحلة المتوسطة لهذا الصف بضغطة واحدة.</p>
              <button 
                onClick={seedIntermediateSubjects} 
                disabled={!selectedClassId || actionLoading}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl text-xs font-black shadow-lg active:scale-95 transition-all disabled:opacity-50"
              >
                  {actionLoading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'إضافة المقررات القياسية (متوسط)'}
              </button>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
              <h3 className="font-black text-sm mb-4">شريط الأخبار (News)</h3>
              <div className="flex gap-2 mb-4">
                  <input type="text" value={newNewsText} onChange={e => setNewNewsText(e.target.value)} placeholder="خبر جديد..." className="flex-1 p-3 bg-gray-50 dark:bg-gray-950 border-none rounded-xl text-xs outline-none" />
                  <button onClick={() => { if(newNewsText) { push(ref(db, 'education/school/intermediate/news'), { text: newNewsText, active: true, date: Date.now() }); setNewNewsText(''); } }} className="bg-primary text-white p-3 px-6 rounded-xl text-xs font-black shadow-sm">إضافة</button>
              </div>
              <div className="space-y-2">
                  {newsList.map(item => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl group">
                          <button onClick={() => remove(ref(db, `education/school/intermediate/news/${item.id}`))} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4" /></button>
                          <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 text-right flex-1 truncate">{item.text}</span>
                      </div>
                  ))}
              </div>
          </div>
      </div>
  );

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
  if (isStreaming) return <LiveStreamDashboard onBack={() => setIsStreaming(null)} streamData={isStreaming} hubId={selectedClassId} userData={userData} />;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Dynamic Navigation Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-10 sticky top-0 z-[45] shadow-sm border-b flex items-center justify-between transition-all">
        <button onClick={selectedClassId || adminMode !== 'selection' ? () => { setSelectedClassId(''); setAdminMode('selection'); } : onBack} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-primary hover:text-white transition-all">
          <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
          <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة المرحلة المتوسطة</h1>
          <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">
              {adminMode === 'supervisor' ? 'الإشراف والتحكم' : adminMode === 'settings' ? 'تخصيص الواجهة' : 'لوحة المعلم الممارس'}
          </p>
        </div>
        <div className="w-12 h-12 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner border border-primary/5">
          <School className="w-7 h-7" />
        </div>
      </div>

      <div className="p-4">
        {/* Class & Term Selection - The main context */}
        {selectedClassId && adminMode !== 'settings' && (
            <div className="mb-4 bg-white dark:bg-gray-800 p-4 rounded-[2rem] border shadow-sm animate-slide-down space-y-4">
                {(isGlobalAdmin || supervisedHubs.length > 1) && !modalData.subjectId && (
                    <div>
                        <div className="flex items-center justify-between mb-2 px-1">
                            <span className="text-[9px] font-black text-gray-400 uppercase">تبديل الصف الدراسي</span>
                            <Layers className="w-3.5 h-3.5 text-primary" />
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

        {/* Main Conditional View */}
        {loading ? (
            <div className="flex flex-col items-center justify-center py-40 opacity-50">
                <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                <p className="text-xs font-black text-gray-500 uppercase tracking-widest">مزامنة البيانات الآمنة...</p>
            </div>
        ) : (
            <>
                {adminMode === 'selection' && !selectedClassId && <ModeSelectionView />}
                {adminMode === 'settings' && <GlobalSettingsView />}
                {adminMode !== 'selection' && adminMode !== 'settings' && !selectedClassId && <ClassPickerView />}
                {selectedClassId && !modalData.subjectId && <SupervisorView />}
                {selectedClassId && modalData.subjectId && <SubjectContentDetailView />}
            </>
        )}
      </div>

      {/* Global Bottom Sheet (Creator Studio) - Replaces Modal */}
      {showModal && (
          <div className="fixed inset-0 z-[100]">
              {/* Backdrop */}
              <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
                onClick={() => setShowModal(false)} 
              />
              
              {/* Slide-Up Panel */}
              <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-[2.5rem] max-h-[90vh] flex flex-col animate-slide-up shadow-[0_-10px_40px_rgba(0,0,0,0.3)] border-t border-gray-100 dark:border-gray-800">
                  
                  {/* Header */}
                  <div className="flex justify-between items-center p-6 pb-4 border-b border-gray-100 dark:border-gray-800">
                      <button onClick={() => setShowModal(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors">
                          <X className="w-5 h-5 text-gray-400" />
                      </button>
                      <div className="text-right">
                          <h2 className="text-lg font-black text-gray-800 dark:text-white uppercase tracking-tight">
                              {modalData.id ? 'تعديل المحتوى' : 
                               modalType === 'add_lessons' ? 'استوديو الدروس' : 
                               modalType === 'add_suggestions' ? 'إضافة اقتراح' : 
                               modalType === 'add_assignments' ? 'إسناد واجب جديد' :
                               modalType === 'add_live' ? 'بث مباشر تفاعلي' :
                               modalType.replace(/_/g, ' ').toUpperCase()}
                          </h2>
                          <p className="text-[9px] text-primary font-bold uppercase tracking-widest">Creator Studio</p>
                      </div>
                      <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner">
                         <Sparkles className="w-6 h-6" />
                      </div>
                  </div>

                  {/* Scrollable Form Body */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                      
                      {modalType === 'add_intermediate_subject' ? (
                          <div className="space-y-5">
                              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl text-right border border-blue-100 dark:border-blue-900/30">
                                  <p className="text-xs font-black text-blue-700 dark:text-blue-300">إضافة مادة جديدة للصف: {levels.find(l=>l.id===selectedClassId)?.nm_ar}</p>
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">اسم المادة</label>
                                  <input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="مثلاً: التربية الإسلامية" />
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">كود المادة (اختياري)</label>
                                  <input type="text" value={modalData.code || ''} onChange={e => setModalData({...modalData, code: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="ISL-1" />
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">خيار الظهور</label>
                                  <div className="grid grid-cols-2 gap-2">
                                      {[
                                          { id: 'public', label: 'للعامة', icon: Eye, color: 'text-green-500' },
                                          { id: 'admins', label: 'للمشرفين', icon: ShieldCheck, color: 'text-blue-500' },
                                          { id: 'hidden', label: 'مخفي', icon: Lock, color: 'text-red-500' },
                                          { id: 'soon', label: 'قريبا', icon: Clock, color: 'text-orange-500' }
                                      ].map((opt) => (
                                          <button
                                              key={opt.id}
                                              onClick={() => setModalData({ ...modalData, visibility: opt.id })}
                                              className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                                                  (modalData.visibility || 'public') === opt.id 
                                                  ? 'border-primary bg-primary/5' 
                                                  : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950'
                                              }`}
                                          >
                                              <opt.icon className={`w-4 h-4 ${opt.color}`} />
                                              <span className="text-[10px] font-black">{opt.label}</span>
                                          </button>
                                      ))}
                                  </div>
                              </div>
                          </div>
                      ) : modalType === 'assign_teacher' ? (
                          <div className="space-y-6">
                               <div className="bg-primary/5 p-4 rounded-2xl text-right border border-primary/10">
                                  <p className="text-xs font-black text-primary">تعيين معلم لمادة: {modalData.subjectName}</p>
                               </div>
                               <select 
                                  value={modalData.teacherId || ''} 
                                  onChange={e => setModalData({...modalData, teacherId: e.target.value})}
                                  className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none"
                               >
                                   <option value="">اختر المعلم من القائمة...</option>
                                   {allTeachers.map(t => <option key={t.id} value={t.id}>{t.display_name} (@{t.username})</option>)}
                               </select>
                          </div>
                      ) : (
                          /* الهيكل الموحد لجميع أنواع المحتوى (دروس، بث، ملخصات، إلخ) */
                          <div className="space-y-6 animate-fade-in">
                              
                              {/* 1. رأس النموذج المشترك (البيانات الأساسية) */}
                              <div className="flex gap-4">
                                  <div onClick={() => fileInputRef.current?.click()} className="w-24 h-32 bg-gray-50 dark:bg-gray-950 rounded-[1.8rem] border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-all relative overflow-hidden shrink-0 shadow-inner">
                                      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'cover')} />
                                      {uploadingState === 'cover' ? <Loader2 className="w-6 h-6 text-primary animate-spin" /> : modalData.image ? <img src={modalData.image} className="w-full h-full object-cover" /> : <ImageIcon className="w-8 h-8 text-gray-300" />}
                                      {!modalData.image && <span className="text-[7px] font-black text-gray-400 mt-1 uppercase text-center">الغلاف</span>}
                                  </div>
                                  
                                  <div className="flex-1 space-y-3">
                                      <div>
                                          <label className="block text-right text-[9px] font-black text-gray-400 mb-1">العنوان</label>
                                          <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" placeholder="اكتب العنوان هنا..." />
                                      </div>
                                      <div>
                                          <label className="block text-right text-[9px] font-black text-gray-400 mb-1">المعد / المحاضر</label>
                                          <input type="text" value={modalData.authorName || modalData.instructor || ''} onChange={e => setModalData({...modalData, authorName: e.target.value, instructor: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" placeholder="الاسم الظاهر للطلاب..." />
                                      </div>
                                  </div>
                              </div>

                              {/* 2. القسم النوعي (يتغير حسب modalType) */}
                              <div className="bg-white dark:bg-gray-800 p-1 rounded-[2rem] space-y-4">
                                  
                                  {/* تفاصيل الدروس */}
                                  {modalType === 'add_lessons' && (
                                      <div className="space-y-4">
                                          <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none h-20 resize-none" placeholder="وصف الدرس..." />
                                          <div onClick={() => videoInputRef.current?.click()} className="w-full h-20 bg-gray-50 dark:bg-gray-950 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-primary transition-all">
                                              <input type="file" ref={videoInputRef} className="hidden" accept="video/*" onChange={(e) => handleFileUpload(e, 'video')} />
                                              {uploadingState === 'video' ? <Loader2 className="w-5 h-5 animate-spin" /> : modalData.videoUrl ? <CheckCircle2 className="w-6 h-6 text-green-500" /> : <VideoIcon className="w-6 h-6 text-gray-400" />}
                                              <span className="text-[10px] font-black text-gray-400 mr-2">{modalData.videoUrl ? 'تم رفع الفيديو' : 'رفع الفيديو التعليمي'}</span>
                                          </div>
                                      </div>
                                  )}

                                  {/* تفاصيل البث المباشر المطور */}
                                  {modalType === 'add_live' && (
                                      <div className="space-y-4">
                                          <div className="grid grid-cols-2 gap-3">
                                              <div>
                                                  <label className="block text-right text-[9px] font-black text-gray-400 mb-1">منصة البث</label>
                                                  <select value={modalData.streamPlatform || 'zoom'} onChange={e => setModalData({...modalData, streamPlatform: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none">
                                                      <option value="zoom">Zoom</option>
                                                      <option value="meet">Google Meet</option>
                                                      <option value="youtube">YouTube Live</option>
                                                      <option value="other">رابط مباشر آخر</option>
                                                  </select>
                                              </div>
                                              <div>
                                                  <label className="block text-right text-[9px] font-black text-gray-400 mb-1">موعد البث</label>
                                                  <input type="datetime-local" value={modalData.streamDate} onChange={e => setModalData({...modalData, streamDate: e.target.value})} className="w-full p-3 bg-red-50 dark:bg-red-900/10 text-red-600 rounded-xl text-right text-[10px] font-bold border-none outline-none" />
                                              </div>
                                          </div>
                                          <div className="relative">
                                              <label className="block text-right text-[9px] font-black text-gray-400 mb-1">رابط الاجتماع / البث</label>
                                              <input type="text" value={modalData.streamLink} onChange={e => setModalData({...modalData, streamLink: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-[10px] border-2 border-transparent focus:border-red-500/30 outline-none" placeholder="https://..." />
                                              <LinkIcon className="absolute left-4 top-9 w-4 h-4 text-gray-300" />
                                          </div>
                                      </div>
                                  )}

                                  {/* تفاصيل الألعاب المطورة */}
                                  {modalType === 'add_games' && (
                                      <div className="space-y-4">
                                          <div className="flex bg-gray-100 dark:bg-gray-950 p-1 rounded-xl">
                                              <button onClick={() => setModalData({...modalData, gameType: 'upload'})} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all ${modalData.gameType === 'upload' ? 'bg-white dark:bg-gray-800 shadow-sm text-primary' : 'text-gray-400'}`}>رفع ملف</button>
                                              <button onClick={() => setModalData({...modalData, gameType: 'link'})} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all ${modalData.gameType === 'link' ? 'bg-white dark:bg-gray-800 shadow-sm text-primary' : 'text-gray-400'}`}>رابط خارجي (فلاش/ويب)</button>
                                          </div>
                                          
                                          {modalData.gameType === 'link' ? (
                                              <div className="space-y-2">
                                                  <label className="block text-right text-[9px] font-black text-gray-400">رابط اللعبة المباشر</label>
                                                  <input type="text" value={modalData.url || ''} onChange={e => setModalData({...modalData, url: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-[10px] outline-none border-2 border-transparent focus:border-primary/30" placeholder="https://www.game-site.com/play..." />
                                                  <p className="text-[8px] text-gray-400 font-bold text-right">* سيتم تشغيل اللعبة في وضع آمن ومنع الإعلانات تلقائياً للطالب.</p>
                                              </div>
                                          ) : (
                                              <div onClick={() => attachmentInputRef.current?.click()} className="w-full h-24 bg-gray-50 dark:bg-gray-950 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-all">
                                                  <input type="file" ref={attachmentInputRef} className="hidden" onChange={(e) => handleFileUpload(e, 'attachment')} />
                                                  {uploadingState === 'attachment' ? <Loader2 className="w-6 h-6 text-primary animate-spin" /> : modalData.url ? <CheckCircle2 className="w-8 h-8 text-green-500" /> : <Gamepad2 className="w-8 h-8 text-gray-300" />}
                                                  <span className="text-[10px] font-black text-gray-400 mt-2">{modalData.url ? 'تم رفع ملف اللعبة' : 'اختر ملف اللعبة (Zip/HTML)'}</span>
                                              </div>
                                          )}
                                          <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none h-20 resize-none" placeholder="وصف اللعبة وقواعد اللعب..." />
                                      </div>
                                  )}

                                  {/* تفاصيل الملخصات والمستندات */}
                                  {(modalType === 'add_summaries' || modalType === 'add_documents') && (
                                      <div className="space-y-4">
                                          <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none h-20 resize-none" placeholder="وصف المحتوى..." />
                                          <div onClick={() => attachmentInputRef.current?.click()} className="w-full h-20 bg-gray-50 dark:bg-gray-950 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-primary transition-all">
                                              <input type="file" ref={attachmentInputRef} className="hidden" onChange={(e) => handleFileUpload(e, 'attachment')} />
                                              {uploadingState === 'attachment' ? <Loader2 className="w-5 h-5 animate-spin" /> : modalData.url ? <CheckCircle2 className="w-6 h-6 text-green-500" /> : <UploadCloud className="w-6 h-6 text-gray-400" />}
                                              <span className="text-[10px] font-black text-gray-400 mr-2">رفع الملف الأساسي</span>
                                          </div>
                                      </div>
                                  )}

                                  {/* تفاصيل الجدولة (الحصص) */}
                                  {modalType === 'add_schedule' && (
                                      <div className="space-y-4">
                                          <div className="grid grid-cols-2 gap-3">
                                              <div>
                                                  <label className="block text-right text-[9px] font-black text-gray-400 mb-1">يوم الحصة</label>
                                                  <select value={modalData.day || 'sunday'} onChange={e => setModalData({...modalData, day: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none">
                                                      <option value="sunday">الأحد</option>
                                                      <option value="monday">الاثنين</option>
                                                      <option value="tuesday">الثلاثاء</option>
                                                      <option value="wednesday">الأربعاء</option>
                                                      <option value="thursday">الخميس</option>
                                                  </select>
                                              </div>
                                              <div>
                                                  <label className="block text-right text-[9px] font-black text-gray-400 mb-1">وقت الحصة</label>
                                                  <input type="time" value={modalData.time || ''} onChange={e => setModalData({...modalData, time: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" />
                                              </div>
                                          </div>
                                          <div className="grid grid-cols-2 gap-3">
                                              <div>
                                                  <label className="block text-right text-[9px] font-black text-gray-400 mb-1">اسم المادة</label>
                                                  <input type="text" value={modalData.subject || ''} onChange={e => setModalData({...modalData, subject: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" placeholder="مثلاً: لغة عربية" />
                                              </div>
                                              <div>
                                                  <label className="block text-right text-[9px] font-black text-gray-400 mb-1">المدة (بالدقائق)</label>
                                                  <input type="number" value={modalData.duration || 45} onChange={e => setModalData({...modalData, duration: parseInt(e.target.value)})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" />
                                              </div>
                                          </div>
                                          <div>
                                              <label className="block text-right text-[9px] font-black text-gray-400 mb-1">اسم المعلم</label>
                                              <input type="text" value={modalData.teacher || ''} onChange={e => setModalData({...modalData, teacher: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none" placeholder="أ. فلان الفلاني" />
                                          </div>
                                          <div>
                                              <label className="block text-right text-[9px] font-black text-gray-400 mb-1">ملاحظات أو رابط (اختياري)</label>
                                              <textarea value={modalData.notes || ''} onChange={e => setModalData({...modalData, notes: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-xs font-bold border-none outline-none h-20 resize-none" placeholder="اكتب ملاحظات إضافية للطلاب هنا..." />
                                          </div>
                                      </div>
                                  )}

                                  {/* تفاصيل الواجبات */}
                                  {modalType === 'add_assignments' && (
                                      <div className="space-y-4">
                                          <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none h-20 resize-none" placeholder="تعليمات الواجب..." />
                                          <div className="grid grid-cols-2 gap-3">
                                              <div className="bg-orange-50 p-3 rounded-2xl border border-orange-100">
                                                  <label className="block text-right text-[8px] font-black text-orange-400 mb-1 uppercase">تاريخ التسليم</label>
                                                  <input type="datetime-local" value={modalData.dueDate} onChange={e => setModalData({...modalData, dueDate: e.target.value})} className="w-full bg-transparent text-[9px] font-bold outline-none" />
                                              </div>
                                              <div className="bg-gray-50 p-3 rounded-2xl border">
                                                  <label className="block text-right text-[8px] font-black text-gray-400 mb-1 uppercase">الدرجة</label>
                                                  <input type="number" value={modalData.points || 10} onChange={e => setModalData({...modalData, points: e.target.value})} className="w-full bg-transparent text-center font-black text-primary outline-none" />
                                              </div>
                                          </div>
                                      </div>
                                  )}

                                  {/* خيار سلة الاختبارات المميزة */}
                                  {subTab === 'exams' && (
                                      <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/10 rounded-[1.5rem] border border-blue-100">
                                          <div className="flex items-center gap-3">
                                              <input type="checkbox" checked={modalData.inBasket || false} onChange={e => setModalData({...modalData, inBasket: e.target.checked})} className="toggle toggle-primary toggle-sm" />
                                              <span className="text-[10px] font-black text-blue-600">عرض في سلة الاختبارات الذكية</span>
                                          </div>
                                          <Trophy className="w-5 h-5 text-blue-500" />
                                      </div>
                                  )}
                              </div>

                              {/* 3. تذييل الخيارات المتقدمة المشترك (إزالة التكرار) */}
                              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">
                                  <div className="space-y-1">
                                      <label className="block text-right text-[8px] font-black text-gray-400 uppercase mr-2">خيار الظهور</label>
                                      <div className="grid grid-cols-2 gap-2">
                                          {[
                                              { id: 'public', label: 'للعامة', icon: Eye, color: 'text-green-500' },
                                              { id: 'admins', label: 'للمشرفين', icon: ShieldCheck, color: 'text-blue-500' },
                                              { id: 'hidden', label: 'مخفي', icon: Lock, color: 'text-red-500' },
                                              { id: 'soon', label: 'قريبا', icon: Clock, color: 'text-orange-500' }
                                          ].map((opt) => (
                                              <button
                                                  key={opt.id}
                                                  onClick={() => setModalData({ ...modalData, visibility: opt.id })}
                                                  className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                                                      (modalData.visibility || 'public') === opt.id 
                                                      ? 'border-primary bg-primary/5' 
                                                      : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950'
                                                  }`}
                                              >
                                                  <opt.icon className={`w-4 h-4 ${opt.color}`} />
                                                  <span className="text-[10px] font-black">{opt.label}</span>
                                              </button>
                                          ))}
                                      </div>
                                  </div>

                                  <div className="space-y-1">
                                      <label className="block text-right text-[8px] font-black text-gray-400 uppercase mr-2">مستوى الصعوبة</label>
                                      <select value={modalData.difficulty || 'medium'} onChange={e => setModalData({...modalData, difficulty: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-right text-[10px] font-black border-none outline-none">
                                          <option value="easy">سهل</option>
                                          <option value="medium">متوسط</option>
                                          <option value="hard">تحدي</option>
                                      </select>
                                  </div>

                                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-950 rounded-[1.5rem] border border-gray-100">
                                      <div className="flex items-center gap-3">
                                          <input type="checkbox" checked={modalData.isFeatured || false} onChange={e => setModalData({...modalData, isFeatured: e.target.checked})} className="toggle toggle-primary toggle-sm" />
                                          <span className="text-[10px] font-black text-gray-600">تثبيت في المقدمة</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                          <span className="text-[10px] font-black text-yellow-600">النجوم:</span>
                                          <input type="number" value={modalData.rewardStars || 5} onChange={e => setModalData({...modalData, rewardStars: parseInt(e.target.value)})} className="w-10 bg-white dark:bg-gray-900 text-center font-black text-yellow-600 rounded-lg py-1 border" />
                                      </div>
                                  </div>
                              </div>
                          </div>
                      )}

                  </div>

                  {/* Sticky Footer Action */}
                  <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-b-[2.5rem] mt-auto sticky bottom-0">
                      <button 
                        onClick={handleSaveContent} 
                        disabled={actionLoading || !modalData.title && modalType.includes('content')} 
                        className="w-full py-4 bg-primary text-white rounded-[1.8rem] font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
                      >
                          {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5 group-hover:scale-110 transition-transform" />}
                          <span>{modalType === 'add_lessons' ? 'نشر الدرس' : modalType === 'add_assignments' ? 'نشر الواجب' : modalType === 'add_live' ? 'جدولة البث' : 'حفظ البيانات'}</span>
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default IntermediateAdminDashboard;
