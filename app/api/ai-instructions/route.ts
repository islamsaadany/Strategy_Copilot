import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'

// Phase and component definitions for AI instructions
export const AI_INSTRUCTION_PHASES = [
  'foundation',
  'swot',
  'corporate',
  'competitive',
  'directional',
  'capabilities',
  'pillars',
  'tactical',
  'objectives',
  'functional',
] as const

// Component definitions per phase
export const PHASE_COMPONENTS: Record<string, string[]> = {
  foundation: ['general', 'phase', 'whoWeAre', 'purpose', 'winningAspiration', 'northStar', 'coreValues'],
  swot: ['general', 'phase', 'strengths', 'weaknesses', 'opportunities', 'threats', 'departmentSwot'],
  corporate: ['general', 'phase', 'scoringCriteria', 'ieMatrix'],
  competitive: ['general', 'phase', 'valueDisciplines', 'assessment', 'valuePropositionGuidelines'],
  directional: ['general', 'phase', 'strategicDirections', 'scoringFramework', 'directionThemes', 'yearDistribution', 'year1Targets', 'hinderingFactors'],
  capabilities: ['general', 'coreCapabilities', 'internalPillars', 'crossCuttingEnablers', 'unifiedCategories', 'unifiedInputSources', 'unifiedStructure', 'disciplineAlignment', 'comparison'],
  pillars: ['competitiveRecommend', 'competitiveValueProp', 'pillarGeneration', 'yearAllocation', 'tacticsGeneration', 'coherenceCheck'],
  tactical: ['general', 'phase', 'planFramework', 'tacticGeneration', 'quarterlyGuidelines', 'requirementsGeneration'],
  objectives: ['general', 'phase', 'smartFormat', 'bscFormat', 'okrFormat', 'dataConsolidation'],
  functional: ['general', 'objectivesSources', 'initiativesSources', 'formatGuidelines', 'initiativeStructure'],
}

/**
 * GET /api/ai-instructions
 * List all AI instructions - returns active version for each phase/component
 * Super User only
 */
export async function GET(request: NextRequest) {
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

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'VIEW_AI_INSTRUCTIONS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    // Get all active instructions (one per phase/component)
    const activeInstructions = await prisma.aIInstruction.findMany({
      where: { isActive: true },
      orderBy: [{ phase: 'asc' }, { component: 'asc' }],
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    })

    // Helper to create readable titles from phase/component
    const formatTitle = (phase: string, component: string): string => {
      const phaseNames: Record<string, string> = {
        foundation: 'Foundation',
        swot: 'SWOT',
        corporate: 'Corporate Strategy',
        competitive: 'Competitive Strategy',
        directional: 'Directional Strategy',
        capabilities: 'Capabilities',
        pillars: 'Strategic Pillars',
        tactical: 'Tactical Plans',
        objectives: 'Objectives',
        functional: 'Functional Objectives',
      }
      const componentNames: Record<string, string> = {
        general: 'General',
        phase: 'Phase Overview',
        whoWeAre: 'Who We Are',
        purpose: 'Purpose',
        winningAspiration: 'Winning Aspiration',
        northStar: 'North Star',
        coreValues: 'Core Values',
        strengths: 'Strengths',
        weaknesses: 'Weaknesses',
        opportunities: 'Opportunities',
        threats: 'Threats',
        departmentSwot: 'Department SWOT',
        scoringCriteria: 'Scoring Criteria',
        ieMatrix: 'IE Matrix',
        valueDisciplines: 'Value Disciplines',
        assessment: 'Assessment',
        valuePropositionGuidelines: 'Value Proposition',
        strategicDirections: 'Strategic Directions',
        scoringFramework: 'Scoring Framework',
        directionThemes: 'Direction Themes',
        yearDistribution: 'Year Distribution',
        year1Targets: 'Year 1 Targets',
        hinderingFactors: 'Hindering Factors',
        coreCapabilities: 'Core Capabilities',
        internalPillars: 'Internal Pillars',
        crossCuttingEnablers: 'Cross-Cutting Enablers',
        unifiedCategories: 'Unified Categories',
        unifiedInputSources: 'Unified Input Sources',
        unifiedStructure: 'Unified Structure',
        disciplineAlignment: 'Discipline Alignment',
        comparison: 'Comparison',
        competitiveRecommend: 'Competitive Recommend',
        competitiveValueProp: 'Competitive Value Prop',
        pillarGeneration: 'Pillar Generation',
        yearAllocation: 'Year Allocation',
        tacticsGeneration: 'Tactics Generation',
        coherenceCheck: 'Coherence Check',
        planFramework: 'Plan Framework',
        tacticGeneration: 'Tactic Generation',
        quarterlyGuidelines: 'Quarterly Guidelines',
        requirementsGeneration: 'Requirements Generation',
        smartFormat: 'SMART Format',
        bscFormat: 'BSC Format',
        okrFormat: 'OKR Format',
        dataConsolidation: 'Data Consolidation',
        objectivesSources: 'Objectives Sources',
        initiativesSources: 'Initiatives Sources',
        formatGuidelines: 'Format Guidelines',
        initiativeStructure: 'Initiative Structure',
      }
      const phaseName = phaseNames[phase] || phase
      const componentName = componentNames[component] || component
      return `${phaseName} - ${componentName}`
    }

    // Transform instructions to include key and title for frontend
    const transformedInstructions = activeInstructions.map((inst) => ({
      ...inst,
      key: `${inst.phase}:${inst.component}`,
      title: formatTitle(inst.phase, inst.component),
      description: `${inst.phase} phase - ${inst.component} component`,
    }))

    // Get version counts per phase/component for UI
    const allInstructions = await prisma.aIInstruction.groupBy({
      by: ['phase', 'component'],
      _count: { version: true },
      _max: { version: true },
    })

    // Create a map of version counts
    const versionCounts: Record<string, { count: number; latestVersion: number }> = {}
    for (const item of allInstructions) {
      const key = `${item.phase}:${item.component}`
      versionCounts[key] = {
        count: item._count.version,
        latestVersion: item._max.version || 0,
      }
    }

    // Check if user can edit
    const canEdit = hasPlatformPermission(user.role as any, user.status as any, 'EDIT_AI_INSTRUCTIONS')

    return NextResponse.json({
      success: true,
      data: {
        instructions: transformedInstructions,
        versionCounts,
        phases: AI_INSTRUCTION_PHASES,
        phaseComponents: PHASE_COMPONENTS,
        canEdit,
      },
    })
  } catch (error) {
    console.error('Failed to fetch AI instructions:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch AI instructions' }, { status: 500 })
  }
}

/**
 * POST /api/ai-instructions
 * Seed AI instructions from hardcoded files (initial migration)
 * Super User only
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
      return NextResponse.json({ success: false, error: 'Only Super Users can seed AI instructions' }, { status: 403 })
    }

    const body = await request.json()
    const { action } = body

    if (action === 'seed') {
      // Import all instruction files
      const { FOUNDATION_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/foundation')
      const { SWOT_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/swot')
      const { CORPORATE_STRATEGY_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/corporate')
      const { COMPETITIVE_STRATEGY_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/competitive')
      const { DIRECTIONAL_STRATEGY_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/directional')
      const {
        CORE_CAPABILITIES_INSTRUCTIONS,
        INTERNAL_PILLARS_INSTRUCTIONS,
        CROSS_CUTTING_ENABLERS_INSTRUCTIONS,
        UNIFIED_CATEGORIES,
        UNIFIED_INPUT_SOURCES,
        UNIFIED_STRUCTURE,
        CAPABILITIES_COMPARISON,
      } = await import('@/lib/ai/prompts/instructions/capabilities')
      const { TACTICAL_PLANS_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/tactical')
      const { OBJECTIVES_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/objectives')
      const { FUNCTIONAL_OBJECTIVES_INSTRUCTIONS } = await import('@/lib/ai/prompts/instructions/functional-objectives')
      const {
        COMPETITIVE_RECOMMEND_INSTRUCTIONS,
        COMPETITIVE_VALUE_PROP_INSTRUCTIONS,
        PILLAR_GENERATION_INSTRUCTIONS,
        YEAR_ALLOCATION_INSTRUCTIONS,
        TACTICS_GENERATION_INSTRUCTIONS,
        PILLAR_COHERENCE_INSTRUCTIONS,
      } = await import('@/lib/ai/prompts/instructions/pillars')

      // Map phase/component to content
      const instructionMap: Array<{ phase: string; component: string; content: any }> = [
        // Foundation
        { phase: 'foundation', component: 'general', content: FOUNDATION_INSTRUCTIONS.general },
        { phase: 'foundation', component: 'phase', content: FOUNDATION_INSTRUCTIONS.phase },
        { phase: 'foundation', component: 'whoWeAre', content: FOUNDATION_INSTRUCTIONS.components.whoWeAre },
        { phase: 'foundation', component: 'purpose', content: FOUNDATION_INSTRUCTIONS.components.purpose },
        { phase: 'foundation', component: 'winningAspiration', content: FOUNDATION_INSTRUCTIONS.components.winningAspiration },
        { phase: 'foundation', component: 'northStar', content: FOUNDATION_INSTRUCTIONS.components.northStar },
        { phase: 'foundation', component: 'coreValues', content: FOUNDATION_INSTRUCTIONS.components.coreValues },

        // SWOT
        { phase: 'swot', component: 'general', content: SWOT_INSTRUCTIONS.general },
        { phase: 'swot', component: 'phase', content: SWOT_INSTRUCTIONS.phase },
        { phase: 'swot', component: 'strengths', content: SWOT_INSTRUCTIONS.components.strengths },
        { phase: 'swot', component: 'weaknesses', content: SWOT_INSTRUCTIONS.components.weaknesses },
        { phase: 'swot', component: 'opportunities', content: SWOT_INSTRUCTIONS.components.opportunities },
        { phase: 'swot', component: 'threats', content: SWOT_INSTRUCTIONS.components.threats },
        { phase: 'swot', component: 'departmentSwot', content: SWOT_INSTRUCTIONS.components.departmentSwot },

        // Corporate
        { phase: 'corporate', component: 'general', content: CORPORATE_STRATEGY_INSTRUCTIONS.general },
        { phase: 'corporate', component: 'phase', content: CORPORATE_STRATEGY_INSTRUCTIONS.phase },
        { phase: 'corporate', component: 'scoringCriteria', content: CORPORATE_STRATEGY_INSTRUCTIONS.scoringCriteria },
        { phase: 'corporate', component: 'ieMatrix', content: CORPORATE_STRATEGY_INSTRUCTIONS.ieMatrix },

        // Competitive
        { phase: 'competitive', component: 'general', content: COMPETITIVE_STRATEGY_INSTRUCTIONS.general },
        { phase: 'competitive', component: 'phase', content: COMPETITIVE_STRATEGY_INSTRUCTIONS.phase },
        { phase: 'competitive', component: 'valueDisciplines', content: COMPETITIVE_STRATEGY_INSTRUCTIONS.valueDisciplines },
        { phase: 'competitive', component: 'assessment', content: COMPETITIVE_STRATEGY_INSTRUCTIONS.assessment },
        { phase: 'competitive', component: 'valuePropositionGuidelines', content: COMPETITIVE_STRATEGY_INSTRUCTIONS.valuePropositionGuidelines },

        // Directional
        { phase: 'directional', component: 'general', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.general },
        { phase: 'directional', component: 'phase', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.phase },
        { phase: 'directional', component: 'strategicDirections', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.strategicDirections },
        { phase: 'directional', component: 'scoringFramework', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.scoringFramework },
        { phase: 'directional', component: 'directionThemes', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.directionThemes },
        { phase: 'directional', component: 'yearDistribution', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.yearDistribution },
        { phase: 'directional', component: 'year1Targets', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.year1Targets },
        { phase: 'directional', component: 'hinderingFactors', content: DIRECTIONAL_STRATEGY_INSTRUCTIONS.hinderingFactors },

        // Capabilities (3 options + shared)
        { phase: 'capabilities', component: 'coreCapabilities', content: CORE_CAPABILITIES_INSTRUCTIONS },
        { phase: 'capabilities', component: 'internalPillars', content: INTERNAL_PILLARS_INSTRUCTIONS },
        { phase: 'capabilities', component: 'crossCuttingEnablers', content: CROSS_CUTTING_ENABLERS_INSTRUCTIONS },
        { phase: 'capabilities', component: 'unifiedCategories', content: UNIFIED_CATEGORIES },
        { phase: 'capabilities', component: 'unifiedInputSources', content: UNIFIED_INPUT_SOURCES },
        { phase: 'capabilities', component: 'unifiedStructure', content: UNIFIED_STRUCTURE },
        { phase: 'capabilities', component: 'comparison', content: CAPABILITIES_COMPARISON },

        // Pillars (Strategic Pillars - Guided Mode)
        { phase: 'pillars', component: 'competitiveRecommend', content: COMPETITIVE_RECOMMEND_INSTRUCTIONS },
        { phase: 'pillars', component: 'competitiveValueProp', content: COMPETITIVE_VALUE_PROP_INSTRUCTIONS },
        { phase: 'pillars', component: 'pillarGeneration', content: PILLAR_GENERATION_INSTRUCTIONS },
        { phase: 'pillars', component: 'yearAllocation', content: YEAR_ALLOCATION_INSTRUCTIONS },
        { phase: 'pillars', component: 'tacticsGeneration', content: TACTICS_GENERATION_INSTRUCTIONS },
        { phase: 'pillars', component: 'coherenceCheck', content: PILLAR_COHERENCE_INSTRUCTIONS },

        // Tactical
        { phase: 'tactical', component: 'general', content: TACTICAL_PLANS_INSTRUCTIONS.general },
        { phase: 'tactical', component: 'phase', content: TACTICAL_PLANS_INSTRUCTIONS.phase },
        { phase: 'tactical', component: 'planFramework', content: TACTICAL_PLANS_INSTRUCTIONS.planFramework },
        { phase: 'tactical', component: 'tacticGeneration', content: TACTICAL_PLANS_INSTRUCTIONS.tacticGeneration },
        { phase: 'tactical', component: 'quarterlyGuidelines', content: TACTICAL_PLANS_INSTRUCTIONS.quarterlyGuidelines },
        { phase: 'tactical', component: 'requirementsGeneration', content: TACTICAL_PLANS_INSTRUCTIONS.requirementsGeneration },

        // Objectives
        { phase: 'objectives', component: 'general', content: OBJECTIVES_INSTRUCTIONS.general },
        { phase: 'objectives', component: 'phase', content: OBJECTIVES_INSTRUCTIONS.phase },
        { phase: 'objectives', component: 'smartFormat', content: OBJECTIVES_INSTRUCTIONS.formats.smart },
        { phase: 'objectives', component: 'bscFormat', content: OBJECTIVES_INSTRUCTIONS.formats.bsc },
        { phase: 'objectives', component: 'okrFormat', content: OBJECTIVES_INSTRUCTIONS.formats.okr },
        { phase: 'objectives', component: 'dataConsolidation', content: OBJECTIVES_INSTRUCTIONS.dataConsolidation },

        // Functional Objectives
        { phase: 'functional', component: 'general', content: FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.general },
        { phase: 'functional', component: 'objectivesSources', content: FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.objectivesSources },
        { phase: 'functional', component: 'initiativesSources', content: FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.initiativesSources },
        { phase: 'functional', component: 'formatGuidelines', content: FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.formatGuidelines },
        { phase: 'functional', component: 'initiativeStructure', content: FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.initiativeStructure },
      ]

      const results: Array<{ phase: string; component: string; status: string }> = []

      for (const item of instructionMap) {
        // Check if already exists
        const existing = await prisma.aIInstruction.findFirst({
          where: {
            phase: item.phase,
            component: item.component,
          },
        })

        if (existing) {
          results.push({ phase: item.phase, component: item.component, status: 'exists' })
          continue
        }

        // Create version 1 as active (synced with hardcoded file)
        await prisma.aIInstruction.create({
          data: {
            phase: item.phase,
            component: item.component,
            content: item.content,
            version: 1,
            isActive: true,
            changeNote: 'Initial migration from hardcoded instructions',
            createdBy: session.user.id,
          },
        })

        results.push({ phase: item.phase, component: item.component, status: 'created' })
      }

      return NextResponse.json({
        success: true,
        data: { results },
        message: `AI instructions seeded: ${results.filter((r) => r.status === 'created').length} created, ${results.filter((r) => r.status === 'exists').length} already existed`,
      })
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Failed to seed AI instructions:', error)
    return NextResponse.json({ success: false, error: 'Failed to seed AI instructions' }, { status: 500 })
  }
}
