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

export interface AccountOption {
  id: AccountType;
  label: string;
  description: string;
  icon: React.ReactNode;
}
