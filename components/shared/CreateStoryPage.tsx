import React, { useState, useRef } from 'react';
import { 
  X, Type, Image as ImageIcon, Video, Check, 
  Upload, Palette, ArrowLeft, RotateCcw, ZoomIn, Move, Play, 
  AlignCenter, Type as TypeIcon, Sparkles, Loader2, Link as LinkIcon,
  HelpCircle, BarChart3, Plus, Trash2, CheckCircle2
} from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import UnifiedFileUploader from './UnifiedFileUploader';

interface CreateStoryPageProps {
  onBack: () => void;
  currentUser?: any;
  userData?: any;
}

const CreateStoryPage: React.FC<CreateStoryPageProps> = ({ onBack, currentUser, userData }) => {
  const user = currentUser || userData;
  const [step, setStep] = useState<'picker' | 'cropper' | 'editor' | 'interactive'>('picker');
  const [buildMode, setBuildMode] = useState<'media' | 'text' | 'quiz' | 'poll'>('media');
  
  // Media State
  const [mediaFile, setMediaFile] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Interactive Data
  const [hasInteractive, setHasInteractive] = useState(false);
  const [interactiveData, setInteractiveData] = useState<any>({
      question: '',
      options: ['', ''],
      correctIndex: 0,
      isPoll: false
  });

  const publishStory = async () => {
      if (!mediaFile && !text && !hasInteractive) return;
      
      setIsPublishing(true);
      try {
          const newStoryRef = push(ref(db, 'sys/community/stories'));
          const payload: any = {
              uid: user?.user_id || user?.uid,
              author: user?.display_name || user?.full_name || 'User',
              authorPhoto: user?.user_photo || user?.profile_image || '',
              mediaUrl: mediaFile || '',
              mediaType: mediaType || 'text',
              text: text,
              timestamp: serverTimestamp(),
              expiresAt: Date.now() + (24 * 60 * 60 * 1000),
              views: []
          };
          
          if (hasInteractive) {
              payload.interactive = {
                  ...interactiveData,
                  options: interactiveData.options.map((o: string) => ({ label: o, votes: 0 }))
              };
          }
          
          await set(newStoryRef, payload);
          alert("تم نشر الحالة بنجاح 🎉");
          onBack();
      } catch (e) {
          console.error("Publishing Error:", e);
          alert("فشل نشر القصة، يرجى التحقق من اتصال الإنترنت");
      } finally {
          setIsPublishing(false);
      }
  };

  if (step === 'picker') {
    return (
      <div className="absolute inset-0 z-50 bg-gray-950 flex flex-col items-center justify-center animate-fade-in text-white p-6">
        <div className="absolute top-8 left-6"><button onClick={onBack} className="p-3 bg-white/10 rounded-full"><X className="w-6 h-6" /></button></div>
        <div className="text-center mb-12"><h1 className="text-3xl font-black mb-2 text-primary">إنشاء قصة</h1><p className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">Express yourself</p></div>
        <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
           <UnifiedFileUploader
              accept="image/*,video/*"
              options={{ category: 'other', entityId: user?.uid || 'user', subPath: 'stories' }}
              onUploadStart={() => setIsUploading(true)}
              onUploadSuccess={(result) => {
                const type = result.fileName.match(/\.(mp4|mov|avi|wmv|webm)$/i) ? 'video' : 'image';
                setMediaFile(result.url);
                setMediaType(type as any);
                setBuildMode('media');
                setStep('editor');
                setIsUploading(false);
              }}
              onUploadError={(err) => {
                setIsUploading(false);
                alert(err);
              }}
           >
             {({ openPicker, isUploading: uploadingNow }) => (
               <button 
                  onClick={() => openPicker('all')} 
                  disabled={isUploading || uploadingNow} 
                  className="aspect-square bg-white/5 border border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 active:scale-95 transition-all group"
               >
                  <div className="bg-primary/20 p-4 rounded-3xl group-hover:scale-110 transition-transform">
                    {isUploading || uploadingNow ? <Loader2 className="w-8 h-8 animate-spin text-primary" /> : <ImageIcon className="w-8 h-8 text-primary" />}
                  </div>
                  <span className="text-xs font-black">صورة أو فيديو</span>
               </button>
             )}
           </UnifiedFileUploader>
           <button onClick={() => { setBuildMode('text'); setStep('editor'); setHasInteractive(false); }} className="aspect-square bg-white/5 border border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 active:scale-95 transition-all group">
              <div className="bg-purple-500/20 p-4 rounded-3xl group-hover:scale-110 transition-transform"><Type className="w-8 h-8 text-purple-500" /></div>
              <span className="text-xs font-black">نص ملون</span>
           </button>
           <button onClick={() => { setBuildMode('quiz'); setStep('interactive'); setHasInteractive(true); setInteractiveData({...interactiveData, isPoll: false}); }} className="aspect-square bg-white/5 border border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 active:scale-95 transition-all group">
              <div className="bg-blue-500/20 p-4 rounded-3xl group-hover:scale-110 transition-transform"><HelpCircle className="w-8 h-8 text-blue-500" /></div>
              <span className="text-xs font-black">سؤال سريع</span>
           </button>
           <button onClick={() => { setBuildMode('poll'); setStep('interactive'); setHasInteractive(true); setInteractiveData({...interactiveData, isPoll: true}); }} className="aspect-square bg-white/5 border border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 active:scale-95 transition-all group">
              <div className="bg-orange-500/20 p-4 rounded-3xl group-hover:scale-110 transition-transform"><BarChart3 className="w-8 h-8 text-orange-500" /></div>
              <span className="text-xs font-black">تصويت</span>
           </button>
        </div>
      </div>
    );
  }

  if (step === 'interactive') {
      return (
          <div className="absolute inset-0 z-50 bg-gray-900 flex flex-col h-full w-full p-6 text-white animate-slide-up">
              <div className="flex justify-between items-center mb-10"><button onClick={() => setStep(mediaFile ? 'editor' : 'picker')} className="p-2 bg-white/10 rounded-full"><ArrowLeft className="w-6 h-6" /></button><h2 className="font-black text-lg">{interactiveData.isPoll ? 'إعداد التصويت' : 'إعداد السؤال'}</h2><div className="w-10"></div></div>
              <div className="space-y-6">
                  <div className="space-y-2"><label className="block text-right text-[10px] font-black text-gray-500 uppercase tracking-widest">اكتب السؤال</label><textarea value={interactiveData.question} onChange={e => setInteractiveData({...interactiveData, question: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[2rem] p-6 text-right text-lg font-bold outline-none focus:border-primary transition-all h-32 resize-none" placeholder="ماذا تود أن تسأل؟" /></div>
                  <div className="space-y-3">
                      <label className="block text-right text-[10px] font-black text-gray-500 uppercase tracking-widest">الخيارات</label>
                      {interactiveData.options.map((opt: string, idx: number) => (
                          <div key={idx} className="flex gap-2 items-center">
                              {!interactiveData.isPoll && <button onClick={() => setInteractiveData({...interactiveData, correctIndex: idx})} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${interactiveData.correctIndex === idx ? 'bg-green-500 text-white' : 'bg-white/10 text-gray-500'}`}><Check className="w-5 h-5" strokeWidth={4} /></button>}
                              <input type="text" value={opt} onChange={e => { const newOpts = [...interactiveData.options]; newOpts[idx] = e.target.value; setInteractiveData({...interactiveData, options: newOpts}); }} className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-4 text-right text-sm font-bold outline-none focus:border-primary" placeholder={`الخيار ${idx + 1}`} />
                              {interactiveData.options.length > 2 && <button onClick={() => setInteractiveData({...interactiveData, options: interactiveData.options.filter((_:any, i:number) => i !== idx)})} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 className="w-4 h-4" /></button>}
                          </div>
                      ))}
                      {interactiveData.options.length < 4 && <button onClick={() => setInteractiveData({...interactiveData, options: [...interactiveData.options, '']})} className="w-full py-3 border-2 border-dashed border-white/10 rounded-2xl text-gray-500 text-[10px] font-black flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-all">+ إضافة خيار</button>}
                  </div>
              </div>
              <div className="mt-auto pb-6"><button onClick={() => { if(interactiveData.question.trim()) { if(mediaFile) setStep('editor'); else publishStory(); } else alert("يرجى كتابة السؤال"); }} className="w-full bg-primary text-white py-5 rounded-[2rem] font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all"><CheckCircle2 className="w-6 h-6" /><span>{mediaFile ? 'تأكيد الإضافة' : 'نشر الآن'}</span></button></div>
          </div>
      );
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col h-full w-full bg-black">
        {/* Editor Implementation Placeholder */}
        <div className="absolute top-8 left-6 right-6 flex justify-between items-center z-50">
            <button onClick={() => setStep('picker')} className="p-3 bg-white/10 rounded-full"><X className="w-6 h-6 text-white" /></button>
            <button onClick={publishStory} disabled={isPublishing} className="px-8 py-3 bg-primary text-white rounded-2xl font-black shadow-lg">
                {isPublishing ? <Loader2 className="w-5 h-5 animate-spin" /> : 'نشر الآن'}
            </button>
        </div>
        <div className="flex-1 flex items-center justify-center">
            {mediaFile && (
                mediaType === 'image' ? (
                    <img src={mediaFile} className="w-full h-auto max-h-screen object-contain" />
                ) : (
                    <video src={mediaFile} autoPlay muted loop className="w-full h-auto max-h-screen object-contain" />
                )
            )}
            {!mediaFile && <div className="text-white text-3xl font-black">قصة نصية</div>}
        </div>
    </div>
  );
};

export default CreateStoryPage;
