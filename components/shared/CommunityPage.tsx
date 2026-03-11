import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ArrowRight, Heart, MessageSquare, Share2, MoreHorizontal, 
  Image as ImageIcon, Flag, Trash2, Send, 
  Loader2, Video, X, RefreshCw
} from 'lucide-react';
import ReportDialog, { ReportType } from './ReportDialog';
import { ref, push, set, onValue, remove, serverTimestamp, update, get, query, limitToLast, orderByKey } from 'firebase/database';
import { db } from '../../firebase';
import UnifiedFileUploader from './UnifiedFileUploader';

interface CommunityPageProps {
  onBack: () => void;
  userData?: any;
  contextId?: string; // Optional: separate feed by school/university
}

const CommunityPage: React.FC<CommunityPageProps> = ({ onBack, userData, contextId = 'global' }) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportConfig, setReportConfig] = useState<{name: string, type: ReportType, targetId?: string}>({ name: '', type: 'other' });
  const [newPostText, setNewPostText] = useState('');
  const [uploading, setUploading] = useState(false);
  
  // Media State
  const [pendingMedia, setPendingMedia] = useState<{ url: string, type: 'image' | 'video' } | null>(null);

  const currentUserUid = userData?.user_id || userData?.uid;

  const fetchPosts = useCallback(async (isRefresh = false) => {
    setLoading(true);
    try {
      const postsRef = ref(db, 'sys/community/posts');
      const q = query(postsRef, limitToLast(20));
      const snapshot = await get(q);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.keys(data).map(key => ({ id: key, ...data[key] })).reverse();
        setPosts(list);
      }
    } catch (e) {
      console.error("Fetch Posts Error", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleCreatePost = async () => {
    if (!newPostText.trim() && !pendingMedia) return;
    
    const postData = {
      uid: currentUserUid,
      author: userData?.display_name || userData?.full_name || 'User',
      authorPhoto: userData?.user_photo || userData?.profile_image || '',
      text: newPostText,
      mediaUrl: pendingMedia?.url || '',
      mediaType: pendingMedia?.type || '',
      timestamp: serverTimestamp(),
      contextId,
      likes: 0,
      comments: 0
    };

    try {
      const newPostRef = push(ref(db, 'sys/community/posts'));
      await set(newPostRef, postData);
      setNewPostText('');
      setPendingMedia(null);
      fetchPosts(true);
    } catch (e) {
      console.error("Create Post Error", e);
    }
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
               <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0 shadow-sm"><img src={userData?.user_photo || userData?.profile_image} className="w-full h-full object-cover" /></div>
               <input 
                    type="text" 
                    value={newPostText}
                    onChange={(e) => setNewPostText(e.target.value)}
                    placeholder="شارك أفكارك مع زملائك..." 
                    className="flex-1 bg-transparent text-right text-sm font-bold outline-none dark:text-white"
                />
               
               <UnifiedFileUploader
                  accept="image/*,video/*"
                  options={{ category: 'other', entityId: currentUserUid || 'public', subPath: 'community' }}
                  onUploadStart={() => setUploading(true)}
                  onUploadSuccess={(result) => {
                    const type = result.fileName.match(/\.(mp4|mov|avi|wmv|webm)$/i) ? 'video' : 'image';
                    setPendingMedia({ url: result.url, type: type as any });
                    setUploading(false);
                  }}
                  onUploadError={(err) => {
                    setUploading(false);
                    alert(err);
                  }}
               >
                 {({ openPicker, isUploading: uploadingNow }) => (
                   <button 
                        onClick={() => openPicker('all')}
                        disabled={uploading || uploadingNow}
                        className="p-2 text-gray-400 hover:text-primary transition-all"
                    >
                        {uploading || uploadingNow ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
                   </button>
                 )}
               </UnifiedFileUploader>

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
        
        {posts.map(post => (
          <div key={post.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 relative animate-slide-up group">
             <div className="flex justify-between items-start mb-3">
                <button onClick={() => setActiveMenuId(activeMenuId === post.id ? null : post.id)} className="text-gray-400 p-1 hover:bg-gray-50 rounded-full transition-colors"><MoreHorizontal className="w-5 h-5" /></button>
                <div className="flex items-center gap-3">
                   <div className="text-right">
                      <h4 className="text-xs font-black text-gray-800 dark:text-white">{post.author}</h4>
                      <p className="text-[8px] text-gray-400 font-bold">{new Date(post.timestamp).toLocaleString()}</p>
                   </div>
                   <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden shadow-inner border border-gray-50 dark:border-gray-700">
                      <img src={post.authorPhoto} className="w-full h-full object-cover" />
                   </div>
                </div>
             </div>

             <p className="text-xs font-bold text-gray-600 dark:text-gray-300 text-right leading-relaxed mb-4" dir="rtl">{post.text}</p>

             {post.mediaUrl && (
                <div className="rounded-[1.5rem] overflow-hidden bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 mb-4">
                   {post.mediaType === 'image' ? (
                      <img src={post.mediaUrl} className="w-full h-auto max-h-96 object-contain" />
                   ) : (
                      <video src={post.mediaUrl} controls className="w-full h-auto max-h-96" />
                   )}
                </div>
             )}

             <div className="flex items-center gap-4 pt-3 border-t dark:border-gray-700">
                <button className="flex items-center gap-1.5 text-gray-400 hover:text-red-500 transition-colors">
                   <Heart className="w-4.5 h-4.5" />
                   <span className="text-[10px] font-black">{post.likes}</span>
                </button>
                <button className="flex items-center gap-1.5 text-gray-400 hover:text-primary transition-colors">
                   <MessageSquare className="w-4.5 h-4.5" />
                   <span className="text-[10px] font-black">{post.comments}</span>
                </button>
             </div>
          </div>
        ))}

        {!loading && posts.length === 0 && (
           <div className="py-20 text-center opacity-20">
              <ImageIcon className="w-12 h-12 mx-auto mb-4" />
              <p className="text-xs font-black uppercase tracking-widest">لا يوجد منشورات حالياً</p>
           </div>
        )}
      </div>
    </div>
  );
};

export default CommunityPage;
