import { UserSchema } from './user';

export interface University {
  university_id: string;
  university_name: string;
  colleges: Record<string, College>;
  full_address: string;
}

export interface College {
  college_id: string;
  name_college: string;
  department: Record<string, Department>;
  college_logo?: string;
  college_image?: string;
  theme_color?: string;
  location?: { lat: number; lng: number };
}

export interface Department {
  department_id: string;
  department_name: string;
  batches?: Record<string, Batch>;
}

export interface Batch {
  batch_id: string;
  batch_name: string;
}

export interface PrivateSchool {
  id: string;
  name: string;
  logo?: string;
  identity_image?: string;
  primary_color?: string;
  country: string;
  city: string;
  detailed_address: string;
  contact_phone: string;
  email: string;
  curriculum_type: 'sudanese' | 'egyptian' | 'british' | 'american' | 'special';
  foundation_year: number;
  registration_fees?: number;
  status: 'active' | 'under_review';
  stages?: Record<string, any>;
}

export type StaffContext = 'school' | 'university' | 'private_school' | 'courses';
export type StaffCategory = 'teachers' | 'professors' | 'assistants' | 'admins' | 'counselors' | 'members' | 'supervisors';
export type StaffRole = 'admin' | 'editor' | 'viewer';

export interface StaffPermissions {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canPublish: boolean;
  canManageStaff: boolean;
}

export interface StaffMember {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  subject?: string;
  status: 'active' | 'inactive';
  updatedAt: number;
}

export interface AcademicSubject {
  id: string;
  name: string;
  code?: string;
  description?: string;
  instructor_uid?: string;
  lessons?: Record<string, AcademicLesson>;
}

export interface AcademicLesson {
  id: string;
  title: string;
  videoUrl?: string;
  isPublished: boolean;
  createdAt: number;
}
