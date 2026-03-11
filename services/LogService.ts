import { db, ref, push, serverTimestamp } from '../firebase';

export enum LogLevel {
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  CRITICAL = 'critical'
}

interface AppLog {
  level: LogLevel;
  message: string;
  context?: string;
  userData?: {
    uid: string;
    username: string;
    type: string;
  };
  stack?: string;
  timestamp: any;
  url: string;
}

export class LogService {
  private static getAppLogs() {
    return (window as any).appLogs || [];
  }

  private static setAppLogs(logs: any[]) {
    (window as any).appLogs = logs;
  }

  static async log(level: LogLevel, message: string, context?: string, error?: any) {
    const userSession = localStorage.getItem('classedu_user');
    let userData = undefined;
    
    if (userSession) {
      try {
        const parsed = JSON.parse(userSession);
        userData = {
          uid: parsed.uid,
          username: parsed.username || 'unknown',
          type: parsed.type || 'unknown'
        };
      } catch (e) {}
    }

    const logEntry: AppLog = {
      level,
      message,
      context,
      userData,
      stack: error?.stack,
      timestamp: serverTimestamp(),
      url: window.location.href
    };

    // 1. Local logging (for DebugMonitor)
    const localLogs = this.getAppLogs();
    const newLocalLog = {
        time: new Date().toLocaleTimeString(),
        type: level,
        msg: `${context ? `[${context}] ` : ''}${message}`
    };
    this.setAppLogs([...localLogs, newLocalLog].slice(-50));

    // 2. Remote logging (only for ERROR/CRITICAL in production, or all if needed)
    if (level === LogLevel.ERROR || level === LogLevel.CRITICAL) {
      try {
        const logRef = ref(db, 'sys/system/logs/crashes');
        await push(logRef, logEntry);
      } catch (e) {
        console.error("Failed to push log to Firebase", e);
      }
    }

    // 3. Console logging
    if (level === LogLevel.ERROR) console.error(`[${level.toUpperCase()}] ${message}`, error);
    else if (level === LogLevel.WARN) console.warn(`[${level.toUpperCase()}] ${message}`);
    else console.log(`[${level.toUpperCase()}] ${message}`);
  }

  static info(message: string, context?: string) {
    this.log(LogLevel.INFO, message, context);
  }

  static warn(message: string, context?: string) {
    this.log(LogLevel.WARN, message, context);
  }

  static error(message: string, context?: string, error?: any) {
    this.log(LogLevel.ERROR, message, context, error);
  }
}
