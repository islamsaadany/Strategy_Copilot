import type { PlatformRole, WorkspaceRole, ProjectRole, UserStatus, UserRole } from './auth'

/**
 * Permission definitions for role-based access control
 *
 * TWO-LAYER ROLE SYSTEM:
 *
 * LAYER 1 - Platform Roles (Global Privileges):
 * 1. SUPER_USER - Full platform control (AI instructions, features log, all admin)
 * 2. PLATFORM_ADMIN - User management only (approve users, view all users)
 * 3. USER - Regular user (no special platform privileges)
 *
 * LAYER 2 - Workspace Roles (Per-Workspace Permissions):
 * 1. WORKSPACE_ADMIN - Full control of workspace (manage users, settings, all projects)
 * 2. PROJECT_LEAD - Create/manage own projects, see visible projects (read-only)
 * 3. PROJECT_SUPPORT - Assist on invited projects only
 */

// Platform-level permissions (based on PlatformRole)
export const PLATFORM_PERMISSIONS = {
  // Super User only
  EDIT_AI_INSTRUCTIONS: ['SUPER_USER'],
  VIEW_AI_INSTRUCTIONS: ['SUPER_USER'],
  ACCESS_FEATURES_LOG: ['SUPER_USER'],
  VIEW_ALL_WORKSPACES: ['SUPER_USER'],
  VIEW_ALL_PROJECTS: ['SUPER_USER'],
  ACCESS_ADMIN_DASHBOARD: ['SUPER_USER'],
  EDIT_AI_CONFIG: ['SUPER_USER'],

  // Super User and Platform Admin
  APPROVE_USERS: ['SUPER_USER', 'PLATFORM_ADMIN'],
  VIEW_ALL_USERS: ['SUPER_USER', 'PLATFORM_ADMIN'],
  DEACTIVATE_USERS: ['SUPER_USER', 'PLATFORM_ADMIN'],
  ACCESS_PLATFORM_SETTINGS: ['SUPER_USER', 'PLATFORM_ADMIN'],
  EDIT_PLATFORM_SETTINGS: ['SUPER_USER', 'PLATFORM_ADMIN'],

  // All active users
  CREATE_WORKSPACE: ['SUPER_USER', 'PLATFORM_ADMIN', 'USER'],
  VIEW_OWN_PROFILE: ['SUPER_USER', 'PLATFORM_ADMIN', 'USER'],
  EDIT_OWN_PROFILE: ['SUPER_USER', 'PLATFORM_ADMIN', 'USER'],
  VIEW_KNOWLEDGE_HUB: ['SUPER_USER'], // Only Super User can see Knowledge Hub
} as const

// Workspace-level permissions (based on WorkspaceRole)
export const WORKSPACE_PERMISSIONS = {
  // Workspace Admin only
  EDIT_WORKSPACE: ['WORKSPACE_ADMIN'],
  DELETE_WORKSPACE: ['WORKSPACE_ADMIN'],
  INVITE_MEMBERS: ['WORKSPACE_ADMIN'],
  REMOVE_MEMBERS: ['WORKSPACE_ADMIN'],
  CHANGE_MEMBER_ROLES: ['WORKSPACE_ADMIN'],
  TOGGLE_PROJECT_VISIBILITY: ['WORKSPACE_ADMIN'],
  VIEW_ALL_WORKSPACE_PROJECTS: ['WORKSPACE_ADMIN'],
  EDIT_ANY_PROJECT: ['WORKSPACE_ADMIN'],
  ARCHIVE_ANY_PROJECT: ['WORKSPACE_ADMIN'],

  // Workspace Admin and Project Lead
  CREATE_PROJECT: ['WORKSPACE_ADMIN', 'PROJECT_LEAD'],
  DUPLICATE_PROJECT: ['WORKSPACE_ADMIN', 'PROJECT_LEAD'],

  // All workspace members
  VIEW_WORKSPACE: ['WORKSPACE_ADMIN', 'PROJECT_LEAD', 'PROJECT_SUPPORT'],
  VIEW_MEMBERS_LIST: ['WORKSPACE_ADMIN', 'PROJECT_LEAD', 'PROJECT_SUPPORT'],
} as const

// Project-level permissions (based on ProjectRole + WorkspaceRole)
export const PROJECT_PERMISSIONS = {
  // Owner only (or Workspace Admin)
  ARCHIVE_PROJECT: ['OWNER'],
  EDIT_PROJECT_SETTINGS: ['OWNER'],
  INVITE_PROJECT_MEMBERS: ['OWNER'],
  REMOVE_PROJECT_MEMBERS: ['OWNER'],

  // Owner and Support
  VIEW_PROJECT: ['OWNER', 'SUPPORT'],
  EDIT_PROJECT_CONTENT: ['OWNER', 'SUPPORT'],
  GENERATE_AI_CONTENT: ['OWNER', 'SUPPORT'],
  DUPLICATE_PROJECT: ['OWNER', 'SUPPORT'],
} as const

/**
 * Check if a user has a platform-level permission
 */
export function hasPlatformPermission(
  platformRole: PlatformRole,
  userStatus: UserStatus,
  permission: keyof typeof PLATFORM_PERMISSIONS
): boolean {
  // User must be active to have any permissions
  if (userStatus !== 'ACTIVE') {
    return false
  }

  const allowedRoles = PLATFORM_PERMISSIONS[permission] as readonly string[]
  return allowedRoles.includes(platformRole)
}

/**
 * Check if a user has a workspace-level permission
 */
export function hasWorkspacePermission(
  platformRole: PlatformRole,
  userStatus: UserStatus,
  workspaceRole: WorkspaceRole | null,
  permission: keyof typeof WORKSPACE_PERMISSIONS
): boolean {
  // User must be active
  if (userStatus !== 'ACTIVE') {
    return false
  }

  // Super User has all workspace permissions
  if (platformRole === 'SUPER_USER') {
    return true
  }

  // Must have a workspace role
  if (!workspaceRole) {
    return false
  }

  const allowedRoles = WORKSPACE_PERMISSIONS[permission] as readonly string[]
  return allowedRoles.includes(workspaceRole)
}

/**
 * Check if a user has a project-level permission
 */
export function hasProjectPermission(
  platformRole: PlatformRole,
  userStatus: UserStatus,
  workspaceRole: WorkspaceRole | null,
  projectRole: ProjectRole | null,
  permission: keyof typeof PROJECT_PERMISSIONS
): boolean {
  // User must be active
  if (userStatus !== 'ACTIVE') {
    return false
  }

  // Super User has all project permissions
  if (platformRole === 'SUPER_USER') {
    return true
  }

  // Workspace Admin has all project permissions within their workspace
  if (workspaceRole === 'WORKSPACE_ADMIN') {
    return true
  }

  // Must have a project role for project-specific permissions
  if (!projectRole) {
    return false
  }

  const allowedRoles = PROJECT_PERMISSIONS[permission] as readonly string[]
  return allowedRoles.includes(projectRole)
}

/**
 * Check if user can access a workspace
 */
export function canAccessWorkspace(
  platformRole: PlatformRole,
  userStatus: UserStatus,
  workspaceRole: WorkspaceRole | null
): boolean {
  if (userStatus !== 'ACTIVE') {
    return false
  }

  // Super User can access all workspaces
  if (platformRole === 'SUPER_USER') {
    return true
  }

  // Must have a workspace role to access
  return workspaceRole !== null
}

/**
 * Check if user can access a project
 */
export function canAccessProject(
  platformRole: PlatformRole,
  userStatus: UserStatus,
  workspaceRole: WorkspaceRole | null,
  projectRole: ProjectRole | null,
  isVisibleToLeads: boolean
): { canAccess: boolean; isViewOnly: boolean } {
  if (userStatus !== 'ACTIVE') {
    return { canAccess: false, isViewOnly: false }
  }

  // Super User can access all projects
  if (platformRole === 'SUPER_USER') {
    return { canAccess: true, isViewOnly: false }
  }

  // Workspace Admin can access all projects in workspace
  if (workspaceRole === 'WORKSPACE_ADMIN') {
    return { canAccess: true, isViewOnly: false }
  }

  // Project owner or member has full access
  if (projectRole === 'OWNER' || projectRole === 'SUPPORT') {
    return { canAccess: true, isViewOnly: false }
  }

  // Project Lead can view if visibility is enabled (read-only)
  if (workspaceRole === 'PROJECT_LEAD' && isVisibleToLeads) {
    return { canAccess: true, isViewOnly: true }
  }

  return { canAccess: false, isViewOnly: false }
}

/**
 * Get the display name for a platform role
 */
export function getPlatformRoleDisplayName(role: PlatformRole): string {
  switch (role) {
    case 'SUPER_USER':
      return 'Super User'
    case 'PLATFORM_ADMIN':
      return 'Platform Admin'
    case 'USER':
      return 'User'
    default:
      return role
  }
}

/**
 * Get the display name for a workspace role
 */
export function getWorkspaceRoleDisplayName(role: WorkspaceRole): string {
  switch (role) {
    case 'WORKSPACE_ADMIN':
      return 'Workspace Admin'
    case 'PROJECT_LEAD':
      return 'Project Lead'
    case 'PROJECT_SUPPORT':
      return 'Project Support'
    default:
      return role
  }
}

/**
 * Legacy function - Get the display name for a role
 * @deprecated Use getPlatformRoleDisplayName or getWorkspaceRoleDisplayName
 */
export function getRoleDisplayName(role: UserRole | PlatformRole): string {
  switch (role) {
    case 'SUPER_USER':
      return 'Super User'
    case 'PLATFORM_ADMIN':
      return 'Platform Admin'
    case 'USER':
      return 'User'
    case 'PROJECT_LEAD':
      return 'Project Lead'
    case 'PROJECT_SUPPORT':
      return 'Project Support'
    default:
      return role
  }
}

/**
 * Get the effective platform role with legacy fallback.
 * Some session tokens may have platformRole undefined (old tokens from before
 * the workspace system was added). This helper checks both platformRole and
 * the legacy role field to determine the correct role.
 * Use this in ALL API routes instead of directly reading session.user.platformRole.
 */
export function getEffectivePlatformRole(user: { platformRole?: string | null; role?: string | null }): PlatformRole {
  if (user.platformRole === 'SUPER_USER' || user.role === 'SUPER_USER') {
    return 'SUPER_USER'
  }
  if (user.platformRole === 'PLATFORM_ADMIN') {
    return 'PLATFORM_ADMIN'
  }
  return (user.platformRole as PlatformRole) || 'USER'
}

/**
 * Check if user is a Super User
 */
export function isSuperUser(role: PlatformRole): boolean {
  return role === 'SUPER_USER'
}

/**
 * Check if user is a Platform Admin or higher
 */
export function isPlatformAdmin(role: PlatformRole): boolean {
  return role === 'SUPER_USER' || role === 'PLATFORM_ADMIN'
}

/**
 * Check if user has admin-level access (Super User or Platform Admin)
 */
export function isAdminLevel(role: PlatformRole): boolean {
  return role === 'SUPER_USER' || role === 'PLATFORM_ADMIN'
}

/**
 * Get the display name for a status
 */
export function getStatusDisplayName(status: UserStatus): string {
  switch (status) {
    case 'REGISTERED':
      return 'Registered'
    case 'VERIFIED':
      return 'Verified'
    case 'ACTIVE':
      return 'Active'
    case 'SUSPENDED':
      return 'Suspended'
    case 'DEACTIVATED':
      return 'Deactivated'
    default:
      return status
  }
}

/**
 * Get the color for a status badge
 */
export function getStatusColor(status: UserStatus): string {
  switch (status) {
    case 'REGISTERED':
      return 'gray'
    case 'VERIFIED':
      return 'yellow'
    case 'ACTIVE':
      return 'green'
    case 'SUSPENDED':
      return 'orange'
    case 'DEACTIVATED':
      return 'red'
    default:
      return 'gray'
  }
}
