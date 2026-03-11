import React, { useState, useEffect } from 'react';
import { 
  Video, PenTool, FileQuestion, Trash2, Plus, Loader2, X, Save, Calendar, Clock, Eye, EyeOff, Tag
} from 'lucide-react';
import { ref, onValue, push, remove, update, query, orderByChild, equalTo } from 'firebase/database';
import { db } from '../../../../firebase';
import { useTheme } from '../../../../contexts/ThemeContext';

interface SubjectContentEditorProps {
  subject: any;
  contentPath: string; // e.g., "edu/sch/subjects/3312/subjectId"
  mode: 'school' | 'university' | 'learner' | 'private';
}

type ViewTab = 'lessons' | 'assignments' | 'exams';

const SubjectContentEditor: React.FC<SubjectContentEditorProps> = ({ subject, contentPath, mode }) => {
  const { t, dir } = useTheme();
  const [activeTab, setActiveTab] = useState<ViewTab>('lessons');
  const [loading, setLoading] = useState(false);
  const [lessons, setLessons] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    setLoading(true);
    // Lessons are sub-nodes of the subject
    const lessonsRef = ref(db, `${contentPath}/lessons`);
    const unsubLessons = onValue(lessonsRef, (snap) => {
      setLessons(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
    });

    // Assignments/Exams are in global buckets but indexed by subjectId
    const rootPath = mode === 'school' ? 'sch' : mode === 'university' ? 'univ' : mode === 'private' ? 'priv_sch' : 'learner';
    
    const assignmentsRef = ref(db, `edu/${rootPath}/homework/assignments`);
    const assignmentsQuery = query(assignmentsRef, orderByChild('subjectId'), equalTo(subject.id));
    const unsubAssignments = onValue(assignmentsQuery, (snap) => {
      setAssignments(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
    });

    const examsRef = ref(db, `edu/${rootPath}/assessments/exams`);
    const examsQuery = query(examsRef, orderByChild('subjectId'), equalTo(subject.id));
    const unsubExams = onValue(examsQuery, (snap) => {
      setExams(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })) : []);
      setLoading(false);
    });

    return () => {
      unsubLessons();
      unsubAssignments();
      unsubExams();
    };
  }, [subject.id, contentPath, mode]);

  const handleAddItem = async () => {
    if (!formData.title) return alert('يرجى إدخال العنوان');
    setLoading(true);
    try {
      const rootPath = mode === 'school' ? 'sch' : mode === 'university' ? 'univ' : mode === 'private' ? 'priv_sch' : 'learner';
      
      if (activeTab === 'lessons') {
        await push(ref(db, `${contentPath}/lessons`), {
          ...formData,
          createdAt: Date.now(),
          isPublished: true
        });
      } else if (activeTab === 'assignments') {
        await push(ref(db, `edu/${rootPath}/homework/assignments`), {
          ...formData,
          subjectId: subject.id,
          dueDate: formData.dueDate ? new Date(formData.dueDate).getTime() : Date.now(),
          createdAt: Date.now()
        });
      } else if (activeTab === 'exams') {
        await push(ref(db, `edu/${rootPath}/assessments/exams`), {
          ...formData,
          subjectId: subject.id,
          durationMinutes: Number(formData.durationMinutes) || 60,
          createdAt: Date.now()
        });
      }
      setShowForm(false);
      setFormData({});
    } catch (e) {
      alert('خطأ في الحفظ');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, type: ViewTab) => {
    if (!confirm('تأكيد الحذف؟')) return;
    try {
      const rootPath = mode === 'school' ? 'sch' : mode === 'university' ? 'univ' : mode === 'private' ? 'priv_sch' : 'learner';
      let path = '';
      if (type === 'lessons') path = `${contentPath}/lessons/${id}`;
      else if (type === 'assignments') path = `edu/${rootPath}/homework/assignments/${id}`;
      else path = `edu/${rootPath}/assessments/exams/${id}`;
      
      await remove(ref(db, path));
    } catch (e) { alert('فشل الحذف'); }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl">
        {[
          { id: 'lessons', label: 'الدروس', color: 'bg-primary' },
          { id: 'assignments', label: 'الواجبات', color: 'bg-orange-500' },
          { id: 'exams', label: 'الاختبارات', color: 'bg-purple-500' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-2 rounded-xl text-[10px] font-black transition-all ${activeTab === tab.id ? `${tab.color} text-white shadow-md` : 'text-gray-400'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
          <>
            {activeTab === 'lessons' && lessons.map(l => (
              <div key={l.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-xl flex items-center justify-center"><Video className="w-5 h-5" /></div>
                   <div className="text-right">
                      <h3 className="font-bold text-sm text-gray-800 dark:text-white">{l.title}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] text-gray-400 font-bold">{l.videoUrl ? 'فيديو' : 'مقال نصي'}</span>
                        {l.visibility && l.visibility !== 'public' && (
                          <span className="text-[7px] bg-red-50 text-red-500 px-1 rounded font-black">{l.visibility}</span>
                        )}
                      </div>
                   </div>
                </div>
                <button onClick={() => handleDelete(l.id, 'lessons')} className="p-2 text-red-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}

            {activeTab === 'assignments' && assignments.map(a => (
              <div key={a.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 text-orange-500 rounded-xl flex items-center justify-center"><PenTool className="w-5 h-5" /></div>
                   <div className="text-right">
                      <h3 className="font-bold text-sm text-gray-800 dark:text-white">{a.title}</h3>
                      <p className="text-[9px] text-gray-400 font-bold">تاريخ التسليم: {new Date(a.dueDate).toLocaleDateString()}</p>
                   </div>
                </div>
                <button onClick={() => handleDelete(a.id, 'assignments')} className="p-2 text-red-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}

            {activeTab === 'exams' && exams.map(e => (
              <div key={e.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 text-purple-500 rounded-xl flex items-center justify-center"><FileQuestion className="w-5 h-5" /></div>
                   <div className="text-right">
                      <h3 className="font-bold text-sm text-gray-800 dark:text-white">{e.title}</h3>
                      <p className="text-[9px] text-gray-400 font-bold">{e.durationMinutes} دقيقة • {e.type === 'final' ? 'نهائي' : 'ممارسة'}</p>
                   </div>
                </div>
                <button onClick={() => handleDelete(e.id, 'exams')} className="p-2 text-red-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}

            {(activeTab === 'lessons' ? lessons : activeTab === 'assignments' ? assignments : exams).length === 0 && (
              <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-3xl border-2 border-dashed border-gray-100 dark:border-gray-700">
                <Plus className="w-12 h-12 text-gray-200 mx-auto mb-2" />
                <p className="text-xs font-bold text-gray-400">لا يوجد محتوى مضاف حالياً</p>
              </div>
            )}
          </>
        )}
      </div>

      <button 
        onClick={() => { setFormData({ visibility: 'public', type: 'practice' }); setShowForm(true); }}
        className="fixed bottom-6 left-6 w-14 h-14 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full shadow-2xl flex items-center justify-center active:scale-95 transition-all z-50 border-4 border-white dark:border-gray-800"
      >
        <Plus className="w-7 h-7" />
      </button>

      {showForm && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl animate-slide-up relative">
            <h3 className="text-lg font-black text-gray-800 dark:text-white mb-6 text-right">
              {activeTab === 'lessons' ? 'إضافة درس جديد' : activeTab === 'assignments' ? 'إضافة واجب' : 'إضافة اختبار'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">العنوان الرئيسي</label>
                <input 
                  type="text" 
                  value={formData.title || ''} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                  placeholder="أدخل عنواناً واضحاً..."
                  className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none border border-transparent focus:border-primary dark:text-white"
                />
              </div>

              {activeTab === 'lessons' && (
                <>
                  <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">رابط الفيديو (Vimeo/YouTube)</label>
                    <input 
                      type="text" 
                      value={formData.videoUrl || ''} 
                      onChange={e => setFormData({...formData, videoUrl: e.target.value})} 
                      placeholder="https://..."
                      className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-left text-[10px] font-mono outline-none border border-transparent focus:border-primary dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">الوصف أو المحتوى النصي</label>
                    <textarea 
                      value={formData.content || ''} 
                      onChange={e => setFormData({...formData, content: e.target.value})} 
                      placeholder="اكتب تفاصيل الدرس هنا..."
                      className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-sm font-bold outline-none border border-transparent focus:border-primary dark:text-white h-24"
                    />
                  </div>
                </>
              )}

              {activeTab === 'assignments' && (
                <>
                  <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">تاريخ التسليم النهائي</label>
                    <input 
                      type="date" 
                      value={formData.dueDate || ''} 
                      onChange={e => setFormData({...formData, dueDate: e.target.value})} 
                      className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                    />
                  </div>
                  <textarea 
                    value={formData.description || ''} 
                    onChange={e => setFormData({...formData, description: e.target.value})} 
                    placeholder="تعليمات الواجب..."
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white h-20"
                  />
                </>
              )}

              {activeTab === 'exams' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">المدة (دقائق)</label>
                    <input 
                      type="number" 
                      value={formData.durationMinutes || 60} 
                      onChange={e => setFormData({...formData, durationMinutes: e.target.value})} 
                      className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center font-black dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-right text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">نوع الاختبار</label>
                    <select 
                      value={formData.type || 'practice'} 
                      onChange={e => setFormData({...formData, type: e.target.value})}
                      className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-right text-xs font-bold outline-none dark:text-white"
                    >
                      <option value="practice">ممارسة</option>
                      <option value="final">نهائي</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <label className="block text-right text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">إعدادات الخصوصية</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'public', label: 'عام', icon: Eye },
                    { id: 'admins', label: 'مشرفين', icon: ShieldCheck },
                    { id: 'soon', label: 'قريباً', icon: Clock },
                    { id: 'hidden', label: 'مخفي', icon: EyeOff }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => setFormData({...formData, visibility: opt.id})}
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all ${formData.visibility === opt.id ? 'bg-primary/10 border-primary text-primary' : 'border-gray-100 dark:border-gray-800 text-gray-400'}`}
                    >
                      <opt.icon className="w-4 h-4" />
                      <span className="text-[8px] font-black">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={() => setShowForm(false)} className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl font-black text-sm transition-colors hover:bg-gray-200">إلغاء</button>
                <button 
                  onClick={handleAddItem}
                  disabled={loading}
                  className="flex-[2] py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  <span>حفظ المحتوى</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubjectContentEditor;

const ShieldCheck = (props: any) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>
);
