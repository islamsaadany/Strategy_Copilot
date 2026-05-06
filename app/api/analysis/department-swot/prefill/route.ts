import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse } from '@/lib/ai/gemini'

interface SwotItem {
  title: string
  description: string
  evidence?: string
}

interface DepartmentPrefillResult {
  departmentId: string
  departmentName: string
  suggestedStrengths: SwotItem[]
  suggestedWeaknesses: SwotItem[]
  confidence: 'high' | 'medium' | 'low'
  reasoning: string
}

// POST - Generate AI pre-fill for department SWOT from general SWOT
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { projectId, departmentId, departmentName } = body

    if (!projectId || !departmentId || !departmentName) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: projectId, departmentId, departmentName' },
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

    // Get the latest general SWOT
    const generalSwot = await prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!generalSwot) {
      return NextResponse.json(
        { success: false, error: 'General SWOT must be completed first before department pre-fill' },
        { status: 400 }
      )
    }

    // Get project settings for department description
    const projectSettings = await prisma.projectSettings.findUnique({
      where: { projectId },
    })

    const departments = (projectSettings?.departments as any[]) || []
    const department = departments.find((d) => d.id === departmentId)
    const departmentDescription = department?.description || ''

    // Build the AI prompt
    const prompt = buildDepartmentPrefillPrompt(
      departmentName,
      departmentDescription,
      (generalSwot.strengths as unknown) as SwotItem[],
      (generalSwot.weaknesses as unknown) as SwotItem[]
    )

    // Generate with AI
    const aiResponse = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.5, // Lower temperature for more consistent matching
      maxOutputTokens: 2048,
      jsonMode: true,
    })

    // Parse the response
    const parsed = parseAIJsonResponse(aiResponse)

    const result: DepartmentPrefillResult = {
      departmentId,
      departmentName,
      suggestedStrengths: parsed.strengths || [],
      suggestedWeaknesses: parsed.weaknesses || [],
      confidence: parsed.confidence || 'medium',
      reasoning: parsed.reasoning || 'Based on analysis of general SWOT items',
    }

    return NextResponse.json({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error('Error in department pre-fill:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to generate department pre-fill' },
      { status: 500 }
    )
  }
}

function buildDepartmentPrefillPrompt(
  departmentName: string,
  departmentDescription: string,
  strengths: SwotItem[],
  weaknesses: SwotItem[]
): string {
  return `You are helping to identify which organizational SWOT items are relevant to a specific department.

## Department Information
**Name:** ${departmentName}
${departmentDescription ? `**Description:** ${departmentDescription}` : ''}

## Organization's General SWOT

### Strengths:
${strengths.map((s, i) => `${i + 1}. **${s.title}**: ${s.description}`).join('\n')}

### Weaknesses:
${weaknesses.map((w, i) => `${i + 1}. **${w.title}**: ${w.description}`).join('\n')}

## Instructions

Analyze the general SWOT items and identify which ones are most relevant to the ${departmentName} department.

For each relevant item:
1. Keep the original title
2. Adapt the description to be department-specific
3. Add evidence explaining why this is relevant to ${departmentName}

Only include items that are CLEARLY relevant to this department. It's better to include fewer highly-relevant items than many loosely-related ones.

## Output Format

Return a valid JSON object:
{
  "strengths": [
    { "title": "Original title", "description": "Department-specific description", "evidence": "Why this is relevant to ${departmentName}" }
  ],
  "weaknesses": [
    { "title": "Original title", "description": "Department-specific description", "evidence": "Why this is relevant to ${departmentName}" }
  ],
  "confidence": "high",
  "reasoning": "Brief explanation of the matching logic used"
}

Rules:
- Only include items that are genuinely relevant to ${departmentName}
- Use "high" confidence if items clearly map to the department's function
- Use "medium" if items are somewhat related
- Use "low" if the connection is indirect
- It's OK to return empty arrays if no items are relevant
- Return ONLY valid JSON, no markdown code blocks

Generate the department pre-fill now:`
}
