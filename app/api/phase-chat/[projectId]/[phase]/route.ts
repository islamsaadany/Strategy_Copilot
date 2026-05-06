import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { canAccessProject } from '@/lib/auth/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type RouteContext = {
  params: Promise<{ projectId: string; phase: string }>
}

const VALID_PHASES = ['FOUNDATION', 'ANALYSIS', 'STRATEGY', 'PLANS'] as const
type PhaseKey = (typeof VALID_PHASES)[number]

const VALID_KINDS = [
  'text',
  'road_pick',
  'proposal',
  'approval',
  'version_apply',
  'system',
] as const

const VALID_ROLES = ['user', 'assistant', 'system'] as const

function normalizePhase(raw: string): PhaseKey | null {
  const upper = raw.toUpperCase()
  return (VALID_PHASES as readonly string[]).includes(upper) ? (upper as PhaseKey) : null
}

/**
 * GET /api/phase-chat/[projectId]/[phase]
 * Returns chat history for the given (project, phase) in chronological order.
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { projectId, phase: rawPhase } = await context.params

    const phase = normalizePhase(rawPhase)
    if (!phase) {
      return errorResponse('Invalid phase', 400)
    }

    // Auth check — throws if user can't access this project
    await canAccessProject(projectId)

    const messages = await prisma.phaseChatMessage.findMany({
      where: { projectId, phase },
      orderBy: { createdAt: 'asc' },
    })

    return successResponse({ messages })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/phase-chat/[projectId]/[phase]
 * Append a new message to the chat history.
 *
 * Body shape:
 *   {
 *     role: 'user' | 'assistant' | 'system',
 *     kind: ChatMessageKind,
 *     content: ChatMessageContent,   // discriminated union; stored as JSON
 *     versionRef?: number | null,
 *   }
 *
 * NOTE: this endpoint does NOT create iterations. Approving a proposal is
 * a separate action: the client calls /api/foundation/commit-version
 * (or the equivalent for other phases), and the resulting "approval"
 * message should then be appended here.
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { projectId, phase: rawPhase } = await context.params

    const phase = normalizePhase(rawPhase)
    if (!phase) {
      return errorResponse('Invalid phase', 400)
    }

    await canAccessProject(projectId)

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid request body', 400)
    }

    const { role, kind, content, versionRef } = body as {
      role?: string
      kind?: string
      content?: unknown
      versionRef?: number | null
    }

    if (!role || !(VALID_ROLES as readonly string[]).includes(role)) {
      return errorResponse('Invalid role', 400)
    }
    if (!kind || !(VALID_KINDS as readonly string[]).includes(kind)) {
      return errorResponse('Invalid kind', 400)
    }
    if (content === undefined || content === null) {
      return errorResponse('Missing content', 400)
    }

    const message = await prisma.phaseChatMessage.create({
      data: {
        projectId,
        phase,
        role,
        kind,
        content: content as object,
        versionRef: typeof versionRef === 'number' ? versionRef : null,
      },
    })

    return successResponse({ message }, 201)
  } catch (error) {
    return handleApiError(error)
  }
}
