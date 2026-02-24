import React, { useState, useEffect } from 'react';
import { ArrowRight, BookOpen, Building2, Database, FileText, GraduationCap, Layers, LayoutGrid, Loader2, MessageSquare, MousePointer2, Palette, Plus, Power, Save, Settings, Shield, ToggleLeft, ToggleRight, Users, Video, Wallet, X } from 'lucide-react';
import { ref, onValue, update } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface UniversityControlPanelProps {
  onBack: () => void;
  onNavigate: (page: string, data?: any) => void;
}

const UniversityControlPanel: React.FC<UniversityControlPanelProps> = ({ onBack, onNavigate }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<'features' | 'shortcuts' | 'branding' | 'settings'>('features');
  
  // Telegram Config (Matching TelegramBridge)
  const [botToken] = useState(localStorage.getItem('tg_bot_token') || '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU');
  const [chatId] = useState(localStorage.getItem('tg_chat_id') || '1086351274');

  // Branding State
  const [uniBranding, setUniBranding] = useState({
    logo: '',
    primaryColor: '#1e3a8a',
    secondaryColor: '#1e293b',
    institutionName: ''
  });

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !botToken || !chatId) return;

    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', file, 'university_global_logo.png');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.telegram.org/bot${botToken}/sendDocument`, true);

    xhr.upload.onprogress = (ev) => {
      if (e.lengthComputable) setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
    };

    xhr.onload = async () => {
      const data = JSON.parse(xhr.responseText);
      if (data.ok) {
        const fId = data.result.document.file_id;
        const fileInfo = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fId}`);
        const fileRes = await fileInfo.json();
        
        if (fileRes.ok) {
            const directUrl = `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`;
            const shortId = `f_uni_${Math.random().toString(36).substring(2, 10)}`;
            
            await update(ref(db, `meta_data/safe_links/${shortId}`), {
                id: shortId,
                name: 'University Logo',
                direct_url: directUrl,
                category: 'general',
                timestamp: serverTimestamp()
            });
            setUniBranding(prev => ({ ...prev, logo: `${window.location.origin}/media?f=${shortId}` }));
            alert('تم رفع شعار الجامعة بنجاح');
        }
      }
      setUploadProgress(0);
    };
    xhr.send(formData);
  };

  // Feature Flags State (The "Buttons" Management)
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
    maintenance_mode: false
  });

  useEffect(() => {
    const settingsRef = ref(db, 'univ/settings/global_config');
    const unsub = onValue(settingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        if (data.features) setFeatures(data.features);
        if (data.ui) setUiSettings(data.ui);
        if (data.branding) setUniBranding(data.branding);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const toggleFeature = (key: keyof typeof features) => {
    setFeatures(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const saveConfiguration = async () => {
    try {
      setLoading(true);
      await update(ref(db, 'univ/settings/global_config'), {
        features: features,
        ui: uiSettings,
        branding: uniBranding,
        updated_at: Date.now()
      });
      alert('تم حفظ إعدادات النظام الجامعي بنجاح');
    } catch (e) {
      alert('حدث خطأ أثناء الحفظ');
    } finally {
      setLoading(false);
    }
  };

  const FeatureToggle = ({ label, icon: Icon, id, color }: any) => (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between group hover:border-primary/30 transition-all">
       <button onClick={() => toggleFeature(id)} className={`transition-colors ${features[id as keyof typeof features] ? 'text-primary' : 'text-gray-300'}`}>
          {features[id as keyof typeof features] ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10" />}
       </button>
       <div className="flex items-center gap-3">
          <div className="text-right">
             <p className="font-bold text-sm text-gray-700 dark:text-gray-200">{label}</p>
             <p className="text-[9px] text-gray-400">{features[id as keyof typeof features] ? 'نشط' : 'معطل'}</p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${features[id as keyof typeof features] ? color : 'bg-gray-100 text-gray-400'}`}>
             <Icon className="w-5 h-5" />
          </div>
       </div>
    </div>
  );

  const ShortcutCard = ({ title, desc, icon: Icon, path, color }: any) => (
    <button onClick={() => onNavigate(path)} className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center text-center gap-3 hover:shadow-lg hover:-translate-y-1 transition-all">
       <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${color} shadow-inner`}>
          <Icon className="w-7 h-7" />
       </div>
       <div>
          <h4 className="font-black text-sm text-gray-800 dark:text-white">{title}</h4>
          <p className="text-[9px] text-gray-400 font-bold mt-1">{desc}</p>
       </div>
    </button>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 animate-fade-in relative overflow-y-auto no-scrollbar" dir={dir}>
      
      {/* Header */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-6 pt-10 rounded-b-[3rem] shadow-2xl relative overflow-hidden mb-6">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
        <div className="relative z-10 flex justify-between items-center">
          <button onClick={onBack} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
            <ArrowRight className="w-5 h-5 rotate-180" />
          </button>
          <div className="text-right">
            <h1 className="text-xl font-black">التحكم الجامعي الموحد</h1>
            <p className="text-[10px] text-indigo-300 font-black uppercase tracking-widest mt-1">Unified University Control</p>
          </div>
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/20">
             <Settings className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="p-4 pt-0">
        
        {/* Navigation Tabs */}
        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm mb-6 sticky top-0 z-20">
           <button onClick={() => setActiveTab('features')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'features' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400'}`}>
              <MousePointer2 className="w-4 h-4" /> إدارة الأزرار
           </button>
           <button onClick={() => setActiveTab('shortcuts')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'shortcuts' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400'}`}>
              <LayoutGrid className="w-4 h-4" /> الأقسام
           </button>
           <button onClick={() => setActiveTab('branding')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'branding' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400'}`}>
              <Palette className="w-4 h-4" /> هوية الجامعة
           </button>
           <button onClick={() => setActiveTab('settings')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'settings' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400'}`}>
              <Shield className="w-4 h-4" /> النظام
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
                 <div className="space-y-4 animate-fade-in">
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-800 flex gap-3 items-center">
                       <Power className="w-6 h-6 text-indigo-600" />
                       <p className="text-[10px] text-indigo-800 dark:text-indigo-300 font-bold leading-relaxed flex-1 text-right">
                          هنا يمكنك التحكم في ظهور وإخفاء الأزرار والخدمات في تطبيقات الطلاب والأساتذة بشكل مركزي.
                       </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                       <FeatureToggle id="enable_library" label="المكتبة الرقمية" icon={BookOpen} color="bg-blue-100 text-blue-600" />
                       <FeatureToggle id="enable_exams" label="نظام الاختبارات" icon={FileText} color="bg-purple-100 text-purple-600" />
                       <FeatureToggle id="enable_live" label="البث المباشر" icon={Video} color="bg-red-100 text-red-600" />
                       <FeatureToggle id="enable_chat" label="المحادثات والمجموعات" icon={MessageSquare} color="bg-green-100 text-green-600" />
                       <FeatureToggle id="enable_ai" label="مساعد الذكاء الاصطناعي" icon={Database} color="bg-indigo-100 text-indigo-600" />
                       <FeatureToggle id="enable_wallet" label="المحفظة المالية" icon={Wallet} color="bg-yellow-100 text-yellow-600" />
                    </div>

                    <button onClick={saveConfiguration} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all mt-4">
                       <Save className="w-5 h-5" /> حفظ إعدادات الأزرار
                    </button>
                 </div>
              )}

              {/* Tab: shortcuts */}
              {activeTab === 'shortcuts' && (
                 <div className="grid grid-cols-2 gap-4 animate-fade-in">
                    <ShortcutCard title="إدارة الجامعات" desc="الهيكل والبيانات" icon={Building2} path="add-university" color="bg-blue-50 text-blue-600" />
                    <ShortcutCard title="شؤون الكادر" desc="التعيينات والصلاحيات" icon={Users} path="staff-management" color="bg-emerald-50 text-emerald-600" />
                    <ShortcutCard title="المحتوى الأكاديمي" desc="المقررات والدروس" icon={Layers} path="course-content-manager" color="bg-purple-50 text-purple-600" />
                    <ShortcutCard title="بيانات الطلاب" desc="السجلات والقيد" icon={GraduationCap} path="student-management" color="bg-orange-50 text-orange-600" />
                    <ShortcutCard title="السجل المالي" desc="الرسوم والرواتب" icon={Wallet} path="university-admin" color="bg-pink-50 text-pink-600" />
                    <ShortcutCard title="سجلات النظام" desc="تتبع العمليات" icon={Database} path="admin-logs" color="bg-gray-50 text-gray-600" />
                 </div>
              )}

              {/* Tab: University Branding */}
              {activeTab === 'branding' && (
                 <div className="space-y-6 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-6">
                       <div className="text-right border-b border-gray-50 dark:border-gray-700 pb-4">
                          <h3 className="font-black text-sm">الهوية المؤسسية للجامعة</h3>
                          <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Global Branding Framework</p>
                       </div>

                       {/* Uni Logo */}
                       <div className="space-y-3">
                          <label className="block text-right text-[10px] font-black text-gray-400 uppercase">شعار الجامعة الرسمي</label>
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
                                      <span className="text-[9px] font-black text-gray-400">تغيير الشعار</span>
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

                       {/* Primary Color */}
                       <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl">
                          <div className="flex gap-2">
                             {['#1e3a8a', '#111827', '#1e293b', '#0f172a'].map(c => (
                                <button key={c} onClick={() => setUniBranding({...uniBranding, primaryColor: c})} className={`w-6 h-6 rounded-full border-2 ${uniBranding.primaryColor === c ? 'border-gray-900 scale-110' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                             ))}
                             <input type="color" value={uniBranding.primaryColor} onChange={e => setUniBranding({...uniBranding, primaryColor: e.target.value})} className="w-6 h-6 rounded-full border-none cursor-pointer" />
                          </div>
                          <div className="text-right">
                             <p className="text-[10px] font-black text-gray-700 dark:text-gray-300">اللون الأساسي للجامعة</p>
                             <p className="text-[8px] text-gray-400 font-mono">{uniBranding.primaryColor}</p>
                          </div>
                       </div>

                       {/* Secondary Color */}
                       <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl">
                          <div className="flex gap-2">
                             {['#3b82f6', '#10b981', '#f59e0b', '#ef4444'].map(c => (
                                <button key={c} onClick={() => setUniBranding({...uniBranding, secondaryColor: c})} className={`w-6 h-6 rounded-full border-2 ${uniBranding.secondaryColor === c ? 'border-gray-900 scale-110' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                             ))}
                             <input type="color" value={uniBranding.secondaryColor} onChange={e => setUniBranding({...uniBranding, secondaryColor: e.target.value})} className="w-6 h-6 rounded-full border-none cursor-pointer" />
                          </div>
                          <div className="text-right">
                             <p className="text-[10px] font-black text-gray-700 dark:text-gray-300">اللون الثانوي للجامعة</p>
                             <p className="text-[8px] text-gray-400 font-mono">{uniBranding.secondaryColor}</p>
                          </div>
                       </div>
                    </div>

                    <button onClick={saveConfiguration} className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                       <Save className="w-5 h-5" /> حفظ هوية الجامعة
                    </button>
                 </div>
              )}

              {/* Tab: System Settings */}
              {activeTab === 'settings' && (
                 <div className="space-y-6 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                       <h3 className="text-right text-sm font-black mb-4 flex items-center gap-2">
                          <Palette className="w-5 h-5 text-indigo-500" /> المظهر العام
                       </h3>
                       
                       <div className="space-y-4">
                          <div>
                             <label className="block text-right text-[10px] font-bold text-gray-400 mb-2">اللون الأساسي للنظام</label>
                             <div className="flex gap-2 justify-end">
                                {['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'].map(color => (
                                   <button 
                                     key={color}
                                     onClick={() => setUiSettings({...uiSettings, primary_color: color})}
                                     className={`w-8 h-8 rounded-full border-2 transition-all ${uiSettings.primary_color === color ? 'border-gray-900 scale-110' : 'border-transparent'}`}
                                     style={{ backgroundColor: color }}
                                   />
                                ))}
                             </div>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-xl">
                             <button onClick={() => setUiSettings({...uiSettings, show_news_ticker: !uiSettings.show_news_ticker})} className={`transition-colors ${uiSettings.show_news_ticker ? 'text-green-500' : 'text-gray-300'}`}>
                                {uiSettings.show_news_ticker ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                             </button>
                             <span className="text-xs font-bold text-gray-600 dark:text-gray-300">شريط الأخبار العاجلة</span>
                          </div>

                          <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                             <button onClick={() => setUiSettings({...uiSettings, maintenance_mode: !uiSettings.maintenance_mode})} className={`transition-colors ${uiSettings.maintenance_mode ? 'text-red-500' : 'text-gray-300'}`}>
                                {uiSettings.maintenance_mode ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                             </button>
                             <span className="text-xs font-bold text-red-600 dark:text-red-400">وضع الصيانة (إيقاف النظام)</span>
                          </div>
                       </div>
                    </div>

                    <button onClick={saveConfiguration} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                       <Save className="w-5 h-5" /> حفظ إعدادات النظام
                    </button>
                 </div>
              )}
           </>
        )}
      </div>
    </div>
  );
};

export default UniversityControlPanel;
