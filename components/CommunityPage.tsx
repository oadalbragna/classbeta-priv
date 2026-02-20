
import React, { useState, useEffect, useRef } from 'react';
// Added 'X' to the lucide-react imports
import { ArrowRight, Search, Heart, MessageSquare, Share2, MoreHorizontal, PenSquare, Image as ImageIcon, Flag, Trash2, BellOff, Send, Loader2, Video, X } from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { ref, push, set, onValue, remove, serverTimestamp, update } from 'firebase/database';
import { db } from '../firebase';

interface CommunityPageProps {
  onBack: () => void;
  userData?: any;
}

const CommunityPage: React.FC<CommunityPageProps> = ({ onBack, userData }) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportConfig, setReportConfig] = useState<{name: string, type: ReportType}>({ name: '', type: 'other' });
  const [newPostText, setNewPostText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  
  // Media State
  const [pendingMedia, setPendingMedia] = useState<{ url: string, type: 'image' | 'video', message_id: number } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentUserUid = userData?.user_id || userData?.uid;

  useEffect(() => {
    const postsRef = ref(db, 'engagement/posts');
    const unsubscribe = onValue(postsRef, (snap) => {
        if (snap.exists()) {
            const list = Object.entries(snap.val())
                .map(([k, v]: any) => ({ id: k, ...v }))
                .sort((a, b) => b.timestamp - a.timestamp);
            setPosts(list);
        } else {
            setPosts([]);
        }
    });
    return () => unsubscribe();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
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
            const fileId = isVideo ? data.result.video.file_id : data.result.photo[data.result.photo.length - 1].file_id;
            const fileInfoRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
            const fileRes = await fileInfoRes.json();
            
            if (fileRes.ok) {
                setPendingMedia({
                    url: `https://api.telegram.org/file/bot${botToken}/${fileRes.result.file_path}`,
                    type: isVideo ? 'video' : 'image',
                    message_id: data.result.message_id
                });
            }
        }
    } catch (err) {
        alert("فشل رفع الملف");
    } finally {
        setUploading(false);
    }
  };

  const handleCreatePost = async () => {
    const text = newPostText.trim();
    if (!text && !pendingMedia) return;
    if (!currentUserUid) return;

    const newPostRef = push(ref(db, 'engagement/posts'));
    const payload = {
        uid: currentUserUid,
        user: userData?.display_name || "مستخدم",
        avatar: userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=user",
        timestamp: serverTimestamp(),
        content: text,
        mediaUrl: pendingMedia?.url || null,
        mediaType: pendingMedia?.type || null,
        tgMessageId: pendingMedia?.message_id || null,
        likes: 0,
        comments: 0
    };

    try {
        await set(newPostRef, payload);
        setNewPostText('');
        setPendingMedia(null);
    } catch (e) {
        alert("فشل النشر");
    }
  };

  const handleDeletePost = async (post: any) => {
    if (isDeleting || !currentUserUid) return;
    if (post.uid !== currentUserUid && userData?.account_type !== 'owner') return;

    if (!confirm('حذف هذا المنشور نهائياً من المنصة والسحابة؟')) return;

    setIsDeleting(post.id);
    setActiveMenuId(null);

    try {
        const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
        const chatId = '1086351274';

        // 1. حذف الميديا من تيليجرام إذا وجدت
        if (post.tgMessageId) {
            try {
                await fetch(`https://api.telegram.org/bot${botToken}/deleteMessage?chat_id=${chatId}&message_id=${post.tgMessageId}`);
                console.log("File deleted from Telegram");
            } catch (tgErr) {
                console.warn("Could not delete from Telegram", tgErr);
            }
        }

        // 2. حذف من Firebase
        await remove(ref(db, `engagement/posts/${post.id}`));
        alert("تم حذف المنشور والملفات الملحقة بنجاح");
    } catch (e) {
        console.error("Delete Post Error", e);
        alert("فشل الحذف من النظام");
    } finally {
        setIsDeleting(null);
    }
  };

  const toggleLike = async (postId: string, currentLikes: number) => {
    // Logic for likes interaction
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-20 animate-fade-in relative no-scrollbar">
      
      <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type={reportConfig.type} targetName={reportConfig.name} />

      <div className="bg-white dark:bg-gray-900 p-4 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800">
        <div className="flex justify-between items-center mb-4">
           <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl"><ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300" /></button>
           <h1 className="text-xl font-black text-gray-800 dark:text-white">المجتمع التعليمي</h1>
           <div className="w-9"></div>
        </div>
        
        <div className="space-y-3">
            <div className="flex gap-3 items-center bg-gray-50 dark:bg-gray-800 p-3 rounded-[1.8rem] border border-gray-100 dark:border-gray-700 shadow-inner">
               <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0 shadow-sm"><img src={userData?.user_photo} className="w-full h-full object-cover" /></div>
               <input 
                    type="text" 
                    value={newPostText}
                    onChange={(e) => setNewPostText(e.target.value)}
                    placeholder="بم تفكر اليوم؟" 
                    className="flex-1 bg-transparent text-right text-sm font-bold outline-none dark:text-white"
                />
               <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="p-2 text-gray-400 hover:text-primary transition-all"
                >
                    {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
               </button>
               <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileUpload} />
               <button 
                    onClick={handleCreatePost}
                    disabled={uploading || (!newPostText.trim() && !pendingMedia)}
                    className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center active:scale-90 transition-transform disabled:opacity-50"
                >
                    <Send className="w-4 h-4 rotate-180" />
               </button>
            </div>

            {pendingMedia && (
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden animate-scale-in">
                    {pendingMedia.type === 'image' ? <img src={pendingMedia.url} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black flex items-center justify-center"><Video className="w-6 h-6 text-white" /></div>}
                    <button onClick={() => setPendingMedia(null)} className="absolute top-1 left-1 bg-red-500 text-white p-1 rounded-full"><X className="w-3 h-3" /></button>
                </div>
            )}
        </div>
      </div>

      <div className="space-y-4 p-4 pb-24">
        {posts.map(post => (
          <div key={post.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 relative animate-slide-up group">
             <div className="flex justify-between items-start mb-3">
                <div className="relative">
                   {(post.uid === currentUserUid || userData?.account_type === 'owner') && (
                       <button onClick={() => setActiveMenuId(activeMenuId === post.id ? null : post.id)} className="text-gray-400 p-1 hover:bg-gray-50 rounded-full transition-colors"><MoreHorizontal className="w-5 h-5" /></button>
                   )}
                   {activeMenuId === post.id && (
                      <div ref={menuRef} className="absolute top-8 left-0 bg-white dark:bg-gray-700 border shadow-xl rounded-xl z-20 w-40 overflow-hidden animate-scale-in">
                         <button onClick={() => handleDeletePost(post)} className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-black">
                            <span>حذف المنشور</span>
                            <Trash2 className="w-4 h-4" />
                         </button>
                      </div>
                   )}
                </div>
                <div className="flex gap-3 text-right">
                   <div>
                      <h3 className="font-black text-gray-800 dark:text-white text-sm">{post.user}</h3>
                      <p className="text-[10px] text-gray-400">{new Date(post.timestamp).toLocaleTimeString('ar-EG')}</p>
                   </div>
                   <img src={post.avatar} className="w-10 h-10 rounded-full object-cover shadow-sm" />
                </div>
             </div>
             <p className="text-gray-700 dark:text-gray-200 text-sm leading-relaxed text-right mb-4 font-bold">{post.content}</p>
             {post.mediaUrl && (
                <div className="mb-4 rounded-[1.5rem] overflow-hidden shadow-sm border dark:border-gray-700 bg-black/5">
                    {post.mediaType === 'video' ? <video src={post.mediaUrl} controls className="w-full" /> : <img src={post.mediaUrl} className="w-full h-auto" />}
                </div>
             )}
             <div className="flex items-center justify-between border-t border-gray-50 dark:border-gray-700 pt-3">
                <button className="flex items-center gap-1.5 text-gray-400 hover:text-primary"><Share2 className="w-4 h-4" /></button>
                <button className="flex items-center gap-1.5 text-gray-400 hover:text-blue-500"><span className="text-xs font-black">{post.comments || 0}</span><MessageSquare className="w-4 h-4" /></button>
                <button className={`flex items-center gap-1.5 transition-all ${post.isLiked ? 'text-red-500' : 'text-gray-400'}`}><span className="text-xs font-black">{post.likes || 0}</span><Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} /></button>
             </div>
             {isDeleting === post.id && (
                 <div className="absolute inset-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm rounded-[2rem] flex items-center justify-center z-10"><Loader2 className="w-8 h-8 animate-spin text-red-500" /></div>
             )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommunityPage;
