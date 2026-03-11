import React, { useState, useEffect } from 'react';
import { ArrowRight, Star, Send, Loader2, User, MessageCircle, ShieldCheck } from 'lucide-react';
import { ref, onValue, push, serverTimestamp, get } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface TeacherRatingPageProps {
  userData: any;
  onBack: () => void;
}

const TeacherRatingPage: React.FC<TeacherRatingPageProps> = ({ userData, onBack }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const schoolId = userData?.private_school_data?.school_id;

  useEffect(() => {
    if (!schoolId) return;
    const teachersRef = ref(db, `edu/priv_sch/data/${schoolId}/staff`);
    onValue(teachersRef, (snapshot) => {
        if (snapshot.exists()) {
            const list = Object.entries(snapshot.val()).map(([uid, val]: any) => ({ uid, ...val }));
            setTeachers(list);
        }
        setLoading(false);
    });
  }, [schoolId]);

  const handleSubmit = async () => {
    if (!selectedTeacher) return alert('يرجى اختيار معلم أولاً');
    
    setSaving(true);
    const ratingData = {
        teacher_uid: selectedTeacher.uid,
        student_uid: userData.user_id,
        rating,
        comment,
        timestamp: serverTimestamp()
    };

    try {
        await push(ref(db, `edu/priv_sch/data/${schoolId}/ratings/${selectedTeacher.uid}`), ratingData);
        alert('شكراً لك! تم إرسال تقييمك بنجاح');
        setComment('');
        setSelectedTeacher(null);
    } catch (e) {
        alert('فشل إرسال التقييم');
    } finally {
        setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col" dir={dir}>
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl">
            <ArrowRight className="w-5 h-5 text-gray-500" />
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">تقييم المعلمين</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Teacher Evaluation</p>
         </div>
         <div className="w-10 h-10 bg-yellow-50 text-yellow-500 rounded-2xl flex items-center justify-center border border-yellow-100">
            <Star className="w-6 h-6 fill-current" />
         </div>
      </div>

      <div className="p-4 space-y-6">
         {!selectedTeacher ? (
            <div className="space-y-3">
               <h3 className="font-black text-gray-400 text-[10px] uppercase px-2">اختر المعلم للتقييم</h3>
               {loading ? (
                  <div className="py-10 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
               ) : (
                  teachers.map(t => (
                     <button key={t.uid} onClick={() => setSelectedTeacher(t)} className="w-full bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between group">
                        <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-tighter">تقييم الآن</div>
                        <div className="text-right flex-1 px-4">
                           <h4 className="font-bold text-gray-800 dark:text-white text-sm">{t.fullName || t.name}</h4>
                           <p className="text-[10px] text-gray-400">{t.subject || 'معلم'}</p>
                        </div>
                        <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-gray-50">
                           <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${t.uid}`} className="w-full h-full object-cover" />
                        </div>
                     </button>
                  ))
               )}
            </div>
         ) : (
            <div className="space-y-6 animate-slide-up">
               <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-gray-800 text-center">
                  <div className="w-24 h-24 rounded-[2rem] border-4 border-primary/10 p-1 mx-auto mb-4">
                     <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedTeacher.uid}`} className="w-full h-full rounded-[1.8rem] object-cover" />
                  </div>
                  <h2 className="text-xl font-black text-gray-800 dark:text-white">{selectedTeacher.fullName || selectedTeacher.name}</h2>
                  <p className="text-xs text-primary font-bold">{selectedTeacher.subject}</p>
                  
                  <div className="flex justify-center gap-2 mt-6">
                     {[1,2,3,4,5].map(s => (
                        <button key={s} onClick={() => setRating(s)} className="p-1">
                           <Star className={`w-8 h-8 ${s <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
                        </button>
                     ))}
                  </div>
               </div>

               <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-sm border border-gray-100 dark:border-gray-800">
                  <label className="block text-right text-[10px] font-black text-gray-400 mb-3 uppercase px-2">رأيك الشخصي (اختياري)</label>
                  <textarea 
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="اكتب تعليقك هنا عن أداء المعلم..." 
                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-right text-xs font-bold outline-none h-32 dark:text-white"
                  />
               </div>

               <div className="flex gap-3">
                  <button onClick={() => setSelectedTeacher(null)} className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black text-xs">إلغاء</button>
                  <button 
                    onClick={handleSubmit}
                    disabled={saving}
                    className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-xs shadow-xl flex items-center justify-center gap-2"
                  >
                     {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                     إرسال التقييم
                  </button>
               </div>
            </div>
         )}
      </div>
    </div>
  );
};

export default TeacherRatingPage;
