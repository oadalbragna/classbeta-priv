import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  ArrowRight, Building2, School, Layers, Plus, Trash2, UserPlus, 
  Loader2, ChevronLeft, Save, Search, Edit3, Lock, User, Hash, Key, 
  Languages, Globe, CheckCircle2, RefreshCw, Mail, Phone, GraduationCap, AtSign,
  UserCheck, Link, ChevronDown, ChevronUp, Filter, X, Calendar, AlertTriangle, Info, Eye,
  ChevronRight, Palette, Layout, Smartphone, Database, UploadCloud, FileJson, Check, AlertCircle,
  Image as ImageIcon, MapPin, Navigation, Star, ShieldCheck, Camera, ToggleLeft, ToggleRight
} from 'lucide-react';
import { ref, set, push, get, onValue, update, serverTimestamp, query, orderByChild, equalTo } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import LocationPickerModal from './LocationPickerModal';
import { ImageProcessingService } from '../../services/ImageProcessingService';

// --- Types ---
interface University {
  university_id: string;
  university_name: string;
  type: string;
  full_address: string;
  email: string;
  location?: { lat: number; lng: number; address?: string };
  isFeatured?: boolean;
  isVerified?: boolean;
  branding: {
    logo: string;
    hero_bg: string;
    primaryColor: string;
    secondaryColor: string;
  };
  colleges: Record<string, any>;
  updated_at: number;
}

const ITEMS_PER_PAGE = 8;

const AddUniversityPage: React.FC<{ onBack: () => void; userData?: any }> = ({ onBack, userData }) => {
  const { dir, t } = useTheme();
  
  // --- States ---
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'preview'>('list');
  const [step, setStep] = useState(1);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [uniSearchQuery, setUniSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [universities, setUniversities] = useState<University[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form State
  const [uniData, setUniData] = useState<any>({
    university_name: '', 
    university_id_en: '', 
    type: 'حكومية',
    full_address: '',
    email: '',
    isFeatured: false,
    isVerified: true,
    location: { lat: 15.5007, lng: 32.5599 },
    branding: {
        primaryColor: '#1e3a8a',
        secondaryColor: '#3b82f6',
        logo: '',
        hero_bg: ''
    }
  });

  const [colleges, setColleges] = useState<any[]>([]);

  // Image Processing State
  const [editingImage, setEditingImage] = useState<{ file: File | Blob | null; type: string; previewUrl: string; scale: number; removeBg: boolean; idx?: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isAdmin = userData?.account_type === 'owner' || 
                  userData?.is_type === 'admin' || 
                  userData?.admin_role === 'founder' || 
                  userData?.full_access === true;

  useEffect(() => {
    const uniRef = ref(db, 'edu/univ/universities_list');
    return onValue(uniRef, (snapshot) => {
      if (snapshot.exists()) setUniversities(Object.values(snapshot.val()));
      else setUniversities([]);
    });
  }, []);

  // --- Handlers ---
  const sanitizeId = (val: string, prefix: string) => {
    return val.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || `${prefix}_${Date.now().toString(36)}`;
  };

  const useCurrentLocation = () => {
      if (!navigator.geolocation) return alert("متصفحك لا يدعم الجي بي إس");
      setLoading(true);
      navigator.geolocation.getCurrentPosition((pos) => {
          const { latitude, longitude } = pos.coords;
          setUniData({ ...uniData, location: { lat: latitude, lng: longitude } });
          setLoading(false);
          alert("تم تحديد موقعك الحالي بنجاح ✅");
      }, (err) => {
          setLoading(false);
          alert("فشل الحصول على الموقع");
      });
  };

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>, type: string, idx?: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setEditingImage({ file, type, previewUrl: reader.result as string, scale: 1, removeBg: false, idx });
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!editingImage || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = editingImage.previewUrl;
    img.onload = () => {
      const size = editingImage.type.includes('logo') ? 512 : 1024;
      canvas.width = size;
      canvas.height = editingImage.type.includes('logo') ? size : (size * 9) / 16;
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      const ratio = Math.max(canvas.width / img.width, canvas.height / img.height);
      const sw = img.width * ratio * editingImage.scale;
      const sh = img.height * ratio * editingImage.scale;
      ctx?.drawImage(img, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh);
      if (editingImage.removeBg && editingImage.type.includes('logo') && ctx) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < imageData.data.length; i += 4) {
          if (imageData.data[i] > 240 && imageData.data[i+1] > 240 && imageData.data[i+2] > 240) imageData.data[i+3] = 0;
        }
        ctx.putImageData(imageData, 0, 0);
      }
    };
  }, [editingImage]);

  const handleTelegramUpload = async (fileBlob: Blob | File, type: string, collegeIdx?: number) => {
    setUploading(type);
    const uId = editingId || sanitizeId(uniData.university_id_en, 'uni');
    
    // Structured Metadata
    const options: any = {
        entityId: uId,
        category: type.includes('logo') ? 'logo' : (type.includes('hero') ? 'system' : 'other'),
        subPath: collegeIdx !== undefined ? (colleges[collegeIdx].college_id || 'unassigned') : 'root'
    };

    try {
      const result = await ImageProcessingService.uploadToTelegram(fileBlob, options);
      const finalUrl = result.url;

      if (type === 'uni_logo') setUniData({...uniData, branding: {...uniData.branding, logo: finalUrl}});
      else if (type === 'uni_hero') setUniData({...uniData, branding: {...uniData.branding, hero_bg: finalUrl}});
      else if (type === 'col_logo' && collegeIdx !== undefined) {
          const nc = [...colleges];
          nc[collegeIdx].college_logo = finalUrl;
          setColleges(nc);
      }
      else if (type === 'col_image' && collegeIdx !== undefined) {
          const nc = [...colleges];
          nc[collegeIdx].college_image = finalUrl;
          setColleges(nc);
      }
      setEditingImage(null);
    } catch (e) { 
        console.error("Cloud Upload Error:", e);
        alert("فشل الرفع السحابي المنظم"); 
    }
    finally { setUploading(null); }
  };

  const handleEditUni = (uni: University) => {
    setEditingId(uni.university_id);
    setUniData({ ...uni, university_id_en: uni.university_id, branding: uni.branding || { logo: '', hero_bg: '', primaryColor: '#1e3a8a', secondaryColor: '#3b82f6' } });
    const formatted = Object.values(uni.colleges || {}).map((c: any) => ({ ...c, tempId: Math.random().toString(36), college_id_name: c.name_college, departments: Object.values(c.department || {}).map((d: any) => ({ ...d, tempId: Math.random().toString(36), department_id_name: d.department_name, batches: d.batches ? Object.values(d.batches) : [] })) }));
    setColleges(formatted);
    setViewMode('form');
    setStep(1);
  };

  const handleFinalSave = async () => {
    if (!isAdmin) return alert("❌ غير مصرح لك");
    if (!uniData.university_name || !uniData.branding.logo) return alert("أكمل البيانات الأساسية");
    setLoading(true);
    const uId = editingId || sanitizeId(uniData.university_id_en, 'uni');
    try {
      const collegesObj: any = {};
      colleges.forEach(col => {
        const cKey = col.college_id || sanitizeId(col.college_id_name, 'c');
        const deptsObj: any = {};
        col.departments?.forEach((d: any) => {
          const dKey = d.department_id || sanitizeId(d.department_id_name, 'd');
          const batchObj: any = {};
          if(d.batches) d.batches.forEach((b: any) => batchObj[b.batch_id] = b);
          deptsObj[dKey] = { ...d, department_id: dKey, department_name: d.department_id_name, batches: batchObj };
        });
        collegesObj[cKey] = { college_id: cKey, name_college: col.college_id_name, college_logo: col.college_logo || '', college_image: col.college_image || '', theme_color: col.theme_color || uniData.branding.primaryColor, department: deptsObj };
      });
      const finalPayload: University = { ...uniData, university_id: uId, colleges: collegesObj, updated_at: Date.now() };
      await set(ref(db, `edu/univ/universities_list/${uId}`), finalPayload);
      alert("تم اعتماد ونشر الجامعة ✅");
      setViewMode('list');
    } catch (e) { alert("خطأ في الحفظ"); }
    finally { setLoading(false); }
  };

  const paginatedUnis = useMemo(() => {
    const filtered = universities.filter(u => u.university_name.includes(uniSearchQuery));
    return filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  }, [universities, uniSearchQuery, currentPage]);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col no-scrollbar transition-all" dir={dir}>
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
         <button onClick={viewMode === 'list' ? onBack : () => setViewMode('list')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-red-50"><ArrowRight className="w-5 h-5 rotate-180 text-gray-400" /></button>
         <div className="text-right flex-1 px-4">
            <h1 className="text-sm font-black dark:text-white uppercase">{viewMode === 'list' ? 'المؤسسات الجامعية' : 'تأسيس منشأة'}</h1>
            <p className="text-[9px] text-primary font-black tracking-widest opacity-60">MASTER ADMIN PANEL</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><ShieldCheck className="w-6 h-6" /></div>
      </div>

      {viewMode === 'list' ? (
        <div className="p-4 space-y-4 animate-fade-in">
           <div className="flex gap-2">
              <button onClick={() => { setEditingId(null); setViewMode('form'); setStep(1); }} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center gap-2"><Plus className="w-5 h-5" /><span className="text-xs font-black">جديد</span></button>
              <div className="flex-1 relative">
                 <input type="text" placeholder="بحث..." value={uniSearchQuery} onChange={e => setUniSearchQuery(e.target.value)} className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-100 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none shadow-sm dark:text-white" />
                 <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              </div>
           </div>
           <div className="space-y-3">
              {paginatedUnis.map(uni => (
                <div key={uni.university_id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all">
                   <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button onClick={() => handleEditUni(uni)} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={async () => { if(confirm('حذف الجامعة؟')) await set(ref(db, `edu/univ/universities_list/${uni.university_id}`), null); }} className="p-2.5 bg-red-50 text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                   </div>
                   <div className="text-right flex-1 px-4">
                      <h3 className="font-black text-gray-800 dark:text-white text-xs">{uni.university_name}</h3>
                      <p className="text-[8px] font-mono text-gray-400 mt-1 uppercase">{uni.university_id}</p>
                   </div>
                   <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl overflow-hidden border flex items-center justify-center">{uni.branding?.logo ? <img src={uni.branding.logo} className="w-full h-full object-cover" /> : <Building2 className="w-6 h-6 text-gray-300" />}</div>
                </div>
              ))}
           </div>
        </div>
      ) : viewMode === 'form' ? (
        <div className="p-6 flex-1 flex flex-col">
           <div className="flex justify-between items-center mb-8 px-4">
              {[1, 2, 3].map(s => (
                <div key={s} className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xs font-black transition-all ${step === s ? 'bg-primary text-white shadow-lg scale-110' : (step > s ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400')}`}>{step > s ? <Check className="w-5 h-5" /> : s}</div>
              ))}
           </div>

           {step === 1 && (
             <div className="space-y-6 animate-fade-in pb-10">
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                   <div className="text-center mb-4">
                      <div className="relative inline-block">
                         <div className="w-24 h-24 bg-gray-50 dark:bg-gray-800 rounded-[2rem] border-2 border-dashed flex items-center justify-center overflow-hidden group">
                            {uniData.branding.logo ? <img src={uniData.branding.logo} className="w-full h-full object-cover" /> : <Camera className="w-8 h-8 text-gray-300" />}
                            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={e => onSelectFile(e, 'uni_logo')} />
                            {uploading === 'uni_logo' && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-white" /></div>}
                         </div>
                         <div className="absolute -bottom-2 -right-2 bg-primary text-white p-1.5 rounded-xl border-2 border-white dark:border-gray-900"><Plus className="w-3 h-3" /></div>
                      </div>
                      <p className="text-[9px] font-black text-gray-400 mt-2 uppercase">شعار الجامعة</p>
                   </div>
                   <input type="text" value={uniData.university_name} onChange={e => setUniData({...uniData, university_name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right font-black text-sm outline-none focus:ring-2 focus:ring-primary/20 dark:text-white" placeholder="اسم الجامعة..." />
                   <div className="grid grid-cols-2 gap-3">
                      <input type="text" value={uniData.university_id_en} onChange={e => setUniData({...uniData, university_id_en: e.target.value})} className="p-4 bg-blue-50/30 dark:bg-blue-900/10 rounded-2xl text-left font-mono text-[10px] outline-none dark:text-blue-300" placeholder="University ID" />
                      <select value={uniData.type} onChange={e => setUniData({...uniData, type: e.target.value})} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold outline-none dark:text-white"><option value="حكومية">حكومية</option><option value="خاصة">خاصة</option></select>
                   </div>
                   <div className="grid grid-cols-2 gap-3">
                      <button onClick={useCurrentLocation} className="flex-1 p-4 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all"><Navigation className="w-4 h-4" /><span className="text-[10px] font-black">موقعي الحالي</span></button>
                      <button onClick={() => setShowLocationPicker(true)} className="flex-1 p-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all"><MapPin className="w-4 h-4" /><span className="text-[10px] font-black">اختر يدوياً</span></button>
                   </div>
                   {uniData.location && (
                       <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                           <div className="w-full h-24 rounded-xl bg-gray-200 dark:bg-gray-700 flex items-center justify-center overflow-hidden relative">
                               <img src={`https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/pin-s-l+ff0000(${uniData.location.lng},${uniData.location.lat})/${uniData.location.lng},${uniData.location.lat},14,0/600x300?access_token=pk.eyJ1IjoiY2xhc3NlZHVhcHAiLCJhIjoiY203dzVnMHBqMGNhZzJtcHVsZnp0Z3gzYyJ9`} className="w-full h-full object-cover" alt="Map" onError={(e) => { (e.target as any).src = 'https://www.transparenttextures.com/patterns/cubes.png'; }} />
                               <div className="absolute inset-0 bg-black/10"></div>
                               <span className="absolute bottom-2 right-2 bg-white/80 dark:bg-gray-900/80 px-2 py-0.5 rounded text-[8px] font-mono dark:text-white">{uniData.location.lat.toFixed(4)}, {uniData.location.lng.toFixed(4)}</span>
                           </div>
                       </div>
                   )}
                </div>
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                   <h3 className="text-[10px] font-black text-gray-400 uppercase px-2">خلفية الجامعة (Login Background)</h3>
                   <div onClick={() => document.getElementById('uni-hero-input')?.click()} className="w-full h-32 bg-gray-50 dark:bg-gray-800 rounded-[2rem] border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center relative overflow-hidden cursor-pointer group">
                      {uniData.branding.hero_bg ? <img src={uniData.branding.hero_bg} className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-all" alt="Hero" /> : <ImageIcon className="w-8 h-8 text-gray-300" />}
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"><Plus className="w-6 h-6 text-white" /></div>
                      <input type="file" id="uni-hero-input" className="hidden" accept="image/*" onChange={e => onSelectFile(e, 'uni_hero')} />
                      {uploading === 'uni_hero' && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-white" /></div>}
                   </div>
                   
                   <button onClick={() => setViewMode('preview')} className="w-full py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all text-[10px] font-black border border-indigo-100 dark:border-indigo-800">
                      <Eye className="w-4 h-4" /> معاينة الهوية البصرية
                   </button>
                </div>
                <button onClick={() => setStep(2)} className="w-full py-5 bg-primary text-white rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all"><span>متابعة للهيكل</span><ChevronLeft className="w-5 h-5" /></button>
             </div>
           )}

           {step === 2 && (
             <div className="space-y-6 animate-slide-in-right pb-10">
                <div className="flex justify-between items-center px-2">
                   <button onClick={() => setColleges([{ tempId: Math.random().toString(), college_id_name: '', college_logo: '', college_image: '', departments: [] }, ...colleges])} className="p-3 bg-primary text-white rounded-2xl shadow-lg active:scale-90 transition-all flex items-center gap-2"><Plus className="w-5 h-5" /><span className="text-[10px] font-black">إضافة كلية</span></button>
                   <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">الهيكل الكلي</h3>
                </div>
                <div className="space-y-4">
                   {colleges.map((col, idx) => (
                      <div key={col.tempId} className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4 relative overflow-hidden">
                         <div className="flex items-start gap-4">
                            <div className="relative group shrink-0">
                               <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden">
                                  {col.college_logo ? <img src={col.college_logo} className="w-full h-full object-cover" /> : <Camera className="w-6 h-6 text-gray-300" />}
                                  <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={e => onSelectFile(e, 'col_logo', idx)} />
                               </div>
                               <span className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-700 p-1 rounded-lg shadow-sm border"><Camera className="w-2.5 h-2.5" /></span>
                            </div>
                            <div className="flex-1 space-y-2">
                                <input type="text" value={col.college_id_name} onChange={e => { const nc = [...colleges]; nc[idx].college_id_name = e.target.value; if(!editingId) nc[idx].college_id = sanitizeId(e.target.value, 'c'); setColleges(nc); }} className="w-full bg-transparent border-b-2 border-gray-100 dark:border-gray-800 font-black text-sm p-2 outline-none text-right focus:border-primary transition-all dark:text-white" placeholder="اسم الكلية..." />
                                <input type="text" value={col.college_id} onChange={e => { const nc = [...colleges]; nc[idx].college_id = e.target.value; setColleges(nc); }} className="w-full bg-blue-50/30 dark:bg-blue-900/10 rounded-lg p-1 px-3 text-left font-mono text-[9px] outline-none text-blue-400" placeholder="College ID" />
                            </div>
                            <button onClick={() => setColleges(colleges.filter((_, i) => i !== idx))} className="text-red-300 hover:text-red-500 p-1"><X className="w-5 h-5" /></button>
                         </div>
                         <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 relative h-20 flex items-center justify-center overflow-hidden group/banner">
                            {col.college_image ? <img src={col.college_image} className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover/banner:scale-110 transition-all" /> : <ImageIcon className="w-6 h-6 text-gray-300" />}
                            <span className="relative z-10 text-[9px] font-black text-gray-400 bg-white/80 dark:bg-gray-900/80 px-3 py-1 rounded-full uppercase">بانر الكلية</span>
                            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={e => onSelectFile(e, 'col_image', idx)} />
                         </div>

                         {/* Departments List */}
                         {col.departments && col.departments.length > 0 && (
                            <div className="space-y-3 mt-2 border-t pt-4 dark:border-gray-800 animate-fade-in">
                               <div className="flex items-center justify-between px-2 mb-2">
                                  <span className="text-[8px] font-black text-gray-400 uppercase">الأقسام المضافة ({col.departments.length})</span>
                               </div>
                               {col.departments.map((dept: any, dIdx: number) => (
                                  <div key={dept.tempId} className="bg-gray-50 dark:bg-gray-800/40 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-2 relative group/dept">
                                     <div className="flex items-center gap-2">
                                        <input 
                                           type="text" 
                                           value={dept.department_id_name} 
                                           onChange={e => {
                                              const nc = [...colleges];
                                              nc[idx].departments[dIdx].department_id_name = e.target.value;
                                              if(!editingId) nc[idx].departments[dIdx].department_id = sanitizeId(e.target.value, 'd');
                                              setColleges(nc);
                                           }}
                                           className="flex-1 bg-white dark:bg-gray-900 rounded-xl p-2.5 text-right text-[10px] font-black outline-none border border-transparent focus:border-primary/20 shadow-sm dark:text-white"
                                           placeholder="اسم القسم (مثلاً: علوم الحاسوب)"
                                        />
                                        <button 
                                           onClick={() => {
                                              const nc = [...colleges];
                                              nc[idx].departments = nc[idx].departments.filter((_: any, i: number) => i !== dIdx);
                                              setColleges(nc);
                                           }}
                                           className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"
                                        >
                                           <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                     </div>
                                     <input 
                                        type="text" 
                                        value={dept.department_id || ''} 
                                        onChange={e => {
                                           const nc = [...colleges];
                                           nc[idx].departments[dIdx].department_id = e.target.value;
                                           setColleges(nc);
                                        }}
                                        className="w-full bg-blue-50/30 dark:bg-blue-900/5 rounded-xl p-2 px-3 text-left font-mono text-[8px] outline-none text-blue-400 border border-blue-100/20"
                                        placeholder="Department ID"
                                     />

                                     {/* Batches Section */}
                                     <div className="mt-4 space-y-3 bg-white/50 dark:bg-gray-900/50 p-3 rounded-[1.5rem] border border-gray-100/50 dark:border-gray-800">
                                        <div className="flex items-center justify-between mb-2">
                                           <span className="text-[7px] font-black text-gray-400 uppercase tracking-tighter">الدفعات والسمسترات</span>
                                           <button 
                                              onClick={() => {
                                                 const nc = [...colleges];
                                                 if(!nc[idx].departments[dIdx].batches) nc[idx].departments[dIdx].batches = [];
                                                 
                                                 // Fixed Semesters (1-10) for each batch
                                                 const fixedSemesters = Array.from({length: 10}, (_, i) => ({
                                                    semester_id: (i + 1).toString(),
                                                    semester_name: `السمستر ${i + 1}`
                                                 }));

                                                 nc[idx].departments[dIdx].batches.push({
                                                    tempId: Math.random().toString(36),
                                                    batch_name: '',
                                                    batch_id: '',
                                                    semesters: fixedSemesters
                                                 });
                                                 setColleges(nc);
                                              }}
                                              className="p-1.5 bg-primary/10 text-primary rounded-lg flex items-center gap-1 hover:bg-primary hover:text-white transition-all"
                                           >
                                              <Plus className="w-3 h-3" />
                                              <span className="text-[8px] font-black">إضافة دفعة</span>
                                           </button>
                                        </div>

                                        <div className="space-y-2">
                                           {dept.batches?.map((batch: any, bIdx: number) => (
                                              <div key={batch.tempId} className="bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm relative">
                                                 <div className="grid grid-cols-2 gap-2">
                                                    <input 
                                                       type="text" 
                                                       value={batch.batch_name} 
                                                       onChange={e => {
                                                          const nc = [...colleges];
                                                          const val = e.target.value;
                                                          nc[idx].departments[dIdx].batches[bIdx].batch_name = val;
                                                          // Auto-extract digits for ID (e.g., "الدفعة 1" -> "1")
                                                          const digits = val.replace(/[^0-9]/g, '');
                                                          if(digits) nc[idx].departments[dIdx].batches[bIdx].batch_id = digits;
                                                          setColleges(nc);
                                                       }}
                                                       className="bg-gray-50 dark:bg-gray-900 p-2 rounded-lg text-right text-[9px] font-bold outline-none border border-transparent focus:border-primary/20 dark:text-white"
                                                       placeholder="اسم الدفعة (الدفعة 1)"
                                                    />
                                                    <input 
                                                       type="text" 
                                                       value={batch.batch_id} 
                                                       onChange={e => {
                                                          const nc = [...colleges];
                                                          nc[idx].departments[dIdx].batches[bIdx].batch_id = e.target.value;
                                                          setColleges(nc);
                                                       }}
                                                       className="bg-blue-50/20 dark:bg-blue-900/10 p-2 rounded-lg text-left font-mono text-[9px] outline-none text-blue-500 border border-blue-100/10"
                                                       placeholder="Batch ID"
                                                    />
                                                 </div>
                                                 
                                                 <div className="mt-2 flex flex-wrap gap-1">
                                                    {batch.semesters?.map((sem: any) => (
                                                       <div key={sem.semester_id} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded-md text-[6px] font-bold text-gray-400">
                                                          {sem.semester_name}
                                                       </div>
                                                    ))}
                                                 </div>

                                                 <button 
                                                    onClick={() => {
                                                       const nc = [...colleges];
                                                       nc[idx].departments[dIdx].batches = nc[idx].departments[dIdx].batches.filter((_: any, i: number) => i !== bIdx);
                                                       setColleges(nc);
                                                    }}
                                                    className="absolute -top-1 -left-1 p-1 bg-white dark:bg-gray-800 text-red-400 rounded-full border shadow-sm opacity-0 group-hover/dept:opacity-100 hover:text-red-600"
                                                 >
                                                    <X className="w-2.5 h-2.5" />
                                                 </button>
                                              </div>
                                           ))}
                                        </div>
                                     </div>
                                  </div>
                               ))}
                            </div>
                         )}

                         <div className="pt-2 border-t dark:border-gray-800"><button onClick={() => { const ns = [...colleges]; if(!ns[idx].departments) ns[idx].departments = []; ns[idx].departments.push({ tempId: Math.random().toString(36), department_id_name: '', batches: [] }); setColleges(ns); }} className="w-full py-2 bg-gray-50 dark:bg-gray-800 rounded-xl text-[9px] font-black text-gray-400 hover:text-primary flex items-center justify-center gap-2 transition-all"><Layers className="w-3.5 h-3.5" />إضافة قسم ({col.departments?.length || 0})</button></div>
                      </div>
                   ))}
                </div>
                <button onClick={() => setStep(3)} className="w-full py-5 bg-gray-900 text-white rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3"><span>مراجعة نهائية</span><ChevronLeft className="w-5 h-5" /></button>
             </div>
           )}

           {step === 3 && (
             <div className="space-y-6 animate-fade-in pb-10">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 p-5 rounded-[2.5rem] flex gap-4"><AlertTriangle className="w-8 h-8 text-amber-600" /><p className="text-[10px] text-amber-800 font-bold">مرحلة الاعتماد النهائي للمنشأة.</p></div>
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[3rem] border shadow-xl space-y-6"><div className="flex justify-between items-center"><div className="text-right"><h2 className="text-lg font-black dark:text-white">{uniData.university_name}</h2><p className="text-[10px] text-gray-400 font-bold">{uniData.type}</p></div><img src={uniData.branding.logo} className="w-16 h-16 rounded-[1.5rem] object-cover border-2 border-primary/20 shadow-lg" /></div></div>
                <button onClick={handleFinalSave} disabled={loading} className="w-full py-6 bg-primary text-white rounded-[2.5rem] font-black text-sm shadow-2xl flex items-center justify-center gap-4 active:scale-95 transition-all">{loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Save className="w-6 h-6" /> <span>نشر المنشأة نهائياً</span></>}</button>
             </div>
           )}
        </div>
      ) : (
        /* Preview Mode for Universities */
        <div className="flex-1 flex flex-col bg-gray-100 dark:bg-gray-950 p-4 animate-fade-in">
           <div className="flex items-center justify-between mb-6">
              <button onClick={() => setViewMode('form')} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"><X className="w-5 h-5 text-gray-400" /></button>
              <h3 className="text-xs font-black dark:text-white uppercase tracking-tighter">معاينة واجهة الدخول</h3>
              <div className="w-10" />
           </div>

           <div className="flex-1 rounded-[3rem] overflow-hidden relative shadow-2xl border-4 border-white dark:border-gray-800 mx-auto w-full max-w-[320px] aspect-[9/19] bg-white dark:bg-gray-900">
              <div className="absolute inset-0 flex flex-col">
                 <div className="h-full relative overflow-hidden">
                    {uniData.branding.hero_bg ? (
                       <img src={uniData.branding.hero_bg} className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                       <div className="absolute inset-0 bg-gray-200 dark:bg-gray-800" />
                    )}
                    <div className="absolute inset-0 bg-black/40" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
                       <div className="w-20 h-20 bg-white rounded-[1.5rem] p-3 shadow-2xl mb-6">
                          {uniData.branding.logo ? <img src={uniData.branding.logo} className="w-full h-full object-contain" /> : <Building2 className="w-full h-full text-gray-200" />}
                       </div>
                       <h2 className="text-white text-xl font-black text-center mb-2">{uniData.university_name || 'اسم الجامعة'}</h2>
                       <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-12">Portal Access</p>
                       <div className="w-full space-y-3">
                          <div className="h-12 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 w-full" />
                          <div className="h-12 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 w-full" />
                          <button 
                             style={{ backgroundColor: uniData.branding.primaryColor }}
                             className="w-full h-12 text-white font-black text-xs shadow-lg rounded-2xl"
                          >
                             دخول النظام
                          </button>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
           <p className="text-center text-[9px] text-gray-400 font-bold mt-6 px-10 leading-relaxed uppercase">هذا العرض يوضح كيف سيتفاعل الطلاب مع واجهة الدخول الخاصة بجامعة {uniData.university_name}.</p>
        </div>
      )}

      {editingImage && (
         <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[3rem] p-8 shadow-2xl relative">
               <button onClick={() => setEditingImage(null)} className="absolute top-6 left-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
               <div className="text-center mb-8"><h3 className="text-xl font-black text-gray-800 dark:text-white">تجهيز الصورة</h3><p className="text-[10px] text-gray-400 uppercase tracking-widest font-black">Enhancement Studio</p></div>
               <div className="aspect-square sm:aspect-video w-full bg-gray-100 dark:bg-gray-950 rounded-[2.5rem] overflow-hidden border-4 border-gray-50 dark:border-gray-800 flex items-center justify-center relative"><canvas ref={canvasRef} className="max-w-full max-h-full object-contain" /></div>
               <div className="mt-8 space-y-6">
                  <div className="flex justify-between items-center"><span className="text-[10px] font-black text-primary">التكبير: {Math.round(editingImage.scale * 100)}%</span><input type="range" min="0.5" max="3" step="0.1" value={editingImage.scale} onChange={e => setEditingImage({...editingImage, scale: parseFloat(e.target.value)})} className="w-2/3 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg accent-primary" /></div>
                  {editingImage.type.includes('logo') && (
                     <div className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100"><div className="text-right"><h4 className="text-xs font-black">إزالة الخلفية البيضاء</h4><p className="text-[8px] text-gray-400">تحويل الشعار إلى شفاف</p></div><button onClick={() => setEditingImage({...editingImage, removeBg: !editingImage.removeBg})} className={editingImage.removeBg ? 'text-primary' : 'text-gray-300'}>{editingImage.removeBg ? <ToggleRight className="w-12 h-12" /> : <ToggleLeft className="w-12 h-12" />}</button></div>
                  )}
                  <button onClick={() => { if(canvasRef.current) canvasRef.current.toBlob(b => b && handleTelegramUpload(b, editingImage.type, editingImage.idx), 'image/png', 0.9); }} disabled={uploading !== null} className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                     {uploading !== null ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>حفظ وإرسال</span>
                  </button>
               </div>
            </div>
         </div>
      )}

      <LocationPickerModal isOpen={showLocationPicker} onClose={() => setShowLocationPicker(false)} initialCoords={uniData.location} onSelect={(lat, lng) => setUniData({...uniData, location: { lat, lng }})} />
    </div>
  );
};

export default AddUniversityPage;
