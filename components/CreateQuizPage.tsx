
import React, { useState, useRef } from 'react';
import { 
  ArrowRight, Plus, Trash2, CheckCircle2, Save, Clock, 
  ShieldAlert, Settings, GripVertical, FileJson, FileText, 
  List, AlignJustify, Download, Upload, Shuffle, Percent, Database, AlertCircle, Hourglass, Edit3, X
} from 'lucide-react';
import { Question, QuestionType, QuizResultMode, QuizConfiguration, ExamType } from '../types';
import { ref, set, push, get } from 'firebase/database';
import { db, auth } from '../firebase';

interface CreateQuizPageProps {
  onBack: () => void;
  userData?: any; // To determine context (school/university)
  targetPath?: string; // Optional: Override default save path
  additionalMetadata?: any; // Optional: Extra data like subjectId, hubId
  onSaveSuccess?: () => void; // Optional: Callback after save
}

const CreateQuizPage: React.FC<CreateQuizPageProps> = ({ onBack, userData, targetPath, additionalMetadata, onSaveSuccess }) => {
  // Quiz Settings State
  const [quizTitle, setQuizTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examType, setExamType] = useState<ExamType>('practice');
  const [duration, setDuration] = useState<number>(30); // Global Duration
  const [resultMode, setResultMode] = useState<QuizResultMode>('instant');
  const [antiCheat, setAntiCheat] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [passingScore, setPassingScore] = useState<number>(50);

  // Questions State
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Editor State
  const [editingQId, setEditingQId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<QuestionType>('multiple-choice');
  const [currentQText, setCurrentQText] = useState('');
  const [currentQPoints, setCurrentQPoints] = useState(1);
  const [currentQTimeLimit, setCurrentQTimeLimit] = useState<number>(0);
  
  // Specific inputs for question types
  const [mcOptions, setMcOptions] = useState<string[]>(['', '', '', '']);
  const [mcCorrectIndex, setMcCorrectIndex] = useState<number>(0);
  
  const [textCorrectAnswer, setTextCorrectAnswer] = useState('');
  
  const [reorderItems, setReorderItems] = useState<string[]>(['', '', '']); // Items in CORRECT order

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
        // For reorder, the correct answer is usually the ordered list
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
    setQuestions(questions.filter(q => q.id !== id));
    if (editingQId === id) resetEditor();
  };

  // --- Data Management Functions ---

  const handleExportJSON = () => {
    const quizData = {
      title: quizTitle,
      description,
      settings: { type: examType, duration, resultMode, antiCheat, shuffleQuestions, passingScore },
      questions
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(quizData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${quizTitle || "exam"}_${examType}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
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
        } else {
          alert('ملف غير صالح: يجب أن يحتوي على قائمة أسئلة (questions).');
        }
      } catch (err) {
        alert('خطأ في قراءة الملف');
      }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = async () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Type,Text,Points,TimeLimit(Sec),Correct Answer\n";
    
    questions.forEach(q => {
      const type = q.type;
      const text = `"${q.text.replace(/"/g, '""')}"`;
      let correct = "";
      
      if (type === 'multiple-choice') correct = q.options ? q.options[q.correctAnswer] : '';
      else if (type === 'reorder') correct = Array.isArray(q.correctAnswer) ? q.correctAnswer.join(' -> ') : '';
      else correct = q.correctAnswer;

      csvContent += `${q.id},${type},${text},${q.points},${q.timeLimit || 'Global'},"${correct}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${quizTitle || "exam"}_data.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSaveAndProcess = async () => {
    if (!quizTitle || questions.length === 0) return;
    
    // Fallback for user ID if not logged in
    const userId = auth.currentUser?.uid || userData?.user_id || 'guest_user';

    const isUniversity = userData?.account_type === 'university' || userData?.is_type === 'university' || String(additionalMetadata?.hubId).includes('_');
    const basePath = isUniversity ? 'education/university' : 'education/school';
    
    // Determine path: Use provided targetPath OR specific primary/subject path OR default quizzes path
    let saveRefPath = targetPath || `${basePath}/assessments/quizzes`;
    
    if (additionalMetadata?.hubId && additionalMetadata?.subjectId) {
        if (isUniversity) {
            saveRefPath = `univ/subjects/${additionalMetadata.hubId}/${additionalMetadata.subjectId}/exams`;
        } else {
            saveRefPath = `sch/subjects/${additionalMetadata.hubId}/${additionalMetadata.subjectId}/exams`;
        }
    }
    
    const quizId = `q_${Date.now()}`;

    const fullQuiz: QuizConfiguration = {
      id: quizId,
      title: quizTitle,
      description,
      type: examType,
      durationMinutes: duration,
      resultMode,
      antiCheat,
      shuffleQuestions,
      passingScore,
      questions: questions
    };

    const quizPayload = {
        ...fullQuiz,
        ...additionalMetadata, 
        createdAt: Date.now(),
        createdBy: userId,
        author: additionalMetadata?.author || userData?.display_name || 'مشرف',
        authorUid: additionalMetadata?.authorUid || userId,
        status: 'active'
    };

    // 1. Save to Local Storage
    try {
        const localQuizzes = JSON.parse(localStorage.getItem('local_quizzes') || '[]');
        localQuizzes.push(quizPayload);
        localStorage.setItem('local_quizzes', JSON.stringify(localQuizzes));
        console.log('Quiz saved locally');
    } catch (e) {
        console.error('Local storage save failed', e);
    }

    // 2. Attempt Firebase Save (Optional/Non-blocking if not logged in)
    try {
        const quizzesRef = ref(db, saveRefPath);
        const newQuizRef = push(quizzesRef);
        await set(newQuizRef, quizPayload);
        alert('تم حفظ الاختبار بنجاح (سحابياً ومحلياً)!');
    } catch (e) {
        console.error('Firebase save failed', e);
        alert('تم حفظ الاختبار محلياً فقط (تعذر الاتصال بالسحابة)');
    }

    if (onSaveSuccess) {
        onSaveSuccess();
    } else {
        onBack();
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-24 animate-fade-in relative">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white border-b border-gray-100 sticky top-0 z-10 shadow-sm">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600 rotate-180" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">إنشاء اختبار</h1>
        <div className="flex gap-2">
           <button onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-500 hover:text-primary" title="استيراد JSON">
              <Upload className="w-5 h-5" />
           </button>
           <input type="file" ref={fileInputRef} onChange={handleImportJSON} className="hidden" accept=".json" />
        </div>
      </div>

      <div className="p-4 space-y-6">
        
        {/* 1. Configuration Panel */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-4">
           <div className="flex items-center justify-between mb-2 border-b border-gray-50 pb-2">
             <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-gray-800">إعدادات الاختبار</h2>
             </div>
             <div className="flex gap-2">
                <button onClick={handleExportJSON} className="text-[10px] bg-gray-100 p-1.5 rounded flex items-center gap-1 hover:bg-gray-200">
                   <FileJson className="w-3 h-3" /> JSON
                </button>
                <button onClick={handleExportCSV} className="text-[10px] bg-gray-100 p-1.5 rounded flex items-center gap-1 hover:bg-gray-200">
                   <Database className="w-3 h-3" /> CSV
                </button>
             </div>
           </div>
           
           <div>
             <label className="block text-left text-xs font-bold text-gray-500 mb-1">عنوان الاختبار</label>
             <input 
               type="text" 
               value={quizTitle} 
               onChange={e => setQuizTitle(e.target.value)} 
               className="w-full p-2 border rounded-lg text-left bg-gray-50 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20" 
               placeholder="مثال: اختبار نهاية الفصل الأول" 
             />
           </div>

           <div>
             <label className="block text-left text-xs font-bold text-gray-500 mb-1">نوع الامتحان</label>
             <div className="flex gap-2">
                {[
                    { id: 'practice', label: 'تجريبي (Practice)' },
                    { id: 'midterm', label: 'نصفي (Midterm)' },
                    { id: 'final', label: 'نهائي (Final)' }
                ].map(type => (
                    <button 
                        key={type.id}
                        onClick={() => setExamType(type.id as ExamType)}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-bold border transition-all ${examType === type.id ? 'bg-primary text-white border-primary' : 'bg-white text-gray-500 border-gray-200'}`}
                    >
                        {type.label}
                    </button>
                ))}
             </div>
             {examType !== 'practice' && (
                 <p className="text-[9px] text-red-500 mt-1 flex items-center gap-1">
                     <AlertCircle className="w-3 h-3" />
                     تنبيه: الامتحانات النصفية والنهائية تسمح بمحاولة واحدة فقط للطالب.
                 </p>
             )}
           </div>

           <div className="grid grid-cols-2 gap-3">
             <div>
                <label className="block text-left text-xs font-bold text-gray-500 mb-1">المدة الكلية (دقيقة)</label>
                <div className="relative">
                   <input 
                     type="number" 
                     value={duration} 
                     onChange={e => setDuration(Number(e.target.value))} 
                     className="w-full p-2 border rounded-lg text-left bg-gray-50 outline-none focus:border-primary pl-8" 
                   />
                   <Clock className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
             </div>
             <div>
                <label className="block text-left text-xs font-bold text-gray-500 mb-1">طريقة التصحيح</label>
                <select 
                  value={resultMode} 
                  onChange={(e) => setResultMode(e.target.value as QuizResultMode)}
                  className="w-full p-2 border rounded-lg text-left bg-gray-50 outline-none focus:border-primary text-xs font-bold"
                >
                   <option value="instant">فوري (تلقائي)</option>
                   <option value="delayed">مؤجل (مراجعة المعلم)</option>
                </select>
             </div>
           </div>

           <div className="flex items-center justify-between bg-blue-50 p-3 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2">
                 <Percent className="w-5 h-5 text-blue-500" />
                 <span className="text-xs font-bold text-blue-600">درجة النجاح</span>
              </div>
              <input 
                type="number" 
                value={passingScore} 
                onChange={e => setPassingScore(Number(e.target.value))}
                className="w-16 p-1 text-center font-bold bg-white border border-blue-200 rounded text-sm outline-none"
              />
           </div>

           <div className="grid grid-cols-2 gap-3">
               <div className="flex items-center justify-between bg-red-50 p-3 rounded-xl border border-red-100">
                  <div className="flex items-center gap-2">
                     <ShieldAlert className="w-4 h-4 text-red-500" />
                     <span className="text-[10px] font-bold text-red-600">منع الغش</span>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={antiCheat} 
                    onChange={e => setAntiCheat(e.target.checked)} 
                    className="toggle toggle-error toggle-xs" 
                  />
               </div>
               
               <div className="flex items-center justify-between bg-purple-50 p-3 rounded-xl border border-purple-100">
                  <div className="flex items-center gap-2">
                     <Shuffle className="w-4 h-4 text-purple-500" />
                     <span className="text-[10px] font-bold text-purple-600">خلط الأسئلة</span>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={shuffleQuestions} 
                    onChange={e => setShuffleQuestions(e.target.checked)} 
                    className="toggle toggle-secondary toggle-xs" 
                  />
               </div>
           </div>
        </div>

        {/* 2. Questions List Preview */}
        {questions.length > 0 && (
           <div className="space-y-2">
              <h3 className="text-xs font-bold text-gray-400 px-1">الأسئلة المضافة ({questions.length})</h3>
              {questions.map((q, i) => (
                 <div key={q.id} className="bg-white p-3 rounded-xl border border-gray-100 flex items-center justify-between group hover:border-primary/30 transition-colors">
                    <div className="flex items-center gap-3">
                       <span className="bg-gray-100 text-gray-500 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">{i + 1}</span>
                       <div className="text-right">
                           <span className="text-sm font-bold text-gray-700 truncate max-w-[150px] block">{q.text}</span>
                           <div className="flex items-center gap-2">
                               {q.timeLimit && <span className="text-[9px] text-orange-500 font-bold flex items-center gap-1"><Hourglass className="w-3 h-3" /> {q.timeLimit}ث</span>}
                               <span className="text-[9px] text-gray-400 font-bold">{q.points} نقاط</span>
                           </div>
                       </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <button onClick={() => handleEditQuestion(q)} className="p-2 text-blue-300 hover:text-blue-500 bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => removeQuestion(q.id)} className="p-2 text-red-300 hover:text-red-500 bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                 </div>
              ))}
           </div>
        )}

        {/* 3. Question Editor */}
        <div className={`bg-white p-5 rounded-[2rem] shadow-lg border border-gray-100 relative overflow-hidden transition-all ${editingQId ? 'ring-2 ring-primary ring-offset-2' : ''}`}>
           <div className="absolute top-0 left-0 w-full h-1 bg-primary"></div>
           
           <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800">{editingQId ? 'تعديل السؤال' : 'إضافة سؤال جديد'}</h3>
              <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
                 <button onClick={() => setActiveTab('multiple-choice')} className={`p-1.5 rounded ${activeTab === 'multiple-choice' ? 'bg-white shadow text-primary' : 'text-gray-400'}`}><List className="w-4 h-4" /></button>
                 <button onClick={() => setActiveTab('text')} className={`p-1.5 rounded ${activeTab === 'text' ? 'bg-white shadow text-primary' : 'text-gray-400'}`}><AlignJustify className="w-4 h-4" /></button>
                 <button onClick={() => setActiveTab('reorder')} className={`p-1.5 rounded ${activeTab === 'reorder' ? 'bg-white shadow text-primary' : 'text-gray-400'}`}><GripVertical className="w-4 h-4" /></button>
              </div>
           </div>

           <div className="space-y-4">
              <textarea 
                value={currentQText}
                onChange={e => setCurrentQText(e.target.value)}
                placeholder="نص السؤال..." 
                className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl h-24 resize-none outline-none focus:border-primary/50 transition-all text-right"
              ></textarea>

              {/* Dynamic Inputs based on Type */}
              {activeTab === 'multiple-choice' && (
                 <div className="space-y-2">
                    {mcOptions.map((opt, idx) => (
                       <div key={idx} className="flex items-center gap-2">
                          <input 
                            type="radio" 
                            name="correct" 
                            checked={mcCorrectIndex === idx} 
                            onChange={() => setMcCorrectIndex(idx)}
                            className="accent-green-500 w-4 h-4 cursor-pointer"
                          />
                          <input 
                            type="text" 
                            value={opt}
                            onChange={e => {
                               const newOpts = [...mcOptions];
                               newOpts[idx] = e.target.value;
                               setMcOptions(newOpts);
                            }}
                            placeholder={`الخيار ${idx + 1}`} 
                            className="flex-1 p-2 border rounded-lg text-sm outline-none focus:border-primary" 
                          />
                       </div>
                    ))}
                 </div>
              )}

              {activeTab === 'text' && (
                 <input 
                   type="text" 
                   value={textCorrectAnswer}
                   onChange={e => setTextCorrectAnswer(e.target.value)}
                   placeholder="الإجابة النموذجية (كلمة واحدة أو جملة قصيرة)" 
                   className="w-full p-3 border border-green-200 bg-green-50 rounded-xl text-sm outline-none focus:border-green-500" 
                 />
              )}

              {activeTab === 'reorder' && (
                 <div className="space-y-2">
                    <p className="text-xs text-gray-400 mb-1">أدخل العناصر بالترتيب الصحيح:</p>
                    {reorderItems.map((item, idx) => (
                       <div key={idx} className="flex items-center gap-2">
                          <span className="text-gray-400 text-xs font-bold w-4">{idx + 1}</span>
                          <input 
                            type="text" 
                            value={item}
                            onChange={e => {
                               const newItems = [...reorderItems];
                               newItems[idx] = e.target.value;
                               setReorderItems(newItems);
                            }}
                            className="flex-1 p-2 border rounded-lg text-sm outline-none focus:border-primary bg-gray-50" 
                          />
                       </div>
                    ))}
                 </div>
              )}

              <div className="flex justify-between items-center pt-2">
                 <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg">
                        <span className="text-xs font-bold text-gray-500">الدرجات:</span>
                        <input 
                        type="number" 
                        min="1" 
                        max="10" 
                        value={currentQPoints}
                        onChange={e => setCurrentQPoints(Number(e.target.value))}
                        className="w-10 bg-transparent text-center font-black outline-none" 
                        />
                    </div>
                    <div className="flex items-center gap-2 bg-orange-50 px-3 py-1.5 rounded-lg border border-orange-100">
                        <Hourglass className="w-3 h-3 text-orange-500" />
                        <input 
                        type="number" 
                        min="0" 
                        max="300" 
                        value={currentQTimeLimit}
                        onChange={e => setCurrentQTimeLimit(Number(e.target.value))}
                        className="w-10 bg-transparent text-center font-black outline-none text-xs" 
                        placeholder="0"
                        />
                        <span className="text-[9px] text-gray-400">ثانية</span>
                    </div>
                 </div>
                 
                 <div className="flex gap-2">
                    {editingQId && (
                        <button onClick={resetEditor} className="px-4 py-2 text-gray-500 font-bold text-xs bg-gray-100 rounded-xl hover:bg-gray-200">
                            إلغاء
                        </button>
                    )}
                    <button 
                    onClick={saveQuestion}
                    className="bg-gray-900 text-white px-6 py-2 rounded-xl text-xs font-bold shadow-lg hover:bg-gray-800 transition-all flex items-center gap-2"
                    >
                        {editingQId ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        {editingQId ? 'تحديث' : 'إضافة'}
                    </button>
                 </div>
              </div>
           </div>
        </div>

      </div>

      {/* Floating Save Action */}
      <div className="fixed bottom-6 left-6 right-6 z-20">
         <button 
           onClick={handleSaveAndProcess}
           className="w-full bg-primary text-white py-4 rounded-2xl font-black text-sm shadow-xl hover:bg-primary-hover transition-transform active:scale-95 flex items-center justify-center gap-2"
         >
            <Save className="w-5 h-5" />
            <span>حفظ ونشر الاختبار</span>
         </button>
      </div>

    </div>
  );
};

export default CreateQuizPage;
