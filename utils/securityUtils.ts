
import { TrustScore } from '../types';

export const generateOTP = (): string => {
  // In a real scenario, this would trigger an SMS service.
  // For now, we simulate sending and return the test code.
  return '123456'; 
};

export const calculateTrustScore = (
  dataComplete: boolean,
  otpVerified: boolean,
  faceMatch: boolean,
  docVerified: boolean,
  adminApproved: boolean
): TrustScore => {
  let score = 0;
  const breakdown = {
    data_completion: 0,
    otp_verified: 0,
    face_match: 0,
    doc_verified: 0,
    admin_approval: 0
  };

  if (dataComplete) {
    score += 10;
    breakdown.data_completion = 10;
  }
  if (otpVerified) {
    score += 15;
    breakdown.otp_verified = 15;
  }
  if (faceMatch) {
    score += 25;
    breakdown.face_match = 25;
  }
  if (docVerified) {
    score += 25;
    breakdown.doc_verified = 25;
  }
  if (adminApproved) {
    score += 25;
    breakdown.admin_approval = 25;
  }

  let level: 'restricted' | 'standard' | 'trusted' = 'restricted';
  if (score >= 80) level = 'trusted';
  else if (score >= 50) level = 'standard';

  return { total: score, breakdown, level };
};

export const validateIDNumber = (id: string): boolean => {
  // Basic validation: numeric and length check (e.g., 10-14 digits)
  const regex = /^\d{10,14}$/;
  return regex.test(id);
};

export const validatePhoneNumber = (phone: string): boolean => {
  // Basic phone validation
  const regex = /^(\+?\d{1,3}[- ]?)?\d{10}$/;
  return regex.test(phone);
};

export const generateInviteCode = (role: 'teacher' | 'student' | 'parent'): string => {
  const prefix = role.substring(0, 1).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
};
