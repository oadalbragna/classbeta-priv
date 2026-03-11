import React, { useState, useEffect } from 'react';
import { X, Mic, MicOff, Video, VideoOff, Users, MessageCircle, Send, MoreVertical, Shield, Clock } from 'lucide-react';
import { ref, onValue, push, set, serverTimestamp, update, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolLiveViewProps {
  liveData: any;
  userData: any;
  onEnd: () => void;
}

const PrivateSchoolLiveView: React.FC<PrivateSchoolLiveViewProps> = ({ liveData, userData, onEnd }) => {
  const { dir } = useTheme();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [attendees, setAttendees] = useState<any[]>([]);
  const [showChat, setShowChat] = useState(true);
  
  const isTeacher = userData.user_id === liveData.teacher_id;
  const livePath = `edu/priv_sch/live/${liveData.school_id}/${liveData.id}`;

  useEffect(() => {
    // 1. Record Attendance
    if (!isTeacher) {
        update(ref(db, `${livePath}/attendees/${userData.user_id}`), {
            name: userData.display_name,
            photo: userData.user_photo,
            joined_at: serverTimestamp()
        });
    }

    // 2. Listen for messages
    const unsubMsgs = onValue(ref(db, `${livePath}/chat`), (snap) => {
        if (snap.exists()) setMessages(Object.values(snap.val()));
    });

    // 3. Listen for attendees
    const unsubAttendees = onValue(ref(db, `${livePath}/attendees`), (snap) => {
        if (snap.exists()) setAttendees(Object.values(snap.val()));
    });

    return () => {
        unsubMsgs();
        unsubAttendees();
    };
  }, [liveData.id]);

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    const msg = {
        text: newMessage,
        sender_name: userData.display_name,
        sender_id: userData.user_id,
        timestamp: Date.now()
    };
    push(ref(db, `${livePath}/chat`), msg);
    setNewMessage('');
  };

  const handleEndLive = async () => {
      if (isTeacher) {
          if (!confirm('هل تريد إنهاء الحصة المباشرة لجميع الطلاب؟')) return;
          await update(ref(db, livePath), { status: 'ended', ended_at: serverTimestamp() });
          await set(ref(db, `edu/priv_sch/active_streams/${liveData.school_id}_${liveData.grade_id}`), null);
      }
      onEnd();
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-black flex flex-col overflow-hidden text-white font-sans" dir={dir}>
      {/* Video / Content Area */}
      <div className="relative flex-1 bg-gray-900 flex items-center justify-center">
         {/* Simulated Video Placeholder */}
         <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-gray-800 to-black p-10 text-center">
            <div className="w-24 h-24 rounded-full border-4 border-red-500 p-1 mb-6 animate-pulse">
               <img src={liveData.teacher_photo} className="w-full h-full rounded-full object-cover" />
            </div>
            <h2 className="text-xl font-black mb-2">{liveData.teacher_name}</h2>
            <div className="flex items-center gap-2 bg-red-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest animate-bounce">
               <span className="w-2 h-2 bg-white rounded-full"></span>
               مباشر الآن
            </div>
            <p className="mt-10 text-gray-400 font-bold max-w-xs">{liveData.title}</p>
         </div>

         {/* Top Overlay */}
         <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-10">
            <button onClick={handleEndLive} className="p-3 bg-red-600 text-white rounded-2xl shadow-xl hover:bg-red-700 transition-all active:scale-90">
               <X className="w-6 h-6" />
            </button>
            
            <div className="flex flex-col items-end gap-2">
               <div className="bg-black/40 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="text-xs font-black">{attendees.length + 1} مشاهد</span>
               </div>
               <div className="bg-black/40 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span className="text-[10px] font-black">00:45:12</span>
               </div>
            </div>
         </div>
      </div>

      {/* Chat Area */}
      {showChat && (
          <div className="h-[35vh] bg-white dark:bg-gray-900 rounded-t-[3rem] text-gray-800 dark:text-white flex flex-col animate-slide-up shadow-2xl relative z-20">
             <div className="p-4 border-b dark:border-gray-800 flex justify-between items-center px-8">
                <button className="text-gray-400"><MoreVertical className="w-5 h-5" /></button>
                <div className="text-right">
                   <h3 className="text-sm font-black">الدردشة التفاعلية</h3>
                   <p className="text-[8px] text-gray-400 font-bold uppercase tracking-widest">Live Classroom Chat</p>
                </div>
                <div className="w-8"></div>
             </div>

             <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
                {messages.map((m, idx) => (
                    <div key={idx} className="flex flex-col items-end">
                        <span className="text-[8px] font-black text-gray-400 mb-1">{m.sender_name}</span>
                        <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 rounded-2xl rounded-tr-none text-xs font-bold shadow-sm max-w-[80%]">
                            {m.text}
                        </div>
                    </div>
                ))}
             </div>

             <div className="p-4 bg-gray-50 dark:bg-gray-800/50 flex gap-2 items-center">
                <button onClick={handleSendMessage} className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-all">
                   <Send className="w-5 h-5" />
                </button>
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                  placeholder="اسأل المعلم شيئاً..." 
                  className="flex-1 p-4 bg-white dark:bg-gray-800 border-none outline-none rounded-2xl text-right text-xs font-bold dark:text-white" 
                />
             </div>
          </div>
      )}

      {/* Controls Bar */}
      <div className="bg-black border-t border-white/5 p-4 px-10 flex justify-around items-center shrink-0">
         <button className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center"><Mic className="w-6 h-6" /></button>
         <button className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center"><Video className="w-6 h-6" /></button>
         <button onClick={() => setShowChat(!showChat)} className={`w-12 h-12 rounded-full flex items-center justify-center ${showChat ? 'bg-primary text-white' : 'bg-white/5'}`}>
            <MessageCircle className="w-6 h-6" />
         </button>
         <button className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center"><Users className="w-6 h-6" /></button>
      </div>
    </div>
  );
};

export default PrivateSchoolLiveView;
