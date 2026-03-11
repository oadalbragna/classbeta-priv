import { AccountType, UniversityAdminRole, PrivateSchoolAdminRole } from './auth';

export interface UserSchema {
  user_id: string;
  account_type: 'school' | 'university' | 'private_school' | 'personal';
  is_type: 'student' | 'tetcher' | 'user' | 'admin' | 'owner';
  is_user_ban: 'true' | 'false';
  username: string;
  user_email: string;
  display_name: string;
  user_photo?: string;
  university_data?: {
    university_id: string;
    college_id: string;
    department_id: string;
    semester_id: string;
  };
  private_school_data?: {
    school_id: string;
    stage_id: string;
    grade_id: string;
    registration_status: string;
    trust_score: number;
  };
  admin_role?: UniversityAdminRole | PrivateSchoolAdminRole;
}

export interface StoryItem {
  id: string;
  uid: string;
  type: 'text' | 'image' | 'video';
  content: string;
  background?: string;
  timestamp: number;
  userName: string;
  userAvatar: string;
  views?: Record<string, boolean>;
  reactions?: Record<string, string>;
}

export type BanType = 'temporary' | 'permanent' | 'chat_only' | 'group_only' | 'interaction_only' | 'friends_only';

export interface StudentProgress {
  userUid: string;
  completedLessons: Record<string, boolean>; 
  grades: Record<string, { score: number; total: number; date: number }>; 
  attendance: Record<string, boolean>; 
}
