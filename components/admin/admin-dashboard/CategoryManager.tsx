import React from 'react';
import { Layers, Plus, Trash2, Edit3, ArrowRight } from 'lucide-react';
import { ref, remove } from 'firebase/database';
import { db } from '../../../firebase';

interface CategoryManagerProps {
  categories: any[];
  onSelectCategory: (category: any) => void;
  onEditCategory: (category: any) => void;
  onAddCategory: () => void;
  onMoveCategory: (id: string, direction: 'up' | 'down') => void;
  getIcon: (name: string) => any;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  categories,
  onSelectCategory,
  onEditCategory,
  onAddCategory,
  onMoveCategory,
  getIcon
}) => {
  return (
    <div className="space-y-3 animate-fade-in">
        <div className="flex justify-between items-center px-1">
            <h3 className="font-black text-xs text-gray-800 dark:text-white">المجالات الرئيسية</h3>
            <button onClick={onAddCategory} className="bg-purple-600 text-white p-1.5 rounded-lg shadow-sm active:scale-90 transition-all flex items-center gap-1 text-[9px] font-bold">
                <Plus className="w-3 h-3" /> إضافة مجال
            </button>
        </div>
        <div className="grid grid-cols-1 gap-3">
            {categories.sort((a,b) => (a.order||0) - (b.order||0)).map((cat) => {
                const CatIcon = getIcon(cat.icon);
                return (
                    <div key={cat.id} onClick={() => onSelectCategory(cat)} className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:shadow-xl hover:border-purple-500/30 transition-all active:scale-[0.98]">
                        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all">
                            <div className="flex gap-1">
                                <button onClick={(e) => { e.stopPropagation(); if(confirm('حذف؟')) remove(ref(db, `edu/learner/hub/${cat.id}`)); }} className="p-2 text-red-400 hover:bg-red-50 rounded-2xl"><Trash2 className="w-4 h-4" /></button>
                                <button onClick={(e) => { e.stopPropagation(); onEditCategory(cat); }} className="p-2 text-blue-400 hover:bg-blue-50 rounded-2xl"><Edit3 className="w-4 h-4" /></button>
                            </div>
                            <div className="flex gap-1 justify-center border-t pt-1">
                                <button onClick={(e) => { e.stopPropagation(); onMoveCategory(cat.id, 'up'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[-90deg]" /></button>
                                <button onClick={(e) => { e.stopPropagation(); onMoveCategory(cat.id, 'down'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[90deg]" /></button>
                            </div>
                        </div>
                        <div className="text-right flex-1 px-4">
                            <h4 className="font-black text-gray-800 dark:text-white text-sm">{cat.label}</h4>
                            <p className="text-[10px] text-gray-400 font-bold mt-1 line-clamp-1">{cat.description || 'إدارة المسارات التعليمية'}</p>
                            <div className="flex justify-end mt-2">
                                <span className="text-[8px] bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full font-black">{cat.tracksCount} مسار</span>
                            </div>
                        </div>
                        <div className="w-14 h-14 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-2xl flex items-center justify-center text-purple-600 shadow-inner">
                            <CatIcon className="w-7 h-7" />
                        </div>
                    </div>
                );
            })}
        </div>
    </div>
  );
};
