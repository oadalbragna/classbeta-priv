import { ref, set, serverTimestamp, get, push, update } from 'firebase/database';
import { db } from '../firebase';
import { MEDIA_CONFIG } from '../constants/mediaConfig';

export type FileCategory = 'lecture' | 'summary' | 'logo' | 'profile' | 'document' | 'other' | 'system';

export interface UploadResult {
    url: string;
    fileName: string;
    fileId: string;
    shortId: string;
    category: FileCategory;
    size: number;
}

export interface UploadOptions {
    category: FileCategory;
    entityId?: string; // universityId, schoolId, userId etc
    subPath?: string; // collegeId, departmentId etc
    tags?: string[];
}

export const processImage = (
  canvas: HTMLCanvasElement, 
  previewUrl: string, 
  scale: number, 
  removeBg: boolean
): Promise<void> => {
  return new Promise((resolve) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = new Image();
    img.src = previewUrl;
    img.onload = () => {
      const size = 512;
      canvas.width = size;
      canvas.height = size;
      if (!ctx) return resolve();

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const ratio = Math.max(canvas.width / img.width, canvas.height / img.height);
      const sw = img.width * ratio * scale;
      const sh = img.height * ratio * scale;
      ctx.drawImage(img, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh);
      
      if (removeBg) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < imageData.data.length; i += 4) {
          if (imageData.data[i] > 240 && imageData.data[i+1] > 240 && imageData.data[i+2] > 240) {
            imageData.data[i+3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
      }
      resolve();
    };
  });
};

export const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob | null> => {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob);
    }, 'image/png');
  });
};

export const ImageProcessingService = {
    /**
     * Auto-detect category from file properties if not provided
     */
    detectCategory(file: File | Blob): FileCategory {
        if (!(file instanceof File)) return 'other';
        const type = file.type;
        const name = file.name.toLowerCase();

        if (type.startsWith('video/')) return 'lecture';
        if (name.includes('summary') || name.includes('ملخص')) return 'summary';
        if (name.includes('logo') || name.includes('شعار')) return 'logo';
        if (name.includes('profile') || name.includes('avatar') || name.includes('personal')) return 'profile';
        if (type === 'application/pdf' || name.endsWith('.pdf') || name.endsWith('.doc') || name.endsWith('.docx')) return 'document';
        
        return 'other';
    },

    async registerMetadata(
        fileId: string, 
        fileName: string, 
        url: string, 
        size: number,
        type: string,
        options: UploadOptions
    ): Promise<UploadResult> {
        const shortId = `f_${Math.random().toString(36).substring(2, 12)}`;
        const category = options.category || 'other';

        // تحقق من إعدادات التمويه (Camouflage)
        const settingsSnap = await get(ref(db, 'sys/system/settings/media/camouflage_enabled'));
        const isCamouflageEnabled = settingsSnap.exists() ? settingsSnap.val() : true;

        const metadata = {
            id: shortId,
            name: fileName,
            tele_file_id: fileId,
            direct_url: url,
            category: category,
            entityId: options.entityId || 'global',
            subPath: options.subPath || 'root',
            type: type,
            size: size,
            tags: options.tags || [],
            timestamp: serverTimestamp(),
            virtualPath: `${category}/${options.entityId || 'global'}/${options.subPath || 'root'}/${fileName}`,
            camouflage: isCamouflageEnabled
        };

        await set(ref(db, `sys/meta_data/safe_links/${shortId}`), metadata);
        await this.updateStats(metadata);

        return {
            url: isCamouflageEnabled ? `${window.location.origin}${MEDIA_CONFIG.SAFE_LINK_PREFIX}${shortId}` : url,
            fileName: fileName,
            fileId: fileId,
            shortId: shortId,
            category: category,
            size: size
        };
    },

    async uploadToTelegram(
        file: File | Blob, 
        options: UploadOptions = { category: 'other' }
    ): Promise<UploadResult> {
        const category = options.category || this.detectCategory(file);
        const formData = new FormData();
        formData.append('chat_id', MEDIA_CONFIG.CHAT_ID);
        
        let method = 'sendDocument';
        const isVideo = file instanceof File && file.type.startsWith('video/');
        const isImage = (file instanceof File && file.type.startsWith('image/')) || (!(file instanceof File) && file.type === 'image/png');

        if (isVideo) {
            method = 'sendVideo';
            formData.append('video', file);
        } else {
            method = 'sendDocument';
            formData.append('document', file, file instanceof File ? file.name : `upload_${Date.now()}.png`);
        }

        try {
            const response = await fetch(`https://api.telegram.org/bot${MEDIA_CONFIG.BOT_TOKEN}/${method}`, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (!data.ok) throw new Error(data.description || "Telegram Upload Failed");

            const result = data.result;
            const fileData = result.video || result.document || (result.photo ? result.photo[result.photo.length - 1] : null);
            const fileId = fileData.file_id;
            const fileSize = fileData.file_size;

            if (!fileId) throw new Error("Could not retrieve file_id");

            // الحصول على الرابط المباشر
            const fileInfo = await fetch(`https://api.telegram.org/bot${MEDIA_CONFIG.BOT_TOKEN}/getFile?file_id=${fileId}`);
            const fileRes = await fileInfo.json();
            const directUrl = fileRes.ok ? `https://api.telegram.org/file/bot${MEDIA_CONFIG.BOT_TOKEN}/${fileRes.result.file_path}` : "";

            return this.registerMetadata(
                fileId, 
                file instanceof File ? file.name : (isImage ? 'image.png' : 'blob'),
                directUrl,
                fileSize,
                file.type || (isImage ? 'image/png' : 'application/octet-stream'),
                options
            );
        } catch (err) {
            console.error("Telegram Upload Error:", err);
            throw err;
        }
    },

    async updateStats(metadata: any) {
        const statsRef = ref(db, 'sys/system/media_stats');
        const snap = await get(statsRef);
        const stats = snap.exists() ? snap.val() : { 
            totalFiles: 0, 
            totalSize: 0, 
            byCategory: {}, 
            byType: {} 
        };

        stats.totalFiles = (stats.totalFiles || 0) + 1;
        stats.totalSize = (stats.totalSize || 0) + (metadata.size || 0);
        
        const cat = metadata.category;
        stats.byCategory[cat] = (stats.byCategory[cat] || 0) + 1;
        
        const type = metadata.type.split('/')[0];
        stats.byType[type] = (stats.byType[type] || 0) + 1;

        await set(statsRef, stats);
    },

    async deleteFile(shortId: string) {
        const fileRef = ref(db, `sys/meta_data/safe_links/${shortId}`);
        const snap = await get(fileRef);
        if (snap.exists()) {
            const data = snap.val();
            // Optional: Archive instead of permanent delete
            await set(ref(db, `sys/meta_data/media_archive/${shortId}`), {
                ...data,
                archivedAt: serverTimestamp()
            });
            await set(fileRef, null);
            
            // Decr stats
            const statsRef = ref(db, 'sys/system/media_stats');
            const sSnap = await get(statsRef);
            if (sSnap.exists()) {
                const stats = sSnap.val();
                stats.totalFiles = Math.max(0, stats.totalFiles - 1);
                stats.totalSize = Math.max(0, stats.totalSize - data.size);
                if (stats.byCategory[data.category]) stats.byCategory[data.category]--;
                await set(statsRef, stats);
            }
        }
    }
};
