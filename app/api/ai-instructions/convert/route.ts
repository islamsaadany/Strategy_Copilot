import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'
import { generateWithGemini } from '@/lib/ai/gemini'

/**
 * POST /api/ai-instructions/convert
 * Convert rich text HTML to structured JSON using AI
 *
 * Body:
 * - html: The HTML content from rich text editor
 * - originalJson: The original JSON structure (used as schema reference)
 * - phase: The instruction phase
 * - component: The component name
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'EDIT_AI_INSTRUCTIONS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    const body = await request.json()
    const { html, originalJson, phase, component } = body

    if (!html || !originalJson) {
      return NextResponse.json({ success: false, error: 'HTML and original JSON are required' }, { status: 400 })
    }

    // Build prompt for AI conversion
    const prompt = buildConversionPrompt(html, originalJson, phase, component)

    // Call Gemini via centralized wrapper (uses correct GEMINI_API_KEY)
    const text = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.3,
      maxOutputTokens: 8192,
    })

    // Extract JSON from response
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/```\s*([\s\S]*?)\s*```/)
    let convertedJson

    if (jsonMatch) {
      try {
        convertedJson = JSON.parse(jsonMatch[1])
      } catch {
        return NextResponse.json({
          success: false,
          error: 'AI generated invalid JSON. Please try again or use JSON view to edit manually.',
          rawResponse: text,
        }, { status: 422 })
      }
    } else {
      // Try parsing the whole response as JSON
      try {
        convertedJson = JSON.parse(text)
      } catch {
        return NextResponse.json({
          success: false,
          error: 'AI could not convert to JSON. Please try again or use JSON view to edit manually.',
          rawResponse: text,
        }, { status: 422 })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        json: convertedJson,
        preview: JSON.stringify(convertedJson, null, 2),
      },
    })
  } catch (error) {
    console.error('Failed to convert HTML to JSON:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to convert content'
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
  }
}

function buildConversionPrompt(html: string, originalJson: unknown, phase: string, component: string): string {
  return `You are a JSON converter for AI instruction content. Your task is to convert the edited HTML content back into the original JSON structure.

## Original JSON Structure (use this as your schema):
\`\`\`json
${JSON.stringify(originalJson, null, 2)}
\`\`\`

## Edited HTML Content:
\`\`\`html
${html}
\`\`\`

## Instructions:
1. Parse the HTML content and extract the text values
2. Map the content back to the original JSON structure
3. Preserve the exact same structure (keys, nesting, array formats) as the original
4. Only update the text VALUES - do not change the structure/keys
5. If content was added or removed from arrays, adjust the array length accordingly
6. Pay attention to:
   - Headings (H2, H3) often indicate section names or field labels
   - Bullet lists often map to arrays
   - Bold text often indicates field names/labels
   - Blockquotes often contain individual array items with multiple fields

## Context:
- Phase: ${phase}
- Component: ${component}

## Output:
Return ONLY the converted JSON wrapped in \`\`\`json code blocks. No explanations, no comments.

\`\`\`json
`
}
