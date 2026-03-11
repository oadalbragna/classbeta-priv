import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Plus, Trash2, Edit3, Save, X, Loader2, Gamepad2, Layers, 
  Target, ChevronLeft, ChevronRight, BookOpen, Calculator,
  Image as ImageIcon, CheckCircle2, AlertCircle, Sparkles,
  Type, AlignCenter, List, HelpCircle, ArrowRight, ArrowLeft,
  RefreshCw, UploadCloud, Grid, Move, Eye, EyeOff, Clock, Layout, 
  Check, Smile, Star, ChevronUp, ShieldCheck, Link2, Square
} from 'lucide-react';
import { ref, push, set, onValue, remove, update, serverTimestamp } from 'firebase/database';
import { db } from '../../../firebase';
import { useTheme } from '../../../contexts/ThemeContext';

// --- Types & Interfaces ---
interface EducationalGamesManagerProps {
  onBack: () => void;
  hubId: string;
  stage: string;
}

type VisibilityType = 'public' | 'admins' | 'soon' | 'hidden';
type DifficultyType = 'easy' | 'medium' | 'hard';
type ChallengeType = 'multiple_choice' | 'written' | 'ordering' | 'complete_word' | 'image_match' | 'letter_ordering' | 'pair_matching' | 'true_false';

interface ChallengeOption {
  id: string;
  text?: string;
  image?: string;
  isCorrect?: boolean;
}

interface Challenge {
  id: string;
  type: ChallengeType;
  question: string;
  media?: string[]; 
  options?: ChallengeOption[];
  correctAnswer?: any;
  wordData?: { full: string, missingIndices: number[] };
  pairs?: { id: string, left: { text?: string, image?: string }, right: { text?: string, image?: string } }[];
  order?: number;
  updatedAt?: number;
}

interface GameSeries {
  id: string;
  title: string;
  order: number;
  challenges: Record<string, Challenge>;
}

interface EducationalGame {
  id: string;
  title: string;
  icon: string;
  description: string;
  coverUrl?: string;
  difficulty: DifficultyType;
  visibility: VisibilityType;
  series: Record<string, GameSeries>;
  stage: string;
}

const EducationalGamesManager: React.FC<EducationalGamesManagerProps> = ({ onBack, hubId, stage }) => {
  const { dir } = useTheme();
  
  // Core State
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  
  // Data State
  const [games, setGames] = useState<EducationalGame[]>([]);
  
  // View Control
  const [view, setView] = useState<'list' | 'game_details' | 'series_details' | 'challenge_editor'>('list');
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null);

  // Form State
  const [modalData, setModalData] = useState<any>({});
  const [challengeQueue, setChallengeQueue] = useState<Challenge[]>([]);
  
  // Modal Control
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'add_game' | 'add_series'>('add_game');

  const gamesRefPath = `edu/games/data/${hubId}`;

  // --- Real-time Data Sync ---
  useEffect(() => {
    setLoading(true);
    const unsubscribe = onValue(ref(db, gamesRefPath), (snap) => {
      if (snap.exists()) {
        setGames(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
      } else setGames([]);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [hubId]);

  // Derived Live Data
  const selectedGame = useMemo(() => games.find(g => g.id === selectedGameId) || null, [games, selectedGameId]);
  const selectedSeries = useMemo(() => {
    if (!selectedGame || !selectedSeriesId) return null;
    return selectedGame.series?.[selectedSeriesId] ? { ...selectedGame.series[selectedSeriesId], id: selectedSeriesId } : null;
  }, [selectedGame, selectedSeriesId]);

  // --- Handlers ---
  const handleUpload = async (file: File, type: string): Promise<string> => {
    setUploading(type);
    try {
      const { ImageProcessingService } = await import('../../../services/ImageProcessingService');
      const result = await ImageProcessingService.uploadToTelegram(file);
      return result.url;
    } catch (e) {
      alert("فشل الرفع");
      return '';
    } finally { setUploading(null); }
  };

  const handleSaveGame = async () => {
    if (!modalData.title) return alert('يرجى إدخال اسم اللعبة');
    setActionLoading(true);
    try {
      const id = modalData.id || push(ref(db, gamesRefPath)).key;
      const payload = { 
          ...modalData, 
          id, 
          stage, 
          updatedAt: serverTimestamp(),
          visibility: modalData.visibility || 'public',
          difficulty: modalData.difficulty || 'easy'
      };
      
      if (modalData.id) {
          await update(ref(db, `${gamesRefPath}/${id}`), payload);
      } else {
          await set(ref(db, `${gamesRefPath}/${id}`), payload);
      }
      setShowModal(false); setModalData({});
    } catch (e) { alert("خطأ"); } finally { setActionLoading(false); }
  };

  const handleSaveSeries = async () => {
    if (!selectedGame || !modalData.title) return;
    setActionLoading(true);
    try {
      const path = `${gamesRefPath}/${selectedGame.id}/series`;
      const id = modalData.id || push(ref(db, path)).key;
      const order = modalData.order || (selectedGame.series ? Object.keys(selectedGame.series).length + 1 : 1);
      
      const payload = { ...modalData, id, order, updatedAt: serverTimestamp() };
      
      if (modalData.id) {
          await update(ref(db, `${path}/${id}`), payload);
      } else {
          await set(ref(db, `${path}/${id}`), payload);
      }
      setShowModal(false); setModalData({});
    } catch (e) { alert("خطأ"); } finally { setActionLoading(false); }
  };

  const addChallengeToQueue = () => {
    if (!modalData.question && modalData.type !== 'image_match' && modalData.type !== 'pair_matching' && modalData.type !== 'letter_ordering') return alert("يرجى إدخال السؤال أو البيانات المطلوبة");
    const newChallenge = { ...modalData, id: `temp_${Date.now()}`, order: challengeQueue.length + 1 };
    setChallengeQueue([...challengeQueue, newChallenge]);
    setModalData({ 
      type: modalData.type, 
      options: [], 
      media: [], 
      pairs: [], 
      wordData: { full: '', missingIndices: [] },
      correctAnswer: modalData.type === 'ordering' ? [] : ''
    });
  };

  const handleSaveChallenges = async () => {
    if (!selectedGame || !selectedSeries) return;
    const isEdit = modalData.id && !modalData.id.toString().startsWith('temp_');
    
    setActionLoading(true);
    try {
      const path = `${gamesRefPath}/${selectedGame.id}/series/${selectedSeries.id}/challenges`;
      
      if (isEdit) {
        // Edit Existing Challenge
        await update(ref(db, `${path}/${modalData.id}`), { ...modalData, updatedAt: serverTimestamp() });
        alert("تم تحديث التحدي بنجاح ✅");
      } else {
        // Save New / Batch Challenges
        const fullQueue = [...challengeQueue];
        if (modalData.question) fullQueue.push(modalData); // Add current if valid
        
        if (fullQueue.length === 0) return alert('لا توجد تحديات للحفظ');

        for (const ch of fullQueue) {
          const id = push(ref(db, path)).key;
          const { id: tempId, ...cleanData } = ch;
          await set(ref(db, `${path}/${id}`), { ...cleanData, id, updatedAt: serverTimestamp() });
        }
        setChallengeQueue([]);
        setModalData({});
        alert(`تم حفظ ${fullQueue.length} تحديات بنجاح ✨`);
      }
      setView('series_details');
    } catch (e) { alert("فشل الحفظ"); } finally { setActionLoading(false); }
  };

  const handleDelete = async (type: string, id: string) => {
    if (!confirm('حذف نهائي؟')) return;
    let path = '';
    if (type === 'game') path = `${gamesRefPath}/${id}`;
    else if (type === 'series') path = `${gamesRefPath}/${selectedGameId}/series/${id}`;
    else path = `${gamesRefPath}/${selectedGameId}/series/${selectedSeriesId}/challenges/${id}`;
    
    await remove(ref(db, path));
    
    // Smart Navigation
    if (type === 'game' && selectedGameId === id) { setView('list'); setSelectedGameId(null); }
    if (type === 'series' && selectedSeriesId === id) { setView('game_details'); setSelectedSeriesId(null); }
  };

  // --- Render Sections ---

  const renderChallengeEditor = () => {
    const isEditing = modalData.id && !modalData.id.toString().startsWith('temp_');
    
    return (
      <div className="animate-fade-in space-y-6">
        {/* Editor Header */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm flex items-center justify-between">
           <button onClick={() => setView('series_details')} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl"><X className="w-6 h-6 text-gray-400" /></button>
           <div className="text-right">
              <h2 className="text-lg font-black dark:text-white">{isEditing ? 'تعديل التحدي' : 'إضافة تحديات جديدة'}</h2>
              <p className="text-[10px] text-primary font-bold uppercase">{selectedSeries?.title}</p>
           </div>
           <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><Sparkles className="w-6 h-6" /></div>
        </div>

        {/* Type Selector */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
           {[
              { id: 'multiple_choice', icon: List, label: 'اختيار' },
              { id: 'written', icon: Type, label: 'كتابة' },
              { id: 'ordering', icon: AlignCenter, label: 'ترتيب' },
              { id: 'complete_word', icon: Edit3, label: 'إكمال' },
              { id: 'image_match', icon: ImageIcon, label: 'مطابقة' },
              { id: 'letter_ordering', icon: Grid, label: 'بناء كلمة' },
              { id: 'pair_matching', icon: Link2, label: 'توصيل' },
              { id: 'true_false', icon: CheckCircle2, label: 'صح/خطأ' },
           ].map(t => (
              <button 
                key={t.id} 
                onClick={() => setModalData({...modalData, type: t.id, options: [], media: [], pairs: [], wordData: { full: '', missingIndices: [] }, correctAnswer: t.id === 'ordering' ? [] : ''})}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all ${modalData.type === t.id ? 'bg-primary border-primary text-white' : 'bg-white dark:bg-gray-800 border-transparent text-gray-400'}`}
              >
                 <t.icon className="w-5 h-5" />
                 <span className="text-[8px] font-black">{t.label}</span>
              </button>
           ))}
        </div>

        {/* Main Form Area */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-[3rem] border shadow-sm space-y-6">
           {modalData.type !== 'image_match' && (
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 mr-2 uppercase">نص السؤال</label>
                 <textarea 
                   value={modalData.question || ''} 
                   onChange={e => setModalData({...modalData, question: e.target.value})}
                   className="w-full p-5 bg-gray-50 dark:bg-gray-800 rounded-[2rem] text-right font-bold text-sm border-none outline-none focus:ring-2 ring-primary/20 dark:text-white h-24"
                   placeholder="اكتب السؤال هنا..."
                 />
              </div>
           )}

           {/* Media Section (Hidden for some types or specialized) */}
           {!['image_match', 'pair_matching', 'letter_ordering'].includes(modalData.type) && (
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 mr-2 uppercase">صور توضيحية للسؤال</label>
                 <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                    <label className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:bg-primary/5 transition-all shrink-0">
                       {uploading === 'q_media' ? <Loader2 className="w-6 h-6 text-primary animate-spin" /> : <UploadCloud className="w-6 h-6 text-gray-300" />}
                       <span className="text-[8px] font-black text-gray-400 mt-1 uppercase">رفع صور</span>
                       <input type="file" className="hidden" accept="image/*" multiple onChange={async e => {
                          if(e.target.files) {
                             const files = Array.from(e.target.files);
                             for(const file of files) {
                                const url = await handleUpload(file, 'q_media');
                                if(url) setModalData((prev: any)=>({...prev, media: [...(prev.media || []), url]}));
                             }
                          }
                       }} />
                    </label>
                    {modalData.media?.map((url:string, i:number) => (
                       <div key={i} className="w-20 h-20 rounded-2xl overflow-hidden relative border shadow-sm shrink-0">
                          <img src={url} className="w-full h-full object-cover" />
                          <button onClick={() => setModalData({...modalData, media: modalData.media.filter((_:any,idx:number)=>idx!==i)})} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full"><X className="w-3 h-3" /></button>
                       </div>
                    ))}
                 </div>
              </div>
           )}

           {/* Specialized Editors */}
           <div className="pt-4 border-t dark:border-gray-800">
              {modalData.type === 'multiple_choice' && (
                 <div className="space-y-3">
                    <div className="flex justify-between items-center px-2">
                       <span className="text-[10px] font-black text-gray-400 uppercase">خيارات الإجابة</span>
                       <button onClick={() => setModalData({...modalData, options: [...(modalData.options || []), { id: Date.now().toString(), text: '', isCorrect: false, image: '' }]})} className="text-[10px] font-black text-primary bg-primary/10 px-3 py-1.5 rounded-xl transition-all active:scale-95">+ إضافة خيار</button>
                    </div>
                    {modalData.options?.map((opt:any, i:number) => (
                       <div key={opt.id} className={`p-4 rounded-3xl border-2 flex items-center gap-3 transition-all ${opt.isCorrect ? 'border-green-500 bg-green-50/50 dark:bg-green-500/10' : 'border-gray-50 dark:border-gray-800'}`}>
                          <button onClick={() => setModalData({...modalData, options: modalData.options.map((o:any,idx:number)=>({...o, isCorrect: idx===i}))})} className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center shrink-0 transition-all ${opt.isCorrect ? 'bg-green-500 border-green-500 text-white' : 'border-gray-200 dark:border-gray-700'}`}>
                             {opt.isCorrect ? <CheckCircle2 className="w-6 h-6" /> : <div className="w-4 h-4 rounded-full border-2 border-gray-300"></div>}
                          </button>
                          
                          <label className="w-14 h-14 bg-gray-100 dark:bg-gray-800 rounded-2xl flex flex-col items-center justify-center cursor-pointer overflow-hidden border shadow-inner shrink-0 group">
                             {uploading === `opt_${i}` ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : opt.image ? <img src={opt.image} className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-gray-300 group-hover:text-primary transition-colors" />}
                             <input type="file" className="hidden" accept="image/*" onChange={async e => {
                                if(e.target.files?.[0]) {
                                   const url = await handleUpload(e.target.files[0], `opt_${i}`);
                                   if(url) {
                                      const n = [...modalData.options]; n[i].image = url; setModalData({...modalData, options: n});
                                   }
                                }
                             }} />
                          </label>

                          <input type="text" value={opt.text} onChange={e=>{
                             const n = [...modalData.options]; n[i].text = e.target.value; setModalData({...modalData, options: n});
                          }} className="flex-1 bg-transparent outline-none text-xs font-bold dark:text-white" placeholder="نص الخيار..." />
                          <button onClick={() => setModalData({...modalData, options: modalData.options.filter((_:any,idx:number)=>idx!==i)})} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                       </div>
                    ))}
                 </div>
              )}

              {modalData.type === 'ordering' && (
                 <div className="space-y-4">
                    <div className="flex justify-between items-center px-2">
                       <span className="text-[10px] font-black text-gray-400 uppercase">ترتيب العناصر</span>
                       <button onClick={() => setModalData({...modalData, correctAnswer: [...(modalData.correctAnswer || []), { id: Date.now().toString(), text: '', image: '' }]})} className="text-[10px] font-black text-primary bg-primary/10 px-3 py-1.5 rounded-xl transition-all active:scale-95">+ إضافة عنصر</button>
                    </div>
                    <div className="space-y-2">
                       {modalData.correctAnswer?.map((item:any, i:number) => (
                          <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                             <div className="w-8 h-8 bg-primary/10 text-primary rounded-lg flex items-center justify-center font-black text-xs shrink-0">{i+1}</div>
                             
                             <label className="w-12 h-12 bg-white dark:bg-gray-900 rounded-xl flex items-center justify-center cursor-pointer overflow-hidden border shrink-0">
                                {uploading === `ord_${i}` ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : item.image ? <img src={item.image} className="w-full h-full object-cover" /> : <ImageIcon className="w-4 h-4 text-gray-300" />}
                                <input type="file" className="hidden" accept="image/*" onChange={async e => {
                                   if(e.target.files?.[0]) {
                                      const url = await handleUpload(e.target.files[0], `ord_${i}`);
                                      if(url) {
                                         const n = [...modalData.correctAnswer]; n[i].image = url; setModalData({...modalData, correctAnswer: n});
                                      }
                                   }
                                }} />
                             </label>

                             <input type="text" value={item.text} onChange={e=>{
                                const n = [...modalData.correctAnswer]; n[i].text = e.target.value; setModalData({...modalData, correctAnswer: n});
                             }} className="flex-1 bg-transparent outline-none text-xs font-bold dark:text-white" placeholder="نص العنصر..." />
                             
                             <button onClick={() => setModalData({...modalData, correctAnswer: modalData.correctAnswer.filter((_:any,idx:number)=>idx!==i)})} className="text-red-400"><Trash2 className="w-4 h-4" /></button>
                          </div>
                       ))}
                    </div>
                 </div>
              )}

              {modalData.type === 'complete_word' && (
                 <div className="space-y-4 text-center">
                    <input type="text" value={modalData.wordData?.full || ''} onChange={e=>setModalData({...modalData, wordData: { full: e.target.value, missingIndices: [] }})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 dark:text-white rounded-2xl text-center text-xl font-black outline-none tracking-[0.5em] border focus:ring-2 ring-primary/20" placeholder="اكتب الكلمة هنا..." />
                    <p className="text-[10px] font-black text-gray-400">انقر على الأحرف التي تريد إخفاءها</p>
                    <div className="flex flex-wrap justify-center gap-2">
                       {modalData.wordData?.full.split('').map((c:string, i:number) => (
                          <button key={i} onClick={()=>{
                             const indices = modalData.wordData.missingIndices || [];
                             const ni = indices.includes(i) ? indices.filter((x:any)=>x!==i) : [...indices, i];
                             setModalData({...modalData, wordData: {...modalData.wordData, missingIndices: ni}});
                          }} className={`w-12 h-14 rounded-2xl font-black text-xl transition-all shadow-sm flex items-center justify-center ${modalData.wordData.missingIndices?.includes(i) ? 'bg-primary text-white scale-110' : 'bg-gray-100 dark:bg-gray-800 dark:text-white hover:bg-gray-200'}`}>{c}</button>
                       ))}
                    </div>
                 </div>
              )}

              {modalData.type === 'letter_ordering' && (
                 <div className="space-y-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-gray-400 mr-2 uppercase">الكلمة المراد ترتيبها</label>
                       <input type="text" value={modalData.correctAnswer || ''} onChange={e=>setModalData({...modalData, correctAnswer: e.target.value})} className="w-full p-5 bg-gray-50 dark:bg-gray-800 dark:text-white rounded-2xl text-center text-2xl font-black outline-none border focus:ring-2 ring-primary/20" placeholder="مثلاً: تفاحة" />
                    </div>
                    <div className="flex justify-center gap-2 overflow-x-auto p-2">
                       {modalData.correctAnswer?.split('').map((char:string, i:number) => (
                          <div key={i} className="w-12 h-14 bg-white dark:bg-gray-900 border-2 border-primary/20 rounded-xl flex items-center justify-center text-xl font-black text-primary shadow-sm">{char}</div>
                       ))}
                    </div>
                 </div>
              )}

              {modalData.type === 'image_match' && (
                 <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-gray-400 mr-2 uppercase">السؤال (نص أو عنوان)</label>
                       <input type="text" value={modalData.question || ''} onChange={e=>setModalData({...modalData, question: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right font-black border-none" placeholder="مثلاً: اختر صورة القطة" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       {[0, 1, 2, 3].map(idx => (
                          <div key={idx} className={`relative p-2 rounded-[2rem] border-2 transition-all ${modalData.correctAnswer === idx ? 'border-green-500 bg-green-50 dark:bg-green-500/10' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900'}`}>
                             <label className="aspect-square bg-gray-50 dark:bg-gray-800 rounded-3xl flex flex-col items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-200 dark:border-gray-700 group hover:border-primary transition-all">
                                {uploading === `match_${idx}` ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : modalData.options?.[idx]?.image ? <img src={modalData.options[idx].image} className="w-full h-full object-cover" /> : (
                                   <div className="flex flex-col items-center gap-1">
                                      <UploadCloud className="w-6 h-6 text-gray-300 group-hover:text-primary transition-colors" />
                                      <span className="text-[8px] font-black text-gray-400">إضافة صورة</span>
                                   </div>
                                )}
                                <input type="file" className="hidden" accept="image/*" onChange={async e => {
                                   if(e.target.files?.[0]) {
                                      const url = await handleUpload(e.target.files[0], `match_${idx}`);
                                      if(url) {
                                         const opts = [...(modalData.options || [])];
                                         opts[idx] = { id: idx.toString(), image: url };
                                         setModalData({...modalData, options: opts});
                                      }
                                   }
                                }} />
                             </label>
                             <button onClick={() => setModalData({...modalData, correctAnswer: idx})} className={`mt-2 w-full py-2 rounded-xl text-[10px] font-black transition-all ${modalData.correctAnswer === idx ? 'bg-green-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}>
                                {modalData.correctAnswer === idx ? 'الإجابة الصحيحة' : 'تحديد كإجابة صحيحة'}
                             </button>
                          </div>
                       ))}
                    </div>
                 </div>
              )}

              {modalData.type === 'pair_matching' && (
                 <div className="space-y-4">
                    <div className="flex justify-between items-center px-2">
                       <span className="text-[10px] font-black text-gray-400 uppercase">أزواج التوصيل (Connect Pairs)</span>
                       <button onClick={() => setModalData({...modalData, pairs: [...(modalData.pairs || []), { id: Date.now().toString(), left: { text: '' }, right: { text: '' } }]})} className="text-[10px] font-black text-primary bg-primary/10 px-3 py-1.5 rounded-xl transition-all active:scale-95">+ إضافة زوج</button>
                    </div>
                    <div className="space-y-4">
                       {modalData.pairs?.map((pair:any, i:number) => (
                          <div key={pair.id} className="flex items-center gap-2 p-4 bg-gray-50 dark:bg-gray-800 rounded-[2.5rem] border relative group">
                             <div className="flex-1 space-y-2">
                                <label className="w-full h-20 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden border shrink-0">
                                   {uploading === `pair_l_${i}` ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : pair.left.image ? <img src={pair.left.image} className="w-full h-full object-cover" /> : <ImageIcon className="w-4 h-4 text-gray-300" />}
                                   <input type="file" className="hidden" accept="image/*" onChange={async e => {
                                      if(e.target.files?.[0]) {
                                         const url = await handleUpload(e.target.files[0], `pair_l_${i}`);
                                         if(url) {
                                            const n = [...modalData.pairs]; n[i].left.image = url; setModalData({...modalData, pairs: n});
                                         }
                                      }
                                   }} />
                                </label>
                                <input type="text" value={pair.left.text} onChange={e=>{
                                   const n = [...modalData.pairs]; n[i].left.text = e.target.value; setModalData({...modalData, pairs: n});
                                }} className="w-full bg-white dark:bg-gray-900 p-2 rounded-xl text-[10px] font-bold text-center border" placeholder="النص الأيمن" />
                             </div>

                             <div className="shrink-0 flex items-center justify-center p-2 bg-primary/10 rounded-full text-primary shadow-inner">
                                <Link2 className="w-4 h-4" />
                             </div>

                             <div className="flex-1 space-y-2">
                                <label className="w-full h-20 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden border shrink-0">
                                   {uploading === `pair_r_${i}` ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : pair.right.image ? <img src={pair.right.image} className="w-full h-full object-cover" /> : <ImageIcon className="w-4 h-4 text-gray-300" />}
                                   <input type="file" className="hidden" accept="image/*" onChange={async e => {
                                      if(e.target.files?.[0]) {
                                         const url = await handleUpload(e.target.files[0], `pair_r_${i}`);
                                         if(url) {
                                            const n = [...modalData.pairs]; n[i].right.image = url; setModalData({...modalData, pairs: n});
                                         }
                                      }
                                   }} />
                                </label>
                                <input type="text" value={pair.right.text} onChange={e=>{
                                   const n = [...modalData.pairs]; n[i].right.text = e.target.value; setModalData({...modalData, pairs: n});
                                }} className="w-full bg-white dark:bg-gray-900 p-2 rounded-xl text-[10px] font-bold text-center border" placeholder="النص الأيسر" />
                             </div>
                             
                             <button onClick={() => setModalData({...modalData, pairs: modalData.pairs.filter((_:any,idx:number)=>idx!==i)})} className="absolute -top-1 -right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-3 h-3" /></button>
                          </div>
                       ))}
                    </div>
                 </div>
              )}

              {modalData.type === 'true_false' && (
                 <div className="flex gap-4">
                    {[
                       { val: true, label: 'صح', color: 'bg-green-500', icon: Smile },
                       { val: false, label: 'خطأ', color: 'bg-red-500', icon: AlertCircle }
                    ].map(tf => (
                       <button key={tf.label} onClick={() => setModalData({...modalData, correctAnswer: tf.val})} className={`flex-1 py-10 rounded-[2.5rem] border-4 transition-all flex flex-col items-center gap-3 ${modalData.correctAnswer === tf.val ? `${tf.color} border-${tf.color} text-white scale-105 shadow-xl` : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-400'}`}>
                          <tf.icon className="w-10 h-10" />
                          <span className="text-xl font-black">{tf.label}</span>
                       </button>
                    ))}
                 </div>
              )}

              {modalData.type === 'written' && (
                 <input type="text" value={modalData.correctAnswer || ''} onChange={e=>setModalData({...modalData, correctAnswer: e.target.value})} className="w-full p-6 bg-gray-50 dark:bg-gray-800 dark:text-white rounded-[2rem] text-center text-xl font-black outline-none border focus:ring-2 ring-primary/20" placeholder="الإجابة النموذجية..." />
              )}
           </div>
        </div>

        {/* Footer Actions */}
        {!isEditing && (
           <div className="bg-white dark:bg-gray-900 p-4 rounded-[2.5rem] border shadow-sm">
              <div className="flex justify-between items-center mb-3 px-2">
                 <span className="text-[10px] font-black text-gray-400 uppercase">تحديات في المسودة ({challengeQueue.length})</span>
                 <button onClick={()=>setChallengeQueue([])} className="text-[9px] text-red-500 font-bold hover:underline">مسح الكل</button>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                 {challengeQueue.map((ch, i) => (
                    <div key={i} className="min-w-[120px] p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl border dark:border-gray-700 relative group transition-all hover:bg-white dark:hover:bg-gray-700">
                       <p className="text-[8px] font-bold dark:text-white truncate mb-1">{ch.question || ch.type}</p>
                       <div className="flex justify-between items-center">
                          <span className="text-[6px] font-black bg-primary/10 text-primary px-1.5 py-0.5 rounded-md uppercase">{ch.type}</span>
                          <span className="text-[8px] font-mono text-gray-300">#{i+1}</span>
                       </div>
                       <button onClick={()=>setChallengeQueue(challengeQueue.filter((_,idx)=>idx!==i))} className="absolute -top-1 -right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"><X className="w-2 h-2" /></button>
                    </div>
                 ))}
                 {challengeQueue.length === 0 && <div className="w-full py-4 text-center text-[10px] font-bold text-gray-300 uppercase">لا توجد تحديات في المسودة حالياً</div>}
              </div>
           </div>
        )}

        <div className="flex gap-3 sticky bottom-4 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md p-2 rounded-[2.5rem] shadow-lg border border-white/20">
           {!isEditing ? (
              <>
                 <button onClick={addChallengeToQueue} className="flex-1 py-5 bg-white dark:bg-gray-800 border-2 border-primary/20 text-primary rounded-[2rem] font-black text-xs shadow-xl active:scale-95 transition-all">إضافة سؤال آخر</button>
                 <button onClick={handleSaveChallenges} className="flex-[2] py-5 bg-primary text-white rounded-[2rem] font-black text-xs shadow-xl shadow-primary/20 active:scale-95 transition-all">حفظ ونشر الكل</button>
              </>
           ) : (
              <button onClick={handleSaveChallenges} className="w-full py-5 bg-blue-600 text-white rounded-[2rem] font-black text-xs shadow-xl active:scale-95 transition-all">حفظ التعديلات الحالية</button>
           )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF] dark:bg-gray-950 p-4 pb-32 animate-fade-in" dir={dir}>
      {/* Header (Always Visible or Conditional) */}
      {view !== 'challenge_editor' && (
        <div className="bg-white dark:bg-gray-900 p-5 pt-10 sticky top-0 z-30 shadow-sm border-b dark:border-gray-800 flex items-center justify-between rounded-b-[2.5rem] mb-6">
          <button onClick={() => view === 'list' ? onBack() : view === 'game_details' ? (() => { setView('list'); setSelectedGameId(null); })() : (() => { setView('game_details'); setSelectedSeriesId(null); })()} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-primary/10 transition-all">
            <ArrowRight className={`w-5 h-5 ${dir === 'rtl' ? '' : 'rotate-180'} text-gray-500`} />
          </button>
          <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">ستوديو الألعاب</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Interactive Studio</p>
          </div>
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner"><Gamepad2 className="w-7 h-7" /></div>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-4 opacity-50"><RefreshCw className="w-10 h-10 animate-spin text-primary" /><p className="text-[10px] font-black text-gray-400 uppercase">جاري المزامنة...</p></div>
      ) : (
        <div className="space-y-6">
          {view === 'list' && (
            <div className="grid grid-cols-1 gap-4">
               <button onClick={() => { setModalType('add_game'); setModalData({ visibility: 'public', difficulty: 'easy', icon: '🎮' }); setShowModal(true); }} className="w-full py-5 bg-gray-900 text-white rounded-[2rem] font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                  <div className="bg-white/20 p-2 rounded-xl"><Plus className="w-5 h-5" /></div> إنشاء لعبة تعليمية جديدة
               </button>
               {games.map(game => (
                  <div key={game.id} className="bg-white dark:bg-gray-900 p-1 rounded-[2.5rem] border shadow-sm group hover:border-primary/30 transition-all relative overflow-hidden">
                     {/* Cover Background */}
                     {game.coverUrl && (
                        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
                            <img src={game.coverUrl} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" />
                            <div className="absolute inset-0 bg-gradient-to-l from-white via-white/80 to-transparent dark:from-gray-900"></div>
                        </div>
                     )}
                     <div className="p-5 flex items-center gap-4 relative z-10">
                        <div className="w-16 h-16 bg-primary/5 rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-primary/10">{game.icon}</div>
                        <div className="text-right flex-1" onClick={() => { setSelectedGameId(game.id); setView('game_details'); }}>
                           <h3 className="font-black text-gray-800 dark:text-white mb-1">{game.title}</h3>
                           <div className="flex items-center justify-end gap-2">
                              <span className={`text-[8px] font-black px-2 py-0.5 rounded-md uppercase ${game.visibility === 'public' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>{game.visibility}</span>
                              <span className="text-[10px] text-gray-400 font-bold tracking-tighter">Level: {game.difficulty}</span>
                           </div>
                        </div>
                        <button onClick={()=>{ setModalType('add_game'); setModalData(game); setShowModal(true); }} className="p-3 bg-white/50 backdrop-blur-sm rounded-2xl text-blue-500 hover:bg-blue-500 hover:text-white border shadow-sm transition-all"><Edit3 className="w-4 h-4" /></button>
                     </div>
                  </div>
               ))}
            </div>
          )}

          {view === 'game_details' && selectedGame && (
            <div className="animate-slide-up space-y-6">
               <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm flex items-center gap-5">
                  <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center text-4xl shadow-inner">{selectedGame.icon}</div>
                  <div className="text-right flex-1">
                     <h2 className="text-xl font-black text-gray-800 dark:text-white">{selectedGame.title}</h2>
                     <p className="text-xs text-gray-400 font-bold mt-1 line-clamp-2">{selectedGame.description}</p>
                  </div>
               </div>
               <div className="flex justify-between items-center px-2">
                  <h3 className="font-black dark:text-white">سلاسل التحديات</h3>
                  <button onClick={() => { setModalType('add_series'); setModalData({ order: (selectedGame.series ? Object.keys(selectedGame.series).length : 0) + 1 }); setShowModal(true); }} className="bg-secondary text-white p-3 rounded-2xl shadow-lg active:scale-90 transition-transform"><Plus className="w-6 h-6" /></button>
               </div>
               <div className="space-y-4">
                  {selectedGame.series ? Object.values(selectedGame.series).sort((a,b)=>a.order-b.order).map(series => (
                     <div key={series.id} className="bg-white dark:bg-gray-900 p-5 rounded-[2.5rem] border shadow-sm flex justify-between items-center group">
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setModalType('add_series'); setModalData(series); setShowModal(true); }} className="p-2 text-blue-500 bg-blue-50 rounded-xl"><Edit3 className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete('series', series.id)} className="p-2 text-red-500 bg-red-50 rounded-xl"><Trash2 className="w-4 h-4" /></button>
                        </div>
                        <div className="flex-1 px-4 text-right cursor-pointer" onClick={()=>{ setSelectedSeriesId(series.id); setView('series_details'); }}>
                           <h4 className="font-black text-gray-800 dark:text-white">{series.title}</h4>
                           <p className="text-[10px] text-gray-400 font-bold">{series.challenges ? Object.keys(series.challenges).length : 0} تحديات</p>
                        </div>
                        <div className="w-12 h-12 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center text-secondary font-black shadow-inner">#{series.order}</div>
                     </div>
                  )) : <div className="py-10 text-center opacity-30"><Layers className="w-16 h-16 mx-auto mb-4" /><p className="font-black">لا توجد سلاسل مضافة</p></div>}
               </div>
            </div>
          )}

          {view === 'series_details' && selectedSeries && (
            <div className="animate-slide-up space-y-6">
               <div className="bg-gradient-to-r from-secondary to-purple-600 p-7 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                  <div className="relative z-10 text-right">
                     <h2 className="text-2xl font-black mb-1">{selectedSeries.title}</h2>
                     <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Series Workflow Editor</p>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 gap-4">
                  <button onClick={() => { setModalData({ type: 'multiple_choice', options: [], media: [] }); setView('challenge_editor'); }} className="w-full py-10 bg-white dark:bg-gray-900 rounded-[3rem] border-4 border-dashed border-gray-100 hover:border-primary flex flex-col items-center justify-center gap-4 group transition-all">
                     <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform"><Plus className="w-8 h-8" /></div>
                     <div className="text-center"><h3 className="font-black text-gray-800 dark:text-white text-lg">إدراج أسئلة جديدة</h3><p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Add Batch Challenges</p></div>
                  </button>
                  
                  {selectedSeries.challenges && Object.values(selectedSeries.challenges).sort((a:any, b:any) => (a.order||0) - (b.order||0)).map((ch, i) => (
                     <div key={i} className="p-5 bg-white dark:bg-gray-900 rounded-[2.2rem] border shadow-sm flex items-center justify-between group">
                        <div className="flex gap-2">
                           <button onClick={()=>{ setModalData(ch); setView('challenge_editor'); }} className="p-2.5 bg-blue-50 text-blue-500 rounded-xl"><Edit3 className="w-4 h-4" /></button>
                           <button onClick={()=>handleDelete('challenge', ch.id)} className="p-2.5 bg-red-50 text-red-500 rounded-xl"><Trash2 className="w-4 h-4" /></button>
                        </div>
                        <div className="text-right flex-1 px-4">
                           <h4 className="font-black text-xs text-gray-800 dark:text-white truncate max-w-[180px]">{ch.question}</h4>
                           <span className="text-[8px] font-black bg-gray-50 px-2 py-0.5 rounded-full uppercase text-gray-400 mt-1 inline-block">{ch.type.replace('_', ' ')}</span>
                        </div>
                        <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-300 font-mono font-bold text-xs">{i+1}</div>
                     </div>
                  ))}
               </div>
            </div>
          )}

          {view === 'challenge_editor' && renderChallengeEditor()}
        </div>
      )}

      {/* --- Simple Modal for Games/Series Basic Settings --- */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setShowModal(false)} />
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-[3rem] sm:rounded-[3.5rem] p-8 shadow-2xl relative animate-slide-up">
            <h2 className="text-xl font-black text-gray-800 dark:text-white mb-8 text-right border-b dark:border-gray-800 pb-4">إعدادات أساسية</h2>
            <div className="space-y-6">
               {modalType === 'add_game' ? (
                  <>
                     <div className="flex gap-3">
                        <input type="text" placeholder="🎮" value={modalData.icon || ''} onChange={e=>setModalData({...modalData, icon: e.target.value})} className="w-16 p-4 bg-gray-50 rounded-2xl text-center text-2xl" />
                        <input type="text" placeholder="اسم اللعبة" value={modalData.title || ''} onChange={e=>setModalData({...modalData, title: e.target.value})} className="flex-1 p-4 bg-gray-50 rounded-2xl text-right font-black" />
                     </div>
                     <textarea placeholder="الوصف..." value={modalData.description || ''} onChange={e=>setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-right text-xs font-bold h-20" />
                     
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-gray-400 uppercase mr-3">مستوى الصعوبة</label>
                           <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-xl gap-1">
                              {['easy', 'medium', 'hard'].map(l=>(
                                 <button key={l} onClick={()=>setModalData({...modalData, difficulty: l})} className={`flex-1 py-2.5 rounded-lg text-[10px] font-black capitalize transition-all ${modalData.difficulty === l ? 'bg-white dark:bg-gray-700 shadow-md text-primary' : 'text-gray-400'}`}>{l}</button>
                              ))}
                           </div>
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-gray-400 uppercase mr-3">حالة الظهور</label>
                           <select value={modalData.visibility || 'public'} onChange={e=>setModalData({...modalData, visibility: e.target.value})} className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 dark:text-white rounded-xl text-right text-[10px] font-black outline-none border-none">
                              <option value="public">عام (متاح للكل)</option>
                              <option value="soon">قريباً (مغلق)</option>
                              <option value="admins">للمشرفين فقط</option>
                              <option value="hidden">مخفي تماماً</option>
                           </select>
                        </div>
                     </div>

                     <label className="block relative w-full h-40 bg-gray-50 dark:bg-gray-800 rounded-[2.5rem] border-4 border-dashed border-gray-100 dark:border-gray-700 overflow-hidden cursor-pointer group shadow-inner">
                        {modalData.coverUrl ? <img src={modalData.coverUrl} className="w-full h-full object-cover" /> : (
                           <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
                              <UploadCloud className="w-10 h-10 text-primary" />
                              <span className="text-[10px] font-black uppercase text-gray-500">رفع صورة غلاف احترافية</span>
                           </div>
                        )}
                        <input type="file" className="hidden" accept="image/*" onChange={async e=>{
                           if(e.target.files?.[0]) setModalData({...modalData, coverUrl: await handleUpload(e.target.files[0], 'cover')})
                        }} />
                        {uploading === 'cover' && <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-20"><Loader2 className="w-8 h-8 animate-spin text-white" /></div>}
                     </label>

                     <button onClick={handleSaveGame} className="w-full py-4 bg-primary text-white rounded-[1.5rem] font-black shadow-lg">حفظ التغييرات</button>
                  </>
               ) : (
                  <>
                     <input type="text" placeholder="عنوان السلسلة" value={modalData.title || ''} onChange={e=>setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-right font-black" />
                     <button onClick={handleSaveSeries} className="w-full py-4 bg-secondary text-white rounded-[1.5rem] font-black shadow-lg">حفظ السلسلة</button>
                  </>
               )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EducationalGamesManager;
