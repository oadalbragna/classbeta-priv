import React, { useState } from 'react';
import { 
  Layers, Plus, Trash2, Edit3, ArrowRight, Video, FileText, Briefcase, 
  FileQuestion, Paperclip, UserPlus, Settings, Save, Loader2, PlayCircle, 
  ChevronLeft, Signal, BookOpen 
} from 'lucide-react';
import { ref, remove, update } from 'firebase/database';
import { db } from '../../../firebase';

interface CourseManagerProps {
  courses: any[];
  selectedCategory: any;
  selectedTrack: any;
  onSelectCourse: (course: any) => void;
  onEditCourse: (course: any) => void;
  onAddCourse: () => void;
  onMoveCourse: (id: string, direction: 'up' | 'down') => void;
}

export const CourseManager: React.FC<CourseManagerProps> = ({
  courses,
  selectedCategory,
  selectedTrack,
  onSelectCourse,
  onEditCourse,
  onAddCourse,
  onMoveCourse
}) => {
  return (
    <div className="space-y-3 animate-fade-in">
        <div className="flex justify-between items-center px-1">
            <h3 className="font-black text-xs text-gray-800 dark:text-white">كورسات {selectedTrack.title}</h3>
            <button onClick={onAddCourse} className="bg-purple-600 text-white p-1.5 rounded-lg shadow-sm active:scale-90 transition-all flex items-center gap-1 text-[9px] font-bold">
                <Plus className="w-3 h-3" /> إضافة كورس
            </button>
        </div>
        <div className="grid grid-cols-1 gap-3">
            {courses.sort((a,b) => (a.order||0) - (b.order||0)).map((course) => (
                <div key={course.id} onClick={() => onSelectCourse(course)} className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group cursor-pointer hover:shadow-xl hover:border-purple-500/30 transition-all active:scale-[0.98]">
                    <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <div className="flex gap-1">
                            <button onClick={(e) => { e.stopPropagation(); if(confirm('حذف نهائي؟')) remove(ref(db, `edu/learner/hub/${selectedCategory.id}/tracks/${selectedTrack.id}/subjects/${course.id}`)); }} className="p-2 text-red-400 hover:bg-red-50 rounded-2xl"><Trash2 className="w-4 h-4" /></button>
                            <button onClick={(e) => { e.stopPropagation(); onEditCourse(course); }} className="p-2 text-blue-400 hover:bg-blue-50 rounded-2xl"><Edit3 className="w-4 h-4" /></button>
                        </div>
                        <div className="flex gap-1 justify-center border-t pt-1">
                            <button onClick={(e) => { e.stopPropagation(); onMoveCourse(course.id, 'up'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[-90deg]" /></button>
                            <button onClick={(e) => { e.stopPropagation(); onMoveCourse(course.id, 'down'); }} className="p-1 text-gray-400 hover:text-primary"><ArrowRight className="w-3 h-3 rotate-[90deg]" /></button>
                        </div>
                    </div>
                    <div className="text-right flex-1 px-4">
                        <div className="flex justify-end gap-2 mb-1">
                            {course.status === 'published' ? <span className="text-[7px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded font-black">منشور</span> : <span className="text-[7px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded font-black">مسودة</span>}
                            <span className="text-[7px] bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">{course.code || 'LEARN'}</span>
                        </div>
                        <h4 className="font-black text-gray-800 dark:text-white text-sm">{course.name}</h4>
                        <div className="flex justify-end gap-3 mt-2 text-[8px] font-bold text-gray-400">
                            <span className="flex items-center gap-1"><Layers className="w-2.5 h-2.5" /> {Object.keys(course.structure?.units || {}).length} وحدات</span>
                            <span className="flex items-center gap-1 uppercase"><Signal className="w-2.5 h-2.5" /> {course.difficulty || 'beginner'}</span>
                        </div>
                    </div>
                    <div className="w-14 h-14 bg-gray-100 dark:bg-gray-900 rounded-2xl flex items-center justify-center text-purple-600 shadow-inner overflow-hidden">
                        {course.image ? <img src={course.image} className="w-full h-full object-cover" alt="" /> : <BookOpen className="w-7 h-7" />}
                    </div>
                </div>
            ))}
            {courses.length === 0 && <p className="text-center text-gray-400 text-[9px] py-12">لا توجد كورسات مضافة بعد</p>}
        </div>
    </div>
  );
};
