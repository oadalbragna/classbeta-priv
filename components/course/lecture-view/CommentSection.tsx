import React, { useState, useEffect, useMemo } from 'react';
import { MessageCircle, Send, ThumbsUp, MoreHorizontal, Flag, UserPlus, UserCheck, X, AtSign, Reply, Users as UsersIcon, ChevronLeft, Trash2 } from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, runTransaction } from 'firebase/database';
import { db } from '../../../firebase';

interface Comment {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    senderAvatar: string;
    timestamp: number;
    likes: number;
    likedBy?: Record<string, boolean>;
    parentId?: string;
    replyToName?: string;
    mentions?: string[];
}

interface CommentSectionProps {
  comments: Comment[];
  currentUserUid: string;
  userFollowStatus: Record<string, boolean>;
  onPostComment: (text: string, options?: any) => void;
  onFollowUser: (targetUid: string) => void;
  onReport: (type: any, name: string) => void;
  lessonId?: string;
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  comments,
  currentUserUid,
  userFollowStatus,
  onPostComment,
  onFollowUser,
  onReport,
  lessonId
}) => {
  const [commentText, setCommentText] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  
  // Mentions State
  const [friends, setFriends] = useState<any[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');

  // 1. Fetch Friends for Mentions
  useEffect(() => {
    if (!currentUserUid) return;
    const unsub = onValue(ref(db, `comm/engagement/social_graph/friends/${currentUserUid}`), (snap) => {
        if (snap.exists()) {
            const list = Object.entries(snap.val()).map(([uid, data]: any) => ({ uid, name: data.name || 'صديق' }));
            setFriends([{ uid: 'all', name: 'الجميع' }, ...list]);
        } else setFriends([{ uid: 'all', name: 'الجميع' }]);
    });
    return () => unsub();
  }, [currentUserUid]);

  const handleSubmit = () => {
    if (!commentText.trim()) return;
    
    const mentions = commentText.match(/@(\w+)/g)?.map(m => m.substring(1)) || [];
    
    onPostComment(commentText, {
        parentId: replyTo?.id || null,
        replyToName: replyTo?.senderName || null,
        mentions
    });

    // Send Notifications for Mentions
    mentions.forEach(m => {
        const targetFriend = friends.find(f => f.name === m);
        if (targetFriend && targetFriend.uid !== 'all') {
            const notifRef = push(ref(db, `comm/notifications/queue/${targetFriend.uid}`));
            set(notifRef, {
                type: 'mention',
                fromName: 'زميلك',
                fromId: currentUserUid,
                lessonId,
                timestamp: serverTimestamp(),
                read: false,
                text: commentText
            });
        }
    });

    // Notification for Reply
    if (replyTo && replyTo.senderId !== currentUserUid) {
        const notifRef = push(ref(db, `comm/notifications/queue/${replyTo.senderId}`));
        set(notifRef, {
            type: 'reply',
            fromName: 'زميلك',
            fromId: currentUserUid,
            lessonId,
            timestamp: serverTimestamp(),
            read: false
        });
    }

    setCommentText('');
    setReplyTo(null);
  };

  const handleLike = async (comment: Comment) => {
    if (!currentUserUid || !lessonId) return;
    const isLiked = comment.likedBy?.[currentUserUid];
    const commentRef = ref(db, `comm/engagement/comments/${lessonId}/${comment.id}`);
    
    await runTransaction(commentRef, (current) => {
        if (current) {
            if (!current.likedBy) current.likedBy = {};
            if (isLiked) {
                current.likes = (current.likes || 1) - 1;
                delete current.likedBy[currentUserUid];
            } else {
                current.likes = (current.likes || 0) + 1;
                current.likedBy[currentUserUid] = true;
            }
        }
        return current;
    });

    if (!isLiked && comment.senderId !== currentUserUid) {
        const notifRef = push(ref(db, `comm/notifications/queue/${comment.senderId}`));
        set(notifRef, {
            type: 'like_comment',
            fromName: 'زميلك',
            fromId: currentUserUid,
            lessonId,
            timestamp: serverTimestamp(),
            read: false
        });
    }
  };

  const renderText = (text: string) => {
    return text.split(' ').map((word, idx) => {
      if (word.startsWith('@')) {
        return <span key={idx} className="text-blue-600 dark:text-blue-400 font-black mx-0.5 cursor-pointer hover:underline">{word}</span>;
      }
      return word + ' ';
    });
  };

  const nestedComments = useMemo(() => {
      const root = comments.filter(c => !c.parentId);
      const map: Record<string, Comment[]> = {};
      comments.forEach(c => {
          if (c.parentId) {
              if (!map[c.parentId]) map[c.parentId] = [];
              map[c.parentId].push(c);
          }
      });
      return { root, map };
  }, [comments]);

  const filteredFriends = useMemo(() => {
      return friends.filter(f => f.name.toLowerCase().includes(mentionQuery.toLowerCase()));
  }, [friends, mentionQuery]);

  return (
    <div className="space-y-6 pb-32 animate-fade-in px-2">
        {nestedComments.root.map(comment => (
            <div key={comment.id} className="space-y-4">
                {/* Root Comment */}
                <div className="flex gap-3 flex-row group relative">
                    <div className="shrink-0 relative">
                        <div className="w-10 h-10 rounded-2xl bg-gray-200 dark:bg-gray-800 overflow-hidden border-2 border-white dark:border-gray-700 shadow-sm">
                            <img src={comment.senderAvatar} alt={comment.senderName} className="w-full h-full object-cover" />
                        </div>
                        {comment.senderId !== currentUserUid && (
                            <button onClick={() => onFollowUser(comment.senderId)} className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900 shadow-md transition-colors ${userFollowStatus[comment.senderId] ? 'bg-green-500 text-white' : 'bg-primary text-white'}`}>
                                {userFollowStatus[comment.senderId] ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                            </button>
                        )}
                    </div>
                    
                    <div className="flex-1">
                        <div className="bg-white dark:bg-gray-900 p-4 rounded-[1.8rem] rounded-tl-none shadow-sm border border-gray-50 dark:border-gray-800 relative group-hover:border-primary/20 transition-all">
                            <div className="flex justify-between items-center mb-1.5">
                                <h4 className="font-black text-[11px] text-gray-800 dark:text-white flex items-center gap-1">
                                    {comment.senderName}
                                    {comment.senderId === currentUserUid && <span className="text-[7px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">أنا</span>}
                                </h4>
                                <span className="text-[9px] text-gray-400 font-bold">{new Date(comment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 leading-relaxed text-left dir-ltr font-bold">
                                {renderText(comment.text)}
                            </p>

                            <button onClick={() => setActiveMenu(activeMenu === comment.id ? null : comment.id)} className="absolute top-3 right-3 text-gray-300 hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity"><MoreHorizontal className="w-4 h-4" /></button>
                        </div>

                        <div className="flex items-center gap-5 mt-2 px-3">
                            <button onClick={() => setReplyTo(comment)} className="text-[10px] font-black text-gray-400 hover:text-primary flex items-center gap-1 transition-colors"><Reply className="w-3 h-3" /> رد</button>
                            <button onClick={() => handleLike(comment)} className={`text-[10px] font-black flex items-center gap-1.5 transition-all ${comment.likedBy?.[currentUserUid] ? 'text-red-500 scale-110' : 'text-gray-400 hover:text-red-400'}`}>
                                <ThumbsUp className={`w-3.5 h-3.5 ${comment.likedBy?.[currentUserUid] ? 'fill-current' : ''}`} />
                                <span>{comment.likes || 0}</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Nested Replies */}
                {nestedComments.map[comment.id]?.map(reply => (
                    <div key={reply.id} className="mr-8 flex gap-3 flex-row group relative animate-slide-right">
                        <div className="absolute -left-4 top-0 bottom-0 w-0.5 bg-gray-100 dark:bg-gray-800 rounded-full"></div>
                        <div className="shrink-0">
                            <div className="w-8 h-8 rounded-xl bg-gray-200 dark:bg-gray-800 overflow-hidden border border-gray-100 dark:border-gray-700">
                                <img src={reply.senderAvatar} className="w-full h-full object-cover" />
                            </div>
                        </div>
                        <div className="flex-1">
                            <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-[1.5rem] rounded-tl-none border border-gray-100 dark:border-gray-700/50">
                                <div className="flex justify-between items-center mb-1">
                                    <h4 className="font-black text-[10px] text-gray-600 dark:text-gray-400">
                                        {reply.senderName} <span className="text-[8px] text-gray-400 font-normal">رد على {reply.replyToName}</span>
                                    </h4>
                                </div>
                                <p className="text-[11px] text-gray-700 dark:text-gray-300 font-bold leading-normal">
                                    {renderText(reply.text)}
                                </p>
                            </div>
                            <div className="flex items-center gap-4 mt-1.5 px-2">
                                <button onClick={() => setReplyTo(reply)} className="text-[9px] font-black text-gray-400 hover:text-primary">رد</button>
                                <button onClick={() => handleLike(reply)} className={`text-[9px] font-black flex items-center gap-1 transition-all ${reply.likedBy?.[currentUserUid] ? 'text-red-500' : 'text-gray-400'}`}>
                                    <ThumbsUp className={`w-3 h-3 ${reply.likedBy?.[currentUserUid] ? 'fill-current' : ''}`} />
                                    <span>{reply.likes || 0}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        ))}

        {showMentions && (
            <div className="fixed bottom-20 left-4 right-4 bg-white dark:bg-gray-900 shadow-2xl rounded-3xl border border-gray-100 dark:border-gray-800 z-50 overflow-hidden animate-slide-up max-h-60 overflow-y-auto no-scrollbar">
                <div className="p-3 border-b dark:border-gray-800 bg-gray-50 dark:bg-gray-950 flex items-center justify-between">
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">منشن زميلك للدراسة</span>
                    <button onClick={() => setShowMentions(false)} className="text-gray-400"><X className="w-4 h-4" /></button>
                </div>
                {filteredFriends.map(friend => (
                    <button 
                      key={friend.uid} 
                      onClick={() => {
                          const parts = commentText.split(' ');
                          parts[parts.length - 1] = `@${friend.name} `;
                          setCommentText(parts.join(' '));
                          setShowMentions(false);
                      }}
                      className="w-full p-4 text-right flex items-center justify-between hover:bg-primary/5 transition-colors border-b last:border-0 dark:border-gray-800 group"
                    >
                        <ChevronLeft className="w-4 h-4 text-gray-200 group-hover:text-primary rotate-180" />
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-black dark:text-white">{friend.name}</span>
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                {friend.uid === 'all' ? <UsersIcon className="w-4 h-4" /> : <AtSign className="w-4 h-4" />}
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        )}

        <div className="fixed bottom-0 left-0 right-0 p-4 pb-8 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800 z-[60] max-w-md mx-auto shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
            {replyTo && (
                <div className="mb-3 p-3 bg-primary/5 rounded-2xl flex items-center justify-between border border-primary/10 animate-slide-down">
                    <button onClick={() => setReplyTo(null)} className="p-1.5 bg-white dark:bg-gray-800 rounded-lg text-red-400"><X className="w-3.5 h-3.5" /></button>
                    <p className="text-[10px] font-black text-primary">الرد على {replyTo.senderName}...</p>
                </div>
            )}
            <div className="flex items-center gap-2">
                <button className={`p-4 rounded-2xl shadow-lg transition-all active:scale-90 ${commentText.trim() ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'}`} onClick={handleSubmit}>
                    <Send className="w-5 h-5 rotate-180" />
                </button>
                <div className="flex-1 relative">
                    <input 
                        type="text" 
                        value={commentText}
                        onChange={(e) => {
                            const val = e.target.value;
                            setCommentText(val);
                            if (val.endsWith('@')) {
                                setShowMentions(true);
                                setMentionQuery('');
                            } else if (showMentions) {
                                const parts = val.split(' ');
                                const query = parts[parts.length - 1].substring(1);
                                setMentionQuery(query);
                            }
                        }}
                        placeholder={replyTo ? `أضف رداً لـ ${replyTo.senderName}...` : "شارك رأيك في الدرس أو اسأل سؤالاً..."} 
                        className="w-full bg-gray-50 dark:bg-gray-900 rounded-2xl px-5 py-4 text-right text-xs font-bold outline-none focus:ring-2 focus:ring-primary/10 transition-all dark:text-white border border-transparent focus:border-primary/20"
                        onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
                    />
                    <AtSign className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${showMentions ? 'text-primary' : 'text-gray-300'}`} />
                </div>
            </div>
        </div>
    </div>
  );
};
