import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  ArrowRight, Plus, Trash2, CheckCircle2, Save, Clock, 
  ShieldAlert, Settings, GripVertical, FileJson, FileText, 
  List, AlignJustify, Download, Upload, Shuffle, Percent, Database, AlertCircle, Hourglass, Edit3, X, Eye, Home, Loader2
} from 'lucide-react';
import { Question, QuestionType, QuizResultMode, QuizConfiguration, ExamType } from '../../types';
import { ref, set, push, get } from 'firebase/database';
import { db, auth } from '../../firebase';

interface CreateQuizPageProps {
  onBack: () => void;
  userData?: any; 
  targetPath?: string; 
  additionalMetadata?: any; 
  onSaveSuccess?: () => void; 
  quizData?: any; 
}

const CreateQuizPage: React.FC<CreateQuizPageProps> = ({ onBack, userData, targetPath, additionalMetadata, onSaveSuccess, quizData }) => {
  // Quiz Settings State
  const [quizTitle, setQuizTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examType, setExamType] = useState<ExamType>('practice');
  const [duration, setDuration] = useState<number>(30);
  const [resultMode, setResultMode] = useState<QuizResultMode>('instant');
  const [antiCheat, setAntiCheat] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [passingScore, setPassingScore] = useState<number>(50);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);

  // Questions State
  const [questions, setQuestions] = useState<Question[]>([]);

  // Initialize with quizData if provided
  useEffect(() => {
    if (quizData) {
      setQuizTitle(quizData.title || '');
      setDescription(quizData.description || '');
      setExamType(quizData.type || 'practice');
      setDuration(quizData.durationMinutes || 30);
      setResultMode(quizData.resultMode || 'instant');
      setAntiCheat(quizData.antiCheat ?? true);
      setShuffleQuestions(quizData.shuffleQuestions ?? false);
      setPassingScore(quizData.passingScore || 50);
      setQuestions(quizData.questions || []);
    }
  }, [quizData]);
  
  // Editor State
  const [editingQId, setEditingQId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<QuestionType>('multiple-choice');
  const [currentQText, setCurrentQText] = useState('');
  const [currentQPoints, setCurrentQPoints] = useState(1);
  const [currentQTimeLimit, setCurrentQTimeLimit] = useState<number>(0);
  
  const [mcOptions, setMcOptions] = useState<string[]>(['', '', '', '']);
  const [mcCorrectIndex, setMcCorrectIndex] = useState<number>(0);
  const [textCorrectAnswer, setTextCorrectAnswer] = useState('');
  const [reorderItems, setReorderItems] = useState<string[]>(['', '', '']);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetEditor = () => {
    setEditingQId(null);
    setCurrentQText('');
    setMcOptions(['', '', '', '']);
    setMcCorrectIndex(0);
    setTextCorrectAnswer('');
    setReorderItems(['', '', '']);
    setCurrentQTimeLimit(0);
    setActiveTab('multiple-choice');
  };

  const handleEditQuestion = (q: Question) => {
    setEditingQId(q.id);
    setActiveTab(q.type);
    setCurrentQText(q.text);
    setCurrentQPoints(q.points);
    setCurrentQTimeLimit(q.timeLimit || 0);

    if (q.type === 'multiple-choice') {
        setMcOptions(q.options || ['', '', '', '']);
        setMcCorrectIndex(typeof q.correctAnswer === 'number' ? q.correctAnswer : 0);
    } else if (q.type === 'text') {
        setTextCorrectAnswer(q.correctAnswer as string || '');
    } else if (q.type === 'reorder') {
        const items = Array.isArray(q.correctAnswer) ? q.correctAnswer : q.options;
        setReorderItems(items as string[] || ['', '', '']);
    }
  };

  const saveQuestion = () => {
    if (!currentQText.trim()) return;

    const baseQuestion = {
        type: activeTab,
        text: currentQText,
        points: currentQPoints,
        timeLimit: currentQTimeLimit > 0 ? currentQTimeLimit : undefined,
    };

    let newQ: Question | null = null;

    if (activeTab === 'multiple-choice') {
        if (mcOptions.some(opt => !opt.trim())) { alert('يرجى ملء جميع الخيارات'); return; }
        newQ = { ...baseQuestion, id: editingQId || Date.now(), options: [...mcOptions], correctAnswer: mcCorrectIndex };
    } else if (activeTab === 'text') {
        if (!textCorrectAnswer.trim()) { alert('يرجى إدخال الإجابة النموذجية'); return; }
        newQ = { ...baseQuestion, id: editingQId || Date.now(), correctAnswer: textCorrectAnswer };
    } else if (activeTab === 'reorder') {
        if (reorderItems.some(item => !item.trim())) { alert('يرجى ملء جميع العناصر'); return; }
        newQ = { ...baseQuestion, id: editingQId || Date.now(), options: [...reorderItems], correctAnswer: [...reorderItems] };
    }

    if (newQ) {
        if (editingQId) {
            setQuestions(questions.map(q => q.id === editingQId ? newQ! : q));
        } else {
            setQuestions([...questions, newQ]);
        }
        resetEditor();
    }
  };

  const removeQuestion = (id: number) => {
    if (!confirm('هل تريد حذف هذا السؤال؟')) return;
    setQuestions(questions.filter(q => q.id !== id));
    if (editingQId === id) resetEditor();
  };

  const handleClearAll = () => {
    if (confirm('هل أنت متأكد من مسح جميع الأسئلة والإعدادات؟')) {
      setQuizTitle('');
      setDescription('');
      setQuestions([]);
      resetEditor();
    }
  };

  const handleExportJSON = () => {
    const data = {
      title: quizTitle,
      description,
      settings: { type: examType, duration, resultMode, antiCheat, shuffleQuestions, passingScore },
      questions
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quizTitle || "quiz"}.json`;
    a.click();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.questions) {
          setQuizTitle(json.title || '');
          setDescription(json.description || '');
          if (json.settings) {
            setExamType(json.settings.type || 'practice');
            setDuration(json.settings.duration || 30);
            setResultMode(json.settings.resultMode || 'instant');
            setAntiCheat(json.settings.antiCheat ?? true);
            setShuffleQuestions(json.settings.shuffleQuestions ?? false);
            setPassingScore(json.settings.passingScore || 50);
          }
          setQuestions(json.questions);
          alert('تم استيراد الاختبار بنجاح!');
        }
      } catch (err) { alert('خطأ في قراءة الملف'); }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = () => {
    let csv = "ID,Type,Text,Points,Correct Answer\n";
    questions.forEach(q => {
      let correct = q.type === 'multiple-choice' ? q.options![q.correctAnswer as number] : q.correctAnswer;
      if (Array.isArray(correct)) correct = correct.join(' | ');
      csv += `${q.id},${q.type},"${q.text}",${q.points},"${correct}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quizTitle || "quiz"}.csv`;
    a.click();
  };

  const handleSaveAndProcess = async () => {
    if (!quizTitle.trim()) return alert('يرجى إدخال عنوان للاختبار');
    if (questions.length === 0) return alert('يرجى إضافة سؤال واحد على الأقل');
    
    setLoading(true);
    const userId = auth.currentUser?.uid || userData?.user_id || 'admin';
    const isUniversity = userData?.account_type === 'university' || String(additionalMetadata?.hubId).includes('_');
    const basePath = isUniversity ? 'edu/university' : 'edu/school';
    
    let savePath = targetPath || `${basePath}/assessments/quizzes`;
    if (additionalMetadata?.hubId && additionalMetadata?.subjectId) {
        savePath = isUniversity ? `edu/univ/subjects/${additionalMetadata.hubId}/${additionalMetadata.subjectId}/exams` : `edu/sch/subjects/${additionalMetadata.hubId}/${additionalMetadata.subjectId}/exams`;
    }
    
    const quizId = `q_${Date.now()}`;
    const payload = {
        id: quizId,
        title: quizTitle,
        description,
        type: examType,
        durationMinutes: duration,
        resultMode,
        antiCheat,
        shuffleQuestions,
        passingScore,
        questions,
        ...additionalMetadata,
        createdAt: Date.now(),
        createdBy: userId,
        author: additionalMetadata?.author || userData?.display_name || 'Admin',
        status: 'active'
    };

    try {
        const localQuizzes = JSON.parse(localStorage.getItem('local_quizzes') || '[]');
        localQuizzes.push(payload);
        localStorage.setItem('local_quizzes', JSON.stringify(localQuizzes));
        
        await set(push(ref(db, savePath)), payload);
        alert('✨ تم بنجاح!\nتم مزامنة الاختبار سحابياً وحفظ نسخة احتياطية محلياً في متصفحك.');
        if (onSaveSuccess) onSaveSuccess();
        else onBack();
    } catch (e) {
        alert('⚠️ تم الحفظ محلياً فقط\nتعذر الاتصال بالسحابة، ولكن مجهودك محفوظ في هذا المتصفح.');
    } finally { setLoading(false); }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-24 animate-fade-in relative">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white border-b border-gray-100 sticky top-0 z-10 shadow-sm">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600 rotate-180" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">إنشاء اختبار</h1>
        <div className="flex gap-1">
           <button onClick={handleClearAll} className="p-2 text-red-400 hover:text-red-600" title="مسح الكل"><Trash2 className="w-5 h-5" /></button>
           <button onClick={() => setShowPreview(true)} className="p-2 text-emerald-500 hover:text-emerald-600" title="معاينة"><Eye className="w-5 h-5" /></button>
           <button onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-500 hover:text-primary" title="استيراد JSON"><Upload className="w-5 h-5" /></button>
           <input type="file" ref={fileInputRef} onChange={handleImportJSON} className="hidden" accept=".json" />
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[2.5rem] flex flex-col p-6 shadow-2xl relative max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center mb-6 border-b dark:border-gray-800 pb-4">
              <button onClick={() => setShowPreview(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
              <div className="text-right">
                <h3 className="text-lg font-black text-gray-800 dark:text-white">معاينة الاختبار</h3>
                <p className="text-[10px] text-primary font-black uppercase tracking-widest">{quizTitle || 'بدون عنوان'}</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-6 pr-2 no-scrollbar pb-10">
              <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10">
                <p className="text-xs text-gray-600 dark:text-gray-300 font-bold leading-relaxed">{description || 'لا يوجد وصف مضاف.'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="bg-white dark:bg-gray-800 px-3 py-1 rounded-full text-[9px] font-black text-gray-500 border border-gray-100">{duration} دقيقة</span>
                  <span className="bg-white dark:bg-gray-800 px-3 py-1 rounded-full text-[9px] font-black text-gray-500 border border-gray-100">{questions.length} سؤال</span>
                </div>
              </div>
              {questions.map((q, idx) => (
                <div key={q.id} className="space-y-3">
                  <div className="flex gap-3">
                    <span className="w-6 h-6 bg-gray-900 text-white rounded-lg flex items-center justify-center text-[10px] font-black shrink-0">{idx + 1}</span>
                    <h4 className="text-sm font-black text-gray-800 dark:text-white text-right flex-1">{q.text}</h4>
                  </div>
                  {q.type === 'multiple-choice' && (
                    <div className="grid grid-cols-1 gap-2 pr-9">
                      {q.options?.map((opt, oIdx) => (
                        <div key={oIdx} className={`p-3 rounded-xl border text-xs font-bold text-right ${oIdx === q.correctAnswer ? 'bg-green-50 border-green-200 text-green-700' : 'bg-gray-50 dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-500'}`}>{opt}</div>
                      ))}
                    </div>
                  )}
                  {q.type === 'text' && <div className="pr-9"><div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed text-xs text-gray-400 text-right">مكان الإجابة...</div><p className="mt-2 text-[10px] text-green-600 font-black">الصحيحة: {q.correctAnswer}</p></div>}
                  {q.type === 'reorder' && <div className="space-y-2 pr-9">{q.options?.map((item, iIdx) => <div key={iIdx} className="p-3 bg-white dark:bg-gray-800 border rounded-xl flex items-center justify-between shadow-sm"><GripVertical className="w-4 h-4 text-gray-300" /><span className="text-xs font-bold text-gray-700 dark:text-gray-300">{item}</span></div>)}</div>}
                </div>
              ))}
            </div>
            <button onClick={() => setShowPreview(false)} className="mt-4 w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-sm active:scale-95 transition-all">إغلاق المعاينة</button>
          </div>
        </div>
      )}

      <div className="p-4 space-y-6">
        {/* Settings Panel */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-4">
           <div className="flex items-center justify-between mb-2 border-b border-gray-50 pb-2">
             <div className="flex items-center gap-2"><Settings className="w-5 h-5 text-primary" /><h2 className="font-bold text-gray-800">إعدادات الاختبار</h2></div>
             <div className="flex gap-2">
                <button onClick={handleExportJSON} className="text-[10px] bg-gray-100 p-1.5 rounded flex items-center gap-1 hover:bg-gray-200"><FileJson className="w-3 h-3" /> JSON</button>
                <button onClick={handleExportCSV} className="text-[10px] bg-gray-100 p-1.5 rounded flex items-center gap-1 hover:bg-gray-200"><Database className="w-3 h-3" /> CSV</button>
             </div>
           </div>
           
           <input type="text" value={quizTitle} onChange={e => setQuizTitle(e.target.value)} className="w-full p-3 bg-gray-50 border rounded-xl text-right text-sm font-bold outline-none focus:ring-1 focus:ring-primary" placeholder="عنوان الاختبار..." />
           
           <div className="flex gap-2">
                {['practice', 'midterm', 'final'].map(type => (
                    <button key={type} onClick={() => setExamType(type as ExamType)} className={`flex-1 py-2 rounded-lg text-[10px] font-black border transition-all ${examType === type ? 'bg-primary text-white border-primary shadow-md' : 'bg-white text-gray-400 border-gray-100'}`}>{type === 'practice' ? 'تجريبي' : type === 'midterm' ? 'نصفي' : 'نهائي'}</button>
                ))}
           </div>

           <div className="grid grid-cols-2 gap-3">
             <div className="relative"><input type="number" value={duration} onChange={e => setDuration(Number(e.target.value))} className="w-full p-3 bg-gray-50 border rounded-xl text-center font-black outline-none" /><Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" /></div>
             <select value={resultMode} onChange={(e) => setResultMode(e.target.value as QuizResultMode)} className="w-full p-3 bg-gray-50 border rounded-xl text-right text-xs font-black outline-none"><option value="instant">تصحيح فوري</option><option value="delayed">تصحيح مؤجل</option></select>
           </div>

           <div className="flex items-center justify-between bg-blue-50 p-3 rounded-xl border border-blue-100">
              <span className="text-xs font-black text-blue-600">درجة النجاح (%)</span>
              <input type="number" value={passingScore} onChange={e => setPassingScore(Number(e.target.value))} className="w-16 p-1 text-center font-black bg-white rounded-lg outline-none" />
           </div>

           <div className="grid grid-cols-2 gap-3">
               <div className="flex items-center justify-between bg-red-50 p-3 rounded-xl border border-red-100"><span className="text-[10px] font-black text-red-600">منع الغش</span><input type="checkbox" checked={antiCheat} onChange={e => setAntiCheat(e.target.checked)} className="toggle toggle-error toggle-xs" /></div>
               <div className="flex items-center justify-between bg-purple-50 p-3 rounded-xl border border-purple-100"><span className="text-[10px] font-black text-purple-600">خلط الأسئلة</span><input type="checkbox" checked={shuffleQuestions} onChange={e => setShuffleQuestions(e.target.checked)} className="toggle toggle-secondary toggle-xs" /></div>
           </div>
        </div>

        {/* Questions List */}
        {questions.length > 0 && (
           <div className="space-y-2">
              <h3 className="text-[10px] font-black text-gray-400 px-1 uppercase">الأسئلة المضافة ({questions.length})</h3>
              {questions.map((q, i) => (
                 <div key={q.id} className="bg-white p-3 rounded-2xl border border-gray-100 flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                       <span className="bg-primary/10 text-primary w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black">{i + 1}</span>
                       <div className="text-right"><span className="text-xs font-black text-gray-700 block truncate max-w-[150px]">{q.text}</span><span className="text-[8px] text-gray-400 font-bold">{q.points} نقاط • {q.type}</span></div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => handleEditQuestion(q)} className="p-2 text-blue-400 bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button><button onClick={() => removeQuestion(q.id)} className="p-2 text-red-400 bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button></div>
                 </div>
              ))}
           </div>
        )}

        {/* Question Editor */}
        <div className={`bg-white p-5 rounded-[2.5rem] shadow-xl border border-gray-100 relative overflow-hidden ${editingQId ? 'ring-2 ring-primary ring-offset-4' : ''}`}>
           <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-gray-800">{editingQId ? 'تعديل السؤال' : 'سؤال جديد'}</h3>
              <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
                 <button onClick={() => setActiveTab('multiple-choice')} className={`p-2 rounded-lg transition-all ${activeTab === 'multiple-choice' ? 'bg-white shadow text-primary' : 'text-gray-400'}`}><List className="w-4 h-4" /></button>
                 <button onClick={() => setActiveTab('text')} className={`p-2 rounded-lg transition-all ${activeTab === 'text' ? 'bg-white shadow text-primary' : 'text-gray-400'}`}><AlignJustify className="w-4 h-4" /></button>
                 <button onClick={() => setActiveTab('reorder')} className={`p-2 rounded-lg transition-all ${activeTab === 'reorder' ? 'bg-white shadow text-primary' : 'text-gray-400'}`}><GripVertical className="w-4 h-4" /></button>
              </div>
           </div>

           <div className="space-y-4">
              <textarea value={currentQText} onChange={e => setCurrentQText(e.target.value)} placeholder="نص السؤال هنا..." className="w-full p-4 bg-gray-50 rounded-2xl h-24 resize-none outline-none focus:ring-1 focus:ring-primary/20 text-right text-xs font-bold" />

              {activeTab === 'multiple-choice' && (
                 <div className="space-y-2">
                    {mcOptions.map((opt, idx) => (
                       <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-transparent focus-within:border-primary/20 transition-all">
                          <input type="radio" name="correct" checked={mcCorrectIndex === idx} onChange={() => setMcCorrectIndex(idx)} className="accent-primary w-4 h-4" />
                          <input type="text" value={opt} onChange={e => { const n = [...mcOptions]; n[idx] = e.target.value; setMcOptions(n); }} placeholder={`خيار ${idx + 1}`} className="flex-1 bg-transparent text-right text-xs font-bold outline-none" />
                       </div>
                    ))}
                 </div>
              )}

              {activeTab === 'text' && <input type="text" value={textCorrectAnswer} onChange={e => setTextCorrectAnswer(e.target.value)} placeholder="الإجابة الصحيحة..." className="w-full p-4 bg-green-50/30 border border-green-100 rounded-2xl text-right text-xs font-black outline-none" />}

              {activeTab === 'reorder' && (
                 <div className="space-y-2">
                    {reorderItems.map((item, idx) => (
                       <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl"><span className="text-[10px] font-black text-gray-400 w-4">{idx+1}</span><input type="text" value={item} onChange={e => { const n = [...reorderItems]; n[idx] = e.target.value; setReorderItems(n); }} className="flex-1 bg-transparent text-right text-xs font-bold outline-none" placeholder={`خطوة ${idx+1}`} /></div>
                    ))}
                 </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-gray-50">
                 <div className="flex gap-2">
                    <div className="bg-gray-100 px-3 py-2 rounded-xl flex items-center gap-2"><span className="text-[10px] font-black text-gray-400">النقاط</span><input type="number" value={currentQPoints} onChange={e => setCurrentQPoints(Number(e.target.value))} className="w-8 bg-transparent text-center font-black outline-none" /></div>
                    <div className="bg-orange-50 px-3 py-2 rounded-xl flex items-center gap-2"><Hourglass className="w-3.5 h-3.5 text-orange-500" /><input type="number" value={currentQTimeLimit} onChange={e => setCurrentQTimeLimit(Number(e.target.value))} className="w-8 bg-transparent text-center font-black text-[10px] outline-none" /></div>
                 </div>
                 <div className="flex gap-2">{editingQId && <button onClick={resetEditor} className="px-4 py-2 text-gray-400 font-bold text-xs">إلغاء</button>}<button onClick={saveQuestion} className="bg-gray-900 text-white px-6 py-3 rounded-2xl text-xs font-black shadow-lg active:scale-95 transition-all flex items-center gap-2">{editingQId ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}{editingQId ? 'تحديث' : 'إضافة'}</button></div>
              </div>
           </div>
        </div>
      </div>

      <div className="fixed bottom-6 left-6 right-6 z-20"><button onClick={handleSaveAndProcess} disabled={loading} className="w-full bg-primary text-white py-4 rounded-[1.8rem] font-black text-sm shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-2">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>نشر الاختبار لـ {additionalMetadata?.subjectName || 'الطلاب'}</span></button></div>
    </div>
  );
};

export default CreateQuizPage;
