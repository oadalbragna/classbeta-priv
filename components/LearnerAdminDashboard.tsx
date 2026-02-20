
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, ArrowLeft, Layers, Plus, Trash2, Edit3, Save, X, Loader2, 
  Search, FileText, LayoutGrid, Zap, BookOpen, Monitor, 
  Code, Palette, Globe, ChevronLeft, AlertCircle, Laptop,
  Video, CheckSquare, Paperclip, Calendar, MessageCircle, Award, 
  Download, UserPlus, Settings, Briefcase, GraduationCap, PenTool, 
  Smartphone, Languages, DollarSign, List, Shield, ToggleLeft, ToggleRight,
  Terminal, Activity, Camera, Book, Mic, Music, Cpu, Database, Heart, Star, Target, Lightbulb, TrendingUp,
  FileQuestion, Link as LinkIcon, Timer, ExternalLink, Image as ImageIcon, UploadCloud, Copy, Check, PlayCircle, Megaphone,
  MoreVertical, Move, UserMinus, ShieldCheck
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface LearnerAdminDashboardProps {
  onBack: () => void;
  userData?: any;
}

const AVAILABLE_ICONS = [
  { label: 'Code', icon: Code },
  { label: 'Terminal', icon: Terminal },
  { label: 'Smartphone', icon: Smartphone },
  { label: 'Globe', icon: Globe },
  { label: 'Database', icon: Database },
  { label: 'Cpu', icon: Cpu },
  { label: 'Monitor', icon: Monitor },
  { label: 'Laptop', icon: Laptop },
  { label: 'Palette', icon: Palette },
  { label: 'PenTool', icon: PenTool },
  { label: 'Camera', icon: Camera },
  { label: 'Video', icon: Video },
  { label: 'Music', icon: Music },
  { label: 'Mic', icon: Mic },
  { label: 'Languages', icon: Languages },
  { label: 'BookOpen', icon: BookOpen },
  { label: 'Book', icon: Book },
  { label: 'MessageCircle', icon: MessageCircle },
  { label: 'Briefcase', icon: Briefcase },
  { label: 'DollarSign', icon: DollarSign },
  { label: 'TrendingUp', icon: TrendingUp },
  { label: 'Target', icon: Target },
  { label: 'Award', icon: Award },
  { label: 'Star', icon: Star },
  { label: 'Zap', icon: Zap },
  { label: 'Lightbulb', icon: Lightbulb },
  { label: 'Activity', icon: Activity },
  { label: 'Layers', icon: Layers },
  { label: 'Shield', icon: Shield },
  { label: 'LayoutGrid', icon: LayoutGrid },
];

const PROGRAMMING_LANGUAGES = [
    { id: 'javascript', name: 'JavaScript / TypeScript' },
    { id: 'python', name: 'Python' },
    { id: 'java', name: 'Java' },
    { id: 'dart', name: 'Dart / Flutter' },
    { id: 'cpp', name: 'C++' },
    { id: 'html', name: 'HTML / CSS' },
    { id: 'sql', name: 'SQL' },
    { id: 'other', name: 'Other / Text' }
];

const LearnerAdminDashboard: React.FC<LearnerAdminDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  
  const [dashboardMode, setDashboardMode] = useState<'structure' | 'settings'>('structure');

  const [activeLevel, setActiveLevel] = useState<'categories' | 'tracks' | 'courses' | 'course_details'>('categories');
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [selectedTrack, setSelectedTrack] = useState<any>(null);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);

  const [configData, setConfigData] = useState({ welcomeMessage: '', welcomeImage: '' });
  const [newsList, setNewsList] = useState<any[]>([]);
  const [sliderList, setSliderList] = useState<any[]>([]); 
  const [newNewsText, setNewNewsText] = useState('');

  const [courseTab, setCourseTab] = useState<'curriculum' | 'projects' | 'quizzes' | 'resources' | 'settings' | 'team'>('curriculum');

  const [categories, setCategories] = useState<any[]>([]);
  const [tracks, setTracks] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [courseContent, setCourseContent] = useState<any>({});
  
  const [courseTeam, setCourseTeam] = useState<any[]>([]);
  const [newTeamMember, setNewTeamMember] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [editingId, setEditingId] = useState<string | null>(null); 
  const [actionLoading, setActionLoading] = useState(false);
  const [iconSearch, setIconSearch] = useState('');

  const [resourceTab, setResourceTab] = useState<'link' | 'upload' | 'code'>('link');
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // --- Data Fetching ---
  useEffect(() => {
    setLoading(true);
    const catRef = ref(db, 'education/learner/hub'); 
    const unsubscribe = onValue(catRef, (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val())
            .map(([k, v]: any) => ({ 
                id: k, 
                ...v,
                tracksCount: v.tracks ? Object.keys(v.tracks).length : 0 
            }));
        setCategories(list);
      } else {
        setCategories([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
      if (dashboardMode === 'settings') {
          const configRef = ref(db, 'education/learner/home/config');
          get(configRef).then(snap => {
              if (snap.exists()) setConfigData(snap.val());
          });

          const newsRef = ref(db, 'education/learner/home/news');
          onValue(newsRef, snap => {
              if (snap.exists()) {
                  setNewsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
              } else {
                  setNewsList([]);
              }
          });

          const sliderRef = ref(db, 'education/learner/home/slider');
          onValue(sliderRef, snap => {
              if (snap.exists()) {
                  setSliderList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
              } else {
                  setSliderList([]);
              }
          });
      }
  }, [dashboardMode]);

  useEffect(() => {
      if (!selectedCategory) { setTracks([]); return; }
      const tracksRef = ref(db, `education/learner/hub/${selectedCategory.id}/tracks`);
      const unsub = onValue(tracksRef, (snap) => {
          if (snap.exists()) {
              const list = Object.entries(snap.val()).map(([k, v]: any) => ({ 
                  id: k, 
                  ...v,
                  coursesCount: v.subjects ? Object.keys(v.subjects).length : 0
              }));
              setTracks(list);
          } else { setTracks([]); }
      });
      return () => unsub();
  }, [selectedCategory]);

  useEffect(() => {
      if (!selectedCategory || !selectedTrack) { setCourses([]); return; }
      const coursesRef = ref(db, `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects`);
      const unsub = onValue(coursesRef, (snap) => {
          if (snap.exists()) {
              const list = Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v }));
              setCourses(list);
          } else { setCourses([]); }
      });
      return () => unsub();
  }, [selectedTrack]);

  useEffect(() => {
    if (!selectedCourse || activeLevel !== 'course_details') return;
    const path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}`;
    const unsub = onValue(ref(db, path), (snap) => {
        if(snap.exists()) {
            const val = snap.val();
            setCourseContent(val);
            if (val.team) {
                setCourseTeam(Object.entries(val.team).map(([k, v]: any) => ({ id: k, ...v })));
            } else {
                setCourseTeam([]);
            }
        }
        else setCourseContent({});
    });
    return () => unsub();
  }, [selectedCourse, activeLevel]);

  // --- Handlers ---
  const handleEditItem = (item: any, type: string) => {
      setEditingId(item.id);
      setModalType(type);
      setModalData({
          name: item.label || item.name || item.title,
          description: item.description || item.subtitle || '',
          icon: item.icon,
          code: item.code,
          image: item.image,
          link: item.link,
          linkType: item.linkType,
          buttonText: item.buttonText,
          title: item.title,
          url: item.url,
          duration: item.duration,
          ...item
      });
      setShowModal(true);
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadProgress(10);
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

    setUploadProgress(30);

    try {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        setUploadProgress(70);

        if (data.ok) {
            const result = data.result;
            let fileId = '';
            if (method === 'sendPhoto') fileId = result.photo[result.photo.length - 1].file_id;
            else if (method === 'sendVideo') fileId = result.video.file_id;
            else fileId = result.document.file_id;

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

                setModalData({
                    ...modalData,
                    url: `${window.location.origin}/media?f=${shortId}`,
                    image: `${window.location.origin}/media?f=${shortId}`,
                    type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file',
                    fileName: file.name
                });
                
                setUploadProgress(100);
            }
        } else {
            alert('فشل الرفع إلى السحابة');
            setUploadProgress(0);
        }
    } catch (e) {
        console.error(e);
        alert('خطأ في الاتصال');
        setUploadProgress(0);
    }
  };

  const handleSave = async () => {
      if (actionLoading) return;
      setActionLoading(true);
      
      try {
          const updates: any = {};

          if (modalType === 'add_category') {
             const path = editingId ? `education/learner/hub/${editingId}` : `education/learner/hub/${push(ref(db, 'education/learner/hub')).key}`;
             updates[path] = { 
                 label: modalData.name, 
                 description: modalData.description || '', 
                 icon: modalData.icon || 'Layers', 
                 ...(editingId ? {} : { createdAt: serverTimestamp() })
             };
          } 
          else if (modalType === 'add_track') {
             const path = editingId 
                ? `education/learner/hub/${selectedCategory.id}/tracks/${editingId}` 
                : `education/learner/hub/${selectedCategory.id}/tracks/${push(ref(db, `education/learner/hub/${selectedCategory.id}/tracks`)).key}`;
             updates[path] = { 
                 title: modalData.name, 
                 description: modalData.description || '', 
                 icon: modalData.icon || 'Zap', 
                 ...(editingId ? {} : { createdAt: serverTimestamp() })
             };
          } 
          else if (modalType === 'add_course') {
             const path = editingId 
                ? `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${editingId}`
                : `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${push(ref(db, `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects`)).key}`;
             updates[path] = { 
                 name: modalData.name, 
                 code: modalData.code, 
                 description: modalData.description || '', 
                 ...(editingId ? {} : { createdAt: serverTimestamp() })
             };
          } 
          else if (modalType === 'add_slide') {
             const path = editingId ? `education/learner/home/slider/${editingId}` : `education/learner/home/slider/${push(ref(db, 'education/learner/home/slider')).key}`;
             updates[path] = {
                  title: modalData.title,
                  subtitle: modalData.subtitle || '',
                  image: modalData.image, 
                  link: modalData.link,
                  linkType: modalData.linkType || 'internal',
                  buttonText: modalData.buttonText || 'تصفح الآن',
                  ...(editingId ? {} : { timestamp: serverTimestamp() })
             };
          }
          // Generic content handler
          else if (modalType.startsWith('add_content_')) {
              if (!modalData.title) {
                  alert('يرجى كتابة عنوان المحتوى');
                  setActionLoading(false);
                  return;
              }

              const pathBase = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}`;
              const contentType = modalType.replace('add_content_', ''); 
              const newItemRef = editingId ? null : push(ref(db, `${pathBase}/${contentType === 'unit' ? 'structure/units' : contentType === 'project' ? 'projects' : contentType === 'quiz' ? 'quizzes' : 'resources'}`));
              const itemId = editingId || newItemRef?.key;
              
              const itemPath = `${pathBase}/${contentType === 'unit' ? 'structure/units' : contentType === 'project' ? 'projects' : contentType === 'quiz' ? 'quizzes' : 'resources'}/${itemId}`;

              const payload: any = {
                  title: modalData.title || '',
                  description: modalData.description || '', 
                  ...(editingId ? {} : { createdAt: serverTimestamp() })
              };

              if (contentType === 'project' && modalData.url) payload.url = modalData.url;
              if (contentType === 'quiz') payload.duration = modalData.duration;
              if (contentType === 'resource') {
                 payload.url = modalData.url || '';
                 payload.type = modalData.type || 'link';
                 if (modalData.type === 'code') {
                     payload.codeContent = modalData.codeContent;
                     payload.language = modalData.language || 'javascript';
                 }
              }
              updates[itemPath] = payload;
          }

          await update(ref(db), updates);
          
          setShowModal(false);
          setModalData({});
          setEditingId(null);
          setUploadProgress(0);
      } catch (e) {
          console.error(e);
          alert('حدث خطأ أثناء الحفظ');
      } finally {
          setActionLoading(false);
      }
  };

  const handleUpdateCourseSettings = async () => {
    if (!selectedCourse) return;
    setActionLoading(true);
    try {
        const path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}`;
        await update(ref(db, path), {
            name: courseContent.name,
            description: courseContent.description || '',
            image: courseContent.image,
            settings: {
                certificate_enabled: courseContent.settings?.certificate_enabled || false
            }
        });
        alert('تم تحديث إعدادات الكورس');
    } catch(e) { console.error(e); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async (id: string, type: string) => {
      if (!confirm('حذف نهائي؟')) return;
      let path = '';
      if (type === 'category') path = `education/learner/hub/${id}`;
      else if (type === 'track') path = `education/learner/hub/${selectedCategory.id}/tracks/${id}`;
      else if (type === 'course') path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${id}`;
      else if (type === 'content_item') {
          const sub = courseTab === 'curriculum' ? 'structure/units' : courseTab;
          path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}/${sub}/${id}`;
      }

      try { await remove(ref(db, path)); } catch (e) { console.error(e); }
  };

  const handleDeleteSlide = async (id: string) => {
      if (!confirm('حذف الشريحة؟')) return;
      try {
          await remove(ref(db, `education/learner/home/slider/${id}`));
      } catch (e) { console.error(e); }
  };

  const handleInternalBack = () => {
      if (activeLevel === 'course_details') { setActiveLevel('courses'); setSelectedCourse(null); }
      else if (activeLevel === 'courses') { setActiveLevel('tracks'); setSelectedTrack(null); }
      else if (activeLevel === 'tracks') { setActiveLevel('categories'); setSelectedCategory(null); }
      else if (dashboardMode === 'settings') { setDashboardMode('structure'); } 
      else onBack();
  };

  const Breadcrumbs = () => (
      <div className="flex items-center gap-1.5 text-[9px] font-bold text-gray-400 mb-3 bg-gray-50 dark:bg-gray-800 p-1.5 rounded-lg w-fit border border-gray-100 dark:border-gray-700">
          <span className={activeLevel === 'categories' ? 'text-primary' : ''}>المجالات</span>
          {selectedCategory && <><ChevronLeft className="w-2.5 h-2.5" /><span>{selectedCategory.label}</span></>}
          {selectedTrack && <><ChevronLeft className="w-2.5 h-2.5" /><span>{selectedTrack.title}</span></>}
          {selectedCourse && <><ChevronLeft className="w-2.5 h-2.5" /><span className="text-primary">{selectedCourse.name}</span></>}
      </div>
  );

  const filteredIcons = AVAILABLE_ICONS.filter(i => 
    i.label.toLowerCase().includes(iconSearch.toLowerCase())
  );

  const CourseDetailView = () => (
      <div className="animate-slide-up space-y-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
             {[
                 { id: 'curriculum', label: 'المحتوى', icon: Layers },
                 { id: 'projects', label: 'المشاريع', icon: Briefcase },
                 { id: 'quizzes', label: 'الاختبارات', icon: FileQuestion },
                 { id: 'resources', label: 'المرفقات', icon: Paperclip },
                 { id: 'settings', label: 'الخصائص', icon: Settings },
                 { id: 'team', label: 'الفريق', icon: UserPlus },
             ].map(tab => (
                 <button 
                    key={tab.id} 
                    onClick={() => setCourseTab(tab.id as any)}
                    className={`min-w-fit px-3 py-1.5 rounded-lg text-[9px] font-bold flex items-center gap-1.5 border transition-all ${courseTab === tab.id ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700'}`}
                 >
                     <tab.icon className="w-3 h-3" />
                     {tab.label}
                 </button>
             ))}
          </div>

          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm min-h-[350px]">
              {courseTab === 'settings' && (
                  <div className="space-y-3">
                      <h3 className="font-bold text-xs dark:text-white mb-3">إعدادات الكورس</h3>
                      <div>
                          <label className="block text-[9px] font-bold text-gray-400 mb-1">اسم الكورس</label>
                          <input type="text" value={courseContent.name || ''} onChange={e => setCourseContent({...courseContent, name: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-bold border-none outline-none" />
                      </div>
                      <div>
                          <label className="block text-[9px] font-bold text-gray-400 mb-1">الوصف المختصر</label>
                          <textarea value={courseContent.description || ''} onChange={e => setCourseContent({...courseContent, description: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-bold border-none outline-none h-20 resize-none" />
                      </div>
                      <div>
                          <label className="block text-[9px] font-bold text-gray-400 mb-1">رابط صورة الغلاف</label>
                          <input type="text" value={courseContent.image || ''} onChange={e => setCourseContent({...courseContent, image: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-mono text-left border-none outline-none" />
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg">
                          <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300">تفعيل الشهادة عند الإكمال</span>
                          <input type="checkbox" checked={courseContent.settings?.certificate_enabled || false} onChange={e => setCourseContent({...courseContent, settings: { ...courseContent.settings, certificate_enabled: e.target.checked }})} className="toggle toggle-primary toggle-xs" />
                      </div>
                      <button onClick={handleUpdateCourseSettings} disabled={actionLoading} className="w-full py-2.5 bg-primary text-white rounded-lg font-bold text-[10px] shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1.5">
                          {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          حفظ التعديلات
                      </button>
                  </div>
              )}

              {/* Other tabs logic restoring projects/quizzes/resources */}
              {courseTab === 'projects' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">المشاريع العملية</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_project'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.projects ? Object.entries(courseContent.projects).map(([pid, p]: any) => (
                            <div key={pid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h4 className="font-bold text-[10px] dark:text-white">{p.title}</h4>
                                        <p className="text-[9px] text-gray-400 mt-0.5">{p.description}</p>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: pid, ...p }, 'add_content_project')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(pid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد مشاريع</p>}
                    </div>
                </div>
              )}

              {courseTab === 'quizzes' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">الاختبارات</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_quiz'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.quizzes ? Object.entries(courseContent.quizzes).map(([qid, q]: any) => (
                            <div key={qid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h4 className="font-bold text-[10px] dark:text-white">{q.title}</h4>
                                        <p className="text-[9px] text-gray-400 mt-0.5">{q.duration} دقيقة</p>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: qid, ...q }, 'add_content_quiz')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(qid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد اختبارات</p>}
                    </div>
                </div>
              )}

              {courseTab === 'resources' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">المرفقات والمصادر</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_resource'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.resources ? Object.entries(courseContent.resources).map(([rid, r]: any) => (
                            <div key={rid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h4 className="font-bold text-[10px] dark:text-white">{r.title}</h4>
                                        <p className="text-[9px] text-gray-400 mt-0.5 uppercase">{r.type}</p>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: rid, ...r }, 'add_content_resource')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(rid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد مرفقات</p>}
                    </div>
                </div>
              )}
              
              {courseTab === 'curriculum' && (
                  <div>
                      <div className="flex justify-between items-center mb-3">
                          <h3 className="font-bold text-xs dark:text-white">هيكلة الكورس (الوحدات)</h3>
                          <button onClick={() => { setEditingId(null); setModalType('add_content_unit'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                      <div className="space-y-2">
                          {courseContent.structure?.units ? Object.entries(courseContent.structure.units).map(([uid, u]: any) => (
                              <div key={uid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                  <div className="flex justify-between items-start">
                                      <div>
                                          <h4 className="font-bold text-[10px] dark:text-white">{u.title}</h4>
                                          <p className="text-[9px] text-gray-400 mt-0.5">{u.description}</p>
                                      </div>
                                      <div className="flex gap-1.5">
                                          <button onClick={() => handleEditItem({ id: uid, ...u }, 'add_content_unit')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                          <button onClick={() => handleDelete(uid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                      </div>
                                  </div>
                              </div>
                          )) : <p className="text-center text-[10px] text-gray-400 py-8">لم يتم إضافة وحدات تعليمية بعد</p>}
                      </div>
                  </div>
              )}
          </div>
      </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-20 relative overflow-hidden animate-fade-in" dir={dir}>
      
      <div className="bg-white dark:bg-gray-800 p-3 pt-6 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <button onClick={handleInternalBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-4 h-4 text-gray-500 dark:text-gray-300" /> : <ArrowLeft className="w-4 h-4 text-gray-500 dark:text-gray-300" />}
        </button>
        <div className="text-right">
           <h1 className="text-sm font-black text-gray-800 dark:text-white">إدارة التعليم الذاتي</h1>
           <p className="text-[8px] text-primary font-black uppercase tracking-widest">Self-Learning Admin</p>
        </div>
        <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary"><Laptop className="w-4 h-4" /></div>
      </div>

      <div className="p-4">
        {activeLevel === 'categories' && (
            <div className="flex bg-white dark:bg-gray-800 p-1 rounded-xl mb-4 shadow-sm border border-gray-100 dark:border-gray-700">
                <button onClick={() => setDashboardMode('structure')} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all ${dashboardMode === 'structure' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-400'}`}>هيكلية المسارات</button>
                <button onClick={() => setDashboardMode('settings')} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all ${dashboardMode === 'settings' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-400'}`}>إعدادات الواجهة</button>
            </div>
        )}

        {dashboardMode === 'settings' ? (
             <div className="space-y-4 animate-fade-in">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border shadow-sm">
                    <div className="flex justify-between items-center mb-3 border-b pb-2">
                        <h3 className="font-black text-gray-800 dark:text-white text-xs flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-purple-500" />
                            عارض الصور (Slider)
                        </h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_slide'); setModalData({ linkType: 'internal' }); setShowModal(true); }} className="bg-purple-600 text-white p-1.5 rounded-lg shadow active:scale-90 transition-all flex items-center gap-1 text-[9px] font-bold">
                            <Plus className="w-3 h-3" /> إضافة
                        </button>
                    </div>
                    
                    <div className="space-y-2">
                        {sliderList.map(slide => (
                            <div key={slide.id} className="bg-gray-50 dark:bg-gray-900 p-2 rounded-lg border border-gray-100 dark:border-gray-700 flex gap-2 relative group">
                                <div className="w-16 h-10 bg-gray-200 rounded overflow-hidden shrink-0">
                                    <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 text-right overflow-hidden">
                                    <h4 className="text-[10px] font-black truncate text-gray-800 dark:text-white">{slide.title}</h4>
                                    <p className="text-[8px] text-gray-400 truncate">{slide.subtitle}</p>
                                </div>
                                <div className="absolute top-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-gray-800 p-0.5 rounded shadow-sm">
                                    <button onClick={() => handleEditItem(slide, 'add_slide')} className="p-1 text-blue-500 hover:bg-blue-50 rounded"><Edit3 className="w-2.5 h-2.5" /></button>
                                    <button onClick={() => { if(confirm('حذف؟')) remove(ref(db, `education/learner/home/slider/${slide.id}`)); }} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-2.5 h-2.5" /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border shadow-sm">
                    <h3 className="font-black text-sm mb-4">شريط الأخبار</h3>
                    <div className="flex gap-2">
                        <input type="text" value={newNewsText} onChange={e => setNewNewsText(e.target.value)} placeholder="خبر جديد..." className="flex-1 p-2 border rounded-lg text-xs" />
                        <button onClick={() => { if(newNewsText) { push(ref(db, 'education/learner/home/news'), { text: newNewsText, active: true }); setNewNewsText(''); } }} className="bg-primary text-white p-2 rounded-lg text-xs">إضافة</button>
                    </div>
                </div>
             </div>
        ) : (
            <>
                <Breadcrumbs />
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-40 opacity-50">
                        <Loader2 className="w-8 h-8 animate-spin text-purple-500 mb-2" />
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">جاري التحميل...</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {activeLevel === 'categories' && (
                            <>
                                <div className="flex justify-between items-center px-1">
                                    <h3 className="font-black text-xs text-gray-800 dark:text-white">المجالات الرئيسية</h3>
                                    <button onClick={() => { setEditingId(null); setModalType('add_category'); setModalData({}); setShowModal(true); }} className="bg-purple-600 text-white p-1.5 rounded-lg shadow-sm active:scale-90 transition-all flex items-center gap-1 text-[9px] font-bold">
                                        <Plus className="w-3 h-3" /> إضافة مجال
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-2">
                                    {categories.map((cat) => (
                                        <div key={cat.id} onClick={() => { setSelectedCategory(cat); setActiveLevel('tracks'); }} className="bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:border-purple-200">
                                            <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); if(confirm('حذف؟')) remove(ref(db, `education/learner/hub/${cat.id}`)); }} className="p-1.5 text-red-300 hover:text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg"><Trash2 className="w-3 h-3" /></button>
                                                <button onClick={(e) => { e.stopPropagation(); handleEditItem(cat, 'add_category'); }} className="p-1.5 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><Edit3 className="w-3 h-3" /></button>
                                            </div>
                                            <div className="text-right flex-1 px-3">
                                                <h4 className="font-black text-gray-800 dark:text-white text-xs">{cat.label}</h4>
                                                <p className="text-[9px] text-gray-400 font-bold mt-0.5">{cat.tracksCount} مسار فرعي</p>
                                            </div>
                                            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-lg flex items-center justify-center text-purple-600">
                                                <LayoutGrid className="w-5 h-5" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                        
                        {activeLevel === 'tracks' && selectedCategory && (
                            <>
                                <div className="flex justify-between items-center px-1">
                                    <h3 className="font-black text-xs text-gray-800 dark:text-white">مسارات {selectedCategory.label}</h3>
                                    <button onClick={() => { setEditingId(null); setModalType('add_track'); setModalData({}); setShowModal(true); }} className="bg-purple-600 text-white p-1.5 rounded-lg shadow-sm active:scale-90 transition-all flex items-center gap-1 text-[9px] font-bold">
                                        <Plus className="w-3 h-3" /> إضافة مسار
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-2">
                                    {tracks.map((track) => (
                                        <div key={track.id} onClick={() => { setSelectedTrack(track); setActiveLevel('courses'); }} className="bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:border-purple-200">
                                            <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); handleDelete(track.id, 'track'); }} className="p-1.5 text-red-300 hover:text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg"><Trash2 className="w-3 h-3" /></button>
                                                <button onClick={(e) => { e.stopPropagation(); handleEditItem(track, 'add_track'); }} className="p-1.5 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><Edit3 className="w-3 h-3" /></button>
                                            </div>
                                            <div className="text-right flex-1 px-3">
                                                <h4 className="font-black text-gray-800 dark:text-white text-xs">{track.title}</h4>
                                                <p className="text-[9px] text-gray-400 font-bold mt-0.5">{track.coursesCount} كورس</p>
                                            </div>
                                            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-lg flex items-center justify-center text-purple-600">
                                                <Zap className="w-5 h-5" />
                                            </div>
                                        </div>
                                    ))}
                                    {tracks.length === 0 && <p className="text-center text-gray-400 text-[9px] py-6">لا توجد مسارات مضافة</p>}
                                </div>
                            </>
                        )}

                        {activeLevel === 'courses' && selectedTrack && (
                            <>
                                <div className="flex justify-between items-center px-1">
                                    <h3 className="font-black text-xs text-gray-800 dark:text-white">كورسات {selectedTrack.title}</h3>
                                    <button onClick={() => { setEditingId(null); setModalType('add_course'); setModalData({}); setShowModal(true); }} className="bg-purple-600 text-white p-1.5 rounded-lg shadow-sm active:scale-90 transition-all flex items-center gap-1 text-[9px] font-bold">
                                        <Plus className="w-3 h-3" /> إضافة كورس
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-2">
                                    {courses.map((course) => (
                                        <div key={course.id} onClick={() => { setSelectedCourse(course); setActiveLevel('course_details'); }} className="bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:border-purple-200">
                                            <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); handleDelete(course.id, 'course'); }} className="p-1.5 text-red-300 hover:text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg"><Trash2 className="w-3 h-3" /></button>
                                                <button onClick={(e) => { e.stopPropagation(); handleEditItem(course, 'add_course'); }} className="p-1.5 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><Edit3 className="w-3 h-3" /></button>
                                            </div>
                                            <div className="text-right flex-1 px-3">
                                                <h4 className="font-black text-gray-800 dark:text-white text-xs">{course.name}</h4>
                                                <p className="text-[9px] text-gray-400 font-bold mt-0.5">{course.code}</p>
                                            </div>
                                            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-lg flex items-center justify-center text-purple-600">
                                                <BookOpen className="w-5 h-5" />
                                            </div>
                                        </div>
                                    ))}
                                    {courses.length === 0 && <p className="text-center text-gray-400 text-[9px] py-6">لا توجد كورسات مضافة</p>}
                                </div>
                            </>
                        )}
                        
                        {activeLevel === 'course_details' && (
                             <CourseDetailView />
                        )}
                    </div>
                )}
            </>
        )}

      </div>

      {showModal && (
          <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-6 shadow-2xl animate-slide-up relative border-t-8 border-purple-500 max-h-[85vh] overflow-y-auto no-scrollbar">
                  <button onClick={() => setShowModal(false)} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 transition-colors"><X className="w-4 h-4 text-gray-400" /></button>
                  
                  <h2 className="text-lg font-black text-gray-800 dark:text-white mb-4 text-right border-b pb-3">
                    {editingId ? 'تعديل البيانات' : (modalType.startsWith('add_content') ? 'إضافة محتوى' : modalType === 'add_category' ? 'مجال جديد' : modalType === 'add_track' ? 'مسار جديد' : 'كورس جديد')}
                  </h2>

                  <div className="space-y-4">
                      {/* Icon Picker for Categories/Tracks */}
                      {(modalType === 'add_category' || modalType === 'add_track') && (
                          <div className="space-y-2">
                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">اختر أيقونة</label>
                            <div className="relative mb-2">
                                <input 
                                    type="text" 
                                    placeholder="بحث عن أيقونة..." 
                                    value={iconSearch}
                                    onChange={(e) => setIconSearch(e.target.value)}
                                    className="w-full p-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-right text-xs border-none outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-6 gap-2 h-32 overflow-y-auto no-scrollbar p-1">
                                {AVAILABLE_ICONS.filter(i => i.label.toLowerCase().includes(iconSearch.toLowerCase())).map((item, idx) => (
                                    <button 
                                        key={idx} 
                                        onClick={() => setModalData({...modalData, icon: item.label})}
                                        className={`flex items-center justify-center p-2 rounded-lg border transition-all ${modalData.icon === item.label ? 'bg-purple-600 text-white border-purple-600' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 border-transparent hover:border-gray-200'}`}
                                        title={item.label}
                                    >
                                        <item.icon className="w-5 h-5" />
                                    </button>
                                ))}
                            </div>
                          </div>
                      )}

                      {modalType.startsWith('add_content') ? (
                          <div>
                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">عنوان المحتوى</label>
                            <input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="العنوان..." />
                            
                            <div className="mt-2">
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">الوصف (اختياري)</label>
                                <textarea 
                                    value={modalData.description} 
                                    onChange={e => setModalData({...modalData, description: e.target.value})} 
                                    className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-[10px] font-bold border outline-none focus:border-purple-500 h-20 resize-none" 
                                    placeholder="وصف إضافي..." 
                                />
                            </div>
                            
                            {modalType === 'add_content_project' && (
                                <div className="mt-2">
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">رابط المشروع</label>
                                    <input type="text" value={modalData.url} onChange={e => setModalData({...modalData, url: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left text-xs font-mono border outline-none focus:border-purple-500" placeholder="https://..." />
                                </div>
                            )}

                            {modalType === 'add_content_quiz' && (
                                <div className="mt-2">
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">المدة (دقائق)</label>
                                    <input type="number" value={modalData.duration} onChange={e => setModalData({...modalData, duration: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-center text-xs font-bold border outline-none focus:border-purple-500" placeholder="0" />
                                </div>
                            )}

                          </div>
                      ) : modalType !== 'add_slide' && (
                          <div>
                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">الاسم / العنوان</label>
                            <input type="text" value={modalData.name} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="اكتب الاسم هنا..." />
                          </div>
                      )}

                      {modalType === 'add_content_resource' && (
                            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border dark:border-gray-700">
                                <div className="flex gap-2 mb-3 bg-white dark:bg-gray-900 p-1 rounded-lg">
                                    <button onClick={() => setResourceTab('link')} className={`flex-1 py-1.5 rounded text-[9px] font-bold ${resourceTab === 'link' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>رابط</button>
                                    <button onClick={() => setResourceTab('upload')} className={`flex-1 py-1.5 rounded text-[9px] font-bold ${resourceTab === 'upload' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>رفع ملف</button>
                                    <button onClick={() => setResourceTab('code')} className={`flex-1 py-1.5 rounded text-[9px] font-bold ${resourceTab === 'code' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>كود</button>
                                </div>

                                {resourceTab === 'link' && (
                                <div>
                                        <label className="block text-right text-[9px] font-black text-gray-400 mb-1">الرابط</label>
                                        <input type="text" onChange={e => setModalData({...modalData, url: e.target.value, type: 'link'})} className="w-full p-2 bg-white dark:bg-gray-900 rounded-lg text-left font-mono text-[10px] border outline-none" placeholder="https://..." />
                                </div>
                                )}

                                {resourceTab === 'upload' && (
                                    <div className="space-y-3">
                                        <label className="w-full h-24 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 bg-white dark:bg-gray-900 relative">
                                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*,application/pdf" onChange={handleFileUpload} />
                                        <UploadCloud className="w-6 h-6 text-purple-500 mb-1" />
                                        <span className="text-[9px] font-bold text-gray-500">اضغط لرفع ملف</span>
                                        {uploadProgress > 0 && <div className="absolute bottom-0 left-0 h-1 bg-green-500 transition-all" style={{ width: `${uploadProgress}%` }}></div>}
                                        </label>
                                        {modalData.url && <div className="flex items-center gap-2 bg-green-50 p-2 rounded-lg text-green-700 text-[9px] font-bold"><Check className="w-3 h-3" /> تم الرفع: {modalData.fileName}</div>}
                                    </div>
                                )}

                                {resourceTab === 'code' && (
                                    <div className="space-y-2">
                                        <div>
                                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1">اللغة</label>
                                            <select onChange={e => setModalData({...modalData, language: e.target.value, type: 'code'})} className="w-full p-2 bg-white dark:bg-gray-900 rounded-lg text-[10px] font-bold border outline-none">
                                                {PROGRAMMING_LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1">الكود</label>
                                            <textarea onChange={e => setModalData({...modalData, codeContent: e.target.value, type: 'code'})} className="w-full p-2 bg-gray-900 text-green-400 font-mono text-[10px] rounded-lg h-32 resize-none outline-none border border-gray-700" placeholder="// Write your code here..." />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                      <button onClick={handleSave} disabled={actionLoading} className="w-full py-3 bg-purple-600 text-white rounded-xl font-black shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 text-xs">
                          {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          <span>{editingId ? 'تحديث' : 'حفظ'}</span>
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default LearnerAdminDashboard;
