
import React, { useState, useEffect } from 'react';
import { Building2, School, GraduationCap, Layers, ChevronLeft, CheckCircle2, RefreshCw, AlertTriangle, Users, CheckSquare, Square } from 'lucide-react';
import { ref, get, onValue } from 'firebase/database';
import { db } from '../../firebase';

interface UniversitySelectorProps {
  onComplete: (data: {
    university_id: string;
    college_id: string;
    department_id: string;
    semester_id?: string; // Optional in multi mode
    semester_number?: number; // Optional in multi mode
    // Multi-select arrays
    batch_ids?: string[];
    semester_numbers?: number[];
  }) => void;
  onBack: () => void;
  isMultiSelect?: boolean; // New Prop for Teachers
}

const UniversitySelector: React.FC<UniversitySelectorProps> = ({ onComplete, onBack, isMultiSelect = false }) => {
  const [step, setStep] = useState<'uni' | 'college' | 'dept' | 'batch' | 'sem'>('uni');
  const [selectedUni, setSelectedUni] = useState<string | null>(null);
  const [selectedCollege, setSelectedCollege] = useState<string | null>(null);
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  
  // Single Selection State
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
  
  // Multi Selection State
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [selectedSemesters, setSelectedSemesters] = useState<number[]>([]);

  const [universitiesData, setUniversitiesData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // New Path: univ/universities_list
    const uniRef = ref(db, 'edu/univ/universities_list');
    
    // Modern pattern: error callback included
    const unsubscribe = onValue(uniRef, (snapshot) => {
      try {
        if (snapshot.exists()) {
          setUniversitiesData(snapshot.val());
        } else {
          setUniversitiesData(null);
        }
        setError(null);
      } catch (err) {
        console.error("Parsing Error:", err);
        setError("خطأ في قراءة البيانات");
      } finally {
        setLoading(false);
      }
    }, (firebaseError) => {
      console.error("Firebase Error:", firebaseError);
      setError("تعذر الاتصال بالخادم. تحقق من الإنترنت.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const universities = universitiesData ? Object.values(universitiesData) : [];
  const currentUni = selectedUni ? universitiesData?.[selectedUni] : null;
  const colleges = currentUni?.colleges ? Object.values(currentUni.colleges) : [];
  const currentCollege = (currentUni && selectedCollege) ? currentUni.colleges?.[selectedCollege] : null;
  const departments = currentCollege?.department ? Object.values(currentCollege.department) : [];
  
  // Get Batches from the specific department
  const currentDeptData = (currentCollege && selectedDept) ? currentCollege.department?.[selectedDept] : null;
  
  // Determine batches list: use stored batches or fallback to generic
  const batches = currentDeptData?.batches 
      ? Object.values(currentDeptData.batches) 
      : Array.from({length: 50}, (_, i) => ({ batch_id: (i + 1).toString(), batch_name: `الدفعة ${i + 1}` }));

  const semesters = [
    { id: 1, name: 'السمستر الأول' },
    { id: 2, name: 'السمستر الثاني' },
    { id: 3, name: 'السمستر الثالث' },
    { id: 4, name: 'السمستر الرابع' },
    { id: 5, name: 'السمستر الخامس' },
    { id: 6, name: 'السمستر السادس' },
    { id: 7, name: 'السمستر السابع' },
    { id: 8, name: 'السمستر الثامن' },
    { id: 9, name: 'السمستر التاسع' },
    { id: 10, name: 'السمستر العاشر' },
  ];

  const toggleBatch = (batchId: string) => {
      setSelectedBatches(prev => 
          prev.includes(batchId) ? prev.filter(id => id !== batchId) : [...prev, batchId]
      );
  };

  const toggleSemester = (semId: number) => {
      setSelectedSemesters(prev => 
          prev.includes(semId) ? prev.filter(id => id !== semId) : [...prev, semId]
      );
  };

  const handleFinish = (semId?: number) => {
    if (!selectedUni || !selectedCollege || !selectedDept) return;

    if (isMultiSelect) {
        if (selectedBatches.length === 0 || selectedSemesters.length === 0) {
            alert('يرجى اختيار دفعة واحدة وسمستر واحد على الأقل');
            return;
        }
        onComplete({
            university_id: selectedUni,
            college_id: selectedCollege,
            department_id: selectedDept,
            batch_ids: selectedBatches,
            semester_numbers: selectedSemesters,
            semester_id: 'multi', // Placeholder
            semester_number: 0 // Placeholder
        });
    } else {
        if (!selectedBatch || !semId) return;
        // Structure: Uni_Col_Dept_Batch_Sem
        const finalKey = `${selectedUni}_${selectedCollege}_${selectedDept}_${selectedBatch}_${semId}`;
        
        onComplete({
            university_id: selectedUni,
            college_id: selectedCollege,
            department_id: selectedDept,
            semester_id: finalKey,
            semester_number: semId
        });
    }
  };

  const SelectionCard = ({ title, icon: Icon, onClick, active }: any) => (
    <button
      onClick={onClick}
      className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center justify-between group ${
        active ? 'border-primary bg-primary/5' : 'border-gray-100 bg-white hover:border-primary/30 shadow-sm'
      }`}
    >
      <ChevronLeft className={`w-4 h-4 transition-transform ${active ? 'text-primary' : 'text-gray-300 group-hover:translate-x-[-4px]'}`} />
      <div className="text-right flex-1 mr-4">
        <h4 className="font-black text-gray-700 text-sm">{title}</h4>
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-primary text-white' : 'bg-gray-50 text-gray-400 group-hover:bg-primary/10 group-hover:text-primary'}`}>
        <Icon className="w-5 h-5" />
      </div>
    </button>
  );

  if (loading) {
    return (
       <div className="flex flex-col items-center justify-center py-20 opacity-30">
          <RefreshCw className="w-12 h-12 animate-spin mb-4" />
          <p className="font-black">جاري تحديث هيكل الجامعات...</p>
       </div>
    );
  }

  if (error) {
    return (
       <div className="flex flex-col items-center justify-center py-20 text-center px-4">
          <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
          <p className="font-bold text-gray-600 mb-2">{error}</p>
          <button onClick={onBack} className="text-primary text-xs font-black underline">العودة</button>
       </div>
    );
  }

  return (
    <div className="w-full animate-fade-in space-y-6">
      <div className="text-center">
        <div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-3">
          <GraduationCap className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-gray-800">البيانات الأكاديمية</h2>
        <p className="text-xs text-gray-400 font-bold mt-1 uppercase tracking-widest">إكمال المسار الجامعي</p>
      </div>

      <div className="flex justify-center gap-1 mb-8">
        {['sem', 'batch', 'dept', 'college', 'uni'].map((s, i) => (
          <div 
            key={s} 
            className={`h-1.5 rounded-full transition-all duration-500 ${
              (step === s || 
               (step === 'sem' && i > 0) || 
               (step === 'batch' && i > 1) || 
               (step === 'dept' && i > 2) || 
               (step === 'college' && i > 3))
              ? 'w-8 bg-primary' : 'w-2 bg-gray-200'
            }`}
          />
        ))}
      </div>

      <div className="space-y-3 max-h-[400px] overflow-y-auto no-scrollbar pb-4 px-1">
        {step === 'uni' && (
          <>
            <p className="text-right text-[10px] font-black text-gray-400 mb-2 mr-2 uppercase">اختر الجامعة</p>
            {universities.map((uni: any) => (
              <SelectionCard 
                key={uni.university_id} 
                title={uni.university_name} 
                icon={Building2} 
                onClick={() => { setSelectedUni(uni.university_id); setStep('college'); }}
              />
            ))}
            {universities.length === 0 && <p className="text-center text-xs text-gray-400 py-4">لا توجد جامعات متاحة حالياً</p>}
          </>
        )}

        {step === 'college' && (
          <>
            <p className="text-right text-[10px] font-black text-gray-400 mb-2 mr-2 uppercase">اختر الكلية</p>
            {colleges.map((col: any) => (
              <SelectionCard 
                key={col.college_id} 
                title={col.name_college} 
                icon={School} 
                onClick={() => { setSelectedCollege(col.college_id); setStep('dept'); }}
              />
            ))}
            {colleges.length === 0 && <p className="text-center text-xs text-gray-400 py-4">لا توجد كليات مسجلة لهذه الجامعة</p>}
          </>
        )}

        {step === 'dept' && (
          <>
            <p className="text-right text-[10px] font-black text-gray-400 mb-2 mr-2 uppercase">اختر القسم / التخصص</p>
            {departments.map((dept: any) => (
              <SelectionCard 
                key={dept.department_id} 
                title={dept.department_name} 
                icon={Layers} 
                onClick={() => { setSelectedDept(dept.department_id); setStep('batch'); }}
              />
            ))}
            {departments.length === 0 && <p className="text-center text-xs text-gray-400 py-4">لا توجد أقسام مسجلة لهذه الكلية</p>}
          </>
        )}

        {step === 'batch' && (
          <>
            <p className="text-right text-[10px] font-black text-gray-400 mb-2 mr-2 uppercase">
                {isMultiSelect ? 'اختر الدفعات (يمكنك اختيار أكثر من واحدة)' : 'اختر الدفعة'}
            </p>
            {batches.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                {batches.map((batch: any) => {
                    const isSelected = isMultiSelect ? selectedBatches.includes(batch.batch_id.toString()) : false;
                    return (
                        <button
                            key={batch.batch_id}
                            onClick={() => { 
                                if (isMultiSelect) {
                                    toggleBatch(batch.batch_id.toString());
                                } else {
                                    setSelectedBatch(batch.batch_id.toString()); 
                                    setStep('sem'); 
                                }
                            }}
                            className={`bg-white border-2 p-4 rounded-2xl font-black text-gray-700 transition-all text-sm shadow-sm flex items-center justify-center gap-2 relative ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-100 hover:border-primary hover:bg-primary/5'}`}
                        >
                            {isMultiSelect && isSelected && (
                                <div className="absolute top-2 right-2 text-primary"><CheckCircle2 className="w-4 h-4" /></div>
                            )}
                            <Users className="w-4 h-4 text-gray-400" />
                            {batch.batch_name}
                        </button>
                    );
                })}
                </div>
            ) : (
                <div className="text-center py-10">
                    <p className="text-gray-400 font-bold mb-2">لا توجد دفعات مسجلة لهذا القسم</p>
                    <button onClick={onBack} className="text-primary text-xs font-black underline">العودة</button>
                </div>
            )}
            
            {/* Continue button for multi-select */}
            {isMultiSelect && (
                <button 
                    onClick={() => setStep('sem')}
                    disabled={selectedBatches.length === 0}
                    className="w-full mt-4 py-3 bg-gray-900 text-white rounded-xl font-bold text-xs disabled:opacity-50"
                >
                    تأكيد الدفعات المختارة ({selectedBatches.length})
                </button>
            )}
          </>
        )}

        {step === 'sem' && (
          <>
            <p className="text-right text-[10px] font-black text-gray-400 mb-2 mr-2 uppercase">
                {isMultiSelect ? 'اختر السمسترات (يمكنك اختيار أكثر من واحد)' : 'اختر السمستر'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {semesters.map((sem) => {
                  const isSelected = isMultiSelect ? selectedSemesters.includes(sem.id) : false;
                  return (
                    <button
                      key={sem.id}
                      onClick={() => {
                          if (isMultiSelect) {
                              toggleSemester(sem.id);
                          } else {
                              handleFinish(sem.id);
                          }
                      }}
                      className={`bg-white border-2 p-4 rounded-2xl font-black text-gray-700 transition-all text-sm shadow-sm flex items-center justify-between ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-100 hover:border-primary hover:bg-primary/5'}`}
                    >
                      <span>{sem.name}</span>
                      {isMultiSelect ? (
                          isSelected ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-gray-300" />
                      ) : null}
                    </button>
                  );
              })}
            </div>
            
            {/* Finish button for multi-select */}
            {isMultiSelect && (
                <button 
                    onClick={() => handleFinish()}
                    disabled={selectedSemesters.length === 0}
                    className="w-full mt-4 py-3 bg-primary text-white rounded-xl font-bold text-xs disabled:opacity-50 shadow-lg"
                >
                    إتمام الاختيار
                </button>
            )}
          </>
        )}
      </div>

      <div className="flex gap-3 pt-4">
        <button 
          onClick={step === 'uni' ? onBack : () => {
            if (step === 'college') setStep('uni');
            if (step === 'dept') setStep('college');
            if (step === 'batch') setStep('dept');
            if (step === 'sem') setStep('batch');
          }}
          className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black text-xs hover:bg-gray-200 transition-all"
        >
          {step === 'uni' ? 'إلغاء' : 'رجوع للسابق'}
        </button>
        {step !== 'uni' && (
           <div className="flex-[2] bg-primary/5 rounded-2xl flex items-center justify-center gap-2 border border-primary/10">
              <span className="text-[10px] font-black text-primary truncate max-w-[150px]">
                {currentUni?.university_name}
              </span>
           </div>
        )}
      </div>
    </div>
  );
};

export default UniversitySelector;
