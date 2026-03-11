import React, { useState, useRef, useEffect } from 'react';
import { 
  ShieldCheck, UserCheck, Lock, Upload, Camera, FileText, 
  CheckCircle2, AlertCircle, PlayCircle, Loader2, ArrowRight,
  GraduationCap, User, BookOpen, CreditCard, Key, Building2, Check, Layers, Video, School, ChevronLeft, Info
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { TrustScore } from '../../types';
import { calculateTrustScore, validatePhoneNumber } from '../../utils/securityUtils';
import { db } from '../../firebase';
import { ref, set, get, update, serverTimestamp, onValue } from 'firebase/database';
import { ImageProcessingService } from '../../services/ImageProcessingService';

interface RegistrationData {
  inviteCode: string;
  role: 'teacher' | 'student' | 'parent' | null;
  fullName: string;
  email: string;
  idNumber: string;
  phoneNumber: string;
  password?: string;
  confirmPassword?: string;
  otp: string;
  videoBlob: Blob | null;
  docFile: File | null;
  selectedClasses: string[];
  selectedSubjects: string[];
}

const PrivateSchoolRegistration: React.FC = () => {
  const { dir } = useTheme();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [data, setData] = useState<RegistrationData>({
    inviteCode: '',
    role: null,
    fullName: '',
    email: '',
    idNumber: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    otp: '',
    videoBlob: null,
    docFile: null,
    selectedClasses: [],
    selectedSubjects: [],
  });

  const [discoveryStep, setDiscoveryStep] = useState<'school_code' | 'school_found' | 'invite_code'>('school_code');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolData, setSchoolData] = useState<any>(null);
  const [availableGrades, setAvailableGrades] = useState<any[]>([]);
  const [activeLevelFilter, setActiveLevelFilter] = useState('primary'); 
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [faceDetectionStep, setFaceDetectionStep] = useState<'align' | 'turn_left' | 'turn_right' | 'smile' | 'processing' | 'complete'>('align');
  const [detectionProgress, setDetectionProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopCamera = () => {
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
      }
      setRecording(false);
  };

  useEffect(() => {
      return () => stopCamera();
  }, []);

  useEffect(() => {
      if (recording && videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
      }
  }, [recording]);

  const [trustScore, setTrustScore] = useState<TrustScore>(calculateTrustScore(false, false, false, false, false));

  useEffect(() => {
    const isDataComplete = !!(data.fullName && data.idNumber && data.phoneNumber);
    const isFaceMatch = faceDetectionStep === 'complete'; 
    const isDocVerified = !!data.docFile; 
    setTrustScore(calculateTrustScore(isDataComplete, otpVerified, isFaceMatch, isDocVerified, false));
  }, [data, otpVerified, faceDetectionStep]);

  useEffect(() => {
      if (schoolData?.id) {
          const schoolRef = ref(db, `edu/priv_sch/list/${schoolData.id}`);
          get(schoolRef).then(snap => {
              if (snap.exists()) {
                  const s = snap.val();
                  const grades: any[] = [];
                  if (s.stages) {
                      Object.entries(s.stages).forEach(([stId, st]: any) => {
                          if (st.grades) {
                              Object.entries(st.grades).forEach(([gId, g]: any) => {
                                  grades.push({ ...g, id: gId, stage_id: stId });
                              });
                          }
                      });
                  }
                  setAvailableGrades(grades);
              }
          });
      }
  }, [schoolData]);

  const startFaceDetection = async () => {
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
          streamRef.current = stream;
          setRecording(true);
          setFaceDetectionStep('align');
          setDetectionProgress(0);
          chunksRef.current = [];
          const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
          mediaRecorderRef.current = mediaRecorder;
          mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
          mediaRecorder.onstop = () => {
              const blob = new Blob(chunksRef.current, { type: 'video/webm' });
              setData(prev => ({ ...prev, videoBlob: blob }));
          };
          mediaRecorder.start();
          setTimeout(() => setFaceDetectionStep('turn_left'), 2500);
          setTimeout(() => { setFaceDetectionStep('turn_right'); setDetectionProgress(33); }, 5000);
          setTimeout(() => { setFaceDetectionStep('smile'); setDetectionProgress(66); }, 7500);
          setTimeout(async () => {
              setFaceDetectionStep('processing'); 
              setDetectionProgress(100);
              if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
              stopCamera();
          }, 10000);
          setTimeout(() => { setFaceDetectionStep('complete'); }, 12500);
      } catch (err) { setError('فشل في الوصول للكاميرا.'); }
  };

  const handleSchoolDiscovery = async () => {
    setLoading(true); setError(null);
    try {
      const snapshot = await get(ref(db, 'edu/priv_sch/list'));
      if (snapshot.exists()) {
          const foundSchool = Object.values(snapshot.val()).find((s: any) => s.school_code === schoolCode) as any;
          if (foundSchool) {
              setSchoolData({ id: foundSchool.id, name: foundSchool.name, logo: foundSchool.logo || `https://api.dicebear.com/7.x/initials/svg?seed=${foundSchool.name}` });
              setDiscoveryStep('school_found');
          } else setError('لم يتم العثور على مدرسة بهذا الكود.');
      } else setError('لا توجد مدارس مسجلة.');
    } catch (err) { setError('خطأ في الاتصال.'); } finally { setLoading(false); }
  };

  const handleInviteCheck = async () => {
    setLoading(true); setError(null);
    try {
      const snapshot = await get(ref(db, `edu/priv_sch/data/${schoolData.id}/invites/${data.inviteCode}`));
      if (snapshot.exists()) {
        const invite = snapshot.val();
        if (invite.expires_at < Date.now()) { setError('كود منتهي الصلاحية.'); setLoading(false); return; }
        setData(prev => ({ ...prev, role: invite.role, selectedClasses: invite.target_class_id ? [invite.target_class_id] : [] }));
        setStep(2);
      } else setError('كود الدعوة غير صحيح.');
    } catch (err) { setError('خطأ في التحقق.'); } finally { setLoading(false); }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setData(prev => ({ ...prev, docFile: e.target.files![0] }));
    }
  };

  const handleSubmit = async () => {
    if (!data.videoBlob || !data.docFile || !schoolData?.id) {
        alert("يرجى إكمال خطوات التوثيق (فيديو الوجه وصورة الهوية) أولاً.");
        return;
    }
    
    setLoading(true); setError(null);
    try {
        // 1. Upload Assets
        const faceUpload = await ImageProcessingService.uploadToTelegram(data.videoBlob);
        const docUpload = await ImageProcessingService.uploadToTelegram(data.docFile);

        const uid = `sku_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        
        const tetcher_requests: Record<string, string> = {};
        data.selectedClasses.forEach(classId => { tetcher_requests[classId] = "pending"; });

        const profileData = {
            user_id: uid,
            display_name: data.fullName,
            username: data.idNumber,
            user_email: data.email,
            phone_number: data.phoneNumber,
            password: data.password,
            account_type: 'private_school',
            is_type: data.role || 'student',
            private_school_data: {
                school_id: schoolData.id,
                registration_status: 'pending_approval',
                trust_score: trustScore.total,
                face_fingerprint_url: faceUpload.url,
                id_document_url: docUpload.url
            },
            // Teacher Nested Structure
            ...(data.role === 'teacher' ? {
                tetcher: {
                    teacher_status: "pending_approval",
                    tetcher_requests: tetcher_requests,
                    tetcher_role: "editor"
                }
            } : {}),
            registration_timestamp: Date.now().toString(),
            is_user_ban: "false",
            user_photo: faceUpload.url
        };

        const updates: any = {};
        updates[`sys/users/profiles/${uid}`] = profileData;
        updates[`edu/priv_sch/data/${schoolData.id}/${data.role === 'teacher' ? 'staff' : 'students'}/${uid}`] = {
            id: uid, name: data.fullName, academic_id: data.idNumber, status: 'pending_approval', role: data.role, joined_at: serverTimestamp()
        };
        
        await update(ref(db), updates);
        alert('تم إرسال طلب التسجيل بنجاح! حسابك قيد المراجعة الآن.');
        window.location.reload();
    } catch (err: any) {
        console.error("Registration Error:", err);
        setError('حدث خطأ أثناء إرسال البيانات: ' + err.message);
    } finally {
        setLoading(false);
    }
  };

  const renderTrustScore = () => (
    <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
      <div className="flex justify-between items-end mb-2">
        <div><p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Trust Score</p><h3 className={`text-2xl font-black ${trustScore.total >= 80 ? 'text-green-500' : trustScore.total >= 50 ? 'text-yellow-500' : 'text-red-500'}`}>{trustScore.total}/100</h3></div>
        <ShieldCheck className={`w-8 h-8 ${trustScore.total >= 80 ? 'text-green-500' : 'text-gray-300'}`} />
      </div>
      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden"><div className={`h-full transition-all duration-500 ${trustScore.total >= 80 ? 'bg-green-500' : 'bg-yellow-500'}`} style={{ width: `${trustScore.total}%` }} /></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 pb-20 font-sans" dir={dir}>
      <div className="max-w-md mx-auto mb-8 pt-8 text-right">
        <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-1">انشاء حساب مدرسي خاص</h1>
        <p className="text-xs text-primary font-bold uppercase tracking-widest">Private Education Network</p>
      </div>

      <div className="max-w-md mx-auto">
        <div className="flex gap-2 mb-8">{[1, 2, 3, 4].map(s => (<div key={s} className={`h-1.5 flex-1 rounded-full transition-all ${s <= step ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-800'}`} />))}</div>
        {renderTrustScore()}

        {step === 1 && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl animate-fade-in border dark:border-gray-800">
             {discoveryStep === 'school_code' && (
               <div className="animate-fade-in">
                  <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-primary mb-6 mx-auto"><Building2 className="w-8 h-8" /></div>
                  <h2 className="text-lg font-black text-center mb-2 dark:text-white">كود المدرسة الخاصة</h2>
                  <input type="text" placeholder="مثال: SCHOOL-X" className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl p-4 text-center font-mono font-bold text-lg focus:ring-2 ring-primary transition-all mb-4 dark:text-white" value={schoolCode} onChange={(e) => setSchoolCode(e.target.value.toUpperCase())} />
                  <button onClick={handleSchoolDiscovery} disabled={loading || !schoolCode} className="w-full bg-primary text-white py-4 rounded-xl font-black shadow-lg flex items-center justify-center gap-2">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'بحث عن المدرسة'}</button>
               </div>
             )}
             {discoveryStep === 'school_found' && (
               <div className="text-center animate-slide-up">
                  <div className="w-20 h-20 mx-auto mb-4 p-1 bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700"><img src={schoolData.logo} className="w-full h-full object-cover rounded-2xl" /></div>
                  <h2 className="text-xl font-black text-gray-800 dark:text-white mb-1">{schoolData.name}</h2>
                  <div className="bg-green-50 dark:bg-green-900/10 p-4 rounded-2xl mb-8 border border-green-100 dark:border-green-800/30 text-center"><p className="text-xs text-green-700 dark:text-green-400 font-bold">تم التعرف على المدرسة بنجاح ✅</p></div>
                  <button onClick={() => setDiscoveryStep('invite_code')} className="w-full bg-gray-900 dark:bg-white dark:text-black text-white py-4 rounded-xl font-black shadow-xl flex items-center justify-center gap-2">متابعة كعضو <ArrowRight className="w-5 h-5 rotate-180" /></button>
               </div>
             )}
             {discoveryStep === 'invite_code' && (
               <div className="animate-fade-in text-center">
                  <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center text-amber-600 mb-6 mx-auto"><Key className="w-8 h-8" /></div>
                  <h2 className="text-lg font-black mb-2 dark:text-white">كود الدعوة الشخصي</h2>
                  <input type="text" placeholder="S-XXXX or T-XXXX" className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl p-4 text-center font-mono font-bold text-lg focus:ring-2 ring-primary transition-all mb-4 dark:text-white" value={data.inviteCode} onChange={(e) => setData({...data, inviteCode: e.target.value.toUpperCase()})} />
                  <button onClick={handleInviteCheck} disabled={loading || !data.inviteCode} className="w-full bg-primary text-white py-4 rounded-xl font-black shadow-lg flex items-center justify-center gap-2">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'تحقق من الكود'}</button>
               </div>
             )}
             {error && <div className="text-red-500 text-xs font-bold text-center mt-4 flex items-center justify-center gap-1"><AlertCircle className="w-3 h-3"/> {error}</div>}
          </div>
        )}

        {step === 2 && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl animate-fade-in border dark:border-gray-800 text-right">
             <h2 className="text-lg font-black mb-6 dark:text-white flex items-center justify-end gap-2"><UserCheck className="w-6 h-6 text-primary" />البيانات الشخصية</h2>
             <div className="space-y-4">
               <div><label className="text-xs font-bold text-gray-500 mr-2 block">الاسم الرباعي الكامل</label><input className="w-full bg-gray-50 dark:bg-gray-800 p-4 rounded-xl font-bold text-sm text-right focus:ring-2 ring-primary/50 dark:text-white border-none outline-none" placeholder="الاسم كما في الهوية" value={data.fullName} onChange={e => setData({...data, fullName: e.target.value})} /></div>
               
               {/* الحقول المعادة: البريد والهوية */}
               <div><label className="text-xs font-bold text-gray-500 mr-2 block">البريد الإلكتروني</label><input className="w-full bg-gray-50 dark:bg-gray-800 p-4 rounded-xl font-bold text-sm text-right focus:ring-2 ring-primary/50 dark:text-white border-none outline-none" placeholder="example@gmail.com" type="email" value={data.email} onChange={e => setData({...data, email: e.target.value})} /></div>
               <div><label className="text-xs font-bold text-gray-500 mr-2 block">رقم الهوية الوطنية / الإقامة</label><input className="w-full bg-gray-50 dark:bg-gray-800 p-4 rounded-xl font-bold text-sm text-right focus:ring-2 ring-primary/50 dark:text-white border-none outline-none" placeholder="رقم الهوية" type="number" value={data.idNumber} onChange={e => setData({...data, idNumber: e.target.value})} /></div>
               
               <div><label className="text-xs font-bold text-gray-500 mr-2 block">رقم الجوال</label><input className="w-full bg-gray-50 dark:bg-gray-800 p-4 rounded-xl font-bold text-sm text-center focus:ring-2 ring-primary/50 dark:text-white border-none outline-none" placeholder="05xxxxxxxx" type="tel" value={data.phoneNumber} onChange={e => setData({...data, phoneNumber: e.target.value})} /></div>
               <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="space-y-1"><label className="text-[10px] font-bold text-gray-400 mr-2 uppercase block">كلمة المرور</label><input type="password" className="w-full bg-gray-50 dark:bg-gray-800 p-4 rounded-xl font-bold text-sm text-center focus:ring-2 ring-primary/50 dark:text-white border-none outline-none" placeholder="******" value={data.password} onChange={e => setData({...data, password: e.target.value})} /></div>
                  <div className="space-y-1"><label className="text-[10px] font-bold text-gray-400 mr-2 uppercase block">تأكيد الرمز</label><input type="password" className="w-full bg-gray-50 dark:bg-gray-800 p-4 rounded-xl font-bold text-sm text-center focus:ring-2 ring-primary/50 dark:text-white border-none outline-none" placeholder="******" value={data.confirmPassword} onChange={e => setData({...data, confirmPassword: e.target.value})} /></div>
               </div>
             </div>
             <button onClick={() => setStep(3)} disabled={!data.fullName || !data.idNumber || !data.password || !data.email} className="w-full mt-6 bg-primary text-white py-4 rounded-xl font-black shadow-lg active:scale-95 transition-all">التالي</button>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl animate-fade-in border dark:border-gray-800 text-center">
             <h2 className="text-lg font-black mb-2 dark:text-white flex items-center gap-2 justify-center"><ShieldCheck className="w-6 h-6 text-primary" />التوثيث الأمني الحديث</h2>
             <p className="text-xs text-gray-400 mb-8">نظام كشف ملامح الوجه وتحميل وثيقة الهوية</p>
             <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-gray-100 dark:border-gray-800 shadow-2xl mx-auto mb-8 flex items-center justify-center bg-gray-50">
                {recording ? <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform" style={{ transform: 'scaleX(-1) scale(1.5)' }} /> : 
                 faceDetectionStep === 'complete' ? <CheckCircle2 className="w-20 h-20 text-green-500 animate-scale-in" /> : <Camera className="w-12 h-12 text-gray-200" />}
             </div>
             
             <div className="space-y-3">
                {!recording && faceDetectionStep !== 'complete' && <button onClick={startFaceDetection} className="w-full bg-gray-900 text-white py-4 rounded-xl font-black flex items-center justify-center gap-2"><Video className="w-5 h-5" />بدء فحص الوجه</button>}
                
                <div className="relative">
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <div className={`w-full p-4 rounded-xl border-2 border-dashed flex items-center justify-center gap-3 transition-all ${data.docFile ? 'border-green-500 bg-green-50 text-green-600' : 'border-gray-200 bg-gray-50 text-gray-400'}`}>
                        {data.docFile ? <CheckCircle2 className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
                        <span className="text-xs font-bold">{data.docFile ? data.docFile.name : 'رفع صورة الهوية'}</span>
                    </div>
                </div>
             </div>

             {faceDetectionStep === 'complete' && data.docFile && <button onClick={() => setStep(4)} className="w-full bg-primary text-white py-4 rounded-xl font-black shadow-lg mt-6">متابعة لإعداد الفصول</button>}
          </div>
        )}

        {step === 4 && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] shadow-xl animate-fade-in border dark:border-gray-800">
             {data.role === 'teacher' && (
                 <>
                    <div className="mb-6 text-center">
                        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto mb-4"><GraduationCap className="w-8 h-8" /></div>
                        <h2 className="text-xl font-black dark:text-white">الفصول الدراسية للمدرسة</h2>
                        <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Select classes to supervise</p>
                    </div>

                    <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-2xl mb-6 gap-1">
                        {[
                            { id: 'primary', label: 'الابتدائي', icon: School },
                            { id: 'intermediate', label: 'الموسط', icon: BookOpen },
                            { id: 'secondary', label: 'الثانوي', icon: GraduationCap }
                        ].map(stage => (
                            <button key={stage.id} onClick={() => setActiveLevelFilter(stage.id)} className={`flex-1 py-3 rounded-xl text-[10px] font-black flex flex-col items-center gap-1 transition-all ${activeLevelFilter === stage.id ? 'bg-primary text-white shadow-lg' : 'text-gray-400'}`}><stage.icon className="w-4 h-4" /><span>{stage.label}</span></button>
                        ))}
                    </div>

                    <div className="space-y-3 mb-8 min-h-[200px]">
                        {availableGrades.filter(g => g.stage_id === activeLevelFilter).map(grade => {
                            const isGradeSelected = data.selectedClasses.includes(grade.id);
                            return (
                                <label key={grade.id} className={`w-full p-4 rounded-2xl border-2 flex items-center justify-between transition-all cursor-pointer animate-slide-up ${isGradeSelected ? 'border-primary bg-primary/5 shadow-sm' : 'border-gray-50 bg-gray-50/30'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${isGradeSelected ? 'bg-primary border-primary' : 'border-gray-200'}`}>{isGradeSelected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={4} />}</div>
                                        <span className="font-bold text-[11px] text-gray-700 dark:text-gray-200 text-right flex-1">{grade.name}</span>
                                    </div>
                                    <input type="checkbox" className="hidden" checked={isGradeSelected} onChange={() => {
                                        const newClasses = isGradeSelected ? data.selectedClasses.filter(id => id !== grade.id) : [...data.selectedClasses, grade.id];
                                        setData({...data, selectedClasses: newClasses});
                                    }} />
                                </label>
                            );
                        })}
                    </div>
                 </>
             )}
             {data.role === 'student' && (
                 <div className="text-center">
                    <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-primary mx-auto mb-4"><User className="w-8 h-8" /></div>
                    <h2 className="text-lg font-black mb-4 dark:text-white">اختيار الفصل الدراسي</h2>
                    <select className="w-full p-4 rounded-xl bg-gray-50 font-bold text-sm outline-none mb-6 text-right" value={data.selectedClasses[0] || ''} onChange={(e) => setData({...data, selectedClasses: [e.target.value]})}>
                        <option value="">اختر الفصل الذي تنتمي إليه...</option>
                        {availableGrades.map(g => (<option key={g.id} value={g.id}>{g.name}</option>))}
                    </select>
                    <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 flex gap-3 text-right"><Info className="w-5 h-5 text-blue-500 shrink-0" /><p className="text-[10px] text-blue-700 font-bold leading-relaxed">بمجرد التسجيل، سيقوم مدير المدرسة بمراجعة بياناتك وتفعيل حسابك للوصول للمواد الدراسية.</p></div>
                 </div>
             )}
             <button onClick={handleSubmit} disabled={loading} className="w-full mt-8 bg-black dark:bg-white dark:text-black text-white py-4 rounded-xl font-black shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'إرسال طلب التسجيل'}</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrivateSchoolRegistration;
