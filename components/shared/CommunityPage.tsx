import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  ArrowRight, Search, Heart, MessageSquare, Share2, MoreHorizontal, 
  PenSquare, Image as ImageIcon, Flag, Trash2, BellOff, Send, 
  Loader2, Video, X, CheckCircle2, History, AlertCircle, Eye, RefreshCw, Home
} from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { ref, push, set, onValue, remove, serverTimestamp, update, get, query, limitToLast, orderByKey, endAt } from 'firebase/database';
import { db } from '../../firebase';

interface CommunityPageProps {
  onBack: () => void;
  userData?: any;
  contextId?: string; // Optional: separate feed by school/university
}

const POSTS_PER_PAGE = 15;
const BAD_WORDS = ['كلمة1', 'كلمة2']; // Placeholder for a real filter list

const CommunityPage: React.FC<CommunityPageProps> = ({ onBack, userData, contextId = 'global' }) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportConfig, setReportConfig] = useState<{name: string, type: ReportType, targetId?: string}>({ name: '', type: 'other' });
  const [newPostText, setNewPostText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  
  // Media State
  const [pendingMedia, setPendingMedia] = useState<{ url: string, type: 'image' | 'video', message_id: number } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastPostKey = useRef<string | null>(null);

  const currentUserUid = userData?.user_id || userData?.uid;

  const logActivity = useCallback(async (action: string, details: any) => {
    try {
      const logsRef = ref(db, 'sys/system/community_logs');
      await push(logsRef, {
        uid: currentUserUid,
        user: userData?.display_name,
        action,
        contextId,
        timestamp: Date.now(),
        ...details
      });
    } catch (e) { console.warn("Log failed", e); }
  }, [currentUserUid, userData, contextId]);

  const fetchPosts = useCallback(async (isInitial = false) => {
    if (loading || loadingMore || (!hasMore && !isInitial)) return;

    if (isInitial) {
        setLoading(true);
        lastPostKey.current = null;
    } else {
        setLoadingMore(true);
    }

    try {
        const postsRefPath = `comm/engagement/${contextId}/posts`;
        let postsQuery;
        if (isInitial) {
            postsQuery = query(ref(db, postsRefPath), orderByKey(), limitToLast(POSTS_PER_PAGE));
        } else {
            postsQuery = query(ref(db, postsRefPath), orderByKey(), endAt(lastPostKey.current), limitToLast(POSTS_PER_PAGE + 1));
        }

        const snapshot = await get(postsQuery);
        if (snapshot.exists()) {
            const data = snapshot.val();
            let list = Object.entries(data)
                .map(([k, v]: any) => ({ id: k, ...v }))
                .sort((a, b) => b.timestamp - a.timestamp);

            if (!isInitial) {
                list = list.filter(p => p.id !== lastPostKey.current);
            }

            if (list.length < POSTS_PER_PAGE) setHasMore(false);
            if (list.length > 0) lastPostKey.current = list[list.length - 1].id;

            setPosts(prev => isInitial ? list : [...prev, ...list]);
        } else {
            if (isInitial) setPosts([]);
            setHasMore(false);
        }
    } catch (err) {
        console.error("Fetch Posts Error", err);
    } finally {
        setLoading(false);
        setLoadingMore(false);
    }
  }, [loading, loadingMore, hasMore, contextId]);

  useEffect(() => {
    fetchPosts(true);
  }, [contextId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Size limit check
    if (file.size > 20 * 1024 * 1024) return alert("حجم الملف كبير جداً (الأقصى 20 ميجابايت)");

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
        } else {
            alert("فشل الرفع: " + (data.description || "خطأ غير معروف"));
        }
    } catch (err) {
        alert("خطأ في الاتصال بخادم الرفع");
    } finally {
        setUploading(false);
    }
  };

  const handleCreatePost = async () => {
    const text = newPostText.trim();
    if (!text && !pendingMedia) return;
    if (!currentUserUid) return;

    // Basic content moderation
    if (BAD_WORDS.some(word => text.includes(word))) {
        return alert("عذراً، يحتوي المنشور على كلمات غير لائقة.");
    }

    const newPostRef = push(ref(db, `comm/engagement/${contextId}/posts`));
    const payload = {
        authorId: currentUserUid,
        user: userData?.display_name || "مستخدم",
        avatar: userData?.user_photo || "https://api.dicebear.com/7.x/avataaars/svg?seed=user",
        isOfficial: userData?.is_type === 'admin' || userData?.account_type === 'owner',
        timestamp: serverTimestamp(),
        content: text,
        media: pendingMedia ? {
            url: pendingMedia.url,
            type: pendingMedia.type,
            tgMessageId: pendingMedia.message_id,
            provider: 'telegram'
        } : null,
        stats: {
            likes: 0,
            comments: 0
        }
    };

    try {
        await set(newPostRef, payload);
        await logActivity('CREATE_POST', { postId: newPostRef.key });
        setNewPostText('');
        setPendingMedia(null);
        // Manual insertion for instant UX
        setPosts(prev => [{ id: newPostRef.key, ...payload, timestamp: Date.now() }, ...prev]);
    } catch (e) {
        alert("فشل النشر. حاول مرة أخرى.");
    }
  };

  const handleDeletePost = async (post: any) => {
    if (isDeleting || !currentUserUid) return;
    
    const isAuthor = post.authorId === currentUserUid;
    const isPrivileged = userData?.account_type === 'owner' || userData?.is_type === 'admin';
    
    if (!isAuthor && !isPrivileged) return;

    if (!confirm('حذف هذا المنشور نهائياً؟')) return;

    setIsDeleting(post.id);
    setActiveMenuId(null);

    try {
        const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
        const chatId = '1086351274';

        // ORDERED DELETION: Telegram First
        const tgId = post.media?.tgMessageId || post.tgMessageId; // Support old & new structure
        if (tgId) {
            try {
                const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/deleteMessage?chat_id=${chatId}&message_id=${tgId}`);
                const tgData = await tgRes.json();
                if (!tgData.ok) console.warn("TG Deletion not successful, but proceeding...");
            } catch (tgErr) { console.warn("TG API Error", tgErr); }
        }

        // Final Removal from Database
        await remove(ref(db, `comm/engagement/${contextId}/posts/${post.id}`));
        await logActivity('DELETE_POST', { postId: post.id, deletedBy: currentUserUid });
        setPosts(prev => prev.filter(p => p.id !== post.id));
        alert("تم الحذف بنجاح");
    } catch (e) {
        alert("حدث خطأ أثناء الحذف");
    } finally {
        setIsDeleting(null);
    }
  };

  const toggleLike = async (post: any) => {
    if (!currentUserUid) return;
    const postRefPath = `comm/engagement/${contextId}/posts/${post.id}`;
    const likeRef = ref(db, `${postRefPath}/liked_by/${currentUserUid}`);
    
    try {
        const snap = await get(likeRef);
        const isLiked = snap.exists();
        
        const updates: any = {};
        updates[`${postRefPath}/liked_by/${currentUserUid}`] = isLiked ? null : true;
        const newLikeCount = Math.max(0, (post.stats?.likes || post.likes || 0) + (isLiked ? -1 : 1));
        
        // Handle both old and new schema for counts
        if (post.stats) updates[`${postRefPath}/stats/likes`] = newLikeCount;
        else updates[`${postRefPath}/likes`] = newLikeCount;
        
        await update(ref(db), updates);
        
        setPosts(prev => prev.map(p => {
            if (p.id === post.id) {
                const updatedLikes = updates[`${postRefPath}/stats/likes`] ?? updates[`${postRefPath}/likes`];
                return { ...p, stats: p.stats ? { ...p.stats, likes: updatedLikes } : undefined, likes: !p.stats ? updatedLikes : p.likes, isLiked: !isLiked };
            }
            return p;
        }));
    } catch (e) { console.error(e); }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-20 animate-fade-in relative no-scrollbar">
      
      <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type={reportConfig.type} targetName={reportConfig.name} />

      <div className="bg-white dark:bg-gray-900 p-4 sticky top-0 z-40 shadow-sm border-b dark:border-gray-800">
        <div className="flex justify-between items-center mb-4">
           <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl"><ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300" /></button>
           <h1 className="text-xl font-black text-gray-800 dark:text-white">المجتمع {contextId !== 'global' ? `(${contextId})` : 'التعليمي'}</h1>
           <button onClick={() => fetchPosts(true)} className="p-2 text-gray-400 hover:text-primary"><RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
        
        <div className="space-y-3">
            <div className="flex gap-3 items-center bg-gray-50 dark:bg-gray-800 p-3 rounded-[1.8rem] border border-gray-100 dark:border-gray-700 shadow-inner">
               <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0 shadow-sm"><img src={userData?.user_photo} className="w-full h-full object-cover" /></div>
               <input 
                    type="text" 
                    value={newPostText}
                    onChange={(e) => setNewPostText(e.target.value)}
                    placeholder="شارك أفكارك مع زملائك..." 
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
                    className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center active:scale-90 transition-transform disabled:opacity-50 shadow-lg shadow-primary/20"
                >
                    <Send className="w-4 h-4 rotate-180" />
               </button>
            </div>

            {pendingMedia && (
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden animate-scale-in border-2 border-primary/20">
                    {pendingMedia.type === 'image' ? <img src={pendingMedia.url} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black flex items-center justify-center"><Video className="w-6 h-6 text-white" /></div>}
                    <button onClick={() => setPendingMedia(null)} className="absolute top-1 left-1 bg-red-500 text-white p-1 rounded-full shadow-lg"><X className="w-3 h-3" /></button>
                </div>
            )}
        </div>
      </div>

      <div className="space-y-4 p-4 pb-24">
        {loading && <div className="flex justify-center py-10"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>}
        
        {posts.map(post => {
          const media = post.media || { url: post.mediaUrl, type: post.mediaType };
          const stats = post.stats || { likes: post.likes || 0, comments: post.comments || 0 };
          
          return (
            <div key={post.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 relative animate-slide-up group">
               <div className="flex justify-between items-start mb-3">
                  <div className="relative">
                     <button onClick={() => setActiveMenuId(activeMenuId === post.id ? null : post.id)} className="text-gray-400 p-1 hover:bg-gray-50 rounded-full transition-colors"><MoreHorizontal className="w-5 h-5" /></button>
                     {activeMenuId === post.id && (
                        <div ref={menuRef} className="absolute top-8 left-0 bg-white dark:bg-gray-700 border shadow-xl rounded-xl z-20 w-40 overflow-hidden animate-scale-in">
                           {(post.authorId === currentUserUid || post.uid === currentUserUid || userData?.account_type === 'owner') && (
                              <button onClick={() => handleDeletePost(post)} className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-black">
                                  <span>حذف المنشور</span>
                                  <Trash2 className="w-4 h-4" />
                              </button>
                           )}
                           <button onClick={() => { setIsReportOpen(true); setReportConfig({ name: post.user, type: 'other', targetId: post.id }); setActiveMenuId(null); }} className="w-full flex items-center justify-end gap-2 px-4 py-3 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 font-black">
                              <span>إبلاغ</span>
                              <Flag className="w-4 h-4" />
                           </button>
                        </div>
                     )}
                  </div>
                  <div className="flex gap-3 text-right">
                     <div>
                        <div className="flex items-center justify-end gap-1.5">
                          {post.isOfficial && <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />}
                          <h3 className="font-black text-gray-800 dark:text-white text-sm">{post.user}</h3>
                        </div>
                        <p className="text-[10px] text-gray-400 font-bold">{new Date(post.timestamp).toLocaleTimeString('ar-EG')}</p>
                     </div>
                     <img src={post.avatar} className="w-10 h-10 rounded-full object-cover shadow-sm border border-gray-100 dark:border-gray-700" />
                  </div>
               </div>
               
               <p className="text-gray-700 dark:text-gray-200 text-sm leading-relaxed text-right mb-4 font-bold">{post.content}</p>
               
               {media.url && (
                  <div className="mb-4 rounded-[1.5rem] overflow-hidden shadow-sm border dark:border-gray-700 bg-black/5 min-h-[100px] flex items-center justify-center">
                      {media.type === 'video' ? <video src={media.url} controls className="w-full" preload="metadata" /> : <img src={media.url} className="w-full h-auto" loading="lazy" />}
                  </div>
               )}

               <div className="flex items-center justify-between border-t border-gray-50 dark:border-gray-700 pt-3">
                  <button className="flex items-center gap-1.5 text-gray-400 hover:text-primary transition-colors"><Share2 className="w-4 h-4" /></button>
                  <button className="flex items-center gap-1.5 text-gray-400 hover:text-blue-500 transition-colors"><span className="text-xs font-black">{stats.comments}</span><MessageSquare className="w-4 h-4" /></button>
                  <button 
                      onClick={() => toggleLike(post)}
                      className={`flex items-center gap-1.5 transition-all ${post.isLiked ? 'text-red-500 scale-110' : 'text-gray-400 hover:text-red-400'}`}
                  >
                      <span className="text-xs font-black">{stats.likes}</span>
                      <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />
                  </button>
               </div>

               {isDeleting === post.id && (
                   <div className="absolute inset-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm rounded-[2rem] flex items-center justify-center z-10"><Loader2 className="w-8 h-8 animate-spin text-red-500" /></div>
               )}
            </div>
          );
        })}

        {hasMore && posts.length > 0 && (
            <button 
                onClick={() => fetchPosts()} 
                disabled={loadingMore}
                className="w-full py-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl text-xs font-black text-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2 shadow-sm"
            >
                {loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>تحميل المزيد من المشاركات</span>}
            </button>
        )}
      </div>
    </div>
  );
};

export default CommunityPage;
