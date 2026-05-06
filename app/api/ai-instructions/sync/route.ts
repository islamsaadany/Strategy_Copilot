import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'
import { promises as fs } from 'fs'
import path from 'path'

// Map phase to file path and export structure
const PHASE_FILE_MAP: Record<string, {
  filePath: string
  exportName: string
  buildFunction?: string
}> = {
  foundation: {
    filePath: 'lib/ai/prompts/instructions/foundation.ts',
    exportName: 'FOUNDATION_INSTRUCTIONS',
    buildFunction: 'buildFoundationPromptFromHardcodedInstructions',
  },
  swot: {
    filePath: 'lib/ai/prompts/instructions/swot.ts',
    exportName: 'SWOT_INSTRUCTIONS',
    buildFunction: 'buildSwotPromptFromHardcodedInstructions',
  },
  corporate: {
    filePath: 'lib/ai/prompts/instructions/corporate.ts',
    exportName: 'CORPORATE_STRATEGY_INSTRUCTIONS',
    buildFunction: 'buildCorporatePromptFromHardcodedInstructions',
  },
  competitive: {
    filePath: 'lib/ai/prompts/instructions/competitive.ts',
    exportName: 'COMPETITIVE_STRATEGY_INSTRUCTIONS',
    buildFunction: 'buildCompetitivePromptFromHardcodedInstructions',
  },
  directional: {
    filePath: 'lib/ai/prompts/instructions/directional.ts',
    exportName: 'DIRECTIONAL_STRATEGY_INSTRUCTIONS',
    buildFunction: 'buildDirectionalPromptFromHardcodedInstructions',
  },
  capabilities: {
    filePath: 'lib/ai/prompts/instructions/capabilities.ts',
    exportName: 'MULTIPLE', // Special case - multiple exports
  },
  tactical: {
    filePath: 'lib/ai/prompts/instructions/tactical.ts',
    exportName: 'TACTICAL_PLANS_INSTRUCTIONS',
    buildFunction: 'buildTacticalPromptFromHardcodedInstructions',
  },
  objectives: {
    filePath: 'lib/ai/prompts/instructions/objectives.ts',
    exportName: 'OBJECTIVES_INSTRUCTIONS',
    buildFunction: 'buildObjectivesPromptFromHardcodedInstructions',
  },
  functional: {
    filePath: 'lib/ai/prompts/instructions/functional-objectives.ts',
    exportName: 'FUNCTIONAL_OBJECTIVES_INSTRUCTIONS',
    buildFunction: 'buildFunctionalObjectivesPrompt',
  },
}

/**
 * Generate TypeScript code for a value (handles objects, arrays, strings, etc.)
 */
function generateTsValue(value: any, indent: number = 0): string {
  const indentStr = '  '.repeat(indent)
  const nextIndent = '  '.repeat(indent + 1)

  if (value === null) return 'null'
  if (value === undefined) return 'undefined'

  if (typeof value === 'string') {
    // Check if it's a multiline string
    if (value.includes('\n')) {
      return '`' + value.replace(/`/g, '\\`').replace(/\${/g, '\\${') + '`'
    }
    // Use single quotes for simple strings
    return "'" + value.replace(/'/g, "\\'") + "'"
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const items = value.map((item) => generateTsValue(item, indent + 1))
    // Simple arrays on one line, complex arrays on multiple lines
    const isSimple = value.every((v) => typeof v !== 'object' || v === null)
    if (isSimple && items.join(', ').length < 80) {
      return '[' + items.join(', ') + ']'
    }
    return '[\n' + items.map((item) => nextIndent + item).join(',\n') + ',\n' + indentStr + ']'
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 0) return '{}'
    const lines = entries.map(([key, val]) => {
      // Use quotes for keys with special characters
      const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key}'`
      return `${nextIndent}${safeKey}: ${generateTsValue(val, indent + 1)}`
    })
    return '{\n' + lines.join(',\n') + ',\n' + indentStr + '}'
  }

  return String(value)
}

/**
 * POST /api/ai-instructions/sync
 * Sync active versions from database to hardcoded .ts files
 * Super User only
 *
 * Body:
 * - phases?: string[] - Optional list of phases to sync. If not provided, syncs all.
 * - dryRun?: boolean - If true, returns what would be written without writing
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission - Super User only
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'EDIT_AI_INSTRUCTIONS')) {
      return NextResponse.json({ success: false, error: 'Only Super Users can sync AI instructions' }, { status: 403 })
    }

    const body = await request.json().catch(() => ({}))
    const { phases: requestedPhases, dryRun = false } = body

    // Get all active instructions
    const activeInstructions = await prisma.aIInstruction.findMany({
      where: { isActive: true },
      orderBy: [{ phase: 'asc' }, { component: 'asc' }],
    })

    if (activeInstructions.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No active instructions found. Run seed first.',
      }, { status: 400 })
    }

    // Group by phase
    const instructionsByPhase: Record<string, Record<string, any>> = {}
    for (const inst of activeInstructions) {
      if (!instructionsByPhase[inst.phase]) {
        instructionsByPhase[inst.phase] = {}
      }
      instructionsByPhase[inst.phase][inst.component] = inst.content
    }

    // Determine which phases to sync
    const phasesToSync = requestedPhases || Object.keys(instructionsByPhase)

    const results: Array<{ phase: string; status: string; filePath?: string; error?: string }> = []
    const generatedFiles: Record<string, string> = {}

    for (const phase of phasesToSync) {
      const components = instructionsByPhase[phase]
      if (!components) {
        results.push({ phase, status: 'skipped', error: 'No active components found' })
        continue
      }

      const fileConfig = PHASE_FILE_MAP[phase]
      if (!fileConfig) {
        results.push({ phase, status: 'skipped', error: 'Unknown phase' })
        continue
      }

      try {
        let fileContent: string

        if (phase === 'capabilities') {
          // Special handling for capabilities - multiple exports
          fileContent = generateCapabilitiesFile(components)
        } else if (phase === 'foundation') {
          fileContent = generateFoundationFile(components)
        } else if (phase === 'swot') {
          fileContent = generateSwotFile(components)
        } else if (phase === 'corporate') {
          fileContent = generateCorporateFile(components)
        } else if (phase === 'competitive') {
          fileContent = generateCompetitiveFile(components)
        } else if (phase === 'directional') {
          fileContent = generateDirectionalFile(components)
        } else if (phase === 'tactical') {
          fileContent = generateTacticalFile(components)
        } else if (phase === 'objectives') {
          fileContent = generateObjectivesFile(components)
        } else if (phase === 'functional') {
          fileContent = generateFunctionalFile(components)
        } else {
          results.push({ phase, status: 'skipped', error: 'No generator for this phase' })
          continue
        }

        generatedFiles[phase] = fileContent

        if (!dryRun) {
          // Write to file
          const fullPath = path.join(process.cwd(), fileConfig.filePath)
          await fs.writeFile(fullPath, fileContent, 'utf-8')
          results.push({ phase, status: 'synced', filePath: fileConfig.filePath })
        } else {
          results.push({ phase, status: 'dry-run', filePath: fileConfig.filePath })
        }
      } catch (error) {
        results.push({
          phase,
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        results,
        generatedFiles: dryRun ? generatedFiles : undefined,
      },
      message: dryRun
        ? 'Dry run complete - no files were written'
        : `Synced ${results.filter((r) => r.status === 'synced').length} files`,
    })
  } catch (error) {
    console.error('Failed to sync AI instructions:', error)
    return NextResponse.json({ success: false, error: 'Failed to sync AI instructions' }, { status: 500 })
  }
}

// File generators for each phase
function generateFoundationFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED FOUNDATION AI INSTRUCTIONS
 * =====================================
 *
 * These instructions define how AI generates and refines Foundation content.
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 * Do not edit directly - use the AI Instructions page to make changes.
 */

export const FOUNDATION_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  components: {
    whoWeAre: ${generateTsValue(components.whoWeAre, 2)},
    purpose: ${generateTsValue(components.purpose, 2)},
    winningAspiration: ${generateTsValue(components.winningAspiration, 2)},
    northStar: ${generateTsValue(components.northStar, 2)},
    coreValues: ${generateTsValue(components.coreValues, 2)},
  },
}

/**
 * Build the complete Foundation AI prompt using hard-coded instructions
 */
export function buildFoundationPromptFromHardcodedInstructions(): string {
  const { general, phase, components } = FOUNDATION_INSTRUCTIONS
  const { whoWeAre, purpose, winningAspiration, northStar, coreValues } = components

  return \`## General Instructions
\${general}

## Phase-Specific Instructions (Strategic Foundation)
\${phase}

## Component-Specific Instructions

### Who We Are Statement
**Definition:** \${whoWeAre.definition}

**Requirements:**
\${whoWeAre.requirements.map((r: string) => \`- \${r}\`).join('\\n')}

**What to Avoid:** \${whoWeAre.whatToAvoid}

**Prompting Approach:** \${whoWeAre.promptingApproach}

**Format:** \${whoWeAre.format}

**The Seven Questions Framework:**
\${whoWeAre.sevenQuestionsFramework}

**Reference Examples:**
\${whoWeAre.examples.map((e: any) => \`- \${e.industry}: "\${e.statement}"\`).join('\\n')}

**Bad Examples (What to Avoid):**
\${whoWeAre.badExamples.map((e: any) => \`- "\${e.statement}" — Problem: \${e.problem}\`).join('\\n')}

### Purpose of Existence
**Definition:** \${purpose.definition}

**Requirements:**
\${purpose.requirements.map((r: string) => \`- \${r}\`).join('\\n')}

**What to Avoid:** \${purpose.whatToAvoid}

**Prompting Approach:** \${purpose.promptingApproach}

**Format:** \${purpose.format}

**Reference Examples:**
\${purpose.examples.map((e: any) => \`- \${e.industry}: "\${e.statement}"\`).join('\\n')}

**Bad Examples (What to Avoid):**
\${purpose.badExamples.map((e: any) => \`- "\${e.statement}" — Problem: \${e.problem}\`).join('\\n')}

### Winning Aspiration
**Definition:** \${winningAspiration.definition}

**Requirements:**
\${winningAspiration.requirements.map((r: string) => \`- \${r}\`).join('\\n')}

**What to Avoid:** \${winningAspiration.whatToAvoid}

**Prompting Approach:** \${winningAspiration.promptingApproach}

**Format:** \${winningAspiration.format}

**Reference Examples:**
\${winningAspiration.examples.map((e: any) => \`- \${e.industry}: "\${e.statement}"\`).join('\\n')}

**Bad Examples (What to Avoid):**
\${winningAspiration.badExamples.map((e: any) => \`- "\${e.statement}" — Problem: \${e.problem}\`).join('\\n')}

### North Star Metrics
**Definition:** \${northStar.definition}

**Requirements:**
\${northStar.requirements.map((r: string) => \`- \${r}\`).join('\\n')}

**What to Avoid:** \${northStar.whatToAvoid}

**Prompting Approach:** \${northStar.promptingApproach}

**Format:** \${northStar.format}

**Reference Examples:**
\${northStar.examples.map((e: any) => \`- \${e.industry}:\\n\${e.metrics.map((m: string) => \`  - \${m}\`).join('\\n')}\`).join('\\n')}

**Bad Examples (What to Avoid):**
\${northStar.badExamples.map((e: any) => \`- Metrics: \${e.metrics.join(', ')} — Problem: \${e.problem}\`).join('\\n')}

### Core Values
**Definition:** \${coreValues.definition}

**Requirements:**
\${coreValues.requirements.map((r: string) => \`- \${r}\`).join('\\n')}

**What to Avoid:** \${coreValues.whatToAvoid}

**Prompting Approach:** \${coreValues.promptingApproach}

**Format:** \${coreValues.format}

**Reference Examples:**
\${coreValues.examples.map((e: any) => \`- \${e.value}:\\n\${e.behaviors.map((b: string) => \`  - \${b}\`).join('\\n')}\`).join('\\n')}

**Bad Examples (What to Avoid):**
\${coreValues.badExamples.map((e: any) => \`- \${e.value}: "\${e.behaviors.join(', ')}" — Problem: \${e.problem}\`).join('\\n')}\`
}
`
}

function generateSwotFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED SWOT AI INSTRUCTIONS
 * ================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const SWOT_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  components: {
    strengths: ${generateTsValue(components.strengths, 2)},
    weaknesses: ${generateTsValue(components.weaknesses, 2)},
    opportunities: ${generateTsValue(components.opportunities, 2)},
    threats: ${generateTsValue(components.threats, 2)},
    departmentSwot: ${generateTsValue(components.departmentSwot, 2)},
  },
}

export function buildSwotPromptFromHardcodedInstructions(): string {
  return JSON.stringify(SWOT_INSTRUCTIONS, null, 2)
}
`
}

function generateCorporateFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED CORPORATE STRATEGY AI INSTRUCTIONS
 * ==============================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const CORPORATE_STRATEGY_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  scoringCriteria: ${generateTsValue(components.scoringCriteria, 1)},
  ieMatrix: ${generateTsValue(components.ieMatrix, 1)},
}

export function buildScoringCriteriaText(): string {
  return JSON.stringify(CORPORATE_STRATEGY_INSTRUCTIONS.scoringCriteria, null, 2)
}

export function buildCorporatePromptFromHardcodedInstructions(): string {
  return JSON.stringify(CORPORATE_STRATEGY_INSTRUCTIONS, null, 2)
}
`
}

function generateCompetitiveFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED COMPETITIVE STRATEGY AI INSTRUCTIONS
 * ================================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const COMPETITIVE_STRATEGY_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  valueDisciplines: ${generateTsValue(components.valueDisciplines, 1)},
  assessment: ${generateTsValue(components.assessment, 1)},
  valuePropositionGuidelines: ${generateTsValue(components.valuePropositionGuidelines, 1)},
}

export function getDisciplineGuidelines(discipline: string): any {
  const disciplines = COMPETITIVE_STRATEGY_INSTRUCTIONS.valueDisciplines as any
  return disciplines[discipline] || null
}

export function buildCompetitivePromptFromHardcodedInstructions(): string {
  return JSON.stringify(COMPETITIVE_STRATEGY_INSTRUCTIONS, null, 2)
}
`
}

function generateDirectionalFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED DIRECTIONAL STRATEGY AI INSTRUCTIONS
 * ================================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const DIRECTIONAL_STRATEGY_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  strategicDirections: ${generateTsValue(components.strategicDirections, 1)},
  scoringFramework: ${generateTsValue(components.scoringFramework, 1)},
  directionThemes: ${generateTsValue(components.directionThemes, 1)},
  yearDistribution: ${generateTsValue(components.yearDistribution, 1)},
  year1Targets: ${generateTsValue(components.year1Targets, 1)},
  hinderingFactors: ${generateTsValue(components.hinderingFactors, 1)},
}

export function buildDirectionalPromptFromHardcodedInstructions(): string {
  return JSON.stringify(DIRECTIONAL_STRATEGY_INSTRUCTIONS, null, 2)
}
`
}

function generateCapabilitiesFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED CAPABILITIES AI INSTRUCTIONS
 * ========================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

// Shared across all capability options
export const UNIFIED_CATEGORIES = ${generateTsValue(components.unifiedCategories, 0)}

export const UNIFIED_INPUT_SOURCES = ${generateTsValue(components.unifiedInputSources, 0)}

export const UNIFIED_STRUCTURE = ${generateTsValue(components.unifiedStructure, 0)}

export const CAPABILITIES_COMPARISON = ${generateTsValue(components.comparison, 0)}

// Option 1: Core Capabilities (REACTIVE)
export const CORE_CAPABILITIES_INSTRUCTIONS = ${generateTsValue(components.coreCapabilities, 0)}

// Option 2: Internal Pillars (PROACTIVE)
export const INTERNAL_PILLARS_INSTRUCTIONS = ${generateTsValue(components.internalPillars, 0)}

// Option 3: Cross-Cutting Enablers
export const CROSS_CUTTING_ENABLERS_INSTRUCTIONS = ${generateTsValue(components.crossCuttingEnablers, 0)}

export function buildCapabilitiesPromptFromHardcodedInstructions(): string {
  return JSON.stringify({
    coreCapabilities: CORE_CAPABILITIES_INSTRUCTIONS,
    internalPillars: INTERNAL_PILLARS_INSTRUCTIONS,
    crossCuttingEnablers: CROSS_CUTTING_ENABLERS_INSTRUCTIONS,
    categories: UNIFIED_CATEGORIES,
    inputSources: UNIFIED_INPUT_SOURCES,
    structure: UNIFIED_STRUCTURE,
  }, null, 2)
}
`
}

function generateTacticalFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED TACTICAL PLANS AI INSTRUCTIONS
 * ==========================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const TACTICAL_PLANS_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  planFramework: ${generateTsValue(components.planFramework, 1)},
  tacticGeneration: ${generateTsValue(components.tacticGeneration, 1)},
  quarterlyGuidelines: ${generateTsValue(components.quarterlyGuidelines, 1)},
  requirementsGeneration: ${generateTsValue(components.requirementsGeneration, 1)},
}

export function buildTacticalPromptFromHardcodedInstructions(): string {
  return JSON.stringify(TACTICAL_PLANS_INSTRUCTIONS, null, 2)
}
`
}

function generateObjectivesFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED OBJECTIVES AI INSTRUCTIONS
 * ======================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const OBJECTIVES_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  phase: ${generateTsValue(components.phase, 1)},
  formats: {
    smart: ${generateTsValue(components.smartFormat, 2)},
    bsc: ${generateTsValue(components.bscFormat, 2)},
    okr: ${generateTsValue(components.okrFormat, 2)},
  },
  dataConsolidation: ${generateTsValue(components.dataConsolidation, 1)},
}

export function getFormatInstructions(format: 'smart' | 'bsc' | 'okr'): any {
  return OBJECTIVES_INSTRUCTIONS.formats[format]
}

export function buildObjectivesPromptFromHardcodedInstructions(): string {
  return JSON.stringify(OBJECTIVES_INSTRUCTIONS, null, 2)
}
`
}

function generateFunctionalFile(components: Record<string, any>): string {
  return `/**
 * HARD-CODED FUNCTIONAL OBJECTIVES AI INSTRUCTIONS
 * =================================================
 *
 * Last Updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
 *
 * IMPORTANT: This file is auto-generated from the AI Instructions page.
 */

export const FUNCTIONAL_OBJECTIVES_INSTRUCTIONS = {
  general: ${generateTsValue(components.general, 1)},
  objectivesSources: ${generateTsValue(components.objectivesSources, 1)},
  initiativesSources: ${generateTsValue(components.initiativesSources, 1)},
  formatGuidelines: ${generateTsValue(components.formatGuidelines, 1)},
  initiativeStructure: ${generateTsValue(components.initiativeStructure, 1)},
}

export function buildFunctionalObjectivesPrompt(): string {
  return JSON.stringify(FUNCTIONAL_OBJECTIVES_INSTRUCTIONS, null, 2)
}
`
}
