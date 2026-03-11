import React, { useState, useEffect, useCallback } from 'react';
import { 
  ArrowRight, BookOpen, Building2, Database, FileText, GraduationCap, 
  Layers, LayoutGrid, Loader2, MessageSquare, MousePointer2, Palette, 
  Plus, Power, Save, Settings, Shield, ToggleLeft, ToggleRight, 
  Users, Video, Wallet, X, Eye, ShieldCheck, History, AlertCircle, RefreshCw, Home, Zap
} from 'lucide-react';
import { ref, onValue, update, serverTimestamp, push, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface UniversityControlPanelProps {
  onBack: () => void;
  onNavigate: (page: string, data?: any) => void;
  userData?: any;
}

const UniversityControlPanel: React.FC<UniversityControlPanelProps> = ({ onBack, onNavigate, userData }) => {
  const { dir, t } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<'features' | 'shortcuts' | 'branding' | 'settings' | 'logs'>('features');
  const [showPreview, setShowPreview] = useState(false);
  const [adminLogs, setAdminLogs] = useState<any[]>([]);
  
  // Telegram Config (Matching TelegramBridge)
  const [botToken] = useState(localStorage.getItem('tg_bot_token') || '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU');
  const [chatId] = useState(localStorage.getItem('tg_chat_id') || '1086351274');

  // Branding State (Design Tokens)
  const [uniBranding, setUniBranding] = useState({
    logo: '',
    primaryColor: '#1e3a8a',
    secondaryColor: '#1e293b',
    accentColor: '#3b82f6',
    institutionName: '',
    fontFamily: 'default'
  });

  // Feature Flags State
  const [features, setFeatures] = useState({
    enable_library: true,
    enable_exams: true,
    enable_live: true,
    enable_chat: true,
    enable_wallet: false,
    enable_ai: true,
    enable_social: true,
    enable_market: false
  });

  const [uiSettings, setUiSettings] = useState({
    primary_color: '#2563eb',
    show_news_ticker: true,
    maintenance_mode: false,
    maintenance_message: ''
  });

  const logAction = useCallback(async (action: string, category: string, oldVal: any, newVal: any) => {
    try {
      const logsRef = ref(db, 'sys/system/admin_logs');
      await push(logsRef, {
        adminUid: userData?.user_id || 'unknown',
        adminName: userData?.display_name || 'System Admin',
        action,
        category,
        oldValue: oldVal,
        newValue: newVal,
        timestamp: Date.now()
      });
    } catch (e) {
      console.error("Log failed", e);
    }
  }, [userData]);

  useEffect(() => {
    const settingsRef = ref(db, 'edu/univ/settings/global_config');
    const unsub = onValue(settingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        if (data.features) setFeatures(data.features);
        if (data.ui) setUiSettings(data.ui);
        if (data.branding) setUniBranding(data.branding);
      }
      setLoading(false);
    });

    const logsRef = ref(db, 'sys/system/admin_logs');
    const unsubLogs = onValue(logsRef, (snap) => {
      if (snap.exists()) {
        const list = Object.values(snap.val()).sort((a: any, b: any) => b.timestamp - a.timestamp).slice(0, 20);
        setAdminLogs(list);
      }
    });

    return () => {
      unsub();
      unsubLogs();
    };
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !botToken || !chatId) return;

    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', file, 'university_global_logo.png');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.telegram.org/bot${botToken}/sendDocument`, true);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
    };

    xhr.onerror = () => {
      alert('فشل الاتصال بخادم الرفع. يرجى التحقق من الشبكة.');
      setUploadProgress(0);
    };

    xhr.onload = async () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.ok) {
          const fId = data.result.document.file_id;
          const fileInfo = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fId}`);
          const fileRes = await fileInfo.json();
          
          if (fileRes.ok) {
              const directUrl = `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`;
              const shortId = `f_uni_${Math.random().toString(36).substring(2, 10)}`;
              
              await update(ref(db, `sys/meta_data/safe_links/${shortId}`), {
                  id: shortId,
                  name: 'University Logo',
                  direct_url: directUrl,
                  category: 'general',
                  timestamp: serverTimestamp()
              });
              const logoUrl = `${window.location.origin}/api/media?f=${shortId}`;
              const oldLogo = uniBranding.logo;
              setUniBranding(prev => ({ ...prev, logo: logoUrl }));
              logAction('UPLOAD_LOGO', 'branding', oldLogo, logoUrl);
              alert('تم رفع شعار الجامعة بنجاح');
          }
        } else {
          alert('فشل الرفع عبر تليجرام: ' + data.description);
        }
      } catch (e) {
        alert('حدث خطأ أثناء معالجة الرفع');
      }
      setUploadProgress(0);
    };
    xhr.send(formData);
  };

  const toggleFeature = (key: keyof typeof features) => {
    const newVal = !features[key];
    setFeatures(prev => ({ ...prev, [key]: newVal }));
  };

  const saveConfiguration = async () => {
    try {
      setSaveLoading(true);
      const snapshotRef = ref(db, 'edu/univ/settings/global_config');
      const snap = await get(snapshotRef);
      const oldData = snap.exists() ? snap.val() : {};

      const newData = {
        features: features,
        ui: uiSettings,
        branding: uniBranding,
        updated_at: Date.now(),
        last_modified_by: userData?.user_id || 'admin'
      };

      await update(snapshotRef, newData);
      await logAction('UPDATE_CONFIG', 'system', oldData, newData);
      alert('تم حفظ إعدادات النظام الجامعي وتوثيق العملية في السجلات');
    } catch (e) {
      alert('حدث خطأ أثناء الحفظ');
    } finally {
      setSaveLoading(false);
    }
  };

  const FeatureToggle = ({ label, icon: Icon, id, color }: any) => (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between group hover:border-primary/30 transition-all shadow-sm">
       <button onClick={() => toggleFeature(id)} className={`transition-all active:scale-90 ${features[id as keyof typeof features] ? 'text-primary' : 'text-gray-300'}`}>
          {features[id as keyof typeof features] ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10" />}
       </button>
       <div className="flex items-center gap-3">
          <div className="text-right">
             <p className="font-black text-xs text-gray-700 dark:text-gray-200">{label}</p>
             <p className={`text-[8px] font-bold ${features[id as keyof typeof features] ? 'text-green-500' : 'text-gray-400'}`}>
               {features[id as keyof typeof features] ? 'مفعل للطلاب' : 'معطل مؤقتاً'}
             </p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${features[id as keyof typeof features] ? color : 'bg-gray-100 dark:bg-gray-700 text-gray-400'}`}>
             <Icon className="w-5 h-5" />
          </div>
       </div>
    </div>
  );

  const ShortcutCard = ({ title, desc, icon: Icon, path, color }: any) => (
    <button onClick={() => onNavigate(path)} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center text-center gap-3 hover:shadow-lg hover:-translate-y-1 transition-all group">
       <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${color} shadow-inner group-hover:scale-110 transition-transform`}>
          <Icon className="w-7 h-7" />
       </div>
       <div>
          <h4 className="font-black text-sm text-gray-800 dark:text-white">{title}</h4>
          <p className="text-[9px] text-gray-400 font-bold mt-1 leading-tight">{desc}</p>
       </div>
    </button>
  );

  const AppPreview = () => (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
       <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl flex flex-col h-[80vh] border-4 border-gray-800 relative">
          <button onClick={() => setShowPreview(false)} className="absolute top-4 left-4 z-50 p-2 bg-black/20 rounded-full text-white"><X className="w-5 h-5" /></button>
          
          {/* Mock Header */}
          <div className="p-6 pb-10 rounded-b-[2.5rem] shadow-lg relative overflow-hidden" style={{ backgroundColor: uniBranding.primaryColor }}>
             <div className="relative z-10 flex justify-between items-center text-white">
                <div className="text-right">
                   <p className="text-[10px] opacity-80">مرحباً بك في</p>
                   <h4 className="font-black text-lg">{uniBranding.institutionName || 'اسم الجامعة'}</h4>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-2xl p-2">
                   {uniBranding.logo ? <img src={uniBranding.logo} className="w-full h-full object-contain" /> : <Building2 className="w-full h-full" />}
                </div>
             </div>
          </div>

          <div className="p-6 flex-1 space-y-4 overflow-y-auto no-scrollbar">
             <div className="grid grid-cols-4 gap-2">
                {[1,2,3,4].map(i => <div key={i} className="aspect-square rounded-xl bg-gray-100 dark:bg-gray-800"></div>)}
             </div>
             <div className="h-32 rounded-3xl animate-pulse" style={{ backgroundColor: uniBranding.secondaryColor }}></div>
             <div className="space-y-2">
                <div className="h-4 w-2/3 bg-gray-100 dark:bg-gray-800 rounded-full"></div>
                <div className="h-4 w-full bg-gray-100 dark:bg-gray-800 rounded-full"></div>
             </div>
             <button className="w-full py-4 rounded-2xl text-white font-black text-sm" style={{ backgroundColor: uniBranding.accentColor }}>زر إجراء تجريبي</button>
          </div>

          {/* Mock Nav */}
          <div className="p-4 border-t dark:border-gray-800 flex justify-around items-center">
             <Home className="w-6 h-6" style={{ color: uniBranding.primaryColor }} />
             <BookOpen className="w-6 h-6 text-gray-300" />
             <MessageSquare className="w-6 h-6 text-gray-300" />
             <Users className="w-6 h-6 text-gray-300" />
          </div>
       </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in relative overflow-y-auto no-scrollbar" dir={dir}>
      {showPreview && <AppPreview />}
      
      {/* Header */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-6 pt-10 rounded-b-[3rem] shadow-2xl relative overflow-hidden mb-6">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
        <div className="relative z-10 flex justify-between items-center">
          <button onClick={onBack} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
            <ArrowRight className={`w-5 h-5 ${dir === 'rtl' ? 'rotate-0' : 'rotate-180'}`} />
          </button>
          <div className="text-right">
            <h1 className="text-xl font-black">التحكم الجامعي الموحد</h1>
            <p className="text-[10px] text-indigo-300 font-black uppercase tracking-widest mt-1">Unified University Control</p>
          </div>
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/20">
             <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="p-4 pt-0">
        
        {/* Navigation Tabs */}
        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6 sticky top-0 z-20 overflow-x-auto no-scrollbar">
           <button onClick={() => setActiveTab('features')} className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'features' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}>
              <MousePointer2 className="w-4 h-4" /> الأزرار
           </button>
           <button onClick={() => setActiveTab('shortcuts')} className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'shortcuts' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}>
              <LayoutGrid className="w-4 h-4" /> الأقسام
           </button>
           <button onClick={() => setActiveTab('branding')} className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'branding' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}>
              <Palette className="w-4 h-4" /> الهوية
           </button>
           <button onClick={() => setActiveTab('settings')} className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'settings' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}>
              <Shield className="w-4 h-4" /> النظام
           </button>
           <button onClick={() => setActiveTab('logs')} className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'logs' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}>
              <History className="w-4 h-4" /> السجلات
           </button>
        </div>

        {loading ? (
           <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-2" />
              <p className="text-xs text-gray-400 font-bold">جاري جلب الإعدادات...</p>
           </div>
        ) : (
           <>
              {/* Tab: Features Manager */}
              {activeTab === 'features' && (
                 <div className="space-y-4 animate-fade-in pb-10">
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-800 flex gap-3 items-center">
                       <Power className="w-6 h-6 text-indigo-600" />
                       <p className="text-[10px] text-indigo-800 dark:text-indigo-300 font-bold leading-relaxed flex-1 text-right">
                          تحكم لحظي في ظهور ميزات التطبيق. سيتم تطبيق التغييرات فور الحفظ على جميع الطلاب.
                       </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                       <FeatureToggle id="enable_library" label="المكتبة الرقمية" icon={BookOpen} color="bg-blue-100 text-blue-600" />
                       <FeatureToggle id="enable_exams" label="نظام الاختبارات" icon={FileText} color="bg-purple-100 text-purple-600" />
                       <FeatureToggle id="enable_live" label="البث المباشر" icon={Video} color="bg-red-100 text-red-600" />
                       <FeatureToggle id="enable_chat" label="المحادثات والمجموعات" icon={MessageSquare} color="bg-green-100 text-green-600" />
                       <FeatureToggle id="enable_ai" label="مساعد الذكاء الاصطناعي" icon={Database} color="bg-indigo-100 text-indigo-600" />
                       <FeatureToggle id="enable_wallet" label="المحفظة المالية" icon={Wallet} color="bg-yellow-100 text-yellow-600" />
                       <FeatureToggle id="enable_social" label="المجتمع والتفاعل" icon={Users} color="bg-pink-100 text-pink-600" />
                       <FeatureToggle id="enable_market" label="سوق الكورسات" icon={Zap} color="bg-orange-100 text-orange-600" />
                    </div>

                    <button 
                      onClick={saveConfiguration} 
                      disabled={saveLoading}
                      className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all mt-4 disabled:opacity-50"
                    >
                       {saveLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                       <span>حفظ إعدادات الميزات</span>
                    </button>
                 </div>
              )}

              {/* Tab: shortcuts */}
              {activeTab === 'shortcuts' && (
                 <div className="grid grid-cols-2 gap-4 animate-fade-in pb-10">
                    <ShortcutCard title="إدارة الجامعات" desc="الهيكل والبيانات" icon={Building2} path="add-university" color="bg-blue-50 text-blue-600" />
                    <ShortcutCard title="شؤون الكادر" desc="التعيينات والصلاحيات" icon={Users} path="staff-management" color="bg-emerald-50 text-emerald-600" />
                    <ShortcutCard title="المحتوى الأكاديمي" desc="المقررات والدروس" icon={Layers} path="course-content-manager" color="bg-purple-50 text-purple-600" />
                    <ShortcutCard title="بيانات الطلاب" desc="السجلات والقيد" icon={GraduationCap} path="student-management" color="bg-orange-50 text-orange-600" />
                    <ShortcutCard title="السجل المالي" desc="الرسوم والرواتب" icon={Wallet} path="university-admin" color="bg-pink-50 text-pink-600" />
                    <ShortcutCard title="البحث العالمي" desc="إيجاد أي سجل" icon={Database} path="admin-logs" color="bg-gray-50 text-gray-600" />
                 </div>
              )}

              {/* Tab: University Branding */}
              {activeTab === 'branding' && (
                 <div className="space-y-6 animate-fade-in pb-10">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-6">
                       <div className="flex justify-between items-center border-b border-gray-50 dark:border-gray-700 pb-4">
                          <button onClick={() => setShowPreview(true)} className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-xl flex items-center gap-2 text-[10px] font-black">
                             <Eye className="w-4 h-4" /> معاينة
                          </button>
                          <div className="text-right">
                             <h3 className="font-black text-sm">الهوية المؤسسية</h3>
                             <p className="text-[9px] text-gray-400 font-bold">White-Label Configuration</p>
                          </div>
                       </div>

                       {/* Inst Name */}
                       <div className="space-y-2">
                          <label className="block text-right text-[10px] font-black text-gray-400 uppercase">اسم المنشأة التعليمية</label>
                          <input 
                            type="text" 
                            value={uniBranding.institutionName} 
                            onChange={e => setUniBranding({...uniBranding, institutionName: e.target.value})}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none focus:ring-1 focus:ring-indigo-500 border border-transparent dark:text-white"
                            placeholder="مثال: جامعة التقنية والعلوم"
                          />
                       </div>

                       {/* Uni Logo */}
                       <div className="space-y-3">
                          <label className="block text-right text-[10px] font-black text-gray-400 uppercase">الشعار الرسمي (PNG)</label>
                          <div className="flex gap-4 items-center">
                             <label className={`flex-1 h-24 bg-gray-50 dark:bg-gray-950 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all cursor-pointer ${uploadProgress > 0 ? 'border-primary' : 'border-gray-200 dark:border-gray-800 hover:border-primary'}`}>
                                {uploadProgress > 0 ? (
                                   <div className="flex flex-col items-center">
                                      <Loader2 className="w-6 h-6 animate-spin text-primary mb-1" />
                                      <span className="text-[10px] font-black text-primary">{uploadProgress}%</span>
                                   </div>
                                ) : (
                                   <>
                                      <Plus className="w-6 h-6 mb-1 text-gray-400" />
                                      <span className="text-[9px] font-black text-gray-400">رفع ملف</span>
                                   </>
                                )}
                                <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={uploadProgress > 0} />
                             </label>
                             {uniBranding.logo && (
                                <div className="w-24 h-24 bg-white border-4 border-gray-50 rounded-3xl p-3 flex items-center justify-center shadow-sm relative group">
                                   <img src={uniBranding.logo} className="w-full h-full object-contain" alt="Uni Logo" />
                                   <button onClick={() => setUniBranding({...uniBranding, logo: ''})} className="absolute -top-2 -right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                      <X className="w-3 h-3" />
                                   </button>
                                </div>
                             )}
                          </div>
                       </div>

                       {/* Colors System */}
                       <div className="grid grid-cols-1 gap-4">
                          {[
                            { key: 'primaryColor', label: 'اللون الرئيسي', desc: 'للعناوين والهيدر' },
                            { key: 'secondaryColor', label: 'اللون الثانوي', desc: 'للبطاقات والبنرات' },
                            { key: 'accentColor', label: 'لون التمييز', desc: 'للأزرار والتفاعل' },
                          ].map(item => (
                             <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-transparent hover:border-indigo-100 dark:hover:border-indigo-900 transition-all">
                                <div className="flex gap-2 items-center">
                                   <input 
                                     type="color" 
                                     value={(uniBranding as any)[item.key]} 
                                     onChange={e => setUniBranding({...uniBranding, [item.key]: e.target.value})} 
                                     className="w-8 h-8 rounded-lg border-none cursor-pointer p-0 bg-transparent" 
                                   />
                                   <span className="text-[10px] font-mono text-gray-400">{(uniBranding as any)[item.key]}</span>
                                </div>
                                <div className="text-right">
                                   <p className="text-[10px] font-black text-gray-700 dark:text-gray-300">{item.label}</p>
                                   <p className="text-[8px] text-gray-400 font-bold">{item.desc}</p>
                                </div>
                             </div>
                          ))}
                       </div>
                    </div>

                    <button onClick={saveConfiguration} className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                       <Save className="w-5 h-5" /> حفظ هوية الجامعة
                    </button>
                 </div>
              )}

              {/* Tab: System Settings */}
              {activeTab === 'settings' && (
                 <div className="space-y-6 animate-fade-in pb-10">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                       <h3 className="text-right text-sm font-black mb-4 flex items-center justify-end gap-2">
                          إعدادات النظام العليا <Shield className="w-5 h-5 text-indigo-500" />
                       </h3>
                       
                       <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl">
                             <button onClick={() => setUiSettings({...uiSettings, show_news_ticker: !uiSettings.show_news_ticker})} className={`transition-colors ${uiSettings.show_news_ticker ? 'text-indigo-600' : 'text-gray-300'}`}>
                                {uiSettings.show_news_ticker ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10" />}
                             </button>
                             <div className="text-right">
                                <span className="text-xs font-black text-gray-700 dark:text-gray-300 block">شريط الأخبار العاجلة</span>
                                <span className="text-[9px] text-gray-400 font-bold">عرض التنبيهات في أعلى الصفحة الرئيسية</span>
                             </div>
                          </div>

                          <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/30">
                             <div className="flex items-center justify-between mb-3">
                                <button onClick={() => setUiSettings({...uiSettings, maintenance_mode: !uiSettings.maintenance_mode})} className={`transition-colors ${uiSettings.maintenance_mode ? 'text-red-500' : 'text-gray-300'}`}>
                                   {uiSettings.maintenance_mode ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10" />}
                                </button>
                                <div className="text-right">
                                   <span className="text-xs font-black text-red-600 dark:text-red-400 block">وضع الصيانة الكامل</span>
                                   <span className="text-[9px] text-red-400 font-bold">إغلاق المنصة أمام جميع الطلاب</span>
                                </div>
                             </div>
                             {uiSettings.maintenance_mode && (
                                <textarea 
                                  value={uiSettings.maintenance_message}
                                  onChange={e => setUiSettings({...uiSettings, maintenance_message: e.target.value})}
                                  placeholder="اكتب رسالة تظهر للطلاب (سبب الصيانة، موعد العودة)..."
                                  className="w-full p-3 bg-white dark:bg-gray-900 rounded-xl text-right text-xs font-bold outline-none border border-red-100 dark:border-red-800 dark:text-white"
                                  rows={3}
                                />
                             )}
                          </div>
                       </div>
                    </div>

                    <button onClick={saveConfiguration} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                       <Save className="w-5 h-5" /> تطبيق التغييرات العليا
                    </button>
                 </div>
              )}

              {/* Tab: Logs */}
              {activeTab === 'logs' && (
                 <div className="space-y-4 animate-fade-in pb-10">
                    <div className="bg-gray-900 rounded-[2rem] p-5 text-white flex items-center justify-between border-b-4 border-indigo-500">
                       <History className="w-8 h-8 text-indigo-400" />
                       <div className="text-right">
                          <h3 className="font-black text-sm uppercase tracking-widest">سجل العمليات الإدارية</h3>
                          <p className="text-[9px] text-white/40">Audit Trail & Security Logs</p>
                       </div>
                    </div>

                    <div className="space-y-2">
                       {adminLogs.map((log, idx) => (
                          <div key={idx} className="bg-white dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-start gap-3">
                             <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${log.action.includes('UPDATE') ? 'bg-blue-50 text-blue-500' : 'bg-orange-50 text-orange-500'}`}>
                                {log.action.includes('UPLOAD') ? <RefreshCw className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
                             </div>
                             <div className="flex-1 text-right">
                                <div className="flex justify-between items-center mb-1">
                                   <span className="text-[8px] text-gray-400 font-mono">{new Date(log.timestamp).toLocaleString('ar-EG')}</span>
                                   <h4 className="text-[10px] font-black text-gray-800 dark:text-white">{log.adminName}</h4>
                                </div>
                                <p className="text-[9px] text-gray-500 font-bold">قام بـ: <span className="text-indigo-500">{log.action}</span> في قسم {log.category}</p>
                             </div>
                          </div>
                       ))}
                       {adminLogs.length === 0 && (
                          <div className="text-center py-20 opacity-30">
                             <AlertCircle className="w-12 h-12 mx-auto mb-2" />
                             <p className="text-xs font-black">لا توجد سجلات حالياً</p>
                          </div>
                       )}
                    </div>
                 </div>
              )}
           </>
        )}
      </div>
    </div>
  );
};

export default UniversityControlPanel;
