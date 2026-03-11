import React, { useState } from 'react';
import { ArrowRight, ThumbsUp, MessageSquare, Plus, HelpCircle, FileQuestion, BookOpen, Search, User } from 'lucide-react';

interface ProposalsPageProps {
  onBack: () => void;
  onNavigateToProfile?: () => void;
}

const ProposalsPage: React.FC<ProposalsPageProps> = ({ onBack, onNavigateToProfile }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'definitions' | 'exams'>('all');

  const posts = [
    { 
        id: 1, 
        type: 'definition',
        title: "تعريف الجاذبية", 
        content: "ما هو التعريف العلمي الدقيق للجاذبية الأرضية حسب منهج الصف الأول؟", 
        user: "قتادة", 
        role: "student",
        likes: 5, 
        answers: 3,
        time: "منذ 10 دقائق"
    },
    { 
        id: 2, 
        type: 'exam',
        title: "اختبار الفيزياء النصفي", 
        content: "هل الفصل الثالث داخل معنا في الاختبار القادم؟", 
        user: "تونا", 
        role: "student",
        likes: 12, 
        answers: 8,
        time: "منذ ساعة"
    },
    { 
        id: 3, 
        type: 'discussion',
        title: "أفضل طريقة للمذاكرة", 
        content: "أواجه صعوبة في حفظ التواريخ، ما هي أفضل طريقة للمراجعة؟", 
        user: "امين ابوعبيدة", 
        role: "student",
        likes: 28, 
        answers: 15,
        time: "منذ ساعتين"
    },
    {
        id: 4,
        type: 'definition',
        title: "مصطلح التسامي",
        content: "أريد مثالاً من الواقع على عملية التسامي في الكيمياء.",
        user: "شذي الرمان",
        role: "student",
        likes: 2,
        answers: 1,
        time: "أمس"
    }
  ];

  const filteredPosts = activeTab === 'all' 
    ? posts 
    : activeTab === 'definitions' 
        ? posts.filter(p => p.type === 'definition') 
        : posts.filter(p => p.type === 'exam');

  const getBadgeColor = (type: string) => {
      switch(type) {
          case 'definition': return 'bg-purple-100 text-purple-600';
          case 'exam': return 'bg-orange-100 text-orange-600';
          default: return 'bg-blue-100 text-blue-600';
      }
  };

  const getBadgeText = (type: string) => {
      switch(type) {
          case 'definition': return 'سؤال تعريف';
          case 'exam': return 'استفسار اختبار';
          default: return 'نقاش عام';
      }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-full pb-20 animate-fade-in relative">
      
      {/* Header */}
      <div className="bg-white p-4 sticky top-0 z-10 shadow-sm flex items-center justify-between">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-800">أطروحات المجتمع</h1>
        <div className="w-9"></div>
      </div>

      {/* Tabs */}
      <div className="bg-white p-2 mb-2 flex gap-2 overflow-x-auto no-scrollbar justify-end border-b border-gray-100">
          <button 
            onClick={() => setActiveTab('exams')}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${activeTab === 'exams' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-500 border-gray-200'}`}
          >
             عن الاختبارات
          </button>
          <button 
            onClick={() => setActiveTab('definitions')}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${activeTab === 'definitions' ? 'bg-purple-500 text-white border-purple-500' : 'bg-white text-gray-500 border-gray-200'}`}
          >
             تعريفات ومصطلحات
          </button>
          <button 
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${activeTab === 'all' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-500 border-gray-200'}`}
          >
             الكل
          </button>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
         <div className="relative">
            <input type="text" placeholder="ابحث عن سؤال أو تعريف..." className="w-full bg-white border border-gray-200 p-3 rounded-xl pr-10 text-right text-sm focus:outline-none focus:border-primary" />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
         </div>
      </div>

      <div className="p-4 space-y-4 pt-0">
        {/* Intro Card */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-4 text-white flex items-start gap-4 shadow-lg mb-4">
           <div className="bg-white/20 p-3 rounded-xl">
              <BookOpen className="w-6 h-6 text-yellow-300" />
           </div>
           <div className="text-right">
              <h3 className="font-bold text-lg mb-1">شارك في المعرفة</h3>
              <p className="text-xs opacity-90 leading-relaxed">اسأل عن تعريف، استفسر عن اختبار، أو ساعد زملاءك في فهم المواد.</p>
           </div>
        </div>

        {/* Posts List */}
        {filteredPosts.map((post) => (
          <div key={post.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
             <div className="flex justify-between items-start mb-2">
                <span className={`text-[10px] px-2 py-1 rounded-md font-bold ${getBadgeColor(post.type)}`}>
                    {getBadgeText(post.type)}
                </span>
                <span className="text-[10px] text-gray-400">{post.time}</span>
             </div>
             
             <h3 className="font-bold text-gray-800 text-right mb-2 text-sm">{post.title}</h3>
             <p className="text-xs text-gray-600 text-right mb-4 leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-50">
               {post.content}
             </p>
             
             <div className="flex items-center justify-between pt-2">
                <div className="flex gap-4">
                    <button className="flex items-center gap-1 text-gray-500 hover:text-blue-500 transition-colors">
                        <MessageSquare className="w-4 h-4" />
                        <span className="text-xs font-bold">{post.answers} إجابات</span>
                    </button>
                    <button className="flex items-center gap-1 text-gray-500 hover:text-green-600 transition-colors">
                        <ThumbsUp className="w-4 h-4" />
                        <span className="text-xs font-bold">{post.likes}</span>
                    </button>
                </div>

                <div 
                    onClick={onNavigateToProfile}
                    className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded-lg transition-colors"
                >
                    <div className="text-right">
                        <p className="text-xs font-bold text-gray-700">{post.user}</p>
                        <p className="text-[9px] text-gray-400">طالب</p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden">
                        <User className="w-full h-full p-1 text-gray-500" />
                    </div>
                </div>
             </div>
          </div>
        ))}
      </div>

      {/* Floating Action Button - Positioned Absolute */}
      <button className="absolute bottom-6 left-6 w-14 h-14 bg-primary text-white rounded-full shadow-xl flex items-center justify-center hover:bg-primary-hover hover:scale-110 transition-all z-20 group">
         <Plus className="w-8 h-8" />
         <span className="absolute -top-10 left-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            طرح جديد
         </span>
      </button>
    </div>
  );
};

export default ProposalsPage;