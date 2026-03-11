import type { VercelRequest, VercelResponse } from '@vercel/node';

// التعديل: توكن البوت الثابت المستخدم في المنصة (يفضل مستقبلاً استخدام process.env.TG_BOT_TOKEN)
const BOT_TOKEN = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
const DATABASE_URL = 'https://classedu-web-0703-default-rtdb.firebaseio.com';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { f, dl } = req.query; // f: fileId, dl: force download

  if (!f || typeof f !== 'string') {
    return res.status(400).send('Missing file identifier');
  }

  try {
    // 1. جلب بيانات الملف من Firebase (المسار الموحد الجديد)
    const firebaseRes = await fetch(`${DATABASE_URL}/sys/meta_data/safe_links/${f}.json`);
    let fileData = await firebaseRes.json();

    // محاولة البحث في الأرشيف إذا لم يوجد في المسار الرئيسي
    if (!fileData) {
        const archiveRes = await fetch(`${DATABASE_URL}/sys/meta_data/media_archive/${f}.json`);
        fileData = await archiveRes.json();
    }

    if (!fileData || !fileData.tele_file_id) {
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
          body { font-family: 'Cairo', sans-serif; background-color: #f8fafc; overflow: hidden; }
          .brand-shape { background: linear-gradient(135deg, #0F7143 0%, #064e3b 100%); transform: skewX(-10deg); border-radius: 2rem; box-shadow: 0 25px 50px -12px rgba(15, 113, 67, 0.5); }
          .content-fix { transform: skewX(10deg); }
        </style>
      </head>
      <body class="h-screen w-full flex items-center justify-center p-6">
        <div class="brand-shape p-10 text-white text-center max-w-sm relative overflow-hidden">
           <div class="content-fix flex flex-col items-center">
              <div class="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg mb-6"><span class="text-2xl">⚠️</span></div>
              <h1 class="text-2xl font-black mb-2">يا زول الملف طار!</h1>
              <p class="text-xs opacity-80 mb-8 leading-relaxed">الرابط ده شكلو "مضروب" أو الملف اتحذف نهائياً من السيرفر.</p>
              <a href="/" class="px-8 py-3 bg-white text-[#0F7143] rounded-xl font-black text-xs shadow-xl transition-all active:scale-95">رجعني المنصة</a>
           </div>
        </div>
      </body>
      </html>`;
      return res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8').send(htmlError);
    }

    // 2. التحقق من إعدادات التمويه (Camouflage)
    // يمكن تخزين الخيار في بيانات الملف نفسه أو جلب الإعداد العام
    const settingsRes = await fetch(`${DATABASE_URL}/sys/system/settings/media/camouflage_enabled.json`);
    const isCamouflageEnabled = await settingsRes.json() ?? true;

    // 3. تجديد الرابط من تيليجرام
    const tgFileInfoRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileData.tele_file_id}`);
    const tgFileInfo = await tgFileInfoRes.json();

    if (!tgFileInfo.ok || !tgFileInfo.result.file_path) {
      return res.status(500).send('Unable to renew download link from cloud source');
    }

    const freshDirectUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${tgFileInfo.result.file_path}`;

    // 4. إذا كان التمويه معطلاً، نقوم بالتحويل المباشر (Redirect)
    // ملاحظة: هذا سيكشف التوكن في الترويسات (Referer) أو شريط العنوان إذا لم يتم الحذر، 
    // ولكن هنا سنستخدم الرابط المباشر كما طلب المستخدم.
    if (isCamouflageEnabled === false || fileData.camouflage === false) {
        return res.redirect(302, freshDirectUrl);
    }

    // 5. طلب الملف سرياً (Piping) مع تزييف الترويسات للتمويه التام
    const telegramRes = await fetch(freshDirectUrl);
    if (!telegramRes.ok) return res.status(500).send('Error streaming from cloud source');

    const contentType = telegramRes.headers.get('content-type') || 'application/octet-stream';
    const contentLength = telegramRes.headers.get('content-length');
    const fileName = fileData.name || 'classedu_media_file';

    res.setHeader('Content-Type', contentType);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    
    // تحديد ما إذا كان الملف سيفتح في المتصفح أم يحمل مباشرة
    const disposition = dl === 'true' ? 'attachment' : 'inline';
    res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // تيار البيانات (Streaming)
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
