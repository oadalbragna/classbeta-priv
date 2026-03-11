/**
 * ClassEdu Native Bridge Service V3.0
 * منظومة التواصل الاحترافية بين الويب وتطبيق الـ APK
 */

export const NativeBridge = {
    // 1. إرسال أمر عام للأندرويد
    send: (action: string, payload: any = {}) => {
        const message = JSON.stringify({ action, payload, timestamp: Date.now() });
        const android = (window as any).Android;
        if (android) {
            if (android.receiveMessage) android.receiveMessage(message);
            else if (android.postMessage) android.postMessage(message);
        } else if ((window as any).ReactNativeWebView) {
            (window as any).ReactNativeWebView.postMessage(message);
        } else {
            console.warn("[NativeBridge] بيئة التشغيل ليست تطبيق موبايل.");
        }
    },

    // 2. وظائف النظام الأساسية
    showToast: (msg: string) => NativeBridge.send('SHOW_TOAST', { message: msg }),
    vibrate: (duration: number = 100) => NativeBridge.send('VIBRATE', { duration }),
    share: (text: string) => NativeBridge.send('SHARE', { text }),
    setStatusBar: (color: string) => NativeBridge.send('SET_STATUS_BAR', { color }),
    
    // 3. وظائف الحساسات والوسائط (V3.0)
    getGPS: () => NativeBridge.send('GET_GPS_LOCATION'),
    pickImage: () => NativeBridge.send('PICK_IMAGE'),
    setBrightness: (level: number) => NativeBridge.send('SET_BRIGHTNESS', { level }),
    playSound: (type: 'notification' | 'beep') => NativeBridge.send('PLAY_SOUND', { type }),
    
    // 4. إدارة الذاكرة الدائمة في الهاتف
    savePref: (key: string, value: string) => NativeBridge.send('SAVE_PREF', { key, value }),
    getPref: (key: string) => NativeBridge.send('GET_PREF', { key }),

    // --- Enterprise Features V4.0 ---
    scanQR: () => NativeBridge.send('SCAN_QR_CODE'),
    getBattery: () => NativeBridge.send('GET_BATTERY_STATUS'),
    recordAudio: (action: 'start' | 'stop') => NativeBridge.send('AUDIO_RECORD', { action }),
    openUrl: (url: string) => NativeBridge.send('OPEN_EXTERNAL_URL', { url }),
    checkTheme: () => NativeBridge.send('CHECK_SYSTEM_THEME'),

    // --- Elite Features V5.0 ---
    toggleFlashlight: (status: boolean) => NativeBridge.send('TOGGLE_FLASHLIGHT', { status }),
    authenticate: () => NativeBridge.send('BIOMETRIC_AUTH'),
    setOrientation: (mode: 'portrait' | 'landscape' | 'sensor') => NativeBridge.send('SET_ORIENTATION', { mode }),
    copyToClipboard: (text: string) => NativeBridge.send('CLIPBOARD_COPY', { text }),
    getNetworkInfo: () => NativeBridge.send('GET_NETWORK_STATUS'),

    // 5. الاستماع للردود القادمة من الأندرويد
    initListener: (onMessage: (data: any) => void) => {
        (window as any).onNativeMessage = (data: any) => {
            try {
                const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
                onMessage(parsedData);
            } catch (e) {
                console.error("[NativeBridge] خطأ في معالجة الرد:", e);
            }
        };
    }
};
