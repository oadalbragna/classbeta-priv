// api/uploadtype.js
import multer from 'multer';
import fetch from 'node-fetch';
import FormData from 'form-data';

// إعدادات البوت من constants/mediaConfig.ts
const BOT_TOKEN = '8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU';
const CHAT_ID = '1086351274';

const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 } // زيادة الحد إلى 20 ميجا
});

const runMiddleware = (req, res, fn) => {
    return new Promise((resolve, reject) => {
        fn(req, res, (result) => {
            if (result instanceof Error) return reject(result);
            return resolve(result);
        });
    });
};

export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ status: "error", message: "Method Not Allowed" });

    try {
        await runMiddleware(req, res, upload.single('file'));

        if (!req.file) {
            return res.status(400).json({ status: "error", message: "لم يتم استلام أي ملف" });
        }

        const file = req.file;
        const fileName = file.originalname;
        const mimeType = file.mimetype;
        const isVideo = mimeType.startsWith('video/');
        const method = isVideo ? 'sendVideo' : 'sendDocument';

        // الرفع إلى تيليجرام
        const telegramFormData = new FormData();
        telegramFormData.append('chat_id', CHAT_ID);
        telegramFormData.append(isVideo ? 'video' : 'document', file.buffer, { filename: fileName });

        const telegramResponse = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
            method: 'POST',
            body: telegramFormData,
            headers: telegramFormData.getHeaders()
        });

        const telegramResult = await telegramResponse.json();

        if (telegramResult.ok) {
            const result = telegramResult.result;
            // محاولة الحصول على fileId من الكائنات المختلفة
            const fileData = result.video || result.document || (result.photo ? result.photo[result.photo.length - 1] : null);
            const fileId = fileData ? fileData.file_id : null;

            if (!fileId) throw new Error("لم يتم العثور على معرف الملف في استجابة تيليجرام");

            // الحصول على رابط التحميل المباشر من تيليجرام (رابط مؤقت)
            const fileInfoResponse = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileId}`);
            const fileInfo = await fileInfoResponse.json();
            
            let directUrl = "";
            if (fileInfo.ok) {
                directUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${fileInfo.result.file_path}`;
            }

            return res.status(200).json({
                status: "success",
                fileId: fileId,
                fileName: fileName,
                url: directUrl,
                message: "تم الرفع بنجاح إلى بوت بوتانة السحابي"
            });
        } else {
            console.error("Telegram API Error:", telegramResult);
            return res.status(400).json({ status: "error", message: telegramResult.description || "فشل الرفع إلى تيليجرام" });
        }

    } catch (error) {
        console.error("Upload Error:", error);
        return res.status(500).json({
            status: "error",
            message: "خطأ في معالجة الملف: " + error.message
        });
    }
}
