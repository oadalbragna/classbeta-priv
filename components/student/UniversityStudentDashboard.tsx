import React, { useState, useEffect } from 'react';
import { AlertCircle, Bell, BookOpen, Bookmark, Bot, Briefcase, Building2, Bus, Calculator, Calendar, CalendarDays, ChevronRight, Clock, Coffee, CreditCard, DollarSign, Download, FileCheck, FileText, GraduationCap, Library, MapPin, MessageCircle, Mic2, MoreHorizontal, Music, PartyPopper, PieChart, Plus, QrCode, Search, ShieldAlert, ShieldCheck, Trash2, TrendingUp, Trophy, UserCog, Vote, Wallet, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase';
import GlobalSearchOverlay from '../shared/GlobalSearchOverlay';

interface UniversityStudentDashboardProps {
  onNavigate: (page: string, data?: any) => void;
  userData: any;
}

const UniversityStudentDashboard: React.FC<UniversityStudentDashboardProps> = ({ onNavigate, userData }) => {
  const { dir } = useTheme();
  
  if (!userData || !userData.university_data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-6 text-center bg-gray-50 dark:bg-gray-950">
         <ShieldCheck className="w-16 h-16 text-gray-300 mb-4" />
         <h2 className="text-lg font-black text-gray-800 dark:text-white">بيانات الطالب غير مكتملة</h2>
         <p className="text-xs text-gray-500 mt-2">يرجى التأكد من ربط حسابك بجامعة وكلية محددة.</p>
         <button onClick={() => window.location.reload()} className="mt-6 px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-bold text-xs">تحديث الصفحة</button>
      </div>
    );
  }

  const [showIdCard, setShowIdCard] = useState(false);
  const [showGPACalc, setShowGPACalc] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [realStudentData, setRealStudentData] = useState<any>(null);
  
  const [branding, setBranding] = useState({
    uniLogo: '',
    uniPrimary: '#064E3B',
    uniSecondary: '#065F46',
    collegeLogo: '',
    collegeImage: '',
    collegeColor: '#10b981'
  });

  const [university, setUniversity] = useState<any>(null);
  const [college, setCollege] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [todaysClasses, setTodaysClasses] = useState<any[]>([]);
  const [hubId, setHubId] = useState<string | null>(null);
  const [semesterConfig, setSemesterConfig] = useState<any>(null);
  const [showResultLookup, setShowResultLookup] = useState(false);
  const [lookupId, setLookupId] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    if (userData?.university_data?.student_id) {
        setLookupId(userData.university_data.student_id);
    }
  }, [userData]);

  useEffect(() => {
    const { university_id, college_id } = userData.university_data;
    const studentUid = userData.user_id;
    const hubPrefix = `${university_id}_${college_id}`;

    // 1. Branding & University Info
    const unsubBranding = onValue(ref(db, `edu/univ/universities_list/${university_id}`), (snap) => {
        if (snap.exists()) {
            const uData = snap.val();
            const col = uData.colleges?.[college_id];
            setUniversity(uData);
            setCollege(col);
            setBranding({
                uniLogo: uData.branding?.logo || '',
                uniPrimary: uData.branding?.primaryColor || '#064E3B',
                uniSecondary: uData.branding?.secondaryColor || '#065F46',
                collegeLogo: col?.college_logo || '',
                collegeImage: col?.college_image || '',
                collegeColor: col?.theme_color || '#10b981'
            });
        }
    });

    // 2. Student Data from Hub
    const unsubHub = onValue(ref(db, `edu/univ/hub/${hubPrefix}/students/${studentUid}`), (snap) => {
        if (snap.exists()) {
            const val = snap.val();
            setRealStudentData(val);
            if(val.department_id && val.batch_number && val.semester_number) {
                const hId = `${university_id}_${college_id}_${val.department_id}_${val.batch_number}_${val.semester_number}`;
                setHubId(hId);
                
                // Fetch Semester Config for Approval Status
                onValue(ref(db, `edu/univ/semesters/${hId}/config`), (confSnap) => {
                   setSemesterConfig(confSnap.exists() ? confSnap.val() : { status: 'draft' });
                });
            }
        }
    });

    // 3. Subjects
    const unsubSub = onValue(ref(db, `edu/univ/subjects/${hubPrefix}`), (snap) => {
        if (snap.exists()) {
            const data = snap.val();
            setSubjects(data ? Object.entries(data).map(([k, v]: any) => ({ id: k, ...v })) : []);
        }
        setLoading(false);
    });

    return () => {
        unsubBranding();
        unsubHub();
        unsubSub();
    };
  }, [userData.user_id, userData.university_data]);

  const handleLookupResult = () => {
     if (!lookupId.trim()) return alert('يرجى إدخال الرقم الجامعي');
     if (semesterConfig?.status !== 'approved') return alert('عذراً، النتائج لم تعتمد رسمياً بعد لهذا الفصل ⚠️');
     
     onNavigate('results', { targetStudentId: lookupId });
  };

  const displayData = realStudentData || userData;
  
  return (
    <div className="w-full max-w-md mx-auto pb-24 pt-4 px-4 bg-gray-50 dark:bg-gray-950 min-h-screen animate-fade-in" dir={dir}>
      
      {/* Search */}
      <div className="mb-6 relative group px-1">
          <button onClick={() => setShowSearch(true)} className="w-full h-14 bg-white dark:bg-gray-800 rounded-2xl border border-white dark:border-gray-800 shadow-sm px-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center text-emerald-600"><Search className="w-5 h-5" /></div>
              <span className="text-xs font-black text-gray-400">البحث السريع...</span>
            </div>
          </button>
      </div>

      {/* Hero Header */}
      <div 
        className="rounded-[2.5rem] p-6 mb-6 shadow-2xl relative overflow-hidden transition-all duration-700 min-h-[180px]"
        style={{ 
            backgroundColor: branding.uniPrimary,
            backgroundImage: branding.collegeImage ? `linear-gradient(to top, ${branding.uniPrimary}cc, transparent), url(${branding.collegeImage})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
        }}
      >
         <div className="relative z-10 flex justify-between items-start mb-6">
            <div className="flex gap-3 items-center">
               <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md border border-white/10 overflow-hidden p-1 flex items-center justify-center">
                  {branding.collegeLogo ? <img src={branding.collegeLogo} className="w-full h-full object-contain" alt="L" /> : <GraduationCap className="w-8 h-8 text-white opacity-80" />}
               </div>
               <div className="text-white">
                  <h1 className="text-lg font-black">{displayData?.display_name || displayData?.full_name}</h1>
                  <div className="flex items-center gap-2 mt-1">
                    {branding.uniLogo && <img src={branding.uniLogo} className="w-4 h-4 object-contain opacity-80" alt="U" />}
                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded border border-white/10 font-bold">{university?.university_name || 'University'}</span>
                  </div>
               </div>
            </div>
            <div className="flex gap-2">
               <button onClick={() => setShowIdCard(true)} className="p-2 bg-white/10 rounded-xl border border-white/10"><QrCode className="w-5 h-5 text-white" /></button>
               <button onClick={() => onNavigate('notifications')} className="p-2 bg-white/10 rounded-xl border border-white/10"><Bell className="w-5 h-5 text-white" /></button>
            </div>
         </div>

         <div className="relative z-10 flex justify-between items-end bg-white/10 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
            <div><span className="text-[9px] text-white/70 font-bold block mb-1">المعدل التراكمي</span><span className="text-4xl font-black text-white">{displayData?.cumulative_gpa || displayData?.cgpa || '0.00'}</span></div>
            <div className="text-right text-white"><span className="text-[9px] text-white/70 block mb-1">الكلية الحالية</span><span className="text-xs font-black truncate block max-w-[150px]">{college?.name_college || 'Academic Program'}</span></div>
         </div>
      </div>

      {/* NEW: Individual Result Lookup Section */}
      <div className="mb-6 bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden">
          {semesterConfig?.status === 'approved' && (
              <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 animate-pulse"></div>
          )}
          
          <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl flex items-center justify-center text-indigo-600"><FileCheck className="w-5 h-5" /></div>
                  <h3 className="text-sm font-black text-gray-800 dark:text-white">فحص النتيجة الفردية</h3>
              </div>
              {semesterConfig?.status === 'approved' ? (
                  <span className="text-[8px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full animate-bounce">متاحة الآن</span>
              ) : (
                  <span className="text-[8px] font-black bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full">قيد الانتظار</span>
              )}
          </div>
          
          <p className="text-[10px] text-gray-400 font-bold mb-4 leading-relaxed">أدخل رقمك الجامعي أدناه للاستعلام الفوري عن نتائجك الأكاديمية لهذا الفصل.</p>
          
          <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="أدخل الرقم الجامعي..."
                value={lookupId}
                onChange={e => setLookupId(e.target.value)}
                className="flex-1 bg-gray-50 dark:bg-gray-900 border-2 border-transparent focus:border-indigo-500 rounded-2xl px-4 text-xs font-bold outline-none transition-all dark:text-white shadow-inner"
              />
              <button 
                onClick={handleLookupResult}
                className={`px-6 py-3 rounded-2xl font-black text-[10px] shadow-lg transition-all active:scale-95 ${semesterConfig?.status === 'approved' ? 'bg-indigo-600 text-white shadow-indigo-600/20' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
              >
                  فحص
              </button>
          </div>
          
          {semesterConfig?.status !== 'approved' && (
              <div className="mt-4 flex items-start gap-3 text-[9px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-900/10 p-3 rounded-2xl border border-amber-100 dark:border-amber-900/20">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <p>تنبيه: نعتذر، النتائج لم تُعتمد رسمياً بعد. يرجى الانتظار حتى يقوم مسجل الجامعة بنشرها.</p>
              </div>
          )}
      </div>

      {/* Results Card Summary (Kept for navigation but could be restricted) */}
      <div className="mb-6 relative group cursor-pointer" onClick={() => {
          if (semesterConfig?.status === 'approved') onNavigate('results');
          else alert('النتائج لم تعتمد بعد ⚠️');
      }}>
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-[2.5rem] transform rotate-1 group-hover:rotate-0 transition-transform"></div>
          <div className="relative bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-lg flex justify-between items-center overflow-hidden">
              <div className="absolute right-0 top-0 w-24 h-24 bg-indigo-50 dark:bg-indigo-900/20 rounded-bl-full -mr-4 -mt-4 z-0"></div>
              
              <div className="relative z-10 flex items-center gap-4">
                  <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <PieChart className="w-7 h-7" />
                  </div>
                  <div className="text-right">
                      <h3 className="text-sm font-black text-gray-800 dark:text-white">النتائج الأكاديمية</h3>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 font-bold">عرض تفاصيل الدرجات والمعدلات</p>
                  </div>
              </div>

              <div className="relative z-10 pl-2">
                  <button className="w-10 h-10 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors text-gray-400">
                      <ChevronRight className="w-5 h-5 rotate-180" />
                  </button>
              </div>
          </div>
      </div>

      {/* Subjects */}
      <div className="mb-6 bg-white dark:bg-gray-800 rounded-[2.5rem] p-6 shadow-sm border border-gray-100 dark:border-gray-700">
         <h3 className="font-black text-gray-800 dark:text-white text-sm mb-4">المقررات الدراسية</h3>
         <div className="space-y-4">
            {subjects.length > 0 ? subjects.map((sub) => (
                <div key={sub.id} className="group cursor-pointer" onClick={() => onNavigate('course-syllabus', sub)}>
                    <div className="flex justify-between items-end mb-1.5 px-1">
                        <div className="text-right">
                            <h4 className="text-xs font-black text-gray-800 dark:text-white" style={{ color: branding.collegeColor }}>{sub.name}</h4>
                            <p className="text-[9px] text-gray-400 font-bold">{sub.code}</p>
                        </div>
                    </div>
                    <div className="w-full h-2 bg-gray-50 dark:bg-gray-900 rounded-full overflow-hidden border border-gray-100 dark:border-gray-700">
                        <div className="h-full rounded-full" style={{ width: '0%', backgroundColor: branding.collegeColor }}></div>
                    </div>
                </div>
            )) : <div className="text-center py-4 text-gray-400 text-[10px]">لا توجد مقررات مسجلة</div>}
         </div>
      </div>

      {/* Services */}
      <div className="grid grid-cols-4 gap-2 mb-6">
         {[
            { id: 'transcript', label: 'السجل', icon: FileCheck },
            { id: 'finance', label: 'الرسوم', icon: CreditCard },
            { id: 'library', label: 'المكتبة', icon: Library, action: () => onNavigate('docs') },
            { id: 'settings', label: 'الإعدادات', icon: UserCog, action: () => onNavigate('profile') },
         ].map((service) => (
            <button key={service.id} onClick={service.action} className="flex flex-col items-center gap-2 p-2 rounded-xl transition-colors active:scale-95">
               <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white dark:bg-gray-800 border dark:border-gray-700" style={{ color: branding.collegeColor }}><service.icon className="w-5 h-5" /></div>
               <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 text-center">{service.label}</span>
            </button>
         ))}
      </div>

      <GlobalSearchOverlay isOpen={showSearch} onClose={() => setShowSearch(false)} onNavigate={onNavigate} userData={userData} dataSources={{ subjects }} />
    </div>
  );
};

export default UniversityStudentDashboard;
