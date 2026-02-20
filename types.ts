
import React from 'react';

export enum AccountType {
  TEACHER = 'tetcher',
  STUDENT = 'student',
  USER = 'user',
  UNIVERSITY = 'university',
  ADMIN = 'admin',
  OWNER = 'owner'
}

export type AuthMode = 'login' | 'register';

export interface InviterData {
  uid: string;
  name: string;
  className: string;
  avatar: string;
  invite_exp?: number;
}

// --- Story Types ---
export interface StoryItem {
  id: string;
  uid: string;
  type: 'text' | 'image' | 'video';
  content: string; // URL or text string
  background?: string; // For text-only
  timestamp: number;
  userName: string;
  userAvatar: string;
  views?: Record<string, boolean>;
  reactions?: Record<string, string>;
}

// ... (Rest of existing types)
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
}

export interface Department {
  department_id: string;
  department_name: string;
}

export interface Semester {
  semester_id: string;
  semester_name: string;
  semester_number: number;
}

export type BanType = 'temporary' | 'permanent' | 'chat_only' | 'group_only' | 'interaction_only' | 'friends_only';

export interface UserSchema {
  account_type: 'school' | 'university';
  is_type: 'student' | 'tetcher' | 'user';
  is_user_ban: 'true' | 'false';
  username: string;
  user_email: string;
  display_name: string;
  university_data?: {
    university_id: string;
    college_id: string;
    department_id: string;
    semester_id: string;
  };
}

export interface AccountOption {
  id: AccountType;
  label: string;
  description: string;
  icon: React.ReactNode;
}

export type QuestionType = 'multiple-choice' | 'text' | 'reorder';
export type QuizResultMode = 'instant' | 'delayed';
export type ExamType = 'practice' | 'midterm' | 'final'; 

export interface Question {
  id: number;
  type: QuestionType;
  text: string;
  points: number;
  options?: string[];
  correctAnswer?: any;
  timeLimit?: number; 
}

export interface QuizConfiguration {
  id: string;
  title: string;
  description: string;
  type: ExamType; 
  durationMinutes: number; 
  resultMode: QuizResultMode;
  antiCheat: boolean;
  shuffleQuestions?: boolean; 
  passingScore?: number; 
  questions: Question[];
}

export type StaffContext = 'school' | 'university';
export type StaffCategory = 'teachers' | 'professors' | 'assistants' | 'admins' | 'counselors';
export type StaffRole = 'admin' | 'editor' | 'viewer';

export interface StaffMember {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  subject?: string; 
  specialization?: string; 
  faculty?: string; 
  department?: string; 
  jobTitle?: string; 
  status: 'active' | 'inactive';
  updatedAt: number;
}

export interface StaffPermissionData {
  role: StaffRole;
  category: StaffCategory;
  context: StaffContext;
  assignedAt: number;
}

export interface AcademicSubject {
  id: string;
  name: string;
  code?: string;
  description?: string;
  instructor_uid?: string;
  icon?: string;
  color?: string;
  lessons?: Record<string, AcademicLesson>;
  assignments?: Record<string, boolean>; 
  exams?: Record<string, boolean>;
}

export interface AcademicLesson {
  id: string;
  title: string;
  content?: string;
  videoUrl?: string;
  attachments?: Record<string, { name: string; url: string; type: string }>;
  isPublished: boolean;
  createdAt: number;
}

export interface ExamData {
  id: string;
  title: string;
  description?: string;
  subjectId: string;
  type: 'exam' | 'quiz';
  questions: Question[];
  durationMinutes: number;
  startTime?: number;
  endTime?: number;
  createdAt: number;
}

export interface AssignmentData {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  dueDate: number;
  attachments?: Record<string, string>;
  createdAt: number;
}

export interface StudentProgress {
  userUid: string;
  completedLessons: Record<string, boolean>; 
  grades: Record<string, { score: number; total: number; date: number }>; 
  attendance: Record<string, boolean>; 
}

export interface TeacherReport {
  teacherUid: string;
  classId: string;
  reportDate: number;
  content: string;
  attendeesCount: number;
}

export interface CertificateData {
  id: string;
  userUid: string;
  courseName: string;
  issueDate: number;
  grade?: string;
  verificationCode: string;
}

export interface AIChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: number;
  type?: 'text' | 'image' | 'voice';
}

export interface LearningPattern {
  subject: string;
  strength: number; 
  engagement: number; 
  lastActivity: number;
}

export interface WeakTopic {
  id: string;
  topicName: string;
  subject: string;
  errorRate: number; 
  recommendedResources?: string[];
}
