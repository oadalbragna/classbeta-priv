
const DEFAULT_BOT_TOKEN = "8300515932:AAFOj6scD2bqKamDbII87hTANq1PTzJZZmU";

export interface TelegramResponse {
  ok: boolean;
  result?: any;
  description?: string;
}

export const telegramService = {
  async sendMessage(chatId: string, text: string, botToken: string = DEFAULT_BOT_TOKEN): Promise<TelegramResponse> {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text })
    });
    return response.json();
  },

  async sendPhoto(chatId: string, photo: File | string, botToken: string = DEFAULT_BOT_TOKEN): Promise<TelegramResponse> {
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('photo', photo);

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
      method: 'POST',
      body: formData
    });
    return response.json();
  },

  async sendVideo(chatId: string, video: File | string, botToken: string = DEFAULT_BOT_TOKEN): Promise<TelegramResponse> {
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('video', video);

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendVideo`, {
      method: 'POST',
      body: formData
    });
    return response.json();
  },

  async sendDocument(chatId: string, document: File | string, botToken: string = DEFAULT_BOT_TOKEN, onProgress?: (progress: number) => void): Promise<TelegramResponse> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('chat_id', chatId);
      formData.append('document', document);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          const percentComplete = (e.loaded / e.total) * 100;
          onProgress(percentComplete);
        }
      });

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error(`Telegram upload failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error('Telegram upload network error'));
      xhr.open('POST', `https://api.telegram.org/bot${botToken}/sendDocument`);
      xhr.send(formData);
    });
  },

  async getFile(fileId: string, botToken: string = DEFAULT_BOT_TOKEN): Promise<TelegramResponse> {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
    return response.json();
  },

  async deleteMessage(chatId: string, messageId: string | number, botToken: string = DEFAULT_BOT_TOKEN): Promise<TelegramResponse> {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/deleteMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId })
    });
    return response.json();
  }
};
