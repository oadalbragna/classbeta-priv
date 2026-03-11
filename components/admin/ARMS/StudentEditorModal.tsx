import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, Calculator, AlertCircle, BookOpen, Clock, User } from 'lucide-react';
import { StudentResult, CourseGrade } from '../../../types/ARMS';

interface StudentEditorModalProps {
  student?: StudentResult | null;
  onClose: () => void;
  onSave: (data: Partial<StudentResult>) => void;
}

const StudentEditorModal: React.FC<StudentEditorModalProps> = ({ student, onClose, onSave }) => {
  const [formData, setFormData] = useState<Partial<StudentResult>>({
    student_id: '',
    student_name: '',
    subjects: [],
    cumulative_gpa: 0,
    semester_gpa: 0,
    total_credits: 0,
    ...student
  });

  const [newSubject, setNewSubject] = useState<Partial<CourseGrade>>({
    course_code: '',
    course_name: '',
    credit_hours: 3,
    grade: 'A',
    points: 4
  });

  // Grade to Points Map (Standard 4.0 Scale)
  const gradePoints: any = { 'A': 4, 'B+': 3.5, 'B': 3, 'C+': 2.5, 'C': 2, 'D+': 1.5, 'D': 1, 'F': 0 };

  // --- Feature 15: Auto GPA Calculation Logic ---
  const calculateGPA = (subjects: CourseGrade[]) => {
    let totalPoints = 0;
    let totalHours = 0;
    let failedCount = 0;

    subjects.forEach(sub => {
      const points = gradePoints[sub.grade] || 0;
      totalPoints += points * sub.credit_hours;
      totalHours += sub.credit_hours;
      if (points === 0) failedCount++;
    });

    const gpa = totalHours > 0 ? totalPoints / totalHours : 0;
    
    setFormData(prev => ({
      ...prev,
      subjects,
      semester_gpa: parseFloat(gpa.toFixed(2)),
      cumulative_gpa: parseFloat(gpa.toFixed(2)), // For simplicity, we assume cumulative = semester if not history
      total_credits: totalHours,
      failed_subjects_count: failedCount
    }));
  };

  const addSubject = () => {
    if (!newSubject.course_code || !newSubject.course_name) return;
    const points = gradePoints[newSubject.grade || 'A'] || 0;
    const updatedSubjects = [...(formData.subjects || []), { ...newSubject, points } as CourseGrade];
    calculateGPA(updatedSubjects);
    setNewSubject({ course_code: '', course_name: '', credit_hours: 3, grade: 'A', points: 4 });
  };

  const removeSubject = (index: number) => {
    const updatedSubjects = (formData.subjects || []).filter((_, i) => i !== index);
    calculateGPA(updatedSubjects);
  };

  const handleSave = () => {
    if (!formData.student_id || !formData.student_name) {
      alert('يرجى إكمال البيانات الأساسية');
      return;
    }
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in text-right" dir="rtl">
      <div className="bg-white dark:bg-gray-900 w-full max-w-4xl max-h-[90vh] rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/10">
        
        {/* Header */}
        <div className="p-8 bg-gray-50 dark:bg-gray-800/50 flex justify-between items-center border-b dark:border-gray-800">
           <button onClick={onClose} className="p-3 bg-white dark:bg-gray-900 rounded-2xl text-gray-400 hover:text-red-500 transition-all shadow-sm"><X className="w-6 h-6" /></button>
           <div className="flex flex-col items-end">
              <h2 className="text-2xl font-black text-gray-800 dark:text-white">{student ? 'تعديل بيانات الطالب' : 'إضافة طالب جديد'}</h2>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Academic Record Editor</p>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar">
           {/* Section 1: Basic Info */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 mr-4">اسم الطالب رباعي</label>
                 <div className="relative">
                    <User className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                    <input 
                      type="text" 
                      className="w-full pr-12 pl-4 py-4 bg-gray-50 dark:bg-gray-800 rounded-[1.8rem] text-sm font-black outline-none border-2 border-transparent focus:border-primary transition-all shadow-inner"
                      value={formData.student_name}
                      onChange={e => setFormData({...formData, student_name: e.target.value})}
                      placeholder="أدخل الاسم بالكامل..."
                    />
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 mr-4">رقم التسجيل (الجامعي)</label>
                 <div className="relative">
                    <Calculator className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                    <input 
                      type="text" 
                      className="w-full pr-12 pl-4 py-4 bg-gray-50 dark:bg-gray-800 rounded-[1.8rem] text-sm font-black outline-none border-2 border-transparent focus:border-primary transition-all shadow-inner"
                      value={formData.student_id}
                      onChange={e => setFormData({...formData, student_id: e.target.value})}
                      placeholder="مثال: 20241001"
                    />
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 mr-4">التخصص (مثلاً: تقانة معلومات)</label>
                 <div className="relative">
                    <BookOpen className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                    <input 
                      type="text" 
                      className="w-full pr-12 pl-4 py-4 bg-gray-50 dark:bg-gray-800 rounded-[1.8rem] text-sm font-black outline-none border-2 border-transparent focus:border-primary transition-all shadow-inner"
                      value={formData.specialization}
                      onChange={e => setFormData({...formData, specialization: e.target.value})}
                      placeholder="تقانة معلومات، نظم معلومات..."
                    />
                 </div>
              </div>
           </div>

           {/* Section 2: GPA Auto-Display */}
           <div className="grid grid-cols-3 gap-4">
              <div className="p-6 bg-primary/5 rounded-[2.5rem] border border-primary/10 text-center">
                 <p className="text-[9px] font-black text-primary uppercase mb-2">المعدل الفصلي</p>
                 <p className="text-3xl font-black text-primary">{formData.semester_gpa?.toFixed(2)}</p>
              </div>
              <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-[2.5rem] border dark:border-gray-800 text-center">
                 <p className="text-[9px] font-black text-gray-400 uppercase mb-2">إجمالي الساعات</p>
                 <p className="text-3xl font-black text-gray-800 dark:text-white">{formData.total_credits}</p>
              </div>
              <div className={`p-6 rounded-[2.5rem] border text-center ${formData.failed_subjects_count && formData.failed_subjects_count > 0 ? 'bg-red-50 border-red-100 text-red-500' : 'bg-emerald-50 border-emerald-100 text-emerald-500'}`}>
                 <p className="text-[9px] font-black uppercase mb-2">المواد المحمولة</p>
                 <p className="text-3xl font-black">{formData.failed_subjects_count || 0}</p>
              </div>
           </div>

           {/* Section 3: Subject Entry */}
           <div className="space-y-4">
              <div className="flex justify-between items-center mr-4">
                 <h3 className="font-black text-sm dark:text-white">المقررات والدرجات</h3>
                 <span className="text-[10px] text-gray-400 font-bold uppercase">Course Inventory</span>
              </div>
              
              <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-[2.5rem] border dark:border-gray-700 flex flex-wrap gap-4 items-end shadow-inner">
                 <div className="flex-1 min-w-[150px] space-y-2">
                    <label className="text-[9px] font-black text-gray-400 mr-2">اسم المادة</label>
                    <input 
                       type="text" 
                       className="w-full px-4 py-3 bg-white dark:bg-gray-900 rounded-2xl text-xs font-black outline-none border border-transparent focus:border-primary transition-all"
                       value={newSubject.course_name}
                       onChange={e => setNewSubject({...newSubject, course_name: e.target.value})}
                       placeholder="مثال: علم الحاسوب"
                    />
                 </div>
                 <div className="w-24 space-y-2">
                    <label className="text-[9px] font-black text-gray-400 mr-2">الرمز</label>
                    <input 
                       type="text" 
                       className="w-full px-4 py-3 bg-white dark:bg-gray-900 rounded-2xl text-xs font-black outline-none border border-transparent focus:border-primary"
                       value={newSubject.course_code}
                       onChange={e => setNewSubject({...newSubject, course_code: e.target.value.toUpperCase()})}
                       placeholder="CS101"
                    />
                 </div>
                 <div className="w-20 space-y-2">
                    <label className="text-[9px] font-black text-gray-400 mr-2">ساعات</label>
                    <select 
                       className="w-full px-4 py-3 bg-white dark:bg-gray-900 rounded-2xl text-xs font-black outline-none border border-transparent focus:border-primary"
                       value={newSubject.credit_hours}
                       onChange={e => setNewSubject({...newSubject, credit_hours: parseInt(e.target.value)})}
                    >
                       {[1,2,3,4,5].map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                 </div>
                 <div className="w-20 space-y-2">
                    <label className="text-[9px] font-black text-gray-400 mr-2">الدرجة</label>
                    <select 
                       className="w-full px-4 py-3 bg-white dark:bg-gray-900 rounded-2xl text-xs font-black outline-none border border-transparent focus:border-primary"
                       value={newSubject.grade}
                       onChange={e => setNewSubject({...newSubject, grade: e.target.value})}
                    >
                       {Object.keys(gradePoints).map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                 </div>
                 <button 
                   onClick={addSubject}
                   className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-all"
                 >
                    <Plus className="w-6 h-6" />
                 </button>
              </div>

              {/* Subject List */}
              <div className="space-y-3">
                 {formData.subjects?.map((sub, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 group hover:border-primary/20 transition-all">
                       <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${sub.grade === 'F' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                             {sub.grade}
                          </div>
                          <div>
                             <p className="text-xs font-black dark:text-white leading-tight">{sub.course_name}</p>
                             <div className="flex items-center gap-2 mt-1">
                                <span className="text-[9px] text-gray-400 font-mono uppercase">{sub.course_code}</span>
                                <span className="w-1 h-1 bg-gray-200 rounded-full" />
                                <span className="text-[9px] text-primary font-bold">{sub.credit_hours} ساعات</span>
                             </div>
                          </div>
                       </div>
                       <button onClick={() => removeSubject(idx)} className="p-2 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
                          <Trash2 className="w-4 h-4" />
                       </button>
                    </div>
                 ))}
                 {(!formData.subjects || formData.subjects.length === 0) && (
                    <div className="py-12 text-center border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-3xl">
                       <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-10" />
                       <p className="text-xs font-black text-gray-400">لا توجد مقررات مضافة بعد</p>
                    </div>
                 )}
              </div>
           </div>
        </div>

        {/* Footer */}
        <div className="p-8 bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-800 flex justify-between items-center">
           <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                 <span className="text-[9px] font-black text-gray-400">البيانات النهائية</span>
                 <span className="text-sm font-black text-primary">GPA: {formData.semester_gpa?.toFixed(2)}</span>
              </div>
           </div>
           <button 
             onClick={handleSave}
             className="px-10 py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 flex items-center gap-3 hover:brightness-110 active:scale-95 transition-all"
           >
              <Save className="w-5 h-5" /> حفظ البيانات
           </button>
        </div>
      </div>
    </div>
  );
};

export default StudentEditorModal;
