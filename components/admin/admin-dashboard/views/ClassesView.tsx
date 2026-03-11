import React, { useState, useEffect } from 'react';
import { Layers, Search, Edit3, Trash2, Eye, EyeOff, Loader2, Plus, School } from 'lucide-react';
import { db, ref, onValue, update } from '../../../../firebase';

interface ClassesViewProps {
  onNavigate: (page: string) => void;
}

const ClassesView: React.FC<ClassesViewProps> = ({ onNavigate }) => {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const levelsRef = ref(db, 'edu/sch/levels');
    const unsubscribe = onValue(levelsRef, (snap: any) => {
      if (snap.exists()) {
        const data = snap.val();
        const list = Object.entries(data).map(([id, val]: [string, any]) => ({
          num_hub: id,
          ...val
        }));
        setClasses(list);
      } else {
        setClasses([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredClasses = classes.filter(c => 
    c.nm_ar?.includes(searchQuery) || c.num_hub?.toString().includes(searchQuery)
  );

  return (
    <div className="space-y-4 animate-fade-in">
       <div className="flex gap-2">
          <div className="flex-1 relative">
             <input 
               type="text" 
               placeholder="بحث عن فصل..." 
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
               className="w-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3 rounded-xl pl-10 text-right text-xs font-bold outline-none focus:border-primary shadow-sm dark:text-white" 
             />
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
          </div>
          <button 
            onClick={() => onNavigate('classroom-management')}
            className="bg-primary text-white p-3 rounded-xl shadow-lg active:scale-95 transition-all"
          >
            <Plus className="w-5 h-5" />
          </button>
       </div>

       {loading ? (
         <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
       ) : (
         <div className="grid grid-cols-1 gap-3">
            {filteredClasses.map(item => (
               <div key={item.num_hub} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group">
                  <div className="flex gap-2">
                     <button className="p-2 text-blue-300 hover:text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <Edit3 className="w-4 h-4" />
                     </button>
                  </div>
                  
                  <div className="text-right flex-1 px-3">
                     <div className="flex items-center justify-end gap-2">
                        <h4 className="font-black text-gray-800 dark:text-white text-sm">{item.nm_ar}</h4>
                        <span className="text-[9px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded font-mono text-gray-500">{item.num_hub}</span>
                     </div>
                     <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold">{item.nm_en}</p>
                  </div>

                  <div className="w-10 h-10 bg-gray-50 dark:bg-gray-700 rounded-xl flex items-center justify-center text-primary border border-gray-100 dark:border-gray-600">
                    <School className="w-5 h-5" />
                  </div>
               </div>
            ))}
            {filteredClasses.length === 0 && (
              <div className="text-center py-10 text-gray-400 text-xs font-bold">لا توجد فصول دراسية</div>
            )}
         </div>
       )}
    </div>
  );
};

export default ClassesView;
