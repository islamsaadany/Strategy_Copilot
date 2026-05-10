import { NextRequest, NextResponse } from 'next/server'
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/api'
import { canAccessProject } from '@/lib/auth/auth'
import {
  GeminiRateLimitError,
  GeminiServiceOverloadedError,
  generateWithGemini,
  parseAIJsonResponse,
} from '@/lib/ai/gemini'
import {
  extractTextFromFile,
  isValidFileSize,
  isValidFileType,
} from '@/lib/files/extractors'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'

/**
 * POST /api/foundation/import
 *
 * The "Import finished" road for the Foundation chat (consultant tier only).
 *
 * Use case: a user already wrote their Foundation elsewhere and wants to
 * upload it to the platform as v1 instead of going through the guided
 * questions or extracting from raw materials.
 *
 * Differs from /api/foundation/expert/generate (the upload-raw road):
 * - Upload-raw extracts foundation from interviews, decks, board materials,
 *   etc. — the input is unstructured raw data.
 * - Import expects an already-finished Foundation document and parses out
 *   the five named elements directly. The AI's job is parsing, not
 *   synthesis.
 *
 * Body: multipart/form-data with `file` field (PDF / DOCX / XLSX).
 * Body field `projectId` is also required (form field, not query).
 *
 * Response: { proposed: FoundationContent }
 *
 * This endpoint does NOT write to the database. The chat shell calls
 * /api/foundation/commit-version after the user reviews the proposed
 * content (or the chat shell auto-commits since "the upload itself is
 * the approval" per the locked alignment).
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const projectId = formData.get('projectId')
    const file = formData.get('file')

    if (typeof projectId !== 'string' || !projectId) {
      return errorResponse('projectId is required', 400)
    }
    if (!(file instanceof File)) {
      return errorResponse('file is required', 400)
    }
    if (!isValidFileType(file.type)) {
      return errorResponse(
        'Unsupported file type. Upload a PDF, Word, or Excel document.',
        400
      )
    }
    if (!isValidFileSize(file.size)) {
      return errorResponse('File exceeds the 50MB size limit.', 400)
    }

    await canAccessProject(projectId)

    let extractedText: string
    try {
      extractedText = await extractTextFromFile(file)
    } catch (extractErr) {
      const message =
        extractErr instanceof Error ? extractErr.message : 'Failed to read file'
      return errorResponse(message, 400)
    }

    if (!extractedText || extractedText.trim().length < 20) {
      return errorResponse(
        "We couldn't extract any text from this file. Make sure it isn't scanned or empty.",
        400
      )
    }

    // Cap extracted text to keep token usage sane while still giving the
    // model enough context to find all five elements. 30k chars ≈ ~7k
    // tokens — plenty of room for any reasonable Foundation doc.
    const MAX_CHARS = 30_000
    const truncated =
      extractedText.length > MAX_CHARS
        ? extractedText.slice(0, MAX_CHARS) + '\n\n[...truncated]'
        : extractedText

    const prompt = buildImportFoundationPrompt(truncated)

    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: 'gemini-2.5-flash',
        temperature: 0.2, // low — this is parsing, not creative writing
        maxOutputTokens: 8192,
        jsonMode: true,
      })
    } catch (aiError) {
      if (aiError instanceof GeminiRateLimitError) {
        return NextResponse.json(
          { success: false, error: aiError.message, rateLimitInfo: aiError.toJSON() },
          { status: 429 }
        )
      }
      if (aiError instanceof GeminiServiceOverloadedError) {
        return NextResponse.json(
          { success: false, error: aiError.message, serviceOverloadedInfo: aiError.toJSON() },
          { status: 503 }
        )
      }
      const errorMessage = aiError instanceof Error ? aiError.message : 'AI parsing failed'
      return errorResponse(errorMessage, 500)
    }

    let parsed: Record<string, unknown>
    try {
      parsed = parseAIJsonResponse(aiResponse)
    } catch {
      return errorResponse(
        "We couldn't parse the AI response. The document may not contain a recognizable Foundation structure.",
        500
      )
    }

    const ensureString = (value: unknown): string => {
      if (value === null || value === undefined) return ''
      if (Array.isArray(value)) return value.join('\n\n')
      if (typeof value === 'string') return value
      return String(value)
    }

    const proposed: FoundationContent = {
      whoWeAre: ensureString(parsed.whoWeAre),
      purpose: ensureString(parsed.purpose),
      winningAspiration: ensureString(parsed.winningAspiration),
      northStar: ensureString(parsed.northStar),
      coreValues: ensureString(parsed.coreValues),
    }

    // If every field came back empty the document almost certainly
    // didn't contain a Foundation — fail loudly rather than committing
    // garbage downstream.
    const totalChars =
      proposed.whoWeAre.length +
      proposed.purpose.length +
      proposed.winningAspiration.length +
      proposed.northStar.length +
      proposed.coreValues.length
    if (totalChars < 30) {
      return errorResponse(
        "We couldn't find Foundation content (Who We Are, Purpose, Winning Aspiration, North Star, Core Values) in this document.",
        422
      )
    }

    return successResponse({ proposed })
  } catch (error) {
    return handleApiError(error)
  }
}

function buildImportFoundationPrompt(documentText: string): string {
  return `You are parsing an EXISTING strategic foundation document into five named elements.
The document below is the user's already-written Foundation. Your job is to identify and extract the five elements as faithfully as possible — this is parsing, not rewriting.

Return ONLY a JSON object with these five fields (all strings):
{
  "whoWeAre": "...",
  "purpose": "...",
  "winningAspiration": "...",
  "northStar": "...",
  "coreValues": "..."
}

Rules:
- Preserve the user's wording. Do not paraphrase, condense, or "improve" the content.
- If a section is clearly labeled with a similar heading (e.g., "Mission", "Vision", "Values"), map it appropriately:
  • "Who We Are" / "About Us" / "Identity" → whoWeAre
  • "Purpose" / "Mission" / "Why we exist" → purpose
  • "Vision" / "Aspiration" / "Where we're going" / "Winning aspiration" → winningAspiration
  • "North Star" / "Key Metrics" / "Goals" / numerical targets → northStar
  • "Core Values" / "Values" / "Principles" / "How we behave" → coreValues
- If a field is genuinely absent, return an empty string for it.
- Output JSON only — no markdown fences, no commentary.

DOCUMENT:
${documentText}
`
}
