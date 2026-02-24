export type CourseGrade = {
  course_code: string;
  course_name: string;
  credit_hours: number;
  grade: string;
  points: number;
  status: 'passed' | 'failed' | 'withdrawn' | 'incomplete';
};

export type StudentStatus = 
  | 'active' 
  | 'honor_list' 
  | 'warning_1' 
  | 'warning_2' 
  | 'dismissal_candidate' 
  | 'dismissed' 
  | 'suspended' 
  | 'withdrawn';

export type AuditLog = {
  date: string;
  action: string;
  by_user: string;
  details: string;
  old_value?: any;
  new_value?: any;
};

export type StudentResult = {
  id: string;
  student_id: string;
  student_name: string;
  specialization?: string;
  semester_gpa: number;
  cumulative_gpa: number;
  total_credits: number;
  failed_subjects_count: number;
  warnings_count: number;
  status: StudentStatus;
  subjects: CourseGrade[];
  notes?: string;
  history?: AuditLog[];
};

export type SemesterConfig = {
  status: 'draft' | 'approved' | 'locked';
  approved_by?: string;
  approved_at?: string;
  last_calculation?: string;
};

export type ARMSStats = {
  total_students: number;
  passed_count: number;
  failed_count: number;
  pass_rate: number;
  fail_rate: number;
  honor_list_count: number;
  warning_list_count: number;
  dismissal_candidates_count: number;
  gpa_distribution: { range: string; count: number; label: string }[];
  subject_performance: { 
    code: string; 
    name: string; 
    pass_rate: number; 
    avg_grade: number;
    highest: string;
    lowest: string;
    total_enrolled: number;
  }[];
};

export type ARMSFilter = {
  status: 'all' | StudentStatus;
  specialization?: string;
  gpa_min?: number;
  gpa_max?: number;
  failed_subjects_min?: number;
  search_query: string;
};
