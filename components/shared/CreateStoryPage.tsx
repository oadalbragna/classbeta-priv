import React, { useState, useRef } from 'react';
import { 
  X, Type, Image as ImageIcon, Video, Check, 
  Upload, Palette, ArrowLeft, RotateCcw, ZoomIn, Move, Play, 
  AlignCenter, Type as TypeIcon, Sparkles, Loader2, Link as LinkIcon,
  HelpCircle, BarChart3, Plus, Trash2, CheckCircle2
} from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { ImageProcessingService } from '../../services/ImageProcessingService';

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
  const [tgMessageId, setTgMessageId] = useState<string | null>(null);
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

  // Editor State
  const [text, setText] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#1a1a1a'); 
  const [fontStyle, setFontStyle] = useState<'modern' | 'classic' | 'neon'>('modern');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploading(true);
      try {
          const result = await ImageProcessingService.uploadToTelegram(file);
          setMediaFile(result.url);
          setTgMessageId(result.shortId);
          setMediaType(file.type.startsWith('video') ? 'video' : 'image');
          setStep(file.type.startsWith('video') ? 'editor' : 'cropper');
      } catch (err) {
          alert("فشل رفع الملف");
      } finally {
          setIsUploading(false);
      }
    }
  };

  const publishStory = async () => {
      // 1. الأساسيات
      if (isPublishing) return;
      
      const userId = user?.user_id || user?.uid;
      if (!userId) return alert("خطأ: لم يتم العثور على هوية المستخدم. يرجى إعادة تسجيل الدخول.");

      // 2. التحقق من وجود محتوى
      const hasContent = mediaFile || text.trim() || (hasInteractive && interactiveData.question.trim());
      if (!hasContent) return alert("يرجى إضافة محتوى (نص أو ميديا) للقصة أولاً");

      // 3. التحقق من البيانات التفاعلية
      if (hasInteractive) {
          if (!interactiveData.question.trim() || interactiveData.options.some((o: string) => !o.trim())) {
              return alert("يرجى إكمال بيانات السؤال والخيارات أولاً");
          }
      }

      setIsPublishing(true);
      
      try {
          const storiesRef = ref(db, 'comm/engagement/stories');
          const newStoryRef = push(storiesRef);
          
          let finalType = 'media';
          if (hasInteractive) {
              finalType = interactiveData.isPoll ? 'poll' : 'quiz';
          } else if (!mediaFile && text.trim()) {
              finalType = 'text';
          } else if (mediaFile) {
              finalType = mediaType || 'image';
          }

          const payload: any = {
              uid: userId,
              userName: user.display_name || user.username || 'طالب',
              userAvatar: user.user_photo || '',
              type: finalType,
              content: mediaFile || text || '',
              timestamp: serverTimestamp(),
              views: {},
              reactions: {}
          };

          if (mediaFile) {
              payload.tgMessageId = tgMessageId || "";
              payload.mediaType = mediaType;
          } else {
              payload.background = bgColor;
              payload.textColor = textColor;
              payload.fontStyle = fontStyle;
          }

          if (finalType === 'quiz') {
              payload.quizData = {
                  question: interactiveData.question,
                  options: interactiveData.options,
                  correctIndex: interactiveData.correctIndex
              };
              if (!mediaFile && !text) payload.content = "QUIZ_STORY"; 
          }

          if (finalType === 'poll') {
              payload.pollData = {
                  question: interactiveData.question,
                  options: interactiveData.options.map((o: string) => ({ label: o, votes: 0 }))
              };
              if (!mediaFile && !text) payload.content = "POLL_STORY";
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
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileSelect} />
        <div className="absolute top-8 left-6"><button onClick={onBack} className="p-3 bg-white/10 rounded-full"><X className="w-6 h-6" /></button></div>
        <div className="text-center mb-12"><h1 className="text-3xl font-black mb-2 text-primary">إنشاء قصة</h1><p className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">Express yourself</p></div>
        <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
           <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="aspect-square bg-white/5 border border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 active:scale-95 transition-all group">
              <div className="bg-primary/20 p-4 rounded-3xl group-hover:scale-110 transition-transform">
                {isUploading ? <Loader2 className="w-8 h-8 animate-spin text-primary" /> : <ImageIcon className="w-8 h-8 text-primary" />}
              </div>
              <span className="text-xs font-black">صورة أو فيديو</span>
           </button>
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
      <div className="flex justify-between items-center p-4 pt-8 z-30 bg-gradient-to-b from-black/60 to-transparent">
         <button onClick={() => setStep('picker')} className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10"><ArrowLeft className="w-5 h-5" /></button>
         <div className="flex gap-3">
            {mediaFile && (
                <>
                    <button onClick={() => { setHasInteractive(true); setInteractiveData({...interactiveData, isPoll: false}); setStep('interactive'); }} className={`p-2 backdrop-blur-md rounded-full border border-white/10 transition-all ${hasInteractive && !interactiveData.isPoll ? 'bg-blue-500 text-white' : 'bg-black/20 text-white'}`}><HelpCircle className="w-5 h-5" /></button>
                    <button onClick={() => { setHasInteractive(true); setInteractiveData({...interactiveData, isPoll: true}); setStep('interactive'); }} className={`p-2 backdrop-blur-md rounded-full border border-white/10 transition-all ${hasInteractive && interactiveData.isPoll ? 'bg-orange-500 text-white' : 'bg-black/20 text-white'}`}><BarChart3 className="w-5 h-5" /></button>
                </>
            )}
            {!mediaFile && <button onClick={() => setBgColor('#'+Math.floor(Math.random()*16777215).toString(16))} className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10"><Palette className="w-5 h-5" /></button>}
         </div>
      </div>
      <div className="flex-1 relative flex items-center justify-center overflow-hidden" style={{ backgroundColor: mediaFile ? '#000' : bgColor }}>
         {mediaFile ? (
            <div className="w-full h-full relative">
                {mediaType === 'video' ? <video src={mediaFile} className="w-full h-full object-contain" autoPlay loop muted playsInline /> : <img src={mediaFile} className="w-full h-full object-contain" alt="Story" />}
                {hasInteractive && <div className="absolute inset-0 flex items-center justify-center p-10 pointer-events-none"><div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-3xl text-white text-center shadow-2xl animate-pulse"><p className="text-[10px] font-black uppercase mb-1 opacity-60">{interactiveData.isPoll ? 'Poll Active' : 'Quiz Active'}</p><p className="text-sm font-bold truncate max-w-[200px]">{interactiveData.question}</p></div></div>}
            </div>
         ) : <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب شيئاً..." className="w-full bg-transparent text-center text-3xl font-black text-white outline-none resize-none px-10" />}
      </div>
      <div className="p-6 pb-12 flex justify-between items-center bg-gradient-to-t from-black/80 to-transparent z-30">
         <div className="flex flex-col"><span className="text-white font-black text-xs">نشر الآن</span><span className="text-white/40 text-[9px] font-bold uppercase">To all students</span></div>
         <button onClick={publishStory} disabled={isPublishing} className="bg-primary text-white w-16 h-16 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all border-4 border-black/20">
            {isPublishing ? <Loader2 className="w-8 h-8 animate-spin" /> : <Check className="w-8 h-8" strokeWidth={4} />}
         </button>
      </div>
    </div>
  );
};

export default CreateStoryPage;
