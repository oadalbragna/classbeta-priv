
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, Video, Mic, MessageCircle, Users, Settings, 
  Monitor, Music, Clock, Play, Pause, X, Send, Shield, 
  Presentation, Layout, Hand, Zap, Radio, BarChart3, 
  ListOrdered, Plus, Edit3, Save, Share2, AlertCircle, Eye, Bot, Loader2, CheckCircle
} from 'lucide-react';
import { ref, onValue, push, set, serverTimestamp, update, get } from 'firebase/database';
import { db, auth } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';

interface LiveStreamDashboardProps {
  onBack: () => void;
  streamData?: any;
  userData?: any;
  hubId: string;
}

const LiveStreamDashboard: React.FC<LiveStreamDashboardProps> = ({ onBack, streamData, userData, hubId }) => {
  const { dir } = useTheme();
  const [streamStatus, setStreamStatus] = useState<'setup' | 'lobby' | 'live' | 'ended'>('setup');
  const [activePanel, setActivePanel] = useState<'chat' | 'participants' | 'tools'>('chat');
  
  const [settings, setSettings] = useState({
    title: streamData?.title || 'محاضرة تفاعلية جديدة',
    thumbnail: streamData?.thumbnail || '',
    introMusic: true,
    showCountdown: true,
    focusAlert: true,
    autoAttendance: true
  });

  const [messages, setMessages] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [focusScore, setFocusScore] = useState(98);
  const [showWhiteboard, setShowWhiteboard] = useState(false);

  useEffect(() => {
    if (streamData?.id) {
        setStreamStatus('lobby');
        const chatRef = ref(db, `communication/live_chat/${streamData.id}/messages`);
        onValue(chatRef, snap => {
            setMessages(snap.exists() ? Object.entries(snap.val()).map(([k,v]:any)=>({id:k,...v})) : []);
        });
        setParticipants([
            { id: '1', name: 'أحمد علي', status: 'active', focused: true },
            { id: '2', name: 'سارة محمد', status: 'active', focused: false },
            { id: '3', name: 'خالد يوسف', status: 'waiting', focused: true }
        ]);
    }
  }, [streamData]);

  const handleStartLobby = () => setStreamStatus('lobby');
  const handleGoLive = () => {
      setStreamStatus('live');
      if(streamData?.id) {
          update(ref(db, `education/university/curriculum/${hubId}/live/${streamData.id}`), {
              is_live: true,
              started_at: serverTimestamp()
          });
      }
  };

  const handleEndStream = () => {
      if(confirm('هل تريد إنهاء البث وحفظ التسجيل؟')) setStreamStatus('ended');
  };

  const SetupView = () => (
    <div className="space-y-6 animate-fade-in p-4 pb-24">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
            <h3 className="font-black text-gray-800 dark:text-white mb-6 text-right">إعدادات المحاضرة</h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">عنوان البث</label>
                    <input type="text" value={settings.title} onChange={e => setSettings({...settings, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border outline-none" />
                </div>
                <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">رابط صورة الغلاف (Thumbnail)</label>
                    <input type="text" value={settings.thumbnail} onChange={e => setSettings({...settings, thumbnail: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-left font-mono text-xs border outline-none" />
                </div>
            </div>
        </div>
        <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white space-y-4 shadow-xl">
            <h3 className="font-black text-sm mb-4">أدوات التحكم الذكية</h3>
            <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl">
                    <input type="checkbox" checked={settings.focusAlert} onChange={e => setSettings({...settings, focusAlert: e.target.checked})} className="toggle toggle-primary toggle-sm" />
                    <div className="text-right">
                        <span className="block text-xs font-bold">Focus Alert 👁️</span>
                        <span className="text-[9px] text-white/40">تنبيه الطلاب عند ترك تبويب المحاضرة</span>
                    </div>
                </div>
            </div>
        </div>
        <button onClick={handleStartLobby} className="w-full py-5 bg-primary text-white rounded-[1.8rem] font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
            <Monitor className="w-6 h-6" />
            <span>تفعيل غرفة الانتظار</span>
        </button>
    </div>
  );

  const LiveView = () => (
    <div className="flex-1 flex flex-col h-full bg-black relative overflow-hidden">
        <div className="flex-1 relative flex items-center justify-center">
            {showWhiteboard ? (
                <div className="absolute inset-0 bg-white z-20 flex flex-col items-center justify-center p-10 animate-fade-in">
                    <div className="w-full h-full border-4 border-dashed border-gray-200 rounded-[3rem] flex items-center justify-center text-gray-300">
                        <Presentation className="w-20 h-20 opacity-10" />
                        <p className="font-black">Smart Whiteboard Active</p>
                    </div>
                    <button onClick={() => setShowWhiteboard(false)} className="absolute top-6 left-6 p-3 bg-red-500 text-white rounded-full"><X className="w-5 h-5" /></button>
                </div>
            ) : (
                <div className="w-full h-full bg-gray-900 flex items-center justify-center relative">
                    <img src="https://images.unsplash.com/photo-1544717305-2782549b5136?w=800" className="w-full h-full object-cover opacity-60" />
                    <div className="absolute top-6 right-6 flex items-center gap-2 bg-red-600 text-white px-3 py-1 rounded-lg font-black text-[10px] animate-pulse"><Radio className="w-3 h-3" /> LIVE</div>
                    <div className="absolute top-6 left-6 bg-black/40 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[10px] font-black border border-white/10 flex items-center gap-2"><Eye className="w-3 h-3 text-blue-400" /><span>تركيز الفصل: {focusScore}%</span></div>
                </div>
            )}
        </div>
        <div className="h-2/5 bg-white dark:bg-gray-950 rounded-t-[3rem] shadow-2xl flex flex-col z-30">
            <div className="flex p-4 gap-2 border-b dark:border-gray-800">
                <button onClick={() => setActivePanel('chat')} className={`px-6 py-2 rounded-2xl text-[11px] font-black transition-all ${activePanel === 'chat' ? 'bg-primary text-white' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}>الدردشة</button>
                <button onClick={() => setActivePanel('participants')} className={`px-6 py-2 rounded-2xl text-[11px] font-black transition-all ${activePanel === 'participants' ? 'bg-primary text-white' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}>الطلاب ({participants.length})</button>
                <button onClick={() => setActivePanel('tools')} className={`px-6 py-2 rounded-2xl text-[11px] font-black transition-all ${activePanel === 'tools' ? 'bg-primary text-white' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}>الأدوات</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
                {activePanel === 'chat' && messages.map(m => <div key={m.id} className="flex flex-col text-right mb-3"><span className="text-[9px] font-black text-gray-400">{m.sender}</span><span className="bg-gray-50 dark:bg-gray-900 p-3 rounded-2xl rounded-tr-none text-xs font-bold dark:text-gray-200 w-fit ml-auto">{m.text}</span></div>)}
                {activePanel === 'participants' && participants.map(p => <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl mb-2"><div className="flex items-center gap-2"><div className={`w-2 h-2 rounded-full ${p.focused ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></div><span className="text-xs font-black dark:text-white">{p.name}</span></div><button className="p-1.5 bg-white dark:bg-gray-800 rounded-lg shadow-sm"><Mic className="w-3.5 h-3.5 text-gray-400" /></button></div>)}
                {activePanel === 'tools' && <div className="grid grid-cols-2 gap-3"><button onClick={() => setShowWhiteboard(true)} className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-[2rem] border border-blue-100 flex flex-col items-center gap-2"><Presentation className="w-6 h-6 text-blue-600" /><span className="text-[10px] font-black">السبورة</span></button></div>}
            </div>
            <div className="p-6 pb-10 flex justify-around items-center bg-gray-50 dark:bg-gray-900 border-t dark:border-gray-800">
                <button onClick={handleEndStream} className="p-4 bg-red-500 text-white rounded-full shadow-lg shadow-red-500/30 active:scale-95 transition-all"><X className="w-6 h-6" /></button>
                <button onClick={() => setIsVideoOff(!isVideoOff)} className={`p-4 rounded-full shadow-lg transition-all ${isVideoOff ? 'bg-white text-black' : 'bg-gray-800 text-white'}`}><Video className="w-6 h-6" /></button>
                <button onClick={() => setIsMuted(!isMuted)} className={`p-4 rounded-full shadow-lg transition-all ${isMuted ? 'bg-white text-black' : 'bg-gray-800 text-white'}`}><Mic className="w-6 h-6" /></button>
            </div>
        </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-950 h-screen flex flex-col relative animate-fade-in" dir={dir}>
        {streamStatus !== 'live' && (
            <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b flex items-center justify-between">
                <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-2xl"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                <div className="text-right"><h1 className="text-lg font-black text-gray-800 dark:text-white">قمرة البث المباشر</h1><p className="text-[9px] text-primary font-black uppercase tracking-widest">Instructor Console</p></div>
                <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><Radio className="w-6 h-6" /></div>
            </div>
        )}
        <div className="flex-1 overflow-y-auto no-scrollbar bg-gray-50 dark:bg-gray-950 flex flex-col">
            {streamStatus === 'setup' && <SetupView />}
            {streamStatus === 'lobby' && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                    <div className="w-48 h-48 bg-white dark:bg-gray-800 rounded-[4rem] shadow-2xl flex flex-col items-center justify-center mb-8 border-4 border-primary/20 relative"><Music className="w-12 h-12 text-primary animate-bounce" /><div className="absolute -top-4 -right-4 bg-primary text-white p-3 rounded-full animate-pulse shadow-lg"><Clock className="w-5 h-5" /></div></div>
                    <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-3">غرفة الانتظار مفعلة</h2>
                    <p className="text-sm text-gray-400 font-bold mb-10 leading-relaxed">الطلاب يستمعون لموسيقى الترحيب الآن.<br/> {participants.length} طلاب في الانتظار.</p>
                    <button onClick={handleGoLive} className="w-full py-5 bg-red-600 text-white rounded-[2rem] font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all"><Radio className="w-6 h-6" /><span>بث مباشر الآن</span></button>
                </div>
            )}
            {streamStatus === 'live' && <LiveView />}
            {streamStatus === 'ended' && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                    <div className="w-24 h-24 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-6"><CheckCircle className="w-12 h-12 text-green-500" /></div>
                    <h2 className="text-2xl font-black text-gray-800 dark:text-white">انتهت المحاضرة</h2>
                    <p className="text-sm text-gray-400 font-bold mb-8">تم حفظ التسجيل وفهرسته تلقائياً للطلاب.</p>
                    <button onClick={onBack} className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black">العودة للوحة التحكم</button>
                </div>
            )}
        </div>
    </div>
  );
};

export default LiveStreamDashboard;
