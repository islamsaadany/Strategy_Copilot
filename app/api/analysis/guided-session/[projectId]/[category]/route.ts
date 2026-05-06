import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

// Default questions for each SWOT category
const SWOT_QUESTIONS = {
  strengths: [
    { id: 's1', question: "What do customers consistently praise about your organization? What keeps them coming back?" },
    { id: 's2', question: "What unique resources, skills, or capabilities do you have that competitors lack?" },
    { id: 's3', question: "What do you do better than anyone else in your market? What's your 'unfair advantage'?" },
    { id: 's4', question: "What advantages come from your history, relationships, location, or reputation?" },
  ],
  weaknesses: [
    { id: 'w1', question: "What do customers complain about or wish you did better?" },
    { id: 'w2', question: "What resources or capabilities are you lacking compared to competitors?" },
    { id: 'w3', question: "What internal processes cause the most friction, delays, or frustration?" },
    { id: 'w4', question: "Where do you typically lose deals or customers, and why?" },
  ],
  opportunities: [
    { id: 'o1', question: "What market trends or changes could benefit your organization in the next 2-3 years?" },
    { id: 'o2', question: "What unmet customer needs have you noticed that you could potentially address?" },
    { id: 'o3', question: "What weaknesses do your competitors have that you could exploit?" },
    { id: 'o4', question: "What new technologies, partnerships, or regulatory changes could create opportunities?" },
  ],
  threats: [
    { id: 't1', question: "What are competitors doing that concerns you most?" },
    { id: 't2', question: "What market or industry changes could negatively impact your business?" },
    { id: 't3', question: "Which of your weaknesses could become critical if left unaddressed?" },
    { id: 't4', question: "What economic, regulatory, or technological shifts could disrupt your business model?" },
  ],
}

type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats'

// Helper to fetch Foundation context for AI personalization
async function fetchFoundationContext(projectId: string) {
  const foundation = await prisma.foundationIteration.findFirst({
    where: { projectId },
    orderBy: { version: 'desc' },
  })

  if (!foundation) return null

  return {
    whoWeAre: foundation.whoWeAre,
    purpose: foundation.purpose,
    winningAspiration: foundation.winningAspiration,
    northStar: foundation.northStar,
    coreValues: foundation.coreValues,
  }
}

// GET - Get a specific guided session by projectId and category
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string; category: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { projectId, category } = await params

    // Validate category
    if (!['strengths', 'weaknesses', 'opportunities', 'threats'].includes(category)) {
      return NextResponse.json(
        { success: false, error: 'Invalid category. Must be one of: strengths, weaknesses, opportunities, threats' },
        { status: 400 }
      )
    }

    // Verify project access
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { ownerId: session.user.id },
          { members: { some: { userId: session.user.id } } },
        ],
      },
    })

    if (!project) {
      return NextResponse.json({ success: false, error: 'Project not found or access denied' }, { status: 404 })
    }

    // Get the guided session
    let guidedSession = await prisma.swotGuidedSession.findUnique({
      where: {
        projectId_category: { projectId, category },
      },
    })

    // If no session exists, return default structure (without creating in DB)
    if (!guidedSession) {
      const foundationContext = await fetchFoundationContext(projectId)
      const defaultQuestions = SWOT_QUESTIONS[category as SwotCategory].map((q) => ({
        ...q,
        answer: null,
        answeredAt: null,
        followUps: [],
      }))

      return NextResponse.json({
        success: true,
        data: {
          id: null,
          projectId,
          category,
          questions: defaultQuestions,
          status: 'not_started',
          currentQuestion: 0,
          foundationContext,
          createdAt: null,
          updatedAt: null,
          completedAt: null,
        },
        isNew: true,
      })
    }

    return NextResponse.json({
      success: true,
      data: guidedSession,
      isNew: false,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error('Error in guided session GET by category:', errorMessage, errorStack)
    return NextResponse.json(
      { success: false, error: `Failed to fetch guided session: ${errorMessage}` },
      { status: 500 }
    )
  }
}

// DELETE - Delete a guided session (reset it)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string; category: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { projectId, category } = await params

    // Validate category
    if (!['strengths', 'weaknesses', 'opportunities', 'threats'].includes(category)) {
      return NextResponse.json(
        { success: false, error: 'Invalid category' },
        { status: 400 }
      )
    }

    // Verify project access
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { ownerId: session.user.id },
          { members: { some: { userId: session.user.id } } },
        ],
      },
    })

    if (!project) {
      return NextResponse.json({ success: false, error: 'Project not found or access denied' }, { status: 404 })
    }

    // Delete the session
    await prisma.swotGuidedSession.deleteMany({
      where: { projectId, category },
    })

    return NextResponse.json({
      success: true,
      message: `Guided session for ${category} has been reset`,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error('Error in guided session DELETE:', errorMessage)
    return NextResponse.json(
      { success: false, error: `Failed to delete guided session: ${errorMessage}` },
      { status: 500 }
    )
  }
}
