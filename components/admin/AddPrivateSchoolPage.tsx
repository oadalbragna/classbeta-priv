import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, Building2, School, Layers, Plus, Trash2, UserPlus, 
  Loader2, ChevronLeft, Save, Search, Edit3, Lock, User, Hash, Key, 
  Languages, Globe, CheckCircle2, RefreshCw, Mail, Phone, GraduationCap, AtSign,
  UserCheck, Link, ChevronDown, ChevronUp, Filter, X, Calendar, MapPin, 
  BookOpen, Users, ShieldCheck, Briefcase, AlertCircle, Navigation, Camera,
  Image as ImageIcon, Palette, Eye, Layout, Smartphone, Database, Check,
  ToggleLeft, ToggleRight
} from 'lucide-react';
import { ref, set, push, get, onValue, update, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import LocationPickerModal from './LocationPickerModal';
import { ImageProcessingService } from '../../services/ImageProcessingService';

interface AddPrivateSchoolPageProps {
  onBack: () => void;
  currentUser?: any;
}

const AddPrivateSchoolPage: React.FC<AddPrivateSchoolPageProps> = ({ onBack, currentUser }) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'preview'>('list');
  const [step, setStep] = useState(1);
  
  // Search States
  const [schoolSearchQuery, setSchoolSearchQuery] = useState('');

  // Location States
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  // Data States
  const [schools, setSchools] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form States
  const [schoolData, setSchoolData] = useState({
    name: '',
    id_en: '',
    logo: '',
    identity_image: '', // This will be the Login Background
    country: 'السودان',
    city: '',
    detailed_address: '',
    location: { lat: 15.5007, lng: 32.5599 },
    contact_phone: '',
    email: '',
    foundation_year: new Date().getFullYear(),
    registration_fees: '',
    status: 'active' as 'active' | 'under_review',
    branding: {
      primary_color: '#0F7143',
      secondary_color: '#10b981',
      text_color: '#ffffff',
      button_radius: '1rem',
      logo_url: '',
      login_bg_url: ''
    },
    config: {
      curriculum: { type: 'sudanese', version: '2024' },
      features: { enable_wallet: true, enable_attendance: true, enable_reports: true },
      limits: { max_students: 1000 }
    }
  });

  const [stages, setStages] = useState<any[]>([
    { id: 'primary', label: 'المرحلة الابتدائية', enabled: true, grades: [{ id: 'g1', name: 'الصف الأول', manualId: 'g1', sections: {}, metadata: {} }] },
    { id: 'intermediate', label: 'المرحلة المتوسطة', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول متوسط', manualId: 'g1', sections: {}, metadata: {} }] },
    { id: 'secondary', label: 'المرحلة الثانوية', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول ثانوي', manualId: 'g1', sections: {}, metadata: {} }] }
  ]);

  // Image Processing State
  const [editingImage, setEditingImage] = useState<{ file: File | Blob | null; type: string; previewUrl: string; scale: number; removeBg: boolean } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Fetch Schools on Mount
  useEffect(() => {
    const schoolRef = ref(db, 'edu/priv_sch/list');
    const unsubscribe = onValue(schoolRef, (snapshot) => {
      if (snapshot.exists()) {
        setSchools(Object.values(snapshot.val()));
      } else {
        setSchools([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Image Processing Effect
  useEffect(() => {
    if (!editingImage || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = editingImage.previewUrl;
    img.onload = () => {
      const size = editingImage.type === 'logo' ? 512 : 1024;
      canvas.width = size;
      canvas.height = editingImage.type === 'logo' ? size : (size * 16) / 9; // Portrait for login bg
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      const ratio = Math.max(canvas.width / img.width, canvas.height / img.height);
      const sw = img.width * ratio * editingImage.scale;
      const sh = img.height * ratio * editingImage.scale;
      ctx?.drawImage(img, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh);
      
      if (editingImage.removeBg && editingImage.type === 'logo' && ctx) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < imageData.data.length; i += 4) {
          if (imageData.data[i] > 240 && imageData.data[i+1] > 240 && imageData.data[i+2] > 240) imageData.data[i+3] = 0;
        }
        ctx.putImageData(imageData, 0, 0);
      }
    };
  }, [editingImage]);

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setEditingImage({ file, type, previewUrl: reader.result as string, scale: 1, removeBg: false });
    reader.readAsDataURL(file);
  };

  const handleTelegramUpload = async (fileBlob: Blob | File, type: string) => {
    setUploading(type);
    const sId = editingId || sanitizeId(schoolData.id_en, 'psch');
    
    const options = {
        entityId: sId,
        category: type === 'logo' ? 'logo' : 'system',
        subPath: 'branding'
    };

    try {
      const result = await ImageProcessingService.uploadToTelegram(fileBlob, options);
      if (type === 'logo') setSchoolData(prev => ({ ...prev, logo: result.url, branding: { ...prev.branding, logo_url: result.url } }));
      else if (type === 'login_bg') setSchoolData(prev => ({ ...prev, identity_image: result.url, branding: { ...prev.branding, login_bg_url: result.url } }));
      setEditingImage(null);
    } catch (e) { 
        alert("فشل الرفع السحابي"); 
    } finally { setUploading(null); }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return alert("متصفحك لا يدعم الجي بي إس");
    setLoading(true);
    navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        setSchoolData(prev => ({ ...prev, location: { lat: latitude, lng: longitude } }));
        setLoading(false);
        alert("تم تحديد موقعك الحالي بنجاح ✅");
    }, (err) => {
        setLoading(false);
        alert("فشل الحصول على الموقع");
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setSchoolData({
      name: '', id_en: '', logo: '', identity_image: '', country: 'السودان', city: '',
      detailed_address: '', location: { lat: 15.5007, lng: 32.5599 }, contact_phone: '', email: '', 
      foundation_year: new Date().getFullYear(), registration_fees: '', status: 'active',
      branding: {
        primary_color: '#0F7143',
        secondary_color: '#10b981',
        text_color: '#ffffff',
        button_radius: '1rem',
        logo_url: '',
        login_bg_url: ''
      },
      config: {
        curriculum: { type: 'sudanese', version: '2024' },
        features: { enable_wallet: true, enable_attendance: true, enable_reports: true },
        limits: { max_students: 1000 }
      }
    });
    setStages([
      { id: 'primary', label: 'المرحلة الابتدائية', enabled: true, grades: [{ id: 'g1', name: 'الصف الأول', manualId: 'g1', sections: {}, metadata: {} }] },
      { id: 'intermediate', label: 'المرحلة المتوسطة', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول متوسط', manualId: 'g1', sections: {}, metadata: {} }] },
      { id: 'secondary', label: 'المرحلة الثانوية', enabled: false, grades: [{ id: 'g1', name: 'الصف الأول ثانوي', manualId: 'g1', sections: {}, metadata: {} }] }
    ]);
    setStep(1);
    setViewMode('form');
  };

  const sanitizeId = (val: string, prefix: string) => {
    if (!val || !val.trim()) return `${prefix}_${Date.now()}`;
    return val.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  };

  const handleEditSchool = (school: any) => {
    setEditingId(school.id);
    setSchoolData({
      ...school,
      branding: school.branding || {
        primary_color: '#0F7143',
        secondary_color: '#10b981',
        text_color: '#ffffff',
        button_radius: '1rem',
        logo_url: school.logo || '',
        login_bg_url: school.identity_image || ''
      }
    });

    if (school.stages) {
        const formattedStages = Object.entries(school.stages).map(([id, s]: [string, any]) => ({
            id,
            label: s.label,
            enabled: true,
            grades: s.grades ? Object.entries(s.grades).map(([gid, g]: [string, any]) => ({ id: gid, name: g.name, manualId: gid, sections: g.sections || {}, metadata: g.metadata || {} })) : []
        }));
        const finalStages = stages.map(def => {
            const found = formattedStages.find(fs => fs.id === def.id);
            return found ? found : { ...def, enabled: false };
        });
        setStages(finalStages);
    }

    setViewMode('form');
    setStep(1);
  };

  const handleFinalSave = async () => {
    if (!schoolData.name.trim()) return alert("يرجى إدخال اسم المدرسة");
    
    setLoading(true);
    const schoolId = editingId || sanitizeId(schoolData.id_en, 'psch');
    
    try {
      const stagesObj: any = {};
      let hasError = false;

      stages.filter(s => s.enabled).forEach(s => {
        const gradesObj: any = {};
        const keysSet = new Set();

        s.grades.forEach((g: any, idx: number) => {
          const finalId = g.manualId?.trim() || `g${idx + 1}`;
          
          if (keysSet.has(finalId)) {
              alert(`خطأ: المفتاح "${finalId}" مكرر في ${s.label}. يرجى استخدام مفاتيح فريدة.`);
              hasError = true;
              return;
          }
          keysSet.add(finalId);
          gradesObj[finalId] = { id: finalId, name: g.name, sections: g.sections || {}, metadata: g.metadata || {} };
        });
        stagesObj[s.id] = { id: s.id, label: s.label, grades: gradesObj };
      });

      if (hasError) {
          setLoading(false);
          return;
      }

      const schoolNode = {
        ...schoolData,
        id: schoolId,
        stages: stagesObj,
        updated_at: Date.now()
      };
      
      await set(ref(db, `edu/priv_sch/list/${schoolId}`), schoolNode);
      alert("تم حفظ بيانات المدرسة بنجاح ✅");
      setViewMode('list');
    } catch (err) {
      console.error(err);
      alert("خطأ في الحفظ");
    } finally {
      setLoading(false);
    }
  };

  const addGrade = (stageIdx: number) => {
      const newStages = [...stages];
      const stage = newStages[stageIdx];
      const nextNum = stage.grades.length + 1;
      const nextId = `g${nextNum}`;
      stage.grades.push({ id: nextId, name: `الصف الجديد`, manualId: nextId, sections: {}, metadata: {} });
      setStages(newStages);
  };

  const handleGradeNameChange = (sIdx: number, gIdx: number, val: string) => {
    const ns = [...stages];
    ns[sIdx].grades[gIdx].name = val;
    if (!editingId) {
        ns[sIdx].grades[gIdx].manualId = sanitizeId(val, 'g');
    }
    setStages(ns);
  };

  const removeGrade = (stageIdx: number, gradeIdx: number) => {
      const newStages = [...stages];
      newStages[stageIdx].grades.splice(gradeIdx, 1);
      setStages(newStages);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col no-scrollbar transition-all">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
         <button onClick={viewMode === 'list' ? onBack : () => setViewMode('list')} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-red-50 transition-all">
            <ArrowRight className="w-5 h-5 rotate-180 text-gray-400" />
         </button>
         <div className="text-right flex-1 px-4">
            <h1 className="text-sm font-black dark:text-white uppercase">{viewMode === 'list' ? 'المدارس الخاصة' : 'تأسيس مدرسة'}</h1>
            <p className="text-[9px] text-primary font-black tracking-widest opacity-60">MASTER ADMIN PANEL</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <ShieldCheck className="w-6 h-6" />
         </div>
      </div>

      {viewMode === 'list' ? (
        <div className="p-4 space-y-4 animate-fade-in">
           <div className="flex gap-2">
              <button onClick={resetForm} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center gap-2">
                 <Plus className="w-5 h-5" /><span className="text-xs font-black">جديد</span>
              </button>
              <div className="flex-1 relative">
                 <input 
                   type="text" 
                   placeholder="بحث..." 
                   value={schoolSearchQuery}
                   onChange={(e) => setSchoolSearchQuery(e.target.value)}
                   className="w-full h-12 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none shadow-sm dark:text-white"
                 />
                 <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              </div>
           </div>

           <div className="space-y-3">
              {schools.filter(s => s.name.includes(schoolSearchQuery)).map((school) => (
                <div key={school.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all">
                   <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button onClick={() => handleEditSchool(school)} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all">
                         <Edit3 className="w-4 h-4" />
                      </button>
                      <button onClick={async () => { if(confirm('حذف المدرسة؟')) await set(ref(db, `edu/priv_sch/list/${school.id}`), null); }} className="p-2.5 bg-red-50 text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all">
                         <Trash2 className="w-4 h-4" />
                      </button>
                   </div>
                   <div className="text-right flex-1 px-4">
                      <h3 className="font-black text-gray-800 dark:text-white text-xs">{school.name}</h3>
                      <p className="text-[8px] font-mono text-gray-400 mt-1 uppercase">{school.id}</p>
                   </div>
                   <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl overflow-hidden border flex items-center justify-center">
                      {school.logo ? <img src={school.logo} className="w-full h-full object-cover" /> : <School className="w-6 h-6 text-gray-300" />}
                   </div>
                </div>
              ))}
           </div>
        </div>
      ) : viewMode === 'form' ? (
        <div className="p-6 flex-1 flex flex-col">
           {/* Steps Progress */}
           <div className="flex justify-between items-center mb-8 px-4">
              {[1, 2, 3].map(s => (
                <div key={s} className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xs font-black transition-all ${step === s ? 'bg-primary text-white shadow-lg scale-110' : (step > s ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400')}`}>
                   {step > s ? <Check className="w-5 h-5" /> : s}
                </div>
              ))}
           </div>

           {step === 1 && (
             <div className="space-y-6 animate-fade-in pb-10">
                {/* Logo & Basic Info */}
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                   <div className="text-center mb-4">
                      <div className="relative inline-block">
                         <div className="w-24 h-24 bg-gray-50 dark:bg-gray-800 rounded-[2rem] border-2 border-dashed flex items-center justify-center overflow-hidden group">
                            {schoolData.logo ? <img src={schoolData.logo} className="w-full h-full object-cover" /> : <Camera className="w-8 h-8 text-gray-300" />}
                            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={e => onSelectFile(e, 'logo')} />
                            {uploading === 'logo' && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-white" /></div>}
                         </div>
                         <div className="absolute -bottom-2 -right-2 bg-primary text-white p-1.5 rounded-xl border-2 border-white dark:border-gray-900"><Plus className="w-3 h-3" /></div>
                      </div>
                      <p className="text-[9px] font-black text-gray-400 mt-2 uppercase">شعار المدرسة</p>
                   </div>

                   <input type="text" value={schoolData.name} onChange={e => setSchoolData({...schoolData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right font-black text-sm outline-none focus:ring-2 focus:ring-primary/20 dark:text-white" placeholder="اسم المدرسة..." />
                   
                   <div className="grid grid-cols-2 gap-3">
                      <input type="text" value={schoolData.id_en} onChange={e => setSchoolData({...schoolData, id_en: e.target.value})} className="p-4 bg-blue-50/30 dark:bg-blue-900/10 rounded-2xl text-left font-mono text-[10px] outline-none dark:text-blue-300" placeholder="School ID (En)" />
                      <select 
                        value={schoolData.config.curriculum.type} 
                        onChange={e => setSchoolData({...schoolData, config: { ...schoolData.config, curriculum: { ...schoolData.config.curriculum, type: e.target.value } }})} 
                        className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold outline-none dark:text-white"
                      >
                         <option value="sudanese">سوداني</option>
                         <option value="egyptian">مصري</option>
                         <option value="british">بريطاني</option>
                      </select>
                   </div>

                   {/* Location Controls */}
                   <div className="grid grid-cols-2 gap-3 pt-2">
                      <button onClick={useCurrentLocation} className="flex-1 p-4 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                         <Navigation className="w-4 h-4" />
                         <span className="text-[10px] font-black">موقعي الحالي</span>
                      </button>
                      <button onClick={() => setShowLocationPicker(true)} className="flex-1 p-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                         <MapPin className="w-4 h-4" />
                         <span className="text-[10px] font-black">اختر يدوياً</span>
                      </button>
                   </div>
                </div>

                {/* Branding Identity */}
                <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                   <h3 className="text-[10px] font-black text-gray-400 uppercase px-2 flex items-center gap-2">
                      <Palette className="w-3.5 h-3.5" /> تخصيص الهوية البصرية
                   </h3>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <label className="text-[8px] font-black text-gray-400 block text-right">اللون الأساسي</label>
                         <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-2 rounded-xl">
                            <input type="color" value={schoolData.branding.primary_color} onChange={e => setSchoolData({...schoolData, branding: {...schoolData.branding, primary_color: e.target.value}})} className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent" />
                            <span className="text-[8px] font-mono dark:text-white">{schoolData.branding.primary_color}</span>
                         </div>
                      </div>
                      <div className="space-y-2">
                         <label className="text-[8px] font-black text-gray-400 block text-right">لون الأزرار</label>
                         <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-2 rounded-xl">
                            <input type="color" value={schoolData.branding.secondary_color} onChange={e => setSchoolData({...schoolData, branding: {...schoolData.branding, secondary_color: e.target.value}})} className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent" />
                            <span className="text-[8px] font-mono dark:text-white">{schoolData.branding.secondary_color}</span>
                         </div>
                      </div>
                   </div>

                   <div className="space-y-2">
                      <label className="text-[8px] font-black text-gray-400 block text-right">خلفية تسجيل الدخول</label>
                      <div onClick={() => document.getElementById('login-bg-input')?.click()} className="w-full h-32 bg-gray-50 dark:bg-gray-800 rounded-[2rem] border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center relative overflow-hidden cursor-pointer group">
                         {schoolData.branding.login_bg_url ? <img src={schoolData.branding.login_bg_url} className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-all" alt="Login BG" /> : <ImageIcon className="w-8 h-8 text-gray-300" />}
                         <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"><Plus className="w-6 h-6 text-white" /></div>
                         <input type="file" id="login-bg-input" className="hidden" accept="image/*" onChange={e => onSelectFile(e, 'login_bg')} />
                         {uploading === 'login_bg' && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-white" /></div>}
                      </div>
                   </div>

                   <button onClick={() => setViewMode('preview')} className="w-full py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all text-[10px] font-black border border-indigo-100 dark:border-indigo-800">
                      <Eye className="w-4 h-4" /> معاينة الهوية
                   </button>
                </div>

                <button onClick={() => setStep(2)} className="w-full py-5 bg-primary text-white rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                   <span>متابعة للهيكل الأكاديمي</span>
                   <ChevronLeft className="w-5 h-5" />
                </button>
             </div>
           )}

           {step === 2 && (
             <div className="space-y-6 animate-slide-in-right pb-10">
                <div className="flex justify-between items-center px-2">
                   <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">المراحل والصفوف</h3>
                   <div className="w-8 h-8 bg-primary/10 text-primary rounded-xl flex items-center justify-center"><Layers className="w-4 h-4" /></div>
                </div>
                
                <div className="space-y-4">
                   {stages.map((stage, sIdx) => (
                      <div key={stage.id} className={`bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border-2 transition-all ${stage.enabled ? 'border-primary/20 shadow-md' : 'border-gray-100 dark:border-gray-800 opacity-60'}`}>
                         <div className="flex items-center justify-between mb-4">
                            <button 
                              onClick={() => { const ns = [...stages]; ns[sIdx].enabled = !ns[sIdx].enabled; setStages(ns); }}
                              className={`w-12 h-6 rounded-full relative transition-all ${stage.enabled ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'}`}
                            >
                               <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${stage.enabled ? 'right-1' : 'right-7'}`} />
                            </button>
                            <div className="text-right flex-1 mx-4">
                               <h3 className="font-black text-gray-800 dark:text-white text-sm">{stage.label}</h3>
                               <p className="text-[9px] text-gray-400 font-bold">{stage.grades.length} صفوف مضافة</p>
                            </div>
                         </div>

                         {stage.enabled && (
                            <div className="space-y-3 pt-4 border-t dark:border-gray-800">
                               {stage.grades.map((grade: any, gIdx: number) => (
                                  <div key={gIdx} className="flex gap-2 items-center group/grade">
                                     <button onClick={() => removeGrade(sIdx, gIdx)} className="p-2 text-red-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover/grade:opacity-100">
                                        <Trash2 className="w-3.5 h-3.5" />
                                     </button>
                                     <input 
                                       type="text" 
                                       value={grade.name} 
                                       onChange={e => handleGradeNameChange(sIdx, gIdx, e.target.value)}
                                       className="flex-[3] p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-[10px] font-black outline-none focus:ring-1 focus:ring-primary/30 dark:text-white"
                                       placeholder="اسم الصف"
                                     />
                                     <input 
                                       type="text" 
                                       value={grade.manualId || ''} 
                                       onChange={e => { const ns = [...stages]; ns[sIdx].grades[gIdx].manualId = e.target.value; setStages(ns); }}
                                       className="flex-1 min-w-0 p-2.5 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl text-center text-[9px] font-mono outline-none text-blue-500"
                                       placeholder="ID"
                                     />
                                  </div>
                               ))}
                               <button onClick={() => addGrade(sIdx)} className="w-full py-2 border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-xl text-[9px] font-black text-gray-400 hover:text-primary hover:border-primary/20 transition-all flex items-center justify-center gap-2">
                                  <Plus className="w-3.5 h-3.5" /> إضافة صف دراسي
                               </button>
                            </div>
                         )}
                      </div>
                   ))}
                </div>

                <div className="flex gap-3 pt-4">
                   <button onClick={() => setStep(1)} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">السابق</button>
                   <button onClick={() => setStep(3)} className="flex-[2] py-4 bg-gray-900 text-white rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-3">
                      <span>مراجعة نهائية</span>
                      <ChevronLeft className="w-5 h-5" />
                   </button>
                </div>
             </div>
           )}

           {step === 3 && (
             <div className="space-y-6 animate-fade-in pb-10">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/30 p-5 rounded-[2.5rem] flex gap-4">
                   <AlertCircle className="w-8 h-8 text-amber-600 shrink-0" />
                   <div className="text-right">
                      <h4 className="text-xs font-black text-amber-800 dark:text-amber-400 mb-1">تنبيه المراجعة</h4>
                      <p className="text-[9px] text-amber-700 dark:text-amber-500 font-bold leading-relaxed">يرجى مراجعة كافة البيانات قبل الاعتماد. سيتم إنشاء نظام محاسبي وأكاديمي متكامل بناءً على هذه المعطيات.</p>
                   </div>
                </div>

                <div className="bg-white dark:bg-gray-900 p-6 rounded-[3rem] border shadow-xl space-y-6">
                   <div className="flex justify-between items-center">
                      <div className="text-right">
                         <h2 className="text-lg font-black dark:text-white">{schoolData.name}</h2>
                         <p className="text-[10px] text-primary font-bold uppercase tracking-widest">{schoolData.config.curriculum.type} CURRICULUM</p>
                      </div>
                      <div className="w-16 h-16 rounded-[1.5rem] overflow-hidden border-2 border-primary/20 shadow-lg">
                         {schoolData.logo ? <img src={schoolData.logo} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-50 flex items-center justify-center text-gray-300"><Building2 /></div>}
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4 pt-4 border-t dark:border-gray-800">
                      <div className="text-right">
                         <p className="text-[8px] text-gray-400 font-black uppercase">عدد المراحل</p>
                         <p className="text-xs font-black dark:text-white">{stages.filter(s => s.enabled).length}</p>
                      </div>
                      <div className="text-right">
                         <p className="text-[8px] text-gray-400 font-black uppercase">المدينة</p>
                         <p className="text-xs font-black dark:text-white">{schoolData.city || 'غير محدد'}</p>
                      </div>
                   </div>
                </div>

                <button onClick={handleFinalSave} disabled={loading} className="w-full py-6 bg-primary text-white rounded-[2.5rem] font-black text-sm shadow-2xl flex items-center justify-center gap-4 active:scale-95 transition-all">
                   {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Save className="w-6 h-6" /> <span>اعتماد ونشر المدرسة</span></>}
                </button>
             </div>
           )}
        </div>
      ) : (
        /* Identity Preview Mode */
        <div className="flex-1 flex flex-col bg-gray-100 dark:bg-gray-950 p-4 animate-fade-in">
           <div className="flex items-center justify-between mb-6">
              <button onClick={() => setViewMode('form')} className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"><X className="w-5 h-5 text-gray-400" /></button>
              <h3 className="text-xs font-black dark:text-white uppercase tracking-tighter">معاينة واجهة تسجيل الدخول</h3>
              <div className="w-10" />
           </div>

           <div className="flex-1 rounded-[3rem] overflow-hidden relative shadow-2xl border-4 border-white dark:border-gray-800 mx-auto w-full max-w-[320px] aspect-[9/19] bg-white dark:bg-gray-900">
              {/* Fake Mobile UI */}
              <div className="absolute inset-0 flex flex-col">
                 <div className="h-full relative overflow-hidden">
                    {schoolData.branding.login_bg_url ? (
                       <img src={schoolData.branding.login_bg_url} className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                       <div className="absolute inset-0 bg-gray-200 dark:bg-gray-800" />
                    )}
                    <div className="absolute inset-0 bg-black/40" />
                    
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
                       <div className="w-20 h-20 bg-white rounded-[1.5rem] p-3 shadow-2xl mb-6">
                          {schoolData.logo ? <img src={schoolData.logo} className="w-full h-full object-contain" /> : <School className="w-full h-full text-gray-200" />}
                       </div>
                       <h2 className="text-white text-xl font-black text-center mb-2">{schoolData.name || 'اسم المدرسة'}</h2>
                       <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-12">Portal Access</p>
                       
                       <div className="w-full space-y-3">
                          <div className="h-12 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 w-full" />
                          <div className="h-12 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 w-full" />
                          <button 
                             style={{ backgroundColor: schoolData.branding.secondary_color, borderRadius: schoolData.branding.button_radius }}
                             className="w-full h-12 text-white font-black text-xs shadow-lg"
                          >
                             تسجيل الدخول
                          </button>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
           
           <p className="text-center text-[9px] text-gray-400 font-bold mt-6 px-10 leading-relaxed uppercase">هذه المعاينة توضح كيف سيظهر شعار المدرسة وخلفية الدخول وألوان الأزرار للطلاب والموظفين.</p>
        </div>
      )}

      {/* Image Processing Modal */}
      {editingImage && (
         <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[3rem] p-8 shadow-2xl relative">
               <button onClick={() => setEditingImage(null)} className="absolute top-6 left-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors">
                  <X className="w-5 h-5" />
               </button>
               <div className="text-center mb-8">
                  <h3 className="text-xl font-black text-gray-800 dark:text-white">تجهيز الصورة</h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black">Professional Image Studio</p>
               </div>
               <div className={`w-full bg-gray-100 dark:bg-gray-950 rounded-[2.5rem] overflow-hidden border-4 border-gray-50 dark:border-gray-800 flex items-center justify-center relative ${editingImage.type === 'logo' ? 'aspect-square' : 'aspect-[9/16] max-h-[400px]'}`}>
                  <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
               </div>
               <div className="mt-8 space-y-6">
                  <div className="flex justify-between items-center">
                     <span className="text-[10px] font-black text-primary">التكبير: {Math.round(editingImage.scale * 100)}%</span>
                     <input type="range" min="0.5" max="3" step="0.1" value={editingImage.scale} onChange={e => setEditingImage({...editingImage, scale: parseFloat(e.target.value)})} className="w-2/3 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg accent-primary" />
                  </div>
                  {editingImage.type === 'logo' && (
                     <div className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800">
                        <div className="text-right">
                           <h4 className="text-xs font-black">إزالة الخلفية</h4>
                           <p className="text-[8px] text-gray-400">تحويل الشعار إلى شفاف</p>
                        </div>
                        <button onClick={() => setEditingImage({...editingImage, removeBg: !editingImage.removeBg})} className={editingImage.removeBg ? 'text-primary' : 'text-gray-300'}>
                           {editingImage.removeBg ? <ToggleRight className="w-12 h-12" /> : <ToggleLeft className="w-12 h-12" />}
                        </button>
                     </div>
                  )}
                  <button onClick={() => { if(canvasRef.current) canvasRef.current.toBlob(b => b && handleTelegramUpload(b, editingImage.type), 'image/png', 0.9); }} disabled={uploading !== null} className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                     {uploading !== null ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                     <span>حفظ وتطبيق</span>
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Location Picker Modal */}
      <LocationPickerModal isOpen={showLocationPicker} onClose={() => setShowLocationPicker(false)} initialCoords={schoolData.location} onSelect={(lat, lng) => setSchoolData({...schoolData, location: { lat, lng }})} />
    </div>
  );
};

export default AddPrivateSchoolPage;

