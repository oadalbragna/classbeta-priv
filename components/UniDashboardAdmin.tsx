import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, AlertTriangle, Archive as ArchiveIcon, ArrowLeft, ArrowRight, Award, BarChart3, Bell, Book, BookOpen, Briefcase, Building2, Calculator, Calendar, Check, CheckCircle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, CloudUpload, Code, Crown, Download, DownloadCloud, Edit3, ExternalLink, Eye, File as FileIcon, FileCheck, FileJson, FilePlus, FileSpreadsheet, FileText, FileText as FileIconAlt, Filter, Frown, Gamepad2, GraduationCap, History as HistoryIcon, Image as ImageIcon, Info, Layers, LayoutGrid, Library, Lightbulb, LineChart, Link as LinkIcon, ListChecks, Loader2, Lock, LogOut, Mail, MapPin, Megaphone, MessageSquare, Mic, Monitor, MoreVertical, Palette, Paperclip, PenTool, PieChart, PlayCircle, Plus, Printer, Radio, Save, School, Search, Send, Settings, Share2, ShieldAlert, ShieldCheck, Smile, Sparkles, Star, StickyNote, Table, Target, ToggleLeft, ToggleRight, Trash2, TrendingUp, Trophy, UploadCloud, User, UserCheck, UserCog, UserMinus, UserPlus, Users, Video as VideoIcon, Wand2, WandIcon, X } from 'lucide-react';
import { ref, onValue, push, set, remove, serverTimestamp, update, get, query, orderByChild, equalTo } from 'firebase/database';
import { db, auth } from '../firebase';
import { useTheme } from '../contexts/ThemeContext';
import CreateQuizPage from './CreateQuizPage';
import LiveStreamDashboard from './LiveStreamDashboard';
import ScheduleManagerPage from './ScheduleManagerPage';
import AcademicResultsManager from './ARMS/AcademicResultsManager';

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
        onValue(ref(db, `univ/universities_list/${selection.universityId}/branding`), (snap) => {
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
        await update(ref(db, `meta_data/safe_links/${shortId}`), { id: shortId, tele_file_id: fId, timestamp: serverTimestamp() });
        const finalUrl = `${window.location.origin}/api/media?f=${shortId}`;
        
        await update(ref(db, `univ/universities_list/${selection.universityId}/branding`), { [type]: finalUrl });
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
    const uniRef = ref(db, 'univ/universities_list');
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
        const teachersQuery = query(ref(db, 'users/profiles'), orderByChild('is_type'), equalTo('tetcher'));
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
        const configRef = ref(db, `univ/config/${selection.universityId}/mission`);
        get(configRef).then((snap) => {
            if (snap.exists()) setGlobalConfig(snap.val());
        });

        const newsRef = ref(db, `univ/config/${selection.universityId}/news`);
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
        onValue(ref(db, `univ/subjects/${hubId}`), (snap) => {
            let list = snap.exists() ? Object.entries(snap.val()).map(([k, v]: any) => ({id: k, ...v})) : [];
            if (adminMode === 'teacher') {
                list = list.filter(c => c.authorUid === currentUid || c.assigned_teacher === currentUid || assignments[`${hubId}_${c.id}`] === true);
            }
            setSubjectsList(list);
        }),
        onValue(ref(db, `system/logs/university/${hubId}`), (snap) => {
            setLogs(snap.exists() ? Object.values(snap.val()).sort((a:any, b:any) => b.timestamp - a.timestamp) : []);
        }),
        onValue(ref(db, `univ/academic_stats/${hubId}`), (snap) => {
            if (snap.exists()) setAcademicStats(snap.val());
        }),
        onValue(ref(db, `univ/students/${hubId}`), (snap) => {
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
    const unsubscribe = onValue(ref(db, `univ/grades`), (snap) => {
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
    await push(ref(db, `system/logs/university/${hubId}`), { action, detail, user: userData?.display_name || 'مسؤول', timestamp: serverTimestamp() });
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
                const courseId = course.course_code || push(ref(db, `univ/subjects/${hubId}`)).key;
                await update(ref(db, `univ/subjects/${hubId}/${courseId}`), {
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
                await set(ref(db, `univ/grades/${studentId}/${semesterKey}`), { 
                    ...res, 
                    publishedAt: serverTimestamp(), 
                    hub_id: hubId 
                });
                
                // Meta Update
                await update(ref(db, `univ/student_meta/${studentId}`), { 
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
            await set(ref(db, `univ/classifications/${hubId}/${semesterKey}`), {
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
          if (jsonPayload.studies) await set(ref(db, `univ/academic_stats/${hubId}`), { ...jsonPayload.studies, updatedAt: serverTimestamp() });
          for (const res of (jsonPayload.results || jsonPayload.students)) {
              const studentId = res.student_id || res.studentId || res.id;
              await set(ref(db, `univ/grades/${studentId}/${semesterKey}`), { ...res, publishedAt: serverTimestamp(), hub_id: hubId });
              await update(ref(db, `univ/student_meta/${studentId}`), { MTA: res.MTA || res.sgpa, MTS: res.MTS || res.cgpa, status: res.status, name: res.student_name || res.name, lastUpdated: serverTimestamp() });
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
      let path = subTab === 'schedule' ? `univ/schedules/${hubId}/${item.id}` : `univ/subjects/${hubId}/${modalData.subjectId}/${subTab}/${item.id}`;
      await remove(ref(db, path));
      await createLog(`حذف ${subTab}`, `تم حذف عنصر من ${modalData.subjectName}`);
  };

  const handleSaveContent = async () => {
    if (actionLoading) return;
    
    const targetTab = subTab === 'subjects' ? 'lessons' : subTab;
    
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
        const newRef = modalData.id ? ref(db, `univ/subjects/${hubId}/${modalData.id}`) : push(ref(db, `univ/subjects/${hubId}`));
        await set(newRef, payload);
      } else if (modalType === 'add_dept') {
        const deptId = modalData.id.trim().toLowerCase().replace(/\s+/g, '_');
        await update(ref(db, `univ/universities_list/${uIdFinal}/colleges/${cIdFinal}/department/${deptId}`), {
            department_id: deptId,
            department_name: modalData.name
        });
      } else if (modalType === 'add_batch') {
        const bId = modalData.id.trim().toLowerCase().replace(/\s+/g, '_');
        await update(ref(db, `univ/universities_list/${uIdFinal}/colleges/${cIdFinal}/department/${modalData.deptId}/batches/${bId}`), {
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
            await update(ref(db, `univ/subjects/${hubId}/${modalData.subjectId}/${targetTab}/${modalData.id}`), payload);
        } else {
            await push(ref(db, `univ/subjects/${hubId}/${modalData.subjectId}/${targetTab}`), payload);
        }
      }
      setShowModal(false);
      setModalData({});
      await createLog(`حفظ ${modalType}`, `تم تحديث ${modalData.title || modalData.name || 'عنصر'} في ${modalData.subjectName || 'النظام'}`);
    } catch (e) { console.error(e); alert("حدث خطأ في الحفظ"); } finally { setActionLoading(false); }
  };

  // --- Views ---

  const PathSelector = () => {
    const currentUni = universities.find(u => u.university_id === selection.universityId);
    const colleges = currentUni?.colleges ? Object.values(currentUni.colleges) : [];
    const currentCol = colleges.find((c: any) => c.college_id === selection.collegeId);
    const departments = (currentCol as any)?.department ? Object.values((currentCol as any).department) : [];
    
    // Departments filtering based on user permissions
    const filteredDepartments = (isGlobalAdmin || userData?.admin_role === 'dean' || userData?.admin_role === 'vice_dean') 
        ? departments 
        : departments.filter((d: any) => d.department_id === userData?.university_data?.department_id);
    
    const currentDept = filteredDepartments.find((d: any) => d.department_id === selection.departmentId);
    const batches = (currentDept as any)?.batches ? Object.values((currentDept as any).batches) : [];
    const semesters = (currentDept as any)?.semesters ? Object.values((currentDept as any).semesters) : [1,2,3,4,5,6,7,8,9,10,11,12].map(i => ({id: i.toString(), name: `سمستر ${i}`}));

    return (
      <div className="space-y-6 animate-fade-in p-4 text-right">
        <div className="bg-primary/5 p-8 rounded-[3rem] border border-primary/10 text-right relative overflow-hidden">
          <GraduationCap className="absolute -left-4 -bottom-4 w-32 h-32 opacity-5 rotate-12 text-primary" />
          <h2 className="text-2xl font-black text-primary mb-2 relative z-10">إدارة المسار الأكاديمي</h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] relative z-10">University Management System</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-2 text-right">
            <label className="text-[10px] font-black text-gray-400 mr-4">المؤسسة / الجامعة</label>
            <select value={selection.universityId} onChange={(e) => setSelection({...selection, universityId: e.target.value, collegeId: '', departmentId: '', batchId: ''})} className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary appearance-none shadow-sm transition-all text-right text-gray-800 dark:text-white">
              <option value="">اختر الجامعة...</option>
              {universities.map(u => <option key={u.university_id} value={u.university_id}>{u.university_name}</option>)}
            </select>
          </div>

          <div className={`space-y-2 text-right transition-all ${!selection.universityId && 'opacity-30 pointer-events-none'}`}>
            <label className="text-[10px] font-black text-gray-400 mr-4">الكلية</label>
            <select value={selection.collegeId} onChange={(e) => setSelection({...selection, collegeId: e.target.value, departmentId: '', batchId: ''})} className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary appearance-none shadow-sm transition-all text-right text-gray-800 dark:text-white">
              <option value="">اختر الكلية...</option>
              {colleges.map((c: any) => <option key={c.college_id} value={c.college_id}>{c.name_college}</option>)}
            </select>
          </div>

          <div className={`space-y-2 text-right transition-all ${!selection.collegeId && 'opacity-30 pointer-events-none'}`}>
            <label className="text-[10px] font-black text-gray-400 mr-4">القسم الأكاديمي</label>
            <select value={selection.departmentId} onChange={(e) => setSelection({...selection, departmentId: e.target.value, batchId: ''})} className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary appearance-none shadow-sm transition-all text-right text-gray-800 dark:text-white">
              <option value="">اختر التخصص...</option>
              {filteredDepartments.map((d: any) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className={`space-y-2 text-right transition-all ${!selection.departmentId && 'opacity-30 pointer-events-none'}`}>
                <label className="text-[10px] font-black text-gray-400 mr-4">الدفعة</label>
                <select value={selection.batchId} onChange={(e) => setSelection({...selection, batchId: e.target.value})} className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary transition-all text-right text-gray-800 dark:text-white">
                  <option value="">الدفعة...</option>
                  {batches.length > 0 ? batches.map((b: any) => <option key={b.batch_id || b.id} value={b.batch_id || b.id}>{b.batch_name || b.name}</option>) : [1,2,3,4,5,6].map(i => <option key={i} value={i.toString()}>{i}</option>)}
                </select>
              </div>
              <div className={`space-y-2 text-right transition-all ${!selection.departmentId && 'opacity-30 pointer-events-none'}`}>
                <label className="text-[10px] font-black text-gray-400 mr-4">السمستر</label>
                <select value={selection.semesterId} onChange={(e) => setSelection({...selection, semesterId: e.target.value})} className="w-full p-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm outline-none focus:border-primary transition-all text-right text-gray-800 dark:text-white">
                  <option value="">السمستر...</option>
                  {semesters.map((s: any) => <option key={s.semester_id || s.id} value={s.semester_id || s.id}>{s.semester_name || s.name}</option>)}
                </select>
              </div>
          </div>
        </div>

        <button 
          disabled={!selection.semesterId || !selection.batchId}
          onClick={() => { 
            localStorage.setItem('uni_selection', JSON.stringify(selection));
            setIsPathSelected(true); 
            setAdminMode('selection'); 
          }}
          className="w-full py-6 bg-primary text-white rounded-[2rem] font-black shadow-2xl shadow-primary/30 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
        >
          <span>دخول المنظومة</span>
          <ArrowLeft className="w-6 h-6 rotate-180" />
        </button>
      </div>
    );
  };

  const ModeSelectionView = () => (
    <div className="p-6 grid grid-cols-1 gap-4 animate-fade-in text-right">
        <div className="text-center mb-8">
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">لوحة التحكم الأكاديمية</h2>
            <p className="text-sm text-gray-400 font-bold">المسار المختار: {selection.semesterId} - دفعة {selection.batchId}</p>
        </div>
        <div className="grid grid-cols-1 gap-4">
            <button onClick={() => setAdminMode('results')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-emerald-100 hover:border-emerald-500 shadow-sm transition-all text-right overflow-hidden">
                <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><LineChart className="w-32 h-32" /></div>
                <div className="flex items-center gap-5 relative z-10">
                    <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform"><Calculator className="w-8 h-8" /></div>
                    <div className="flex-1">
                        <h3 className="text-xl font-black text-gray-800 dark:text-white">شؤون الطلاب والنتائج</h3>
                        <p className="text-xs text-gray-400 font-bold mt-1">عرض الجداول، رفع ملفات JSON، وإعلام الطلاب</p>
                    </div>
                </div>
            </button>
            
            {isUniAdmin && (
                <button onClick={() => setAdminMode('supervisor')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-primary/10 hover:border-primary shadow-sm transition-all text-right overflow-hidden">
                    <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Crown className="w-32 h-32" /></div>
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform"><ShieldCheck className="w-8 h-8" /></div>
                        <div className="flex-1">
                            <h3 className="text-xl font-black text-gray-800 dark:text-white">إشراف المسار والمواد</h3>
                            <p className="text-xs text-gray-400 font-bold mt-1">إدارة المقررات الدراسية، تعيين الدكاترة والمحاضرين</p>
                        </div>
                    </div>
                </button>
            )}

            <button onClick={() => setAdminMode('teacher')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-secondary/10 hover:border-secondary shadow-sm transition-all text-right overflow-hidden">
                <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><PenTool className="w-32 h-32" /></div>
                <div className="flex items-center gap-5 relative z-10">
                    <div className="w-16 h-16 bg-secondary/10 rounded-3xl flex items-center justify-center text-secondary group-hover:scale-110 transition-transform"><Briefcase className="w-8 h-8" /></div>
                    <div className="flex-1">
                        <h3 className="text-xl font-black text-gray-800 dark:text-white">لوحة المحاضر</h3>
                        <p className="text-xs text-gray-400 font-bold mt-1">إضافة محاضرات، تكليفات، وبث مباشر للمسار</p>
                    </div>
                </div>
            </button>

            {isUniAdmin && (
                <button onClick={() => setAdminMode('settings')} className="group relative bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border-2 border-indigo-100 hover:border-indigo-500 shadow-sm transition-all text-right overflow-hidden">
                    <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><Settings className="w-32 h-32" /></div>
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform"><WandIcon className="w-8 h-8" /></div>
                        <div className="flex-1">
                            <h3 className="text-xl font-black text-gray-800 dark:text-white">إعدادات الهوية والترحيب</h3>
                            <p className="text-xs text-gray-400 font-bold mt-1">تخصيص الرسالة التعريفية ورؤية الكلية</p>
                        </div>
                    </div>
                </button>
            )}
        </div>
    </div>
  );

  const ResultsView = () => {
    return (
      <AcademicResultsManager 
        hubId={hubId} 
        context={selection} 
        userRole={isGlobalAdmin ? 'owner' : (userData?.admin_role === 'dean' || userData?.admin_role === 'vice_dean') ? 'dean' : 'staff'}
      />
    );
  };

  const LegacyResultsView = () => {
      const sortedResults = [...allSemesterResults].sort((a, b) => {
          const valA = parseFloat(a[sortConfig.key]) || 0;
          const valB = parseFloat(b[sortConfig.key]) || 0;
          return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      });

      return (
        <div className="p-2 space-y-6 animate-fade-in text-right">
            <div className="flex bg-white dark:bg-gray-800 p-2 rounded-[2.5rem] border shadow-sm sticky top-[100px] z-30 overflow-x-auto no-scrollbar">
                <button onClick={() => setResultsViewMode('table')} className={`shrink-0 px-6 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${resultsViewMode === 'table' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><Table className="w-4 h-4" /> كشف الطلاب</button>
                <button onClick={() => setResultsViewMode('ai_tools')} className={`shrink-0 px-6 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${resultsViewMode === 'ai_tools' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><Sparkles className="w-4 h-4" /> استخراج AI</button>
                <button onClick={() => setResultsViewMode('upload')} className={`shrink-0 px-6 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${resultsViewMode === 'upload' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><FileJson className="w-4 h-4" /> استيراد يدوي</button>
                <button onClick={() => setResultsViewMode('stats')} className={`shrink-0 px-6 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${resultsViewMode === 'stats' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><PieChart className="w-4 h-4" /> إحصائيات</button>
            </div>

            {resultsViewMode === 'table' ? (
                <div className="space-y-4 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border shadow-sm space-y-4">
                        <div className="flex gap-2 text-right">
                            <div className="flex-1 bg-gray-50 dark:bg-gray-950 p-3.5 rounded-2xl flex items-center gap-3 border border-transparent focus-within:border-primary transition-all">
                                <Search className="w-4 h-4 text-gray-400" />
                                <input type="text" placeholder="بحث بالاسم أو الرقم الجامعي..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="bg-transparent text-right text-[11px] font-bold outline-none w-full dark:text-white" />
                            </div>
                            <button onClick={() => setSortConfig({key: 'MTA', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc'})} className="p-3.5 bg-primary/5 text-primary rounded-2xl border border-primary/10 transition-colors">
                                <TrendingUp className={`w-5 h-5 transition-transform ${sortConfig.direction === 'asc' ? 'rotate-180' : ''}`} />
                            </button>
                        </div>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 text-right">
                            {['all', 'ناجح', 'إنذار', 'مستمر'].map(status => (
                                <button key={status} onClick={() => setStatusFilter(status)} className={`px-5 py-2.5 rounded-full text-[10px] font-black border transition-all whitespace-nowrap ${statusFilter === status ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-white dark:bg-gray-900 text-gray-400 border-gray-100 dark:border-gray-700'}`}>
                                    {status === 'all' ? 'الكل' : status}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-between items-center px-4">
                        <div className="flex gap-2">
                            <button onClick={exportToExcel} className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-2xl border border-emerald-100 dark:border-emerald-800 shadow-sm hover:scale-105 active:scale-95 transition-all"><FileSpreadsheet className="w-5 h-5" /></button>
                            <button onClick={() => window.print()} className="p-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-2xl border border-indigo-100 dark:border-indigo-800 shadow-sm hover:scale-105 active:scale-95 transition-all"><Printer className="w-5 h-5" /></button>
                        </div>
                        <div className="text-right">
                            <h3 className="font-black text-xs dark:text-white">نتائج الطلاب ({sortedResults.length})</h3>
                            <p className="text-[8px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Academic Record Index</p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-[3rem] border shadow-sm overflow-hidden overflow-x-auto no-scrollbar border-gray-100 dark:border-gray-700">
                        <table className="w-full text-right">
                            <thead>
                                <tr className="bg-gray-50/50 dark:bg-gray-900/50 border-b dark:border-gray-700 text-right">
                                    <th className="p-5 text-[10px] font-black text-gray-400 text-right">الطالب</th>
                                    <th className="p-5 text-[10px] font-black text-gray-400 text-center">معدل تراكمي (MTA)</th>
                                    <th className="p-5 text-[10px] font-black text-gray-400 text-center">الحالة</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y dark:divide-gray-700">
                                {sortedResults
                                    .filter(s => {
                                        const name = s.student_name || s.name || '';
                                        const id = s.student_id || s.studentId || '';
                                        const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) || id.includes(searchQuery);
                                        const matchesStatus = statusFilter === 'all' || (s.status || '').includes(statusFilter);
                                        return matchesSearch && matchesStatus;
                                    })
                                    .map(result => (
                                        <tr key={result.id} className="hover:bg-primary/5 transition-all cursor-pointer group" onClick={() => setSelectedStudentForDetail(result)}>
                                            <td className="p-5 text-right">
                                                <div className="flex items-center gap-3 justify-end text-right">
                                                    <div className="text-right">
                                                        <p className="text-[12px] font-black dark:text-white group-hover:text-primary transition-colors leading-tight">{result.student_name || result.name}</p>
                                                        <p className="text-[9px] text-gray-400 font-mono mt-1 uppercase tracking-tighter">{result.student_id || result.studentId}</p>
                                                    </div>
                                                    <div className="w-11 h-11 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-2xl flex items-center justify-center text-primary font-black text-sm border border-gray-100 dark:border-gray-700 shadow-sm group-hover:scale-110 transition-transform">{(result.student_name || result.name || 'S')[0]}</div>
                                                </div>
                                            </td>
                                            <td className="p-5 text-center">
                                                <span className="text-[14px] font-black text-primary">{result.MTA || result.sgpa || '0.00'}</span>
                                            </td>
                                            <td className="p-5 text-center">
                                                <span className={`text-[9px] font-black px-3 py-1.5 rounded-xl shadow-sm border transition-all ${
                                                    result.status === 'ناجح' ? 'bg-emerald-500 text-white border-emerald-400' :
                                                    (result.status || '').includes('إنذار') ? 'bg-red-500 text-white border-red-400' : 'bg-blue-500 text-white border-blue-400'
                                                }`}>{result.status || 'مستمر'}</span>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : resultsViewMode === 'ai_tools' ? (
                <div className="space-y-6 animate-fade-in text-right">
                    {/* 1. PDF Upload Section */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                        <div className="flex items-center gap-3 justify-end mb-2">
                            <h3 className="font-black text-sm">1️⃣ قسم رفع الملفات (PDF Upload)</h3>
                            <FileIcon className="w-5 h-5 text-primary" />
                        </div>
                        
                        <div className="grid grid-cols-1 gap-3">
                            <select 
                                value={aiUploadType} 
                                onChange={(e) => setAiUploadType(e.target.value as any)}
                                className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl text-[11px] font-bold outline-none text-right"
                            >
                                <option value="results">تحليل نتائج طلاب (PDF)</option>
                                <option value="courses">تحليل جدول مقررات (PDF)</option>
                                <option value="exams">تحليل جدول امتحانات (PDF)</option>
                            </select>
                            
                            <label className="w-full py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-[2rem] flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-all group">
                                <UploadCloud className="w-10 h-10 text-gray-300 group-hover:text-primary transition-colors mb-2" />
                                <span className="text-[11px] font-black text-gray-400">رفع ملف PDF للمرفقات</span>
                                <input type="file" className="hidden" accept=".pdf" onChange={(e) => alert('تم اختيار الملف: ' + e.target.files?.[0]?.name + '\nالآن انسخ البرومبت أدناه وأرسله لـ AI')} />
                            </label>
                        </div>
                    </div>

                    {/* 2. AI Prompt Section */}
                    <div className="bg-primary/5 p-6 rounded-[2.5rem] border border-primary/10 space-y-4">
                        <div className="flex items-center gap-3 justify-end mb-2">
                            <h3 className="font-black text-sm text-primary">2️⃣ استخراج البيانات عبر AI</h3>
                            <Sparkles className="w-5 h-5 text-primary" />
                        </div>
                        <button 
                            onClick={copyAiPrompt}
                            className="w-full py-4 bg-primary text-white rounded-2xl font-black text-xs flex items-center justify-center gap-3 shadow-lg shadow-primary/20 active:scale-95 transition-all"
                        >
                            <Code className="w-4 h-4" /> 🔹 استخراج JSON عبر AI (نسخ البرومبت)
                        </button>
                        <p className="text-[9px] text-center text-gray-400 font-bold">بعد نسخ البرومبت، قم بلصقه في ChatGPT أو Claude مع ملف الـ PDF المرفوع.</p>
                    </div>

                    {/* 3. JSON TEST Section */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm space-y-4">
                        <div className="flex justify-between items-center mb-2">
                             <button onClick={showExampleJson} className="text-[10px] font-black text-primary underline">عرض نموذج JSON متكامل</button>
                             <div className="flex items-center gap-3 justify-end">
                                <h3 className="font-black text-sm">3️⃣ قسم JSON TEST (اختبار وحفظ)</h3>
                                <FileJson className="w-5 h-5 text-emerald-500" />
                            </div>
                        </div>
                        
                        <textarea 
                            value={jsonText}
                            onChange={(e) => {
                                setJsonText(e.target.value);
                                if (validationStatus) setValidationStatus(null);
                            }}
                            placeholder="الصق ناتج الـ JSON هنا من الـ AI..."
                            className="w-full h-64 p-4 bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl text-[10px] font-mono outline-none focus:border-primary resize-none text-right"
                        />

                        {validationStatus && (
                            <div className={`p-4 rounded-2xl border ${validationStatus.valid ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'} text-[10px] font-bold`}>
                                <div className="flex items-center gap-2 justify-end mb-2">
                                    <span>{validationStatus.message}</span>
                                    {validationStatus.valid ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                </div>
                                {validationStatus.stats && (
                                    <div className="grid grid-cols-3 gap-2 mt-2">
                                        <div className="bg-white/50 p-2 rounded-lg text-center">المقررات: {validationStatus.stats.courses}</div>
                                        <div className="bg-white/50 p-2 rounded-lg text-center">الطلاب: {validationStatus.stats.students}</div>
                                        <div className="bg-white/50 p-2 rounded-lg text-center">التصنيفات: {validationStatus.stats.classifications}</div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                            <button 
                                onClick={() => validateAndPreview(jsonText)}
                                className="py-3.5 bg-gray-900 text-white rounded-xl font-black text-[10px] flex items-center justify-center gap-2"
                            >
                                <CheckCircle className="w-4 h-4" /> ✅ Validate JSON
                            </button>
                            <button 
                                disabled={!validationStatus?.valid || actionLoading}
                                onClick={saveAiDataToDatabase}
                                className="py-3.5 bg-emerald-600 text-white rounded-xl font-black text-[10px] flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} 
                                <span>💾 Save to Database</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : resultsViewMode === 'upload' ? (
                <div className="space-y-6 animate-fade-in text-right text-gray-800 dark:text-white">
                    <div className="bg-white dark:bg-gray-800 p-12 rounded-[3.5rem] border-2 border-dashed border-primary/20 flex flex-col items-center justify-center text-center group hover:border-primary transition-all shadow-inner">
                        <div className="w-28 h-28 bg-primary/10 rounded-[3rem] flex items-center justify-center text-primary mb-8 group-hover:scale-110 transition-transform"><CloudUpload className="w-14 h-12" /></div>
                        <h3 className="font-black text-xl mb-3">رفع كشف النتائج (JSON)</h3>
                        <p className="text-[11px] text-gray-400 font-bold max-w-[250px] mb-10 leading-relaxed">قم برفع ملف JSON المعتمد لتحديث بيانات الطلاب في هذا المسار</p>
                        <input type="file" id="json-upload" accept=".json" className="hidden" onChange={handleJsonUpload} />
                        <label htmlFor="json-upload" className="px-14 py-5 bg-primary text-white rounded-[2rem] font-black text-xs shadow-2xl cursor-pointer active:scale-95 flex items-center gap-3 transition-all"><DownloadCloud className="w-5 h-5" /> اختيار ملف JSON</label>
                    </div>
                </div>
            ) : (
                <div className="space-y-6 animate-fade-in text-right">
                    <div className="bg-white dark:bg-gray-800 p-8 rounded-[3.5rem] border shadow-sm text-right border-gray-100 dark:border-gray-700">
                        <h4 className="font-black text-sm mb-10 flex items-center gap-3 justify-end text-gray-800 dark:text-white">توزيع الأداء العام للمسار <PieChart className="w-6 h-6 text-primary" /></h4>
                        <div className="space-y-10 text-right">
                            {academicStats?.courseDistributions?.map((course: any, i: number) => (
                                <div key={i} className="space-y-4">
                                    <div className="flex justify-between items-end text-right">
                                        <span className="text-[10px] font-black text-primary">N={course.total}</span>
                                        <span className="text-[13px] font-black dark:text-white">{course.name}</span>
                                    </div>
                                    <div className="h-5 bg-gray-100 dark:bg-gray-950 rounded-full overflow-hidden flex shadow-inner border dark:border-gray-800">
                                        <div style={{ width: `${(course.A / course.total) * 100}%` }} className="bg-emerald-500 h-full" title="A"></div>
                                        <div style={{ width: `${((course.Bplus + course.B) / course.total) * 100}%` }} className="bg-blue-500 h-full" title="B"></div>
                                        <div style={{ width: `${((course.Cplus + course.C) / course.total) * 100}%` }} className="bg-amber-500 h-full" title="C"></div>
                                        <div style={{ width: `${(course.F / course.total) * 100}%` }} className="bg-red-500 h-full" title="F"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
      );
  };

  const SupervisorView = () => (
    <div className="p-2 space-y-6 animate-fade-in text-right">
        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-3xl border shadow-sm sticky top-[100px] z-30">
            <button onClick={() => setActiveTab('content')} className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'content' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><LayoutGrid className="w-4 h-4" /> المواد والمقررات</button>
            {isUniAdmin && (
                <button onClick={() => setActiveTab('assignments')} className={`flex-1 py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition-all ${activeTab === 'assignments' ? 'bg-gray-900 text-white' : 'text-gray-400'}`}><UserCog className="w-4 h-4" /> تعيين المحاضرين</button>
            )}
        </div>

        {activeTab === 'assignments' ? (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm min-h-[400px]">
                <h3 className="font-black text-sm text-gray-800 dark:text-white mb-6">تعيين الدكاترة والمحاضرين للمواد</h3>
                <div className="space-y-3">
                    {subjectsList.map(sub => {
                        const assignedTeacher = allTeachers.find(t => t.user_id === sub.assigned_teacher || t.id === sub.assigned_teacher);
                        return (
                            <div key={sub.id} className="p-4 bg-gray-50 dark:bg-gray-900 rounded-3xl flex justify-between items-center group">
                                <div className="text-right">
                                    <h4 className="font-black text-xs dark:text-white">{sub.name || sub.title}</h4>
                                    <p className="text-[9px] text-gray-400">{assignedTeacher ? `د. ${assignedTeacher.display_name}` : 'شاغر - لم يتم التعيين'}</p>
                                </div>
                                <button onClick={() => { setModalType('assign_teacher'); setModalData({ subjectId: sub.id, subjectName: sub.name || sub.title }); setShowModal(true); }} className="p-2.5 bg-primary text-white rounded-xl shadow-md active:scale-95 transition-all flex items-center gap-2">
                                    <UserPlus className="w-4 h-4" />
                                    <span className="text-[10px] font-black">تعيين</span>
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        ) : (
            <div className="space-y-4">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                        <div className="text-right">
                            <h3 className="font-black text-sm">المواد والمقررات</h3>
                            <p className="text-[10px] text-gray-400 font-bold uppercase">إدارة التفرعات الأكاديمية</p>
                        </div>
                        {isUniAdmin && (
                            <div className="flex gap-2">
                                <button onClick={() => setIsManagingSchedule(true)} className="bg-gray-100 dark:bg-gray-700 text-gray-500 p-2.5 rounded-xl active:scale-90 transition-all shadow-sm" title="إدارة الجداول"><Calendar className="w-5 h-5" /></button>
                                <button onClick={() => { setModalType('add_uni_subject'); setModalData({}); setShowModal(true); }} className="bg-primary text-white p-2.5 rounded-xl active:scale-90 transition-all shadow-lg"><Plus className="w-6 h-6" /></button>
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {subjectsList.map(sub => (
                            <div key={sub.id} className="relative group">
                                <button onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name || sub.title }); setSubTab('lessons'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-transparent hover:border-primary transition-all text-center flex flex-col items-center gap-2">
                                    <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-primary shadow-inner">
                                        <BookOpen className="w-6 h-6" />
                                    </div>
                                    <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name || sub.title}</span>
                                </button>
                                {isUniAdmin && (
                                    <div className="absolute top-2 left-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => { setModalType('add_uni_subject'); setModalData({ ...sub, id: sub.id }); setShowModal(true); }} className="p-1.5 text-blue-400 hover:text-blue-600 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Edit3 className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => { if(confirm('حذف المادة؟')) remove(ref(db, `univ/subjects/${hubId}/${sub.id}`)); }} className="p-1.5 text-red-300 hover:text-red-500 bg-white dark:bg-gray-800 rounded-lg shadow-sm border"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    {subjectsList.length === 0 && (
                        <div className="text-center py-20 text-gray-300">
                            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p className="text-xs font-bold">لا توجد مواد مضافة لهذا المسار</p>
                        </div>
                    )}
                </div>
            </div>
        )}
    </div>
  );

  const TeacherDashboardView = () => (
    <div className="p-2 space-y-6 animate-fade-in text-right">
        <div className="bg-secondary/5 p-6 rounded-[2.5rem] border border-secondary/10 text-right">
            <h3 className="text-base font-black text-secondary mb-1">لوحة المحاضر</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase">إدارة المحتوى المباشر للطلاب</p>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2.5rem] border shadow-sm">
                <h4 className="font-black text-xs text-gray-400 uppercase mb-4 tracking-widest px-2">موادي الدراسية</h4>
                <div className="grid grid-cols-2 gap-3">
                    {subjectsList.map(sub => (
                        <button key={sub.id} onClick={() => { setModalData({ subjectId: sub.id, subjectName: sub.name || sub.title }); setSubTab('lessons'); }} className="w-full p-5 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-transparent hover:border-secondary transition-all text-center flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-secondary shadow-inner">
                                <PenTool className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-black dark:text-white block truncate w-full">{sub.name || sub.title}</span>
                        </button>
                    ))}
                </div>
                {subjectsList.length === 0 && (
                    <div className="text-center py-10 text-gray-300">
                        <ShieldAlert className="w-10 h-10 mx-auto mb-2 opacity-20" />
                        <p className="text-[10px] font-bold">لم يتم تعيين أي مواد لك بعد</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );

  const SubjectContentDetailView = () => (
      <div className="p-2 space-y-6 animate-fade-in text-right">
          <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-5 rounded-[2.5rem] border shadow-sm text-right border-gray-100 dark:border-gray-700">
              <button onClick={() => setModalData({ ...modalData, subjectId: null })} className="p-3 bg-gray-50 dark:bg-gray-950 rounded-2xl text-gray-400 hover:text-primary transition-all border border-transparent hover:border-primary/20">
                  <ArrowRight className="w-6 h-6 rotate-180" />
              </button>
              <div className="text-right">
                  <h3 className="font-black text-sm dark:text-white">{modalData.subjectName}</h3>
                  <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mt-1">Content Management Portal</p>
              </div>
              <div className="w-14 h-14 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary shadow-inner border border-primary/10"><Library className="w-7 h-7" /></div>
          </div>
          
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 px-1 text-right">
                {[
                  { id: 'lessons', label: 'المحاضرات', icon: Library },
                  { id: 'assignments', label: 'التكليفات', icon: PenTool },
                  { id: 'exams', label: 'الاختبارات', icon: Calculator },
                  { id: 'schedule', label: 'جدول القاعات', icon: Calendar },
                  { id: 'documents', label: 'المراجع', icon: FileIconAlt },
                  { id: 'summaries', label: 'الملخصات', icon: FilePlus },
                  { id: 'live', label: 'بث مباشر', icon: Radio },
                  { id: 'attendance', label: 'رصد الحضور', icon: ListChecks },
                  { id: 'reports', label: 'تقارير المادة', icon: BarChart3 }
                ].map(tab => (
                    <button key={tab.id} onClick={() => setSubTab(tab.id as any)} className={`min-w-fit px-6 py-3.5 rounded-[1.8rem] text-[11px] font-black flex items-center gap-3 transition-all shadow-sm border ${subTab === tab.id ? 'bg-primary text-white border-primary scale-105 shadow-xl shadow-primary/20' : 'bg-white dark:bg-gray-800 text-gray-400 border-gray-100 dark:border-gray-700'}`}>
                        <tab.icon className="w-4 h-4" /> {tab.label}
                    </button>
                ))}
          </div>

          <div className="bg-white dark:bg-gray-800 p-8 rounded-[3.5rem] border shadow-sm min-h-[500px] border-gray-100 dark:border-gray-700 text-right">
              <div className="flex justify-between items-center mb-8 border-b dark:border-gray-700 pb-6">
                 {teacherRole !== 'viewer' && (
                     <button onClick={() => { 
                         if(subTab === 'exams') {
                            setEditingQuizData(null);
                            setIsCreatingQuiz(true);
                         } else { 
                            setModalType(`add_${subTab}`); 
                            setModalData({...modalData, title: '', visibility: 'public'}); 
                            setShowModal(true); 
                         }
                     }} className="bg-primary text-white p-3.5 rounded-2xl shadow-xl shadow-primary/20 active:scale-90 transition-all"><Plus className="w-7 h-7" /></button>
                 )}
                 <div className="text-right">
                    <h4 className="font-black text-xs dark:text-white capitalize">{subTab.toUpperCase()} - ستوديو المحتوى</h4>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-1">Data Management System</p>
                 </div>
              </div>

              {loading ? <div className="flex justify-center py-20 text-right"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div> : (
                  <div className="space-y-5 text-right">
                      {dataList.map(item => (
                            <div key={item.id} className="p-2 bg-white dark:bg-gray-900 rounded-[2.5rem] border-2 border-transparent shadow-sm flex items-center transition-all group overflow-hidden hover:border-primary/30 text-right border-gray-50 dark:border-gray-800">
                                <div className="w-24 h-32 shrink-0 relative overflow-hidden rounded-[2rem] m-1 shadow-inner bg-gray-50 dark:bg-gray-800 flex items-center justify-center border border-transparent group-hover:border-primary/10">
                                    {item.image ? <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" /> : <FileIconAlt className="w-12 h-12 text-primary/20" />}
                                </div>
                                <div className="flex-1 px-5 text-right py-2">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex gap-2">
                                            {teacherRole !== 'viewer' && (item.authorUid === currentUid || isUniAdmin) && (
                                                <>
                                                    <button onClick={() => handleEditContent(item)} className="p-2 text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-colors"><Edit3 className="w-4 h-4" /></button>
                                                    <button onClick={() => handleDeleteContent(item)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                                                </>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <h5 className="font-black text-[14px] dark:text-white leading-tight group-hover:text-primary transition-colors">{item.title || item.name}</h5>
                                            <p className="text-[10px] text-gray-400 font-black mt-1.5 uppercase tracking-tighter">BY: {item.author || 'ADMINISTRATOR'}</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-3 mt-4">
                                        <div className="flex items-center gap-1.5 text-[9px] font-black text-gray-400 border px-2 py-1 rounded-lg border-gray-100 dark:border-gray-700">
                                            <Eye className="w-3.5 h-3.5 text-primary" />
                                            <span>{item.views || 0} VIEWS</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[9px] font-black text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-lg border border-yellow-100 dark:border-yellow-800">
                                            <Star className="w-3.5 h-3.5 fill-current" />
                                            <span>{item.rewardStars || 10} STARS</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                      ))}
                      {dataList.length === 0 && (
                          <div className="py-24 text-center flex flex-col items-center opacity-30 italic">
                              <ArchiveIcon className="w-16 h-16 mb-4" />
                              <p className="text-xs font-black">المستودع فارغ حالياً</p>
                          </div>
                      )}
                  </div>
              )}
          </div>
      </div>
  );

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
                {!isPathSelected ? <PathSelector /> : (
                    <div className="text-right">
                        {adminMode === 'selection' && <ModeSelectionView />} 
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
                                    <button onClick={() => { update(ref(db, `univ/config/${selection.universityId}/mission`), globalConfig); alert('تم تحديث البيانات بنجاح ✅'); }} className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-indigo-600/30 active:scale-95 transition-all mt-6">حفظ وتحديث الهوية</button>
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
                                        <button onClick={() => { if(newNewsText) { push(ref(db, `univ/config/${selection.universityId}/news`), { text: newNewsText, active: true, date: Date.now() }); setNewNewsText(''); } }} className="bg-primary text-white p-4 px-8 rounded-2xl text-xs font-black shadow-lg active:scale-95">إضافة</button>
                                    </div>
                                    <div className="space-y-3">
                                        {newsList.map(item => (
                                            <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl group border border-transparent hover:border-red-100 transition-all">
                                                <button onClick={() => remove(ref(db, `univ/config/${selection.universityId}/news/${item.id}`))} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4" /></button>
                                                <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 text-right flex-1 truncate pr-4">{item.text}</span>
                                            </div>
                                        ))}
                                        {newsList.length === 0 && <p className="text-center py-10 text-[10px] text-gray-300 font-bold">لا توجد أخبار منشورة حالياً</p>}
                                    </div>
                                </div>
                            </div>
                        )}
                        {adminMode === 'results' && <ResultsView />}
                        {adminMode === 'supervisor' && <SupervisorView />}
                        {adminMode === 'teacher' && <TeacherDashboardView />} 
                    </div>
                )}
            </div>
         )}
      </div>

      {/* IMAGE ENHANCEMENT STUDIO MODAL */}
      {editingImage && (
         <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[3rem] p-8 shadow-2xl relative border border-white/10">
               <button onClick={() => setEditingImage(null)} className="absolute top-6 left-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
               <div className="text-center mb-8">
                  <h3 className="text-xl font-black text-gray-800 dark:text-white">تجهيز {editingImage.type === 'logo' ? 'الشعار' : 'الختم'} الرقمي</h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black">Branding Enhancement Studio</p>
               </div>
               <div className="aspect-square w-full bg-gray-100 dark:bg-gray-950 rounded-[3rem] overflow-hidden border-4 border-gray-50 dark:border-gray-800 flex items-center justify-center shadow-inner relative">
                  <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
               </div>
               <div className="mt-8 space-y-6">
                  <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl">
                     <span className="text-[10px] font-black text-primary">تحكم في الحجم: {Math.round(editingImage.scale * 100)}%</span>
                     <input type="range" min="0.5" max="3" step="0.1" value={editingImage.scale} onChange={e => setEditingImage({...editingImage, scale: parseFloat(e.target.value)})} className="w-1/2 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg accent-primary" />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/30">
                    <div>
                        <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-300 uppercase">إزالة الخلفية البيضاء</h4>
                        <p className="text-[8px] text-indigo-400 mt-0.5">تحويل الشعار إلى شفاف تلقائياً</p>
                    </div>
                    <button onClick={() => setEditingImage({...editingImage, removeBg: !editingImage.removeBg})} className={editingImage.removeBg ? 'text-primary' : 'text-gray-300'}>
                        {editingImage.removeBg ? <ToggleRight className="w-12 h-12" /> : <ToggleLeft className="w-12 h-12" />}
                    </button>
                  </div>

                  {uploadingMedia > 0 && (
                     <div className="space-y-2">
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] font-black text-primary animate-pulse">جاري الرفع... {uploadingMedia}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden border">
                           <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadingMedia}%` }}></div>
                        </div>
                     </div>
                  )}
                  <button 
                     onClick={() => { if(canvasRef.current) canvasRef.current.toBlob(b => b && handleMediaUpload(b, editingImage.type), 'image/png', 0.9); }} 
                     disabled={uploadingMedia > 0} 
                     className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[2rem] font-black text-sm shadow-xl flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 transition-all"
                  >
                     {uploadingMedia > 0 ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                     <span>حفظ الهوية الرقمية</span>
                  </button>
               </div>
            </div>
         </div>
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
                            await update(ref(db, `univ/subjects/${hubId}/${modalData.subjectId}`), { assigned_teacher: modalData.teacherId });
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
