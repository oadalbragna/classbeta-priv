import { useMemo } from 'react';
import { UniversityAdminRole } from '../types';

export const usePermissions = (userData: any) => {
  return useMemo(() => {
    const isOwner = userData?.account_type === 'owner' || userData?.is_type === 'owner';
    const isGlobalAdmin = userData?.is_type === 'admin' || isOwner;
    
    const adminRole = userData?.admin_role;
    const isUniAdmin = [
      UniversityAdminRole.DEAN,
      UniversityAdminRole.VICE_DEAN,
      UniversityAdminRole.REGISTRAR,
      UniversityAdminRole.ACADEMIC_AFFAIRS
    ].includes(adminRole) || isGlobalAdmin;

    const isTeacher = userData?.is_type === 'tetcher' || userData?.is_type === 'teacher';
    const teacherRole = userData?.tetcher?.tetcher_role || 'viewer';

    return {
      isOwner,
      isGlobalAdmin,
      isUniAdmin,
      isTeacher,
      canEdit: isGlobalAdmin || teacherRole === 'editor' || teacherRole === 'admin',
      canManageStaff: isGlobalAdmin || adminRole === UniversityAdminRole.DEAN,
      role: isGlobalAdmin ? 'super_admin' : (isTeacher ? 'teacher' : 'student')
    };
  }, [userData]);
};
