import React, { useState, useEffect} from 'react';
import { 
  Search, Filter, MoreVertical, Edit3, Trash2, Eye, 
  AlertTriangle, CheckCircle, ChevronRight, UserPlus, 
  ArrowUpDown, Download, Mail, ShieldAlert, ArrowLeftRight, CheckSquare, Square
} from 'lucide-react';
import { StudentResult, ARMSFilter } from '../../../types/ARMS';

interface StudentListProps {
  students: StudentResult[];
  filter: ARMSFilter;
  onFilterChange: (filter: ARMSFilter) => void;
  onEdit: (student: StudentResult) => void;
  onDelete: (id: string) => void;
  onView: (student: StudentResult) => void;
  selectedStudents?: StudentResult[];
  onToggleSelection?: (student: StudentResult) => void;
  onSelectAll?: (filtered: StudentResult[]) => void;
}

const StudentList: React.FC<StudentListProps> = ({ 
  students, filter, onFilterChange, onEdit, onDelete, onView, selectedStudents = [], onToggleSelection, onSelectAll 
}) => {
  const [sortBy, setSortBy] = useState<{ key: keyof StudentResult, dir: 'asc' | 'desc' }>({ key: 'cumulative_gpa', dir: 'desc' });
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.student_name.toLowerCase().includes(filter.search_query.toLowerCase()) || 
                         s.student_id.includes(filter.search_query);
    const matchesStatus = filter.status === 'all' || s.status === filter.status;
    const matchesSpecialization = !filter.specialization || s.specialization === filter.specialization;
    const matchesGpaMax = filter.gpa_max ? s.cumulative_gpa <= filter.gpa_max : true;
    const matchesFailed = filter.failed_subjects_min ? s.failed_subjects_count >= filter.failed_subjects_min : true;
    
    return matchesSearch && matchesStatus && matchesGpaMax && matchesFailed && matchesSpecialization;
  }).sort((a, b) => {
    const valA = a[sortBy.key] as number;
    const valB = b[sortBy.key] as number;
    return sortBy.dir === 'asc' ? valA - valB : valB - valA;
  });

  const isAllSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedStudents.find(sel => sel.id === s.id));

  const getStatusArabic = (status: string) => {
    const translations: any = {
      active: 'طالب نشط',
      honor_list: 'قائمة المتفوقين',
      warning_1: 'إنذار أول',
      warning_2: 'إنذار ثاني',
      dismissal_candidate: 'مرشح للفصل',
      dismissed: 'مفصول',
      suspended: 'موقوف',
      withdrawn: 'منسحب'
    };
    return translations[status] || status.replace('_', ' ');
  };

  const getStatusBadge = (status: string) => {
    const styles: any = {
      active: 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800',
      honor_list: 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:border-amber-800',
      warning_1: 'bg-orange-50 text-orange-600 border-orange-100 dark:bg-orange-900/20 dark:border-orange-800',
      warning_2: 'bg-red-50 text-red-600 border-red-100 dark:bg-red-900/20 dark:border-red-800',
      dismissal_candidate: 'bg-gray-900 text-white border-gray-800'
    };
    return styles[status] || 'bg-gray-50 text-gray-400';
  };

  return (
    <div className="space-y-6 animate-fade-in px-1 md:px-4">
      {/* Dynamic Header & Controls */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-[2.5rem] border shadow-sm">
        <div className="relative w-full md:w-96 group">
           <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
           <input 
             ref={searchInputRef}
             type="text" 
             placeholder="بحث بالاسم أو الرقم الجامعي (اضغط / للبحث)..." 
             className="w-full pr-12 pl-4 py-4 bg-gray-50 dark:bg-gray-950 rounded-3xl text-xs font-black outline-none border-2 border-transparent focus:border-primary/30 transition-all shadow-inner"
             value={filter.search_query}
             onChange={e => onFilterChange({...filter, search_query: e.target.value})}
           />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
           <select 
             className="flex-1 md:flex-none bg-gray-50 dark:bg-gray-950 px-6 py-4 rounded-3xl text-[10px] font-black outline-none border-2 border-transparent focus:border-primary/30 shadow-sm"
             value={filter.status}
             onChange={e => onFilterChange({...filter, status: e.target.value as any})}
           >
             <option value="all">جميع الحالات</option>
             <option value="honor_list">قائمة المتفوقين</option>
             <option value="active">طلاب ناجحون</option>
             <option value="warning_1">إنذار أول</option>
             <option value="warning_2">إنذار ثاني</option>
           </select>
        </div>
      </div>

      {/* Desktop Table - Hidden on small screens */}
      <div className="hidden lg:block bg-white dark:bg-gray-900 rounded-[3.5rem] border shadow-sm overflow-hidden">
        <table className="w-full text-right text-xs">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-950 text-gray-400 font-black uppercase tracking-widest border-b dark:border-gray-800">
              <th className="px-8 py-6 w-12">
                 <button onClick={() => onSelectAll?.(filteredStudents)} className={`transition-all ${isAllSelected ? 'text-primary' : 'text-gray-300'}`}>
                    {isAllSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                 </button>
              </th>
              <th className="px-8 py-6">الطالب</th>
              <th className="px-8 py-6">المعدل</th>
              <th className="px-8 py-6">الساعات</th>
              <th className="px-8 py-6">الحالة</th>
              <th className="px-8 py-6 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-gray-800">
            {filteredStudents.map(student => {
               const isSelected = selectedStudents.find(s => s.id === student.id);
               return (
                  <tr key={student.id} className={`hover:bg-gray-50/50 dark:hover:bg-gray-950 transition-all group ${isSelected ? 'bg-primary/5' : ''}`}>
                    <td className="px-8 py-5">
                       <button onClick={() => onToggleSelection?.(student)} className={`transition-all ${isSelected ? 'text-primary scale-125' : 'text-gray-200'}`}>
                          {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                       </button>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-[1.2rem] bg-primary/5 flex items-center justify-center text-primary text-sm font-black shadow-inner border border-primary/5">
                          {student.student_name[0]}
                        </div>
                        <div>
                          <p className="font-black text-gray-800 dark:text-white mb-0.5">{student.student_name}</p>
                          <p className="text-[9px] text-gray-400 font-mono tracking-tighter uppercase">{student.student_id}</p>
                          {student.specialization && (
                             <p className="text-[8px] font-black text-primary/60 uppercase tracking-tighter mt-0.5">{student.specialization}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                       <div className="inline-flex flex-col items-center">
                          <span className={`text-sm font-black ${student.cumulative_gpa < 2 ? 'text-red-500' : 'text-emerald-500'}`}>{student.cumulative_gpa.toFixed(2)}</span>
                          <span className="text-[8px] font-black text-gray-400 uppercase">T-GPA</span>
                       </div>
                    </td>
                    <td className="px-8 py-5">
                       <span className="font-black text-gray-500">{student.total_credits} س</span>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`px-4 py-2 rounded-2xl border text-[9px] font-black uppercase tracking-tighter ${getStatusBadge(student.status)}`}>
                        {getStatusArabic(student.status)}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                        <button onClick={() => onView(student)} className="p-3 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-2xl transition-all"><Eye className="w-4 h-4" /></button>
                        <button onClick={() => onEdit(student)} className="p-3 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-2xl transition-all"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => onDelete(student.id)} className="p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
               );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View - Visible only on small screens */}
      <div className="lg:hidden grid grid-cols-1 gap-4">
         {filteredStudents.map(student => (
            <div key={student.id} className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-sm relative overflow-hidden active:scale-[0.98] transition-all">
               <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3 text-right">
                     <div className="w-12 h-12 bg-gray-50 dark:bg-gray-950 rounded-2xl flex items-center justify-center text-primary font-black shadow-inner">
                        {student.student_name[0]}
                     </div>
                     <div>
                        <h4 className="font-black text-sm text-gray-800 dark:text-white leading-tight">{student.student_name}</h4>
                        <p className="text-[9px] text-gray-400 font-mono mt-1">{student.student_id}</p>
                        {student.specialization && (
                           <p className="text-[8px] font-black text-primary/60 uppercase mt-1 tracking-tighter">{student.specialization}</p>
                        )}
                     </div>
                  </div>
                  <button onClick={() => onToggleSelection?.(student)} className="p-2 text-primary">
                     {selectedStudents.find(s => s.id === student.id) ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
                  </button>
               </div>
               
               <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center">
                     <p className="text-[8px] font-black text-gray-400 uppercase mb-1">المعدل</p>
                     <p className={`text-xs font-black ${student.cumulative_gpa < 2 ? 'text-red-500' : 'text-emerald-500'}`}>{student.cumulative_gpa.toFixed(2)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center">
                     <p className="text-[8px] font-black text-gray-400 uppercase mb-1">الساعات</p>
                     <p className="text-xs font-black text-gray-800 dark:text-white">{student.total_credits}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center">
                     <p className="text-[8px] font-black text-gray-400 uppercase mb-1">المواد</p>
                     <p className="text-xs font-black text-gray-800 dark:text-white">{student.subjects?.length || 0}</p>
                  </div>
               </div>

               <div className="flex justify-between items-center pt-4 border-t dark:border-gray-800">
                  <span className={`px-4 py-2 rounded-2xl border text-[8px] font-black uppercase ${getStatusBadge(student.status)}`}>
                     {getStatusArabic(student.status)}
                  </span>
                  <div className="flex gap-1">
                     <button onClick={() => onView(student)} className="p-3 text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-2xl"><Eye className="w-4 h-4" /></button>
                     <button onClick={() => onEdit(student)} className="p-3 text-amber-500 bg-amber-50 dark:bg-amber-900/20 rounded-2xl"><Edit3 className="w-4 h-4" /></button>
                  </div>
               </div>
            </div>
         ))}
      </div>
      
      {filteredStudents.length === 0 && (
        <div className="py-24 text-center opacity-20 bg-white dark:bg-gray-900 rounded-[3.5rem] border border-dashed">
           <Search className="w-16 h-16 mx-auto mb-4" />
           <p className="font-black">لا توجد سجلات تطابق البحث حالياً</p>
        </div>
      )}
    </div>
  );
};

export default StudentList;
