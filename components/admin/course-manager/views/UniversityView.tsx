import React, { useState, useEffect } from 'react';
import { 
  Building2, School, Folder, GraduationCap, ChevronRight, Plus, Trash2, UserCog, Loader2, X, Search, Calendar, Users
} from 'lucide-react';
import { ref, onValue, push, remove, update, serverTimestamp } from 'firebase/database';
import { db } from '../../../../firebase';
import SubjectContentEditor from './SubjectContentEditor';

interface UniversityViewProps {
  onBack: () => void;
  allTeachers: any[];
}

const UniversityView: React.FC<UniversityViewProps> = ({ onBack, allTeachers }) => {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  
  // Navigation State
  const [selectedUni, setSelectedUni] = useState<any>(null);
  const [selectedCollege, setSelectedCollege] = useState<any>(null);
  const [selectedDept, setSelectedDept] = useState<any>(null);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);
  const [selectedSemester, setSelectedSemester] = useState<any>(null);
  const [selectedSubject, setSelectedSubject] = useState<any>(null);

  // Content Path
  const [contentPath, setContentPath] = useState<string>('');

  // 1. Fetch Universities initially
  useEffect(() => {
    if (selectedUni) return;
    setLoading(true);
    const uniRef = ref(db, 'edu/univ/universities_list');
    const unsub = onValue(uniRef, (snap) => {
      if (snap.exists()) {
        setItems(Object.values(snap.val()).map((u: any) => ({
          id: u.university_id,
          label: u.university_name,
          data: u,
          type: 'uni'
        })));
      } else setItems([]);
      setLoading(false);
    });
    return () => unsub();
  }, [selectedUni]);

  const loadHierarchy = (data: any, type: string) => {
    let list: any[] = [];
    if (type === 'college') {
      list = Object.values(data.colleges || {}).map((c: any) => ({ id: c.college_id, label: c.name_college, data: c, type: 'college' }));
    } else if (type === 'department') {
      list = Object.values(data.department || {}).map((d: any) => ({ id: d.department_id, label: d.department_name, data: d, type: 'department' }));
    } else if (type === 'batch') {
      list = Object.values(data.batches || {}).map((b: any) => ({ id: b.batch_id, label: b.batch_name, data: b, type: 'batch' }));
    } else if (type === 'semester') {
      list = Array.from({length: 10}, (_, i) => ({ id: (i + 1).toString(), label: `السمستر ${i + 1}`, type: 'semester' }));
    }
    setItems(list);
  };

  const fetchSubjects = (path: string) => {
    setLoading(true);
    onValue(ref(db, path), (snap) => {
      if (snap.exists()) {
        setItems(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, label: v.name, subLabel: v.code, data: { ...v, id: k }, type: 'subject' })));
      } else setItems([]);
      setLoading(false);
    }, { onlyOnce: true });
  };

  const handleSelect = (item: any) => {
    if (item.type === 'uni') {
      setSelectedUni(item);
      loadHierarchy(item.data, 'college');
    } else if (item.type === 'college') {
      setSelectedCollege(item);
      loadHierarchy(item.data, 'department');
    } else if (item.type === 'department') {
      setSelectedDept(item);
      loadHierarchy(item.data, 'batch');
    } else if (item.type === 'batch') {
      setSelectedBatch(item);
      loadHierarchy(null, 'semester');
    } else if (item.type === 'semester') {
      setSelectedSemester(item);
      const hubId = `${selectedUni.id}_${selectedCollege.id}_${selectedDept.id}_${selectedBatch.id}_${item.id}`;
      const path = `edu/univ/subjects/${hubId}`;
      setContentPath(path);
      fetchSubjects(path);
    } else if (item.type === 'subject') {
      setSelectedSubject(item.data);
    }
  };

  const goBack = () => {
    if (selectedSubject) setSelectedSubject(null);
    else if (selectedSemester) { setSelectedSemester(null); loadHierarchy(null, 'semester'); }
    else if (selectedBatch) { setSelectedBatch(null); loadHierarchy(selectedDept.data, 'batch'); }
    else if (selectedDept) { setSelectedDept(null); loadHierarchy(selectedCollege.data, 'department'); }
    else if (selectedCollege) { setSelectedCollege(null); loadHierarchy(selectedUni.data, 'college'); }
    else if (selectedUni) { setSelectedUni(null); }
  };

  if (selectedSubject) {
    return (
      <div className="animate-fade-in">
        <button onClick={goBack} className="mb-4 flex items-center gap-2 text-[10px] font-black text-primary uppercase"><ChevronRight className="w-4 h-4" /> العودة للمواد</button>
        <SubjectContentEditor subject={selectedSubject} contentPath={`${contentPath}/${selectedSubject.id}`} mode="university" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {selectedUni && (
        <button onClick={goBack} className="flex items-center gap-2 text-[10px] font-black text-primary uppercase"><ChevronRight className="w-4 h-4" /> العودة</button>
      )}
      
      <div className="grid grid-cols-1 gap-3">
        {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
          items.map(item => (
            <div key={item.id} onClick={() => handleSelect(item)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors flex items-center justify-center">
                  {item.type === 'uni' ? <Building2 className="w-5 h-5" /> : item.type === 'college' ? <School className="w-5 h-5" /> : item.type === 'batch' ? <Users className="w-5 h-5" /> : item.type === 'semester' ? <Calendar className="w-5 h-5" /> : <Folder className="w-5 h-5" />}
                </div>
                <div className="text-right">
                  <h4 className="font-bold text-sm text-gray-800 dark:text-white">{item.label}</h4>
                  {item.subLabel && <p className="text-[10px] text-gray-400">{item.subLabel}</p>}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 rotate-180" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UniversityView;
