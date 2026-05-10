import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/api'
import { canAccessProject } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'

/**
 * POST /api/foundation/commit-version
 *
 * The single writer for FoundationIteration from the unified chat shell.
 *
 * Called when the user explicitly approves a proposal (any road, or a
 * post-v1 chat refinement). Creates a new iteration at the next available
 * version number and updates FoundationActive to point at the new version
 * for all five components.
 *
 * Body:
 *   {
 *     projectId: string,
 *     content: FoundationContent,
 *     source?: 'answer_questions' | 'upload_raw' | 'template' | 'import_finished' | 'refine'
 *   }
 *
 * Response: { iteration, active, message }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid request body', 400)
    }

    const { projectId, content, source } = body as {
      projectId?: string
      content?: Partial<FoundationContent>
      source?: string
    }

    if (!projectId) {
      return errorResponse('Project ID is required', 400)
    }
    if (!content) {
      return errorResponse('Content is required', 400)
    }

    const { session } = await canAccessProject(projectId)

    // Use a transaction so the iteration row and active pointer move
    // together — no risk of an iteration without an active pointer.
    const { iteration, active } = await prisma.$transaction(async (tx) => {
      const latestIteration = await tx.foundationIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
        select: { version: true },
      })

      // Chat-committed iterations always start at v1 (v0 reserved for any
      // legacy "draft" rows from the old two-track UI).
      const nextVersion = Math.max((latestIteration?.version ?? 0) + 1, 1)

      const created = await tx.foundationIteration.create({
        data: {
          projectId,
          version: nextVersion,
          whoWeAre: content.whoWeAre ?? null,
          purpose: content.purpose ?? null,
          winningAspiration: content.winningAspiration ?? null,
          northStar: content.northStar ?? null,
          coreValues: content.coreValues ?? null,
        },
      })

      const updatedActive = await tx.foundationActive.upsert({
        where: { projectId },
        create: {
          projectId,
          whoWeAreVersion: nextVersion,
          purposeVersion: nextVersion,
          winningAspirationVersion: nextVersion,
          northStarVersion: nextVersion,
          coreValuesVersion: nextVersion,
        },
        update: {
          whoWeAreVersion: nextVersion,
          purposeVersion: nextVersion,
          winningAspirationVersion: nextVersion,
          northStarVersion: nextVersion,
          coreValuesVersion: nextVersion,
        },
      })

      return { iteration: created, active: updatedActive }
    })

    await logActivity({
      projectId,
      userId: session.user.id,
      action: 'updated',
      targetType: 'foundation',
      targetName: `Strategic Foundation v${iteration.version}${source ? ` (${source})` : ''}`,
    })

    return successResponse({
      iteration,
      active,
      message: `Committed Foundation v${iteration.version}`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
