
import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowRight, Search, Trash2, Loader2, Database, AlertTriangle, 
  RefreshCw, CheckCircle2, X, Users, School, Layers, Building2, BookOpen, 
  UserCheck, Eye, ShieldAlert, Key, MessageSquare, List, Activity, 
  FileText, ClipboardList, Trash, Filter, SortAsc, SortDesc, Info, 
  ShieldCheck, Ban, Unlock, Download, CheckSquare, Square, Copy, Hash, 
  AlertCircle, Smartphone, Globe, Bell, Wallet, Settings, Zap, Star,
  TrendingUp, Pin, Award, Edit, Terminal, Save, UserCog, Plus, Upload, 
  Settings2, HardDrive, Cpu, Server, History, ShieldQuestion, FileCode,
  Flame, Delete, Eraser, FileDown, FileUp
} from 'lucide-react';
import { ref, onValue, remove, get, query, orderByChild, update, set, runTransaction } from 'firebase/database';
import { db } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface DataManagerPageProps {
  onBack: () => void;
}

type DataCategory = 'users' | 'wallets' | 'subjects' | 'market' | 'assignments' | 'posts' | 'groups' | 'chats' | 'behavior' | 'system_settings' | 'system_logs' | 'maintenance';

const DataManagerPage: React.FC<DataManagerPageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  const [activeCategory, setActiveCategory] = useState<DataCategory>('users');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [inspectingItem, setInspectingItem] = useState<any | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // خيارات التحكم الجديدة
  const [deleteScope, setDeleteScope] = useState<'element' | 'node'>('element');
  const [customPath, setCustomPath] = useState('');
  const [isMaintenanceActive, setIsMaintenanceActive] = useState(false);

  const categories = useMemo(() => [
    { id: 'users', label: 'المستخدمين', icon: <Users className="w-4 h-4" />, path: 'users/profiles' },
    { id: 'wallets', label: 'المحافظ', icon: <Wallet className="w-4 h-4" />, path: 'users/profiles' },
    { id: 'subjects', label: 'المقررات', icon: <BookOpen className="w-4 h-4" />, path: ['sch/subjects', 'univ/subjects'] },
    { id: 'market', label: 'سوق الكورسات', icon: <Zap className="w-4 h-4" />, path: 'courses/public_market' },
    { id: 'assignments', label: 'الواجبات', icon: <ClipboardList className="w-4 h-4" />, path: 'education/school/homework/assignments' },
    { id: 'posts', label: 'المنشورات', icon: <MessageSquare className="w-4 h-4" />, path: 'engagement/posts' },
    { id: 'groups', label: 'المجموعات', icon: <Users className="w-4 h-4" />, path: 'communication/groups' },
    { id: 'behavior', label: 'السلوك', icon: <ShieldCheck className="w-4 h-4" />, path: 'education/school/primary/behavior_logs' },
    { id: 'system_settings', label: 'الإعدادات', icon: <Settings className="w-4 h-4" />, path: 'system/settings' },
    { id: 'system_logs', label: 'السجلات', icon: <Activity className="w-4 h-4" />, path: 'system/logs/user_activity' },
    { id: 'maintenance', label: 'صيانة الجذر', icon: <ShieldAlert className="w-4 h-4" />, path: 'system' },
  ], []);

  useEffect(() => {
    if (activeCategory === 'maintenance') {
        setLoading(false);
        setItems([]);
        return;
    }

    const target = categories.find(c => c.id === activeCategory);
    if (!target) return;

    setLoading(true);
    setSelectedIds([]);
    
    const fetchData = async () => {
        const paths = Array.isArray(target.path) ? target.path : [target.path];
        let allData: any[] = [];

        for (const path of paths) {
            const snapshot = await get(ref(db, path));
            if (snapshot.exists()) {
                const data = snapshot.val();
                
                if (['subjects', 'behavior', 'system_logs'].includes(activeCategory)) {
                    Object.entries(data).forEach(([parentId, subData]: [string, any]) => {
                        if (typeof subData === 'object' && subData !== null) {
                            Object.entries(subData).forEach(([itemId, val]: [string, any]) => {
                                allData.push({
                                    id: itemId,
                                    parentId,
                                    fullPath: `${path}/${parentId}/${itemId}`,
                                    parentNode: `${path}/${parentId}`,
                                    ...val,
                                    displayName: val.name || val.title || val.display_name || val.action || `ID: ${itemId}`,
                                    subDetail: `Path: ${path}/${parentId}`
                                });
                            });
                        }
                    });
                } else if (activeCategory === 'system_settings') {
                    Object.entries(data).forEach(([key, val]: [string, any]) => {
                        allData.push({
                            id: key,
                            fullPath: `${path}/${key}`,
                            parentNode: path,
                            displayName: key,
                            value: val,
                            subDetail: typeof val === 'object' ? 'Object Configuration' : String(val)
                        });
                    });
                } else {
                    Object.entries(data).forEach(([k, v]: [string, any]) => {
                        allData.push({
                            id: k,
                            fullPath: `${path}/${k}`,
                            parentNode: path,
                            ...v,
                            displayName: v.display_name || v.university_name || v.nm_ar || v.title || v.userName || v.metadata?.name || `ID: ${k}`,
                            subDetail: v.user_email || v.username || v.num_hub || v.timestamp || 'بيانات فرعية'
                        });
                    });
                }
            }
        }
        setItems(allData);
        setLoading(false);
    };

    fetchData();
  }, [activeCategory, categories]);

  const handleDelete = async (item: any, scopeOverride?: 'element' | 'node') => {
    const scope = scopeOverride || deleteScope;
    const targetPath = scope === 'node' ? item.parentNode : item.fullPath;
    const targetName = scope === 'node' ? `كافة الفرع: ${item.parentNode}` : item.displayName;

    if (!confirm(`تحذير أمني: هل أنت متأكد من مسح (${targetName}) نهائياً؟`)) return;
    
    setDeletingId(item.id);
    try {
        await remove(ref(db, targetPath));
        if (scope === 'node') {
            setItems(prev => prev.filter(i => i.parentNode !== item.parentNode));
        } else {
            setItems(prev => prev.filter(i => i.id !== item.id));
        }
        alert('تمت عملية الحذف بنجاح');
    } catch (e) { 
        alert('فشل الحذف - تحقق من الصلاحيات'); 
    } finally { 
        setDeletingId(null); 
    }
  };

  const handleWipeDatabaseNode = async (path: string) => {
      if (!path) return;
      if (!confirm(`خطر جداً: أنت على وشك مسح المسار [${path}] بالكامل من Firebase. هل تريد الاستمرار؟`)) return;
      
      setLoading(true);
      try {
          await remove(ref(db, path));
          alert("تم مسح المسار بنجاح");
          setCustomPath('');
      } catch (e) {
          alert("فشلت العملية - المسار قد يكون محمياً بقواعد الأمان");
      } finally {
          setLoading(false);
      }
  };

  const handleExportJSON = (data: any, name: string) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${name}_${Date.now()}.json`;
      a.click();
  };

  const handleUpdateRawJson = async () => {
    try {
        const parsed = JSON.parse(editedJson);
        await set(ref(db, inspectingItem.fullPath), parsed);
        setItems(prev => prev.map(i => i.id === inspectingItem.id ? { ...inspectingItem, ...parsed } : i));
        alert("تم تحديث البيانات بنجاح");
        setIsEditMode(false);
        setInspectingItem(null);
    } catch (e) { alert("خطأ في صيغة JSON - يرجى التصحيح"); }
  };

  const filteredItems = useMemo(() => {
    let result = items.filter(item => 
      String(item.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.subDetail || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
    return result.sort((a, b) => {
        const valA = a.timestamp || a.registration_timestamp || a.createdAt || 0;
        const valB = b.timestamp || b.registration_timestamp || b.createdAt || 0;
        return sortOrder === 'desc' ? valB - valA : valA - valB;
    });
  }, [items, searchQuery, sortOrder]);

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-32 flex flex-col" dir="rtl">
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm">
           <ArrowRight className="w-5 h-5 rotate-180 text-gray-500 dark:text-gray-300" />
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">قاعدة البيانات الموحدة</h1>
           <p className="text-[10px] text-red-600 font-black uppercase tracking-widest flex items-center justify-end gap-1">
             <Server className="w-3 h-3" /> Live Root Console
           </p>
        </div>
        <div className="w-10 h-10 bg-red-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/20">
           <ShieldAlert className="w-6 h-6" />
        </div>
      </div>

      <div className="p-4 space-y-6">
          {/* Categories Selector */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {categories.map(cat => (
                  <button 
                    key={cat.id}
                    onClick={() => { setActiveCategory(cat.id as DataCategory); setSearchQuery(''); }}
                    className={`px-5 py-3 rounded-2xl text-[10px] font-black flex items-center gap-2 transition-all border whitespace-nowrap shadow-sm ${activeCategory === cat.id ? 'bg-red-600 text-white border-red-600 shadow-xl scale-105' : 'bg-white dark:bg-gray-800 text-gray-400 border-gray-100 dark:border-gray-700'}`}
                  >
                      {cat.icon}
                      {cat.label}
                  </button>
              ))}
          </div>

          {activeCategory === 'maintenance' ? (
              <div className="space-y-6 animate-fade-in pb-10">
                  <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white space-y-4 border-b-8 border-red-600 shadow-2xl">
                      <div className="flex justify-between items-start">
                          <ShieldAlert className="w-8 h-8 text-red-500 animate-pulse" />
                          <div className="text-right">
                              <h3 className="font-black text-lg">صيانة الهيكل (Root)</h3>
                              <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Manual Path Manipulation</p>
                          </div>
                      </div>
                      
                      <div className="space-y-2 pt-4">
                          <label className="text-[10px] font-black text-gray-400 block text-right uppercase">مسار الحذف اليدوي (Direct Path)</label>
                          <div className="relative">
                            <input 
                                type="text" 
                                value={customPath}
                                onChange={e => setCustomPath(e.target.value)}
                                className="w-full p-4 bg-black/40 border border-white/10 rounded-2xl text-left font-mono text-xs text-red-400 outline-none focus:border-red-500"
                                placeholder="e.g. communication/private_chats/ID"
                            />
                            <Terminal className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                          <button 
                             onClick={() => handleWipeDatabaseNode(customPath)}
                             disabled={!customPath}
                             className="bg-red-600 hover:bg-red-700 py-4 rounded-2xl font-black text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-30"
                          >
                             <Eraser className="w-4 h-4" />
                             مسح المسار كلياً
                          </button>
                          <button 
                             onClick={async () => {
                                 const snap = await get(ref(db, customPath));
                                 if (snap.exists()) handleExportJSON(snap.val(), customPath.replace(/\//g, '_'));
                                 else alert('المسار فارغ');
                             }}
                             disabled={!customPath}
                             className="bg-white/10 hover:bg-white/20 py-4 rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-30"
                          >
                             <FileDown className="w-4 h-4" />
                             تصدير JSON
                          </button>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                      <h3 className="text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] px-2">عمليات الصيانة السريعة</h3>
                      {[
                        { title: 'تفريغ سجلات النشاط', desc: 'system/logs/user_activity', icon: <History />, color: 'bg-orange-50 text-orange-600' },
                        { title: 'حذف كافة القصص', desc: 'communication/stories', icon: <RefreshCw />, color: 'bg-purple-50 text-purple-600' },
                        { title: 'مسح طابور الإشعارات', desc: 'notifications/queue', icon: <Bell />, color: 'bg-blue-50 text-blue-600' },
                        { title: 'تصفير كافة نقاط المستخدمين', desc: 'reset_points', icon: <Star />, color: 'bg-yellow-50 text-yellow-600', isAction: true },
                      ].map((op, idx) => (
                          <button 
                            key={idx}
                            onClick={() => op.isAction ? alert('هذا الإجراء يتطلب سكربت مخصص') : handleWipeDatabaseNode(op.desc)}
                            className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex items-center justify-between group hover:border-red-400 transition-all shadow-sm"
                          >
                             <ArrowRight className="w-4 h-4 text-gray-200 rotate-180 group-hover:text-red-500 transition-transform group-hover:translate-x-[-4px]" />
                             <div className="text-right flex-1 px-4">
                                <span className="block text-sm font-black text-gray-800 dark:text-white">{op.title}</span>
                                <span className="text-[10px] text-gray-400 font-mono">{op.desc}</span>
                             </div>
                             <div className={`w-12 h-12 rounded-2xl ${op.color} flex items-center justify-center shadow-inner`}>
                                {op.icon}
                             </div>
                          </button>
                      ))}
                  </div>
              </div>
          ) : (
              <>
                {/* Search & Sort Bar */}
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <input 
                          type="text" 
                          placeholder={`بحث في ${categories.find(c=>c.id===activeCategory)?.label}...`} 
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          className="w-full h-14 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none focus:ring-1 focus:ring-red-500 shadow-sm dark:text-white"
                        />
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    </div>
                    <button 
                        onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                        className="w-14 h-14 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl flex items-center justify-center text-gray-400 shadow-sm"
                    >
                        {sortOrder === 'asc' ? <SortAsc className="w-5 h-5" /> : <SortDesc className="w-5 h-5" />}
                    </button>
                </div>

                <div className="bg-gray-100 dark:bg-gray-900 p-1 rounded-2xl flex gap-1 mb-4">
                    <button 
                      onClick={() => setDeleteScope('element')}
                      className={`flex-1 py-2 rounded-xl text-[10px] font-black transition-all ${deleteScope === 'element' ? 'bg-white dark:bg-gray-700 text-gray-800 dark:text-white shadow-sm' : 'text-gray-400'}`}
                    >
                        حذف عنصر واحد
                    </button>
                    <button 
                      onClick={() => setDeleteScope('node')}
                      className={`flex-1 py-2 rounded-xl text-[10px] font-black transition-all ${deleteScope === 'node' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-400'}`}
                    >
                        حذف فرع كامل (Node)
                    </button>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 opacity-50">
                            <Loader2 className="w-12 h-12 animate-spin text-red-500 mb-4" />
                            <p className="text-xs font-bold uppercase tracking-widest">مزامنة العقد الحية...</p>
                        </div>
                    ) : filteredItems.length > 0 ? (
                        filteredItems.map((item) => (
                            <div key={item.id} className={`bg-white dark:bg-gray-800 p-4 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group relative overflow-hidden transition-all ${deleteScope === 'node' ? 'hover:border-red-500' : 'hover:border-primary/40'}`}>
                                
                                <div className="flex gap-1 z-10">
                                    <button 
                                      onClick={() => { setInspectingItem(item); setEditedJson(JSON.stringify(item, null, 2)); setIsEditMode(false); }} 
                                      className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-400 hover:bg-primary hover:text-white transition-all shadow-sm"
                                    >
                                       <Eye className="w-4 h-4" />
                                    </button>
                                    
                                    <button 
                                        onClick={() => handleDelete(item)}
                                        disabled={deletingId === item.id}
                                        className={`p-2.5 rounded-xl transition-all ${deletingId === item.id ? 'bg-gray-100 text-gray-400' : 'bg-red-50 text-red-600 hover:bg-red-600 hover:text-white shadow-sm'}`}
                                    >
                                        {deletingId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                    </button>
                                </div>

                                <div className="text-right flex-1 px-4 z-10">
                                    <h4 className="font-black text-gray-800 dark:text-white text-sm truncate max-w-[140px]">{item.displayName}</h4>
                                    <div className="flex items-center justify-end gap-2 mt-0.5">
                                        <span className={`text-[9px] font-mono truncate max-w-[100px] ${deleteScope === 'node' ? 'text-red-500' : 'text-gray-400'}`}>
                                            {deleteScope === 'node' ? item.parentNode : item.subDetail}
                                        </span>
                                        <div className="w-1 h-1 bg-gray-200 rounded-full"></div>
                                        <span className="text-[9px] text-primary font-black uppercase tracking-tighter">{item.id.substring(0, 6)}</span>
                                    </div>
                                </div>

                                <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl flex items-center justify-center shrink-0 border border-gray-100 dark:border-gray-600 z-10 overflow-hidden shadow-inner">
                                    {activeCategory === 'users' || activeCategory === 'wallets' ? (item.user_photo ? <img src={item.user_photo} className="w-full h-full object-cover" /> : <UserCheck className="w-6 h-6 text-gray-400" />) :
                                    activeCategory === 'subjects' ? <BookOpen className="w-6 h-6 text-indigo-500" /> :
                                    activeCategory === 'market' ? <Zap className="w-6 h-6 text-yellow-500" /> :
                                    activeCategory === 'system_settings' ? <Settings className="w-6 h-6 text-gray-500" /> :
                                    activeCategory === 'posts' ? <MessageSquare className="w-6 h-6 text-orange-500" /> :
                                    <Database className="w-6 h-6 text-gray-400" />
                                    }
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed text-gray-400">
                            <Database className="w-14 h-14 mx-auto mb-4 opacity-10" />
                            <p className="text-xs font-bold uppercase tracking-[0.2em]">لا توجد بيانات للعرض</p>
                        </div>
                    )}
                </div>
              </>
          )}
      </div>

      {/* Advanced Inspector Overlay */}
      {inspectingItem && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-end sm:items-center justify-center p-4 animate-fade-in">
              <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] flex flex-col p-6 shadow-2xl relative animate-slide-up max-h-[90vh] border-t-8 border-red-600">
                  <button onClick={() => { setInspectingItem(null); setIsEditMode(false); }} className="absolute top-6 left-6 p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors">
                      <X className="w-5 h-5" />
                  </button>
                  
                  <div className="flex items-center gap-4 mb-6">
                      <div className="w-14 h-14 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center text-red-600 shadow-inner">
                          <Terminal className="w-7 h-7" />
                      </div>
                      <div className="text-right flex-1 pr-8">
                          <h3 className="text-lg font-black text-gray-800 dark:text-white">مستكشف العقدة العميقة</h3>
                          <div className="flex items-center justify-end gap-2 mt-1">
                              <span className="text-[9px] text-gray-400 font-mono truncate">{inspectingItem.fullPath}</span>
                              <Copy className="w-3 h-3 text-gray-300 cursor-pointer hover:text-primary" onClick={() => navigator.clipboard.writeText(JSON.stringify(inspectingItem))} />
                          </div>
                      </div>
                  </div>

                  <div className="flex-1 overflow-y-auto mb-6 relative">
                      {isEditMode ? (
                          <textarea 
                            value={editedJson}
                            onChange={e => setEditedJson(e.target.value)}
                            className="w-full h-full bg-gray-900 text-green-400 p-5 rounded-3xl font-mono text-[10px] border border-white/10 outline-none focus:ring-1 focus:ring-red-500 scroll-smooth"
                          />
                      ) : (
                          <div className="bg-gray-900 rounded-3xl p-5 font-mono text-[10px] text-green-400 border border-white/5 shadow-inner">
                              <pre className="whitespace-pre-wrap leading-relaxed">
                                  {JSON.stringify(inspectingItem, null, 2)}
                              </pre>
                          </div>
                      )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-2">
                       <button 
                        onClick={() => handleExportJSON(inspectingItem, inspectingItem.id)}
                        className="py-4 bg-blue-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg"
                      >
                         <FileDown className="w-4 h-4" />
                         تصدير عنصر
                      </button>
                      <button 
                        onClick={() => handleExportJSON({ [inspectingItem.id]: inspectingItem }, inspectingItem.id)}
                        className="py-4 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-2xl font-black text-xs flex items-center justify-center gap-2"
                      >
                         <ShieldQuestion className="w-4 h-4" />
                         تصدير كـ Node
                      </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                      {isEditMode ? (
                          <>
                            <button onClick={() => setIsEditMode(false)} className="py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-xs">إلغاء</button>
                            <button onClick={handleUpdateRawJson} className="py-4 bg-green-600 text-white rounded-2xl font-black text-xs shadow-lg flex items-center justify-center gap-2"><Save className="w-4 h-4" /> حفظ التغيير</button>
                          </>
                      ) : (
                          <>
                            <button onClick={() => setIsEditMode(true)} className="py-4 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-sm hover:bg-primary hover:text-white transition-colors"><Edit className="w-4 h-4" /> تعديل البيانات</button>
                            <button 
                                onClick={() => { handleDelete(inspectingItem); setInspectingItem(null); }} 
                                className="py-4 bg-red-600 text-white rounded-2xl font-black text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
                            >
                                <Trash2 className="w-4 h-4" /> 
                                {deleteScope === 'node' ? 'مسح الفرع بالكامل' : 'حذف العنصر'}
                            </button>
                          </>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Stats Counter Footer */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white dark:from-gray-950 to-transparent pointer-events-none">
          <div className="max-w-md mx-auto flex justify-center pointer-events-auto">
              <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-8 py-4 rounded-full shadow-2xl flex items-center gap-8 border-4 border-white dark:border-gray-800">
                  <div className="flex flex-col items-center">
                      <span className="text-[9px] font-black opacity-40 uppercase">السجلات</span>
                      <span className="text-xl font-black">{filteredItems.length}</span>
                  </div>
                  <div className="w-px h-8 bg-white/20 dark:bg-gray-200"></div>
                  <div className="flex flex-col items-center">
                      <span className="text-[9px] font-black opacity-40 uppercase">الوضع الحالي</span>
                      <span className={`text-[10px] font-black uppercase ${deleteScope === 'node' ? 'text-red-500 animate-pulse' : 'text-primary'}`}>
                        {deleteScope === 'node' ? 'Danger Mode' : 'Standard'}
                      </span>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
};

export default DataManagerPage;
