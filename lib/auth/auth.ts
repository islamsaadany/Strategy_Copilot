import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import prisma from '@/lib/db/client'
import { verifyPassword } from './password'

// Platform-level roles (global privileges)
export type PlatformRole = 'SUPER_USER' | 'PLATFORM_ADMIN' | 'USER'

// Workspace-level roles (per-workspace permissions)
export type WorkspaceRole = 'WORKSPACE_ADMIN' | 'PROJECT_LEAD' | 'PROJECT_SUPPORT'

// Project-level roles (per-project permissions)
export type ProjectRole = 'OWNER' | 'SUPPORT'

// User status types
export type UserStatus = 'REGISTERED' | 'VERIFIED' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'

// Plan tier — feature-gating dimension orthogonal to platformRole
export type PlanTier = 'SELF_SERVE' | 'INTERNAL_CONSULTANT'

// Legacy type - kept for backward compatibility during migration
export type UserRole = 'SUPER_USER' | 'PROJECT_LEAD' | 'PROJECT_SUPPORT'

// Extend the built-in session types
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      platformRole: PlatformRole
      planTier: PlanTier
      status: UserStatus
      mustChangePassword: boolean
      defaultWorkspaceId?: string | null
      // Legacy field for backward compatibility
      role: UserRole
    }
  }

  interface User {
    id: string
    email: string
    name?: string | null
    image?: string | null
    platformRole: PlatformRole
    planTier: PlanTier
    status: UserStatus
    mustChangePassword: boolean
    defaultWorkspaceId?: string | null
    // Legacy field for backward compatibility
    role: UserRole
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Explicitly set secret to support both AUTH_SECRET and NEXTAUTH_SECRET
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  // Note: No adapter needed for JWT sessions with credentials provider
  // Adapter will be added back when implementing OAuth providers
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours - refresh session if older than this
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  trustHost: true, // Required for Vercel deployment
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otpVerified: { label: 'OTP Verified', type: 'text' },
        rememberMe: { label: 'Remember Me', type: 'text' },
      },
      async authorize(credentials) {
        try {
          console.log('[AUTH] Starting authorize...')

          if (!credentials?.email) {
            console.log('[AUTH] Missing email')
            return null
          }

          const email = (credentials.email as string).toLowerCase()
          const password = credentials.password as string
          const otpVerified = credentials.otpVerified === 'true'
          console.log('[AUTH] Looking up user:', email, 'otpVerified:', otpVerified)

          // Find user by email
          const user = await prisma.user.findUnique({
            where: { email },
          })

          if (!user) {
            console.log('[AUTH] User not found')
            return null
          }
          console.log('[AUTH] User found:', user.id)

          // If OTP was verified, check for a verified OTP record instead of password
          // Store the OTP ID to delete AFTER all auth checks pass
          let verifiedOtpId: string | null = null

          if (otpVerified) {
            console.log('[AUTH] Checking for verified OTP...')
            // Look for a verified OTP that was created in the last 5 minutes
            const verifiedOtp = await prisma.twoFactorOTP.findFirst({
              where: {
                userId: user.id,
                verified: true,
                createdAt: { gt: new Date(Date.now() - 5 * 60 * 1000) } // Within last 5 minutes
              }
            })

            if (!verifiedOtp) {
              console.log('[AUTH] No verified OTP found')
              return null
            }

            // Store OTP ID to delete after all checks pass (not here - user might fail subsequent checks)
            verifiedOtpId = verifiedOtp.id

            console.log('[AUTH] OTP verification successful')
          } else {
            // Normal password authentication
            if (!password) {
              console.log('[AUTH] Missing password')
              return null
            }

            // Check if user has a password
            if (!user.passwordHash) {
              console.log('[AUTH] No password hash')
              return null
            }

            // Verify password
            const isValid = await verifyPassword(password, user.passwordHash)
            if (!isValid) {
              console.log('[AUTH] Invalid password')
              return null
            }
            console.log('[AUTH] Password valid')
          }

          // Check if email is verified
          if (!user.emailVerified) {
            console.log('[AUTH] Email not verified')
            throw new Error('Please verify your email before signing in. Check your inbox for the verification link.')
          }

          // Check user status
          if (user.status === 'REGISTERED' || user.status === 'VERIFIED') {
            console.log('[AUTH] User pending approval')
            throw new Error('Your account is pending approval. You will receive an email once approved.')
          }

          if (user.status === 'SUSPENDED') {
            console.log('[AUTH] User suspended')
            throw new Error('Your account has been suspended. Please contact an administrator.')
          }

          if (user.status === 'DEACTIVATED') {
            console.log('[AUTH] User deactivated')
            throw new Error('Your account has been deactivated. Please contact an administrator.')
          }

          console.log('[AUTH] All checks passed')

          // NOW delete the used OTP (after all checks passed)
          if (verifiedOtpId) {
            await prisma.twoFactorOTP.delete({
              where: { id: verifiedOtpId }
            })
            console.log('[AUTH] Used OTP deleted')
          }

          // Map legacy role to platformRole for backward compatibility
          // During migration, users may have the old 'role' field but not 'platformRole'
          const legacyRole = (user as { role?: string }).role
          const platformRoleValue = (user as { platformRole?: string }).platformRole

          // Priority: SUPER_USER in either field takes precedence
          // This handles cases where platformRole might be set to USER but legacy role is SUPER_USER
          let platformRole: PlatformRole = 'USER'
          if (platformRoleValue === 'SUPER_USER' || legacyRole === 'SUPER_USER') {
            platformRole = 'SUPER_USER'
          } else if (platformRoleValue === 'PLATFORM_ADMIN') {
            platformRole = 'PLATFORM_ADMIN'
          } else if (platformRoleValue) {
            platformRole = platformRoleValue as PlatformRole
          }

          // Ensure user has a valid default workspace (with retry for resilience)
          let resolvedWorkspaceId = (user as { defaultWorkspaceId?: string }).defaultWorkspaceId || null

          const resolveWorkspace = async (attempt: number): Promise<string | null> => {
            try {
              let workspaceValid = false

              // Step 1: Check if current default workspace is still valid
              if (resolvedWorkspaceId) {
                const ws = await prisma.workspace.findUnique({
                  where: { id: resolvedWorkspaceId },
                  select: { id: true, archivedAt: true }
                })
                workspaceValid = !!ws && !ws.archivedAt
              }

              if (workspaceValid) {
                return resolvedWorkspaceId
              }

              console.log('[AUTH] Default workspace invalid/missing for', user.email, '- resolving (attempt', attempt, ')')

              // Step 2: Find any active workspace the user belongs to
              const membership = await prisma.workspaceMember.findFirst({
                where: {
                  userId: user.id,
                  workspace: { archivedAt: null }
                },
                include: { workspace: { select: { id: true } } },
                orderBy: { joinedAt: 'asc' }
              })

              if (membership) {
                const wsId = membership.workspace.id
                await prisma.user.update({
                  where: { id: user.id },
                  data: { defaultWorkspaceId: wsId }
                })
                console.log('[AUTH] Resolved to existing membership workspace for', user.email, '→', wsId)
                return wsId
              }

              // Step 3: Find any active workspace and add user (using transaction for atomicity)
              const anyWorkspace = await prisma.workspace.findFirst({
                where: { archivedAt: null },
                orderBy: { createdAt: 'asc' }
              })

              if (anyWorkspace) {
                const wsId = await prisma.$transaction(async (tx) => {
                  // Race condition guard: upsert-like pattern
                  const existing = await tx.workspaceMember.findUnique({
                    where: { workspaceId_userId: { workspaceId: anyWorkspace.id, userId: user.id } }
                  })
                  if (!existing) {
                    await tx.workspaceMember.create({
                      data: {
                        workspaceId: anyWorkspace.id,
                        userId: user.id,
                        role: 'PROJECT_LEAD'
                      }
                    })
                  }
                  await tx.user.update({
                    where: { id: user.id },
                    data: { defaultWorkspaceId: anyWorkspace.id }
                  })
                  return anyWorkspace.id
                })
                console.log('[AUTH] Added user to existing workspace', user.email, '→', wsId)
                return wsId
              }

              // Step 4: No workspace exists at all - create one (transaction for atomicity)
              const newWsId = await prisma.$transaction(async (tx) => {
                const newWorkspace = await tx.workspace.create({
                  data: {
                    name: 'My Workspace',
                    description: 'Default workspace',
                    createdById: user.id
                  }
                })
                await tx.workspaceMember.create({
                  data: {
                    workspaceId: newWorkspace.id,
                    userId: user.id,
                    role: 'WORKSPACE_ADMIN'
                  }
                })
                await tx.user.update({
                  where: { id: user.id },
                  data: { defaultWorkspaceId: newWorkspace.id }
                })
                return newWorkspace.id
              })
              console.log('[AUTH] Created new workspace for', user.email, '→', newWsId)
              return newWsId
            } catch (wsErr) {
              console.error(`[AUTH] Workspace resolution attempt ${attempt} failed:`, wsErr)
              return null
            }
          }

          // Try workspace resolution with one retry
          resolvedWorkspaceId = await resolveWorkspace(1)
          if (!resolvedWorkspaceId) {
            // Wait briefly then retry once (handles transient DB connection issues)
            await new Promise(r => setTimeout(r, 500))
            resolvedWorkspaceId = await resolveWorkspace(2)
            if (!resolvedWorkspaceId) {
              console.error('[AUTH] CRITICAL: Could not resolve workspace for', user.email, 'after 2 attempts')
            }
          }

          // Plan tier — orthogonal to platformRole; defaults to SELF_SERVE for legacy users
          // who pre-date the field
          const planTierValue = (user as { planTier?: string }).planTier
          const planTier: PlanTier = planTierValue === 'INTERNAL_CONSULTANT'
            ? 'INTERNAL_CONSULTANT'
            : 'SELF_SERVE'

          // Return user data for session
          const userData = {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            platformRole,
            planTier,
            status: user.status as UserStatus,
            mustChangePassword: user.mustChangePassword,
            defaultWorkspaceId: resolvedWorkspaceId,
            // Legacy field for backward compatibility
            role: (legacyRole || 'PROJECT_LEAD') as UserRole,
          }
          console.log('[AUTH] Returning user:', userData.email, 'platformRole:', platformRole)
          return userData
        } catch (error) {
          console.error('[AUTH] Error in authorize:', error)
          // Re-throw custom errors so they propagate to the client
          if (error instanceof Error) {
            throw error
          }
          return null
        }
      },
    }),
    // Google and LinkedIn providers will be added later
    // See docs/OAUTH_SETUP.md for configuration
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // Initial sign in
      if (user) {
        token.id = user.id
        token.platformRole = user.platformRole
        token.planTier = user.planTier
        token.role = user.role // Legacy field
        token.status = user.status
        token.mustChangePassword = user.mustChangePassword
        token.name = user.name
        token.image = user.image
        token.defaultWorkspaceId = user.defaultWorkspaceId
      }

      // Handle session update (e.g., after password change or profile update)
      if (trigger === 'update' && session) {
        if (session.mustChangePassword !== undefined) {
          token.mustChangePassword = session.mustChangePassword as boolean
        }
        if (session.status !== undefined) {
          token.status = session.status as UserStatus
        }
        if (session.name !== undefined) {
          token.name = session.name as string
        }
        if (session.image !== undefined) {
          token.image = session.image as string | null
        }
        if (session.defaultWorkspaceId !== undefined) {
          token.defaultWorkspaceId = session.defaultWorkspaceId as string | null
        }
        if (session.platformRole !== undefined) {
          token.platformRole = session.platformRole as PlatformRole
        }
        if (session.planTier !== undefined) {
          token.planTier = session.planTier as PlanTier
        }
      }

      // Ensure critical fields are always set and workspace is valid.
      // THROTTLED: Only check DB every 5 minutes to avoid hammering Neon on every request.
      const needsPlatformRoleRefresh = token.id && !token.platformRole
      const needsPlanTierRefresh = token.id && !token.planTier
      const lastChecked = (token.lastWorkspaceCheck as number) || 0
      const fiveMinutes = 5 * 60 * 1000
      const isCheckDue = Date.now() - lastChecked > fiveMinutes
      const needsWorkspaceResolution = token.id && !token.defaultWorkspaceId

      // Only hit DB if: (a) platformRole missing, (b) planTier missing, (c) workspace null needs resolution, or (d) periodic check is due
      if (needsPlatformRoleRefresh || needsPlanTierRefresh || needsWorkspaceResolution || isCheckDue) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: {
              platformRole: true,
              planTier: true,
              role: true,
              defaultWorkspaceId: true,
            }
          })

          if (dbUser) {
            // Mark that we checked
            token.lastWorkspaceCheck = Date.now()

            // Refresh platformRole if missing
            if (needsPlatformRoleRefresh) {
              const legacyRole = (dbUser as { role?: string }).role
              if (dbUser.platformRole === 'SUPER_USER' || legacyRole === 'SUPER_USER') {
                token.platformRole = 'SUPER_USER'
              } else if (dbUser.platformRole === 'PLATFORM_ADMIN') {
                token.platformRole = 'PLATFORM_ADMIN'
              } else {
                token.platformRole = dbUser.platformRole || 'USER'
              }
              if (!token.role) {
                token.role = legacyRole || 'PROJECT_LEAD'
              }
              console.log('[JWT] Refreshed missing fields from DB for', token.email, '→ platformRole:', token.platformRole)
            }

            // Refresh planTier if missing or stale on periodic check
            if (needsPlanTierRefresh || isCheckDue) {
              const dbPlanTier = (dbUser as { planTier?: string }).planTier
              token.planTier = dbPlanTier === 'INTERNAL_CONSULTANT'
                ? 'INTERNAL_CONSULTANT'
                : 'SELF_SERVE'
            }

            // Validate workspace: if token's workspace differs from DB, sync from DB
            if (dbUser.defaultWorkspaceId && dbUser.defaultWorkspaceId !== token.defaultWorkspaceId) {
              token.defaultWorkspaceId = dbUser.defaultWorkspaceId
              console.log('[JWT] Synced workspace from DB for', token.email, '→', dbUser.defaultWorkspaceId)
            }

            // If neither token nor DB has a workspace, proactively find one
            if (!dbUser.defaultWorkspaceId) {
              const membership = await prisma.workspaceMember.findFirst({
                where: {
                  userId: token.id as string,
                  workspace: { archivedAt: null }
                },
                include: { workspace: { select: { id: true } } },
                orderBy: { joinedAt: 'asc' }
              })
              if (membership) {
                token.defaultWorkspaceId = membership.workspace.id
                await prisma.user.update({
                  where: { id: token.id as string },
                  data: { defaultWorkspaceId: membership.workspace.id }
                })
                console.log('[JWT] Resolved workspace from membership for', token.email, '→', membership.workspace.id)
              } else {
                token.defaultWorkspaceId = null
              }
            }
          }
        } catch (err) {
          console.error('[JWT] Error refreshing token from DB:', err)
        }
      }

      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.platformRole = token.platformRole as PlatformRole
        session.user.planTier = (token.planTier as PlanTier) || 'SELF_SERVE'
        session.user.role = token.role as UserRole // Legacy field
        session.user.status = token.status as UserStatus
        session.user.mustChangePassword = token.mustChangePassword as boolean
        session.user.name = token.name as string | null
        session.user.image = token.image as string | null
        session.user.defaultWorkspaceId = token.defaultWorkspaceId as string | null
      }
      return session
    },
    async signIn({ user }) {
      // Additional checks can be added here
      // Return true to allow sign in, false to deny
      return true
    },
  },
  events: {
    async signIn({ user }) {
      // Log sign in events, update last login, etc.
      console.log(`User signed in: ${user.email}`)
    },
  },
})

/**
 * Helper to get the current session on the server
 */
export async function getServerSession() {
  return await auth()
}

/**
 * Helper to require authentication - throws if not authenticated
 */
export async function requireAuth() {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Authentication required')
  }
  return session
}

/**
 * Helper to require a specific platform role
 */
export async function requirePlatformRole(allowedRoles: PlatformRole[]) {
  const session = await requireAuth()
  if (!allowedRoles.includes(session.user.platformRole)) {
    throw new Error('Insufficient permissions')
  }
  return session
}

/**
 * Legacy helper - use requirePlatformRole instead
 * @deprecated Use requirePlatformRole
 */
export async function requireRole(allowedRoles: UserRole[]) {
  const session = await requireAuth()
  // Map legacy roles to platformRole check
  if (allowedRoles.includes('SUPER_USER') && session.user.platformRole === 'SUPER_USER') {
    return session
  }
  // For other roles, just check if user is authenticated (they're all regular users now)
  return session
}

/**
 * Helper to require super user role
 */
export async function requireSuperUser() {
  return requirePlatformRole(['SUPER_USER'])
}

/**
 * Helper to require admin level (SUPER_USER or PLATFORM_ADMIN)
 */
export async function requireAdmin() {
  return requirePlatformRole(['SUPER_USER', 'PLATFORM_ADMIN'])
}

/**
 * Helper to check if user is super user
 */
export function isSuperUser(session: { user: { platformRole: PlatformRole } }) {
  return session.user.platformRole === 'SUPER_USER'
}

/**
 * Helper to check if user is platform admin or higher
 */
export function isPlatformAdmin(session: { user: { platformRole: PlatformRole } }) {
  return session.user.platformRole === 'SUPER_USER' || session.user.platformRole === 'PLATFORM_ADMIN'
}

/**
 * Helper to check if user can access a project
 * Now includes workspace-based access control
 */
export async function canAccessProject(projectId: string) {
  const session = await requireAuth()

  // Super user can access all projects
  if (session.user.platformRole === 'SUPER_USER') {
    return { session, access: true as const, isOwner: false, isMember: false, memberRole: null, isViewOnly: false }
  }

  // Check if user owns the project, is a member, or has workspace access
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        where: { userId: session.user.id },
      },
      workspace: {
        include: {
          members: {
            where: { userId: session.user.id },
          },
        },
      },
    },
  })

  if (!project) {
    throw new Error('Project not found')
  }

  // Check if project is archived
  if (project.archivedAt) {
    throw new Error('This project has been archived')
  }

  const isOwner = project.ownerId === session.user.id
  const isProjectMember = project.members.length > 0
  const workspaceMembership = project.workspace?.members[0]
  const isWorkspaceAdmin = workspaceMembership?.role === 'WORKSPACE_ADMIN'

  // Check if user can view via visibility setting
  const isViewOnly = !isOwner && !isProjectMember && !isWorkspaceAdmin &&
    project.isVisibleToLeads && workspaceMembership?.role === 'PROJECT_LEAD'

  if (!isOwner && !isProjectMember && !isWorkspaceAdmin && !isViewOnly) {
    throw new Error('You do not have access to this project')
  }

  return {
    session,
    access: true as const,
    isOwner,
    isMember: isProjectMember,
    memberRole: project.members[0]?.role as ProjectRole || null,
    workspaceRole: workspaceMembership?.role as WorkspaceRole || null,
    isWorkspaceAdmin,
    isViewOnly,
  }
}
