import React, { useState } from 'react';
import { ArrowRight, BookOpen, Clock, AlertCircle, CheckCircle, PlayCircle, MoreVertical, ArrowLeft } from 'lucide-react';

interface MyCoursesPageProps {
  onBack: () => void;
  onNavigateToCourse: () => void;
  onNavigateToAssignment: () => void;
}

const MyCoursesPage: React.FC<MyCoursesPageProps> = ({ onBack, onNavigateToCourse, onNavigateToAssignment }) => {
  const [activeTab, setActiveTab] = useState<'ongoing' | 'completed'>('ongoing');

  const activeCourses = [
    { 
      id: 1, 
      title: "اللغة العربية - الصف الأول ثانوي", 
      instructor: "د. الصديق مبارك الصديق", 
      progress: 65, 
      totalLessons: 45, 
      completedLessons: 29,
      nextTask: "تسليم واجب النحو",
      deadline: "غداً" 
    },
    { 
      id: 2, 
      title: "الفيزياء: الميكانيكا", 
      instructor: "أ. محمد عبيد", 
      progress: 30, 
      totalLessons: 20, 
      completedLessons: 6,
      nextTask: "مشاهدة الدرس السابع",
      deadline: "اليوم" 
    },
    { 
      id: 3, 
      title: "اللغة الإنجليزية", 
      instructor: "عزمي محمد", 
      progress: 10, 
      totalLessons: 50, 
      completedLessons: 5,
      nextTask: "اختبار قصير",
      deadline: "بعد يومين" 
    },
  ];

  const completedCourses = [
    { 
      id: 4, 
      title: "مقدمة في الحاسوب", 
      instructor: "أ. سربكة محمد", 
      score: 95,
      grade: "A+",
      date: "2024/01/15"
    }
  ];

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-20 animate-fade-in relative">
      {/* Header */}
      <div className="bg-white p-4 sticky top-0 z-10 shadow-sm flex items-center justify-between">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">دوراتي</h1>
        <div className="w-9"></div>
      </div>

      {/* Tabs */}
      <div className="p-4">
        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100 mb-4">
           <button 
             onClick={() => setActiveTab('ongoing')}
             className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${activeTab === 'ongoing' ? 'bg-primary text-white shadow' : 'text-gray-500 hover:bg-gray-50'}`}
           >
             الجارية
           </button>
           <button 
             onClick={() => setActiveTab('completed')}
             className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${activeTab === 'completed' ? 'bg-primary text-white shadow' : 'text-gray-500 hover:bg-gray-50'}`}
           >
             المكتملة
           </button>
        </div>

        {/* Courses List */}
        <div className="space-y-4">
           {activeTab === 'ongoing' ? (
             activeCourses.map(course => (
               <div key={course.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-start mb-3">
                     <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <BookOpen className="w-5 h-5" />
                     </div>
                     <div className="text-left flex-1 mx-3">
                        <h3 className="font-bold text-gray-800 text-sm mb-1">{course.title}</h3>
                        <p className="text-xs text-gray-500">{course.instructor}</p>
                     </div>
                     <button className="text-gray-400 hover:text-gray-600">
                        <MoreVertical className="w-5 h-5" />
                     </button>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                     <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-gray-500">{course.completedLessons}/{course.totalLessons} درس</span>
                        <span className="font-bold text-primary">{course.progress}%</span>
                     </div>
                     <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${course.progress}%` }}></div>
                     </div>
                  </div>

                  {/* Next Task Alert */}
                  <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 flex items-center justify-between mb-4">
                     <div className="text-left flex-1 mr-3">
                        <p className="text-xs font-bold text-gray-700 flex items-center justify-start gap-1">
                           <AlertCircle className="w-3 h-3 text-orange-500" />
                           {course.nextTask}
                        </p>
                        <p className="text-[10px] text-gray-500 mt-0.5 ml-4">آخر موعد: {course.deadline}</p>
                     </div>
                     <button 
                        onClick={onNavigateToAssignment}
                        className="bg-white text-orange-600 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm border border-orange-100 whitespace-nowrap"
                     >
                        ابدأ الآن
                     </button>
                  </div>

                  <button 
                    onClick={onNavigateToCourse}
                    className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-50 hover:text-primary transition-colors flex items-center justify-center gap-2"
                  >
                     <PlayCircle className="w-4 h-4" />
                     <span>متابعة الدورة</span>
                  </button>
               </div>
             ))
           ) : (
             completedCourses.map(course => (
               <div key={course.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 opacity-90">
                  <div className="flex justify-between items-start mb-3">
                     <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 shrink-0">
                        <CheckCircle className="w-5 h-5" />
                     </div>
                     <div className="text-left flex-1 mx-3">
                        <h3 className="font-bold text-gray-800 text-sm mb-1">{course.title}</h3>
                        <p className="text-xs text-gray-500">{course.instructor}</p>
                     </div>
                     <div className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-lg">
                        {course.grade}
                     </div>
                  </div>
                  
                  <div className="border-t border-gray-100 pt-3 flex justify-between items-center text-xs text-gray-500">
                     <span>النتيجة: {course.score}%</span>
                     <span>تاريخ الإتمام: {course.date}</span>
                  </div>
                  
                  <button className="w-full mt-3 py-2 text-primary text-xs font-bold border border-primary/20 rounded-lg hover:bg-primary/5">
                     تحميل الشهادة
                  </button>
               </div>
             ))
           )}
        </div>
      </div>
    </div>
  );
};

export default MyCoursesPage;