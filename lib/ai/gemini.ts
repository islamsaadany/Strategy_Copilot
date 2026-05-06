import { GoogleGenerativeAI } from '@google/generative-ai'

// Initialize Gemini AI with proper Next.js server-side environment variable
const apiKey = process.env.GEMINI_API_KEY || ''

// Lazy initialization to allow proper error handling at runtime
let genAI: GoogleGenerativeAI | null = null

function getGenAI(): GoogleGenerativeAI {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set. Please add it to your .env file.')
  }
  if (!genAI) {
    genAI = new GoogleGenerativeAI(apiKey)
  }
  return genAI
}

export interface GenerateOptions {
  model?: 'gemini-2.5-flash' | 'gemini-2.5-pro' | 'gemini-2.0-flash' | 'gemini-2.0-flash-lite'
  temperature?: number
  maxOutputTokens?: number
  jsonMode?: boolean // When true, forces JSON output without markdown wrapping
}

// Rate limit error structure
export interface RateLimitError {
  isRateLimitError: true
  retryAfterSeconds: number
  message: string
  currentModel: string
}

// Custom error class for rate limits
export class GeminiRateLimitError extends Error {
  retryAfterSeconds: number
  currentModel: string

  constructor(message: string, retryAfterSeconds: number, currentModel: string) {
    super(message)
    this.name = 'GeminiRateLimitError'
    this.retryAfterSeconds = retryAfterSeconds
    this.currentModel = currentModel
  }

  toJSON(): RateLimitError {
    return {
      isRateLimitError: true,
      retryAfterSeconds: this.retryAfterSeconds,
      message: this.message,
      currentModel: this.currentModel,
    }
  }
}

// Service overloaded error structure
export interface ServiceOverloadedError {
  isServiceOverloaded: true
  retryAfterSeconds: number
  message: string
}

// Custom error class for service overloaded (503)
export class GeminiServiceOverloadedError extends Error {
  retryAfterSeconds: number

  constructor(message: string, retryAfterSeconds: number = 30) {
    super(message)
    this.name = 'GeminiServiceOverloadedError'
    this.retryAfterSeconds = retryAfterSeconds
  }

  toJSON(): ServiceOverloadedError {
    return {
      isServiceOverloaded: true,
      retryAfterSeconds: this.retryAfterSeconds,
      message: this.message,
    }
  }
}

/**
 * Parse retry delay from Gemini rate limit error message
 */
function parseRetryDelay(errorMessage: string): number {
  // Look for patterns like "45.385835119s" or "retry in 45s"
  const patterns = [
    /retry in (\d+(?:\.\d+)?)\s*s/i,
    /retryDelay[":]+\s*"?(\d+(?:\.\d+)?)\s*s/i,
    /Please retry in (\d+(?:\.\d+)?)\s*s/i,
    /(\d+(?:\.\d+)?)s\b/,
  ]

  for (const pattern of patterns) {
    const match = errorMessage.match(pattern)
    if (match) {
      return Math.ceil(parseFloat(match[1]))
    }
  }

  // Default to 60 seconds if we can't parse
  return 60
}

/**
 * Check if error is a rate limit error (429)
 */
function isRateLimitError(error: any): boolean {
  const errorString = error?.message || error?.toString() || ''
  return (
    errorString.includes('429') ||
    errorString.includes('Too Many Requests') ||
    errorString.includes('quota') ||
    errorString.includes('rate limit') ||
    errorString.includes('RESOURCE_EXHAUSTED')
  )
}

/**
 * Check if error is a service overloaded error (503)
 */
function isServiceOverloadedError(error: any): boolean {
  const errorString = error?.message || error?.toString() || ''
  return (
    errorString.includes('503') ||
    errorString.includes('Service Unavailable') ||
    errorString.includes('overloaded') ||
    errorString.includes('UNAVAILABLE')
  )
}

/**
 * Generate content with Gemini AI (streaming version)
 * Returns an async generator that yields text chunks
 */
export async function* generateWithGeminiStream(
  prompt: string,
  options: GenerateOptions = {}
): AsyncGenerator<string, void, unknown> {
  const {
    model = 'gemini-2.5-flash',
    temperature = 0.7,
    maxOutputTokens = 2048,
    jsonMode = false,
  } = options

  try {
    const generationConfig: any = {
      temperature,
      maxOutputTokens,
    }

    if (jsonMode) {
      generationConfig.responseMimeType = 'application/json'
    }

    const geminiModel = getGenAI().getGenerativeModel({
      model,
      generationConfig,
    })

    const result = await geminiModel.generateContentStream(prompt)

    for await (const chunk of result.stream) {
      const chunkText = chunk.text()
      if (chunkText) {
        yield chunkText
      }
    }
  } catch (error: any) {
    if (isRateLimitError(error)) {
      const errorMessage = error?.message || error?.toString() || ''
      const retryAfter = parseRetryDelay(errorMessage)
      throw new GeminiRateLimitError(
        'API rate limit exceeded. Please wait or try a different model.',
        retryAfter,
        model
      )
    }
    if (isServiceOverloadedError(error)) {
      throw new GeminiServiceOverloadedError(
        'The AI model is temporarily overloaded. Please try again in a moment.',
        30
      )
    }
    throw error
  }
}

/**
 * Generate content with Gemini AI
 */
export async function generateWithGemini(
  prompt: string,
  options: GenerateOptions = {}
): Promise<string> {
  const {
    model = 'gemini-2.5-flash',
    temperature = 0.7,
    maxOutputTokens = 2048,
    jsonMode = false,
  } = options

  try {
    const generationConfig: any = {
      temperature,
      maxOutputTokens,
    }

    // Enable JSON mode for cleaner responses
    if (jsonMode) {
      generationConfig.responseMimeType = 'application/json'
    }

    const geminiModel = getGenAI().getGenerativeModel({
      model,
      generationConfig,
    })

    const result = await geminiModel.generateContent(prompt)
    const response = result.response
    return response.text()
  } catch (error: any) {
    // Check for rate limit error
    if (isRateLimitError(error)) {
      const errorMessage = error?.message || error?.toString() || ''
      const retryAfter = parseRetryDelay(errorMessage)
      throw new GeminiRateLimitError(
        'API rate limit exceeded. Please wait or try a different model.',
        retryAfter,
        model
      )
    }
    // Check for service overloaded error (503)
    if (isServiceOverloadedError(error)) {
      throw new GeminiServiceOverloadedError(
        'The AI model is temporarily overloaded. Please try again in a moment.',
        30 // Default to 30 seconds retry
      )
    }
    // Re-throw other errors
    throw error
  }
}

/**
 * Parse JSON response from AI, handling markdown code blocks and extra text
 * This function has multiple fallback strategies to handle various AI response formats
 */
export function parseAIJsonResponse(text: string): any {
  if (!text || typeof text !== 'string') {
    console.error('parseAIJsonResponse: Empty or invalid input')
    throw new Error('Empty AI response')
  }

  const originalText = text
  let cleaned = text.trim()

  // Log input for debugging (truncated)
  console.log('parseAIJsonResponse: Input length:', text.length)
  console.log('parseAIJsonResponse: First 200 chars:', text.substring(0, 200).replace(/\n/g, '\\n'))

  // Strategy 1: Try to extract JSON from markdown code blocks first
  const jsonBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (jsonBlockMatch) {
    cleaned = jsonBlockMatch[1].trim()
    console.log('parseAIJsonResponse: Extracted from code block, length:', cleaned.length)
  } else {
    // Remove any leading/trailing markdown markers
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '')
  }

  // Strategy 2: Find the JSON object boundaries using bracket matching
  const extractedJson = extractJsonFromText(cleaned)
  if (extractedJson) {
    cleaned = extractedJson
    console.log('parseAIJsonResponse: Extracted JSON via bracket matching, length:', cleaned.length)
  }

  // Strategy 3: Try direct parsing first (fastest path)
  try {
    const result = JSON.parse(cleaned)
    console.log('parseAIJsonResponse: Direct parse succeeded')
    return result
  } catch (directError) {
    console.log('parseAIJsonResponse: Direct parse failed, trying cleanup strategies')
  }

  // Strategy 4: Clean up common issues and try again
  let fixedJson = cleaned
    // Fix unescaped newlines inside strings (but not between JSON elements)
    .replace(/(?<=":[ ]*"[^"]*)\n(?=[^"]*")/g, '\\n')
    // Fix trailing commas before closing brackets
    .replace(/,(\s*[}\]])/g, '$1')
    // Remove any BOM or zero-width characters
    .replace(/[\uFEFF\u200B-\u200D\u2028\u2029]/g, '')

  try {
    const result = JSON.parse(fixedJson)
    console.log('parseAIJsonResponse: Fixed JSON parse succeeded (strategy 4)')
    return result
  } catch (fixError) {
    console.log('parseAIJsonResponse: Strategy 4 failed')
  }

  // Strategy 5: More aggressive cleanup
  fixedJson = cleaned
    // Replace actual newlines with escaped newlines globally
    .replace(/\r\n/g, '\\n')
    .replace(/\r/g, '\\n')
    .replace(/\n/g, '\\n')
    // Replace tabs
    .replace(/\t/g, '\\t')
    // Fix trailing commas
    .replace(/,(\s*[}\]])/g, '$1')
    // Remove control characters (except already escaped ones)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')

  try {
    const result = JSON.parse(fixedJson)
    console.log('parseAIJsonResponse: Aggressive cleanup parse succeeded (strategy 5)')
    return result
  } catch (aggressiveError) {
    console.log('parseAIJsonResponse: Strategy 5 failed')
  }

  // Strategy 6: Try to extract and rebuild SWOT structure using regex (last resort)
  const swotFallback = extractSwotWithRegex(originalText)
  if (swotFallback) {
    console.log('parseAIJsonResponse: SWOT regex extraction succeeded (strategy 6)')
    return swotFallback
  }

  // Strategy 7: Try to extract scoring data (for Corporate Strategy)
  const scoringFallback = extractScoringWithRegex(originalText)
  if (scoringFallback) {
    console.log('parseAIJsonResponse: Scoring regex extraction succeeded (strategy 7)')
    return scoringFallback
  }

  // Strategy 8: Try to extract directional strategy data
  const directionalFallback = extractDirectionalStrategyWithRegex(originalText)
  if (directionalFallback) {
    console.log('parseAIJsonResponse: Directional strategy regex extraction succeeded (strategy 8)')
    return directionalFallback
  }

  // All strategies failed - log detailed error info
  console.error('parseAIJsonResponse: ALL STRATEGIES FAILED')
  console.error('parseAIJsonResponse: Original text length:', originalText.length)
  console.error('parseAIJsonResponse: Cleaned text length:', cleaned.length)
  console.error('parseAIJsonResponse: First 1000 chars of original:', originalText.substring(0, 1000))
  console.error('parseAIJsonResponse: Last 500 chars of original:', originalText.substring(originalText.length - 500))

  throw new Error('Failed to parse AI response as JSON after all recovery attempts')
}

/**
 * Extract JSON object/array from text using bracket matching
 */
function extractJsonFromText(text: string): string | null {
  const jsonStartMatch = text.match(/[\[{]/)
  if (!jsonStartMatch || jsonStartMatch.index === undefined) {
    return null
  }

  const startChar = jsonStartMatch[0]
  const startIndex = jsonStartMatch.index

  // Find the matching closing bracket
  let depth = 0
  let endIndex = -1
  let inString = false
  let escapeNext = false

  for (let i = startIndex; i < text.length; i++) {
    const char = text[i]

    if (escapeNext) {
      escapeNext = false
      continue
    }

    if (char === '\\') {
      escapeNext = true
      continue
    }

    if (char === '"' && !escapeNext) {
      inString = !inString
      continue
    }

    if (inString) continue

    if (char === '{' || char === '[') {
      depth++
    } else if (char === '}' || char === ']') {
      depth--
      if (depth === 0) {
        endIndex = i
        break
      }
    }
  }

  if (endIndex > startIndex) {
    return text.substring(startIndex, endIndex + 1)
  }

  return null
}

/**
 * Last resort: Extract SWOT data using regex patterns
 * This handles cases where JSON is malformed but data is recoverable
 */
function extractSwotWithRegex(text: string): { strengths: any[], weaknesses: any[], opportunities: any[], threats: any[] } | null {
  try {
    // Look for array patterns like "strengths": [...]
    const extractArray = (key: string): any[] => {
      const pattern = new RegExp(`"${key}"\\s*:\\s*\\[([\\s\\S]*?)\\](?=\\s*[,}]|\\s*"(?:strengths|weaknesses|opportunities|threats)")`, 'i')
      const match = text.match(pattern)

      if (!match) return []

      let arrayContent = match[1]
      const items: any[] = []

      // Try to extract individual objects from the array
      const objectPattern = /\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g
      let objMatch

      while ((objMatch = objectPattern.exec(arrayContent)) !== null) {
        try {
          // Clean up the object string
          let objStr = objMatch[0]
            .replace(/\r\n/g, ' ')
            .replace(/\n/g, ' ')
            .replace(/\t/g, ' ')
            .replace(/,(\s*[}\]])/g, '$1')

          const obj = JSON.parse(objStr)
          if (obj.title || obj.description) {
            items.push(obj)
          }
        } catch (e) {
          // Try a more lenient extraction
          const title = objMatch[0].match(/"title"\s*:\s*"([^"]*)"/)
          const description = objMatch[0].match(/"description"\s*:\s*"([^"]*)"/)
          const evidence = objMatch[0].match(/"evidence"\s*:\s*"([^"]*)"/)

          if (title || description) {
            items.push({
              title: title?.[1] || 'Untitled',
              description: description?.[1] || '',
              evidence: evidence?.[1] || ''
            })
          }
        }
      }

      return items
    }

    const result = {
      strengths: extractArray('strengths'),
      weaknesses: extractArray('weaknesses'),
      opportunities: extractArray('opportunities'),
      threats: extractArray('threats')
    }

    // Only return if we got at least some data
    const totalItems = result.strengths.length + result.weaknesses.length +
                       result.opportunities.length + result.threats.length

    if (totalItems > 0) {
      console.log(`extractSwotWithRegex: Recovered ${totalItems} items (S:${result.strengths.length}, W:${result.weaknesses.length}, O:${result.opportunities.length}, T:${result.threats.length})`)
      return result
    }

    return null
  } catch (e) {
    console.error('extractSwotWithRegex failed:', e)
    return null
  }
}

/**
 * Extract scoring data (for Corporate Strategy) using regex patterns
 * This handles cases where JSON is malformed but scoring data is recoverable
 * Scoring format: {item: string, score: number, rationale: string}
 */
function extractScoringWithRegex(text: string): { strengths: any[], weaknesses: any[], opportunities: any[], threats: any[] } | null {
  try {
    // Look for array patterns like "strengths": [...]
    const extractScoringArray = (key: string): any[] => {
      // More flexible pattern to capture the array content
      const patterns = [
        new RegExp(`"${key}"\\s*:\\s*\\[([\\s\\S]*?)\\](?=\\s*[,}]|\\s*"(?:strengths|weaknesses|opportunities|threats)")`, 'i'),
        new RegExp(`"${key}"\\s*:\\s*\\[([\\s\\S]*?)\\](?=\\s*$|\\s*\\})`, 'i'),
      ]

      let arrayContent: string | null = null
      for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
          arrayContent = match[1]
          break
        }
      }

      if (!arrayContent) return []

      const items: any[] = []

      // Try to extract individual objects from the array
      const objectPattern = /\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g
      let objMatch

      while ((objMatch = objectPattern.exec(arrayContent)) !== null) {
        try {
          // Clean up the object string
          let objStr = objMatch[0]
            .replace(/\r\n/g, ' ')
            .replace(/\n/g, ' ')
            .replace(/\t/g, ' ')
            .replace(/,(\s*[}\]])/g, '$1')

          const obj = JSON.parse(objStr)
          // Check for scoring structure (item, score, rationale)
          if (obj.item !== undefined && obj.score !== undefined) {
            items.push({
              item: obj.item,
              score: typeof obj.score === 'number' ? obj.score : parseInt(obj.score) || 2,
              rationale: obj.rationale || ''
            })
          }
        } catch (e) {
          // Try a more lenient extraction for scoring items
          const itemMatch = objMatch[0].match(/"item"\s*:\s*"([^"]*)"/)
          const scoreMatch = objMatch[0].match(/"score"\s*:\s*(\d+)/)
          const rationaleMatch = objMatch[0].match(/"rationale"\s*:\s*"([^"]*)"/)

          if (itemMatch || scoreMatch) {
            items.push({
              item: itemMatch?.[1] || 'Unknown item',
              score: scoreMatch ? parseInt(scoreMatch[1]) : 2,
              rationale: rationaleMatch?.[1] || ''
            })
          }
        }
      }

      return items
    }

    const result = {
      strengths: extractScoringArray('strengths'),
      weaknesses: extractScoringArray('weaknesses'),
      opportunities: extractScoringArray('opportunities'),
      threats: extractScoringArray('threats')
    }

    // Only return if we got at least some data
    const totalItems = result.strengths.length + result.weaknesses.length +
                       result.opportunities.length + result.threats.length

    if (totalItems > 0) {
      console.log(`extractScoringWithRegex: Recovered ${totalItems} scoring items (S:${result.strengths.length}, W:${result.weaknesses.length}, O:${result.opportunities.length}, T:${result.threats.length})`)
      return result
    }

    return null
  } catch (e) {
    console.error('extractScoringWithRegex failed:', e)
    return null
  }
}

/**
 * Extract directional strategy data using regex patterns
 * This handles cases where JSON is malformed but direction data is recoverable
 * Direction format: {name: string, description: string, category: string, evidence: array}
 */
function extractDirectionalStrategyWithRegex(text: string): any[] | null {
  try {
    const items: any[] = []

    // Look for objects that have direction-like structure (name, description, category)
    // Match objects that span multiple lines
    const objectPattern = /\{\s*"name"\s*:\s*"([^"]*)"\s*,\s*"description"\s*:\s*"([^"]*)"\s*,\s*"category"\s*:\s*"([^"]*)"\s*,\s*"evidence"\s*:\s*\[([\s\S]*?)\]\s*\}/g

    let match
    while ((match = objectPattern.exec(text)) !== null) {
      const [, name, description, category, evidenceStr] = match

      // Parse evidence array
      const evidence: any[] = []
      const evidencePattern = /\{\s*"phase"\s*:\s*"([^"]*)"\s*,\s*"type"\s*:\s*"([^"]*)"\s*,\s*"reference"\s*:\s*"([^"]*)"\s*,\s*"description"\s*:\s*"([^"]*)"\s*\}/g

      let evidenceMatch
      while ((evidenceMatch = evidencePattern.exec(evidenceStr)) !== null) {
        evidence.push({
          phase: evidenceMatch[1],
          type: evidenceMatch[2],
          reference: evidenceMatch[3],
          description: evidenceMatch[4]
        })
      }

      if (name && category) {
        items.push({
          name,
          description: description || '',
          category,
          evidence
        })
      }
    }

    // If the first pattern didn't work, try a more lenient approach
    if (items.length === 0) {
      // Try to find any object with name and category fields
      const lenientPattern = /\{[^{}]*"name"\s*:\s*"([^"]*)"[^{}]*"category"\s*:\s*"([^"]*)"[^{}]*\}/g

      while ((match = lenientPattern.exec(text)) !== null) {
        const objStr = match[0]
        const nameMatch = objStr.match(/"name"\s*:\s*"([^"]*)"/)
        const descMatch = objStr.match(/"description"\s*:\s*"([^"]*)"/)
        const catMatch = objStr.match(/"category"\s*:\s*"([^"]*)"/)

        if (nameMatch && catMatch) {
          items.push({
            name: nameMatch[1],
            description: descMatch?.[1] || '',
            category: catMatch[1],
            evidence: []
          })
        }
      }
    }

    if (items.length > 0) {
      console.log(`extractDirectionalStrategyWithRegex: Recovered ${items.length} directions`)
      return items
    }

    return null
  } catch (e) {
    console.error('extractDirectionalStrategyWithRegex failed:', e)
    return null
  }
}
