import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Upload, Image as ImageIcon, Layout, Type, 
  Settings2, Activity, Save, RefreshCcw, Bell, Power, 
  AlertTriangle, History, Palette, Globe, Smartphone, 
  Trash2, ChevronLeft, ChevronRight, Loader2, CheckCircle2, LogOut, Code
} from 'lucide-react';
import { db, ref, onValue, set, update, serverTimestamp } from '../../firebase';
import { MEDIA_CONFIG } from '../../constants/mediaConfig';

interface SystemSettingsPageProps {
  onBack: () => void;
}

interface AppSettings {
  appName: string;
  version: string;
  updateDescription: string;
  notifyUsers: boolean;
  maintenance: {
    active: boolean;
    type: 'full' | 'registration';
    message: string;
    endTime?: any;
    timestamp?: number;
  };
  tgDeobfuscate: boolean;
  primaryColor: string;
  secondaryColor: string;
  branding: {
    iconTransparent: string;
    iconWhite: string;
    officialBanner: string;
    textLogo: string;
  };
}

const SystemSettingsPage: React.FC<SystemSettingsPageProps> = ({ onBack }) => {
  const [showPageTracer, setShowPageTracer] = useState(localStorage.getItem('dev_page_tracer') === 'true');
  
  const togglePageTracer = () => {
    const newVal = !showPageTracer;
    setShowPageTracer(newVal);
    localStorage.setItem('dev_page_tracer', String(newVal));
    window.dispatchEvent(new Event('storage')); // Trigger update in App.tsx
  };

  const [settings, setSettings] = useState<AppSettings>({
    appName: 'ClassEdu',
    version: '1.0.0',
    updateDescription: '',
    notifyUsers: false,
    maintenance: {
      active: false,
      type: 'full',
      message: 'النظام في وضع الصيانة حالياً. سنعود قريباً.',
      endTime: ''
    },
    tgDeobfuscate: localStorage.getItem('tg_deobfuscate') === 'true',
    primaryColor: '#000000',
    secondaryColor: '#ffffff',
    branding: {
      iconTransparent: '',
      iconWhite: '',
      officialBanner: '',
      textLogo: '',
    }
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [logs, setLogs] = useState<any[]>([]);

  // Telegram Config (Static for branding bridge)
  const TG_CONFIG = {
    botToken: MEDIA_CONFIG.BOT_TOKEN,
    chatId: MEDIA_CONFIG.CHAT_ID
  };

  useEffect(() => {
    const settingsRef = ref(db, 'sys/system/settings');
    const unsubscribe = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setSettings(prev => ({ 
          ...prev, 
          ...data,
          branding: {
            ...prev.branding,
            ...(data.branding || {})
          }
        }));
      }
      setLoading(false);
    });

    const logsRef = ref(db, 'sys/system/logs');
    const logsUnsubscribe = onValue(logsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const logsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        })).sort((a, b) => b.timestamp - a.timestamp);
        setLogs(logsList.slice(0, 10));
      }
    });

    return () => {
      unsubscribe();
      logsUnsubscribe();
    };
  }, []);

  const generateSafeLink = async (fileName: string, tgFileId: string, directUrl: string) => {
    try {
        const shortId = `brand_${Math.random().toString(36).substring(2, 10)}`;
        const safeLinkPath = `sys/meta_data/safe_links/${shortId}`;
        const safeLinkData = {
            id: shortId,
            name: fileName,
            direct_url: directUrl,
            tele_file_id: tgFileId,
            category: 'branding',
            target_id: 'system',
            timestamp: serverTimestamp()
        };
        
        await set(ref(db, safeLinkPath), safeLinkData);
        return `${window.location.origin}/media?f=${shortId}`;
    } catch (e) {
        console.error("Safe Link Error:", e);
        return null;
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const finalSettings = {
        ...settings,
        maintenance: {
          ...settings.maintenance,
          endTime: settings.maintenance.endTime ? new Date(settings.maintenance.endTime).getTime() : '',
          timestamp: Date.now()
        }
      };
      await set(ref(db, 'sys/system/settings'), finalSettings);
      
      const logId = Date.now().toString();
      const newLogRef = ref(db, `sys/system/logs/${logId}`);
      await set(newLogRef, {
        action: 'تحديث إعدادات النظام',
        timestamp: Date.now(),
        user: 'المشرف العام'
      });
      
      alert('تم حفظ الإعدادات بنجاح');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('حدث خطأ أثناء حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: keyof AppSettings['branding']) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(type);
    
    const formData = new FormData();
    formData.append('chat_id', TG_CONFIG.chatId);
    formData.append('document', file);

    try {
      const response = await fetch(`https://api.telegram.org/bot${TG_CONFIG.botToken}/sendDocument`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      
      if (data.ok) {
        const result = data.result.document;
        const fId = result.file_id;
        
        const fileInfo = await fetch(`https://api.telegram.org/bot${TG_CONFIG.botToken}/getFile?file_id=${fId}`);
        const fileRes = await fileInfo.json();
        
        if (fileRes.ok) {
            const directUrl = `https://api.telegram.org/file/bot${TG_CONFIG.botToken}/${fileRes.result.file_path}`;
            const safeUrl = await generateSafeLink(file.name, fId, directUrl);
            
            if (safeUrl) {
                setSettings(prev => ({
                    ...prev,
                    branding: {
                        ...prev.branding,
                        [type]: safeUrl
                    }
                }));
                // Auto save for branding images
                const brandingRef = ref(db, `sys/system/settings/branding/${type}`);
                await set(brandingRef, safeUrl);
            }
        }
      } else {
        alert(`فشل الرفع عبر الجسر: ${data.description}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('خطأ في الاتصال بجسر تيليجرام');
    } finally {
      setUploading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-gray-500 font-bold">جاري تحميل الإعدادات...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24 font-sans text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30 p-4 shadow-sm backdrop-blur-md bg-white/80">
        <div className="flex justify-between items-center max-w-lg mx-auto">
          <div className="flex gap-2">
            <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
              <ChevronRight className="w-6 h-6 text-gray-600" />
            </button>
            <button 
              onClick={() => { localStorage.removeItem('classedu_user'); window.location.reload(); }}
              className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-all"
              title="تسجيل الخروج"
            >
              <LogOut className="w-6 h-6" />
            </button>
          </div>
          <div className="text-center">
            <h1 className="text-lg font-black text-gray-800">إعدادات الهوية والنظام</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">System Branding & Control</p>
          </div>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="bg-primary text-white p-2 rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all disabled:opacity-50"
          >
            {saving ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-6">
        
        {/* Visual Identity Section */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-50 text-blue-500 rounded-xl">
              <ImageIcon className="w-5 h-5" />
            </div>
            <h2 className="font-black text-gray-800">إدارة الهوية البصرية</h2>
          </div>

          <div className="space-y-6">
            {/* Transparent Icon */}
            <div className="space-y-3">
              <label className="text-xs font-black text-gray-500 block">أيقونة بخلفية شفافة (PNG)</label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-100 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden relative group">
                  {settings.branding.iconTransparent ? (
                    <img src={settings.branding.iconTransparent} className="w-full h-full object-contain" alt="icon" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-gray-300" />
                  )}
                  {uploading === 'iconTransparent' && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <RefreshCcw className="w-5 h-5 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <label className="flex-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-gray-400" />
                  <span className="text-xs font-bold text-gray-600">اختر صورة</span>
                  <input type="file" className="hidden" accept="image/png" onChange={(e) => handleFileUpload(e, 'iconTransparent')} />
                </label>
              </div>
              <p className="text-[9px] text-gray-400">تستخدم في شاشة البداية، الواجهة العلوية، والإشعارات.</p>
            </div>

            {/* White Icon */}
            <div className="space-y-3">
              <label className="text-xs font-black text-gray-500 block">أيقونة بخلفية بيضاء</label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-white rounded-2xl border border-gray-200 flex items-center justify-center overflow-hidden relative shadow-sm">
                  {settings.branding.iconWhite ? (
                    <img src={settings.branding.iconWhite} className="w-full h-full object-contain" alt="icon" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-gray-300" />
                  )}
                  {uploading === 'iconWhite' && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <RefreshCcw className="w-5 h-5 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <label className="flex-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-gray-400" />
                  <span className="text-xs font-bold text-gray-600">اختر صورة</span>
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'iconWhite')} />
                </label>
              </div>
              <p className="text-[9px] text-gray-400">تستخدم في المتجر وشاشة التحميل.</p>
            </div>

            {/* Official Banner */}
            <div className="space-y-3">
              <label className="text-xs font-black text-gray-500 block">البانر الرسمي (Logo + Text)</label>
              <div className="w-full h-32 bg-gray-100 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden relative">
                {settings.branding.officialBanner ? (
                  <img src={settings.branding.officialBanner} className="w-full h-full object-cover" alt="banner" />
                ) : (
                  <div className="text-center">
                    <ImageIcon className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <span className="text-[10px] text-gray-400 font-bold">الأبعاد الموصى بها 1200x400</span>
                  </div>
                )}
                {uploading === 'officialBanner' && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <RefreshCcw className="w-6 h-6 text-white animate-spin" />
                  </div>
                )}
              </div>
              <label className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-gray-400" />
                <span className="text-xs font-bold text-gray-600">تحديث البانر</span>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'officialBanner')} />
              </label>
            </div>

            {/* Text Logo */}
            <div className="space-y-3">
              <label className="text-xs font-black text-gray-500 block">نص الشعار (Text Only Image)</label>
              <div className="w-full h-20 bg-gray-100 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden relative">
                {settings.branding.textLogo ? (
                  <img src={settings.branding.textLogo} className="h-12 object-contain" alt="text logo" />
                ) : (
                  <Type className="w-8 h-8 text-gray-300" />
                )}
                {uploading === 'textLogo' && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <RefreshCcw className="w-5 h-5 text-white animate-spin" />
                  </div>
                )}
              </div>
              <label className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-gray-400" />
                <span className="text-xs font-bold text-gray-600">رفع النص كصورة</span>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'textLogo')} />
              </label>
            </div>
          </div>
        </section>

        {/* Dynamic Project Name */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-50 text-purple-500 rounded-xl">
              <Type className="w-5 h-5" />
            </div>
            <h2 className="font-black text-gray-800">اسم المشروع</h2>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <input 
                type="text" 
                value={settings.appName}
                onChange={(e) => setSettings({...settings, appName: e.target.value})}
                placeholder="مثال: ClassEdu"
                className="w-full bg-gray-50 border border-gray-200 py-4 px-4 rounded-2xl text-right font-black text-gray-800 focus:outline-none focus:border-primary transition-all"
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-bold">App Name</span>
            </div>
            <p className="text-[10px] text-gray-400 leading-relaxed px-2">
              تغيير اسم التطبيق سيؤدي لتحديثه تلقائياً في شاشة تسجيل الدخول، العناوين، والفوتر.
            </p>
          </div>
        </section>

        {/* Colors Section */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-pink-50 text-pink-500 rounded-xl">
              <Palette className="w-5 h-5" />
            </div>
            <h2 className="font-black text-gray-800">هوية الألوان</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 block px-2">اللون الرئيسي</label>
              <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-200">
                <input 
                  type="color" 
                  value={settings.primaryColor}
                  onChange={(e) => setSettings({...settings, primaryColor: e.target.value})}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <span className="text-[10px] font-mono font-bold text-gray-600 uppercase">{settings.primaryColor}</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 block px-2">اللون الثانوي</label>
              <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-200">
                <input 
                  type="color" 
                  value={settings.secondaryColor}
                  onChange={(e) => setSettings({...settings, secondaryColor: e.target.value})}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <span className="text-[10px] font-mono font-bold text-gray-600 uppercase">{settings.secondaryColor}</span>
              </div>
            </div>
          </div>
        </section>

        {/* App Version Section */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-green-50 text-green-500 rounded-xl">
              <Smartphone className="w-5 h-5" />
            </div>
            <h2 className="font-black text-gray-800">إصدار التطبيق</h2>
          </div>

          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1 space-y-2">
                <label className="text-[10px] font-black text-gray-400 px-2">رقم الإصدار</label>
                <input 
                  type="text" 
                  value={settings.version}
                  onChange={(e) => setSettings({...settings, version: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 py-3 px-4 rounded-xl font-bold text-gray-700"
                />
              </div>
              <div className="flex items-end pb-1">
                <div className="bg-green-100 text-green-600 px-3 py-1.5 rounded-lg text-[10px] font-black">
                  الحالي: v{settings.version}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 px-2">وصف التحديث (What's New)</label>
              <textarea 
                value={settings.updateDescription}
                onChange={(e) => setSettings({...settings, updateDescription: e.target.value})}
                placeholder="اكتب التغييرات الجديدة هنا..."
                rows={3}
                className="w-full bg-gray-50 border border-gray-200 p-4 rounded-2xl text-xs font-bold text-gray-600 focus:outline-none"
              ></textarea>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-xl shadow-sm">
                  <Bell className={`w-4 h-4 ${settings.notifyUsers ? 'text-primary' : 'text-gray-400'}`} />
                </div>
                <div>
                  <span className="block text-xs font-black text-gray-800">تنبيه المستخدمين</span>
                  <span className="text-[9px] text-gray-400">إرسال إشعار بوجود تحديث جديد</span>
                </div>
              </div>
              <button 
                onClick={() => setSettings({...settings, notifyUsers: !settings.notifyUsers})}
                className={`w-12 h-6 rounded-full transition-all relative ${settings.notifyUsers ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.notifyUsers ? 'right-7' : 'right-1'}`}></div>
              </button>
            </div>
          </div>
        </section>

        {/* Maintenance Mode Section */}
        <section className="bg-red-50/50 rounded-[2.5rem] p-6 shadow-sm border border-red-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 text-red-600 rounded-xl">
                <Power className="w-5 h-5" />
              </div>
              <h2 className="font-black text-red-800">وضع الصيانة</h2>
            </div>
            <button 
              onClick={() => setSettings({...settings, maintenance: { ...settings.maintenance, active: !settings.maintenance.active }})}
              className={`w-14 h-7 rounded-full transition-all relative ${settings.maintenance.active ? 'bg-red-600' : 'bg-gray-300'}`}
            >
              <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${settings.maintenance.active ? 'right-8' : 'right-1'}`}></div>
            </button>
          </div>

          <div className={`space-y-4 transition-all ${settings.maintenance.active ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <div className="bg-white p-4 rounded-2xl border border-red-100 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-1" />
                <p className="text-[10px] text-red-600 font-bold leading-relaxed">
                  عند تفعيل هذا الوضع، سيتم منع جميع الطلاب والزوار من دخول المنصة. المشرفين والعميد يمكنهم الدخول بشكل طبيعي.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 px-2">رسالة الصيانة للمستخدمين</label>
                <textarea 
                  value={settings.maintenance.message}
                  onChange={(e) => setSettings({...settings, maintenance: { ...settings.maintenance, message: e.target.value }})}
                  className="w-full bg-gray-50 border border-gray-100 p-3 rounded-xl text-xs font-bold text-gray-600"
                  rows={2}
                ></textarea>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 px-2">الوقت التقريبي للعودة (اختياري)</label>
                <input 
                  type="datetime-local" 
                  value={settings.maintenance.endTime ? (typeof settings.maintenance.endTime === 'number' ? new Date(settings.maintenance.endTime).toISOString().slice(0, 16) : settings.maintenance.endTime) : ''}
                  onChange={(e) => setSettings({...settings, maintenance: { ...settings.maintenance, endTime: e.target.value }})}
                  className="w-full bg-gray-50 border border-gray-100 py-3 px-4 rounded-xl text-xs font-bold text-gray-600"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Developer Tools */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gray-900 text-white rounded-xl">
              <Code className="w-5 h-5" />
            </div>
            <h2 className="font-black text-gray-800">أدوات المطورين</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-xl shadow-sm text-orange-500">
                  <ShieldCheck className={`w-4 h-4 ${settings.tgDeobfuscate ? 'text-orange-500' : 'text-gray-400'}`} />
                </div>
                <div>
                  <span className="block text-xs font-black text-gray-800">استخراج روابط تيليجرام مباشرة</span>
                  <span className="text-[9px] text-gray-400">تحويل روابط /media لروابط api.telegram مباشرة</span>
                </div>
              </div>
              <button 
                onClick={() => {
                   const newVal = !settings.tgDeobfuscate;
                   setSettings({...settings, tgDeobfuscate: newVal});
                   localStorage.setItem('tg_deobfuscate', String(newVal));
                }}
                className={`w-12 h-6 rounded-full transition-all relative ${settings.tgDeobfuscate ? 'bg-orange-500' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.tgDeobfuscate ? 'right-7' : 'right-1'}`}></div>
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-xl shadow-sm">
                  <Activity className={`w-4 h-4 ${showPageTracer ? 'text-primary' : 'text-gray-400'}`} />
                </div>
                <div>
                  <span className="block text-xs font-black text-gray-800">متتبع الصفحات (Page Tracer)</span>
                  <span className="text-[9px] text-gray-400">إظهار اسم ملف الصفحة الحالي في ملصق عائم</span>
                </div>
              </div>
              <button 
                onClick={togglePageTracer}
                className={`w-12 h-6 rounded-full transition-all relative ${showPageTracer ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${showPageTracer ? 'right-7' : 'right-1'}`}></div>
              </button>
            </div>
          </div>
        </section>

        {/* System Logs */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 text-gray-600 rounded-xl">
                <History className="w-5 h-5" />
              </div>
              <h2 className="font-black text-gray-800">سجل التغييرات</h2>
            </div>
            <span className="text-[10px] font-black text-gray-400">آخر 10 عمليات</span>
          </div>

          <div className="space-y-3">
            {logs.length > 0 ? logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="text-right">
                  <span className="block text-[11px] font-black text-gray-700">{log.action}</span>
                  <span className="text-[9px] text-gray-400">{new Date(log.timestamp).toLocaleString('ar-SA')}</span>
                </div>
                <div className="text-left">
                  <span className="text-[9px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">{log.user}</span>
                </div>
              </div>
            )) : (
              <p className="text-center py-6 text-gray-400 text-xs italic">لا توجد سجلات حالياً</p>
            )}
          </div>
        </section>

        {/* Beta Mode Toggle */}
        <div className="flex items-center justify-between p-6 bg-gray-900 rounded-[2.5rem] shadow-xl text-white">
          <div className="flex items-center gap-4">
             <div className="p-3 bg-white/10 rounded-2xl">
                <Activity className="w-5 h-5 text-primary" />
             </div>
             <div>
                <span className="block text-sm font-black">وضع الإصدار التجريبي (Beta)</span>
                <span className="text-[9px] text-white/40">يسمح بالدخول لمستخدمين محددين فقط</span>
             </div>
          </div>
          <button className="w-12 h-6 bg-white/20 rounded-full relative">
            <div className="absolute top-1 right-1 w-4 h-4 bg-white rounded-full"></div>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="pt-6 grid grid-cols-1 gap-4">
          <button 
            onClick={handleSave}
            disabled={saving}
            className="w-full py-5 bg-primary text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-primary/30 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
          >
            {saving ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            حفظ جميع التغييرات
          </button>
        </div>
      </div>
    </div>
  );
};

export default SystemSettingsPage;
