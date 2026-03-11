import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, AlertTriangle, Archive as ArchiveIcon, ArrowLeft, ArrowRight, Award, BarChart3, Bell, Book, BookOpen, Briefcase, Building2, Calculator, Calendar, Check, CheckCircle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, CloudUpload, Code, Crown, Download, DownloadCloud, Edit3, ExternalLink, Eye, File as FileIcon, FileCheck, FileJson, FilePlus, FileSpreadsheet, FileText, FileText as FileIconAlt, Filter, Frown, Gamepad2, GraduationCap, History as HistoryIcon, Image as ImageIcon, Info, Layers, LayoutGrid, Library, Lightbulb, LineChart, Link as LinkIcon, ListChecks, Loader2, Lock, LogOut, Mail, MapPin, Megaphone, MessageSquare, Mic, Monitor, MoreVertical, Palette, Paperclip, PenTool, PieChart, PlayCircle, Plus, Printer, Radio, Save, School, Search, Send, Settings, Share2, ShieldAlert, ShieldCheck, Smile, Sparkles, Star, StickyNote, Table, Target, ToggleLeft, ToggleRight, Trash2, TrendingUp, Trophy, UploadCloud, User, UserCheck, UserCog, UserMinus, UserPlus, Users, Video as VideoIcon, Wand2, WandIcon, X } from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../../firebase';
import { useTheme } from '../../contexts/ThemeContext';
import CreateQuizPage from '../teacher/CreateQuizPage';
import LiveStreamDashboard from '../shared/LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';
import AcademicResultsManager from './ARMS/AcademicResultsManager';

// Sub-components
import PathSelector, { UniSelection } from './UniDashboard/PathSelector';
import ModeSelectionView from './UniDashboard/ModeSelectionView';
import SupervisorView from './UniDashboard/SupervisorView';
import TeacherDashboardView from './UniDashboard/TeacherDashboardView';
import SubjectContentDetailView from './UniDashboard/SubjectContentDetailView';
import BrandingProcessor from './UniDashboard/BrandingProcessor';

interface UniDashboardAdminProps {
  onBack: () => void;
  userData?: any;
}

type AdminMode = 'selection' | 'supervisor' | 'teacher' | 'settings' | 'results';
type SubTabType = 'lessons' | 'assignments' | 'exams' | 'schedule' | 'documents' | 'summaries' | 'live' | 'games' | 'attendance' | 'reports';

const UniDashboardAdmin: React.FC<UniDashboardAdminProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const currentUid = userData?.user_id || auth.currentUser?.uid;
  const isGlobalAdmin = userData?.is_type === 'admin' || userData?.account_type === 'owner';
  
  // Permissions & Teacher specific data
  const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';
  const isUniAdmin = userData?.admin_role === 'dean' || userData?.admin_role === 'vice_dean' || isGlobalAdmin;

  const supervisedHubsRaw = userData?.tetcher?.tetcher_selects || [];
  const supervisedHubs = Array.isArray(supervisedHubsRaw) ? supervisedHubsRaw : Object.values(supervisedHubsRaw);
  const assignments = userData?.tetcher?.assignments || {};

  // -- Selection State --
  const [selection, setSelection] = useState(() => {
    const saved = localStorage.getItem('uni_selection');
    return saved ? JSON.parse(saved) : {
        universityId: '',
        collegeId: '',
        departmentId: '',
        semesterId: '',
        batchId: ''
    };
  });
  
  const hubId = `${selection.universityId}_${selection.collegeId}_${selection.departmentId}_${selection.batchId}_${selection.semesterId}`;
  const [isPathSelected, setIsPathSelected] = useState(!!(selection.universityId && selection.semesterId));

  // -- UI State --
  const [adminMode, setAdminMode] = useState<AdminMode>('selection');
  const [activeTab, setActiveTab] = useState<'content' | 'assignments' | 'students' | 'logs' | 'grades'>('content');
  const [subTab, setSubTab] = useState<SubTabType>('lessons');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [uploadingState, setUploadingState] = useState<'none' | 'cover' | 'video' | 'attachment'>('none');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalData, setModalData] = useState<any>({});
  
  // --- Results Management State ---
  const [resultsViewMode, setResultsViewMode] = useState<'table' | 'upload' | 'stats' | 'ai_tools'>('table');
  const [allSemesterResults, setAllSemesterResults] = useState<any[]>([]); 
  const [selectedStudentForGrade, setSelectedStudentForGrade] = useState<any>(null);
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState<any>(null);
  const [gradeForm, setGradeForm] = useState({ subjectId: '', midterm: 0, final: 0, coursework: 0, attendance: 0, assignments: 0, quizzes: 0 });
  const [academicStats, setAcademicStats] = useState<any>(null);
  const [uploadStep, setUploadStep] = useState<1 | 2 | 3>(1);
  const [jsonPayload, setJsonPayload] = useState<any>(null);
  const [jsonText, setJsonText] = useState('');
  const [validationStatus, setValidationStatus] = useState<{valid: boolean, message: string, stats?: any} | null>(null);
  const [aiUploadType, setAiUploadType] = useState<'results' | 'courses' | 'exams'>('results');

  // Advanced Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState<{key: string, direction: 'asc' | 'desc'}>({ key: 'MTA', direction: 'desc' });

  // -- Data State --
  const [universities, setUniversities] = useState<any[]>([]);
  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  const [dataList, setDataList] = useState<any[]>([]);
  const [studentsInHub, setStudentsInHub] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  
  // Global Settings State
  const [globalConfig, setGlobalConfig] = useState<any>({ welcomeMessage: '', welcomeImage: '', vision: '' });
  const [newsList, setNewsList] = useState<any[]>([]);
  const [newNewsText, setNewNewsText] = useState('');
  
  // Branding & Digital Identity State
  const [brandingData, setBrandingData] = useState<any>({ logo: '', stamp: '', primaryColor: '#1e293b' });
  const [editingImage, setEditingImage] = useState<{ file: File | Blob | null; type: 'logo' | 'stamp' | 'bg'; previewUrl: string; scale: number; removeBg: boolean; } | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Refs
  const printableAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Branding Data
  useEffect(() => {
    if (selection.universityId) {
        onValue(ref(db, `edu/univ/universities_list/${selection.universityId}/branding`), (snap) => {
            if (snap.exists()) setBrandingData(snap.val());
        });
    }
  }, [selection.universityId]);

  // Image Processing Logic (Canvas)
  useEffect(() => {
    if (!editingImage || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = editingImage.previewUrl;
    img.onload = () => {
      const size = 512;
      canvas.width = size;
      canvas.height = size;
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      const ratio = Math.max(canvas.width / img.width, canvas.height / img.height);
      const sw = img.width * ratio * editingImage.scale;
      const sh = img.height * ratio * editingImage.scale;
      ctx?.drawImage(img, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh);
      
      if (editingImage.removeBg && ctx) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < imageData.data.length; i += 4) {
          // Detect white/near-white pixels and set alpha to 0
          if (imageData.data[i] > 240 && imageData.data[i+1] > 240 && imageData.data[i+2] > 240) imageData.data[i+3] = 0;
        }
        ctx.putImageData(imageData, 0, 0);
      }
    };
  }, [editingImage]);

  const handleMediaUpload = (fileBlob: Blob | File, type: string) => {
    const botToken = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
    const chatId = '1086351274';
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', fileBlob, `${type}.png`);

    setUploadingMedia(10);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.telegram.org/bot${botToken}/sendDocument`, true);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUploadingMedia(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = async () => {
      const data = JSON.parse(xhr.responseText);
      if (data.ok) {
        const fId = data.result.document.file_id;
        const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
        await update(ref(db, `sys/meta_data/safe_links/${shortId}`), { id: shortId, tele_file_id: fId, timestamp: serverTimestamp() });
        const finalUrl = `${window.location.origin}/api/media?f=${shortId}`;
        
        await update(ref(db, `edu/univ/universities_list/${selection.universityId}/branding`), { [type]: finalUrl });
        setEditingImage(null);
        alert('تم رفع وتحديث الهوية الرقمية بنجاح ✅');
      }
      setUploadingMedia(0);
    };
    xhr.send(formData);
  };

  // Sub-pages
  const [isCreatingQuiz, setIsCreatingQuiz] = useState(false);
  const [editingQuizData, setEditingQuizData] = useState<any>(null);
  const [isManagingSchedule, setIsManagingSchedule] = useState(false);
  const [isStreaming, setIsStreaming] = useState<any>(null);

  // 1. Initial Load: Fetch Universities (Only once on mount)
  useEffect(() => {
    const uniRef = ref(db, 'edu/univ/universities_list');
    const unsubscribe = onValue(uniRef, (snap) => {
      if (snap.exists()) {
        const allUnis = Object.values(snap.val());
        setUniversities(isGlobalAdmin ? allUnis : allUnis.filter((u: any) => u.university_id === userData?.university_data?.university_id));
      }
    });
    return () => unsubscribe();
  }, [isGlobalAdmin]); // Only re-run if admin status changes

  // Fetch Teachers for assignment
  useEffect(() => {
    if (adminMode === 'supervisor' && allTeachers.length === 0) {
        const teachersQuery = query(ref(db, 'sys/users/profiles'), orderByChild('is_type'), equalTo('tetcher'));
        get(teachersQuery).then((snap) => {
            if (snap.exists()) {
                setAllTeachers(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
            }
        });
    }
  }, [adminMode]);

  // Fetch Global Settings for Uni/College
  useEffect(() => {
    if (adminMode === 'settings' && selection.universityId) {
        const configRef = ref(db, `edu/univ/config/${selection.universityId}/mission`);
        get(configRef).then((snap) => {
            if (snap.exists()) setGlobalConfig(snap.val());
        });

        const newsRef = ref(db, `edu/univ/config/${selection.universityId}/news`);
        onValue(newsRef, (snap) => {
            if (snap.exists()) {
                setNewsList(Object.entries(snap.val()).map(([k, v]: any) => ({ id: k, ...v })));
            } else {
                setNewsList([]);
            }
        });
    }
  }, [adminMode, selection.universityId]);

  // 2. Main Data Fetching (Scoped to hubId)
  useEffect(() => {
    if (!isPathSelected) return;
    
    // Set loading only once when path starts
    setLoading(true);

    const unsubscribes = [
        onValue(ref(db, `edu/univ/subjects/${hubId}`), (snap) => {
            let list = snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({id: k, ...v})) : [];
            if (adminMode === 'teacher') {
                list = list.filter(c => c.authorUid === currentUid || c.assigned_teacher === currentUid || assignments[`${hubId}_${c.id}`] === true);
            }
            setSubjectsList(list);
        }),
        onValue(ref(db, `sys/system/logs/university/${hubId}`), (snap) => {
            setLogs(snap.exists() ? Object.values(snap.val()).sort((a:any, b:any) => b.timestamp - a.timestamp) : []);
        }),
        onValue(ref(db, `edu/univ/academic_stats/${hubId}`), (snap) => {
            if (snap.exists()) setAcademicStats(snap.val());
        }),
        onValue(ref(db, `edu/univ/students/${hubId}`), (snap) => {
            setStudentsInHub(snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({id: k, ...v})) : []);
            setLoading(false); // Finish loading here
        })
    ];
    return () => {
        unsubscribes.forEach(unsub => unsub());
    };
  }, [isPathSelected, hubId]); // Only trigger when path actually changes

  // 3. FETCH GRADES
  useEffect(() => {
    if (!isPathSelected || adminMode !== 'results') return;
    const semesterKey = selection.semesterId || 'current';
    const unsubscribe = onValue(ref(db, `edu/univ/grades`), (snap) => {
        const results: any[] = [];
        if (snap.exists()) {
            const allUsersGrades = snap.val();
            Object.keys(allUsersGrades).forEach(userId => {
                const userGrades = allUsersGrades[userId];
                if (userGrades && userGrades[semesterKey]) {
                    results.push({ id: userId, ...userGrades[semesterKey] });
                }
            });
        }
        setAllSemesterResults(results);
    });
    return () => unsubscribe();
  }, [isPathSelected, selection.semesterId, adminMode]);

  // --- Functions ---

  const getGradeColor = (grade: string) => {
      const g = grade ? grade.toUpperCase() : '';
      if (g.startsWith('A')) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
      if (g.startsWith('B')) return 'text-blue-600 bg-blue-50 border-blue-100';
      if (g.startsWith('C')) return 'text-amber-600 bg-amber-50 border-amber-100';
      if (g.startsWith('D')) return 'text-orange-600 bg-orange-50 border-orange-100';
      if (g.startsWith('F')) return 'text-red-600 bg-red-50 border-red-100';
      return 'text-gray-600 bg-gray-50 border-gray-100';
  };

  const createLog = async (action: string, detail: string) => {
    await push(ref(db, `sys/system/logs/university/${hubId}`), { action, detail, user: userData?.display_name || 'مسؤول', timestamp: serverTimestamp() });
  };

  const exportToExcel = () => {
      const headers = ["ID", "Name", "MTA", "MTS", "Status"];
      const rows = allSemesterResults.map(r => [r.student_id, r.student_name, r.MTA, r.MTS, r.status]);
      let csvContent = "data:text/csv;charset=utf-8,\uFEFF" + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csvContent));
      link.setAttribute("download", `results_export_${selection.semesterId}.csv`);
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
          try {
              const content = ev.target?.result as string;
              setJsonText(content);
              validateAndPreview(content);
          } catch (err) { alert("خطأ في قراءة JSON"); }
      };
      reader.readAsText(file);
  };

  const validateAndPreview = (text: string) => {
    try {
        const json = JSON.parse(text);
        let stats = { courses: 0, students: 0, classifications: 0 };
        
        if (json.courses) stats.courses = json.courses.length;
        if (json.students) stats.students = json.students.length;
        if (json.classification) {
            stats.classifications = Object.keys(json.classification).reduce((acc, key) => acc + (json.classification[key]?.length || 0), 0);
        }

        const isValid = json.courses || json.students || json.classification;
        if (!isValid) {
            setValidationStatus({ valid: false, message: "JSON غير متوافق مع الهيكل المطلوب (يجب أن يحتوي على courses أو students أو classification)" });
            return;
        }

        setJsonPayload(json);
        setValidationStatus({ valid: true, message: "JSON صالح وجاهز للحفظ", stats });
    } catch (e) {
        setValidationStatus({ valid: false, message: "تنسيق JSON غير صحيح" });
    }
  };

  const saveAiDataToDatabase = async () => {
    if (!jsonPayload || actionLoading) return;
    setActionLoading(true);
    const semesterKey = selection.semesterId || 'current';
    
    try {
        // 1. Save Courses
        if (jsonPayload.courses && Array.isArray(jsonPayload.courses)) {
            for (const course of jsonPayload.courses) {
                const courseId = course.course_code || push(ref(db, `edu/univ/subjects/${hubId}`)).key;
                await update(ref(db, `edu/univ/subjects/${hubId}/${courseId}`), {
                    course_code: course.course_code,
                    title: course.course_name,
                    credit_hours: course.credit_hours,
                    updatedAt: serverTimestamp()
                });
            }
        }

        // 2. Save Students Results
        if (jsonPayload.students && Array.isArray(jsonPayload.students)) {
            for (const res of jsonPayload.students) {
                const studentId = res.student_id;
                if (!studentId) continue;
                
                // Detailed Grade Save
                await set(ref(db, `edu/univ/grades/${studentId}/${semesterKey}`), { 
                    ...res, 
                    publishedAt: serverTimestamp(), 
                    hub_id: hubId 
                });
                
                // Meta Update
                await update(ref(db, `edu/univ/student_meta/${studentId}`), { 
                    name: res.student_name,
                    status: res.status,
                    MTA: res.MTA || null,
                    MTS: res.MTS || null,
                    lastUpdated: serverTimestamp() 
                });
            }
        }

        // 3. Save Classifications
        if (jsonPayload.classification) {
            await set(ref(db, `edu/univ/classifications/${hubId}/${semesterKey}`), {
                ...jsonPayload.classification,
                updatedAt: serverTimestamp()
            });
        }

        await createLog('تحديث بيانات AI', `تم استيراد ${validationStatus?.stats?.students || 0} طالب و ${validationStatus?.stats?.courses || 0} مقرر و ${validationStatus?.stats?.classifications || 0} تصنيف`);
        alert("تم حفظ البيانات وتصنيف الطلاب بنجاح! ✅");
        setResultsViewMode('table');
        setJsonPayload(null);
        setJsonText('');
        setValidationStatus(null);
    } catch (err) {
        alert("حدث خطأ أثناء الحفظ: " + (err as Error).message);
    } finally {
        setActionLoading(false);
    }
  };

  const copyAiPrompt = () => {
    const prompt = `قم بتحليل ملف PDF المرفق والذي يحتوي على جدول مقررات الفصل الدراسي وجدول نتائج الطلاب، ثم استخرج جميع البيانات وأعدها بصيغة JSON نظيفة وصالحة برمجياً (Valid JSON) بدون أي شرح أو نص إضافي خارج JSON.

أولاً: من جدول مقررات الفصل الدراسي استخرج لكل مقرر:
course_code : رمز المقرر
course_name : اسم المقرر
credit_hours : عدد الساعات

ثانياً: من جدول النتائج استخرج لكل طالب:
student_id : رقم التسجيل (الرقم الجامعي)
student_name : اسم الطالب
subjects : قائمة تحتوي على (course_code, course_name, grade)
NF : ن ف
SF : س ف
NK : ن ك
SK : س ك
MTA : م ت ا
MTS : م ت س
MF : م ف
MTH : م ت ح
status : الحالة كما هي مكتوبة

ثالثاً: أنشئ كائن classification يحتوي على القوائم التالية:
honor_list (قائمة الشرف)
first_warning (مرشحون لإنذار أول)
second_warning (مرشحون لإنذار ثاني)
repeat_candidates (مرشحون للإعادة)
final_dismissal (فصل نهائي)
dismissal_candidates (مرشحون للفصل)
suspended_two_semesters_fail (علقت دراستهم لفصلين – رسوب مكرر)
suspended_two_semesters_cheating (علقت دراستهم لفصلين – غش)
exam_suspended_two_semesters (علقت امتحاناتهم لفصلين)
withdrawn_students (منسحبون)
low_credit_under_12 (عدد ساعاتهم أقل من 12)

كل قائمة تحتوي فقط على:
student_id
student_name

يجب أن يكون الإخراج النهائي بصيغة JSON واحدة تحتوي على:
courses
students
classification

التزم بما يلي:
لا تضف أي نص خارج JSON.
استخدم null للقيم غير الموجودة.
لا تفسر البيانات ولا تعدلها، فقط استخرجها كما هي من PDF.
تأكد من أن JSON صالح وقابل للاستخدام برمجياً.`;

    navigator.clipboard.writeText(prompt);
    alert("تم نسخ البرومبت بنجاح! 🚀 قم بإرفاق ملف الـ PDF وإرساله لـ AI مع هذا البرومبت.");
  };

  const showExampleJson = () => {
    const example = {
      "courses": [
        { "course_code": "CS101", "course_name": "مقدمة في البرمجة", "credit_hours": 3 }
      ],
      "students": [
        {
          "student_id": "2024001",
          "student_name": "محمد أحمد علي",
          "subjects": [{ "course_code": "CS101", "course_name": "مقدمة في البرمجة", "grade": "A" }],
          "NF": 15, "SF": 18, "NK": 45, "SK": 50, "MTA": 3.85, "MTS": 3.90, "MF": 90, "MTH": 85,
          "status": "ناجح"
        }
      ],
      "classification": {
        "honor_list": [{ "student_id": "2024001", "student_name": "محمد أحمد علي" }],
        "first_warning": [],
        "second_warning": []
      }
    };
    setJsonText(JSON.stringify(example, null, 2));
    validateAndPreview(JSON.stringify(example));
  };

  const processJsonBulkUpload = async () => {
      if (!jsonPayload || actionLoading) return;
      setActionLoading(true);
      const semesterKey = selection.semesterId || 'current';
      try {
          if (jsonPayload.studies) await set(ref(db, `edu/univ/academic_stats/${hubId}`), { ...jsonPayload.studies, updatedAt: serverTimestamp() });
          for (const res of (jsonPayload.results || jsonPayload.students)) {
              const studentId = res.student_id || res.studentId || res.id;
              await set(ref(db, `edu/univ/grades/${studentId}/${semesterKey}`), { ...res, publishedAt: serverTimestamp(), hub_id: hubId });
              await update(ref(db, `edu/univ/student_meta/${studentId}`), { MTA: res.MTA || res.sgpa, MTS: res.MTS || res.cgpa, status: res.status, name: res.student_name || res.name, lastUpdated: serverTimestamp() });
          }
          await createLog('رفع نتائج', `رفع ملف JSON لعدد ${jsonPayload.results?.length || jsonPayload.students?.length} طالب`);
          setUploadStep(1); setJsonPayload(null); setResultsViewMode('table');
      } catch (err) { alert("خطأ في المعالجة"); } finally { setActionLoading(false); }
  };

  const handleEditContent = (item: any) => {
      if (subTab === 'exams') {
          setEditingQuizData(item);
          setIsCreatingQuiz(true);
      } else {
          setModalData({ ...item, subjectId: modalData.subjectId, subjectName: modalData.subjectName });
          setModalType(`add_${subTab}`);
          setShowModal(true);
      }
  };

  const handleDeleteContent = async (item: any) => {
      if(teacherRole === 'viewer' || !confirm('حذف نهائي؟')) return;
      let path = subTab === 'schedule' ? `edu/univ/schedules/${hubId}/${item.id}` : `edu/univ/subjects/${hubId}/${modalData.subjectId}/${subTab}/${item.id}`;
      await remove(ref(db, path));
      await createLog(`حذف ${subTab}`, `تم حذف عنصر من ${modalData.subjectName}`);
  };

  const handleSaveContent = async () => {
    if (actionLoading) return;
    
    const targetTab = subTab;
    
    // Validation
    if (modalType.startsWith('add_') && modalType !== 'add_uni_subject' && modalType !== 'add_dept' && modalType !== 'add_batch') {
        if (!modalData.title) return alert('يرجى إدخال العنوان');
    }

    setActionLoading(true);
    const uIdFinal = selection.universityId;
    const cIdFinal = selection.collegeId;

    try {
      if (modalType === 'add_uni_subject') {
        const payload = { name: modalData.name, code: modalData.id || modalData.code || '', createdAt: serverTimestamp(), authorUid: currentUid };
        const newRef = modalData.id ? ref(db, `edu/univ/subjects/${hubId}/${modalData.id}`) : push(ref(db, `edu/univ/subjects/${hubId}`));
        await set(newRef, payload);
      } else if (modalType === 'add_dept') {
        const deptId = modalData.id.trim().toLowerCase().replace(/\s+/g, '_');
        await update(ref(db, `edu/univ/universities_list/${uIdFinal}/colleges/${cIdFinal}/department/${deptId}`), {
            department_id: deptId,
            department_name: modalData.name
        });
      } else if (modalType === 'add_batch') {
        const bId = modalData.id.trim().toLowerCase().replace(/\s+/g, '_');
        await update(ref(db, `edu/univ/universities_list/${uIdFinal}/colleges/${cIdFinal}/department/${modalData.deptId}/batches/${bId}`), {
            batch_id: bId,
            batch_name: modalData.name
        });
      } else {
        const payload = { 
            ...modalData, 
            authorUid: currentUid, 
            createdAt: modalData.createdAt || serverTimestamp(), 
            author: userData?.display_name || 'الدكتور',
            updatedAt: serverTimestamp(),
            status: modalData.status || 'active',
            views: modalData.views || 0
        };
        if (modalData.id) {
            await update(ref(db, `edu/univ/subjects/${hubId}/${modalData.subjectId}/${targetTab}/${modalData.id}`), payload);
        } else {
            await push(ref(db, `edu/univ/subjects/${hubId}/${modalData.subjectId}/${targetTab}`), payload);
        }
      }
      setShowModal(false);
      setModalData({});
      await createLog(`حفظ ${modalType}`, `تم تحديث ${modalData.title || modalData.name || 'عنصر'} في ${modalData.subjectName || 'النظام'}`);
    } catch (e) { console.error(e); alert("حدث خطأ في الحفظ"); } finally { setActionLoading(false); }
  };

  // --- Views ---

  const ResultsView = () => {
    return (
      <AcademicResultsManager 
        hubId={hubId} 
        context={selection} 
        userRole={isGlobalAdmin ? 'owner' : (userData?.admin_role === 'dean' || userData?.admin_role === 'vice_dean') ? 'dean' : 'staff'}
      />
    );
  };

  if (isCreatingQuiz) return <CreateQuizPage onBack={() => { setIsCreatingQuiz(false); setEditingQuizData(null); }} userData={userData} additionalMetadata={{ hubId, subjectId: modalData.subjectId, author: userData?.display_name || 'مشرف', authorUid: currentUid }} quizData={editingQuizData} />;
  if (isManagingSchedule) return <ScheduleManagerPage onBack={() => setIsManagingSchedule(false)} hubId={hubId} context="university" />;
  if (isStreaming) return <LiveStreamDashboard onBack={() => setIsStreaming(null)} streamData={isStreaming} hubId={hubId} userData={userData} />;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 relative overflow-y-auto no-scrollbar text-right" dir={dir}>
      {/* Dynamic Header */}
      <div className="bg-gray-900 text-white p-6 pt-10 rounded-b-[3.5rem] shadow-2xl sticky top-0 z-40 overflow-hidden text-right border-b-4 border-primary/20">
         <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none text-right"><Building2 className="w-64 -ml-20 -mt-10 rotate-12 text-primary" /></div>
         <div className="flex justify-between items-center mb-8 relative z-10 text-right">
            <div className="flex gap-2 text-right">
               <button onClick={isPathSelected ? (adminMode === 'selection' ? () => { setIsPathSelected(false); } : () => setAdminMode('selection')) : onBack} className="p-3 bg-white/10 rounded-2xl hover:bg-white/20 transition-all text-right shadow-sm"><ArrowRight className="w-6 h-6 rotate-180" /></button>
               <button onClick={() => { if(confirm('تسجيل الخروج من النظام؟')) { localStorage.removeItem('classedu_user'); window.location.reload(); } }} className="p-3 bg-red-500/20 text-red-400 rounded-2xl hover:bg-red-500 hover:text-white transition-all text-right shadow-sm"><LogOut className="w-6 h-6" /></button>
            </div>
            <div className="text-right">
               <h1 className="text-2xl font-black text-right tracking-tight leading-none">إدارة الجامعة</h1>
               <div className="flex items-center justify-end gap-2 mt-2 text-right">
                  <p className="text-[9px] text-primary font-black uppercase tracking-[0.2em] text-right">
                      {adminMode === 'results' ? 'شؤون النتائج' : adminMode === 'supervisor' ? 'إشراف المسار' : adminMode === 'settings' ? 'الإعدادات العامة' : 'الرئيسية'}
                  </p>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse shadow-[0_0_10px_primary] text-right"></div>
               </div>
            </div>
         </div>
      </div>

      <div className="p-4 text-right">
         {loading ? (
             <div className="py-40 text-center flex flex-col items-center justify-center text-right opacity-50">
                 <Loader2 className="w-14 h-14 animate-spin text-primary mb-6 text-right" />
                 <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.3em] text-right tracking-[0.2em]">Synchronizing Academic Data...</p>
             </div>
         ) : (
            <div className="text-right animate-fade-in">
                {!isPathSelected ? (
                  <PathSelector 
                    universities={universities}
                    selection={selection}
                    setSelection={setSelection}
                    isGlobalAdmin={isGlobalAdmin}
                    userData={userData}
                    setIsPathSelected={setIsPathSelected}
                    setAdminMode={setAdminMode}
                  />
                ) : (
                    <div className="text-right">
                        {modalData.subjectId ? (
                          <SubjectContentDetailView 
                            modalData={modalData}
                            setModalData={setModalData}
                            subTab={subTab}
                            setSubTab={setSubTab}
                            teacherRole={teacherRole}
                            isUniAdmin={isUniAdmin}
                            currentUid={currentUid}
                            hubId={hubId}
                            setModalType={setModalType}
                            setShowModal={setShowModal}
                            setIsCreatingQuiz={setIsCreatingQuiz}
                            setEditingQuizData={setEditingQuizData}
                            handleEditContent={handleEditContent}
                            handleDeleteContent={handleDeleteContent}
                          />
                        ) : (
                          <>
                            {adminMode === 'selection' && (
                              <ModeSelectionView 
                                setAdminMode={setAdminMode}
                                selection={selection}
                                isUniAdmin={isUniAdmin}
                              />
                            )} 
                            {adminMode === 'settings' && (
                                <div className="space-y-6 animate-fade-in text-right">
                                    <div className="p-8 bg-white dark:bg-gray-800 rounded-[3.5rem] border shadow-sm text-right border-gray-100 dark:border-gray-700">
                                        <div className="flex items-center gap-3 justify-end mb-10 border-b dark:border-gray-700 pb-6">
                                            <div className="text-right">
                                                <h3 className="font-black text-lg">تخصيص هوية المسار</h3>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase">Mission & Vision Settings</p>
                                            </div>
                                            <WandIcon className="w-7 h-7 text-indigo-500" />
                                        </div>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-4 uppercase">الرسالة التعريفية (Welcome Message)</label>
                                                <textarea value={globalConfig.text || ''} onChange={e => setGlobalConfig({...globalConfig, text: e.target.value})} className="w-full p-6 bg-gray-50 dark:bg-gray-950 rounded-[2.5rem] text-xs font-black border-2 border-transparent focus:border-primary outline-none h-32 resize-none shadow-inner transition-all text-right" placeholder="اكتب رسالة ترحيبية تظهر للطلاب في واجهتهم الرئيسية..." />
                                            </div>
                                            <div>
                                                <label className="block text-right text-[10px] font-black text-gray-400 mb-2 mr-4 uppercase">رؤية الكلية (College Vision)</label>
                                                <textarea value={globalConfig.vision || ''} onChange={e => setGlobalConfig({...globalConfig, vision: e.target.value})} className="w-full p-6 bg-gray-50 dark:bg-gray-950 rounded-[2.5rem] text-xs font-black border-2 border-transparent focus:border-primary outline-none h-32 resize-none shadow-inner transition-all text-right" placeholder="اكتب رؤية الكلية أو القسم هنا..." />
                                            </div>
                                        </div>
                                        <button onClick={() => { update(ref(db, `edu/univ/config/${selection.universityId}/mission`), globalConfig); alert('تم تحديث البيانات بنجاح ✅'); }} className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-indigo-600/30 active:scale-95 transition-all mt-6">حفظ وتحديث الهوية</button>
                                    </div>

                                    <div className="p-8 bg-white dark:bg-gray-800 rounded-[3.5rem] border shadow-sm text-right border-gray-100 dark:border-gray-700">
                                        <div className="flex items-center gap-3 justify-end mb-6">
                                            <div className="text-right">
                                                <h3 className="font-black text-sm">الهوية الرقمية والأختام</h3>
                                                <p className="text-[9px] text-gray-400 font-bold uppercase">Institutional Branding & Stamps</p>
                                            </div>
                                            <ShieldCheck className="w-6 h-6 text-emerald-500" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-3">
                                                <p className="text-[9px] font-black text-gray-400 mr-2 uppercase">الشعار الرسمي</p>
                                                <div className="aspect-square bg-gray-50 dark:bg-gray-950 rounded-[2.5rem] border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center p-4 relative group overflow-hidden">
                                                    {brandingData.logo ? (
                                                        <img src={brandingData.logo} className="w-full h-full object-contain" alt="Uni Logo" />
                                                    ) : <ImageIcon className="w-8 h-8 text-gray-300" />}
                                                    <button 
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2"
                                                    >
                                                        <CloudUpload className="w-5 h-5" />
                                                        <span className="text-[10px] font-black">تغيير</span>
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="space-y-3">
                                                <p className="text-[9px] font-black text-gray-400 mr-2 uppercase">الختم الرقمي</p>
                                                <div className="aspect-square bg-gray-50 dark:bg-gray-950 rounded-[2.5rem] border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center p-4 relative group overflow-hidden">
                                                    {brandingData.stamp ? (
                                                        <img src={brandingData.stamp} className="w-full h-full object-contain" alt="Uni Stamp" />
                                                    ) : <ShieldCheck className="w-8 h-8 text-gray-300" />}
                                                    <button 
                                                        onClick={() => {
                                                            const input = document.createElement('input');
                                                            input.type = 'file';
                                                            input.accept = 'image/*';
                                                            input.onchange = (e: any) => {
                                                                const file = e.target.files[0];
                                                                if (file) {
                                                                    const reader = new FileReader();
                                                                    reader.onload = () => setEditingImage({ file, type: 'stamp', previewUrl: reader.result as string, scale: 1, removeBg: false });
                                                                    reader.readAsDataURL(file);
                                                                }
                                                            };
                                                            input.click();
                                                        }}
                                                        className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2"
                                                    >
                                                        <CloudUpload className="w-5 h-5" />
                                                        <span className="text-[10px] font-black">تغيير</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <input 
                                            type="file" 
                                            ref={fileInputRef} 
                                            className="hidden" 
                                            accept="image/*" 
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = () => setEditingImage({ file, type: 'logo', previewUrl: reader.result as string, scale: 1, removeBg: false });
                                                    reader.readAsDataURL(file);
                                                }
                                            }} 
                                        />
                                    </div>

                                    <div className="p-8 bg-white dark:bg-gray-800 rounded-[3.5rem] border shadow-sm text-right border-gray-100 dark:border-gray-700">
                                        <div className="flex items-center gap-3 justify-end mb-6">
                                            <div className="text-right">
                                                <h3 className="font-black text-sm">شريط الأخبار (Live News)</h3>
                                                <p className="text-[9px] text-gray-400 font-bold uppercase">Dynamic Notification Feed</p>
                                            </div>
                                            <Megaphone className="w-6 h-6 text-primary" />
                                        </div>
                                        <div className="flex gap-2 mb-6">
                                            <input type="text" value={newNewsText} onChange={e => setNewNewsText(e.target.value)} placeholder="اكتب خبراً جديداً للطلاب..." className="flex-1 p-4 bg-gray-50 dark:bg-gray-950 border-none rounded-2xl text-xs font-bold outline-none text-right shadow-inner" />
                                            <button onClick={() => { if(newNewsText) { push(ref(db, `edu/univ/config/${selection.universityId}/news`), { text: newNewsText, active: true, date: Date.now() }); setNewNewsText(''); } }} className="bg-primary text-white p-4 px-8 rounded-2xl text-xs font-black shadow-lg active:scale-95">إضافة</button>
                                        </div>
                                        <div className="space-y-3">
                                            {newsList.map(item => (
                                                <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl group border border-transparent hover:border-red-100 transition-all">
                                                    <button onClick={() => remove(ref(db, `edu/univ/config/${selection.universityId}/news/${item.id}`))} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4" /></button>
                                                    <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 text-right flex-1 truncate pr-4">{item.text}</span>
                                                </div>
                                            ))}
                                            {newsList.length === 0 && <p className="text-center py-10 text-[10px] text-gray-300 font-bold">لا توجد أخبار منشورة حالياً</p>}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {adminMode === 'results' && <ResultsView />}
                            {adminMode === 'supervisor' && (
                              <SupervisorView 
                                activeTab={activeTab}
                                setActiveTab={setActiveTab}
                                isUniAdmin={isUniAdmin}
                                subjectsList={subjectsList}
                                allTeachers={allTeachers}
                                setModalType={setModalType}
                                setModalData={setModalData}
                                setShowModal={setShowModal}
                                setIsManagingSchedule={setIsManagingSchedule}
                                hubId={hubId}
                                setSubTab={setSubTab}
                              />
                            )}
                            {adminMode === 'teacher' && (
                              <TeacherDashboardView 
                                subjectsList={subjectsList}
                                setModalData={setModalData}
                                setSubTab={setSubTab}
                              />
                            )} 
                          </>
                        )}
                    </div>
                )}
            </div>
         )}
      </div>

      {/* IMAGE ENHANCEMENT STUDIO MODAL */}
      {editingImage && (
         <BrandingProcessor 
            editingImage={editingImage}
            setEditingImage={setEditingImage}
            uploadingMedia={uploadingMedia}
            handleMediaUpload={handleMediaUpload}
         />
      )}

      {/* Advanced OFFICIAL Student Result Card (Transcript) */}
      {selectedStudentForDetail && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl text-right overflow-y-auto" onClick={() => setSelectedStudentForDetail(null)}>
              <div ref={printableAreaRef} className="bg-white dark:bg-gray-900 w-full max-w-[340px] rounded-[3rem] p-6 shadow-2xl animate-scale-in relative text-right my-auto border-4 border-gray-50 dark:border-gray-800" onClick={e => e.stopPropagation()}>
                  
                  {/* OFFICIAL HEADER (Compact) */}
                  <div className="flex justify-between items-start mb-6 border-b border-dashed border-gray-100 dark:border-gray-800 pb-4 relative">
                      <div className="text-right flex-1 pr-2">
                          <h2 className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1 leading-none">Academic Transcript</h2>
                          <h3 className="text-[12px] font-black text-primary leading-tight">جامعة {universities.find(u => u.university_id === selection.universityId)?.university_name || 'الأكاديمية'}</h3>
                          <p className="text-[8px] text-gray-400 font-bold mt-1 uppercase tracking-tighter leading-none">Student Affairs Department</p>
                      </div>
                      <div className="flex gap-1.5 items-center shrink-0">
                          <div className="w-10 h-10 bg-primary/5 rounded-xl flex items-center justify-center p-2 border border-primary/10 shadow-inner">
                              <img src="/icons/icon.png" className="w-full h-full object-contain" alt="ClassEdu" />
                          </div>
                      </div>
                  </div>

                  {/* STUDENT BIO (Compact) */}
                  <div className="text-center mb-6">
                      <div className="w-20 h-20 bg-gradient-to-br from-primary/10 to-primary/5 rounded-[2rem] flex items-center justify-center mx-auto mb-3 text-primary shadow-lg border-2 border-white dark:border-gray-800 relative overflow-hidden">
                          <User className="w-10 h-10" />
                          <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full border-2 border-white dark:border-gray-900 shadow-md"><Check className="w-3 h-3" /></div>
                      </div>
                      <h2 className="text-lg font-black text-gray-800 dark:text-white mb-1 tracking-tight leading-none">{selectedStudentForDetail.student_name || selectedStudentForDetail.name}</h2>
                      <p className="text-xs text-gray-400 font-black uppercase tracking-widest mb-4">{selectedStudentForDetail.student_id || selectedStudentForDetail.studentId}</p>
                      
                      <div className="flex flex-wrap justify-center gap-2">
                          <span className="px-4 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-[9px] font-black text-gray-600 dark:text-gray-300 uppercase border dark:border-gray-700 shadow-sm">{selectedStudentForDetail.status || 'مستمر'}</span>
                          <span className="px-4 py-1.5 bg-primary/10 rounded-xl text-[9px] font-black text-primary border border-primary/10 shadow-sm uppercase">الدفعة: {selection.batchId}</span>
                      </div>
                  </div>

                  {/* GPA METRICS (Expanded for NF, SF, NK, SK, MTA, MTS) */}
                  <div className="grid grid-cols-3 gap-2 mb-6 text-[9px] font-black">
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center border dark:border-gray-700">
                          <span className="block text-gray-400 mb-1">MTA</span>
                          <span className="text-primary">{selectedStudentForDetail.MTA || '0.0'}</span>
                      </div>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center border dark:border-gray-700">
                          <span className="block text-gray-400 mb-1">MTS</span>
                          <span className="text-primary">{selectedStudentForDetail.MTS || '0.0'}</span>
                      </div>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center border dark:border-gray-700">
                          <span className="block text-gray-400 mb-1">MF</span>
                          <span className="text-primary">{selectedStudentForDetail.MF || '0'}</span>
                      </div>
                      <div className="p-3 bg-primary/5 rounded-xl text-center border border-primary/10">
                          <span className="block text-gray-400 mb-1">NF</span>
                          <span>{selectedStudentForDetail.NF || '0'}</span>
                      </div>
                      <div className="p-3 bg-primary/5 rounded-xl text-center border border-primary/10">
                          <span className="block text-gray-400 mb-1">NK</span>
                          <span>{selectedStudentForDetail.NK || '0'}</span>
                      </div>
                      <div className="p-3 bg-primary/5 rounded-xl text-center border border-primary/10">
                          <span className="block text-gray-400 mb-1">SF</span>
                          <span>{selectedStudentForDetail.SF || '0'}</span>
                      </div>
                  </div>

                  {/* DETAILED GRADE LIST */}
                  <div className="bg-gray-50/50 dark:bg-gray-950/50 rounded-[2rem] border border-gray-100 dark:border-gray-800 overflow-hidden mb-6 shadow-inner">
                      <div className="p-3 bg-white dark:bg-gray-900 border-b dark:border-gray-800 flex justify-between items-center text-right shadow-sm">
                          <span className="text-[8px] font-black bg-gray-50 dark:bg-gray-800 text-gray-400 px-2 py-0.5 rounded-lg border dark:border-gray-700">SK: {selectedStudentForDetail.SK || '0'}</span>
                          <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">بيان الدرجات</h3>
                      </div>
                      <div className="divide-y dark:divide-gray-800 text-right max-h-[250px] overflow-y-auto no-scrollbar">
                          {selectedStudentForDetail.subjects?.map((sub: any, idx: number) => (
                              <div key={idx} className="p-3.5 flex justify-between items-center hover:bg-white dark:hover:bg-gray-900 transition-all group">
                                  <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center border transition-all shadow-sm shrink-0 ${getGradeColor(sub.grade)}`}>
                                      <span className="text-sm font-black leading-none">{sub.grade}</span>
                                  </div>
                                  <div className="text-right flex-1 pr-4">
                                      <p className="text-[11px] font-black text-gray-800 dark:text-white mb-0.5 leading-tight">{sub.course_name || sub.name}</p>
                                      <div className="flex items-center gap-2 justify-end">
                                          <span className="text-[8px] font-black text-gray-400 font-mono tracking-tighter uppercase">{sub.course_code || sub.code}</span>
                                      </div>
                                  </div>
                              </div>
                          ))}
                          {(!selectedStudentForDetail.subjects || selectedStudentForDetail.subjects.length === 0) && (
                              <p className="p-4 text-center text-[10px] text-gray-400">لا توجد تفاصيل مواد</p>
                          )}
                      </div>
                  </div>

                  {/* ACTION BAR (Compact) */}
                  <div className="flex gap-2.5">
                      <button onClick={() => window.print()} className="flex-1 py-4 bg-gray-900 text-white rounded-2xl active:scale-95 transition-all flex items-center justify-center gap-2 font-black text-xs shadow-xl hover:brightness-110">
                          <Printer className="w-4 h-4" /> طباعة
                      </button>
                      <button onClick={() => alert('يمكنك الآن تصوير الشاشة (Screenshot) للمشاركة')} className="p-4 bg-primary/10 text-primary rounded-2xl active:scale-95 transition-all border-2 border-primary/10 hover:bg-primary/20">
                          <Share2 className="w-5 h-5" />
                      </button>
                  </div>

                  <div className="mt-6 pt-4 border-t border-dashed dark:border-gray-800 text-center opacity-50">
                      <p className="text-[7px] text-gray-400 font-black uppercase tracking-[0.2em]">Verified by ClassEdu • {hubId.slice(-8).toUpperCase()}</p>
                  </div>
              </div>
          </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-8 shadow-2xl animate-slide-up relative border-t-8 border-primary max-h-[85vh] overflow-y-auto no-scrollbar">
            <button onClick={() => setShowModal(false)} className="absolute top-6 left-6 p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-red-50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            <div className="space-y-5">
              {modalType === 'assign_teacher' ? (
                  <div className="space-y-6 text-right">
                      <div className="bg-primary/5 p-4 rounded-2xl text-right border border-primary/10">
                          <p className="text-xs font-black text-primary">تعيين دكتور/محاضر لمادة: {modalData.subjectName}</p>
                      </div>
                      <div className="space-y-2">
                          <label className="block text-right text-[10px] font-black text-gray-400 mb-1 mr-2 uppercase">اختر المحاضر</label>
                          <select 
                              value={modalData.teacherId || ''} 
                              onChange={e => setModalData({...modalData, teacherId: e.target.value})}
                              className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none shadow-inner dark:text-white"
                          >
                              <option value="">-- اختر من القائمة --</option>
                              {allTeachers.map(t => (
                                  <option key={t.id} value={t.user_id || t.id}>{t.display_name} (@{t.username})</option>
                              ))}
                          </select>
                      </div>
                      <button 
                        onClick={async () => {
                            if(!modalData.teacherId) return alert('يرجى اختيار معلم');
                            setActionLoading(true);
                            await update(ref(db, `edu/univ/subjects/${hubId}/${modalData.subjectId}`), { assigned_teacher: modalData.teacherId });
                            await createLog('تعيين محاضر', `تم تعيين د. ${allTeachers.find(t=> (t.user_id||t.id) === modalData.teacherId)?.display_name} لمادة ${modalData.subjectName}`);
                            setActionLoading(false);
                            setShowModal(false);
                        }} 
                        disabled={actionLoading}
                        className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"
                      >
                          {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserCheck className="w-5 h-5" />}
                          <span>تأكيد التعيين</span>
                      </button>
                  </div>
              ) : (modalType === 'add_uni_subject' || modalType === 'add_dept' || modalType === 'add_batch') ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4 text-right">
                      {modalType === 'add_uni_subject' ? 'إضافة مقرر جديد' : modalType === 'add_dept' ? 'إضافة قسم جديد' : 'إضافة دفعة جديدة'}
                  </h2>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">الاسم</label><input type="text" value={modalData.name || ''} onChange={e => setModalData({...modalData, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-right text-sm font-bold border outline-none focus:border-primary dark:text-white" placeholder="الاسم هنا..." /></div>
                  <div><label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase">المعرف (ID يدوي)</label><input type="text" value={modalData.id || ''} onChange={e => setModalData({...modalData, id: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl text-left font-mono text-sm border outline-none dark:text-white" placeholder="id_example" /></div>
                  <button onClick={handleSaveContent} disabled={actionLoading || !modalData.name || !modalData.id} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">{actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}<span>حفظ البيانات</span></button>
                </div>
              ) : (
                <div className="space-y-5 text-right">
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4">
                      {modalType === 'add_lessons' ? 'إضافة محاضرة' : 
                       modalType === 'add_assignments' ? 'إضافة تكليف' : 
                       modalType === 'add_live' ? 'جدولة بث مباشر' :
                       modalType === 'add_schedule' ? 'إضافة حصة/قاعة' :
                       modalType === 'add_documents' ? 'رفع مرجع' : 'إضافة محتوى'}
                  </h2>
                  
                  <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">العنوان</label>
                      <input type="text" value={modalData.title || ''} onChange={e => setModalData({...modalData, title: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-sm font-bold border-2 border-transparent focus:border-primary outline-none dark:text-white" placeholder="اكتب العنوان هنا..." />
                  </div>

                  {modalType === 'add_lessons' && (
                      <div>
                          <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">رابط الفيديو (YouTube/Cloud)</label>
                          <input type="text" value={modalData.videoUrl || ''} onChange={e => setModalData({...modalData, videoUrl: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-left font-mono text-xs border-2 border-transparent focus:border-primary outline-none dark:text-white" placeholder="https://..." />
                      </div>
                  )}

                  {modalType === 'add_assignments' && (
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5">تاريخ التسليم</label>
                              <input type="date" value={modalData.dueDate || ''} onChange={e => setModalData({...modalData, dueDate: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none dark:text-white" />
                          </div>
                          <div>
                              <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5">الدرجة</label>
                              <input type="number" value={modalData.points || 10} onChange={e => setModalData({...modalData, points: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center text-sm font-black border-none outline-none dark:text-white" />
                          </div>
                      </div>
                  )}

                  {modalType === 'add_live' && (
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5">المنصة</label>
                              <select value={modalData.platform || 'zoom'} onChange={e => setModalData({...modalData, platform: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none dark:text-white">
                                  <option value="zoom">Zoom</option>
                                  <option value="meet">Google Meet</option>
                                  <option value="youtube">YouTube Live</option>
                              </select>
                          </div>
                          <div>
                              <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5">الوقت</label>
                              <input type="datetime-local" value={modalData.startTime || ''} onChange={e => setModalData({...modalData, startTime: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-[10px] font-bold border-none outline-none dark:text-white" />
                          </div>
                      </div>
                  )}

                  {modalType === 'add_schedule' && (
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5">اليوم</label>
                              <select value={modalData.day || 'الأحد'} onChange={e => setModalData({...modalData, day: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none dark:text-white">
                                  {['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'].map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5">رقم القاعة</label>
                              <input type="text" value={modalData.room || ''} onChange={e => setModalData({...modalData, room: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-center text-sm font-black border-none outline-none dark:text-white" placeholder="G-101" />
                          </div>
                      </div>
                  )}

                  <div>
                      <label className="block text-right text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">وصف إضافي</label>
                      <textarea value={modalData.description || ''} onChange={e => setModalData({...modalData, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-950 rounded-2xl text-right text-xs font-bold border-none outline-none h-24 resize-none dark:text-white shadow-inner" placeholder="اكتب تفاصيل أو ملاحظات للطلاب..." />
                  </div>

                  <div className="pt-4 border-t dark:border-gray-800">
                      <button onClick={handleSaveContent} disabled={actionLoading || !modalData.title} className="w-full py-5 bg-primary text-white rounded-[2rem] font-black shadow-2xl shadow-primary/30 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50">
                          {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                          <span>{modalData.id ? 'تحديث البيانات' : 'نشر المحتوى الآن'}</span>
                      </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniDashboardAdmin;
