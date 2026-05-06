// Auth exports
export { auth, signIn, signOut, getServerSession, requireAuth, requireRole, requireAdmin, canAccessProject } from './auth'

// Type exports
export type { UserRole, UserStatus, ProjectRole } from './auth'

// Password utilities
export { hashPassword, verifyPassword, generateToken, validatePassword } from './password'

// Permission utilities
export {
  PLATFORM_PERMISSIONS,
  PROJECT_PERMISSIONS,
  hasPlatformPermission,
  hasProjectPermission,
  canAccessProject as canAccessProjectPermission,
  getRoleDisplayName,
  getStatusDisplayName,
  getStatusColor,
} from './permissions'

// Email utilities
export {
  sendVerificationEmail,
  sendApprovalEmail,
  sendRejectionEmail,
  sendInvitationEmail,
  sendPasswordResetEmail,
  sendAdminNewUserNotification,
} from './email'
