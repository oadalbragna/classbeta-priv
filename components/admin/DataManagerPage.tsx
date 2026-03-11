import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ArrowRight, Search, Trash2, Loader2, Database, AlertTriangle, 
  RefreshCw, X, Users, BookOpen, ShieldAlert, Activity, 
  MessageSquare, ClipboardList, Info, ShieldCheck, Download, 
  Copy, Hash, Zap, Star, Edit, Terminal, Save, Flame, Eraser, FileDown, Eye, Lock, Shield, EyeOff
} from 'lucide-react';
import { ref, remove, get, update, set, push, onValue, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { LogService } from '../../services/LogService';

interface DataManagerPageProps {
  onBack: () => void;
  userData?: any;
}

type DataCategory = 'users' | 'wallets' | 'subjects' | 'market' | 'assignments' | 'posts' | 'groups' | 'behavior' | 'system_settings' | 'system_logs' | 'maintenance';
type AccessMode = 'safe' | 'root';

const OWNER_ID = "OWNER_ACCOUNT_UID"; 

const DataManagerPage: React.FC<DataManagerPageProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [accessMode, setAccessMode] = useState<AccessMode>('safe');
  const [activeCategory, setActiveCategory] = useState<DataCategory>('users');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [inspectingItem, setInspectingItem] = useState<any | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const [deleteScope, setDeleteScope] = useState<'element' | 'node'>('element');
  const [customPath, setCustomPath] = useState('');
  
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmationInput, setConfirmationInput] = useState({ path: '', keyword: '' });
  const [pendingAction, setPendingAction] = useState<any>(null);

  const categories = useMemo(() => [
    { id: 'users', label: 'المستخدمين', icon: <Users className="w-4 h-4" />, path: 'sys/users/profiles', risk: 'high' },
    { id: 'wallets', label: 'المحافظ', icon: <Hash className="w-4 h-4" />, path: 'sys/users/profiles', risk: 'high' },
    { id: 'subjects', label: 'المقررات', icon: <BookOpen className="w-4 h-4" />, path: ['edu/sch/subjects', 'edu/univ/subjects'], risk: 'medium' },
    { id: 'market', label: 'سوق الكورسات', icon: <Zap className="w-4 h-4" />, path: 'edu/market/public', risk: 'medium' },
    { id: 'assignments', label: 'الواجبات', icon: <ClipboardList className="w-4 h-4" />, path: 'edu/school/homework/assignments', risk: 'low' },
    { id: 'posts', label: 'المنشورات', icon: <MessageSquare className="w-4 h-4" />, path: 'comm/engagement/posts', risk: 'low' },
    { id: 'groups', label: 'المجموعات', icon: <Users className="w-4 h-4" />, path: 'comm/groups', risk: 'medium' },
    { id: 'behavior', label: 'السلوك', icon: <ShieldCheck className="w-4 h-4" />, path: 'edu/school/primary/behavior_logs', risk: 'low' },
    { id: 'system_settings', label: 'الإعدادات', icon: <Activity className="w-4 h-4" />, path: 'sys/system/settings', risk: 'critical' },
    { id: 'system_logs', label: 'السجلات', icon: <Activity className="w-4 h-4" />, path: 'sys/system/logs/user_activity', risk: 'low' },
    { id: 'maintenance', label: 'صيانة الجذر', icon: <ShieldAlert className="w-4 h-4" />, path: 'system', risk: 'critical' },
  ], []);

  const logActivity = useCallback(async (action: string, path: string, details: any = {}) => {
    try {
      await push(ref(db, 'sys/system/admin_logs'), {
        adminUid: userData?.user_id || 'unknown',
        adminName: userData?.display_name || 'System',
        action,
        path,
        timestamp: Date.now(),
        mode: accessMode,
        ...details
      });
    } catch (e) { console.error("Logging failed", e); }
  }, [userData, accessMode]);

  const takeSnapshot = useCallback(async (path: string, name: string) => {
    try {
      const snapshot = await get(ref(db, path));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `auto_snapshot_${name.replace(/\//g, '_')}_${Date.now()}.json`;
        a.click();
        return data;
      }
    } catch (e) { console.error("Snapshot failed", e); }
    return null;
  }, []);

  const isPathProtected = (path: string) => {
    const p = path.trim();
    if (!p || p === '/' || p === '' ) return true;
    const segments = p.split('/').filter(Boolean);
    if (segments.length < 2 && accessMode === 'safe') return true;
    const criticalPaths = ['sys/users', 'sys/system/settings', 'sys/wallets', 'sys/financial'];
    if (accessMode === 'safe' && criticalPaths.some(cp => p.startsWith(cp))) return true;
    return false;
  };

  useEffect(() => {
    if (activeCategory === 'maintenance') {
        setLoading(false);
        setItems([]);
        return;
    }
    const target = categories.find(c => c.id === activeCategory);
    if (!target) return;

    setLoading(true);
    const fetchData = async () => {
        const paths = Array.isArray(target.path) ? target.path : [target.path];
        let allData: any[] = [];
        try {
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
                                        subDetail: `${path}/${parentId}`,
                                        risk: target.risk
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
                                subDetail: typeof val === 'object' ? 'Config' : String(val),
                                risk: target.risk
                            });
                        });
                    } else {
                        Object.entries(data).forEach(([k, v]: [string, any]) => {
                            allData.push({
                                id: k,
                                fullPath: `${path}/${k}`,
                                parentNode: path,
                                ...v,
                                displayName: v.display_name || v.university_name || v.nm_ar || v.title || v.userName || `ID: ${k}`,
                                subDetail: v.user_email || v.username || v.num_hub || 'Secondary Info',
                                risk: target.risk
                            });
                        });
                    }
                }
            }
            setItems(allData);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetchData();
  }, [activeCategory, categories]);

  const executeAction = async (action: any) => {
    setLoading(true);
    try {
        await takeSnapshot(action.path, action.name);
        if (action.type === 'delete') {
            await remove(ref(db, action.path));
            setItems(prev => prev.filter(i => action.scope === 'node' ? i.parentNode !== action.path : i.fullPath !== action.path));
            await logActivity('DELETE', action.path, { scope: action.scope });
        } else if (action.type === 'wipe') {
            await remove(ref(db, action.path));
            await logActivity('WIPE', action.path);
        } else if (action.type === 'update') {
            await set(ref(db, action.path), action.data);
            await logActivity('UPDATE', action.path);
        }
        alert('تمت العملية بنجاح');
    } catch (e) { alert('فشلت العملية - تحقق من الصلاحيات'); } finally {
        setLoading(false);
        setPendingAction(null);
        setShowConfirmModal(false);
        setConfirmationInput({ path: '', keyword: '' });
    }
  };

  const initiateDestructiveAction = (action: any) => {
    if (isPathProtected(action.path)) {
        return alert("هذا المسار محمي في الوضع الآمن. يرجى تفعيل وضع الجذر (Root) وتوخي الحذر.");
    }
    if (accessMode === 'root') {
        setPendingAction(action);
        setShowConfirmModal(true);
    } else {
        if (confirm(`تأكيد تنفيذ الإجراء على ${action.name}؟`)) executeAction(action);
    }
  };

  const handleUpdateRawJson = async () => {
    try {
        const parsed = JSON.parse(editedJson);
        if (activeCategory === 'users' && (!parsed.user_id || !parsed.username)) {
            return alert("خطأ: الحقول الأساسية مفقودة");
        }
        initiateDestructiveAction({
            type: 'update',
            path: inspectingItem.fullPath,
            name: inspectingItem.displayName,
            data: parsed
        });
        setIsEditMode(false);
        setInspectingItem(null);
    } catch (e) { alert("خطأ في JSON"); }
  };

  const handleExportJSON = (data: any, name: string) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${name}_${Date.now()}.json`;
      a.click();
      logActivity('EXPORT', name);
  };

  const filteredItems = useMemo(() => {
    let result = items.filter(item => 
      String(item.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.subDetail || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
    return result.sort((a, b) => sortOrder === 'desc' ? (b.timestamp || 0) - (a.timestamp || 0) : (a.timestamp || 0) - (b.timestamp || 0));
  }, [items, searchQuery, sortOrder]);

  const getRiskColor = (risk: string) => {
    switch (risk) {
        case 'critical': return 'text-red-600 border-red-600 bg-red-50';
        case 'high': return 'text-orange-600 border-orange-600 bg-orange-50';
        case 'medium': return 'text-yellow-600 border-yellow-600 bg-yellow-50';
        default: return 'text-blue-600 border-blue-600 bg-blue-50';
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-32 flex flex-col" dir="rtl">
      <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-red-500 transition-all shadow-sm">
           <ArrowRight className="w-5 h-5 rotate-180 text-gray-500 dark:text-gray-300" />
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white">وحدة التحكم الجذرية</h1>
           <div className="flex items-center justify-end gap-2 mt-0.5">
              <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${accessMode === 'root' ? 'bg-red-600 text-white animate-pulse' : 'bg-green-100 text-green-600'}`}>
                {accessMode === 'root' ? 'ROOT MODE' : 'SAFE MODE'}
              </span>
           </div>
        </div>
        <button 
            onClick={() => {
                if (accessMode === 'safe') {
                    const pass = prompt("أدخل رمز الوصول المركزي:");
                    if (pass === "ADMIN_ROOT_2026") {
                        setAccessMode('root');
                        logActivity('ACCESS_ROOT_MODE', 'SYSTEM', { status: 'granted' });
                    } else { logActivity('ACCESS_ROOT_MODE_FAILED', 'SYSTEM', { status: 'denied' }); }
                } else setAccessMode('safe');
            }}
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg transition-all ${accessMode === 'root' ? 'bg-red-600 text-white animate-pulse' : 'bg-gray-100 text-gray-400'}`}
        >
           {accessMode === 'root' ? <Flame className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
        </button>
      </div>

      {accessMode === 'root' && (
          <div className="bg-red-600 text-white px-4 py-2 text-[9px] font-black text-center animate-pulse">
              تحذير: وضع الجذر نشط. كافة القيود الأمنية تم تعطيلها.
          </div>
      )}

      <div className="p-4 space-y-6">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {categories.map(cat => (
                  <button key={cat.id} onClick={() => { setActiveCategory(cat.id as DataCategory); setSearchQuery(''); }} className={`px-5 py-3 rounded-2xl text-[10px] font-black flex items-center gap-2 border whitespace-nowrap transition-all ${activeCategory === cat.id ? 'bg-red-600 text-white shadow-xl' : 'bg-white dark:bg-gray-800 text-gray-400'}`}>
                      {cat.icon} {cat.label}
                  </button>
              ))}
          </div>

          {activeCategory === 'maintenance' ? (
              <div className="space-y-6 animate-fade-in pb-10">
                  <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white space-y-4 shadow-2xl border-b-8 border-red-600">
                      <ShieldAlert className="w-8 h-8 text-red-500 mb-2" />
                      <input value={customPath} onChange={e => setCustomPath(e.target.value)} className="w-full p-4 bg-black/40 border border-white/10 rounded-2xl text-left font-mono text-xs text-red-400 outline-none" placeholder="Absolute Path..." />
                      <div className="grid grid-cols-2 gap-3">
                          <button onClick={() => initiateDestructiveAction({ type: 'wipe', path: customPath, name: 'مسار يدوي' })} className="bg-red-600 py-4 rounded-2xl font-black text-xs">تصفير</button>
                          <button onClick={async () => { const s = await get(ref(db, customPath)); if(s.exists()) handleExportJSON(s.val(), 'custom'); }} className="bg-white/10 py-4 rounded-2xl font-black text-xs text-white">تصدير</button>
                      </div>
                  </div>
              </div>
          ) : (
              <>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <input type="text" placeholder="بحث..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full h-14 bg-white dark:bg-gray-800 border border-gray-200 rounded-2xl px-4 pr-10 text-right text-xs font-bold outline-none" />
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    </div>
                    <button onClick={() => setDeleteScope(deleteScope === 'element' ? 'node' : 'element')} className={`px-4 rounded-2xl text-[10px] font-black transition-all ${deleteScope === 'node' ? 'bg-red-600 text-white' : 'bg-white text-gray-400 border'}`}>
                        {deleteScope === 'node' ? 'MODE: NODE' : 'MODE: ITEM'}
                    </button>
                </div>

                <div className="space-y-3">
                    {loading ? <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-red-500" /></div> : filteredItems.slice(0, 100).map((item) => (
                        <div key={item.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] border shadow-sm flex items-center justify-between group">
                            <div className="flex gap-1">
                                <button onClick={() => { setInspectingItem(item); setEditedJson(JSON.stringify(item, null, 2)); setIsEditMode(false); }} className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-400 hover:bg-primary transition-all"><Eye className="w-4 h-4" /></button>
                                <button onClick={() => initiateDestructiveAction({ type: 'delete', path: deleteScope === 'node' ? item.parentNode : item.fullPath, name: item.displayName, scope: deleteScope })} className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-all"><Trash2 className="w-4 h-4" /></button>
                            </div>
                            <div className="text-right flex-1 px-4">
                                <h4 className="font-black text-gray-800 dark:text-white text-sm truncate">{item.displayName}</h4>
                                <p className="text-[9px] text-gray-400 font-mono truncate">{deleteScope === 'node' ? item.parentNode : item.subDetail}</p>
                            </div>
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border z-10 overflow-hidden shadow-inner ${getRiskColor(item.risk)}`}>
                                <Database className="w-6 h-6" />
                            </div>
                        </div>
                    ))}
                </div>
              </>
          )}
      </div>

      {showConfirmModal && pendingAction && (
          <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-6 animate-fade-in">
              <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl border-t-8 border-red-600">
                  <Flame className="w-12 h-12 text-red-600 mx-auto mb-4 animate-bounce" />
                  <h3 className="text-xl font-black text-gray-800 dark:text-white text-center mb-2">تأكيد الإجراء الجذري</h3>
                  <p className="text-[10px] text-gray-500 font-bold text-center mb-6">{pendingAction.path}</p>
                  <div className="space-y-4">
                      <input value={confirmationInput.path} onChange={e => setConfirmationInput({...confirmationInput, path: e.target.value})} className="w-full p-3 bg-gray-100 dark:bg-gray-800 rounded-xl text-xs font-mono text-center outline-none" placeholder="أعد كتابة المسار للتأكيد" />
                      <input value={confirmationInput.keyword} onChange={e => setConfirmationInput({...confirmationInput, keyword: e.target.value})} className="w-full p-3 bg-gray-100 dark:bg-gray-800 rounded-xl text-xs font-black text-center outline-none" placeholder="اكتب كلمة DELETE" />
                      <div className="flex gap-3 pt-4">
                          <button onClick={() => setShowConfirmModal(false)} className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black text-xs">إلغاء</button>
                          <button onClick={() => executeAction(pendingAction)} disabled={confirmationInput.path !== pendingAction.path || confirmationInput.keyword !== 'DELETE'} className="flex-[2] py-4 bg-red-600 text-white rounded-2xl font-black text-xs disabled:opacity-20 transition-all">تدمير البيانات</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {inspectingItem && (
          <div className="fixed inset-0 z-[100] bg-black/90 flex items-end sm:items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] flex flex-col p-6 shadow-2xl relative max-h-[90vh] border-t-8 border-red-600 animate-slide-up">
                  <button onClick={() => { setInspectingItem(null); setIsEditMode(false); }} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
                  <div className="flex-1 overflow-y-auto my-6">
                      {isEditMode ? <textarea value={editedJson} onChange={e => setEditedJson(e.target.value)} className="w-full h-full bg-gray-900 text-green-400 p-5 rounded-3xl font-mono text-[10px] outline-none" /> : 
                      <div className="bg-gray-900 rounded-3xl p-5 font-mono text-[10px] text-green-400 overflow-auto"><pre>{JSON.stringify(inspectingItem, null, 2)}</pre></div>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      {isEditMode ? <>
                        <button onClick={() => setIsEditMode(false)} className="py-4 bg-gray-100 text-gray-500 rounded-2xl font-black text-xs">إلغاء</button>
                        <button onClick={handleUpdateRawJson} className="py-4 bg-green-600 text-white rounded-2xl font-black text-xs shadow-lg flex items-center justify-center gap-2"><Save className="w-4 h-4" /> حفظ</button>
                      </> : <>
                        <button onClick={() => setIsEditMode(true)} className="py-4 bg-gray-100 text-gray-600 rounded-2xl font-black text-xs flex items-center justify-center gap-2 hover:bg-primary hover:text-white transition-colors"><Edit className="w-4 h-4" /> تعديل</button>
                        <button onClick={() => handleExportJSON(inspectingItem, 'export')} className="py-4 bg-blue-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2"><FileDown className="w-4 h-4" /> تصدير</button>
                      </>}
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default DataManagerPage;
