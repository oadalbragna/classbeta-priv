
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight, Search, Filter, Star, Tag, Bookmark, Check, BookOpen, ArrowLeft, Loader2, Clock, X, Sparkles, Wand2, AlertCircle, RefreshCw } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue, update, get, query, limitToFirst, startAfter } from 'firebase/database';
import { db, auth } from '../../firebase';

import { MarketCourse, FeaturedCourse } from '../../types';

interface CourseMarketPageProps {
  onBack: () => void;
  onNavigateToCourse: () => void;
  userData?: any;
}

// Simple Cache
const coursesCache: Record<string, MarketCourse[]> = {};

const CourseMarketPage: React.FC<CourseMarketPageProps> = ({ onBack, onNavigateToCourse, userData }) => {
  const { t, dir } = useTheme();
  const [activeCategory, setActiveCategory] = useState(t('filter_all'));
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState<MarketCourse[]>([]);
  const [savedCourseIds, setSavedCourseIds] = useState<Set<string>>(new Set());
  const [featuredCourse, setFeaturedCourse] = useState<FeaturedCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comingSoonItem, setComingSoonItem] = useState<MarketCourse | null>(null);
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;
  
  const isAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';

  // Fetch Saved Course IDs
  useEffect(() => {
    if (!auth.currentUser) return;
    const savedRef = ref(db, `sys/users/library/${auth.currentUser.uid}`);
    const unsubscribe = onValue(savedRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setSavedCourseIds(new Set(Object.keys(data)));
      } else {
        setSavedCourseIds(new Set());
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch Featured Course
  useEffect(() => {
    const featuredRef = ref(db, 'edu/market/featured');
    const unsubscribe = onValue(featuredRef, (snapshot) => {
      if (snapshot.exists()) {
        setFeaturedCourse(snapshot.val());
      } else {
        // Fallback featured
        setFeaturedCourse({
          title: "الاستعداد للاختبارات النهائية",
          subtitle: "مراجعات شاملة للمرحلة الثانوية مع حل نماذج اختبارات سابقة",
          tag: t('featured_course'),
          action: t('start_review'),
          image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80"
        });
      }
    });
    return () => unsubscribe();
  }, [t]);

  const fetchCourses = useCallback(async (isRefresh = false) => {
    try {
      setLoading(true);
      setError(null);

      // Check Cache if not refreshing
      if (!isRefresh && coursesCache['market_all']) {
        setCourses(coursesCache['market_all']);
        setLoading(false);
        return;
      }

      const marketRef = ref(db, 'edu/market/public');
      // For real pagination we'd use query(marketRef, limitToFirst(itemsPerPage))
      // But for small datasets, simple fetch is fine. 
      const snapshot = await get(marketRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key,
          ...val
        }))
        .filter((c: any) => {
          const vis = c.visibility || 'public';
          if (vis === 'hidden') return false;
          if (vis === 'admins' && !isAdmin) return false;
          return true;
        });

        setCourses(list);
        coursesCache['market_all'] = list;
      } else {
        // Fallback Mock Data
        const mock: MarketCourse[] = [
          { id: '1', title: "أساسيات الرياضيات", instructor: "أ. محمد عبيد", rating: 4.9, students: 1200, image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&q=80", category: "رياضيات", tag: t('most_requested'), visibility: 'public' },
          { id: '2', title: "الفيزياء المبسطة", instructor: "د. رفيعة", rating: 4.5, students: 850, image: "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?w=400&q=80", category: "علوم", tag: "ثانوي", visibility: 'public' },
          { id: '3', title: "اللغة الإنجليزية للمبتدئين", instructor: "عزمي محمد", rating: 4.8, students: 2000, image: "https://images.unsplash.com/photo-1543269865-cbf427effbad?w=400&q=80", category: "لغات", tag: "عام", visibility: 'public' },
          { id: '4', title: "الكيمياء العضوية", instructor: "د. سامي", rating: 4.7, students: 500, image: "https://images.unsplash.com/photo-1603126010305-2f560a955e37?w=400&q=80", category: "علوم", tag: "جامعي", visibility: 'soon' },
        ];
        setCourses(mock);
      }
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء جلب البيانات');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, t]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const categories = useMemo(() => [t('filter_all'), "رياضيات", "علوم", "لغة عربية", "لغات", "مهارات", "فنون"], [t]);

  const toggleSave = async (e: React.MouseEvent, course: any) => {
    e.stopPropagation();
    if (!auth.currentUser) return alert('يجب تسجيل الدخول');
    
    const isCurrentlySaved = savedCourseIds.has(course.id);
    const newSavedIds = new Set(savedCourseIds);
    
    // Optimistic Update
    if (isCurrentlySaved) newSavedIds.delete(course.id);
    else newSavedIds.add(course.id);
    setSavedCourseIds(newSavedIds);

    try {
      const updatePayload: any = {};
      if (isCurrentlySaved) {
        updatePayload[`sys/users/library/${auth.currentUser.uid}/${course.id}`] = null;
      } else {
        updatePayload[`sys/users/library/${auth.currentUser.uid}/${course.id}`] = {
          id: course.id,
          title: course.title,
          image: course.image,
          savedAt: Date.now()
        };
      }
      await update(ref(db), updatePayload);
    } catch (err) {
      // Revert on error
      console.error('Failed to save course:', err);
      setSavedCourseIds(savedCourseIds);
      alert('فشل حفظ الكورس، يرجى المحاولة لاحقاً');
    }
  };

  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      const matchesCategory = activeCategory === t('filter_all') || c.category === activeCategory;
      const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           c.instructor.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [courses, activeCategory, searchQuery, t]);

  // Handle Visibility logic for tags
  const getVisibilityLabel = (vis: string) => {
    switch (vis) {
      case 'soon': return 'قريباً';
      case 'premium': return 'بريميوم';
      case 'paid': return 'مدفوع';
      case 'restricted': return 'خاص';
      default: return null;
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-900 min-h-screen pb-6 animate-fade-in transition-colors duration-300">
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 sticky top-0 z-20 shadow-sm border-b border-gray-100 dark:border-gray-800">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
           {dir === 'rtl' ? <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-300" /> : <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />}
        </button>
        <div className="flex-1 mx-3 relative">
           <input 
             type="text" 
             value={searchQuery}
             onChange={(e) => setSearchQuery(e.target.value)}
             placeholder={t('search_course')}
             className={`w-full bg-gray-100 dark:bg-gray-800 rounded-full py-2 px-4 focus:outline-none focus:ring-1 focus:ring-primary dark:text-white transition-all ${dir === 'rtl' ? 'text-right pr-9' : 'text-left pl-9'}`}
           />
           <Search className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 ${dir === 'rtl' ? 'right-3' : 'left-3'}`} />
           {searchQuery && (
             <button onClick={() => setSearchQuery('')} className={`absolute top-1/2 -translate-y-1/2 ${dir === 'rtl' ? 'left-3' : 'right-3'}`}>
               <X className="w-4 h-4 text-gray-400" />
             </button>
           )}
        </div>
        <button onClick={() => fetchCourses(true)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Categories */}
      <div className={`px-4 py-4 overflow-x-auto no-scrollbar flex gap-2 ${dir === 'rtl' ? 'flex-row-reverse' : 'flex-row'}`}>
         <button className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            <Filter className="w-5 h-5" />
         </button>
         {categories.map(cat => (
            <button 
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors ${activeCategory === cat ? 'bg-primary text-white shadow-md' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
              {cat}
            </button>
         ))}
      </div>

      {/* Featured Banner */}
      {featuredCourse && (
        <div className="px-4 mb-6">
           <div className="bg-gradient-to-l from-primary to-green-600 rounded-2xl p-5 text-white relative overflow-hidden shadow-lg border border-white/10 group">
              <div className={`relative z-10 w-2/3 ${dir === 'rtl' ? 'text-right ml-auto' : 'text-left mr-auto'}`}>
                 <span className="bg-white/20 text-[10px] px-2 py-0.5 rounded-full mb-2 inline-block backdrop-blur-sm border border-white/10">{featuredCourse.tag}</span>
                 <h2 className="font-bold text-lg mb-1 text-white">{featuredCourse.title}</h2>
                 <p className="text-xs text-white/90 mb-3 leading-relaxed">{featuredCourse.subtitle}</p>
                 <button className="bg-white text-primary px-4 py-1.5 rounded-full text-xs font-bold shadow-sm hover:bg-gray-50 hover:scale-105 active:scale-95 transition-all">{featuredCourse.action}</button>
              </div>
              <div className={`absolute top-0 h-full w-1/3 transition-transform duration-700 group-hover:scale-110 ${dir === 'rtl' ? 'left-0' : 'right-0'}`}>
                 <div className="w-full h-full bg-white/10 rotate-12 transform scale-150 translate-y-4"></div>
                 {featuredCourse.image ? (
                   <img src={featuredCourse.image} alt="" className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-50" />
                 ) : (
                   <BookOpen className={`absolute bottom-4 w-16 h-16 text-white/20 ${dir === 'rtl' ? 'left-4' : 'right-4'}`} />
                 )}
              </div>
           </div>
        </div>
      )}

      {/* Course Grid */}
      <div className="px-4 pb-10">
         {loading ? (
             <div className="flex flex-col items-center justify-center py-20 gap-4">
               <Loader2 className="w-10 h-10 animate-spin text-primary" />
               <p className="text-sm text-gray-500">{t('loading')}...</p>
             </div>
         ) : error ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
              <AlertCircle className="w-10 h-10 text-red-500" />
              <p className="text-sm text-red-500 font-bold">{error}</p>
              <button onClick={() => fetchCourses(true)} className="px-4 py-2 bg-primary text-white rounded-lg text-sm">{t('retry')}</button>
            </div>
         ) : filteredCourses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
              <BookOpen className="w-16 h-16 text-gray-300" />
              <p className="text-gray-500 font-bold">{t('no_courses_found')}</p>
            </div>
         ) : (
           <div className="grid grid-cols-2 gap-4">
              {filteredCourses.map(course => {
                const isSaved = savedCourseIds.has(course.id);
                const visibilityLabel = getVisibilityLabel(course.visibility);
                
                return (
                  <div 
                    key={course.id} 
                    onClick={() => {
                        if (course.visibility === 'soon') {
                            setComingSoonItem(course);
                        } else {
                            onNavigateToCourse();
                        }
                    }}
                    className={`bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group active:scale-[0.98] ${course.visibility === 'soon' ? 'grayscale-[0.5]' : ''}`}
                  >
                     <div className="relative aspect-[4/3]">
                        <img src={course.image} alt={course.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        
                        {visibilityLabel && (
                           <div className={`absolute top-2 z-10 text-white text-[8px] font-black px-2 py-0.5 rounded-full shadow-sm ${course.visibility === 'soon' ? 'bg-orange-500 animate-pulse' : 'bg-primary'} ${dir === 'rtl' ? 'left-2' : 'right-2'}`}>
                              {visibilityLabel}
                           </div>
                        )}
                        
                        {course.tag && (
                           <div className={`absolute top-2 bg-yellow-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm ${dir === 'rtl' ? 'right-2' : 'left-2'}`}>
                              <Tag className="w-3 h-3" /> {course.tag}
                           </div>
                        )}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors"></div>
                     </div>
                     
                     <div className={`p-3 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
                        <span className="text-[10px] text-primary font-bold mb-1 block">{course.category}</span>
                        <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-1 line-clamp-1">{course.title}</h3>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 mb-2">{course.instructor}</p>
                        
                        <div className={`flex items-center gap-1 mb-2 ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
                           <span className="text-[10px] text-gray-400">({course.students})</span>
                           <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{course.rating}</span>
                           <Star className="w-3 h-3 text-yellow-400 fill-current" />
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50 dark:border-gray-700">
                           <button 
                              onClick={(e) => toggleSave(e, course)}
                              className={`p-1.5 rounded-lg transition-all flex items-center gap-1 active:scale-90 ${isSaved ? 'bg-primary/10 text-primary' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                           >
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                           </button>
                           <span className="text-[10px] text-gray-400 group-hover:text-primary transition-colors font-bold">{t('view_details')}</span>
                        </div>
                     </div>
                  </div>
                );
              })}
           </div>
         )}
      </div>
      
      {/* Coming Soon Modal */}
      {comingSoonItem && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md animate-fade-in">
              <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-slide-up relative">
                  <div className="h-32 bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center relative">
                      <div className="absolute top-4 right-4">
                          <button onClick={() => setComingSoonItem(null)} className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-full backdrop-blur-md transition-all">
                              <X className="w-5 h-5" />
                          </button>
                      </div>
                      <div className="w-20 h-20 bg-white/20 rounded-3xl backdrop-blur-md flex items-center justify-center text-white animate-bounce shadow-xl border border-white/30">
                          <Clock className="w-10 h-10" />
                      </div>
                      <Sparkles className="absolute left-10 top-10 w-6 h-6 text-yellow-200 animate-pulse" />
                      <Wand2 className="absolute right-10 bottom-6 w-8 h-8 text-orange-200 opacity-50 rotate-12" />
                  </div>
                  
                  <div className="p-8 text-center">
                      <h3 className="text-xl font-black text-gray-800 dark:text-white mb-3">هذا الكورس سيتوفر قريباً!</h3>
                      <p className="text-[11px] text-gray-500 font-bold leading-relaxed mb-6">
                          نحن نعمل جاهدين على تجهيز {comingSoonItem.title} لنقدم لك تجربة تعليمية استثنائية. <br />
                          ترقب الإطلاق خلال أيام قليلة! 🎓✨
                      </p>

                      <div className="flex justify-center gap-3 mb-8">
                         {[
                           { val: '02', label: 'أيام' },
                           { val: '14', label: 'ساعة' },
                           { val: '45', label: 'دقيقة' }
                         ].map((unit, i) => (
                           <div key={i} className="flex flex-col items-center">
                              <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/30 rounded-xl flex items-center justify-center font-black text-orange-600 dark:text-orange-400 text-lg shadow-inner">
                                 {unit.val}
                              </div>
                              <span className="text-[9px] text-gray-400 font-bold mt-1">{unit.label}</span>
                           </div>
                         ))}
                      </div>
                      
                      <button 
                        onClick={() => setComingSoonItem(null)}
                        className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-orange-500/30 active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                          سأكون في الانتظار! 🚀
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default CourseMarketPage;
