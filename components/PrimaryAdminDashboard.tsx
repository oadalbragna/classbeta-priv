
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, Layers, BookOpen, Plus, Trash2, Edit3, Save, X, Loader2, 
  Search, Filter, FileText, Calendar, Megaphone, MoreVertical, 
  ChevronDown, ChevronUp, ChevronLeft, GraduationCap, School, Users, ArrowLeft, 
  Clock, PlayCircle, Radio, Target, Info, CheckCircle2, ShieldAlert,
  Settings, LayoutGrid, PenTool, Library, Monitor, Calculator, Send, 
  AlertCircle, Sparkles, Wand2, Star, Smile, Frown, Book, Palette, 
  Gamepad2, UserPlus, ListChecks, Award, Download, Trophy, Crown, ShieldCheck, 
  UserCog, UserCheck, Briefcase, Logic, Lock, Image as ImageIcon, Link as LinkIcon, Code, UploadCloud, File, Video,
  Lightbulb, Paperclip, Check, Mic, MessageSquare, Eye
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import CreateQuizPage from './CreateQuizPage';
import LiveStreamDashboard from './LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';

interface PrimaryAdminDashboardProps {
  onBack: () => void;
  userData?: any;
}

type AdminMode = 'selection' | 'supervisor' | 'teacher';

const PrimaryAdminDashboard: React.FC<PrimaryAdminDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const currentUid = userData?.user_id || auth.currentUser?.uid;
  const isGlobalAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  
  // صلاحية المعلم الحالية
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const supervisedHubs = userData?.tetcher?.tetcher_selects || [];

  // Navigation State
  const [adminMode, setAdminMode] = useState<AdminMode>('selection');
  const [activeTab, setActiveTab] = useState<'content' | 'assignments' | 'students'>('content');
  const [subTab, setSubTab] = useState<string>('lessons');
  
  // Data State
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [levels, setLevels] = useState<any[]>([]);
  const [dataList, setDataList] = useState<any[]>([]);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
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

  // 1. جلب قائمة الفصول المشرف عليها آنياً عند الدخول
  useEffect(() => {
    setLoading(true);
    const levelsRef = ref(db, 'sch/levels');
    
    const unsubscribe = onValue(levelsRef, (snap) => {
      if (snap.exists()) {
        let list = Object.entries(snap.val())
          .filter(([_, v]: any) => String(v.level) === '1') 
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
      
      const path = `sch/subjects/${selectedClassId}/${modalData.subjectId}/${subTab}`;
      const unsubscribe = onValue(ref(db, path), (snap) => {
          setDataList(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
      });

      return () => unsubscribe();
  }, [selectedClassId, modalData.subjectId, subTab, activeTab]);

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
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'cover' | 'video' | 'attachment') => {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploadingState(type);
      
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
              
              // Safe check for file_id existence
              if (method === 'sendPhoto' && Array.isArray(result.photo) && result.photo.length > 0) {
                  fileId = result.photo[result.photo.length - 1].file_id;
              } else if (method === 'sendVideo' && result.video) {
                  fileId = result.video.file_id;
              } else if (result.document) {
                  fileId = result.document.file_id;
              } else if (result.audio) {
                  fileId = result.audio.file_id;
              }

              // Fallback to document if specific type failed but document exists
              if (!fileId && result.document) {
                  fileId = result.document.file_id;
              }

              if (fileId) {
                  // Get Direct Path
                  const fileInfoRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
                  const fileInfo = await fileInfoRes.json();

                  if (fileInfo.ok) {
                       const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
                       const directUrl = `https://api.telegram.org/file/bot${botToken}/${fileInfo.result.file_path}`;
                       
                       // Save Metadata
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
                           setTempAttachment(prev => ({ 
                               ...prev, 
                               url: finalUrl, 
                               name: file.name, 
                               type: file.type.includes('pdf') ? 'pdf' : file.type.includes('image') ? 'image' : 'file' 
                           }));
                       }
                  }
              } else {
                  console.error("Telegram did not return a valid file structure", result);
                  alert('فشل استخراج ملف من الخادم');
              }
          } else {
              console.error("Telegram API Error:", data);
              alert('فشل الرفع: ' + (data.description || 'Unknown error'));
          }
      } catch (err) {
          console.error(err);
          alert('خطأ في الاتصال');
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
      const subjectId = modalData.subjectId;
      
      if (modalType === 'add_primary_subject' && (isGlobalAdmin || teacherRole === 'admin')) {
          const newSubRef = push(ref(db, `sch/subjects/${hubId}`));
          await set(newSubRef, { name: modalData.name, code: modalData.code || '', createdAt: serverTimestamp(), authorUid: currentUid });
          setShowModal(false);
          setActionLoading(false);
          return;
      }

      const path = `sch/subjects/${hubId}/${subjectId}/${subTab}`;
      const payload = { 
          ...modalData, 
          authorUid: currentUid, 
          // Keep creation time if editing, else new timestamp
          createdAt: modalData.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(), 
          author: userData?.display_name || 'مشرف المادة',
          // Ensure Publish Date is handled
          publishAt: modalData.publishAt ? new Date(modalData.publishAt).getTime() : serverTimestamp()
      };
      
      if (modalData.id) {
          // Update existing
          await update(ref(db, `${path}/${modalData.id}`), payload);
      } else {
          // Create new
          await push(ref(db, path), payload);
      }
      
      setShowModal(false);
      setModalData({});
      setActionLoading(false);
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

  const handleDeleteContent = async (itemId: string) => {
      if(teacherRole === 'viewer' || !confirm('حذف نهائي؟')) return;
      const path = `sch/subjects/${selectedClassId}/${modalData.subjectId}/${subTab}/${itemId}`;
      await remove(ref(db, path));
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
                <p className="text-xs font-bold text-gray-400">عذراً، لا تملك صلاحية الإشراف على أي فصول في المرحلة الابتدائية حالياً.</p>
            </div>
        )}
    </div>
  );

  const ModeSelectionView = () => (
    <div className="p-6 space-y-6 animate-fade-in flex flex-col justify-center min-h-[80vh]">
        <div className="text-center mb-10">
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">إدارة المرحلة الابتدائية</h2>
            <p className="text-sm text-gray-400 font-bold">يرجى اختيار مسار الإدارة للمتابعة</p>
        </div>
        <div className="grid grid-cols-1 gap-4">
            {isGlobalAdmin && (
                <button onClick={() => setAdminMode('supervisor')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-primary/10 hover:border-primary shadow-sm hover:shadow-xl transition-all text-right overflow-hidden">
                    <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Crown className="w-32 h-32" /></div>
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform"><ShieldCheck className="w-8 h-8" /></div>
                        <div>
                            <h3 className="text-xl font-black text-gray-800 dark:text-white">الإشراف والتحكم الكامل</h3>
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
                                <button onClick={() => { setModalType('add_primary_subject'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-2.5 rounded-xl active:scale-90 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>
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
                                </button>
                                {(isGlobalAdmin || teacherRole === 'admin') && (
                                    <button onClick={() => { if(confirm('حذف المادة؟')) remove(ref(db, `sch/subjects/${selectedClassId}/${sub.id}`)); }} className="absolute top-2 left-2 p-1.5 text-red-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Trash2 className="w-3.5 h-3.5" /></button>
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
                  { id: 'live', label: 'البث المباشر', icon: Radio },
                  { id: 'suggestions', label: 'اقتراحات إضافية', icon: Lightbulb }
                ].map(tab => (
                    <button key={tab.id} onClick={() => setSubTab(tab.id)} className={`min-w-fit px-5 py-3 rounded-[1.5rem] text-[11px] font-black flex items-center gap-2.5 transition-all shadow-sm ${subTab === tab.id ? 'bg-primary text-white scale-105' : 'bg-white dark:bg-gray-800 text-gray-400 border'}`}>
                        <tab.icon className="w-4 h-4" /> {tab.label}
                    </button>
                ))}
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[450px]">
              <div className="flex justify-between items-center mb-8">
                 <div className="text-right">
                    <h4 className="font-black text-xs dark:text-white capitalize">قائمة {subTab === 'suggestions' ? 'الاقتراحات' : subTab}</h4>
                    <p className="text-[9px] text-gray-400 font-bold">المحتوى المنشور حالياً</p>
                 </div>
                 {teacherRole !== 'viewer' && (
                     <button onClick={() => { 
                         if(subTab === 'exams') {
                            setEditingQuizData(null);
                            setIsCreatingQuiz(true);
                         } else { 
                            setModalType(`add_${subTab}`); 
                            setModalData({...modalData, title: '', videoUrl: '', attachments: [], id: null}); 
                            setShowModal(true); 
                         }
                     }} className="bg-primary text-white p-2.5 rounded-xl active:scale-95 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>
                 )}
              </div>

              {loading ? <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
                  <div className="space-y-3">
                      {dataList.map(item => (
                        <div key={item.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-3xl flex justify-between items-center border border-transparent hover:border-primary/20 transition-all group">
                            <div className="text-right">
                                <h5 className="font-black text-xs dark:text-white">{item.title || item.name}</h5>
                                <div className="flex items-center justify-end gap-1.5 mt-1">
                                    {subTab === 'assignments' && <span className="text-[8px] text-orange-500 font-bold bg-orange-50 dark:bg-orange-900/20 px-2 py-0.5 rounded">تسليم: {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'مفتوح'}</span>}
                                    {subTab === 'live' && <span className="text-[8px] text-red-500 font-bold bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded flex items-center gap-1"><Video className="w-2.5 h-2.5" /> بث</span>}
                                    <span className="text-[8px] text-gray-400 font-bold">بواسطة: {item.author || 'المشرف'}</span>
                                </div>
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {teacherRole !== 'viewer' && (item.authorUid === currentUid || teacherRole === 'admin' || isGlobalAdmin) ? (
                                    <>
                                        <button onClick={() => {
                                            if (subTab === 'exams') {
                                                setEditingQuizData(item);
                                                setIsCreatingQuiz(true);
                                            } else {
                                                setModalData({ ...modalData, ...item });
                                                setModalType(`add_${subTab}`);
                                                setShowModal(true);
                                            }
                                        }} className="p-2 text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl transition-colors"><Edit3 className="w-4 h-4" /></button>
                                        <button onClick={() => handleDeleteContent(item.id)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                                    </>
                                ) : (
                                    <div className="p-2 text-gray-300" title="لا تملك صلاحية التعديل"><Lock className="w-4 h-4" /></div>
                                )}
                            </div>
                        </div>
                      ))}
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

  if (isCreatingQuiz) return <CreateQuizPage onBack={() => { setIsCreatingQuiz(false); setEditingQuizData(null); }} userData={userData} additionalMetadata={{ hubId: selectedClassId, subjectId: modalData.subjectId }} quizData={editingQuizData} />;
  if (isManagingSchedule) return <ScheduleManagerPage onBack={() => setIsManagingSchedule(false)} hubId={selectedClassId} context="school" />;
  if (isStreaming) return <LiveStreamDashboard onBack={() => setIsStreaming(null)} streamData={isStreaming} hubId={selectedClassId} userData={userData} />;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-hidden animate-fade-in" dir={dir}>
      
      {/* Dynamic Navigation Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-10 sticky top-0 z-[45] shadow-sm border-b flex items-center justify-between transition-all">
        <button onClick={selectedClassId ? () => { setSelectedClassId(''); setAdminMode('selection'); } : onBack} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-primary hover:text-white transition-all">
          <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
          <h1 className="text-lg font-black text-gray-800 dark:text-white">إدارة المرحلة الابتدائية</h1>
          <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">
              {adminMode === 'supervisor' ? 'الإشراف والتحكم' : 'لوحة المعلم الممارس'}
          </p>
        </div>
        <div className="w-12 h-12 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner border border-primary/5">
          <School className="w-7 h-7" />
        </div>
      </div>

      <div className="p-4">
        {/* Class Selection Dropdown for Supervisors */}
        {(isGlobalAdmin || supervisedHubs.length > 1) && selectedClassId && !modalData.subjectId && (
            <div className="mb-4 bg-white dark:bg-gray-800 p-3 rounded-2xl border shadow-sm animate-slide-down">
                <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-[9px] font-black text-gray-400 uppercase">تبديل الفصل الدراسي</span>
                    <Layers className="w-3.5 h-3.5 text-primary" />
                </div>
                <select 
                    value={selectedClassId} 
                    onChange={(e) => setSelectedClassId(e.target.value)} 
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-black dark:text-white border-none outline-none focus:ring-1 focus:ring-primary/20 transition-all"
                >
                    {levels.map(lvl => <option key={lvl.id} value={lvl.id}>{lvl.nm_ar}</option>)}
                </select>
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
                {adminMode !== 'selection' && !selectedClassId && <ClassPickerView />}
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
                      
                      {modalType === 'add_primary_subject' && (
                          <div className="space-y-5">
                              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl text-right border border-blue-100 dark:border-blue-900/30">
                                  <p className="text-xs font-black text-blue-700 dark:text-blue-300">إضافة مادة جديدة للصف: {levels.find(l=>l.id===selectedClassId)?.nm_ar}</p>
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">اسم المادة</label>
                                  <input type="text" onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="مثلاً: التربية الإسلامية" />
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">كود المادة (اختياري)</label>
                                  <input type="text" onChange={e => setModalData({...modalData, code: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="ISL-1" />
                              </div>
                          </div>
                      )}

                      {modalType === 'add_suggestions' && (
                          <div className="space-y-5">
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">عنوان الاقتراح</label>
                                  <input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="عنوان الاقتراح..." />
                              </div>

                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">التفاصيل / المحتوى</label>
                                  <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-2 border-transparent focus:border-primary/50 outline-none h-32 resize-none transition-all" placeholder="اكتب تفاصيل الاقتراح هنا..." />
                              </div>

                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">رابط إضافي (اختياري)</label>
                                  <div className="relative">
                                      <input type="text" value={modalData.url} onChange={e => setModalData({...modalData, url: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary/50 outline-none pl-10 transition-all" placeholder="https://..." />
                                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                  </div>
                              </div>
                          </div>
                      )}

                      {modalType === 'add_lessons' && (
                          <div className="space-y-6">
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">بيانات الدرس</label>
                                  <input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none mb-3" placeholder="عنوان الدرس الرئيسي..." />
                                  <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-2 border-transparent focus:border-primary/50 outline-none h-24 resize-none" placeholder="نبذة مختصرة عن محتوى الدرس..." />
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                  {/* Video Upload Card */}
                                  <div onClick={() => videoInputRef.current?.click()} className="bg-gray-50 dark:bg-gray-950 p-5 rounded-[2rem] border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group relative overflow-hidden h-32">
                                      <input type="file" ref={videoInputRef} className="hidden" accept="video/*" onChange={(e) => handleFileUpload(e, 'video')} />
                                      {uploadingState === 'video' ? <Loader2 className="w-8 h-8 text-primary animate-spin" /> : modalData.videoUrl ? <div className="bg-green-500 rounded-full p-2"><Check className="w-6 h-6 text-white" /></div> : <Video className="w-8 h-8 text-gray-400 group-hover:text-primary transition-colors" />}
                                      <span className="text-[9px] font-black text-gray-400 mt-2 uppercase">{modalData.videoUrl ? 'تم رفع الفيديو' : 'رفع فيديو'}</span>
                                  </div>

                                  {/* Cover Image Card */}
                                  <div onClick={() => fileInputRef.current?.click()} className="bg-gray-50 dark:bg-gray-950 p-5 rounded-[2rem] border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group relative overflow-hidden h-32">
                                      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'cover')} />
                                      {uploadingState === 'cover' ? <Loader2 className="w-8 h-8 text-primary animate-spin" /> : modalData.image ? <img src={modalData.image} className="w-full h-full absolute inset-0 object-cover opacity-60" /> : <ImageIcon className="w-8 h-8 text-gray-400 group-hover:text-primary transition-colors" />}
                                      <span className="text-[9px] font-black text-gray-400 mt-2 z-10 uppercase">{modalData.image ? 'تم اختيار الغلاف' : 'صورة الغلاف'}</span>
                                  </div>
                              </div>

                              <div className="bg-gray-50 dark:bg-gray-950 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800">
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-3 uppercase flex items-center justify-end gap-2">
                                      المرفقات والمصادر
                                      <Paperclip className="w-3 h-3" />
                                  </label>
                                  
                                  {/* Tabs for Attachments */}
                                  <div className="flex bg-white dark:bg-gray-900 p-1 rounded-xl mb-4 shadow-sm">
                                      {['file', 'link', 'code'].map(t => (
                                          <button 
                                            key={t} 
                                            onClick={() => setAttachmentTab(t as any)} 
                                            className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all ${attachmentTab === t ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                                          >
                                              {t === 'file' ? 'ملف' : t === 'link' ? 'رابط' : 'كود'}
                                          </button>
                                      ))}
                                  </div>
                                  
                                  <div className="flex gap-2 mb-3">
                                      {attachmentTab === 'file' && (
                                          <button onClick={() => attachmentInputRef.current?.click()} className="flex-1 py-3 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl flex items-center justify-center text-gray-400 hover:border-primary hover:text-primary transition-all bg-white dark:bg-gray-900">
                                              <input type="file" ref={attachmentInputRef} className="hidden" onChange={(e) => handleFileUpload(e, 'attachment')} />
                                              {uploadingState === 'attachment' ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                                              <span className="text-[9px] font-bold mr-2">{tempAttachment.url ? 'تم الرفع' : 'اختر ملف'}</span>
                                          </button>
                                      )}
                                      {attachmentTab === 'link' && <input type="text" value={tempAttachment.url} onChange={e => setTempAttachment({...tempAttachment, url: e.target.value})} placeholder="https://..." className="flex-1 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-left text-xs outline-none focus:border-primary" />}
                                      {attachmentTab === 'code' && <textarea value={tempAttachment.code} onChange={e => setTempAttachment({...tempAttachment, code: e.target.value})} placeholder="الصق الكود هنا..." className="flex-1 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-left text-xs font-mono h-20 resize-none outline-none focus:border-primary" />}
                                      
                                      <button onClick={addAttachment} disabled={!tempAttachment.url && !tempAttachment.code} className="bg-gray-900 dark:bg-gray-700 text-white p-3 rounded-xl disabled:opacity-50 shadow-lg active:scale-95 transition-all"><Plus className="w-5 h-5" /></button>
                                  </div>

                                  <div className="space-y-2">
                                      {modalData.attachments?.map((att: any, idx: number) => (
                                          <div key={idx} className="flex justify-between items-center bg-white dark:bg-gray-900 p-2.5 rounded-xl border border-gray-100 dark:border-gray-700">
                                              <span className="text-[9px] font-bold truncate max-w-[150px] text-gray-600 dark:text-gray-300">{att.name}</span>
                                              <button onClick={() => removeAttachment(idx)} className="text-red-400 hover:bg-red-50 rounded-lg p-1 transition-colors"><X className="w-3.5 h-3.5" /></button>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                              
                              <div className="bg-orange-50 dark:bg-orange-900/10 p-4 rounded-[2rem] border border-orange-100 dark:border-orange-800/30 flex items-center justify-between">
                                  <div>
                                      <span className="block text-[10px] font-black text-orange-600 dark:text-orange-400">تاريخ النشر (الجدولة)</span>
                                      <p className="text-[8px] text-gray-400 font-bold mt-0.5">اتركه فارغاً للنشر فوراً</p>
                                  </div>
                                  <input type="datetime-local" onChange={e => setModalData({...modalData, publishAt: e.target.value})} className="bg-transparent text-[10px] font-bold text-gray-600 dark:text-gray-300 outline-none border-none" />
                              </div>
                          </div>
                      )}

                      {/* --- Assignment Form --- */}
                      {modalType === 'add_assignments' && (
                          <div className="space-y-6">
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">عنوان الواجب</label>
                                  <input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none" placeholder="عنوان الواجب..." />
                              </div>

                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">تفاصيل / تعليمات</label>
                                  <textarea value={modalData.description} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-2 border-transparent focus:border-primary/50 outline-none h-24 resize-none" placeholder="تعليمات الواجب..." />
                              </div>

                              <div className="flex gap-3">
                                  <div className="flex-1">
                                      <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">تاريخ التسليم</label>
                                      <input type="datetime-local" value={modalData.dueDate} onChange={e => setModalData({...modalData, dueDate: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-[10px] font-bold border-2 border-transparent focus:border-primary/50 outline-none" />
                                  </div>
                                  <div className="w-24">
                                      <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">الدرجة</label>
                                      <input type="number" value={modalData.points} onChange={e => setModalData({...modalData, points: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none" placeholder="10" />
                                  </div>
                              </div>
                              
                              {/* Reuse attachment logic for worksheet/files */}
                              <div className="bg-gray-50 dark:bg-gray-950 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-800">
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-3 uppercase flex items-center justify-end gap-2">
                                      إرفاق ملفات (اختياري)
                                      <Paperclip className="w-3 h-3" />
                                  </label>
                                  
                                  {/* Tabs for Attachments */}
                                  <div className="flex bg-white dark:bg-gray-900 p-1 rounded-xl mb-4 shadow-sm">
                                      {['file', 'link'].map(t => (
                                          <button 
                                            key={t} 
                                            onClick={() => setAttachmentTab(t as any)} 
                                            className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all ${attachmentTab === t ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                                          >
                                              {t === 'file' ? 'ملف' : 'رابط'}
                                          </button>
                                      ))}
                                  </div>
                                  
                                  <div className="flex gap-2 mb-3">
                                      {attachmentTab === 'file' && (
                                          <button onClick={() => attachmentInputRef.current?.click()} className="flex-1 py-3 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl flex items-center justify-center text-gray-400 hover:border-primary hover:text-primary transition-all bg-white dark:bg-gray-900">
                                              <input type="file" ref={attachmentInputRef} className="hidden" onChange={(e) => handleFileUpload(e, 'attachment')} />
                                              {uploadingState === 'attachment' ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                                              <span className="text-[9px] font-bold mr-2">{tempAttachment.url ? 'تم الرفع' : 'اختر ملف'}</span>
                                          </button>
                                      )}
                                      {attachmentTab === 'link' && <input type="text" value={tempAttachment.url} onChange={e => setTempAttachment({...tempAttachment, url: e.target.value})} placeholder="https://..." className="flex-1 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-left text-xs outline-none focus:border-primary" />}
                                      
                                      <button onClick={addAttachment} disabled={!tempAttachment.url} className="bg-gray-900 dark:bg-gray-700 text-white p-3 rounded-xl disabled:opacity-50 shadow-lg active:scale-95 transition-all"><Plus className="w-5 h-5" /></button>
                                  </div>

                                  <div className="space-y-2">
                                      {modalData.attachments?.map((att: any, idx: number) => (
                                          <div key={idx} className="flex justify-between items-center bg-white dark:bg-gray-900 p-2.5 rounded-xl border border-gray-100 dark:border-gray-700">
                                              <span className="text-[9px] font-bold truncate max-w-[150px] text-gray-600 dark:text-gray-300">{att.name}</span>
                                              <button onClick={() => removeAttachment(idx)} className="text-red-400 hover:bg-red-50 rounded-lg p-1 transition-colors"><X className="w-3.5 h-3.5" /></button>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          </div>
                      )}

                      {/* --- Live Stream Form --- */}
                      {modalType === 'add_live' && (
                          <div className="space-y-6">
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">عنوان البث المباشر</label>
                                  <input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none" placeholder="عنوان المحاضرة..." />
                              </div>

                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">رابط البث (Google Meet / Zoom)</label>
                                  <div className="relative">
                                    <input type="text" value={modalData.streamLink} onChange={e => setModalData({...modalData, streamLink: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary/50 outline-none pl-10" placeholder="https://..." />
                                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                  </div>
                              </div>

                              <div className="bg-red-50 dark:bg-red-900/10 p-5 rounded-[2rem] border border-red-100 dark:border-red-800/30 space-y-4">
                                  <div className="flex items-center justify-between">
                                      <div>
                                          <span className="block text-[10px] font-black text-red-600 dark:text-red-400 uppercase">وقت البث</span>
                                          <p className="text-[8px] text-gray-400 font-bold">سيتم إشعار الطلاب قبل الموعد</p>
                                      </div>
                                      <input type="datetime-local" value={modalData.streamDate} onChange={e => setModalData({...modalData, streamDate: e.target.value})} className="bg-white dark:bg-gray-900 p-2 rounded-xl text-[10px] font-bold outline-none border border-red-200" />
                                  </div>
                                  
                                  <div className="h-px bg-red-200 dark:bg-red-800/50 w-full"></div>

                                  <div className="grid grid-cols-2 gap-3">
                                      <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-3 rounded-xl shadow-sm">
                                          <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300">سماح بالصوت</span>
                                          <input type="checkbox" checked={modalData.allowVoice} onChange={e => setModalData({...modalData, allowVoice: e.target.checked})} className="toggle toggle-error toggle-xs" />
                                      </div>
                                      <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-3 rounded-xl shadow-sm">
                                          <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300">سماح بالدردشة</span>
                                          <input type="checkbox" checked={modalData.allowChat} onChange={e => setModalData({...modalData, allowChat: e.target.checked})} className="toggle toggle-error toggle-xs" />
                                      </div>
                                  </div>

                                  <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-3 rounded-xl shadow-sm border border-transparent hover:border-red-200 transition-colors">
                                      <div>
                                          <span className="block text-[9px] font-bold text-gray-700 dark:text-gray-200">بث خاص</span>
                                          <p className="text-[8px] text-gray-400">يتطلب رمز دخول</p>
                                      </div>
                                      <input type="checkbox" checked={modalData.isPrivate} onChange={e => setModalData({...modalData, isPrivate: e.target.checked})} className="toggle toggle-error toggle-sm" />
                                  </div>
                                  
                                  {modalData.isPrivate && (
                                      <input type="text" placeholder="كلمة المرور (Passcode)" value={modalData.passcode} onChange={e => setModalData({...modalData, passcode: e.target.value})} className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-center font-mono text-xs font-bold border border-red-200 outline-none focus:ring-1 focus:ring-red-500" />
                                  )}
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

export default PrimaryAdminDashboard;
