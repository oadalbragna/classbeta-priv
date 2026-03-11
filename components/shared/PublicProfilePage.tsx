
import React, { useState, useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import ReportDialog from './ReportDialog';
import { auth, db } from '../../firebase';
import { ref, update, get, serverTimestamp, set, onValue, remove, push } from 'firebase/database';
import { useTheme } from '../../contexts/ThemeContext';

// Specialized Components
import UniversityProfilePage from '../student/UniversityProfilePage';
import PrimaryProfilePage from '../student/PrimaryProfilePage';
import SecondaryProfilePage from '../student/SecondaryProfilePage';

interface PublicProfilePageProps {
  onBack: () => void;
  onNavigateToChat?: (chatId: string) => void;
  profileData?: any;
}

const PublicProfilePage: React.FC<PublicProfilePageProps> = ({ onBack, onNavigateToChat, profileData: initialData }) => {
  const { dir } = useTheme();
  const [profile, setProfile] = useState<any>(initialData);
  const [friendStatus, setFriendStatus] = useState<'none' | 'sent' | 'received' | 'friends'>('none');
  const [showMenu, setShowMenu] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [loading, setLoading] = useState(!initialData?.display_name);
  const [className, setClassName] = useState('');
  const [myUid, setMyUid] = useState<string | null>(null);

  // Core Data Fetching
  useEffect(() => {
    const targetUid = initialData?.user_id || initialData?.uid || initialData?.id;
    if (!targetUid) return;
    setMyUid(auth.currentUser?.uid || null);
    const profileRef = ref(db, `sys/users/profiles/${targetUid}`);
    const unsub = onValue(profileRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setProfile({ ...data, id: targetUid });
        if (data.num_hub) {
            get(ref(db, `edu/sch/levels/${data.num_hub}`)).then(lSnap => {
                if (lSnap.exists()) setClassName(lSnap.val().nm_ar);
            });
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, [initialData]);

  // Social Relationship logic
  useEffect(() => {
    if (!auth.currentUser || !profile?.user_id) return;
    const currentMyUid = auth.currentUser.uid;
    const targetUid = profile.user_id;
    const friendsRef = ref(db, `comm/engagement/social_graph/friends/${currentMyUid}/${targetUid}`);
    const unsubFriends = onValue(friendsRef, (snap) => {
        if (snap.exists()) setFriendStatus('friends');
        else {
            get(ref(db, `comm/engagement/social_graph/requests/${targetUid}/${currentMyUid}`)).then(s => {
                if (s.exists()) setFriendStatus('sent');
                else {
                    get(ref(db, `comm/engagement/social_graph/requests/${currentMyUid}/${targetUid}`)).then(r => {
                        if (r.exists()) setFriendStatus('received');
                        else setFriendStatus('none');
                    });
                }
            });
        }
    });
    return () => unsubFriends();
  }, [profile]);

  const canSee = (visibilityKey: string) => {
      if (!profile) return false;
      const level = profile[visibilityKey] || 'anyone';
      const isSelf = myUid === profile.user_id;
      const isFriend = friendStatus === 'friends';
      if (isSelf) return true;
      if (level === 'anyone') return true;
      if (level === 'friends' && isFriend) return true;
      return false;
  };

  const isProfileLocked = useMemo(() => {
      if (!profile) return false;
      if (myUid === profile.user_id) return false;
      return profile.lock_visibility === 'only_me' && friendStatus !== 'friends';
  }, [profile, myUid, friendStatus]);

  const stage = useMemo(() => {
    if (profile?.account_type === 'university' || profile?.is_type === 'university') return 'university';
    const hub = String(profile?.num_hub || '');
    if (hub.startsWith('1')) return 'primary';
    if (hub.startsWith('2')) return 'intermediate';
    if (hub.startsWith('3')) return 'secondary';
    return 'personal';
  }, [profile]);

  const handleFriendAction = async () => {
    if (!auth.currentUser || !profile?.user_id) return;
    const targetUid = profile.user_id;
    if (myUid === targetUid) return;
    try {
        if (friendStatus === 'none') {
            await set(ref(db, `comm/engagement/social_graph/requests/${targetUid}/${myUid}`), { fromUID: myUid, timestamp: serverTimestamp() });
        } else if (friendStatus === 'sent') {
            await remove(ref(db, `comm/engagement/social_graph/requests/${targetUid}/${myUid}`));
        } else if (friendStatus === 'received') {
            const updates: any = {};
            updates[`comm/engagement/social_graph/requests/${myUid}/${targetUid}`] = null;
            updates[`comm/engagement/social_graph/friends/${myUid}/${targetUid}`] = { since: serverTimestamp() };
            updates[`comm/engagement/social_graph/friends/${targetUid}/${myUid}`] = { since: serverTimestamp() };
            await update(ref(db), updates);
        } else if (friendStatus === 'friends') {
            if(!confirm('إلغاء الصداقة؟')) return;
            const updates: any = {};
            updates[`comm/engagement/social_graph/friends/${myUid}/${targetUid}`] = null;
            updates[`comm/engagement/social_graph/friends/${targetUid}/${myUid}`] = null;
            await update(ref(db), updates);
        }
    } catch (e) { console.error(e); }
  };

  const handleStartChat = async () => {
      const currentMyUid = auth.currentUser?.uid;
      const targetUid = profile?.user_id || profile?.id;
      if (!currentMyUid || !targetUid) return;
      const chatId = [currentMyUid, targetUid].sort().join('_');
      const metaRef = ref(db, `comm/chats/${chatId}/metadata`);
      const snap = await get(metaRef);
      if (!snap.exists()) {
          await set(metaRef, {
              participants: { [currentMyUid]: true, [targetUid]: true },
              createdAt: serverTimestamp(),
              lastUpdated: serverTimestamp(),
              lastMessage: 'بداية المحادثة',
              lastMessageSenderId: currentMyUid,
              chatType: 'private'
          });
          const firstMsgRef = push(ref(db, `comm/chats/${chatId}/messages`));
          await set(firstMsgRef, { text: 'بدأت المحادثة الآن', type: 'system', timestamp: serverTimestamp() });
      }
      if (onNavigateToChat) onNavigateToChat(chatId);
  };

  const handleCopyProfileLink = () => {
    if (!profile?.username) return;
    const profileUrl = `${window.location.origin}/u/${profile.username}`;
    navigator.clipboard.writeText(profileUrl);
    alert('تم نسخ الرابط!');
    setShowMenu(false);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950"><Loader2 className="w-12 h-12 animate-spin text-primary" /></div>;

  // Render Logic based on stage
  const renderProfile = () => {
    const commonProps = {
        profile,
        friendStatus,
        onBack,
        onFriendAction: handleFriendAction,
        onChat: handleStartChat,
        canSee,
        isLocked: isProfileLocked,
    };

    if (stage === 'university') {
        return (
          <UniversityProfilePage 
            {...commonProps} 
            onCopyLink={handleCopyProfileLink}
            onReport={() => setIsReportOpen(true)}
          />
        );
    }

    if (stage === 'primary') {
        return <PrimaryProfilePage {...commonProps} />;
    }

    // Default to Secondary for intermediate/secondary/personal
    return <SecondaryProfilePage {...commonProps} stage={stage} />;
  };

  return (
    <>
      {renderProfile()}
      <ReportDialog isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} type="user" targetName={profile.display_name} />
    </>
  );
};

export default PublicProfilePage;
