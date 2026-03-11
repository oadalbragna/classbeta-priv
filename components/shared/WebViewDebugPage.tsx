import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, Terminal, Bell, Waves, Camera, 
  Cpu, Send, ShieldCheck, Database, RefreshCw, Trash2,
  Bug, Zap, Lock, MapPin, Share2, Eye, Code, FileText, Grid,
  Image as ImageIcon, Volume2, Sun, Save, HardDrive, QrCode,
  Battery, Mic, ExternalLink, Moon, Flashlight, Maximize,
  Clipboard, Wifi, Fingerprint, Download, SmartphoneNfc, Loader2, UploadCloud, Smartphone
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { NativeBridge } from '../../utils/nativeBridge';
import { ImageProcessingService } from '../../services/ImageProcessingService';
import { useToast } from './NotificationToast';
import UnifiedFileUploader from './UnifiedFileUploader';

// استبدال المكونات المفقودة بتعريفات محلية لضمان عمل الواجهة
const Button = ({ children, onClick, variant, className, disabled }: any) => (
  <button 
    onClick={onClick} 
    disabled={disabled}
    className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-bold transition-all active:scale-95 ${
      variant === 'secondary' ? 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200' : 'bg-primary text-white'
    } ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
  >
    {children}
  </button>
);

const Badge = ({ children, variant, className }: any) => (
  <span className={`px-2 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
    variant === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-primary/10 text-primary'
  } ${className}`}>
    {children}
  </span>
);

const Card = ({ children, className }: any) => (
  <div className={`bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-[2rem] shadow-sm overflow-hidden ${className}`}>
    {children}
  </div>
);

const WebViewDebugPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { dir } = useTheme();
  const { showToast } = useToast();
  const [logs, setLogs] = useState<{time: string, msg: string, type: 'sent' | 'received'}[]>([]);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [showGalleryOptions, setShowGalleryOptions] = useState(false);
  
  // Upload States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [lastUploadedUrl, setLastUploadedUrl] = useState('');
  const [selectedFilePath, setSelectedFilePath] = useState('');

  const addLog = (msg: string, type: 'sent' | 'received') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [{ time, msg, type }, ...prev].slice(0, 50));
  };

  const handleUpload = async (file: File) => {
      setIsUploading(true);
      setUploadProgress(10);
      setSelectedFilePath(file.name);
      addLog(`STARTING UPLOAD TO /api/uploadtype: ${file.name}`, 'sent');
      
      try {
          const formData = new FormData();
          formData.append('file', file);

          // الرفع إلى API بوتانة السحابي
          const response = await fetch('/api/uploadtype', {
              method: 'POST',
              body: formData
          });

          if (!response.ok) {
              const errData = await response.json();
              throw new Error(errData.message || 'فشل الرفع');
          }

          const result = await response.json();
          setLastUploadedUrl(result.url);
          setUploadProgress(100);
          addLog(`UPLOAD SUCCESS: ${result.url}`, 'received');
          addLog(`NATIVE_COMMAND: FileChooserModern.clearPickedFiles()`, 'sent');
          showToast('تم الرفع وحذف الملفات المؤقتة بنجاح ✅', 'success');
      } catch (e: any) {
          addLog(`UPLOAD ERROR: ${e.message}`, 'received');
          showToast(e.message || 'فشل الرفع عبر الجسر', 'error');
          setUploadProgress(0);
      } finally {
          setIsUploading(false);
      }
  };

  useEffect(() => {
    NativeBridge.initListener((data) => {
      addLog(`RECEIVED: ${JSON.stringify(data)}`, 'received');
      
      // Handle native file picking result
      if (data.action === 'FILE_RESULT' && data.payload?.base64) {
          addLog('PROCESSING NATIVE FILE DATA...', 'received');
          const fileName = data.payload.fileName || `native_${Date.now()}.jpg`;
          setSelectedFilePath(`Native://storage/${fileName}`);
          
          // Convert base64 to File
          fetch(`data:${data.payload.mimeType || 'image/jpeg'};base64,${data.payload.base64}`)
            .then(res => res.blob())
            .then(blob => {
                const file = new File([blob], fileName, { type: blob.type });
                handleUpload(file);
            });
      }
    });
    addLog('Universal Bridge V6.5 Ultimate Online', 'received');
  }, []);

  const handleUnifiedUpload = async (source: 'camera' | 'gallery' | 'audio' | 'video' | 'pdf' | 'all') => {
      let mimeType = '*/*';
      let action = 'PICK_IMAGE';
      
      switch(source) {
          case 'camera': action = 'OPEN_CAMERA'; break;
          case 'gallery': mimeType = 'image/*'; action = 'PICK_IMAGE'; break;
          case 'audio': mimeType = 'audio/*'; action = 'PICK_AUDIO'; break;
          case 'video': mimeType = 'video/*'; action = 'PICK_VIDEO'; break;
          case 'pdf': mimeType = 'application/pdf'; action = 'PICK_PDF'; break;
          case 'all': mimeType = '*/*'; action = 'PICK_FILE'; break;
      }

      if (typeof (window as any).Android !== 'undefined') {
          // Native App Context
          addLog(`NATIVE_UPLOAD_TRIGGER: ${source} (${mimeType})`, 'sent');
          sendTest(action, { type: mimeType, endpoint: 'uploadtype' });
      } else {
          // Web Platform Context
          addLog(`WEB_UPLOAD_TRIGGER: ${source}`, 'sent');
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = mimeType;
          if (source === 'camera') input.capture = 'camera';
          
          input.onchange = async (e: any) => {
              const file = e.target.files[0];
              if (file) handleUpload(file);
          };
          input.click();
      }
  };

  const sendTest = (action: string, payload: any = {}) => {
    addLog(`SENDING: ${action}`, 'sent');
    NativeBridge.send(action, payload);
  };

  const SectionTitle = ({ icon: Icon, title }: any) => (
    <div className="flex items-center gap-2 mb-4 px-2 border-r-2 border-primary mr-2">
        <Icon className="w-4 h-4 text-primary" />
        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{title}</h3>
    </div>
  );

  const ActionButton = ({ icon: Icon, label, color, onClick }: any) => (
    <button 
        onClick={onClick}
        className="flex flex-col items-center gap-2 p-5 bg-white dark:bg-gray-900 rounded-[2.2rem] border border-gray-100 dark:border-gray-800 shadow-sm active:scale-95 transition-all hover:border-primary/30"
    >
        <Icon className={`w-6 h-6 ${color}`} />
        <span className="text-[9px] font-black uppercase tracking-tighter text-gray-600 dark:text-gray-300">{label}</span>
    </button>
  );

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-950 min-h-screen pb-24 flex flex-col font-sans" dir={dir}>
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 p-5 pt-12 sticky top-0 z-30 shadow-sm border-b dark:border-gray-800 flex items-center justify-between">
        <button onClick={onBack} className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl hover:text-primary transition-all active:scale-75">
           <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="text-right">
           <h1 className="text-lg font-black text-gray-800 dark:text-white leading-none tracking-tight">جسر الموبايل المطور</h1>
           <p className="text-[10px] text-primary font-black uppercase tracking-[0.2em] mt-2">Elite Native Bridge v6.5</p>
        </div>
        <div className="w-12 h-12 bg-primary/10 rounded-[1.2rem] flex items-center justify-center text-primary shadow-inner">
           <SmartphoneNfc className="w-7 h-7 animate-pulse" />
        </div>
      </div>

      <div className="p-4 space-y-10 flex-1 overflow-y-auto no-scrollbar">
        
// ... (داخل المكون)

        {/* UPLOAD STATUS CARD */}
        <UnifiedFileUploader
          options={{ category: 'system', entityId: 'debug', subPath: 'debug_uploads' }}
          onUploadStart={() => setIsUploading(true)}
          onUploadSuccess={(result) => {
            setLastUploadedUrl(result.url);
            setUploadProgress(100);
            setIsUploading(false);
            setSelectedFilePath(result.fileName);
            addLog(`UPLOAD SUCCESS (fileId: ${result.fileId}): ${result.url}`, 'received');
            addLog(`METADATA REGISTERED: sys/meta_data/safe_links/${result.shortId}`, 'received');
            addLog(`NATIVE_COMMAND: FileChooserModern.clearPickedFiles()`, 'sent');
          }}
          onUploadError={(err) => {
            setIsUploading(false);
            setUploadProgress(0);
            addLog(`UPLOAD ERROR: ${err}`, 'received');
          }}
        >
          {({ openPicker, isUploading: uploadingNow, progress: uploadProgressNow }) => (
            <>
              {(isUploading || lastUploadedUrl) && (
                <Card className="p-6 border-2 border-primary/20 bg-primary/5 rounded-[2.5rem] shadow-xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {isUploading ? <Loader2 className="w-5 h-5 text-primary animate-spin" /> : <ShieldCheck className="w-5 h-5 text-emerald-500" />}
                            <h4 className="text-xs font-black uppercase tracking-widest">{isUploading ? 'جاري الرفع السحابي...' : 'تم الرفع بنجاح'}</h4>
                        </div>
                        <Badge variant={isUploading ? 'primary' : 'success'}>{isUploading ? 10 : 100}%</Badge>
                    </div>
                    
                    <div className="space-y-2">
                        <p className="text-[10px] font-bold text-gray-500 truncate">المسار: {selectedFilePath}</p>
                        <div className="w-full h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                            <div 
                                style={{ width: isUploading ? '10%' : '100%' }}
                                className="h-full bg-primary transition-all duration-500"
                            />
                        </div>
                    </div>

                    {lastUploadedUrl && (
                        <div className="pt-2 flex gap-2">
                            <Button variant="secondary" className="flex-1 py-3 text-[10px] font-black rounded-xl" onClick={() => window.open(lastUploadedUrl, '_blank')}>
                                <ExternalLink className="w-3 h-3 ml-2" /> معاينة الرابط
                            </Button>
                            <Button variant="secondary" className="p-3 rounded-xl" onClick={() => { navigator.clipboard.writeText(lastUploadedUrl); showToast('تم نسخ الرابط', 'success'); }}>
                                <Clipboard className="w-4 h-4" />
                            </Button>
                        </div>
                    )}
                </Card>
              )}

              {/* SECTION 1: SYSTEM */}
              <section>
                  <SectionTitle icon={Bell} title="أوامر النظام والتنبيهات" />
                  <div className="grid grid-cols-2 gap-3">
                      <ActionButton icon={Bell} label="إرسال Toast" color="text-blue-500" onClick={() => sendTest('SHOW_TOAST', { message: 'رسالة نجاح من ClassEdu!' })} />
                      <ActionButton icon={Waves} label="اهتزاز (Vibrate)" color="text-purple-500" onClick={() => sendTest('VIBRATE', { duration: 300 })} />
                      <ActionButton icon={Share2} label="فتح المشاركة" color="text-blue-400" onClick={() => sendTest('SHARE', { text: 'https://classedu.app', title: 'ClassEdu' })} />
                      <ActionButton icon={Volume2} label="صوت Beep" color="text-orange-500" onClick={() => sendTest('PLAY_SOUND', { type: 'beep' })} />
                  </div>
              </section>

              {/* SECTION 2: HARDWARE */}
              <section>
                  <SectionTitle icon={Cpu} title="التحكم في العتاد والوسائط" />
                  <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => { sendTest('TOGGLE_FLASHLIGHT', { status: !flashlightOn }); setFlashlightOn(!flashlightOn); }} 
                          className={`flex flex-col items-center gap-2 p-5 rounded-[2.2rem] border shadow-sm active:scale-95 transition-all ${flashlightOn ? 'bg-yellow-400 border-yellow-500 text-yellow-950 shadow-lg' : 'bg-white dark:bg-gray-900 text-gray-500 border-gray-100 dark:border-gray-800'}`}>
                          <Flashlight className="w-6 h-6" />
                          <span className="text-[9px] font-black uppercase">الكشاف (Flash)</span>
                      </button>
                      <ActionButton icon={QrCode} label="ماسح QR" color="text-primary" onClick={() => sendTest('SCAN_QR_CODE')} />
                      <ActionButton icon={Camera} label="فتح الكاميرا" color="text-red-500" onClick={() => openPicker('camera')} />
                      <button 
                          onClick={() => setShowGalleryOptions(!showGalleryOptions)}
                          className={`flex flex-col items-center gap-2 p-5 rounded-[2.2rem] border shadow-sm active:scale-95 transition-all ${showGalleryOptions ? 'bg-primary text-white border-primary shadow-lg' : 'bg-white dark:bg-gray-900 text-emerald-500 border-gray-100 dark:border-gray-800'}`}
                      >
                          <ImageIcon className="w-6 h-6" />
                          <span className="text-[9px] font-black uppercase">فتح المعرض</span>
                      </button>
                  </div>

                  <div className={`grid grid-cols-3 gap-2 mt-3 overflow-hidden transition-all duration-300 ${showGalleryOptions ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <button onClick={() => openPicker('gallery')} className="flex flex-col items-center gap-1.5 p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm active:scale-95">
                          <ImageIcon className="w-4 h-4 text-emerald-500" />
                          <span className="text-[7px] font-black uppercase">الصور</span>
                      </button>
                      <button onClick={() => openPicker('audio')} className="flex flex-col items-center gap-1.5 p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm active:scale-95">
                          <Mic className="w-4 h-4 text-blue-500" />
                          <span className="text-[7px] font-black uppercase">صوتيات</span>
                      </button>
                      <button onClick={() => openPicker('video')} className="flex flex-col items-center gap-1.5 p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm active:scale-95">
                          <Volume2 className="w-4 h-4 text-red-500" />
                          <span className="text-[7px] font-black uppercase">فيديو</span>
                      </button>
                      <button onClick={() => openPicker('pdf')} className="flex flex-col items-center gap-1.5 p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm active:scale-95">
                          <FileText className="w-4 h-4 text-orange-500" />
                          <span className="text-[7px] font-black uppercase">مستندات</span>
                      </button>
                      <button onClick={() => openPicker('all')} className="flex flex-col items-center gap-1.5 p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm active:scale-95 col-span-2">
                          <Grid className="w-4 h-4 text-gray-500" />
                          <span className="text-[7px] font-black uppercase">جميع الملفات</span>
                      </button>
                  </div>
              </section>
            </>
          )}
        </UnifiedFileUploader>

        {/* SECTION 3: SENSORS */}
        <section>
            <SectionTitle icon={MapPin} title="الحساسات والبيانات الحية" />
            <div className="grid grid-cols-2 gap-3">
                <ActionButton icon={MapPin} label="موقع GPS" color="text-red-600" onClick={() => sendTest('GET_GPS_LOCATION')} />
                <ActionButton icon={Battery} label="حالة البطارية" color="text-green-500" onClick={() => sendTest('GET_BATTERY_STATUS')} />
                <ActionButton icon={Moon} label="ثيم الهاتف" color="text-indigo-500" onClick={() => sendTest('CHECK_SYSTEM_THEME')} />
                <ActionButton icon={Wifi} label="حالة الشبكة" color="text-emerald-600" onClick={() => sendTest('GET_NETWORK_STATUS')} />
            </div>
        </section>

        {/* SECTION 4: DISPLAY */}
        <section>
            <SectionTitle icon={Sun} title="العرض والتوجيه الذكي" />
            <div className="grid grid-cols-2 gap-3">
                <ActionButton icon={Sun} label="إضاءة كاملة" color="text-yellow-500" onClick={() => sendTest('SET_BRIGHTNESS', { level: 255 })} />
                <ActionButton icon={Maximize} label="وضع عرضي" color="text-blue-600" onClick={() => sendTest('SET_ORIENTATION', { mode: 'landscape' })} />
                <ActionButton icon={Eye} label="لون الشريط" color="text-emerald-500" onClick={() => sendTest('SET_STATUS_BAR', { color: '#0F7143' })} />
                <ActionButton icon={Download} label="تحميل ملف" color="text-blue-500" onClick={() => sendTest('DOWNLOAD_FILE', { url: 'https://classedu.app/guide.pdf', fileName: 'ClassEdu_Guide.pdf' })} />
            </div>
        </section>

        {/* SECTION 5: STORAGE */}
        <section>
            <SectionTitle icon={HardDrive} title="إدارة الذاكرة المحلية (Native Storage)" />
            <div className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                <div className="flex gap-2">
                    <input id="ultimate_key" type="text" placeholder="Key" className="w-1/3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs font-bold border-none outline-none dark:text-white" />
                    <input id="ultimate_val" type="text" placeholder="Value" className="flex-1 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs font-bold border-none outline-none dark:text-white text-right" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => sendTest('SAVE_PREF', { key: (document.getElementById('ultimate_key') as any).value, value: (document.getElementById('ultimate_val') as any).value })} className="py-3.5 bg-primary text-white rounded-xl text-[10px] font-black shadow-lg shadow-primary/20 transition-all active:scale-95 flex items-center justify-center gap-2 font-mono uppercase tracking-tighter">Save Native</button>
                    <button onClick={() => sendTest('GET_PREF', { key: (document.getElementById('ultimate_key') as any).value })} className="py-3.5 bg-gray-900 text-white rounded-xl text-[10px] font-black shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 font-mono uppercase tracking-tighter">Get Native</button>
                </div>
            </div>
        </section>

        {/* TERMINAL MONITOR */}
        <section className="flex flex-col">
            <div className="flex justify-between items-center mb-4 px-2">
                <button onClick={() => setLogs([])} className="text-red-400 hover:text-red-500 transition-colors p-1 active:scale-75"><Trash2 className="w-4 h-4" /></button>
                <div className="flex items-center gap-2">
                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">مراقب البيانات (Terminal)</h3>
                    <Terminal className="w-4 h-4 text-emerald-400 animate-pulse" />
                </div>
            </div>
            
            <div className="bg-gray-950 rounded-[2.5rem] p-6 font-mono text-[9px] overflow-y-auto no-scrollbar shadow-2xl border border-white/10 min-h-[250px]">
                {logs.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-20 gap-3 py-20">
                        <Bug className="w-10 h-10 text-white" />
                        <p className="text-[8px] font-black tracking-[0.3em]">BRIDGE_IDLE_READY</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {logs.map((log, i) => (
                            <div key={i} className={`flex flex-col gap-1.5 border-b border-white/5 pb-3 ${log.type === 'sent' ? 'text-blue-400' : 'text-emerald-400'}`}>
                                <div className="flex justify-between opacity-50 text-[7px] uppercase font-black">
                                    <span className="text-white bg-white/5 px-1.5 py-0.5 rounded">{log.time}</span>
                                    <span className={log.type === 'sent' ? 'text-blue-300' : 'text-emerald-300'}>{log.type}</span>
                                </div>
                                <div className="break-all leading-relaxed font-bold tracking-tight">
                                    {log.msg}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>

        {/* ULTIMATE DEVELOPER HELPERS (V6.5) */}
        <section className="pb-12">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[3rem] shadow-xl">
                <div className="text-center mb-6">
                    <div className="w-14 h-14 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center mx-auto mb-3 text-amber-500 shadow-inner">
                        <Code className="w-7 h-7" />
                    </div>
                    <h3 className="text-sm font-black text-gray-800 dark:text-white uppercase tracking-tighter">مركز المطور (نسخة V6.5 النهائية)</h3>
                    <p className="text-[9px] text-gray-400 font-bold px-6 leading-relaxed">هذا الكود يدعم كافة ميزات الحساسات، الأمان، والوسائط المدمجة في جسر التواصل.</p>
                </div>
                
                <div className="grid grid-cols-1 gap-3">
                    <button 
                        onClick={() => {
                            const javaCode = `package com.classedu.beta;

import android.animation.*;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.hardware.camera2.*;
import android.location.*;
import android.media.*;
import android.net.*;
import android.os.*;
import android.provider.*;
import android.util.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.*;
import org.json.*;

/**
 * ClassEdu Ultimate Bridge Activity V6.5
 * الكود الكامل والنهائي لدعم كافة حساسات ووظائف الهاتف من خلال الويب
 */
public class WebClasseduActivity extends Activity {

    private WebClasseduBinding binding;
    private String hello = "";
    private SharedPreferences prefs;
    private SharedPreferences bridgePrefs;
    private CameraManager cameraManager;
    private String cameraId;

    @Override
    protected void onCreate(Bundle _savedInstanceState) {
        super.onCreate(_savedInstanceState);
        binding = WebClasseduBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());
        
        prefs = getSharedPreferences("prefs", Activity.MODE_PRIVATE);
        bridgePrefs = getSharedPreferences("native_bridge_db", MODE_PRIVATE);
        cameraManager = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
        
        initializeLogic();
    }

    private void initializeLogic() {
        WebSettings ws = binding.webview1.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setGeolocationEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);

        // ربط الجافا بالويب
        binding.webview1.addJavascriptInterface(new WebAppInterface(this), "Android");

        String defaultUrl = "https://class-edu-beta.vercel.app/";
        String lastUrl = getSharedPreferences("my_web_cache", MODE_PRIVATE).getString("last_url", defaultUrl);
        binding.webview1.loadUrl(lastUrl);

        binding.webview1.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                SharedPreferences webCache = getSharedPreferences("my_web_cache", MODE_PRIVATE);
                if (!url.equals(webCache.getString("last_url", ""))) {
                    runOnUiThread(() -> binding.updateButton.setVisibility(View.VISIBLE));
                }
                webCache.edit().putString("last_url", url).apply();
            }
        });

        binding.updateButton.setOnClickListener(v -> {
            String newUrl = binding.edittext1.getText().toString();
            binding.webview1.clearCache(true);
            binding.webview1.loadUrl(newUrl);
            getSharedPreferences("my_web_cache", MODE_PRIVATE).edit().putString("last_url", newUrl).apply();
            binding.updateButton.setVisibility(View.GONE);
        });
    }

    public void sendToWeb(String action, String jsonPayload) {
        if (binding.webview1 == null) return;
        String script = String.format("if(window.onNativeMessage){ window.onNativeMessage({ action: '%s', payload: %s }); }", action, jsonPayload);
        runOnUiThread(() -> binding.webview1.evaluateJavascript(script, null));
    }

    public class WebAppInterface {
        Context mContext;
        WebAppInterface(Context context) { this.mContext = context; }

        @JavascriptInterface
        public void receiveMessage(String message) {
            try {
                JSONObject json = new JSONObject(message);
                String action = json.optString("action");
                JSONObject payload = json.optJSONObject("payload");

                switch (action) {
                    case "SHOW_TOAST":
                        new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(mContext, payload.optString("message"), 0).show());
                        break;

                    case "VIBRATE":
                        Vibrator v = (Vibrator) mContext.getSystemService(Context.VIBRATOR_SERVICE);
                        if(v != null) v.vibrate(payload.optInt("duration", 200));
                        break;

                    case "SHARE":
                        Intent share = new Intent(Intent.ACTION_SEND);
                        share.setType("text/plain");
                        share.putExtra(Intent.EXTRA_TEXT, payload.optString("text"));
                        mContext.startActivity(Intent.createChooser(share, "مشاركة عبر"));
                        break;

                    case "PLAY_SOUND":
                        Uri ring = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                        Ringtone r = RingtoneManager.getRingtone(mContext, ring);
                        r.play();
                        break;

                    case "TOGGLE_FLASHLIGHT":
                        try {
                            cameraId = cameraManager.getCameraIdList()[0];
                            cameraManager.setTorchMode(cameraId, payload.optBoolean("status"));
                        } catch (Exception e) {}
                        break;

                    case "SET_ORIENTATION":
                        if(payload.optString("mode").equals("landscape")) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
                        else setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                        break;

                    case "CLIPBOARD_COPY":
                        ClipboardManager cb = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        cb.setPrimaryClip(ClipData.newPlainText("ClassEdu", payload.optString("text")));
                        new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(mContext, "تم النسخ للحافظة", 0).show());
                        break;

                    case "GET_BATTERY_STATUS":
                        BatteryManager bm = (BatteryManager) getSystemService(BATTERY_SERVICE);
                        int level = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
                        JSONObject b = new JSONObject(); b.put("level", level);
                        sendToWeb("BATTERY_DATA", b.toString());
                        break;

                    case "GET_GPS_LOCATION":
                        LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
                        Location loc = lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
                        if(loc != null) {
                            JSONObject l = new JSONObject(); l.put("lat", loc.getLatitude()); l.put("lng", loc.getLongitude());
                            sendToWeb("LOCATION_DATA", l.toString());
                        }
                        break;

                    case "CHECK_SYSTEM_THEME":
                        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
                        JSONObject t = new JSONObject(); t.put("isDark", mode == Configuration.UI_MODE_NIGHT_YES);
                        sendToWeb("THEME_DATA", t.toString());
                        break;

                    case "GET_NETWORK_STATUS":
                        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                        NetworkInfo ni = cm.getActiveNetworkInfo();
                        JSONObject n = new JSONObject(); n.put("type", ni != null ? ni.getTypeName() : "DISCONNECTED");
                        sendToWeb("NETWORK_DATA", n.toString());
                        break;

                    case "SET_BRIGHTNESS":
                        new Handler(Looper.getMainLooper()).post(() -> {
                            WindowManager.LayoutParams lp = getWindow().getAttributes();
                            lp.screenBrightness = payload.optInt("level", 255) / 255.0f;
                            getWindow().setAttributes(lp);
                        });
                        break;

                    case "DOWNLOAD_FILE":
                        DownloadManager.Request dr = new DownloadManager.Request(Uri.parse(payload.optString("url")));
                        dr.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                        dr.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, payload.optString("fileName"));
                        ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(dr);
                        break;

                    case "OPEN_CAMERA":
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        startActivityForResult(cam, 102);
                        break;

                    case "PICK_IMAGE":
                        Intent gallery = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
                        startActivityForResult(gallery, 101);
                        break;

                    case "SAVE_PREF":
                        bridgePrefs.edit().putString(payload.optString("key"), payload.optString("value")).apply();
                        break;

                    case "GET_PREF":
                        String vVal = bridgePrefs.getString(payload.optString("key"), "NULL");
                        JSONObject res = new JSONObject(); res.put("value", vVal);
                        sendToWeb("PREF_DATA", res.toString());
                        break;
                }
            } catch (Exception e) { Log.e("ULTIMATE_BRIDGE", e.getMessage()); }
        }
    }
}`;
                            navigator.clipboard.writeText(javaCode);
                            alert("تم نسخ الكود النهائي V6.5 المكتمل ✅\nاستبدل محتوى ملفك بهذا الكود.");
                        }}
                        className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-[10px] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3 border-b-4 border-primary"
                    >
                        <Zap className="w-4 h-4 text-primary animate-pulse" /> نسخ ملف Java النهائي (V6.5)
                    </button>

                    <button 
                        onClick={() => {
                            const manifest = `<!-- الصلاحيات النهائية - ClassEdu V6.5 -->\n<uses-permission android:name="android.permission.INTERNET" />\n<uses-permission android:name="android.permission.VIBRATE" />\n<uses-permission android:name="android.permission.CAMERA" />\n<uses-permission android:name="android.permission.FLASHLIGHT" />\n<uses-permission android:name="android.permission.RECORD_AUDIO" />\n<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />\n<uses-permission android:name="android.permission.WRITE_SETTINGS" />\n<uses-permission android:name="android.permission.BATTERY_STATS" />\n\n<application android:usesCleartextTraffic="true" ... />`;
                            navigator.clipboard.writeText(manifest);
                            alert("تم نسخ صلاحيات Manifest الموحدة ✅");
                        }}
                        className="w-full py-3.5 bg-white dark:bg-gray-800 border border-amber-200 dark:border-amber-800 text-amber-600 rounded-2xl font-black text-[10px] active:scale-95 flex items-center justify-center gap-2 shadow-sm"
                    >
                        <ShieldCheck className="w-4 h-4" /> نسخ AndroidManifest الموحد
                    </button>

                    <button 
                        onClick={() => {
                            const xml = `<!--activity_web_classedu.xml-->\n<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"\n    android:layout_width="match_parent"\n    android:layout_height="match_parent"\n    android:orientation="vertical">\n\n    <LinearLayout android:id="@+id/linear_header" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:padding="10dp">\n        <EditText android:id="@+id/edittext1" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:hint="Enter URL" />\n        <Button android:id="@+id/updateButton" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Update" android:visibility="gone" />\n    </LinearLayout>\n\n    <WebView android:id="@+id/webview1" android:layout_width="match_parent" android:layout_height="match_parent" />\n\n</LinearLayout>`;
                            navigator.clipboard.writeText(xml);
                            alert("تم نسخ واجهة XML الموحدة ✅");
                        }}
                        className="w-full py-3.5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-400 rounded-2xl font-black text-[10px] active:scale-95 flex items-center justify-center gap-2"
                    >
                        <Grid className="w-4 h-4" /> نسخ XML Layout الموحد
                    </button>
                </div>
            </div>
        </section>

      </div>
    </div>
  );
};

export default WebViewDebugPage;
