
import React from 'react';

export enum AccountType {
  TEACHER = 'tetcher',
  STUDENT = 'student',
  USER = 'user',
  UNIVERSITY = 'university',
  PRIVATE_SCHOOL = 'private_school',
  ADMIN = 'admin',
  OWNER = 'owner'
}

export enum UniversityAdminRole {
  DEAN = 'dean',
  REGISTRAR = 'registrar',
  VICE_DEAN = 'vice_dean',
  DEPARTMENT_HEAD = 'dept_head',
  ACADEMIC_AFFAIRS = 'academic_affairs',
  FINANCIAL_OFFICER = 'financial_officer'
}

export enum PrivateSchoolAdminRole {
  PRINCIPAL = 'principal',
  VICE_PRINCIPAL = 'vice_principal',
  ACADEMIC_SUPERVISOR = 'academic_supervisor',
  ACCOUNTANT = 'accountant',
  STUDENT_AFFAIRS = 'student_affairs'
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

export interface PrivateSchool {
  id: string;
  name: string;
  logo?: string;
  identity_image?: string;
  primary_color?: string; // For White Labeling
  country: string;
  city: string;
  detailed_address: string;
  contact_phone: string;
  email: string;
  curriculum_type: 'sudanese' | 'egyptian' | 'british' | 'american' | 'special';
  foundation_year: number;
  registration_fees?: number;
  status: 'active' | 'under_review';
}

export interface PrivateSchoolStudent {
  uid: string;
  name: string;
  academic_id: string;
  photo?: string;
  parent_name: string;
  parent_phone: string;
  parent_uid?: string; // Link to parent account
  status: 'regular' | 'transferred' | 'dismissed';
  financials?: {
    total_fees: number;
    paid: number;
    remaining: number;
    installments: Array<{
      id: string;
      amount: number;
      due_date: number;
      status: 'paid' | 'pending';
    }>;
  };
}

export interface PrivateSchoolAttendance {
  id: string;
  student_uid: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'late';
  note?: string;
  recorded_by: string; // Teacher UID
}

export interface PrivateSchoolDocument {
  id: string;
  student_uid: string;
  title: string;
  type: 'birth_certificate' | 'id_card' | 'vaccination' | 'other';
  url: string;
  upload_date: number;
}

export interface PrivateSchoolAnnouncement {
  id: string;
  school_id: string;
  title: string;
  content: string;
  target_audience: 'all' | 'students' | 'parents' | 'staff';
  date_posted: number;
  author_uid: string;
}

export interface PrivateSchoolSubject {
  id: string;
  name: string;
  grade_id: string; // The grade this subject belongs to
  teacher_uid?: string;
  credits?: number;
}

export interface PrivateSchoolResult {
  student_uid: string;
  subject_id: string;
  exam_type: 'monthly' | 'midterm' | 'final';
  score: number;
  total_possible: number;
  date: number;
}

export interface PrivateSchoolExam {
  id: string;
  title: string;
  school_id: string;
  grade_id: string;
  subject_id: string;
  start_time: number; // Timestamp
  duration_minutes: number;
  questions: Question[];
  status: 'scheduled' | 'active' | 'completed';
  created_by: string;
}

export interface PrivateSchoolTimetable {
  grade_id: string;
  day: 'saturday' | 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday';
  periods: Array<{
    subject_id: string;
    start_time: string; // HH:mm
    end_time: string;
  }>;
}

export interface PrivateSchoolTransport {
  id: string;
  bus_number: string;
  driver_name: string;
  driver_phone: string;
  route_description: string;
  capacity: number;
  students_assigned?: Record<string, boolean>;
}

export interface PrivateSchoolWeeklyReport {
  student_uid: string;
  week_start: number;
  attendance_rate: number;
  average_score: number;
  behavior_summary: 'excellent' | 'good' | 'needs_improvement';
  teacher_notes: string;
}

export interface PrivateSchoolBadge {
  id: string;
  name: string;
  icon: string; // Emoji or Icon Name
  description: string;
  points_required: number;
  color: string;
}

export interface PrivateSchoolRewardAction {
  student_uid: string;
  points: number;
  reason: string;
  timestamp: number;
}

export interface PrivateSchoolSummary {
  id: string;
  title: string;
  subject_id: string;
  grade_id: string;
  file_url: string;
  description?: string;
  upload_date: number;
  uploaded_by: string; // Teacher UID
}

export interface PrivateSchoolTeacherRating {
  id: string;
  teacher_uid: string;
  student_uid: string;
  rating: number; // 1-5
  comment?: string;
  timestamp: number;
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
  account_type: 'school' | 'university' | 'private_school';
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
  private_school_data?: {
    school_id: string;
    stage_id: string;
    grade_id: string;
  };
  admin_role?: UniversityAdminRole | PrivateSchoolAdminRole;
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

export type StaffContext = 'school' | 'university' | 'private_school';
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
