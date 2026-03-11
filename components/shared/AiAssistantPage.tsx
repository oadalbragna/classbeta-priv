
import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Send, Sparkles, Bot, Mic, Copy, ThumbsUp, RotateCcw, Flag, Check, BrainCircuit, BarChart3, AlertCircle, BookOpen, Lightbulb } from 'lucide-react';
import ReportDialog from './ReportDialog';
import { db } from '../../firebase';
import { ref, push, onValue, set, serverTimestamp, query, orderByChild, limitToLast, get } from 'firebase/database';
import { AIChatMessage, WeakTopic } from '../../types';

interface AiAssistantPageProps {
  onBack: () => void;
}

const AiAssistantPage: React.FC<AiAssistantPageProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'insights'>('chat');
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  
  // Local User State
  const [userUid, setUserUid] = useState<string | null>(null);
  const [localUserData, setLocalUserData] = useState<any>(null);

  // Analytics State
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [learningPatterns, setLearningPatterns] = useState<any[]>([]);
  
  // Report State
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Session and User from LocalStorage
  useEffect(() => {
    // 1. Get User
    const stored = localStorage.getItem('classedu_user');
    if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.uid) {
            setUserUid(parsed.uid);
            // Optionally fetch profile for name/photo if needed for chat UI (user avatar)
            // But chat only stores 'user' or 'bot', avatar is usually generic or fetched on render.
            // Let's fetch basic profile for consistency
            get(ref(db, `sys/users/profiles/${parsed.uid}`)).then(snap => {
                if(snap.exists()) setLocalUserData(snap.val());
            });
        }
    }

    // 2. Session
    const dateStr = new Date().toISOString().split('T')[0];
    const sid = `session_${dateStr}`; 
    setSessionId(sid);
  }, []);

  // Fetch Messages
  useEffect(() => {
    if (!userUid || !sessionId) return;
    
    const chatRef = ref(db, `ai/assist/chat_history/${userUid}/${sessionId}`);
    const q = query(chatRef, orderByChild('timestamp'), limitToLast(50));

    const unsubscribe = onValue(q, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const loadedMsgs = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key,
          ...val
        })).sort((a, b) => a.timestamp - b.timestamp);
        setMessages(loadedMsgs);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      } else {
        // Initial Greeting if empty
        if (messages.length === 0) {
            setMessages([{
                id: 'init',
                text: 'مرحباً بك! 👋 أنا مساعدك الدراسي الذكي. كيف يمكنني مساعدتك اليوم في دروسك؟',
                sender: 'bot',
                timestamp: Date.now()
            }]);
        }
      }
    });

    return () => unsubscribe();
  }, [sessionId, userUid]);

  // Fetch Insights
  useEffect(() => {
    if (!userUid) return;

    // Path: ai/insights/{userUID}/weak_topics
    const weakRef = ref(db, `ai/insights/${userUid}/weak_topics`);
    onValue(weakRef, (snap) => {
        if(snap.exists()) {
            const data = snap.val();
            const formatted = Array.isArray(data) ? data : Object.values(data);
            setWeakTopics(formatted as WeakTopic[]);
        } else {
            // Fallback Mock Data for Demo
            setWeakTopics([
                { id: '1', topicName: 'قوانين نيوتن', subject: 'الفيزياء', errorRate: 75, recommendedResources: ['درس الميكانيكا'] },
                { id: '2', topicName: 'الإعراب', subject: 'اللغة العربية', errorRate: 60 }
            ]);
        }
    });

    const patternRef = ref(db, `ai/insights/${userUid}/learning_patterns`);
    onValue(patternRef, (snap) => {
        if(snap.exists()) {
            const data = snap.val();
            const formatted = Array.isArray(data) ? data : Object.values(data);
            setLearningPatterns(formatted);
        } else {
            setLearningPatterns([
                { subject: 'الرياضيات', strength: 85, engagement: 90 },
                { subject: 'الفيزياء', strength: 40, engagement: 60 }
            ]);
        }
    });

  }, [userUid]);

  const handleSend = async () => {
    if (!input.trim() || !userUid || !sessionId) return;

    const userText = input;
    setInput('');
    setIsTyping(true);

    try {
        const chatRef = ref(db, `ai/assist/chat_history/${userUid}/${sessionId}`);
        
        await push(chatRef, {
            text: userText,
            sender: 'user',
            timestamp: serverTimestamp()
        });

        setTimeout(async () => {
            const botResponses = [
                "سؤال ممتاز! دعني أشرح لك الأمر ببساطة...",
                "حسب المنهج الدراسي، الإجابة هي كالتالي...",
                "يمكنك حل هذه المسألة باستخدام القوانين الأساسية...",
                "هل تريد مني تلخيص هذا الفصل لك؟",
                "لقد قمت بتسجيل هذا الموضوع في نقاط ضعفك للمراجعة لاحقاً."
            ];
            const randomResponse = botResponses[Math.floor(Math.random() * botResponses.length)];
            
            await push(chatRef, {
                text: randomResponse,
                sender: 'bot',
                timestamp: serverTimestamp()
            });
            
            const logRef = ref(db, `sys/system/logs/user_activity/${userUid}/${Date.now()}`);
            set(logRef, {
               action: 'ai_interaction',
               query_length: userText.length,
               timestamp: serverTimestamp()
            });

            setIsTyping(false);
        }, 1500);

    } catch (e) {
        console.error("Chat Error", e);
        setIsTyping(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLike = () => {
    alert("شكراً لتقييمك! سنتعلم من هذا.");
  };

  const handleReport = (text: string) => {
    setReportTarget(text.substring(0, 30) + "...");
    setIsReportOpen(true);
  };

  const suggestions = ["لخص لي درس النحو", "شرح قاعدة فيثاغورس", "حل مسألة فيزياء", "خطة دراسية للامتحان"];

  const renderInsights = () => (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-20 animate-fade-in">
        
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-start justify-between">
                <div>
                    <h2 className="text-xl font-black mb-1">تحليلات الأداء</h2>
                    <p className="text-xs text-purple-100 opacity-90">تقارير ذكية بناءً على نشاطك</p>
                </div>
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                    <BrainCircuit className="w-6 h-6 text-white" />
                </div>
            </div>
        </div>

        {/* Weak Topics */}
        <div>
            <h3 className="font-black text-gray-800 mb-3 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                نقاط تحتاج تحسين
            </h3>
            <div className="grid grid-cols-1 gap-3">
                {weakTopics.map((topic, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
                        <div>
                            <h4 className="font-bold text-gray-800 text-sm">{topic.topicName}</h4>
                            <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded mt-1 inline-block">{topic.subject}</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-lg font-black text-red-500">{topic.errorRate}%</span>
                            <span className="text-[8px] text-gray-400">نسبة الخطأ</span>
                        </div>
                    </div>
                ))}
                {weakTopics.length === 0 && <p className="text-xs text-gray-400 text-center">لا توجد نقاط ضعف مسجلة حالياً.</p>}
            </div>
        </div>

        {/* Learning Patterns */}
        <div>
            <h3 className="font-black text-gray-800 mb-3 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-500" />
                أنماط التعلم
            </h3>
            <div className="space-y-4">
                {learningPatterns.map((pattern, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-gray-700 text-sm">{pattern.subject}</span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded ${pattern.strength > 75 ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                                {pattern.strength > 75 ? 'مستوى ممتاز' : 'يحتاج تركيز'}
                            </span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-1">
                            <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${pattern.strength}%` }}></div>
                        </div>
                        <p className="text-[9px] text-gray-400 text-left">{pattern.engagement}% معدل التفاعل</p>
                    </div>
                ))}
            </div>
        </div>

        {/* Recommendations */}
        <div className="bg-yellow-50 border border-yellow-100 rounded-2xl p-4">
            <h3 className="font-black text-yellow-800 text-sm mb-2 flex items-center gap-2">
                <Lightbulb className="w-4 h-4" />
                توصيات الذكاء الاصطناعي
            </h3>
            <p className="text-xs text-yellow-700 leading-relaxed font-medium">
                بناءً على أدائك الأخير، ننصحك بالتركيز أكثر على المسائل العملية ومراجعة القواعد قبل الاختبار القادم.
            </p>
            <button className="mt-3 bg-white text-yellow-600 px-4 py-2 rounded-xl text-xs font-black shadow-sm w-full border border-yellow-200 hover:bg-yellow-100 transition-colors">
                إنشاء خطة مراجعة مخصصة
            </button>
        </div>

    </div>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen flex flex-col animate-fade-in relative">
      
      <ReportDialog 
         isOpen={isReportOpen}
         onClose={() => setIsReportOpen(false)}
         type="bot"
         targetName={`رسالة البوت: ${reportTarget}`}
      />

      {/* Header */}
      <div className="bg-white p-4 shadow-sm flex items-center justify-between sticky top-0 z-10 border-b border-gray-100">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        
        {/* Toggle Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-xl">
            <button 
                onClick={() => setActiveTab('chat')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${activeTab === 'chat' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500'}`}
            >
                المحادثة
            </button>
            <button 
                onClick={() => setActiveTab('insights')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${activeTab === 'insights' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500'}`}
            >
                التحليلات
            </button>
        </div>

        <div className="w-9"></div>
      </div>

      {activeTab === 'insights' ? renderInsights() : (
        <>
            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32">
                {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-start' : 'justify-end'}`}>
                    <div className={`flex gap-2 max-w-[85%] ${msg.sender === 'user' ? 'flex-row' : 'flex-row-reverse'}`}>
                    
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.sender === 'user' ? 'bg-gray-200' : 'bg-purple-100'}`}>
                        {msg.sender === 'user' ? (
                            <img src={localUserData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=user"} alt="User" className="w-full h-full rounded-full object-cover" />
                        ) : (
                            <Bot className="w-5 h-5 text-purple-600" />
                        )}
                    </div>

                    {/* Message Bubble */}
                    <div className={`p-3 rounded-2xl text-sm leading-relaxed relative group ${
                        msg.sender === 'user' 
                        ? 'bg-primary text-white rounded-tr-none' 
                        : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-tl-none'
                    }`}>
                        {msg.text}
                        
                        {/* Bot Actions */}
                        {msg.sender === 'bot' && (
                        <div className="absolute -bottom-6 left-0 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-50/80 px-2 py-1 rounded-full backdrop-blur-sm">
                            <button 
                                onClick={() => handleCopy(msg.text, msg.id)}
                                className={`text-gray-400 hover:text-gray-600 ${copiedId === msg.id ? 'text-green-500' : ''}`} 
                                title="نسخ"
                            >
                                {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            </button>
                            <button onClick={handleLike} className="text-gray-400 hover:text-gray-600" title="مفيد"><ThumbsUp className="w-3 h-3" /></button>
                            <button 
                                onClick={() => handleReport(msg.text)}
                                className="text-gray-400 hover:text-red-500" 
                                title="إبلاغ"
                            >
                                <Flag className="w-3 h-3" />
                            </button>
                        </div>
                        )}
                    </div>
                    </div>
                </div>
                ))}

                {isTyping && (
                <div className="flex justify-end">
                    <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 flex gap-1 items-center">
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></span>
                    </div>
                </div>
                )}
                <div ref={messagesEndRef}></div>
            </div>

            {/* Input Area */}
            <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4">
                {/* Suggestions Chips */}
                <div className="flex gap-2 overflow-x-auto pb-3 mb-2 flex-row-reverse no-scrollbar">
                {suggestions.map((s, i) => (
                    <button 
                    key={i} 
                    onClick={() => setInput(s)}
                    className="whitespace-nowrap bg-purple-50 text-purple-700 text-xs px-3 py-1.5 rounded-full border border-purple-100 hover:bg-purple-100 transition-colors"
                    >
                    {s}
                    </button>
                ))}
                </div>

                <div className="flex items-center gap-2">
                <button 
                    onClick={handleSend}
                    disabled={!input.trim()}
                    className="p-3 bg-purple-600 text-white rounded-xl shadow-lg hover:bg-purple-700 transition-all disabled:opacity-50 disabled:scale-95"
                >
                    <Send className="w-5 h-5 rotate-180" />
                </button>
                
                <div className="flex-1 relative">
                    <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="اكتب سؤالك هنا..." 
                    className="w-full bg-gray-100 rounded-xl py-3 px-4 pr-10 text-right focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                    <Mic className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-purple-600" />
                </div>
                </div>
            </div>
        </>
      )}

    </div>
  );
};

export default AiAssistantPage;
