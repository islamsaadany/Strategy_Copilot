/**
 * AI Instructions Retrieval Utility
 *
 * This utility retrieves AI instructions for use in generation endpoints.
 * It checks the database first for custom instructions, then falls back to
 * hard-coded instructions from the code.
 *
 * This allows Super Users to customize instructions via the UI while
 * maintaining default behavior when no custom instructions exist.
 */

import prisma from '@/lib/db/client'

// Import default instructions
import { FOUNDATION_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/foundation'
import { SWOT_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/swot'
import { CORE_CAPABILITIES_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/capabilities'
import { CORPORATE_STRATEGY_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/corporate'
import { COMPETITIVE_STRATEGY_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/competitive'
import { DIRECTIONAL_STRATEGY_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/directional'
import { OBJECTIVES_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/objectives'
import { FUNCTIONAL_OBJECTIVES_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/functional-objectives'
import { TACTICAL_PLANS_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/tactical'

// Map of instruction keys to default content
const DEFAULT_INSTRUCTIONS: Record<string, any> = {
  foundation: FOUNDATION_INSTRUCTIONS,
  swot: SWOT_INSTRUCTIONS,
  capabilities: CORE_CAPABILITIES_INSTRUCTIONS,
  corporate: CORPORATE_STRATEGY_INSTRUCTIONS,
  competitive: COMPETITIVE_STRATEGY_INSTRUCTIONS,
  directional: DIRECTIONAL_STRATEGY_INSTRUCTIONS,
  objectives: OBJECTIVES_INSTRUCTIONS,
  'functional-objectives': FUNCTIONAL_OBJECTIVES_INSTRUCTIONS,
  tactical: TACTICAL_PLANS_INSTRUCTIONS,
}

export type InstructionKey = keyof typeof DEFAULT_INSTRUCTIONS

interface GetInstructionsOptions {
  /**
   * If true, always use default instructions from code (skip database)
   */
  useDefaults?: boolean
}

/**
 * Get AI instructions by key
 *
 * @param key - The instruction key (e.g., 'foundation', 'swot', etc.)
 * @param options - Optional configuration
 * @returns The instruction content (parsed if from database, direct if from code)
 */
export async function getInstructions<T = any>(
  key: InstructionKey,
  options: GetInstructionsOptions = {}
): Promise<T> {
  const { useDefaults = false } = options

  // Get default instructions
  const defaultInstructions = DEFAULT_INSTRUCTIONS[key]

  if (!defaultInstructions) {
    throw new Error(`Unknown instruction key: ${key}`)
  }

  // If using defaults, return immediately
  if (useDefaults) {
    return defaultInstructions as T
  }

  try {
    // Try to get from database
    const dbInstruction = await (prisma as any).aIInstruction.findUnique({
      where: { key },
      select: { content: true, isActive: true },
    })

    // If found and active, parse and return
    if (dbInstruction && dbInstruction.isActive) {
      try {
        return JSON.parse(dbInstruction.content) as T
      } catch (parseError) {
        console.error(`Failed to parse instruction content for key ${key}:`, parseError)
        // Fall through to default
      }
    }
  } catch (dbError) {
    // Database error - log and fall through to default
    console.error(`Failed to fetch instruction from database for key ${key}:`, dbError)
  }

  // Return default instructions
  return defaultInstructions as T
}

/**
 * Check if custom instructions exist in the database for a given key
 */
export async function hasCustomInstructions(key: InstructionKey): Promise<boolean> {
  try {
    const dbInstruction = await (prisma as any).aIInstruction.findUnique({
      where: { key },
      select: { id: true, isActive: true },
    })

    return !!(dbInstruction && dbInstruction.isActive)
  } catch {
    return false
  }
}

/**
 * Get all available instruction keys
 */
export function getAvailableInstructionKeys(): InstructionKey[] {
  return Object.keys(DEFAULT_INSTRUCTIONS) as InstructionKey[]
}

/**
 * Get default instructions directly (no database lookup)
 */
export function getDefaultInstructions<T = any>(key: InstructionKey): T {
  const instructions = DEFAULT_INSTRUCTIONS[key]
  if (!instructions) {
    throw new Error(`Unknown instruction key: ${key}`)
  }
  return instructions as T
}
