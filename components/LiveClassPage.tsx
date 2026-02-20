
import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, Video, MessageCircle, Hand, Users, Send, Flag, MoreVertical } from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { ref, push, onValue, serverTimestamp, get } from 'firebase/database';
import { db } from '../firebase';

interface LiveClassPageProps {
  onLeave: () => void;
}

const LiveClassPage: React.FC<LiveClassPageProps> = ({ onLeave }) => {
  const [showChat, setShowChat] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  
  // Chat State
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Local User State
  const [userUid, setUserUid] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('User');
  const [userPhoto, setUserPhoto] = useState<string>("https://api.dicebear.com/7.x/avataaars/svg?seed=Me");

  // Report State
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Hardcoded Session ID for demo - in production this comes from props
  const sessionId = "live_session_001";

  // Get User from LocalStorage
  useEffect(() => {
    const stored = localStorage.getItem('classedu_user');
    if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.uid) {
            setUserUid(parsed.uid);
            get(ref(db, `users/profiles/${parsed.uid}`)).then(snap => {
                if(snap.exists()) {
                    const u = snap.val();
                    setUserName(u.display_name || 'User');
                    setUserPhoto(u.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=Me");
                }
            });
        }
    }
  }, []);

  useEffect(() => {
      // Listen to live chat messages
      const chatRef = ref(db, `communication/live_chat/${sessionId}/messages`);
      const unsubscribe = onValue(chatRef, (snapshot) => {
          if (snapshot.exists()) {
              const data = snapshot.val();
              const list = Object.entries(data).map(([key, val]: [string, any]) => ({
                  id: key,
                  ...val
              }));
              setMessages(list);
              setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
          }
      });
      return () => unsubscribe();
  }, []);

  const handleSendMessage = async () => {
      if (!inputMessage.trim() || !userUid) return;
      
      try {
          const chatRef = ref(db, `communication/live_chat/${sessionId}/messages`);
          await push(chatRef, {
              text: inputMessage,
              sender: userName,
              uid: userUid,
              timestamp: serverTimestamp()
          });
          setInputMessage('');
      } catch (e) {
          console.error(e);
      }
  };

  return (
    <div className="absolute inset-0 z-50 bg-gray-900 text-white flex flex-col overflow-hidden">
      
      <ReportDialog 
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        type="live"
        targetName="بث مباشر: برمجة متقدمة"
      />

      {/* Top Bar - Absolute */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-20 bg-gradient-to-b from-black/70 to-transparent">
        <div className="flex items-center gap-3">
           <div className="bg-red-600 px-2 py-0.5 rounded text-xs font-bold animate-pulse">LIVE</div>
           <div>
             <h3 className="font-bold text-sm">محاضرة البرمجة المتقدمة</h3>
             <p className="text-xs text-gray-300">د. محمد عبيد</p>
           </div>
        </div>
        <div className="flex items-center gap-2">
            <div className="bg-gray-800/50 px-3 py-1 rounded-full flex items-center gap-2">
               <span className="text-xs font-mono">124</span>
               <Users className="w-3 h-3 text-gray-300" />
            </div>
            
            <div className="relative">
                <button 
                  onClick={() => setShowMenu(!showMenu)} 
                  className="bg-gray-800/50 p-1.5 rounded-full hover:bg-gray-700 transition-colors"
                >
                    <MoreVertical className="w-5 h-5" />
                </button>
                {showMenu && (
                    <div className="absolute top-10 left-0 bg-white rounded-lg overflow-hidden w-32 animate-scale-in origin-top-left shadow-lg">
                        <button 
                          onClick={() => { setIsReportOpen(true); setShowMenu(false); }}
                          className="w-full flex items-center justify-end gap-2 px-3 py-2 text-xs text-red-500 hover:bg-red-50 font-bold"
                        >
                            <span>إبلاغ عن البث</span>
                            <Flag className="w-3 h-3" />
                        </button>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Main Video Area */}
      <div className="flex-1 relative flex items-center justify-center bg-black">
        <img 
            src="https://images.unsplash.com/photo-1544717305-2782549b5136?ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&q=80" 
            alt="Teacher" 
            className="w-full h-full object-contain opacity-80" 
        />
        
        {/* Floating Self View */}
        <div className="absolute bottom-24 right-4 w-28 h-40 bg-gray-800 rounded-lg border border-gray-600 overflow-hidden shadow-lg">
           <div className="w-full h-full flex items-center justify-center bg-gray-700">
             {isVideoOff ? <div className="w-8 h-8 bg-gray-500 rounded-full"></div> : <img src={userPhoto} className="w-full h-full object-cover" />}
           </div>
           <span className="absolute bottom-1 right-1 text-[10px] bg-black/50 px-1 rounded">أنت</span>
        </div>
      </div>

      {/* Chat Overlay (Conditional) */}
      {showChat && (
        <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-sm flex justify-end">
            <div className="w-3/4 h-full bg-white text-gray-800 flex flex-col animate-slide-in-right">
                <div className="p-3 border-b border-gray-100 flex justify-between items-center">
                    <button onClick={() => setShowChat(false)}><X className="w-5 h-5" /></button>
                    <h3 className="font-bold">المحادثة المباشرة</h3>
                </div>
                <div className="flex-1 p-3 overflow-y-auto space-y-3 bg-gray-50">
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex flex-col ${msg.uid === userUid ? 'items-end' : 'items-start'}`}>
                            <span className="text-[10px] text-gray-400">{msg.sender}</span>
                            <span className={`px-2 py-1 rounded-lg text-sm ${msg.uid === userUid ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-800'}`}>
                                {msg.text}
                            </span>
                        </div>
                    ))}
                    <div ref={messagesEndRef}></div>
                </div>
                <div className="p-2 border-t border-gray-100 flex gap-2">
                    <button onClick={handleSendMessage} className="bg-primary text-white p-2 rounded-full"><Send className="w-4 h-4 transform rotate-180" /></button>
                    <input 
                        type="text" 
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="اكتب هنا..." 
                        className="flex-1 bg-gray-100 rounded-full px-3 text-right text-sm outline-none" 
                    />
                </div>
            </div>
        </div>
      )}

      {/* Bottom Controls - Absolute */}
      <div className="absolute bottom-0 left-0 right-0 bg-gray-900 p-4 pb-8 flex justify-around items-center z-20">
         <button 
            onClick={onLeave}
            className="bg-red-500/20 text-red-500 p-3 rounded-full hover:bg-red-500 hover:text-white transition-all"
         >
            <X className="w-6 h-6" />
         </button>

         <button 
            onClick={() => setIsVideoOff(!isVideoOff)} 
            className={`p-3 rounded-full transition-all ${isVideoOff ? 'bg-white text-black' : 'bg-gray-800 text-white'}`}
         >
            <Video className="w-6 h-6" />
         </button>

         <button 
            onClick={() => setIsMuted(!isMuted)} 
            className={`p-3 rounded-full transition-all ${isMuted ? 'bg-white text-black' : 'bg-gray-800 text-white'}`}
         >
            <Mic className="w-6 h-6" />
         </button>

         <button className="bg-gray-800 text-white p-3 rounded-full relative">
            <Hand className="w-6 h-6 text-yellow-400" />
         </button>

         <button onClick={() => setShowChat(!showChat)} className="bg-gray-800 text-white p-3 rounded-full relative">
            <MessageCircle className="w-6 h-6" />
            <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-gray-900"></span>
         </button>
      </div>

    </div>
  );
};

export default LiveClassPage;
