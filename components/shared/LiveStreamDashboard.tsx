import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  ArrowRight, Video, Mic, MessageCircle, Users, Settings, 
  Monitor, Music, Clock, Play, Pause, X, Send, Shield, 
  Presentation, Layout, Hand, Zap, Radio, BarChart3, 
  ListOrdered, Plus, Edit3, Save, Share2, AlertCircle, Eye, Bot, Loader2, CheckCircle,
  TrendingUp, Award, Target, Eraser, Palette, Save as SaveIcon
} from 'lucide-react';
import { ref, onValue, push, set, serverTimestamp, update, get } from 'firebase/database';
import { db, auth } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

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
  
  // Stream Settings & Identity
  const streamId = useMemo(() => streamData?.id || `live_${Date.now()}`, [streamData]);
  const [settings, setSettings] = useState({
    title: streamData?.title || 'محاضرة تفاعلية جديدة',
    thumbnail: streamData?.thumbnail || '',
    introMusic: true,
    focusAlert: true,
    autoAttendance: true
  });

  // State Management
  const [messages, setMessages] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [chatInput, setChatInput] = useState('');

  // Analytics State
  const [sessionStats, setSessionStats] = useState({
      peakViewers: 0,
      avgFocus: 94,
      totalMessages: 0,
      boardUsageCount: 0
  });

  // --- Real-time Data Listeners ---
  useEffect(() => {
    if (streamStatus === 'live' || streamStatus === 'lobby') {
        // Isolated Chat Listener
        const chatRef = ref(db, `comm/live_chat/${streamId}/messages`);
        const unsubChat = onValue(chatRef, snap => {
            if (snap.exists()) {
                const list = Object.entries(snap.val()).map(([k,v]:any)=>({id:k,...v}));
                setMessages(list);
                setSessionStats(prev => ({ ...prev, totalMessages: list.length }));
            }
        });

        // Participants & Focus Listener
        const participantsRef = ref(db, `comm/live_streams/${streamId}/participants`);
        const unsubParts = onValue(participantsRef, snap => {
            if (snap.exists()) {
                const list = Object.entries(snap.val()).map(([k,v]:any)=>({id:k,...v}));
                setParticipants(list);
                // Calculate average focus
                const focusedCount = list.filter(p => p.is_focused).length;
                const avg = list.length > 0 ? Math.round((focusedCount / list.length) * 100) : 100;
                setSessionStats(prev => ({ ...prev, avgFocus: avg, peakViewers: Math.max(prev.peakViewers, list.length) }));
            }
        });

        return () => { unsubChat(); unsubParts(); };
    }
  }, [streamStatus, streamId]);

  // Actions
  const handleStartLobby = () => setStreamStatus('lobby');
  const handleGoLive = () => {
      setStreamStatus('live');
      update(ref(db, `edu/university/curriculum/${hubId}/live/${streamId}`), {
          is_live: true,
          started_at: serverTimestamp()
      });
  };

  const handleEndStream = () => {
      if(confirm('هل تريد إنهاء البث وحفظ الجلسة؟')) {
          setStreamStatus('ended');
          update(ref(db, `edu/university/curriculum/${hubId}/live/${streamId}`), {
              is_live: false,
              ended_at: serverTimestamp(),
              final_stats: sessionStats
          });
      }
  };

  const sendMessage = () => {
      if (!chatInput.trim()) return;
      push(ref(db, `comm/live_chat/${streamId}/messages`), {
          text: chatInput,
          sender: userData?.display_name || 'المعلم',
          senderId: userData?.user_id || 'admin',
          timestamp: serverTimestamp()
      });
      setChatInput('');
  };

  // --- Sub-Views ---

  const SetupView = () => (
    <div className="space-y-6 animate-fade-in p-4 pb-24">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
            <h3 className="font-black text-gray-800 dark:text-white mb-6 text-right">تحضير الاستوديو</h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">عنوان المحاضرة</label>
                    <input type="text" value={settings.title} onChange={e => setSettings({...settings, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border-none focus:ring-2 focus:ring-primary/20 outline-none dark:text-white" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-2xl border flex flex-col items-center gap-2">
                        <Monitor className="w-5 h-5 text-primary" />
                        <span className="text-[10px] font-black">Screen Share</span>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-2xl border flex flex-col items-center gap-2">
                        <Video className="w-5 h-5 text-primary" />
                        <span className="text-[10px] font-black">Camera Only</span>
                    </div>
                </div>
            </div>
        </div>

        <div className="bg-gray-900 rounded-[2.5rem] p-6 text-white space-y-4 shadow-xl border border-white/5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <Shield className="w-5 h-5 text-primary" />
                <h3 className="font-black text-sm">إعدادات الأمان والتفاعل</h3>
            </div>
            <div className="space-y-3">
                {[
                    { key: 'focusAlert', label: 'مراقب الانتباه', sub: 'تنبيه الطلاب عند ترك النافذة', icon: Eye },
                    { key: 'introMusic', label: 'موسيقى الانتظار', sub: 'تشغيل ترحيب صوتي تلقائي', icon: Music },
                    { key: 'autoAttendance', label: 'تحضير تلقائي', sub: 'تسجيل الحضور في سجل الفصل', icon: ListOrdered }
                ].map(item => (
                    <div key={item.key} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl">
                        <input type="checkbox" checked={(settings as any)[item.key]} onChange={e => setSettings({...settings, [item.key]: e.target.checked})} className="toggle toggle-primary toggle-sm" />
                        <div className="text-right flex-1 pr-3">
                            <span className="block text-xs font-bold">{item.label}</span>
                            <span className="text-[9px] text-white/40">{item.sub}</span>
                        </div>
                        <item.icon className="w-4 h-4 text-gray-500" />
                    </div>
                ))}
            </div>
        </div>

        <button onClick={handleStartLobby} className="w-full py-5 bg-primary text-white rounded-[1.8rem] font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
            <Play className="w-6 h-6 fill-current" />
            <span>بدء مرحلة التحضير</span>
        </button>
    </div>
  );

  const LiveView = () => (
    <div className="flex-1 flex flex-col h-full bg-black relative overflow-hidden">
        {/* Main Stream Window */}
        <div className="flex-1 relative flex items-center justify-center">
            {showWhiteboard ? (
                <div className="absolute inset-0 bg-white z-20 flex flex-col p-4 animate-fade-in">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex gap-2">
                            <button className="p-2 bg-gray-100 rounded-lg"><Palette className="w-4 h-4 text-primary" /></button>
                            <button className="p-2 bg-gray-100 rounded-lg"><Eraser className="w-4 h-4 text-gray-400" /></button>
                        </div>
                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest">Smart Whiteboard</h4>
                        <button onClick={() => setShowWhiteboard(false)} className="p-2 bg-red-50 text-red-500 rounded-lg"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="flex-1 border-4 border-dashed border-gray-100 rounded-[2.5rem] flex items-center justify-center text-gray-200">
                        <Presentation className="w-20 h-20 opacity-10" />
                    </div>
                </div>
            ) : (
                <div className="w-full h-full bg-gray-900 flex items-center justify-center relative">
                    <img src="https://images.unsplash.com/photo-1544717305-2782549b5136?w=800" className="w-full h-full object-cover opacity-40 blur-sm" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center animate-pulse">
                            <Video className="w-10 h-10 text-primary" />
                        </div>
                        <p className="text-white/40 text-[10px] font-black uppercase mt-4 tracking-[0.3em]">Streaming Media...</p>
                    </div>
                    
                    <div className="absolute top-6 right-6 flex items-center gap-2 bg-red-600 text-white px-3 py-1 rounded-lg font-black text-[10px] animate-pulse shadow-lg shadow-red-600/20">
                        <Radio className="w-3 h-3" /> LIVE
                    </div>
                    
                    <div className="absolute top-6 left-6 flex flex-col gap-2">
                        <div className="bg-black/40 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[10px] font-black border border-white/10 flex items-center gap-2">
                            <Eye className="w-3.5 h-3.5 text-blue-400" />
                            <span>تركيز الفصل: {sessionStats.avgFocus}%</span>
                        </div>
                        <div className="bg-black/40 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[10px] font-black border border-white/10 flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-emerald-400" />
                            <span>الحضور: {participants.length}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>

        {/* Control Panels */}
        <div className="h-2/5 bg-white dark:bg-gray-950 rounded-t-[3rem] shadow-2xl flex flex-col z-30 border-t dark:border-gray-800">
            <div className="flex p-4 gap-2 border-b dark:border-gray-800">
                <button onClick={() => setActivePanel('chat')} className={`flex-1 py-2.5 rounded-2xl text-[11px] font-black transition-all flex items-center justify-center gap-2 ${activePanel === 'chat' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}>
                    <MessageCircle className="w-4 h-4" /> الدردشة
                </button>
                <button onClick={() => setActivePanel('participants')} className={`flex-1 py-2.5 rounded-2xl text-[11px] font-black transition-all flex items-center justify-center gap-2 ${activePanel === 'participants' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}>
                    <Users className="w-4 h-4" /> الطلاب
                </button>
                <button onClick={() => setActivePanel('tools')} className={`flex-1 py-2.5 rounded-2xl text-[11px] font-black transition-all flex items-center justify-center gap-2 ${activePanel === 'tools' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-50 dark:bg-gray-900 text-gray-400'}`}>
                    <Zap className="w-4 h-4" /> الأدوات
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
                {activePanel === 'chat' && (
                    <div className="space-y-3 pb-4">
                        {messages.map(m => (
                            <div key={m.id} className="flex flex-col text-right">
                                <span className="text-[9px] font-black text-gray-400 mb-1">{m.sender}</span>
                                <span className="bg-gray-50 dark:bg-gray-900 p-3 rounded-2xl rounded-tr-none text-xs font-bold dark:text-gray-200 w-fit ml-auto border dark:border-gray-800">{m.text}</span>
                            </div>
                        ))}
                        {messages.length === 0 && <div className="text-center py-10 opacity-20"><MessageCircle className="w-10 h-10 mx-auto mb-2" /><p className="text-[10px] font-black uppercase">No Messages Yet</p></div>}
                    </div>
                )}
                
                {activePanel === 'participants' && (
                    <div className="space-y-2">
                        {participants.map(p => (
                            <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl border dark:border-gray-800">
                                <div className="flex items-center gap-3">
                                    <div className="relative">
                                        <div className={`w-2.5 h-2.5 rounded-full border-2 border-white dark:border-gray-900 absolute -top-0.5 -right-0.5 ${p.is_focused ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></div>
                                        <div className="w-8 h-8 rounded-lg bg-gray-200 dark:bg-gray-800 overflow-hidden"><img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.id}`} /></div>
                                    </div>
                                    <span className="text-xs font-black dark:text-white">{p.name || 'طالب مجهول'}</span>
                                </div>
                                <button className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm"><Mic className="w-3.5 h-3.5 text-gray-400" /></button>
                            </div>
                        ))}
                    </div>
                )}

                {activePanel === 'tools' && (
                    <div className="grid grid-cols-2 gap-3">
                        <button onClick={() => { setShowWhiteboard(true); setSessionStats(prev => ({ ...prev, boardUsageCount: prev.boardUsageCount + 1 })); }} className="p-5 bg-blue-50 dark:bg-blue-900/20 rounded-[2.2rem] border border-blue-100 dark:border-blue-800 flex flex-col items-center gap-3 hover:bg-blue-100 transition-colors">
                            <Presentation className="w-7 h-7 text-blue-600" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Whiteboard</span>
                        </button>
                        <button onClick={() => alert('إطلاق سؤال سريع...')} className="p-5 bg-purple-50 dark:bg-purple-900/20 rounded-[2.2rem] border border-purple-100 dark:border-purple-800 flex flex-col items-center gap-3 hover:bg-purple-100 transition-colors">
                            <Target className="w-7 h-7 text-purple-600" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Quick Quiz</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Bottom Floating Bar */}
            <div className="p-4 bg-gray-50 dark:bg-gray-900 border-t dark:border-gray-800 flex items-center gap-3">
                <button onClick={handleEndStream} className="p-4 bg-red-500 text-white rounded-2xl shadow-xl shadow-red-500/20 active:scale-90 transition-all"><X className="w-6 h-6" /></button>
                
                <div className="flex-1 relative flex items-center">
                    <input 
                        type="text" 
                        value={chatInput} 
                        onChange={e => setChatInput(e.target.value)} 
                        onKeyPress={e => e.key === 'Enter' && sendMessage()}
                        placeholder="أرسل رسالة للفصل..." 
                        className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl text-right text-xs font-bold shadow-inner outline-none focus:ring-2 focus:ring-primary/20 dark:text-white" 
                    />
                    <button onClick={sendMessage} className="absolute left-2 p-2 bg-primary text-white rounded-xl shadow-lg active:scale-90 transition-all"><Send className="w-4 h-4 rotate-180" /></button>
                </div>

                <div className="flex gap-2">
                    <button onClick={() => setIsVideoOff(!isVideoOff)} className={`p-3 rounded-xl transition-all ${isVideoOff ? 'bg-white text-black' : 'bg-gray-800 text-white'}`}>{isVideoOff ? <VideoIconOff /> : <Video className="w-5 h-5" />}</button>
                    <button onClick={() => setIsMuted(!isMuted)} className={`p-3 rounded-xl transition-all ${isMuted ? 'bg-white text-black' : 'bg-gray-800 text-white'}`}>{isMuted ? <MicOff /> : <Mic className="w-5 h-5" />}</button>
                </div>
            </div>
        </div>
    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-950 h-screen flex flex-col relative animate-fade-in overflow-hidden" dir={dir}>
        {streamStatus !== 'live' && (
            <div className="bg-white dark:bg-gray-900 p-4 pt-10 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800 flex items-center justify-between transition-colors">
                <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl"><ArrowRight className="w-5 h-5 rotate-180" /></button>
                <div className="text-right">
                    <h1 className="text-lg font-black text-gray-800 dark:text-white">قمرة البث المباشر</h1>
                    <p className="text-[9px] text-primary font-black uppercase tracking-widest mt-1">Instructor Studio</p>
                </div>
                <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner border border-primary/5"><Radio className="w-6 h-6" /></div>
            </div>
        )}

        <div className="flex-1 bg-gray-50 dark:bg-gray-950 flex flex-col overflow-hidden">
            {streamStatus === 'setup' && <SetupView />}
            
            {streamStatus === 'lobby' && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-fade-in relative">
                    <div className="absolute inset-0 bg-primary/5 animate-pulse-slow"></div>
                    <div className="w-52 h-52 bg-white dark:bg-gray-800 rounded-[4rem] shadow-2xl flex flex-col items-center justify-center mb-8 border-4 border-primary/20 relative z-10">
                        <Music className="w-12 h-12 text-primary animate-bounce" />
                        <div className="absolute -top-4 -right-4 bg-primary text-white p-4 rounded-full animate-pulse shadow-xl border-4 border-white dark:border-gray-800"><Clock className="w-6 h-6" /></div>
                    </div>
                    <div className="relative z-10">
                        <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2 tracking-tight">غرفة الانتظار مفعلة</h2>
                        <p className="text-xs text-gray-400 font-bold mb-10 leading-relaxed uppercase tracking-widest">{participants.length} Students waiting for you</p>
                        <button onClick={handleGoLive} className="w-full py-5 bg-red-600 text-white rounded-[2rem] font-black shadow-2xl shadow-red-600/30 flex items-center justify-center gap-4 active:scale-95 transition-all hover:bg-red-700">
                            <Radio className="w-6 h-6" />
                            <span>انطلق مباشرة الآن</span>
                        </button>
                    </div>
                </div>
            )}

            {streamStatus === 'live' && <LiveView />}

            {streamStatus === 'ended' && (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-fade-in bg-white dark:bg-gray-900">
                    <div className="w-20 h-20 bg-green-50 dark:bg-green-900/20 rounded-3xl flex items-center justify-center mb-6 border border-green-100 dark:border-green-800 shadow-inner">
                        <CheckCircle className="w-10 h-10 text-green-500" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">اكتملت الحصة بنجاح</h2>
                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-10">Session Analytics Summary</p>
                    
                    <div className="grid grid-cols-2 gap-4 w-full mb-10">
                        <div className="bg-gray-50 dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                            <Users className="w-5 h-5 text-primary" />
                            <span className="text-sm font-black dark:text-white">{sessionStats.peakViewers}</span>
                            <span className="text-[8px] text-gray-400 font-bold uppercase">Peak Viewers</span>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-emerald-500" />
                            <span className="text-sm font-black dark:text-white">{sessionStats.avgFocus}%</span>
                            <span className="text-[8px] text-gray-400 font-bold uppercase">Average Focus</span>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                            <MessageCircle className="w-5 h-5 text-blue-500" />
                            <span className="text-sm font-black dark:text-white">{sessionStats.totalMessages}</span>
                            <span className="text-[8px] text-gray-400 font-bold uppercase">Messages</span>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-800 p-5 rounded-[2rem] border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2">
                            <Award className="w-5 h-5 text-yellow-500" />
                            <span className="text-sm font-black dark:text-white">Auto</span>
                            <span className="text-[8px] text-gray-400 font-bold uppercase">Attendance</span>
                        </div>
                    </div>

                    <button onClick={onBack} className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black shadow-xl active:scale-95 transition-all">العودة للوحة الإدارة</button>
                </div>
            )}
        </div>
    </div>
  );
};

const MicOff = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>;
const VideoIconOff = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.25-3a1 1 0 0 1 1.55.83v11.34a1 1 0 0 1-1.55.83L16 16.5V14"/><path d="M16 11l-3.322-3.322"/><path d="m2 2 20 20"/><path d="M10 14H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/><path d="M7 14v-2"/></svg>;

export default LiveStreamDashboard;
