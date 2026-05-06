import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

// Default questions for each SWOT category (from Section 22 of COPILOT_FLOW.md)
const SWOT_QUESTIONS = {
  strengths: [
    {
      id: 's1',
      question: "What do customers consistently praise about your organization? What keeps them coming back?",
    },
    {
      id: 's2',
      question: "What unique resources, skills, or capabilities do you have that competitors lack?",
    },
    {
      id: 's3',
      question: "What do you do better than anyone else in your market? What's your 'unfair advantage'?",
    },
    {
      id: 's4',
      question: "What advantages come from your history, relationships, location, or reputation?",
    },
  ],
  weaknesses: [
    {
      id: 'w1',
      question: "What do customers complain about or wish you did better?",
    },
    {
      id: 'w2',
      question: "What resources or capabilities are you lacking compared to competitors?",
    },
    {
      id: 'w3',
      question: "What internal processes cause the most friction, delays, or frustration?",
    },
    {
      id: 'w4',
      question: "Where do you typically lose deals or customers, and why?",
    },
  ],
  opportunities: [
    {
      id: 'o1',
      question: "What market trends or changes could benefit your organization in the next 2-3 years?",
    },
    {
      id: 'o2',
      question: "What unmet customer needs have you noticed that you could potentially address?",
    },
    {
      id: 'o3',
      question: "What weaknesses do your competitors have that you could exploit?",
    },
    {
      id: 'o4',
      question: "What new technologies, partnerships, or regulatory changes could create opportunities?",
    },
  ],
  threats: [
    {
      id: 't1',
      question: "What are competitors doing that concerns you most?",
    },
    {
      id: 't2',
      question: "What market or industry changes could negatively impact your business?",
    },
    {
      id: 't3',
      question: "Which of your weaknesses could become critical if left unaddressed?",
    },
    {
      id: 't4',
      question: "What economic, regulatory, or technological shifts could disrupt your business model?",
    },
  ],
}

type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats'

// Helper to initialize questions for a category
function initializeQuestions(category: SwotCategory) {
  return SWOT_QUESTIONS[category].map((q) => ({
    ...q,
    answer: null,
    answeredAt: null,
    followUps: [],
  }))
}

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

// POST - Create or update a guided session
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { projectId, category, questionId, answer } = body

    if (!projectId || !category) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: projectId, category' },
        { status: 400 }
      )
    }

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

    // Find or create the session
    let guidedSession = await prisma.swotGuidedSession.findUnique({
      where: {
        projectId_category: { projectId, category },
      },
    })

    if (!guidedSession) {
      // Create new session with default questions
      const foundationContext = await fetchFoundationContext(projectId)

      guidedSession = await prisma.swotGuidedSession.create({
        data: {
          projectId,
          category,
          questions: initializeQuestions(category as SwotCategory),
          status: 'not_started',
          currentQuestion: 0,
          foundationContext: foundationContext || undefined,
        },
      })
    }

    // If an answer is provided, update the specific question
    if (questionId && answer !== undefined) {
      const questions = guidedSession.questions as any[]
      const questionIndex = questions.findIndex((q) => q.id === questionId)

      if (questionIndex === -1) {
        return NextResponse.json({ success: false, error: 'Question not found' }, { status: 404 })
      }

      // Update the answer
      questions[questionIndex] = {
        ...questions[questionIndex],
        answer,
        answeredAt: new Date().toISOString(),
      }

      // Calculate new status
      const answeredCount = questions.filter((q) => q.answer && q.answer.trim() !== '').length
      let newStatus = guidedSession.status
      if (answeredCount === 0) {
        newStatus = 'not_started'
      } else if (answeredCount < questions.length) {
        newStatus = 'in_progress'
      } else {
        newStatus = 'completed'
      }

      // Find next unanswered question
      let nextQuestion = guidedSession.currentQuestion
      if (answer && answer.trim() !== '') {
        for (let i = 0; i < questions.length; i++) {
          if (!questions[i].answer || questions[i].answer.trim() === '') {
            nextQuestion = i
            break
          }
        }
        // If all answered, stay on last question
        if (questions.every((q) => q.answer && q.answer.trim() !== '')) {
          nextQuestion = questions.length - 1
        }
      }

      guidedSession = await prisma.swotGuidedSession.update({
        where: { id: guidedSession.id },
        data: {
          questions,
          status: newStatus,
          currentQuestion: nextQuestion,
          completedAt: newStatus === 'completed' ? new Date() : null,
        },
      })
    }

    return NextResponse.json({
      success: true,
      data: guidedSession,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error('Error in guided session POST:', errorMessage, errorStack)
    return NextResponse.json(
      { success: false, error: `Failed to create/update guided session: ${errorMessage}` },
      { status: 500 }
    )
  }
}

// GET - List all guided sessions for a project
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')

    if (!projectId) {
      return NextResponse.json({ success: false, error: 'Missing projectId' }, { status: 400 })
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

    // Get all guided sessions for this project
    const sessions = await prisma.swotGuidedSession.findMany({
      where: { projectId },
      orderBy: { category: 'asc' },
    })

    // Build summary for each category
    const categories: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']
    const summary = categories.map((category) => {
      const existingSession = sessions.find((s) => s.category === category)
      if (existingSession) {
        const questions = existingSession.questions as any[]
        const answeredCount = questions.filter((q) => q.answer && q.answer.trim() !== '').length
        return {
          category,
          status: existingSession.status,
          answeredCount,
          totalQuestions: questions.length,
          sessionId: existingSession.id,
        }
      }
      return {
        category,
        status: 'not_started',
        answeredCount: 0,
        totalQuestions: SWOT_QUESTIONS[category].length,
        sessionId: null,
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        sessions,
        summary,
        totalAnswered: summary.reduce((acc, s) => acc + s.answeredCount, 0),
        totalQuestions: summary.reduce((acc, s) => acc + s.totalQuestions, 0),
      },
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error('Error in guided session GET:', errorMessage, errorStack)
    return NextResponse.json(
      { success: false, error: `Failed to fetch guided sessions: ${errorMessage}` },
      { status: 500 }
    )
  }
}
