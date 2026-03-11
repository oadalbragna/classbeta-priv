import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowLeft, Check, X, Clock, Loader2, Save, Building2, Layers, Search } from 'lucide-react';
import { ref, onValue, update, get, serverTimestamp } from 'firebase/database';
import { db } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivateSchoolAttendancePageProps {
  onBack: () => void;
  userData: any;
}

const PrivateSchoolAttendancePage: React.FC<PrivateSchoolAttendancePageProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [schoolInfo, setSchoolSchoolInfo] = useState<any>(null);

  const schoolId = userData?.private_school_data?.school_id || userData?.tetcher?.private_school_data?.school_id;

  useEffect(() => {
    if (!schoolId) return;
    const schRef = ref(db, `edu/priv_sch/list/${schoolId}`);
    onValue(schRef, (snap) => setSchoolSchoolInfo(snap.val()));
  }, [schoolId]);

  useEffect(() => {
    if (!schoolId || !selectedGrade) return;
    
    setLoading(true);
    const studentsRef = ref(db, `edu/priv_sch/data/${schoolId}/students`);
    onValue(studentsRef, (snapshot) => {
        if (snapshot.exists()) {
            const list = Object.values(snapshot.val()).filter((s: any) => s.grade_id === selectedGrade);
            setStudents(list);
            
            // Default everyone to present if not set
            const initial: any = {};
            list.forEach((s: any) => initial[s.uid] = 'present');
            setAttendance(initial);
        } else {
            setStudents([]);
        }
        setLoading(false);
    });
  }, [schoolId, selectedGrade]);

  const handleSave = async () => {
    if (!schoolId || !selectedGrade) return;
    setSaving(true);
    
    const today = new Date().toISOString().split('T')[0];
    const updates: any = {};
    
    Object.entries(attendance).forEach(([uid, status]) => {
        updates[`edu/priv_sch/data/${schoolId}/attendance/${today}/${selectedGrade}/${uid}`] = {
            status,
            recorded_by: userData.user_id,
            timestamp: Date.now()
        };

        // Award points for attendance
        if (status === 'present') {
            const rewardId = `rew_${Date.now()}_${uid}`;
            updates[`edu/priv_sch/data/${schoolId}/rewards/${uid}/${rewardId}`] = {
                points: 5,
                reason: `حضور يوم ${today}`,
                timestamp: Date.now()
            };
            // Increment total points in profile (optional but good for speed)
            get(ref(db, `sys/users/profiles/${uid}/points_balance`)).then(snap => {
                const current = snap.val() || 0;
                update(ref(db, `sys/users/profiles/${uid}`), { points_balance: current + 5 });
            });
        }
    });

    try {
        await update(ref(db), updates);
        alert('تم حفظ كشف الحضور بنجاح');
        onBack();
    } catch (e) {
        alert('حدث خطأ أثناء الحفظ');
    } finally {
        setSaving(false);
    }
  };

  const stages = schoolInfo?.stages ? Object.values(schoolInfo.stages) : [];

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-24 flex flex-col" dir={dir}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 pt-8 sticky top-0 z-40 shadow-sm border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
         <button onClick={onBack} className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 transition-colors">
            {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-500" /> : <ArrowLeft className="w-5 h-5 text-gray-500" />}
         </button>
         <div className="text-right">
            <h1 className="text-lg font-black text-gray-800 dark:text-white">رصد الحضور والغياب</h1>
            <p className="text-[10px] text-primary font-black uppercase tracking-widest">Attendance Sheet</p>
         </div>
         <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Check className="w-6 h-6" />
         </div>
      </div>

      <div className="p-4 space-y-4">
         {/* Filters */}
         <div className="grid grid-cols-2 gap-3">
            <select 
                value={selectedStage} 
                onChange={e => { setSelectedStage(e.target.value); setSelectedGrade(''); }}
                className="p-4 bg-white dark:bg-gray-800 rounded-2xl text-right text-xs font-black shadow-sm outline-none border border-transparent focus:border-primary/30 dark:text-white"
            >
                <option value="">اختر المرحلة</option>
                {stages.map((s: any) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <select 
                value={selectedGrade} 
                onChange={e => setSelectedGrade(e.target.value)}
                disabled={!selectedStage}
                className="p-4 bg-white dark:bg-gray-800 rounded-2xl text-right text-xs font-black shadow-sm outline-none border border-transparent focus:border-primary/30 dark:text-white disabled:opacity-50"
            >
                <option value="">اختر الصف</option>
                {(() => {
                    const stage = stages.find((s: any) => s.id === selectedStage) as any;
                    return stage?.grades ? Object.values(stage.grades).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>) : null;
                })()}
            </select>
         </div>

         {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
         ) : students.length > 0 ? (
            <div className="space-y-2">
               {students.map(student => (
                  <div key={student.uid} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between">
                     <div className="flex gap-1">
                        {[
                           { id: 'present', icon: <Check className="w-4 h-4" />, color: 'bg-green-500' },
                           { id: 'absent', icon: <X className="w-4 h-4" />, color: 'bg-red-500' },
                           { id: 'late', icon: <Clock className="w-4 h-4" />, color: 'bg-orange-500' }
                        ].map(btn => (
                           <button 
                             key={btn.id}
                             onClick={() => setAttendance({...attendance, [student.uid]: btn.id as any})}
                             className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${attendance[student.uid] === btn.id ? `${btn.color} text-white shadow-lg scale-110` : 'bg-gray-50 dark:bg-gray-900 text-gray-300'}`}
                           >
                              {btn.icon}
                           </button>
                        ))}
                     </div>
                     <div className="text-right">
                        <h4 className="text-xs font-black text-gray-800 dark:text-white">{student.name}</h4>
                        <p className="text-[9px] text-gray-400 font-bold">{student.academic_id}</p>
                     </div>
                  </div>
               ))}
               
               <button 
                 onClick={handleSave}
                 disabled={saving}
                 className="w-full mt-6 py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70"
               >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  <span>حفظ كشف اليوم</span>
               </button>
            </div>
         ) : selectedGrade && (
            <div className="py-20 text-center opacity-40">
               <Layers className="w-12 h-12 mx-auto mb-4" />
               <p className="font-black text-sm">لا يوجد طلاب في هذا الصف</p>
            </div>
         )}
      </div>
    </div>
  );
};

export default PrivateSchoolAttendancePage;
