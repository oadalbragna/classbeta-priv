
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
  MoreVertical, Move, UserMinus, ShieldCheck, Signal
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

const getIcon = (iconName: string | undefined) => {
    const icon = AVAILABLE_ICONS.find(i => i.label === iconName);
    return icon ? icon.icon : Layers;
};

const LearnerAdminDashboard: React.FC<LearnerAdminDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  
  const [dashboardMode, setDashboardMode] = useState<'structure' | 'settings'>('structure');

  const [activeLevel, setActiveLevel] = useState<'categories' | 'tracks' | 'courses' | 'course_details'>('categories');
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [selectedTrack, setSelectedTrack] = useState<any>(null);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [selectedUnit, setSelectedUnit] = useState<any>(null);

  const [configData, setConfigData] = useState({ welcomeMessage: '', welcomeImage: '' });
  const [newsList, setNewsList] = useState<any[]>([]);
  const [sliderList, setSliderList] = useState<any[]>([]); 
  const [newNewsText, setNewNewsText] = useState('');

  const [courseTab, setCourseTab] = useState<'curriculum' | 'projects' | 'quizzes' | 'resources' | 'settings' | 'team' | 'schedule' | 'lectures' | 'documents' | 'summaries'>('curriculum');

  const [categories, setCategories] = useState<any[]>([]);
  const [tracks, setTracks] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [courseContent, setCourseContent] = useState<any>({});
  
  const [courseTeam, setCourseTeam] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [editingId, setEditingId] = useState<string | null>(null); 
  const [actionLoading, setActionLoading] = useState(false);
  const [iconSearch, setIconSearch] = useState('');

  const [resourceTab, setResourceTab] = useState<'link' | 'upload' | 'code'>('link');
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

    get(ref(db, 'users/profiles')).then(snap => {
        if (snap.exists()) {
            setAllUsers(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
        }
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
  const handleMoveItem = async (id: string, type: string, direction: 'up' | 'down') => {
      let list: any[] = [];
      let pathBase = '';
      
      if (type === 'category') {
          list = [...categories].sort((a, b) => (a.order || 0) - (b.order || 0));
          pathBase = 'education/learner/hub';
      } else if (type === 'track') {
          list = [...tracks].sort((a, b) => (a.order || 0) - (b.order || 0));
          pathBase = `education/learner/hub/${selectedCategory.id}/tracks`;
      } else if (type === 'course') {
          list = [...courses].sort((a, b) => (a.order || 0) - (b.order || 0));
          pathBase = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects`;
      }

      const index = list.findIndex(item => item.id === id);
      if (index === -1) return;
      
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= list.length) return;

      const item1 = list[index];
      const item2 = list[newIndex];

      const updates: any = {};
      updates[`${pathBase}/${item1.id}/order`] = newIndex;
      updates[`${pathBase}/${item2.id}/order`] = index;

      await update(ref(db), updates);
  };

  const handleMoveSubItem = async (id: string, contentType: 'unit' | 'lesson', direction: 'up' | 'down') => {
      if (!selectedCourse) return;
      const pathBase = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}/structure/units`;
      
      let list: any[] = [];
      let updatePath = '';

      if (contentType === 'unit') {
          list = Object.entries(courseContent.structure?.units || {}).map(([k, v]: any) => ({ id: k, ...v })).sort((a, b) => (a.order || 0) - (b.order || 0));
          updatePath = pathBase;
      } else if (contentType === 'lesson' && selectedUnit) {
          list = Object.entries(selectedUnit.lessons || {}).map(([k, v]: any) => ({ id: k, ...v })).sort((a, b) => (a.order || 0) - (b.order || 0));
          updatePath = `${pathBase}/${selectedUnit.id}/lessons`;
      }

      const index = list.findIndex(item => item.id === id);
      if (index === -1) return;
      
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= list.length) return;

      const item1 = list[index];
      const item2 = list[newIndex];

      const updates: any = {};
      updates[`${updatePath}/${item1.id}/order`] = newIndex;
      updates[`${updatePath}/${item2.id}/order`] = index;

      await update(ref(db), updates);
  };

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
          visibility: item.visibility || 'public',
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
                 visibility: modalData.visibility || 'public',
                 ...(editingId ? {} : { createdAt: serverTimestamp(), order: categories.length })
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
                 visibility: modalData.visibility || 'public',
                 ...(editingId ? {} : { createdAt: serverTimestamp(), order: tracks.length })
             };
          } 
          else if (modalType === 'add_course') {
             const path = editingId 
                ? `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${editingId}`
                : `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${push(ref(db, `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects`)).key}`;
             updates[path] = { 
                 name: modalData.name || 'كورس جديد', 
                 code: modalData.code || 'LEARN', 
                 description: modalData.description || '', 
                 difficulty: modalData.difficulty || 'beginner',
                 status: modalData.status || 'draft',
                 ...(editingId ? {} : { createdAt: serverTimestamp(), order: courses.length })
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
              
              let collectionName = 'resources';
              if (contentType === 'unit') collectionName = 'structure/units';
              else if (contentType === 'lesson') collectionName = `structure/units/${selectedUnit.id}/lessons`;
              else if (contentType === 'project') collectionName = 'projects';
              else if (contentType === 'quiz') collectionName = 'quizzes';
              else if (contentType === 'schedule') collectionName = 'schedule';
              else if (contentType === 'lecture') collectionName = 'lectures';
              else if (contentType === 'document') collectionName = 'documents';
              else if (contentType === 'summary') collectionName = 'summaries';
              else collectionName = 'resources';

              const newItemRef = editingId ? null : push(ref(db, `${pathBase}/${collectionName}`));
              const itemId = editingId || newItemRef?.key;
              
              const itemPath = `${pathBase}/${collectionName}/${itemId}`;

              const payload: any = {
                  title: modalData.title || '',
                  description: modalData.description || '', 
                  ...(editingId ? {} : { createdAt: serverTimestamp() })
              };

              if (contentType === 'project' && modalData.url) payload.url = modalData.url;
              if (contentType === 'quiz') payload.duration = modalData.duration;
              if (contentType === 'schedule' || contentType === 'lecture' || contentType === 'document' || contentType === 'summary' || contentType === 'lesson') {
                  payload.url = modalData.url || '';
                  payload.duration = modalData.duration || 0;
                  payload.type = contentType; 
              }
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
            image: courseContent.image || '',
            difficulty: courseContent.difficulty || 'beginner',
            estimated_duration: courseContent.estimated_duration || '',
            status: courseContent.status || 'draft',
            settings: {
                certificate_enabled: courseContent.settings?.certificate_enabled || false,
                is_featured: courseContent.settings?.is_featured || false
            }
        });
        alert('تم تحديث إعدادات الكورس');
    } catch(e) { console.error(e); }
    finally { setActionLoading(false); }
  };

  const handleAddTeamMember = async (teacher: any) => {
      if (!selectedCourse || !teacher) return;
      const path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}/team/${teacher.id}`;
      await set(ref(db, path), {
          name: teacher.display_name,
          role: 'instructor',
          avatar: teacher.user_photo || ''
      });
  };

  const handleRemoveTeamMember = async (memberId: string) => {
      if (!selectedCourse) return;
      const path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}/team/${memberId}`;
      await remove(ref(db, path));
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

  const handleInternalBack = () => {
      if (selectedUnit) { setSelectedUnit(null); }
      else if (activeLevel === 'course_details') { setActiveLevel('courses'); setSelectedCourse(null); }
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
                 { id: 'curriculum', label: 'الوحدات', icon: Layers },
                 { id: 'lectures', label: 'المحاضرات', icon: Video },
                 { id: 'documents', label: 'المستندات', icon: FileText },
                 { id: 'summaries', label: 'الملخصات', icon: FileText },
                 { id: 'projects', label: 'المشاريع', icon: Briefcase },
                 { id: 'quizzes', label: 'الاختبارات', icon: FileQuestion },
                 { id: 'resources', label: 'المصادر', icon: Paperclip },
                 { id: 'team', label: 'المعلمون', icon: UserPlus },
                 { id: 'settings', label: 'الإعدادات', icon: Settings },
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
                  <div className="space-y-4">
                      <h3 className="font-bold text-xs dark:text-white mb-3">إعدادات الكورس المتقدمة</h3>
                      <div className="grid grid-cols-2 gap-3">
                          <div>
                              <label className="block text-[9px] font-bold text-gray-400 mb-1">اسم الكورس</label>
                              <input type="text" value={courseContent.name || ''} onChange={e => setCourseContent({...courseContent, name: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-bold border-none outline-none" />
                          </div>
                          <div>
                              <label className="block text-[9px] font-bold text-gray-400 mb-1">كود الكورس</label>
                              <input type="text" value={courseContent.code || ''} readOnly className="w-full p-2.5 bg-gray-100 dark:bg-gray-800 rounded-lg text-[10px] font-bold border-none outline-none opacity-60" />
                          </div>
                      </div>
                      
                      <div>
                          <label className="block text-[9px] font-bold text-gray-400 mb-1">الوصف المختصر</label>
                          <textarea value={courseContent.description || ''} onChange={e => setCourseContent({...courseContent, description: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-bold border-none outline-none h-20 resize-none" />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                          <div>
                              <label className="block text-[9px] font-bold text-gray-400 mb-1">المستوى</label>
                              <select value={courseContent.difficulty || 'beginner'} onChange={e => setCourseContent({...courseContent, difficulty: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-bold border-none outline-none">
                                  <option value="beginner">مبتدئ</option>
                                  <option value="intermediate">متوسط</option>
                                  <option value="advanced">متقدم</option>
                              </select>
                          </div>
                          <div>
                              <label className="block text-[9px] font-bold text-gray-400 mb-1">الحالة</label>
                              <select value={courseContent.status || 'draft'} onChange={e => setCourseContent({...courseContent, status: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg text-[10px] font-bold border-none outline-none">
                                  <option value="draft">مسودة (مخفي)</option>
                                  <option value="published">منشور (ظاهر)</option>
                                  <option value="archived">مؤرشف</option>
                              </select>
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                          <div className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg">
                              <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300">تفعيل الشهادة</span>
                              <input type="checkbox" checked={courseContent.settings?.certificate_enabled || false} onChange={e => setCourseContent({...courseContent, settings: { ...courseContent.settings, certificate_enabled: e.target.checked }})} className="toggle toggle-primary toggle-xs" />
                          </div>
                          <div className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg">
                              <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300">كورس مميز</span>
                              <input type="checkbox" checked={courseContent.settings?.is_featured || false} onChange={e => setCourseContent({...courseContent, settings: { ...courseContent.settings, is_featured: e.target.checked }})} className="toggle toggle-yellow toggle-xs" />
                          </div>
                      </div>

                      <button onClick={handleUpdateCourseSettings} disabled={actionLoading} className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold text-xs shadow-sm active:scale-95 transition-all flex items-center justify-center gap-2">
                          {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          حفظ كافة الإعدادات
                      </button>
                  </div>
              )}

              {courseTab === 'team' && (
                  <div className="space-y-4">
                      <div className="flex justify-between items-center border-b pb-3">
                          <h3 className="font-bold text-xs dark:text-white">فريق تدريس الكورس</h3>
                          <div className="relative">
                              <select 
                                onChange={(e) => {
                                    const teacher = allUsers.find(u => u.id === e.target.value);
                                    if(teacher) handleAddTeamMember(teacher);
                                }}
                                className="bg-primary/10 text-primary p-1.5 rounded-lg text-[9px] font-bold outline-none border-none"
                              >
                                  <option value="">+ إضافة معلم</option>
                                  {allUsers.filter(u => !courseTeam.find(m => m.id === u.id)).map(u => (
                                      <option key={u.id} value={u.id}>{u.display_name}</option>
                                  ))}
                              </select>
                          </div>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                          {courseTeam.map(member => (
                              <div key={member.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-900 rounded-xl">
                                  <div className="flex items-center gap-3">
                                      <img src={member.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.id}`} className="w-8 h-8 rounded-lg object-cover" alt="" />
                                      <div className="text-right">
                                          <p className="text-[10px] font-black text-gray-800 dark:text-white">{member.name}</p>
                                          <p className="text-[8px] text-gray-400 font-bold">محاضر معتمد</p>
                                      </div>
                                  </div>
                                  <button onClick={() => handleRemoveTeamMember(member.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                                      <UserMinus className="w-4 h-4" />
                                  </button>
                              </div>
                          ))}
                          {courseTeam.length === 0 && <p className="text-center text-[10px] text-gray-400 py-10">لم يتم تعيين فريق عمل لهذا الكورس</p>}
                      </div>
                  </div>
              )}

              {courseTab === 'schedule' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">جدول الكورس</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_schedule'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.schedule ? Object.entries(courseContent.schedule).map(([sid, s]: any) => (
                            <div key={sid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white dark:bg-gray-800 rounded-lg text-purple-500 border border-gray-100 dark:border-gray-700">
                                            <Calendar className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-[10px] dark:text-white">{s.title}</h4>
                                            {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="text-[9px] text-blue-500 hover:underline flex items-center gap-1 mt-0.5"><ExternalLink className="w-2.5 h-2.5" /> عرض الجدول</a>}
                                        </div>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: sid, ...s }, 'add_content_schedule')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(sid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا يوجد جدول مضاف</p>}
                    </div>
                </div>
              )}

              {courseTab === 'lectures' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">المحاضرات (فيديو)</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_lecture'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.lectures ? Object.entries(courseContent.lectures).map(([lid, l]: any) => (
                            <div key={lid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white dark:bg-gray-800 rounded-lg text-red-500 border border-gray-100 dark:border-gray-700">
                                            <Video className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-[10px] dark:text-white">{l.title}</h4>
                                            <p className="text-[9px] text-gray-400 mt-0.5">{l.description}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: lid, ...l }, 'add_content_lecture')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(lid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد محاضرات</p>}
                    </div>
                </div>
              )}

              {courseTab === 'documents' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">المستندات</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_document'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.documents ? Object.entries(courseContent.documents).map(([did, d]: any) => (
                            <div key={did} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white dark:bg-gray-800 rounded-lg text-blue-500 border border-gray-100 dark:border-gray-700">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-[10px] dark:text-white">{d.title}</h4>
                                            <p className="text-[9px] text-gray-400 mt-0.5">مستند</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: did, ...d }, 'add_content_document')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(did, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد مستندات</p>}
                    </div>
                </div>
              )}

              {courseTab === 'summaries' && (
                <div>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-xs dark:text-white">الملخصات</h3>
                        <button onClick={() => { setEditingId(null); setModalType('add_content_summary'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="space-y-2">
                        {courseContent.summaries ? Object.entries(courseContent.summaries).map(([sid, s]: any) => (
                            <div key={sid} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white dark:bg-gray-800 rounded-lg text-yellow-500 border border-gray-100 dark:border-gray-700">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-[10px] dark:text-white">{s.title}</h4>
                                            <p className="text-[9px] text-gray-400 mt-0.5">ملخص</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleEditItem({ id: sid, ...s }, 'add_content_summary')} className="text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(sid, 'content_item')} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            </div>
                        )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد ملخصات</p>}
                    </div>
                </div>
              )}

              {courseTab === 'curriculum' && (
                  <div>
                      {!selectedUnit ? (
                          <>
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="font-bold text-xs dark:text-white">الوحدات التعليمية</h3>
                                <button onClick={() => { setEditingId(null); setModalType('add_content_unit'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg shadow-sm"><Plus className="w-3.5 h-3.5" /></button>
                            </div>
                            <div className="space-y-2">
                                {courseContent.structure?.units ? Object.entries(courseContent.structure.units).map(([uid, u]: any) => ({id: uid, ...u})).sort((a,b) => (a.order||0) - (b.order||0)).map((u: any) => (
                                    <div key={u.id} onClick={() => setSelectedUnit(u)} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800 flex items-center justify-between cursor-pointer hover:border-primary/30 transition-all group">
                                        <div className="text-right">
                                            <h4 className="font-bold text-[10px] dark:text-white">{u.title}</h4>
                                            <p className="text-[8px] text-gray-400 mt-0.5">{Object.keys(u.lessons || {}).length} دروس</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <div className="flex gap-1">
                                                    <button onClick={(e) => { e.stopPropagation(); handleEditItem(u, 'add_content_unit'); }} className="p-1 text-blue-400"><Edit3 className="w-3.5 h-3.5" /></button>
                                                    <button onClick={(e) => { e.stopPropagation(); handleDelete(u.id, 'content_item'); }} className="p-1 text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                                                </div>
                                                <div className="flex gap-1 justify-center border-t pt-1">
                                                    <button onClick={(e) => { e.stopPropagation(); handleMoveSubItem(u.id, 'unit', 'up'); }} className="p-0.5 text-gray-400 hover:text-primary"><ArrowRight className="w-2.5 h-2.5 rotate-[-90deg]" /></button>
                                                    <button onClick={(e) => { e.stopPropagation(); handleMoveSubItem(u.id, 'unit', 'down'); }} className="p-0.5 text-gray-400 hover:text-primary"><ArrowRight className="w-2.5 h-2.5 rotate-[90deg]" /></button>
                                                </div>
                                            </div>
                                            <ChevronLeft className="w-4 h-4 text-gray-300" />
                                        </div>
                                    </div>
                                )) : <p className="text-center text-[10px] text-gray-400 py-8">لم يتم إضافة وحدات بعد</p>}
                            </div>
                          </>
                      ) : (
                          <div className="animate-fade-in">
                              <div className="flex justify-between items-center mb-4 border-b pb-2">
                                  <button onClick={() => setSelectedUnit(null)} className="p-1 bg-gray-100 dark:bg-gray-700 rounded-lg"><ArrowRight className="w-3.5 h-3.5 rotate-180" /></button>
                                  <h3 className="font-bold text-[10px] text-primary truncate max-w-[150px]">{selectedUnit.title}</h3>
                                  <button onClick={() => { setEditingId(null); setModalType('add_content_lesson'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-1.5 rounded-lg"><Plus className="w-3 h-3" /></button>
                              </div>
                              <div className="space-y-2">
                                  {selectedUnit.lessons ? Object.entries(selectedUnit.lessons).map(([lid, l]: any) => ({id: lid, ...l})).sort((a,b) => (a.order||0) - (b.order||0)).map((l: any) => (
                                      <div key={l.id} className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-gray-100 dark:border-gray-800 flex items-center justify-between group">
                                          <div className="flex items-center gap-3">
                                              <div className="w-8 h-8 bg-white dark:bg-gray-800 rounded-lg flex items-center justify-center text-primary border border-gray-100 dark:border-gray-700 shadow-sm"><PlayCircle className="w-4 h-4" /></div>
                                              <div className="text-right">
                                                  <h4 className="font-bold text-[9px] dark:text-white">{l.title}</h4>
                                                  <p className="text-[7px] text-gray-400">{l.duration || '0'} دقيقة</p>
                                              </div>
                                          </div>
                                          <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                              <div className="flex gap-1">
                                                  <button onClick={() => handleEditItem(l, 'add_content_lesson')} className="p-1 text-blue-400"><Edit3 className="w-3 h-3" /></button>
                                                  <button onClick={() => {
                                                      if(confirm('حذف الدرس؟')) {
                                                          const path = `education/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${selectedCourse.id}/structure/units/${selectedUnit.id}/lessons/${l.id}`;
                                                          remove(ref(db, path));
                                                      }
                                                  }} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                                              </div>
                                              <div className="flex gap-1 justify-center border-t pt-1">
                                                  <button onClick={() => handleMoveSubItem(l.id, 'lesson', 'up')} className="p-0.5 text-gray-400 hover:text-primary"><ArrowRight className="w-2.5 h-2.5 rotate-[-90deg]" /></button>
                                                  <button onClick={() => handleMoveSubItem(l.id, 'lesson', 'down')} className="p-0.5 text-gray-400 hover:text-primary"><ArrowRight className="w-2.5 h-2.5 rotate-[90deg]" /></button>
                                              </div>
                                          </div>
                                      </div>
                                  )) : <p className="text-center text-[10px] text-gray-400 py-8">لا توجد دروس في هذه الوحدة</p>}
                              </div>
                          </div>
                      )}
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
                    <h3 className="font-black text-sm mb-4">الرسالة الترحيبية</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1">نص الترحيب</label>
                            <textarea value={configData.welcomeMessage} onChange={e => setConfigData({...configData, welcomeMessage: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-xl text-xs font-bold border-none outline-none h-20 resize-none" placeholder="اكتب رسالة ترحيبية تظهر للمستخدمين..." />
                        </div>
                        <div>
                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1">رابط الصورة الترحيبية</label>
                            <input type="text" value={configData.welcomeImage} onChange={e => setConfigData({...configData, welcomeImage: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 rounded-xl text-[10px] font-mono border-none outline-none" placeholder="رابط الصورة (اختياري)..." />
                        </div>
                        <button onClick={() => { update(ref(db, 'education/learner/home/config'), configData); alert('تم الحفظ'); }} className="w-full py-2 bg-purple-600 text-white rounded-xl text-xs font-black shadow-sm active:scale-95 transition-all">حفظ الإعدادات العامة</button>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border shadow-sm">
                    <h3 className="font-black text-sm mb-4">شريط الأخبار</h3>
                    <div className="flex gap-2 mb-4">
                        <input type="text" value={newNewsText} onChange={e => setNewNewsText(e.target.value)} placeholder="خبر جديد..." className="flex-1 p-2 bg-gray-50 dark:bg-gray-900 border-none rounded-lg text-xs outline-none" />
                        <button onClick={() => { if(newNewsText) { push(ref(db, 'education/learner/home/news'), { text: newNewsText, active: true }); setNewNewsText(''); } }} className="bg-primary text-white p-2 px-4 rounded-lg text-xs font-bold shadow-sm">إضافة</button>
                    </div>
                    <div className="space-y-2">
                        {newsList.map(item => (
                            <div key={item.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900 rounded-lg group">
                                <button onClick={() => remove(ref(db, `education/learner/home/news/${item.id}`))} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-3.5 h-3.5" /></button>
                                <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 text-right flex-1 truncate">{item.text}</span>
                            </div>
                        ))}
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
                                <div className="grid grid-cols-1 gap-3">
                                    {categories.sort((a,b) => (a.order||0) - (b.order||0)).map((cat) => {
                                        const CatIcon = getIcon(cat.icon);
                                        return (
                                            <div key={cat.id} onClick={() => { setSelectedCategory(cat); setActiveLevel('tracks'); }} className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:shadow-xl hover:border-purple-500/30 transition-all active:scale-[0.98]">
                                                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                                    <div className="flex gap-1">
                                                        <button onClick={(e) => { e.stopPropagation(); if(confirm('حذف؟')) remove(ref(db, `education/learner/hub/${cat.id}`)); }} className="p-2 text-red-400 hover:bg-red-50 rounded-2xl"><Trash2 className="w-4 h-4" /></button>
                                                        <button onClick={(e) => { e.stopPropagation(); handleEditItem(cat, 'add_category'); }} className="p-2 text-blue-400 hover:bg-blue-50 rounded-2xl"><Edit3 className="w-4 h-4" /></button>
                                                    </div>
                                                    <div className="flex gap-1 justify-center border-t pt-1">
                                                        <button onClick={(e) => { e.stopPropagation(); handleMoveItem(cat.id, 'category', 'up'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[-90deg]" /></button>
                                                        <button onClick={(e) => { e.stopPropagation(); handleMoveItem(cat.id, 'category', 'down'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[90deg]" /></button>
                                                    </div>
                                                </div>
                                                <div className="text-right flex-1 px-4">
                                                    <h4 className="font-black text-gray-800 dark:text-white text-sm">{cat.label}</h4>
                                                    <p className="text-[10px] text-gray-400 font-bold mt-1 line-clamp-1">{cat.description || 'إدارة المسارات التعليمية'}</p>
                                                    <div className="flex justify-end mt-2">
                                                        <span className="text-[8px] bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full font-black">{cat.tracksCount} مسار</span>
                                                    </div>
                                                </div>
                                                <div className="w-14 h-14 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-2xl flex items-center justify-center text-purple-600 shadow-inner">
                                                    <CatIcon className="w-7 h-7" />
                                                </div>
                                            </div>
                                        );
                                    })}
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
                                <div className="grid grid-cols-1 gap-3">
                                    {tracks.sort((a,b) => (a.order||0) - (b.order||0)).map((track) => {
                                        const TrackIcon = getIcon(track.icon);
                                        return (
                                            <div key={track.id} onClick={() => { setSelectedTrack(track); setActiveLevel('courses'); }} className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:shadow-xl hover:border-purple-500/30 transition-all active:scale-[0.98]">
                                                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                                    <div className="flex gap-1">
                                                        <button onClick={(e) => { e.stopPropagation(); handleDelete(track.id, 'track'); }} className="p-2 text-red-400 hover:bg-red-50 rounded-2xl"><Trash2 className="w-4 h-4" /></button>
                                                        <button onClick={(e) => { e.stopPropagation(); handleEditItem(track, 'add_track'); }} className="p-2 text-blue-400 hover:bg-blue-50 rounded-2xl"><Edit3 className="w-4 h-4" /></button>
                                                    </div>
                                                    <div className="flex gap-1 justify-center border-t pt-1">
                                                        <button onClick={(e) => { e.stopPropagation(); handleMoveItem(track.id, 'track', 'up'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[-90deg]" /></button>
                                                        <button onClick={(e) => { e.stopPropagation(); handleMoveItem(track.id, 'track', 'down'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[90deg]" /></button>
                                                    </div>
                                                </div>
                                                <div className="text-right flex-1 px-4">
                                                    <h4 className="font-black text-gray-800 dark:text-white text-sm">{track.title}</h4>
                                                    <p className="text-[10px] text-gray-400 font-bold mt-1 line-clamp-1">{track.description || 'مسار تعليمي متكامل'}</p>
                                                    <div className="flex justify-end mt-2">
                                                        <span className="text-[8px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-black">{track.coursesCount} كورس</span>
                                                    </div>
                                                </div>
                                                <div className="w-14 h-14 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner">
                                                    <TrackIcon className="w-7 h-7" />
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {tracks.length === 0 && <p className="text-center text-gray-400 text-[9px] py-12">لا توجد مسارات مضافة بعد</p>}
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
                                <div className="grid grid-cols-1 gap-3">
                                    {courses.sort((a,b) => (a.order||0) - (b.order||0)).map((course) => (
                                        <div key={course.id} onClick={() => { setSelectedCourse(course); setActiveLevel('course_details'); }} className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:shadow-xl hover:border-purple-500/30 transition-all active:scale-[0.98]">
                                            <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                                <div className="flex gap-1">
                                                    <button onClick={(e) => { e.stopPropagation(); handleDelete(course.id, 'course'); }} className="p-2 text-red-400 hover:bg-red-50 rounded-2xl"><Trash2 className="w-4 h-4" /></button>
                                                    <button onClick={(e) => { e.stopPropagation(); handleEditItem(course, 'add_course'); }} className="p-2 text-blue-400 hover:bg-blue-50 rounded-2xl"><Edit3 className="w-4 h-4" /></button>
                                                </div>
                                                <div className="flex gap-1 justify-center border-t pt-1">
                                                    <button onClick={(e) => { e.stopPropagation(); handleMoveItem(course.id, 'course', 'up'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[-90deg]" /></button>
                                                    <button onClick={(e) => { e.stopPropagation(); handleMoveItem(course.id, 'course', 'down'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[90deg]" /></button>
                                                </div>
                                            </div>
                                            <div className="text-right flex-1 px-4">
                                                <div className="flex justify-end gap-2 mb-1">
                                                    {course.status === 'published' ? <span className="text-[7px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded font-black">منشور</span> : <span className="text-[7px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded font-black">مسودة</span>}
                                                    <span className="text-[7px] bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">{course.code || 'LEARN'}</span>
                                                </div>
                                                <h4 className="font-black text-gray-800 dark:text-white text-sm">{course.name}</h4>
                                                <div className="flex justify-end gap-3 mt-2 text-[8px] font-bold text-gray-400">
                                                    <span className="flex items-center gap-1"><Layers className="w-2.5 h-2.5" /> {Object.keys(course.structure?.units || {}).length} وحدات</span>
                                                    <span className="flex items-center gap-1 uppercase"><Signal className="w-2.5 h-2.5" /> {course.difficulty || 'beginner'}</span>
                                                </div>
                                            </div>
                                            <div className="w-14 h-14 bg-gray-100 dark:bg-gray-900 rounded-2xl flex items-center justify-center text-purple-600 shadow-inner overflow-hidden">
                                                {course.image ? <img src={course.image} className="w-full h-full object-cover" alt="" /> : <BookOpen className="w-7 h-7" />}
                                            </div>
                                        </div>
                                    ))}
                                    {courses.length === 0 && <p className="text-center text-gray-400 text-[9px] py-12">لا توجد كورسات مضافة بعد</p>}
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
                    {editingId ? 'تعديل البيانات' : (modalType.startsWith('add_content') ? 'إضافة محتوى' : modalType === 'add_category' ? 'مجال جديد' : modalType === 'add_track' ? 'مسار جديد' : modalType === 'add_course' ? 'كورس جديد' : modalType === 'add_suggestions' ? 'إضافة اقتراح' : 'بيانات جديدة')}
                  </h2>

                  <div className="space-y-4">
                      {/* Icon Picker for Categories/Tracks */}
                      {(modalType === 'add_category' || modalType === 'add_track') && (
                          <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">حالة الظهور والتحكم</label>
                                <select 
                                    value={modalData.visibility || 'public'} 
                                    onChange={e => setModalData({...modalData, visibility: e.target.value})}
                                    className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500"
                                >
                                    <option value="public">ظهور للعامة (نشط)</option>
                                    <option value="admin">للمشرفين فقط</option>
                                    <option value="disabled">إلغاء التفعيل</option>
                                    <option value="hidden">إخفاء تماماً</option>
                                    <option value="coming_soon">قريباً (قيد التطوير)</option>
                                </select>
                            </div>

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
                          </div>
                      )}

                      {modalType.startsWith('add_content') ? (
                          <div className="space-y-4">
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">عنوان المحتوى</label>
                                <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="العنوان..." />
                            </div>
                            
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">الوصف (اختياري)</label>
                                <textarea 
                                    value={modalData.description || ''} 
                                    onChange={e => setModalData({...modalData, description: e.target.value})} 
                                    className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-[10px] font-bold border outline-none focus:border-purple-500 h-20 resize-none" 
                                    placeholder="وصف إضافي..." 
                                />
                            </div>
                            
                            {modalType === 'add_content_project' && (
                                <div>
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">رابط المشروع</label>
                                    <input type="text" value={modalData.url || ''} onChange={e => setModalData({...modalData, url: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left text-xs font-mono border outline-none focus:border-purple-500" placeholder="https://..." />
                                </div>
                            )}

                            {modalType === 'add_content_quiz' && (
                                <div>
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">المدة (دقائق)</label>
                                    <input type="number" value={modalData.duration || 0} onChange={e => setModalData({...modalData, duration: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-center text-xs font-bold border outline-none focus:border-purple-500" placeholder="0" />
                                </div>
                            )}

                            {modalType === 'add_content_lesson' && (
                                <div className="space-y-3">
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">بيانات الدرس</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <input type="number" value={modalData.duration || 0} onChange={e => setModalData({...modalData, duration: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-center text-xs font-bold border outline-none focus:border-purple-500" placeholder="المدة (دقائق)" />
                                        <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border flex items-center justify-between">
                                            <span className="text-[9px] font-bold text-gray-400">تشفير</span>
                                            <input type="checkbox" checked={modalData.encrypted || false} onChange={e => setModalData({...modalData, encrypted: e.target.checked})} className="toggle toggle-primary toggle-xs" />
                                        </div>
                                    </div>
                                    <div onClick={() => setResourceTab('upload')} className="w-full h-20 bg-purple-50 dark:bg-purple-900/10 rounded-2xl border-2 border-dashed border-purple-200 flex flex-col items-center justify-center cursor-pointer hover:bg-purple-100 transition-all">
                                        <Video className="w-5 h-5 text-purple-500" />
                                        <span className="text-[9px] font-black text-purple-600 mt-1">{modalData.url ? 'تم اختيار الفيديو' : 'رفع فيديو الدرس'}</span>
                                    </div>
                                </div>
                            )}
                          </div>
                      ) : modalType === 'add_suggestions' ? (
                          <div className="space-y-4">
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">عنوان الاقتراح</label>
                                  <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="عنوان الاقتراح..." />
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">التفاصيل</label>
                                  <textarea value={modalData.description || ''} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-2 border-transparent focus:border-primary/50 outline-none h-32 resize-none transition-all" placeholder="اكتب التفاصيل هنا..." />
                              </div>
                              <div>
                                  <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase">رابط إضافي</label>
                                  <input type="text" value={modalData.url || ''} onChange={e => setModalData({...modalData, url: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary/50 outline-none transition-all" placeholder="https://..." />
                              </div>
                          </div>
                      ) : modalType === 'add_slide' ? (
                          <div className="space-y-3">
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">العنوان الرئيسي</label>
                                <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="العنوان الظاهر على الصورة..." />
                            </div>
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">العنوان الفرعي</label>
                                <input type="text" value={modalData.subtitle || ''} onChange={e => setModalData({...modalData, subtitle: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="وصف قصير..." />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">نص الزر</label>
                                    <input type="text" value={modalData.buttonText || ''} onChange={e => setModalData({...modalData, buttonText: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="ابدأ الآن" />
                                </div>
                                <div>
                                    <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">نوع الرابط</label>
                                    <select value={modalData.linkType || 'internal'} onChange={e => setModalData({...modalData, linkType: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-[10px] font-bold border outline-none">
                                        <option value="internal">داخلي</option>
                                        <option value="external">خارجي</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">الرابط / الوجهة</label>
                                <input type="text" value={modalData.link || ''} onChange={e => setModalData({...modalData, link: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left text-xs font-mono border outline-none focus:border-purple-500" placeholder="course-market أو URL" />
                            </div>
                          </div>
                      ) : modalType === 'add_course' ? (
                          <div className="space-y-4">
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">اسم الكورس</label>
                                <input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="مثلاً: أساسيات البرمجة..." />
                            </div>
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">كود الكورس (اختياري)</label>
                                <input type="text" value={modalData.code || ''} onChange={e => setModalData({...modalData, code: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-left font-mono text-xs border outline-none focus:border-purple-500" placeholder="CS-101" />
                            </div>
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">وصف الكورس</label>
                                <textarea value={modalData.description || ''} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-[10px] font-bold border outline-none focus:border-purple-500 h-24 resize-none" placeholder="نبذة عن الكورس..." />
                            </div>
                          </div>
                      ) : (
                          <div className="space-y-4">
                            <div>
                                <label className="block text-right text-[9px] font-black text-gray-400 mb-1 uppercase">الاسم / العنوان</label>
                                <input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold border outline-none focus:border-purple-500" placeholder="اكتب الاسم هنا..." />
                            </div>
                          </div>
                      )}

                      {/* Resource Upload Section */}
                      {(modalType === 'add_content_resource' || modalType === 'add_content_schedule' || modalType === 'add_content_lecture' || modalType === 'add_content_document' || modalType === 'add_content_summary' || modalType === 'add_slide' || modalType === 'add_content_lesson') && (
                            <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border dark:border-gray-700">
                                <div className="flex gap-2 mb-3 bg-white dark:bg-gray-900 p-1 rounded-lg">
                                    <button onClick={() => setResourceTab('link')} className={`flex-1 py-1.5 rounded text-[9px] font-bold ${resourceTab === 'link' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>رابط</button>
                                    <button onClick={() => setResourceTab('upload')} className={`flex-1 py-1.5 rounded text-[9px] font-bold ${resourceTab === 'upload' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>رفع ملف</button>
                                    {modalType === 'add_content_resource' && <button onClick={() => setResourceTab('code')} className={`flex-1 py-1.5 rounded text-[9px] font-bold ${resourceTab === 'code' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>كود</button>}
                                </div>

                                {resourceTab === 'link' && (
                                <div>
                                        <label className="block text-right text-[9px] font-black text-gray-400 mb-1">{modalType === 'add_slide' ? 'رابط الصورة' : 'الرابط'}</label>
                                        <input type="text" value={modalData.url || modalData.image || ''} onChange={e => setModalData({...modalData, url: e.target.value, image: e.target.value, type: 'link'})} className="w-full p-2 bg-white dark:bg-gray-900 rounded-lg text-left font-mono text-[10px] border outline-none" placeholder="https://..." />
                                </div>
                                )}

                                {resourceTab === 'upload' && (
                                    <div className="space-y-3">
                                        <label className="w-full h-24 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 bg-white dark:bg-gray-900 relative overflow-hidden">
                                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*,application/pdf" onChange={handleFileUpload} />
                                            {uploadProgress > 0 && uploadProgress < 100 ? (
                                                <div className="flex flex-col items-center animate-pulse">
                                                    <Loader2 className="w-6 h-6 text-purple-500 animate-spin mb-1" />
                                                    <span className="text-[10px] font-bold text-purple-600">{uploadProgress}%</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <UploadCloud className="w-6 h-6 text-purple-500 mb-1" />
                                                    <span className="text-[9px] font-bold text-gray-500">اضغط لرفع ملف</span>
                                                </>
                                            )}
                                            {uploadProgress > 0 && <div className="absolute bottom-0 left-0 h-1 bg-green-500 transition-all" style={{ width: `${uploadProgress}%` }}></div>}
                                        </label>
                                        {modalData.url && <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 p-2 rounded-lg text-green-700 dark:text-green-400 text-[9px] font-bold"><Check className="w-3 h-3" /> تم الرفع: {modalData.fileName || 'ملف جاهز'}</div>}
                                    </div>
                                )}

                                {resourceTab === 'code' && modalType === 'add_content_resource' && (
                                    <div className="space-y-2">
                                        <div>
                                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1">اللغة</label>
                                            <select value={modalData.language || 'javascript'} onChange={e => setModalData({...modalData, language: e.target.value, type: 'code'})} className="w-full p-2 bg-white dark:bg-gray-900 rounded-lg text-[10px] font-bold border outline-none">
                                                {PROGRAMMING_LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-right text-[9px] font-black text-gray-400 mb-1">الكود</label>
                                            <textarea value={modalData.codeContent || ''} onChange={e => setModalData({...modalData, codeContent: e.target.value, type: 'code'})} className="w-full p-2 bg-gray-900 text-green-400 font-mono text-[10px] rounded-lg h-32 resize-none outline-none border border-gray-700" placeholder="// Write your code here..." />
                                        </div>
                                    </div>
                                )}
                            </div>
                      )}

                      <button onClick={handleSave} disabled={actionLoading || (uploadProgress > 0 && uploadProgress < 100)} className="w-full py-3 bg-purple-600 text-white rounded-xl font-black shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 text-xs mt-4">
                          {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          <span>{editingId ? 'تحديث البيانات' : 'حفظ البيانات'}</span>
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default LearnerAdminDashboard;
