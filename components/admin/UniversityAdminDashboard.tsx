import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Tag as TagIcon, Music, ChevronLeft, ToggleLeft, ToggleRight, LogOut, Navigation
} from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import CreateQuizPage from '../teacher/CreateQuizPage';
import LiveStreamDashboard from '../shared/LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';
import RegistrarDashboard from './RegistrarDashboard';
import DepartmentHeadDashboard from './DepartmentHeadDashboard';
import AcademicAffairsDashboard from './AcademicAffairsDashboard';
import FinancialOfficerDashboard from './FinancialOfficerDashboard';
import DeanDashboard from './DeanDashboard';
import ViceDeanDashboard from './ViceDeanDashboard';
import { UniversityAdminRole } from '../../types';
import LocationPickerModal from './LocationPickerModal';

interface UniversityAdminDashboardProps {
  onBack: () => void;
  userData?: any;
}

type MainTab = 'general' | 'content' | 'students' | 'administration' | 'ta_manage';
type ContentSubTab = 'schedules' | 'subjects' | 'qbank' | 'assignments' | 'exams' | 'live' | 'library' | 'lessons';

const UniversityAdminDashboard: React.FC<UniversityAdminDashboardProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  
  // Navigation State
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('general');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('subjects');
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const API_KEY = 'Ja4TBd4m6fQ3CP0iYJLZ';

  const getStaticMapUrl = (lat: number, lng: number) => {
    return `https://api.maptiler.com/maps/streets-v2/static/${lng},${lat},15/600x300.png?key=${API_KEY}&attribution=false`;
  };

  if (!userData) return (
    <div className="flex flex-col items-center justify-center h-screen bg-white dark:bg-gray-950">
       <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
       <p className="text-xs font-black text-gray-400">جاري مزامنة بيانات المسؤول...</p>
    </div>
  );

  const currentRole = userData?.admin_role;

  // Role-based Conditional Dashboard Selection
  if (currentRole === UniversityAdminRole.DEAN) return <DeanDashboard userData={userData} onBack={onBack} />;
  if (currentRole === UniversityAdminRole.VICE_DEAN) return <ViceDeanDashboard userData={userData} onBack={onBack} />;
  if (currentRole === UniversityAdminRole.REGISTRAR) return <RegistrarDashboard userData={userData} onBack={onBack} />;
  if (currentRole === UniversityAdminRole.DEPARTMENT_HEAD) return <DepartmentHeadDashboard userData={userData} onBack={onBack} />;
  if (currentRole === UniversityAdminRole.ACADEMIC_AFFAIRS) return <AcademicAffairsDashboard userData={userData} onBack={onBack} />;
  if (currentRole === UniversityAdminRole.FINANCIAL_OFFICER) return <FinancialOfficerDashboard userData={userData} onBack={onBack} />;

  const currentUid = userData?.user_id || auth.currentUser?.uid;
  const isGlobalAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const supervisedHubsRaw = userData?.tetcher?.tetcher_selects || [];
  const supervisedHubs = Array.isArray(supervisedHubsRaw) ? supervisedHubsRaw : Object.values(supervisedHubsRaw);
  const assignments = userData?.tetcher?.assignments || {};

  // Data State
  const [universitiesData, setUniversitiesData] = useState<any>(null);
  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  const [contentList, setContentList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Branding States
  const [branding, setBranding] = useState({
    uniLogo: '',
    uniPrimary: '#1e293b',
    uniSecondary: '#334155',
    collegeLogo: '',
    collegeImage: '',
    collegeColor: '#2563eb'
  });

  const [uniConfig, setUniConfig] = useState<any>(null);
  const [colConfig, setCollegeConfig] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  const [actionLoading, setActionLoading] = useState(false);

  const [isCreatingQuiz, setIsCreatingQuiz] = useState(false);
  const [isStreaming, setIsStreaming] = useState<any>(null);

  const uId = userData?.tetcher?.university_data?.university_id || userData?.university_data?.university_id;

  // 1. Fetching Universities and Global Branding
  useEffect(() => {
    const uniRef = ref(db, 'edu/univ/universities_list');
    const unsubscribe = onValue(uniRef, (snap) => {
      try {
          if (snap.exists()) {
            const allUnis = snap.val();
            setUniversitiesData(allUnis);

            if (uId && allUnis[uId]) {
                const uni = allUnis[uId];
                setUniConfig(uni);
                setBranding(prev => ({
                    ...prev,
                    uniLogo: uni.branding?.logo || '',
                    uniPrimary: uni.branding?.primaryColor || '#1e293b',
                    uniSecondary: uni.branding?.secondaryColor || '#334155'
                }));

                const cId = userData?.tetcher?.university_data?.college_id || userData?.university_data?.college_id;
                if (cId && uni.colleges?.[cId]) {
                    setCollegeConfig(uni.colleges[cId]);
                }
            }
          }
      } catch (err) { console.error(err); }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [uId, userData]);

  // 2. Decode Hubs
  const decodedHubs = useMemo(() => {
    if (!universitiesData || !supervisedHubs.length || !uId) return [];
    return supervisedHubs.map((hubId: string) => {
      if (!hubId || typeof hubId !== 'string') return null;
      const parts = hubId.split('_');
      const uIdH = parts[0];
      const cIdH = parts[1];
      const dIdH = parts[2];
      const bIdH = parts[3] || "1";
      const sIdH = parts[4] || "1";

      const uni = universitiesData[uIdH];
      const col = uni?.colleges?.[cIdH];
      const dept = col?.department?.[dIdH];
      const batchData = dept?.batches?.[bIdH];

      return {
        id: hubId,
        uniName: uni?.university_name || "جامعة غير معروفة",
        colName: col?.name_college || "كلية غير معروفة",
        deptName: dept?.department_name || "قسم غير معروف",
        batchName: batchData?.batch_name || `دفعة ${bIdH}`,
        semName: `السمستر ${sIdH}`
      };
    }).filter(h => h !== null);
  }, [universitiesData, supervisedHubs, uId]);

  useEffect(() => {
    if (decodedHubs.length === 1 && !selectedHubId) {
      setSelectedHubId(decodedHubs[0].id);
    }
  }, [decodedHubs, selectedHubId]);

  // 3. Fetch Subjects and Specific Branding
  useEffect(() => {
    if (!selectedHubId) {
        setSubjectsList([]);
        return;
    }

    const parts = selectedHubId.split('_');
    if (parts.length >= 2) {
        const uIdH = parts[0];
        const cIdH = parts[1];
        const col = universitiesData?.[uIdH]?.colleges?.[cIdH];
        if (col) {
            setBranding(prev => ({
                ...prev,
                collegeLogo: col.college_logo || '',
                collegeImage: col.college_image || '',
                collegeColor: col.theme_color || '#2563eb'
            }));
        }
    }

    const unsub = onValue(ref(db, `edu/univ/subjects/${selectedHubId}`), (snap) => {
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
  }, [selectedHubId, teacherRole, assignments, isGlobalAdmin, universitiesData]);

  // 4. Fetch Content Detail
  useEffect(() => {
    if (!selectedHubId || !modalData.subjectId || activeTab !== 'content') return;
    const targetTab = contentSubTab === 'subjects' ? 'lessons' : contentSubTab;
    const unsub = onValue(ref(db, `edu/univ/subjects/${selectedHubId}/${modalData.subjectId}/${targetTab}`), (snap) => {
      setContentList(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
    });
    return () => unsub();
  }, [selectedHubId, modalData.subjectId, contentSubTab, activeTab]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'uni' | 'college_logo' | 'college_bg') => {
    const file = e.target.files?.[0];
    const botToken = localStorage.getItem('tg_bot_token') || '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
    const chatId = localStorage.getItem('tg_chat_id') || '1086351274';
    
    if (!file || !botToken || !chatId) return alert('يرجى التحقق من إعدادات الجسر');

    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.telegram.org/bot${botToken}/sendDocument`, true);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
    };

    xhr.onload = async () => {
      const data = JSON.parse(xhr.responseText);
      if (data.ok) {
        const fId = data.result.document.file_id;
        const fileInfo = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fId}`);
        const fileRes = await fileInfo.json();
        
        if (fileRes.ok) {
            const directUrl = `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`;
            const shortId = `f_${type}_${Math.random().toString(36).substring(2, 10)}`;
            
            await update(ref(db, `sys/meta_data/safe_links/${shortId}`), {
                id: shortId,
                name: `${type} Image`,
                direct_url: directUrl,
                category: 'general',
                timestamp: serverTimestamp()
            });
            
            const finalUrl = `${window.location.origin}/media?f=${shortId}`;
            const uIdFinal = uId;
            const cIdFinal = userData?.tetcher?.university_data?.college_id || userData?.university_data?.college_id;

            if (type === 'uni') {
                await update(ref(db, `edu/univ/universities_list/${uIdFinal}/branding`), { logo: finalUrl });
            } else {
                const updates: any = {};
                if (type === 'college_logo') updates.college_logo = finalUrl;
                if (type === 'college_bg') updates.college_image = finalUrl;
                await update(ref(db, `edu/univ/universities_list/${uIdFinal}/colleges/${cIdFinal}`), updates);
            }
            alert('تم التحديث بنجاح');
        }
      }
      setUploadProgress(0);
    };
    xhr.send(formData);
  };

  const handleSaveContent = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    const uIdFinal = uId;
    const cIdFinal = userData?.tetcher?.university_data?.college_id || userData?.university_data?.college_id;

    try {
      if (modalType === 'add_uni_subject') {
        const newSubRef = push(ref(db, `edu/univ/subjects/${selectedHubId}`));
        await set(newSubRef, { name: modalData.name, code: modalData.code || '', createdAt: serverTimestamp(), authorUid: currentUid });
      } else if (modalType === 'add_dept') {
        const deptId = modalData.id.trim().toLowerCase().replace(/\s+/g, '_');
        await update(ref(db, `edu/univ/universities_list/${uIdFinal}/colleges/${cIdFinal}/department/${deptId}`), {
            department_id: deptId,
            department_name: modalData.name
        });
      } else if (modalType === 'add_batch') {
        const bId = modalData.id.trim().toLowerCase().replace(/\s+/g, '_');
        await update(ref(db, `edu/univ/universities_list/${uIdFinal}/colleges/${cIdFinal}/department/${modalData.deptId}/batches/${bId}`), {
            batch_id: bId,
            batch_name: modalData.name
        });
      } else {
        const targetTab = contentSubTab === 'subjects' ? 'lessons' : contentSubTab;
        await push(ref(db, `edu/univ/subjects/${selectedHubId}/${modalData.subjectId}/${targetTab}`), { 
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
    </div>
  );

  const DashboardMainView = () => {
    const currentHub = decodedHubs.find(h => h.id === selectedHubId);
    return (
      <div className="space-y-6 animate-fade-in">
        <div 
          className="p-5 rounded-[2.2rem] shadow-lg text-right relative overflow-hidden transition-all duration-700 min-h-[140px] flex flex-col justify-end"
          style={{ 
            backgroundColor: branding.collegeColor,
            backgroundImage: branding.collegeImage ? `linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0.2)), url(${branding.collegeImage})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="relative z-10 flex justify-between items-end">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl p-2 border border-white/30 flex items-center justify-center">
               {branding.collegeLogo ? <img src={branding.collegeLogo} className="w-full h-full object-contain" alt="Logo" /> : <Building2 className="w-8 h-8 text-white opacity-50" />}
            </div>
            <div>
              <div className="flex items-center justify-end gap-2 mb-1">
                <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest text-white border border-white/10">{currentHub?.semName}</span>
                <h2 className="text-lg font-black text-white">{currentHub?.deptName}</h2>
              </div>
              <p className="text-[10px] text-white/70 font-bold">{currentHub?.uniName} • {currentHub?.colName}</p>
            </div>
          </div>
        </div>

        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm sticky top-[100px] z-30">
          <button onClick={() => setActiveTab('general')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'general' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'general' ? branding.collegeColor : 'transparent' }}><LayoutGrid className="w-4 h-4" /> الإحصائيات</button>
          <button onClick={() => setActiveTab('content')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'content' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'content' ? branding.collegeColor : 'transparent' }}><Layers className="w-4 h-4" /> المقررات</button>
          {(userData?.admin_role === UniversityAdminRole.DEAN || userData?.admin_role === UniversityAdminRole.VICE_DEAN || isGlobalAdmin) && (
            <button onClick={() => setActiveTab('administration')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'administration' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'administration' ? branding.collegeColor : 'transparent' }}><ShieldCheck className="w-4 h-4" /> الإدارة</button>
          )}
          <button onClick={() => setActiveTab('students')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'students' ? 'text-white shadow-lg' : 'text-gray-400'}`} style={{ backgroundColor: activeTab === 'students' ? branding.collegeColor : 'transparent' }}><Users className="w-4 h-4" /> الطلاب</button>
        </div>

        {activeTab === 'content' && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[400px]">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
              <div className="text-right">
                <h3 className="font-black text-sm dark:text-white">المواد الأكاديمية</h3>
                <p className="text-[10px] text-gray-400 font-bold">إدارة محتوى المسار الحالي</p>
              </div>
              <button onClick={() => { setModalType('add_uni_subject'); setModalData({}); setShowModal(true); }} className="text-white p-2.5 rounded-xl shadow-lg" style={{ backgroundColor: branding.collegeColor }}><Plus className="w-6 h-6" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {subjectsList.map(sub => (
                <button key={sub.id} onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name }); setContentSubTab('subjects'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-[2rem] border-2 border-transparent hover:shadow-md transition-all text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner" style={{ backgroundColor: `${branding.collegeColor}15`, color: branding.collegeColor }}><BookOpen className="w-6 h-6" /></div>
                  <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'administration' && (
            <div className="space-y-6 animate-fade-in pb-10">
                {/* University Identity */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-6">
                    <div className="text-right border-b pb-4"><h3 className="font-black text-sm">هوية الجامعة</h3><p className="text-[9px] text-gray-400 font-bold">تعديل الشعار والألوان العامة</p></div>
                    
                    {/* Location Feature for University */}
                    <div className="space-y-4">
                        <label className="block text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">الموقع الجغرافي للجامعة</label>
                        {uniConfig?.location && (
                            <div className="relative w-full h-32 rounded-3xl overflow-hidden border dark:border-gray-700 shadow-sm">
                                <img src={getStaticMapUrl(uniConfig.location.lat, uniConfig.location.lng)} className="w-full h-full object-cover" alt="Map" />
                                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <MapPin className="w-6 h-6 text-white drop-shadow-lg" />
                                </div>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                            <input 
                                type="number" 
                                placeholder="Latitude" 
                                defaultValue={uniConfig?.location?.lat} 
                                onBlur={async(e) => {
                                    const lat = parseFloat(e.target.value);
                                    if(!isNaN(lat)) await update(ref(db, `edu/univ/universities_list/${uId}/location`), { lat });
                                }}
                                className="p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-center font-mono text-[10px] font-black outline-none focus:ring-1 ring-primary dark:text-white"
                            />
                            <input 
                                type="number" 
                                placeholder="Longitude" 
                                defaultValue={uniConfig?.location?.lng} 
                                onBlur={async(e) => {
                                    const lng = parseFloat(e.target.value);
                                    if(!isNaN(lng)) await update(ref(db, `edu/univ/universities_list/${uId}/location`), { lng });
                                }}
                                className="p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-center font-mono text-[10px] font-black outline-none focus:ring-1 ring-primary dark:text-white"
                            />
                        </div>
                        <button 
                            onClick={() => setShowLocationPicker(true)}
                            className="w-full py-3 bg-gray-900 dark:bg-white text-white dark:text-black rounded-2xl font-black text-[10px] flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all"
                        >
                            <Navigation className="w-4 h-4" /> تحديد موقع الحرم الجامعي
                        </button>
                    </div>

                    <div className="flex gap-4 items-center pt-4 border-t dark:border-gray-700">
                        <label className="flex-1 h-24 bg-gray-50 dark:bg-gray-950 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-all">
                            {uploadProgress > 0 ? <span className="text-xs font-black text-primary">{uploadProgress}%</span> : <Plus className="w-6 h-6 text-gray-400" />}
                            <span className="text-[9px] font-black text-gray-400 mt-1">شعار الجامعة</span>
                            <input type="file" className="hidden" accept="image/*" onChange={(e) => handleLogoUpload(e, 'uni')} />
                        </label>
                        {branding.uniLogo && <div className="w-24 h-24 bg-white border rounded-3xl p-3 flex items-center justify-center shadow-sm"><img src={branding.uniLogo} className="w-full h-full object-contain" alt="Uni Logo" /></div>}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-right text-[10px] font-black text-gray-400 mb-1">اللون الأساسي</label>
                            <div className="flex gap-2 items-center bg-gray-50 dark:bg-gray-900 p-2 rounded-xl">
                                <input type="color" value={branding.uniPrimary} onChange={async (e) => { const c = e.target.value; setBranding({...branding, uniPrimary: c}); await update(ref(db, `edu/univ/universities_list/${uId}/branding`), { primaryColor: c }); }} className="w-8 h-8 rounded-full border-none cursor-pointer bg-transparent" />
                                <span className="text-[9px] font-mono">{branding.uniPrimary}</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-right text-[10px] font-black text-gray-400 mb-1">اللون الثانوي</label>
                            <div className="flex gap-2 items-center bg-gray-50 dark:bg-gray-900 p-2 rounded-xl">
                                <input type="color" value={branding.uniSecondary} onChange={async (e) => { const c = e.target.value; setBranding({...branding, uniSecondary: c}); await update(ref(db, `edu/univ/universities_list/${uId}/branding`), { secondaryColor: c }); }} className="w-8 h-8 rounded-full border-none cursor-pointer bg-transparent" />
                                <span className="text-[9px] font-mono">{branding.uniSecondary}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* College Structure */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-6">
                    <div className="text-right border-b pb-4"><h3 className="font-black text-sm">بيانات الكلية والأقسام</h3><p className="text-[10px] text-gray-400 font-bold">تعديل الاسم والهيكل الأكاديمي</p></div>
                    <input type="text" defaultValue={colConfig?.name_college} onBlur={async (e) => { const name = e.target.value; if (name && name !== colConfig?.name_college) { await update(ref(db, `edu/univ/universities_list/${uId}/colleges/${userData?.tetcher?.university_data?.college_id || userData?.university_data?.college_id}`), { name_college: name }); } }} className="w-full p-4 bg-gray-50 dark:bg-gray-900 border rounded-2xl text-right text-xs font-bold outline-none focus:border-primary" placeholder="اسم الكلية..." />
                    <div className="grid grid-cols-2 gap-4">
                        <label className="block flex-1 h-24 bg-gray-50 dark:bg-gray-950 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-primary">
                            <Plus className="w-5 h-5 text-gray-400" />
                            <span className="text-[8px] font-black text-gray-400 mt-1">شعار الكلية</span>
                            <input type="file" className="hidden" onChange={(e) => handleLogoUpload(e, 'college_logo')} />
                        </label>
                        <label className="block flex-1 h-24 bg-gray-50 dark:bg-gray-950 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-primary">
                            <Plus className="w-5 h-5 text-gray-400" />
                            <span className="text-[8px] font-black text-gray-400 mt-1">صورة المبنى</span>
                            <input type="file" className="hidden" onChange={(e) => handleLogoUpload(e, 'college_bg')} />
                        </label>
                    </div>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center px-1"><button onClick={() => { setModalType('add_dept'); setModalData({ name: '', id: '' }); setShowModal(true); }} className="p-1.5 bg-primary/10 text-primary rounded-lg transition-all"><Plus className="w-4 h-4" /></button><h4 className="text-[10px] font-black text-gray-400 uppercase">الأقسام الحالية</h4></div>
                        <div className="space-y-2">
                            {colConfig?.department && Object.values(colConfig.department).map((dept: any) => (
                                <div key={dept.department_id} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl flex justify-between items-center group">
                                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => { setModalType('add_batch'); setModalData({ deptId: dept.department_id, name: '', id: '' }); setShowModal(true); }} className="text-[8px] font-black text-primary px-2 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-sm">+ دفعة</button><button onClick={() => { if(confirm('حذف القسم؟')) remove(ref(db, `edu/univ/universities_list/${uId}/colleges/${userData?.tetcher?.university_data?.college_id || userData?.university_data?.college_id}/department/${dept.department_id}`)); }} className="p-1 text-red-400"><Trash2 className="w-3.5 h-3.5" /></button></div>
                                    <div className="text-right"><p className="text-xs font-black text-gray-700 dark:text-gray-200">{dept.department_name}</p><div className="flex flex-wrap gap-1 justify-end mt-1">{dept.batches && Object.values(dept.batches).map((b: any) => (<span key={b.batch_id} className="text-[7px] bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded-md border text-gray-400">{b.batch_name}</span>))}</div></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-y-auto no-scrollbar animate-fade-in" dir={dir}>
      <div className="p-4 pt-10 sticky top-0 z-50 shadow-sm border-b dark:border-gray-800 transition-colors duration-500 text-white" style={{ backgroundColor: branding.uniPrimary }}>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button onClick={selectedHubId ? () => setSelectedHubId(null) : onBack} className="p-2.5 bg-white/10 rounded-2xl hover:bg-white/20 transition-all shadow-sm"><ArrowRight className="w-5 h-5 rotate-180 text-white" /></button>
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); window.location.reload(); }}
              className="p-2.5 bg-white/10 text-white hover:bg-white hover:text-primary rounded-2xl transition-all shadow-sm"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          <div className="text-right"><h1 className="text-xl font-black text-white">لوحة تحكم الإدارة</h1><p className="text-[9px] text-white/60 font-black uppercase tracking-[0.2em] mt-1">{(decodedHubs && selectedHubId) ? decodedHubs.find(h => h.id === selectedHubId)?.uniName : 'التحكم الجامعي'}</p></div>
          <div className="w-12 h-12 bg-white/10 rounded-[1.5rem] flex items-center justify-center shadow-inner border border-white/5 p-2">{branding.uniLogo ? <img src={branding.uniLogo} className="w-full h-full object-contain" alt="Uni Logo" /> : <GraduationCap className="w-7 h-7 text-white" />}</div>
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 opacity-50"><Loader2 className="w-12 h-12 animate-spin text-primary mb-4" /><p className="text-xs font-black text-gray-500 uppercase tracking-widest text-center">جاري مزامنة بيانات المسارات...</p></div>
        ) : (
          <>
            {(userData?.admin_role === UniversityAdminRole.REGISTRAR) ? (
               <RegistrarDashboard userData={userData} onBack={onBack} />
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
                        <div className="flex justify-between items-center mb-8 border-b pb-4"><div className="text-right"><h4 className="font-black text-xs dark:text-white capitalize">قائمة {contentSubTab === 'subjects' ? 'المحاضرات' : contentSubTab.toUpperCase()}</h4><p className="text-[9px] text-gray-400 font-bold">المحتوى التعليمي المنشور</p></div>{teacherRole !== 'viewer' && <button onClick={() => { if(contentSubTab === 'exams') setIsCreatingQuiz(true); else { setModalType(`add_${contentSubTab === 'subjects' ? 'lessons' : contentSubTab}`); setModalData({...modalData, title: '', videoUrl: ''}); setShowModal(true); } }} className="bg-primary text-white p-2.5 rounded-xl active:scale-95 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>}</div>
                        <div className="space-y-3">
                          {contentList.map(item => (
                            <div key={item.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-3xl flex justify-between items-center border border-transparent hover:border-primary/20 transition-all group">
                              <div className="text-right"><h5 className="font-black text-xs dark:text-white">{item.title || item.name}</h5><div className="flex items-center justify-end gap-1.5 mt-1 opacity-60"><span className="text-[8px] font-black">{item.author || 'الدكتور'}</span><div className="w-1 h-1 bg-gray-300 rounded-full"></div><span className="text-[8px] font-mono">{item.createdAt ? new Date(item.createdAt).toLocaleDateString('ar-EG') : ''}</span></div></div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">{teacherRole !== 'viewer' && (item.authorUid === currentUid || teacherRole === 'admin' || isGlobalAdmin) ? (<button onClick={() => { if(confirm('حذف نهائي؟')) remove(ref(db, `edu/univ/subjects/${selectedHubId}/${modalData.subjectId}/${contentSubTab === 'subjects' ? 'lessons' : contentSubTab}/${item.id}`)); }} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>) : <div className="p-2 text-gray-300"><Lock className="w-4 h-4" /></div>}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
               </>
            )}
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-8 shadow-2xl animate-slide-up relative border-t-8 border-primary max-h-[85vh] overflow-y-auto no-scrollbar">
            <button onClick={() => setShowModal(false)} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            <div className="space-y-5">
              {(modalType === 'add_uni_subject' || modalType === 'add_dept' || modalType === 'add_batch') ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4 text-right">
                      {modalType === 'add_uni_subject' ? 'إضافة مقرر جديد' : modalType === 'add_dept' ? 'إضافة قسم جديد' : 'إضافة دفعة جديدة'}
                  </h2>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">الاسم</label><input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border outline-none focus:border-primary dark:text-white" placeholder="الاسم هنا..." /></div>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">المعرف (ID يدوي)</label><input type="text" value={modalData.id || ''} onChange={e => setModalData({...modalData, id: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-left font-mono text-sm border outline-none dark:text-white" placeholder="id_example" /></div>
                  <button onClick={handleSaveContent} disabled={actionLoading || !modalData.name || !modalData.id} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">{actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>حفظ البيانات</span></button>
                </div>
              ) : (
                <div className="space-y-4">
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4 text-right">إضافة محتوى</h2>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">عنوان المحتوى</label><input type="text" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border outline-none focus:border-primary dark:text-white" placeholder="اكتب العنوان هنا..." /></div>
                  {modalType === 'add_lessons' && <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">رابط الفيديو</label><input type="text" value={modalData.videoUrl} onChange={e => setModalData({...modalData, videoUrl: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-left font-mono text-xs border outline-none dark:text-white" placeholder="https://youtube.com/..." /></div>}
                  <button onClick={handleSaveContent} disabled={actionLoading || !modalData.title} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">{actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>نشر المحتوى</span></button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Location Picker Modal */}
      <LocationPickerModal 
        isOpen={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        initialCoords={uniConfig?.location}
        onSelect={async(lat: number, lng: number) => {
            await update(ref(db, `edu/univ/universities_list/${uId}/location`), { lat, lng });
            alert("تم تحديث موقع الحرم الجامعي بنجاح 📍");
        }}
      />
    </div>
  );
};

export default UniversityAdminDashboard;
