
import type { VercelRequest, VercelResponse } from '@vercel/node';

// التعديل رقم (15): توكن البوت الثابت المستخدم في المنصة
const BOT_TOKEN = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { f } = req.query;

  if (!f || typeof f !== 'string') {
    return res.status(400).send('Missing file identifier');
  }

  try {
    // 1. جلب بيانات الملف من Firebase (المعرف المختصر)
    const firebaseRes = await fetch(`https://classedu-web-0703-default-rtdb.firebaseio.com/meta_data/safe_links/${f}.json`);
    const fileData = await firebaseRes.json();

    if (!fileData || !fileData.tele_file_id) {
      // عرض صفحة خطأ مخصصة بتصميم الهوية (مائلة) واللهجة السودانية
      const htmlError = `
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>الملف غير موجود | ClassEdu</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet">
        <style>
          body { 
            font-family: 'Cairo', sans-serif; 
            background-color: #f8fafc; 
            background-image: radial-gradient(#0F7143 0.5px, transparent 0.5px), radial-gradient(#0F7143 0.5px, #f8fafc 0.5px);
            background-size: 20px 20px;
            background-position: 0 0, 10px 10px;
            overflow: hidden;
          }
          .brand-shape {
            background: linear-gradient(135deg, #0F7143 0%, #064e3b 100%);
            transform: skewX(-10deg);
            border-radius: 2rem;
            box-shadow: 0 25px 50px -12px rgba(15, 113, 67, 0.5);
            border: 4px solid rgba(255,255,255,0.1);
          }
          .content-fix {
            transform: skewX(10deg);
          }
          .cutout {
            position: absolute;
            top: 50%;
            right: -25px;
            width: 70px;
            height: 40px;
            background: rgba(255,255,255,0.05);
            border-radius: 30px 0 0 30px;
            transform: translateY(-50%);
          }
        </style>
      </head>
      <body class="h-screen w-full flex items-center justify-center">
        
        <div class="relative z-10 max-w-xs w-full mx-6">
           <div class="brand-shape p-10 text-white relative overflow-hidden">
              <!-- Decorative Cutout mimicking the 'E' style -->
              <div class="cutout"></div>
              <div class="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>

              <div class="content-fix flex flex-col items-center text-center">
                  
                  <!-- Icon Container -->
                  <div class="mb-6 relative">
                     <div class="w-20 h-20 bg-white rounded-2xl rotate-3 flex items-center justify-center shadow-lg z-10 relative">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-10 h-10 text-[#0F7143]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                           <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                     </div>
                     <div class="absolute inset-0 bg-[#39B54A] rounded-2xl rotate-12 opacity-50 blur-sm"></div>
                  </div>

                  <!-- Text Content (Sudanese Dialect) -->
                  <h1 class="text-3xl font-black mb-2 drop-shadow-sm">يا زول الملف طار!</h1>
                  <p class="text-sm font-bold opacity-90 leading-relaxed mb-8 text-green-50">
                     والله يا حبيب الرابط ده شكلو "مضروب" أو الملف اتحذف من السيرفر.<br/>
                     كدي روق المنقة وارجع شوف ليك صرفة تانية.
                  </p>

                  <!-- Action Button -->
                  <a href="/" class="block w-full py-3.5 bg-white text-[#0F7143] rounded-xl font-black text-sm shadow-xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-transform active:scale-95 border-b-4 border-gray-200">
                     <span>رجعني المنصة</span>
                     <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                  </a>

              </div>
           </div>
           
           <div class="mt-8 text-center">
              <p class="text-[10px] font-black tracking-[0.3em] uppercase text-[#0F7143] opacity-60">ClassEdu Secure Gateway</p>
           </div>
        </div>

      </body>
      </html>
      `;
      return res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8').send(htmlError);
    }

    // 2. تجديد الرابط: طلب مسار الملف الحالي من تيليجرام باستخدام المعرف الدائم (file_id)
    const tgFileInfoRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileData.tele_file_id}`);
    const tgFileInfo = await tgFileInfoRes.json();

    if (!tgFileInfo.ok || !tgFileInfo.result.file_path) {
      return res.status(500).send('Unable to renew download link from cloud source');
    }

    const freshDirectUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${tgFileInfo.result.file_path}`;

    // 3. طلب الملف الفعلي من الرابط الجديد سرياً (Piping)
    const telegramRes = await fetch(freshDirectUrl);

    if (!telegramRes.ok) {
      return res.status(500).send('Error streaming from cloud source');
    }

    // 4. تزييف الترويسات (Headers) للتمويه التام
    const contentType = telegramRes.headers.get('content-type') || 'application/octet-stream';
    const contentLength = telegramRes.headers.get('content-length');
    const fileName = fileData.name || 'classedu_media_file';

    res.setHeader('Content-Type', contentType);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    // جعل الملف يظهر كأنه محمل من الموقع نفسه
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');

    // 5. تمرير تدفق البيانات (Piping the stream)
    if (!telegramRes.body) throw new Error('No body in response');
    
    const reader = telegramRes.body.getReader();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }

    res.end();
  } catch (error) {
    console.error('Secure Proxy Error:', error);
    res.status(500).send('Internal Server Error in Secure Media Bridge');
  }
}
