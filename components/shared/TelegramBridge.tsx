import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Smartphone, Shield, Search, Trash2, Folder, File, BarChart3, 
  ArrowRight, Download, UploadCloud, PieChart, Database, Filter,
  Archive, RefreshCw, Layers, LayoutGrid, Clock, MoreVertical,
  CheckCircle2, AlertTriangle, FileText, ImageIcon, Video, Music,
  User, Settings, Copy, ExternalLink, Info, Check, X, ChevronDown,
  Lock, Unlock, Eye, EyeOff
} from 'lucide-react';
import { ref, onValue, get, set, remove, query, orderByChild, limitToLast, update, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { ImageProcessingService, FileCategory } from '../../services/ImageProcessingService';

const TelegramBridge: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { dir } = useTheme();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'explorer' | 'upload' | 'settings'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // Data States
  const [stats, setStats] = useState<any>(null);
  const [files, setFiles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  
  // Settings States
  const [camouflageEnabled, setCamouflageEnabled] = useState(true);
  const [selectedUploadCategory, setSelectedUploadCategory] = useState<FileCategory>('other');

  // Load Stats, Files & Settings
  useEffect(() => {
    const statsRef = ref(db, 'sys/system/media_stats');
    const filesRef = ref(db, 'sys/meta_data/safe_links');
    const settingsRef = ref(db, 'sys/system/settings/media/camouflage_enabled');

    const unsubStats = onValue(statsRef, (snap) => {
      setStats(snap.val());
    });

    const unsubFiles = onValue(query(filesRef, limitToLast(200)), (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setFiles(Object.values(data).sort((a: any, b: any) => (b.timestamp || 0) - (a.timestamp || 0)));
      } else {
        setFiles([]);
      }
      setLoading(false);
    });

    get(settingsRef).then(snap => {
      if (snap.exists()) setCamouflageEnabled(snap.val());
    });

    return () => { unsubStats(); unsubFiles(); };
  }, []);

  const toggleCamouflage = async () => {
    const newVal = !camouflageEnabled;
    setCamouflageEnabled(newVal);
    await set(ref(db, 'sys/system/settings/media/camouflage_enabled'), newVal);
    alert(newVal ? 'تم تفعيل وضع التمويه الآمن' : 'تم تعطيل التمويه - الروابط ستكون مباشرة');
  };

  const formatSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (category: string) => {
    switch (category) {
      case 'lecture': return <Video className="w-5 h-5 text-indigo-500" />;
      case 'summary': return <FileText className="w-5 h-5 text-blue-500" />;
      case 'logo': return <ImageIcon className="w-5 h-5 text-emerald-500" />;
      case 'profile': return <User className="w-5 h-5 text-orange-500" />;
      case 'document': return <Archive className="w-5 h-5 text-amber-500" />;
      default: return <File className="w-5 h-5 text-gray-400" />;
    }
  };

  const copyToClipboard = (text: string) => {
      navigator.clipboard.writeText(text);
      alert('تم نسخ الرابط بنجاح');
  };

  const filteredFiles = useMemo(() => {
    return files.filter(f => {
      const matchesSearch = f.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           f.virtualPath?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           f.id?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = categoryFilter === 'all' || f.category === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [files, searchQuery, categoryFilter]);

  const handleDelete = async (shortId: string) => {
      if (confirm('هل أنت متأكد من أرشفة هذا الملف؟ سيتم نقله إلى الأرشيف الآمن.')) {
          await ImageProcessingService.deleteFile(shortId);
      }
  };

  // --- Views ---

  const DashboardView = () => (
    <div className="space-y-6 animate-fade-in pb-20">
       {/* Global Stats */}
       <div className="grid grid-cols-2 gap-4">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border dark:border-gray-800 shadow-sm relative overflow-hidden group">
             <div className="absolute -left-2 -bottom-2 w-16 h-16 opacity-5 rotate-12 text-primary group-hover:scale-110 transition-transform">
                <Database className="w-full h-full" />
             </div>
             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">إجمالي التخزين</span>
             <h3 className="text-2xl font-black text-gray-800 dark:text-white mt-1">{formatSize(stats?.totalSize || 0)}</h3>
          </div>
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border dark:border-gray-800 shadow-sm relative overflow-hidden group">
             <div className="absolute -left-2 -bottom-2 w-16 h-16 opacity-5 rotate-12 text-blue-500 group-hover:scale-110 transition-transform">
                <Layers className="w-full h-full" />
             </div>
             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">عدد الملفات</span>
             <h3 className="text-2xl font-black text-gray-800 dark:text-white mt-1">{stats?.totalFiles || 0}</h3>
          </div>
       </div>

       {/* Security Status Card */}
       <div className={`p-6 rounded-[2.5rem] border flex items-center justify-between transition-all ${camouflageEnabled ? 'bg-emerald-50/50 border-emerald-100 dark:bg-emerald-900/10 dark:border-emerald-900/20' : 'bg-orange-50/50 border-orange-100 dark:bg-orange-900/10 dark:border-orange-900/20'}`}>
          <div className="flex items-center gap-4">
             <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${camouflageEnabled ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 dark:shadow-none' : 'bg-orange-500 text-white shadow-lg shadow-orange-200 dark:shadow-none'}`}>
                {camouflageEnabled ? <Lock className="w-6 h-6" /> : <Unlock className="w-6 h-6" />}
             </div>
             <div>
                <h4 className="font-black text-sm text-gray-800 dark:text-white">وضع التمويه: {camouflageEnabled ? 'نشط' : 'متوقف'}</h4>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mt-0.5">
                   {camouflageEnabled ? 'جميع الروابط مؤمنة عبر منصة التشفير' : 'الروابط المباشرة لتيليجرام مفعلة حالياً'}
                </p>
             </div>
          </div>
          <button onClick={() => setActiveTab('settings')} className="p-2 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 shadow-sm hover:scale-105 active:scale-95 transition-all">
             <Settings className="w-4 h-4 text-gray-400" />
          </button>
       </div>

       {/* Category Distribution */}
       <div className="bg-white dark:bg-gray-900 p-6 rounded-[3rem] border dark:border-gray-800 shadow-sm space-y-6">
          <div className="flex justify-between items-center px-2">
             <h4 className="font-black text-sm text-gray-800 dark:text-white">توزيع الموارد حسب الفئة</h4>
             <PieChart className="w-5 h-5 text-gray-300" />
          </div>
          <div className="grid grid-cols-1 gap-4">
             {['lecture', 'summary', 'logo', 'profile', 'document', 'other'].map(cat => (
                <div key={cat} className="space-y-2">
                   <div className="flex justify-between items-center text-[10px] font-black uppercase">
                      <div className="flex items-center gap-2">
                         <span className={`w-2 h-2 rounded-full ${
                            cat === 'lecture' ? 'bg-indigo-500' :
                            cat === 'summary' ? 'bg-blue-500' :
                            cat === 'logo' ? 'bg-emerald-500' :
                            cat === 'profile' ? 'bg-orange-500' :
                            cat === 'document' ? 'bg-amber-500' : 'bg-gray-400'
                         }`}></span>
                         <span className="text-gray-400">{cat} ({stats?.byCategory?.[cat] || 0})</span>
                      </div>
                      <span className="text-gray-800 dark:text-white">{Math.round(((stats?.byCategory?.[cat] || 0) / Math.max(stats?.totalFiles || 1, 1)) * 100)}%</span>
                   </div>
                   <div className="w-full h-1.5 bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div 
                         className={`h-full transition-all duration-1000 ${
                            cat === 'lecture' ? 'bg-indigo-500' :
                            cat === 'summary' ? 'bg-blue-500' :
                            cat === 'logo' ? 'bg-emerald-500' :
                            cat === 'profile' ? 'bg-orange-500' :
                            cat === 'document' ? 'bg-amber-500' : 'bg-gray-400'
                         }`} 
                         style={{ width: `${((stats?.byCategory?.[cat] || 0) / Math.max(stats?.totalFiles || 1, 1)) * 100}%` }}
                      ></div>
                   </div>
                </div>
             ))}
          </div>
       </div>

       {/* Latest Activity Preview */}
       <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white space-y-4 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[60px] rounded-full -mr-16 -mt-16"></div>
          <div className="flex justify-between items-center relative z-10">
             <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <h4 className="font-black text-sm uppercase tracking-widest">آخر العمليات السحابية</h4>
             </div>
             <button onClick={() => setActiveTab('explorer')} className="text-[10px] font-black text-primary hover:underline">عرض الكل</button>
          </div>
          <div className="space-y-3 relative z-10">
             {files.slice(0, 3).map(f => (
                <div key={f.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                   <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">{getFileIcon(f.category)}</div>
                   <div className="flex-1 text-right overflow-hidden">
                      <p className="text-[10px] font-black truncate">{f.name}</p>
                      <p className="text-[8px] text-white/40 uppercase font-mono mt-0.5">{f.category} • {formatSize(f.size)}</p>
                   </div>
                   <CheckCircle2 className="w-4 h-4 text-emerald-500/50" />
                </div>
             ))}
             {files.length === 0 && (
                <div className="py-8 text-center opacity-20 text-[10px] font-bold">لا توجد سجلات حديثة</div>
             )}
          </div>
       </div>
    </div>
  );

  const ExplorerView = () => (
    <div className="space-y-4 animate-fade-in pb-20">
       {/* Search & Filters */}
       <div className="sticky top-[80px] z-20 space-y-3 bg-gray-50/80 dark:bg-gray-950/80 backdrop-blur-md py-2">
          <div className="relative group">
             <input 
                type="text" 
                placeholder="ابحث بالاسم، الفئة، أو المعرف..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-14 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[1.5rem] px-4 pr-12 text-right text-xs font-bold outline-none shadow-sm focus:border-primary/50 transition-all"
             />
             <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-primary transition-colors" />
             {searchQuery && (
                 <button onClick={() => setSearchQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-400"><X className="w-3 h-3" /></button>
             )}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
             {['all', 'lecture', 'summary', 'logo', 'profile', 'document', 'other'].map(cat => (
                <button 
                    key={cat} 
                    onClick={() => setCategoryFilter(cat as any)}
                    className={`px-5 py-2.5 rounded-2xl text-[10px] font-black border whitespace-nowrap transition-all ${categoryFilter === cat ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105' : 'bg-white dark:bg-gray-900 text-gray-400 border-gray-100 dark:border-gray-800 hover:border-gray-200'}`}
                >
                    {cat === 'all' ? 'الكل' : cat.toUpperCase()}
                </button>
             ))}
          </div>
       </div>

       {/* File List */}
       <div className="space-y-3">
          {filteredFiles.map(f => (
             <div key={f.id} className="bg-white dark:bg-gray-900 p-4 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group hover:border-primary/30 transition-all hover:shadow-md relative overflow-hidden">
                {f.camouflage && (
                    <div className="absolute top-0 right-10 w-8 h-1 bg-primary/20 rounded-b-full"></div>
                )}
                
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                   <button onClick={() => copyToClipboard(`${window.location.origin}/media?f=${f.id}`)} title="نسخ الرابط" className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-600 hover:text-white shadow-sm transition-all"><Copy className="w-4 h-4" /></button>
                   <button onClick={() => window.open(`${window.location.origin}/media?f=${f.id}`, '_blank')} title="فتح/تحميل" className="p-3 bg-blue-50 text-blue-600 rounded-2xl hover:bg-blue-600 hover:text-white shadow-sm transition-all"><ExternalLink className="w-4 h-4" /></button>
                   <button onClick={() => handleDelete(f.id)} title="أرشفة" className="p-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-600 hover:text-white shadow-sm transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>

                <div className="text-right flex-1 px-4 overflow-hidden">
                   <div className="flex items-center justify-end gap-2 mb-1">
                      {f.camouflage ? <Shield className="w-3 h-3 text-emerald-500" /> : <AlertTriangle className="w-3 h-3 text-orange-400" />}
                      <h5 className="font-black text-gray-800 dark:text-white text-xs truncate">{f.name}</h5>
                   </div>
                   <p className="text-[8px] font-mono text-gray-400 truncate opacity-60" dir="ltr">{f.virtualPath}</p>
                   <div className="flex items-center justify-end gap-2 mt-2">
                      <span className="text-[7px] bg-gray-50 dark:bg-gray-800 px-2 py-0.5 rounded-full font-black text-gray-400 uppercase border dark:border-gray-700">{formatSize(f.size)}</span>
                      <span className={`text-[7px] px-2 py-0.5 rounded-full font-black uppercase border ${
                          f.category === 'lecture' ? 'bg-indigo-50 text-indigo-500 border-indigo-100' :
                          f.category === 'summary' ? 'bg-blue-50 text-blue-500 border-blue-100' :
                          'bg-gray-50 text-gray-400 border-gray-100'
                      }`}>{f.category}</span>
                   </div>
                </div>
                
                <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center shadow-inner shrink-0 group-hover:bg-primary/5 transition-colors border border-transparent group-hover:border-primary/10">
                   {getFileIcon(f.category)}
                </div>
             </div>
          ))}
          {filteredFiles.length === 0 && (
              <div className="py-24 text-center">
                  <div className="w-20 h-20 bg-gray-100 dark:bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-4 opacity-40">
                      <Search className="w-10 h-10 text-gray-400" />
                  </div>
                  <p className="font-black text-gray-300 dark:text-gray-700 text-sm uppercase tracking-widest">لم يتم العثور على نتائج</p>
              </div>
          )}
       </div>
    </div>
  );

  const UploadView = () => (
    <div className="animate-fade-in flex flex-col items-center justify-center py-10 text-center space-y-8 pb-24">
        <div className="w-32 h-32 bg-primary/10 rounded-[3rem] flex items-center justify-center text-primary shadow-inner relative group">
            <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <UploadCloud className="w-16 h-16 relative z-10 group-hover:scale-110 transition-transform duration-500" />
            {uploading && (
                <div className="absolute inset-[-10px] border-4 border-primary border-t-transparent rounded-[3.5rem] animate-spin"></div>
            )}
        </div>

        <div className="max-w-[280px]">
            <h3 className="text-2xl font-black text-gray-800 dark:text-white italic">رفع مورد جديد</h3>
            <p className="text-xs text-gray-400 font-bold mt-2 leading-relaxed">
                سيتم تخزين الملف في السحابة وتوليد {camouflageEnabled ? 'رابط تمويه آمن' : 'رابط مباشر'} تلقائياً.
            </p>
        </div>

        {/* Category Selector for Upload */}
        <div className="w-full space-y-3">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right px-2">اختر فئة الملف للفرز الذكي</p>
            <div className="grid grid-cols-3 gap-2">
                {['lecture', 'summary', 'logo', 'profile', 'document', 'other'].map(cat => (
                    <button 
                        key={cat}
                        onClick={() => setSelectedUploadCategory(cat as any)}
                        className={`py-3 rounded-2xl flex flex-col items-center justify-center gap-2 border transition-all ${selectedUploadCategory === cat ? 'bg-primary border-primary text-white shadow-lg' : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 text-gray-400 hover:border-primary/30'}`}
                    >
                        <div className={`${selectedUploadCategory === cat ? 'text-white' : 'text-primary/60'}`}>{getFileIcon(cat)}</div>
                        <span className="text-[8px] font-black uppercase">{cat === 'other' ? 'أخرى' : cat}</span>
                    </button>
                ))}
            </div>
        </div>

        <div className="w-full space-y-4 pt-4 border-t dark:border-gray-800">
            <label className={`w-full py-5 rounded-[2rem] font-black text-sm shadow-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-3 ${uploading ? 'bg-gray-100 text-gray-400 pointer-events-none' : 'bg-primary text-white hover:bg-primary/90'}`}>
                {uploading ? (
                    <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>جاري الرفع... {uploadProgress}%</span>
                    </>
                ) : (
                    <>
                        <CheckCircle2 className="w-5 h-5" />
                        <span>اختيار الملف والرفع الآن</span>
                    </>
                )}
                <input 
                    type="file" 
                    className="hidden" 
                    disabled={uploading}
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if(!file) return;
                        setUploading(true);
                        setUploadProgress(10);
                        try {
                            setUploadProgress(40);
                            const result = await ImageProcessingService.uploadToTelegram(file, { category: selectedUploadCategory });
                            setUploadProgress(100);
                            setTimeout(() => {
                                alert(`تم الرفع بنجاح ✅\nالرابط المختصر: ${result.shortId}`);
                                setActiveTab('explorer');
                                setUploading(false);
                                setUploadProgress(0);
                            }, 500);
                        } catch (err: any) { 
                            alert('فشل الرفع السحابي: ' + (err.message || 'خطأ غير معروف')); 
                            setUploading(false);
                            setUploadProgress(0);
                        }
                    }}
                />
            </label>
            <p className="text-[9px] font-black text-gray-400 opacity-60 uppercase tracking-tighter italic">أقصى حجم للملف: 50 ميجابايت (Telegram Standard)</p>
        </div>
    </div>
  );

  const SettingsView = () => (
    <div className="space-y-6 animate-fade-in pb-20">
        <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border dark:border-gray-800 shadow-sm space-y-8">
            <div className="flex flex-col items-center text-center gap-4">
                <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center text-primary">
                    <Shield className="w-10 h-10" />
                </div>
                <div>
                    <h3 className="text-lg font-black text-gray-800 dark:text-white">إعدادات الأمان السحابي</h3>
                    <p className="text-xs text-gray-400 font-bold mt-1">تخصيص طريقة توليد ومعالجة روابط الميديا</p>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between p-5 bg-gray-50 dark:bg-gray-800/50 rounded-[2rem] border dark:border-gray-800">
                    <div className="flex-1 text-right ml-4">
                        <h4 className="font-black text-sm text-gray-800 dark:text-white">تفعيل رابط التمويه (Camouflage)</h4>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mt-1 leading-relaxed">
                            يقوم بإخفاء مسار تيليجرام وتوكن البوت نهائياً عن المستخدمين، ويوفر حماية ضد سرقة الموارد.
                        </p>
                    </div>
                    <button 
                        onClick={toggleCamouflage}
                        className={`w-14 h-8 rounded-full relative transition-all duration-300 ${camouflageEnabled ? 'bg-primary shadow-lg shadow-primary/30' : 'bg-gray-200 dark:bg-gray-700'}`}
                    >
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-all duration-300 ${dir === 'rtl' ? (camouflageEnabled ? 'left-1' : 'left-7') : (camouflageEnabled ? 'right-1' : 'right-7')}`}></div>
                    </button>
                </div>

                <div className="p-5 border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-[2rem] space-y-3">
                    <div className="flex items-center gap-2 text-primary">
                        <Info className="w-4 h-4" />
                        <h4 className="font-black text-[11px] uppercase tracking-wider">حول التقنية</h4>
                    </div>
                    <p className="text-[10px] font-bold text-gray-400 leading-relaxed text-right">
                        يتم استخدام وظيفة (Edge Proxy) لمعالجة الطلبات. عند تفعيل التمويه، يتم سحب البيانات من سحابة تيليجرام وتمريرها عبر خوادمنا سرياً، مما يجعل الملف يظهر كأنه مستضاف محلياً.
                    </p>
                </div>
            </div>

            <div className="pt-4 flex justify-center">
                <button onClick={() => setActiveTab('dashboard')} className="px-10 py-3 bg-gray-900 text-white rounded-2xl font-black text-xs shadow-xl active:scale-95 transition-all">
                    حفظ والعودة
                </button>
            </div>
        </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col no-scrollbar transition-colors duration-300 relative overflow-x-hidden" dir={dir}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
         <button onClick={onBack} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-sm">
            <ArrowRight className={`w-5 h-5 text-gray-500 dark:text-gray-300 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
         </button>
         <div className="text-right flex-1 px-4">
            <h1 className="text-base font-black text-gray-800 dark:text-white">جسر تليجرام السحابي</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-[0.2em] opacity-60">Unified Media Bridge v2.0</p>
         </div>
         <div className="flex gap-2">
             <button 
                onClick={() => setActiveTab('settings')}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${activeTab === 'settings' ? 'bg-primary text-white shadow-lg' : 'bg-gray-50 dark:bg-gray-800 text-gray-400'}`}
             >
                <Settings className="w-6 h-6" />
             </button>
             <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner">
                <Smartphone className="w-7 h-7" />
             </div>
         </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-white dark:bg-gray-900 p-2 rounded-b-[2.5rem] border-b dark:border-gray-800 shadow-sm mb-6 sticky top-[84px] z-30 gap-1.5 mx-2">
         {[
            { id: 'dashboard', icon: BarChart3, label: 'الرئيسية' },
            { id: 'explorer', icon: LayoutGrid, label: 'المستعرض' },
            { id: 'upload', icon: UploadCloud, label: 'رفع جديد' }
         ].map(tab => (
            <button 
                key={tab.id} 
                onClick={() => setActiveTab(tab.id as any)} 
                className={`flex-1 py-3.5 rounded-2xl text-[10px] font-black flex flex-col items-center justify-center gap-1 transition-all ${activeTab === tab.id ? 'bg-primary text-white shadow-lg scale-[1.02]' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
            >
                <tab.icon className="w-4 h-4" /> 
                <span className="text-[8px] uppercase tracking-tighter">{tab.label}</span>
            </button>
         ))}
      </div>

      <div className="p-4 flex-1">
         {loading ? (
             <div className="flex flex-col items-center justify-center py-40 opacity-40">
                 <div className="relative">
                    <RefreshCw className="w-16 h-16 animate-spin text-primary mb-6" />
                    <Database className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-primary/30" />
                 </div>
                 <p className="font-black text-sm uppercase tracking-[0.3em] animate-pulse">Establishing Secure Uplink...</p>
             </div>
         ) : (
             <>
                {activeTab === 'dashboard' && <DashboardView />}
                {activeTab === 'explorer' && <ExplorerView />}
                {activeTab === 'upload' && <UploadView />}
                {activeTab === 'settings' && <SettingsView />}
             </>
         )}
      </div>

      {/* Floating Network Indicator */}
      <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
          <div className="bg-black/90 dark:bg-white/10 backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 flex items-center gap-2 shadow-2xl">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[8px] font-black text-white/70 uppercase tracking-widest">Network Stable</span>
          </div>
      </div>
    </div>
  );
};

export default TelegramBridge;
