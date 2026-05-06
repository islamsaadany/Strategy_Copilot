import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

interface ValidationWarning {
  type: 'coverage' | 'internal_external' | 'specificity' | 'recency'
  message: string
  severity: 'low' | 'medium' | 'high'
}

interface ValidationResult {
  isValid: boolean
  warnings: ValidationWarning[]
  detectedCategories: {
    strengths: boolean
    weaknesses: boolean
    opportunities: boolean
    threats: boolean
  }
  canGenerate: boolean
}

// Keywords for detecting SWOT categories in document text
const CATEGORY_KEYWORDS = {
  strengths: [
    'strength', 'advantage', 'asset', 'capability', 'expertise', 'competency',
    'strong', 'excel', 'leading', 'best-in-class', 'unique', 'superior',
    'competitive advantage', 'core competency', 'market leader'
  ],
  weaknesses: [
    'weakness', 'limitation', 'challenge', 'gap', 'deficiency', 'lack',
    'improve', 'behind', 'struggle', 'difficult', 'problem', 'issue',
    'constraint', 'bottleneck', 'underperform'
  ],
  opportunities: [
    'opportunity', 'potential', 'growth', 'trend', 'emerging', 'market',
    'expand', 'new', 'untapped', 'partnership', 'acquisition', 'innovation',
    'digital transformation', 'market expansion'
  ],
  threats: [
    'threat', 'risk', 'competitor', 'competition', 'disruption', 'regulation',
    'economic', 'decline', 'challenge', 'pressure', 'volatility', 'uncertainty',
    'market shift', 'technological change'
  ]
}

// Keywords for internal vs external detection
const INTERNAL_KEYWORDS = [
  'internal', 'operations', 'process', 'employee', 'staff', 'team',
  'culture', 'management', 'organization', 'department', 'resource'
]

const EXTERNAL_KEYWORDS = [
  'market', 'competitor', 'customer', 'industry', 'economic', 'political',
  'technology', 'regulation', 'trend', 'external', 'environment'
]

// POST - Validate documents for SWOT generation
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { projectId } = body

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

    // Get uploaded files
    const files = await prisma.uploadedFile.findMany({
      where: { projectId },
    })

    if (files.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          isValid: false,
          warnings: [{
            type: 'coverage',
            message: 'No documents uploaded. Upload documents or use guided sessions to generate SWOT.',
            severity: 'medium'
          }],
          detectedCategories: {
            strengths: false,
            weaknesses: false,
            opportunities: false,
            threats: false,
          },
          canGenerate: false,
        } as ValidationResult,
      })
    }

    // Combine all extracted text
    const combinedText = files
      .map((f) => f.extractedText || '')
      .join(' ')
      .toLowerCase()

    const warnings: ValidationWarning[] = []

    // Detect SWOT categories
    const detectedCategories = {
      strengths: CATEGORY_KEYWORDS.strengths.some((kw) => combinedText.includes(kw.toLowerCase())),
      weaknesses: CATEGORY_KEYWORDS.weaknesses.some((kw) => combinedText.includes(kw.toLowerCase())),
      opportunities: CATEGORY_KEYWORDS.opportunities.some((kw) => combinedText.includes(kw.toLowerCase())),
      threats: CATEGORY_KEYWORDS.threats.some((kw) => combinedText.includes(kw.toLowerCase())),
    }

    // Check 1: Category coverage
    const detectedCount = Object.values(detectedCategories).filter(Boolean).length
    if (detectedCount < 2) {
      const missingCategories = Object.entries(detectedCategories)
        .filter(([_, detected]) => !detected)
        .map(([cat]) => cat)

      warnings.push({
        type: 'coverage',
        message: `Your documents focus on limited areas. Consider adding information about ${missingCategories.slice(0, 2).join(' and ')}.`,
        severity: detectedCount === 0 ? 'high' : 'medium',
      })
    }

    // Check 2: Internal vs External balance
    const hasInternalContent = INTERNAL_KEYWORDS.some((kw) => combinedText.includes(kw.toLowerCase()))
    const hasExternalContent = EXTERNAL_KEYWORDS.some((kw) => combinedText.includes(kw.toLowerCase()))

    if (hasInternalContent && !hasExternalContent) {
      warnings.push({
        type: 'internal_external',
        message: 'Your documents focus mainly on internal factors. Consider adding market/external analysis for better Opportunities and Threats.',
        severity: 'medium',
      })
    } else if (!hasInternalContent && hasExternalContent) {
      warnings.push({
        type: 'internal_external',
        message: 'Your documents focus mainly on external factors. Consider adding internal analysis for better Strengths and Weaknesses.',
        severity: 'medium',
      })
    }

    // Check 3: Specificity - look for concrete data
    const hasNumbers = /\d+/.test(combinedText)
    const hasPercentages = /%/.test(combinedText)
    const hasSpecificData = hasNumbers || hasPercentages

    if (!hasSpecificData && combinedText.length > 500) {
      warnings.push({
        type: 'specificity',
        message: 'Documents seem high-level. More specific data (numbers, percentages, examples) will improve SWOT quality.',
        severity: 'low',
      })
    }

    // Check 4: Recency - look for old dates
    const currentYear = new Date().getFullYear()
    const oldYearPattern = new RegExp(`\\b(20[0-1][0-9]|202[0-3])\\b`)
    const hasOldDates = oldYearPattern.test(combinedText) && !combinedText.includes(currentYear.toString())

    if (hasOldDates) {
      warnings.push({
        type: 'recency',
        message: 'Some documents may contain outdated information. Ensure the data is still relevant for your current analysis.',
        severity: 'low',
      })
    }

    const result: ValidationResult = {
      isValid: warnings.length === 0,
      warnings,
      detectedCategories,
      canGenerate: true, // Always allow generation (soft warnings only)
    }

    return NextResponse.json({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error('Error validating documents:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to validate documents' },
      { status: 500 }
    )
  }
}
