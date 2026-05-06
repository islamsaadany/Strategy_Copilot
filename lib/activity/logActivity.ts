import prisma from '@/lib/db/client'
import { Prisma } from '@/generated/client'

interface ActivityLogInput {
  projectId: string
  userId: string
  action: 'created' | 'updated' | 'deleted' | 'generated' | 'confirmed' | 'uploaded'
  targetType: 'foundation' | 'swot' | 'strategy' | 'file' | 'comment' | 'project' | 'objective' | 'plan' | 'settings' | 'capabilities' | 'analysis'
  targetId?: string
  targetName?: string
  details?: Record<string, unknown>
}

/**
 * Log an activity for a project
 * Use this function to track user actions across the application
 */
export async function logActivity(input: ActivityLogInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        projectId: input.projectId,
        userId: input.userId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId || null,
        targetName: input.targetName || null,
        details: input.details as Prisma.InputJsonValue | undefined,
      },
    })
  } catch (error) {
    // Log error but don't throw - activity logging should not break main functionality
    console.error('Failed to log activity:', error)
  }
}

// Re-export for backward compatibility (server-side callers)
export { getActivityDescription } from './activityDescriptions'
