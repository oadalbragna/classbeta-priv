// api/uploadtype.js
import multer from 'multer';
import fetch from 'node-fetch';
import FormData from 'form-data';

// إعداد multer لتخزين الملف في الذاكرة مؤقتاً (Memory Storage)
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // حد أقصى 10 ميجا بايت
});

// دالة مساعدة لتشغيل middleware في بيئة Vercel
const runMiddleware = (req, res, fn) => {
    return new Promise((resolve, reject) => {
        fn(req, res, (result) => {
            if (result instanceof Error) return reject(result);
            return resolve(result);
        });
    });
};

// تعطيل bodyParser الافتراضي للسماح لـ multer بمعالجة الملف
export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function handler(req, res) {
    // إعدادات CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();

    if (req.method !== 'POST') {
        return res.status(405).json({ status: "error", message: "Method Not Allowed" });
    }

    try {
        // 1. استقبال الملف من طلب POST (حقل "file")
        await runMiddleware(req, res, upload.single('file'));

        if (!req.file) {
            return res.status(400).json({ status: "error", message: "لم يتم استلام أي ملف" });
        }

        const file = req.file;
        const fileName = file.originalname;
        const mimeType = file.mimetype;
        const extension = fileName.split('.').pop();

        // 2. رفع الملف إلى خدمة تخزين سحابية مؤقتة للحصول على رابط مباشر
        const formData = new FormData();
        formData.append('file', file.buffer, { filename: fileName });

        const uploadResponse = await fetch('https://tmpfiles.org/api/v1/upload', {
            method: 'POST',
            body: formData
        });

        const uploadResult = await uploadResponse.json();

        if (uploadResult.status === 'success') {
            // تحويل رابط المعاينة إلى رابط تحميل مباشر
            const directUrl = uploadResult.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');

            // 3. إرجاع الرد النهائي المطلوب
            return res.status(200).json({
                status: "success",
                fileId: "BUTANA_" + Date.now(),
                fileName: fileName,
                type: mimeType,
                extension: extension,
                url: directUrl, // الرابط المباشر للملف
                message: "تم الرفع بنجاح إلى سيرفر بوتانة السحابي"
            });
        } else {
            throw new Error("فشل الرفع للسيرفر السحابي");
        }

    } catch (error) {
        console.error("Upload Error:", error);
        return res.status(500).json({
            status: "error",
            message: "خطأ في معالجة الملف: " + error.message
        });
    }
}
