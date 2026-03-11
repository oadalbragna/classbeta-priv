import React, { useState, useEffect } from 'react';
import { 
  Laptop, Zap, Folder, ChevronRight, Plus, Trash2, Loader2, BookOpen
} from 'lucide-react';
import { ref, onValue, push, remove } from 'firebase/database';
import { db } from '../../../../firebase';
import SubjectContentEditor from './SubjectContentEditor';

interface LearnerViewProps {
  onBack: () => void;
}

const LearnerView: React.FC<LearnerViewProps> = ({ onBack }) => {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [selectedTrack, setSelectedTrack] = useState<any>(null);
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [contentPath, setContentPath] = useState<string>('');

  useEffect(() => {
    if (selectedCategory) return;
    setLoading(true);
    const catRef = ref(db, 'edu/learner/hub');
    const unsub = onValue(catRef, (snap) => {
      if (snap.exists()) {
        setItems(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, label: v.label, type: 'category', data: v })));
      } else setItems([]);
      setLoading(false);
    });
    return () => unsub();
  }, [selectedCategory]);

  const fetchTracks = (catId: string) => {
    setLoading(true);
    onValue(ref(db, `edu/learner/hub/${catId}/tracks`), (snap) => {
      if (snap.exists()) {
        setItems(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, label: v.title, type: 'track', data: v })));
      } else setItems([]);
      setLoading(false);
    }, { onlyOnce: true });
  };

  const fetchSubjects = (path: string) => {
    setLoading(true);
    onValue(ref(db, path), (snap) => {
      if (snap.exists()) {
        setItems(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, label: v.name, subLabel: v.code, type: 'subject', data: { ...v, id: k } })));
      } else setItems([]);
      setLoading(false);
    }, { onlyOnce: true });
  };

  const handleSelect = (item: any) => {
    if (item.type === 'category') {
      setSelectedCategory(item);
      fetchTracks(item.id);
    } else if (item.type === 'track') {
      setSelectedTrack(item);
      const path = `edu/learner/hub/${selectedCategory.id}/${item.id}/subjects`;
      setContentPath(path);
      fetchSubjects(path);
    } else if (item.type === 'subject') {
      setSelectedSubject(item.data);
    }
  };

  const goBack = () => {
    if (selectedSubject) setSelectedSubject(null);
    else if (selectedTrack) { setSelectedTrack(null); fetchTracks(selectedCategory.id); }
    else if (selectedCategory) setSelectedCategory(null);
  };

  if (selectedSubject) {
    return (
      <div className="animate-fade-in">
        <button onClick={goBack} className="mb-4 flex items-center gap-2 text-[10px] font-black text-primary uppercase"><ChevronRight className="w-4 h-4" /> العودة للمواد</button>
        <SubjectContentEditor subject={selectedSubject} contentPath={`${contentPath}/${selectedSubject.id}`} mode="learner" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {selectedCategory && (
        <button onClick={goBack} className="flex items-center gap-2 text-[10px] font-black text-primary uppercase"><ChevronRight className="w-4 h-4" /> العودة</button>
      )}

      <div className="grid grid-cols-1 gap-3">
        {loading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
          items.map(item => (
            <div key={item.id} onClick={() => handleSelect(item)} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors flex items-center justify-center">
                  {item.type === 'category' ? <Folder className="w-5 h-5" /> : item.type === 'track' ? <Zap className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
                </div>
                <div className="text-right">
                  <h4 className="font-bold text-sm text-gray-800 dark:text-white">{item.label}</h4>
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

export default LearnerView;
