import { db, ref, get, set, update, remove, push, serverTimestamp } from '../../firebase';
import { LogService } from '../LogService';

export class BaseService {
  protected static async get<T>(path: string): Promise<T | null> {
    try {
      const snapshot = await get(ref(db, path));
      return snapshot.exists() ? (snapshot.val() as T) : null;
    } catch (error) {
      LogService.error(`Failed to get data from ${path}`, 'BaseService', error);
      throw error;
    }
  }

  protected static async update(path: string, data: any): Promise<void> {
    try {
      await update(ref(db, path), {
        ...data,
        updated_at: serverTimestamp()
      });
    } catch (error) {
      LogService.error(`Failed to update data at ${path}`, 'BaseService', error);
      throw error;
    }
  }

  protected static async remove(path: string): Promise<void> {
    try {
      await remove(ref(db, path));
    } catch (error) {
      LogService.error(`Failed to remove data at ${path}`, 'BaseService', error);
      throw error;
    }
  }
}
