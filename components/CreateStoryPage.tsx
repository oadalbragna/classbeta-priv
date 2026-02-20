
import React, { useState, useRef } from 'react';
import { 
  X, Type, Image as ImageIcon, Video, Check, 
  Upload, Palette, ArrowLeft, RotateCcw, ZoomIn, Move, Play, 
  AlignCenter, Type as TypeIcon, Sparkles, Loader2, Link as LinkIcon
} from 'lucide-react';
import { ref, push, set, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';

interface CreateStoryPageProps {
  onBack: () => void;
  currentUser: any;
}

const CreateStoryPage: React.FC<CreateStoryPageProps> = ({ onBack, currentUser }) => {
  const [step, setStep] = useState<'picker' | 'cropper' | 'editor'>('picker');
  const [mediaFile, setMediaFile] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [tgMessageId, setTgMessageId] = useState<number | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Cropper State
  const [cropScale, setCropScale] = useState(1);
  const [cropRotation, setCropRotation] = useState(0);
  const [cropPosition, setCropPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Editor State
  const [text, setText] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#1a1a1a'); 
  const [fontStyle, setFontStyle] = useState<'modern' | 'classic' | 'neon'>('modern');
  const [showColorPicker, setShowColorPicker] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#1f2937', '#ffffff', '#000000'];
  const fontStyles = {
    modern: 'font-sans font-bold',
    classic: 'font-serif font-medium italic',
    neon: 'font-mono font-bold drop-shadow-[0_0_5px_rgba(255,255,255,0.8)]'
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploading(true);
      
      const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
      const chatId = '1086351274';
      const isVideo = file.type.startsWith('video');
      
      const formData = new FormData();
      formData.append('chat_id', chatId);
      formData.append(isVideo ? 'video' : 'photo', file);

      try {
          const method = isVideo ? 'sendVideo' : 'sendPhoto';
          const response = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
            method: 'POST',
            body: formData
          });
          const data = await response.json();

          if (data.ok) {
            // حفظ معرف الرسالة
            setTgMessageId(data.result.message_id);
            
            const fileId = isVideo ? data.result.video.file_id : data.result.photo[data.result.photo.length - 1].file_id;
            
            const fileDataRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
            const fileRes = await fileDataRes.json();
            
            if (fileRes.ok) {
                const url = `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`;
                setMediaFile(url);
                setMediaType(isVideo ? 'video' : 'image');
                setStep(isVideo ? 'editor' : 'cropper');
            }
          }
      } catch (err) {
          alert("فشل رفع الوسائط");
      } finally {
          setIsUploading(false);
      }
    }
  };

  const publishStory = async () => {
      if (isPublishing || !currentUser) return;
      setIsPublishing(true);
      
      try {
          const storiesRef = ref(db, 'communication/stories');
          const newStoryRef = push(storiesRef);
          
          await set(newStoryRef, {
              uid: currentUser.user_id || currentUser.uid,
              userName: currentUser.display_name || 'مستخدم',
              userAvatar: currentUser.user_photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`,
              type: mediaFile ? mediaType : 'text',
              content: mediaFile || text,
              background: bgColor,
              textColor: textColor,
              fontStyle: fontStyle,
              tgMessageId: tgMessageId, // التأكد من حفظ معرف الرسالة في فيربيس
              timestamp: serverTimestamp(),
              views: {},
              reactions: {}
          });
          
          onBack();
      } catch (e) {
          console.error(e);
          alert("فشل نشر القصة");
      } finally {
          setIsPublishing(false);
      }
  };

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    setDragStart({ x: clientX - cropPosition.x, y: clientY - cropPosition.y });
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    setCropPosition({ x: clientX - dragStart.x, y: clientY - dragStart.y });
  };

  if (step === 'picker') {
    return (
      <div className="absolute inset-0 z-50 bg-gray-900 flex flex-col items-center justify-center animate-fade-in text-white">
        <input type="file" border-primary ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileSelect} />
        <div className="absolute top-4 left-4"><button onClick={onBack} className="p-2 bg-white/10 rounded-full"><X className="w-6 h-6" /></button></div>

        <div className="flex flex-col gap-6 w-full max-w-xs px-4">
           <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-3 border border-white/10 active:scale-95 transition-all disabled:opacity-50">
              <div className="bg-white/20 p-4 rounded-full">
                {isUploading ? <Loader2 className="w-8 h-8 text-white animate-spin" /> : <ImageIcon className="w-8 h-8 text-white" />}
              </div>
              <span className="text-lg font-bold">{isUploading ? 'جاري الرفع...' : 'معرض الصور والفيديو'}</span>
           </button>

           <button onClick={() => { setMediaType(null); setMediaFile(null); setStep('editor'); }} className="bg-gradient-to-r from-purple-500 to-pink-600 p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-3 border border-white/10 active:scale-95 transition-all">
              <div className="bg-white/20 p-4 rounded-full"><Type className="w-8 h-8 text-white" /></div>
              <span className="text-lg font-bold">نص فقط</span>
           </button>
        </div>
      </div>
    );
  }

  if (step === 'cropper' && mediaFile) {
    return (
      <div className="absolute inset-0 z-50 bg-black flex flex-col h-full w-full select-none" onMouseMove={handleMouseMove} onTouchMove={handleMouseMove} onMouseUp={() => setIsDragging(false)} onTouchEnd={() => setIsDragging(false)}>
        <div className="h-16 px-4 flex justify-between items-center bg-black z-20">
           <button onClick={() => setStep('picker')} className="text-white flex items-center gap-1 opacity-80"><X className="w-6 h-6" /><span className="text-sm">إلغاء</span></button>
           <h1 className="text-white font-bold text-lg">تحرير الصورة</h1>
           <button onClick={() => setStep('editor')} className="text-primary font-bold text-sm bg-white px-4 py-1.5 rounded-full">تم</button>
        </div>
        <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-[#111]">
           <div className="relative w-full max-w-md aspect-[9/16] overflow-hidden shadow-2xl border-y border-white/10 bg-black/50">
              <div className="w-full h-full relative cursor-move" onMouseDown={handleMouseDown} onTouchStart={handleMouseDown} style={{ transform: `translate(${cropPosition.x}px, ${cropPosition.y}px) scale(${cropScale}) rotate(${cropRotation}deg)`, transformOrigin: 'center', transition: isDragging ? 'none' : 'transform 0.2s ease-out' }}>
                 <img src={mediaFile} className="w-full h-full object-contain pointer-events-none" alt="Crop" />
              </div>
           </div>
        </div>
        <div className="bg-black p-6 pb-10 z-20 space-y-6">
           <div className="flex items-center gap-4 px-4"><ZoomIn className="w-5 h-5 text-gray-400" /><input type="range" min="1" max="3" step="0.1" value={cropScale} onChange={(e) => setCropScale(parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white" /></div>
           <div className="flex justify-around items-center"><button onClick={() => setCropRotation(p => p+90)} className="flex flex-col items-center gap-1 text-gray-300"><div className="p-3 bg-gray-800 rounded-full"><RotateCcw className="w-5 h-5" /></div><span className="text-[10px]">تدوير</span></button><button onClick={() => { setCropScale(1); setCropRotation(0); setCropPosition({x:0, y:0}); }} className="flex flex-col items-center gap-1 text-gray-300"><div className="p-3 bg-gray-800 rounded-full"><Move className="w-5 h-5" /></div><span className="text-[10px]">إعادة ضبط</span></button></div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col h-full w-full transition-colors duration-500" style={{ backgroundColor: mediaFile ? '#000' : bgColor }}>
      <div className="flex justify-between items-center p-4 pt-6 z-30 bg-gradient-to-b from-black/60 to-transparent">
         <button onClick={() => setStep(mediaFile ? 'cropper' : 'picker')} className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10"><ArrowLeft className="w-5 h-5" /></button>
         <div className="flex gap-3">
            <button onClick={() => setFontStyle(p => p === 'modern' ? 'classic' : p === 'classic' ? 'neon' : 'modern')} className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10"><TypeIcon className="w-5 h-5" /></button>
            <button onClick={() => setShowColorPicker(!showColorPicker)} className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10"><Palette className="w-5 h-5" /></button>
         </div>
      </div>

      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
         {mediaFile && (
            <div className="absolute inset-0 z-0 flex items-center justify-center bg-black overflow-hidden">
               {mediaType === 'video' ? (
                 <video ref={videoRef} src={mediaFile} className="w-full max-h-full object-contain z-10" autoPlay loop muted playsInline />
               ) : (
                 <div className="w-full h-full relative z-10" style={{ transform: `translate(${cropPosition.x}px, ${cropPosition.y}px) scale(${cropScale}) rotate(${cropRotation}deg)` }}><img src={mediaFile} className="w-full h-full object-contain" alt="Story" /></div>
               )}
            </div>
         )}
         <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب هنا..." className={`relative z-20 w-full bg-transparent text-center text-3xl outline-none resize-none overflow-hidden h-1/2 flex items-center justify-center p-8 drop-shadow-2xl placeholder:text-white/50 ${fontStyles[fontStyle]}`} style={{ color: textColor }} />
      </div>

      {showColorPicker && (
        <div className="absolute bottom-24 left-0 right-0 p-4 z-30 animate-slide-up">
           <div className="bg-black/60 backdrop-blur-md rounded-2xl p-4 border border-white/10">
              <span className="text-white text-[10px] font-black uppercase mb-3 block">اختر اللون</span>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 no-scrollbar">
                 {colors.map(c => (
                   <button key={c} onClick={() => mediaFile ? setTextColor(c) : setBgColor(c)} className={`w-8 h-8 rounded-full border-2 shrink-0 ${ (mediaFile ? textColor : bgColor) === c ? 'border-white scale-110' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                 ))}
              </div>
           </div>
        </div>
      )}

      <div className="absolute bottom-6 right-6 left-6 z-30 flex justify-between items-end">
         <div className="bg-black/40 backdrop-blur-md rounded-full px-4 py-2 text-white text-xs font-bold border border-white/10 flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            قصتك
         </div>
         <button onClick={publishStory} disabled={isPublishing || (!mediaFile && !text.trim())} className="bg-primary text-white w-14 h-14 rounded-full shadow-xl flex items-center justify-center hover:scale-110 transition-all border-4 border-black/20 disabled:opacity-50">
            {isPublishing ? <Loader2 className="w-7 h-7 animate-spin" /> : <Check className="w-7 h-7" strokeWidth={3} />}
         </button>
      </div>
    </div>
  );
};

export default CreateStoryPage;
