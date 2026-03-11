import React from 'react';
import { GraduationCap, ArrowLeft } from 'lucide-react';

export interface UniSelection {
  universityId: string;
  collegeId: string;
  departmentId: string;
  semesterId: string;
  batchId: string;
}

interface PathSelectorProps {
  universities: any[];
  selection: UniSelection;
  setSelection: (selection: UniSelection) => void;
  isGlobalAdmin: boolean;
  userData: any;
  setIsPathSelected: (selected: boolean) => void;
  setAdminMode: (mode: any) => void;
}

const PathSelector: React.FC<PathSelectorProps> = ({
  universities,
  selection,
  setSelection,
  isGlobalAdmin,
  userData,
  setIsPathSelected,
  setAdminMode,
}) => {
  const currentUni = universities.find(u => u.university_id === selection.universityId);
  const colleges = currentUni?.colleges ? Object.values(currentUni.colleges) : [];
  const currentCol = colleges.find((c: any) => c.college_id === selection.collegeId);
  const departments = (currentCol as any)?.department ? Object.values((currentCol as any).department) : [];
  
  // Departments filtering based on user permissions
  const filteredDepartments = (isGlobalAdmin || userData?.admin_role === 'dean' || userData?.admin_role === 'vice_dean') 
      ? departments 
      : departments.filter((d: any) => d.department_id === userData?.university_data?.department_id);
  
  const currentDept = filteredDepartments.find((d: any) => d.department_id === selection.departmentId);
  const batches = (currentDept as any)?.batches ? Object.values((currentDept as any).batches) : [];
  const semesters = (currentDept as any)?.semesters ? Object.values((currentDept as any).semesters) : [1,2,3,4,5,6,7,8,9,10,11,12].map(i => ({id: i.toString(), name: `سمستر ${i}`}));

  return (
    <div className="space-y-6 animate-fade-in p-4 text-right">
      <div className="bg-primary/5 p-8 rounded-[3rem] border border-primary/10 text-right relative overflow-hidden">
        <GraduationCap className="absolute -left-4 -bottom-4 w-32 h-32 opacity-5 rotate-12 text-primary" />
        <h2 className="text-2xl font-black text-primary mb-2 relative z-10">إدارة المسار الأكاديمي</h2>
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] relative z-10">University Management System</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-2 text-right">
          <label className="text-[10px] font-black text-gray-400 mr-4">المؤسسة / الجامعة</label>
          <select 
            value={selection.universityId} 
            onChange={(e) => setSelection({...selection, universityId: e.target.value, collegeId: '', departmentId: '', batchId: ''})} 
            className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary appearance-none shadow-sm transition-all text-right text-gray-800 dark:text-white"
          >
            <option value="">اختر الجامعة...</option>
            {universities.map(u => <option key={u.university_id} value={u.university_id}>{u.university_name}</option>)}
          </select>
        </div>

        <div className={`space-y-2 text-right transition-all ${!selection.universityId && 'opacity-30 pointer-events-none'}`}>
          <label className="text-[10px] font-black text-gray-400 mr-4">الكلية</label>
          <select 
            value={selection.collegeId} 
            onChange={(e) => setSelection({...selection, collegeId: e.target.value, departmentId: '', batchId: ''})} 
            className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary appearance-none shadow-sm transition-all text-right text-gray-800 dark:text-white"
          >
            <option value="">اختر الكلية...</option>
            {colleges.map((c: any) => <option key={c.college_id} value={c.college_id}>{c.name_college}</option>)}
          </select>
        </div>

        <div className={`space-y-2 text-right transition-all ${!selection.collegeId && 'opacity-30 pointer-events-none'}`}>
          <label className="text-[10px] font-black text-gray-400 mr-4">القسم الأكاديمي</label>
          <select 
            value={selection.departmentId} 
            onChange={(e) => setSelection({...selection, departmentId: e.target.value, batchId: ''})} 
            className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary appearance-none shadow-sm transition-all text-right text-gray-800 dark:text-white"
          >
            <option value="">اختر التخصص...</option>
            {filteredDepartments.map((d: any) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
           <div className={`space-y-2 text-right transition-all ${!selection.departmentId && 'opacity-30 pointer-events-none'}`}>
              <label className="text-[10px] font-black text-gray-400 mr-4">الدفعة</label>
              <select 
                value={selection.batchId} 
                onChange={(e) => setSelection({...selection, batchId: e.target.value})} 
                className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary transition-all text-right text-gray-800 dark:text-white"
              >
                <option value="">الدفعة...</option>
                {batches.length > 0 ? batches.map((b: any) => <option key={b.batch_id || b.id} value={b.batch_id || b.id}>{b.batch_name || b.name}</option>) : [1,2,3,4,5,6].map(i => <option key={i} value={i.toString()}>{i}</option>)}
              </select>
            </div>
            <div className={`space-y-2 text-right transition-all ${!selection.departmentId && 'opacity-30 pointer-events-none'}`}>
              <label className="text-[10px] font-black text-gray-400 mr-4">السمستر</label>
              <select 
                value={selection.semesterId} 
                onChange={(e) => setSelection({...selection, semesterId: e.target.value})} 
                className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary transition-all text-right text-gray-800 dark:text-white"
              >
                <option value="">السمستر...</option>
                {semesters.map((s: any) => <option key={s.semester_id || s.id} value={s.semester_id || s.id}>{s.semester_name || s.name}</option>)}
              </select>
            </div>
        </div>
      </div>

      <button 
        disabled={!selection.semesterId || !selection.batchId}
        onClick={() => { 
          localStorage.setItem('uni_selection', JSON.stringify(selection));
          setIsPathSelected(true); 
          setAdminMode('selection'); 
        }}
        className="w-full py-6 bg-primary text-white rounded-[2rem] font-black shadow-2xl shadow-primary/30 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
      >
        <span>دخول المنظومة</span>
        <ArrowLeft className="w-6 h-6 rotate-180" />
      </button>
    </div>
  );
};

export default PathSelector;
