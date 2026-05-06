'use client'

import { SwotVersionHistory } from './SwotVersionHistory'

interface MicroFactor {
  title: string
  description: string
  impactLevel: 'high' | 'medium' | 'low'
  evidence?: string
}

interface OverallAssessment {
  opportunities: string[]
  threats: string[]
}

interface MicroAnalysisIteration {
  id: string
  version: number
  competitiveRivalry: MicroFactor[]
  threatOfNewEntrants: MicroFactor[]
  threatOfSubstitutes: MicroFactor[]
  supplierPower: MicroFactor[]
  buyerPower: MicroFactor[]
  conversationHistory: { role: 'assistant' | 'user'; content: string; timestamp: string }[]
  overallAssessment?: string
  createdAt: string
}

interface MicroAnalysisTabProps {
  projectId: string
  iterations: MicroAnalysisIteration[]
  selectedIndex: number
  onSelectVersion: (index: number) => void
  onRefresh: () => void
  onStartAnalysis?: () => void
}

// SVG Icons for each force
const ForceIcons = {
  supplierPower: (color: string) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
      <line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  ),
  competitiveRivalry: (color: string) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[20px] h-[20px]">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  buyerPower: (color: string) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
    </svg>
  ),
  threatOfNewEntrants: (color: string) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
      <polyline points="10 17 15 12 10 7"/>
      <line x1="15" y1="12" x2="3" y2="12"/>
    </svg>
  ),
  threatOfSubstitutes: (color: string) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <polyline points="17 1 21 5 17 9"/>
      <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
      <polyline points="7 23 3 19 7 15"/>
      <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
    </svg>
  ),
}

const PORTER_FORCES = {
  supplierPower: {
    id: 'supplierPower' as const,
    name: 'Supplier Power',
    description: 'Bargaining leverage',
    iconColor: '#059669',
    iconBg: 'bg-emerald-100',
    headerBg: 'bg-emerald-50',
    borderColor: 'border-emerald-100',
    barColor: 'bg-emerald-400',
  },
  competitiveRivalry: {
    id: 'competitiveRivalry' as const,
    name: 'Competitive Rivalry',
    description: 'Core competitive dynamic in your market',
    iconColor: '#e11d48',
    iconBg: 'bg-rose-100',
    headerBg: 'bg-rose-50',
    borderColor: 'border-rose-200',
    barColor: 'bg-gradient-to-r from-amber-400 to-rose-400',
  },
  buyerPower: {
    id: 'buyerPower' as const,
    name: 'Buyer Power',
    description: 'Customer leverage',
    iconColor: '#2563eb',
    iconBg: 'bg-blue-100',
    headerBg: 'bg-blue-50',
    borderColor: 'border-blue-100',
    barColor: 'bg-blue-400',
  },
  threatOfNewEntrants: {
    id: 'threatOfNewEntrants' as const,
    name: 'Threat of New Entrants',
    description: 'Barriers to entry',
    iconColor: '#d97706',
    iconBg: 'bg-amber-100',
    headerBg: 'bg-amber-50',
    borderColor: 'border-amber-100',
    barColor: 'bg-amber-400',
  },
  threatOfSubstitutes: {
    id: 'threatOfSubstitutes' as const,
    name: 'Threat of Substitutes',
    description: 'Alternative products',
    iconColor: '#6366f1',
    iconBg: 'bg-indigo-100',
    headerBg: 'bg-indigo-50',
    borderColor: 'border-indigo-100',
    barColor: 'bg-indigo-400',
  },
}

// Top row order: Supplier | Rivalry | Buyer
const TOP_ROW_FORCES = ['supplierPower', 'competitiveRivalry', 'buyerPower'] as const
// Bottom row order: New Entrants | Substitutes
const BOTTOM_ROW_FORCES = ['threatOfNewEntrants', 'threatOfSubstitutes'] as const

export function MicroAnalysisTab({
  projectId,
  iterations,
  selectedIndex,
  onSelectVersion,
  onRefresh,
  onStartAnalysis,
}: MicroAnalysisTabProps) {
  const selectedIteration = iterations[selectedIndex]

  const getImpactColor = (level: string) => {
    switch (level) {
      case 'high':
        return 'bg-rose-100 text-rose-700'
      case 'medium':
        return 'bg-amber-100 text-amber-700'
      case 'low':
        return 'bg-emerald-100 text-emerald-700'
      default:
        return 'bg-slate-100 text-slate-700'
    }
  }

  const getIntensityPercent = (factors: MicroFactor[]) => {
    if (!factors || factors.length === 0) return 0
    const scores = { high: 3, medium: 2, low: 1 }
    const total = factors.reduce((sum, f) => sum + (scores[f.impactLevel] || 1), 0)
    return Math.round((total / (factors.length * 3)) * 100)
  }

  const getIntensityLabel = (percent: number) => {
    if (percent >= 75) return 'High'
    if (percent >= 45) return 'Moderate'
    return 'Low'
  }

  // Normalize factor data to handle potential field name variations from AI
  const normalizeMicroFactor = (raw: any): MicroFactor => ({
    title: raw.title || raw.name || raw.factor_name || raw.factorName || 'Untitled Factor',
    description: raw.description || raw.analysis || raw.detail || raw.details || raw.summary || '',
    impactLevel: raw.impactLevel || raw.impact_level || raw.impact || raw.level || 'medium',
    evidence: raw.evidence || raw.reasoning || raw.justification || '',
  })

  // Parse overallAssessment — handles both legacy string and new structured format
  const parseAssessment = (raw?: string): OverallAssessment | null => {
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw)
      if (parsed.opportunities && parsed.threats) return parsed as OverallAssessment
    } catch {
      // Legacy plain-text format — split into a single opportunity/threat
    }
    return { opportunities: [raw], threats: [] }
  }

  const ForceCard = ({
    forceKey,
    factors,
    isCenter,
  }: {
    forceKey: keyof typeof PORTER_FORCES
    factors: any[]
    isCenter?: boolean
  }) => {
    const force = PORTER_FORCES[forceKey]
    const normalizedFactors = factors?.map(normalizeMicroFactor) || []
    const intensity = getIntensityPercent(normalizedFactors)
    const intensityLabel = getIntensityLabel(intensity)
    const IconComponent = ForceIcons[forceKey]

    return (
      <div
        className={`bg-white rounded-2xl overflow-hidden transition-shadow hover:shadow-lg ${
          isCenter
            ? 'border-2 border-rose-200 shadow-[0_4px_20px_rgba(244,63,94,0.08)]'
            : 'border border-slate-200'
        }`}
      >
        {/* Header */}
        <div className={`px-4 py-3.5 ${force.headerBg} border-b ${force.borderColor}`}>
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-[10px] ${force.iconBg} flex items-center justify-center flex-shrink-0`}>
              {IconComponent(force.iconColor)}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className={`font-bold text-slate-900 ${isCenter ? 'text-[15px]' : 'text-sm'}`}>{force.name}</h3>
              <p className="text-[10px] text-slate-500">{force.description}</p>
            </div>
            <span className="px-2.5 py-0.5 bg-white/70 rounded-full text-[10px] font-semibold text-slate-500 flex-shrink-0">
              {normalizedFactors.length} factors
            </span>
          </div>
        </div>

        {/* Intensity bar */}
        <div className="px-4 pt-2.5">
          <div className="h-[5px] rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full ${force.barColor}`}
              style={{ width: `${intensity}%` }}
            />
          </div>
          <p className="text-[9px] font-bold uppercase tracking-wider mt-1" style={{ color: force.iconColor }}>
            {intensityLabel}
          </p>
        </div>

        {/* Factors */}
        <div className="p-3 space-y-1.5">
          {normalizedFactors.length > 0 ? (
            normalizedFactors.map((factor, idx) => (
              <div key={idx} className="border border-slate-100 rounded-[10px] p-2.5 bg-[#fafbfc]">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold text-slate-900 text-xs">{factor.title}</h4>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide flex-shrink-0 ${getImpactColor(factor.impactLevel)}`}>
                    {factor.impactLevel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{factor.description}</p>
                {factor.evidence && (
                  <p className="text-[10px] text-slate-400 mt-1.5 italic">{factor.evidence}</p>
                )}
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 text-center py-4">No factors identified yet</p>
          )}
        </div>
      </div>
    )
  }

  const assessment = selectedIteration ? parseAssessment(selectedIteration.overallAssessment) : null

  return (
    <div className="space-y-6">
      {/* Header with Version Selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {iterations.length > 0 ? (
            <SwotVersionHistory
              versions={iterations.map(iter => ({
                id: iter.id,
                version: iter.version,
                createdAt: iter.createdAt,
              }))}
              selectedIndex={selectedIndex}
              onSelect={onSelectVersion}
              type="general"
              isCompact={iterations.length <= 3}
            />
          ) : (
            <p className="text-sm text-slate-500">No analysis yet</p>
          )}
        </div>

        {onStartAnalysis && (
          <button
            onClick={onStartAnalysis}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {iterations.length > 0 ? 'Regenerate' : 'Start Analysis'}
          </button>
        )}
      </div>

      {/* Forces Layout */}
      {selectedIteration ? (
        <>
          {/* Top Row: Supplier | Rivalry | Buyer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4" style={{ gridTemplateColumns: '1fr 1.4fr 1fr' }}>
            {TOP_ROW_FORCES.map((forceKey) => (
              <ForceCard
                key={forceKey}
                forceKey={forceKey}
                factors={(selectedIteration as any)[forceKey] || []}
                isCenter={forceKey === 'competitiveRivalry'}
              />
            ))}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">External Pressures</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Bottom Row: New Entrants | Substitutes (centered) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[720px] mx-auto">
            {BOTTOM_ROW_FORCES.map((forceKey) => (
              <ForceCard
                key={forceKey}
                forceKey={forceKey}
                factors={(selectedIteration as any)[forceKey] || []}
              />
            ))}
          </div>

          {/* Opportunities & Threats */}
          {assessment && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Opportunities */}
              <div className="rounded-2xl p-5 bg-emerald-50 border border-emerald-200">
                <h3 className="text-sm font-bold text-emerald-800 flex items-center gap-2 mb-3">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                  Opportunities
                </h3>
                <ul className="space-y-0">
                  {assessment.opportunities.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-emerald-900 py-1.5 border-b border-emerald-100 last:border-b-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 flex-shrink-0 mt-1.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Threats */}
              <div className="rounded-2xl p-5 bg-rose-50 border border-rose-200">
                <h3 className="text-sm font-bold text-rose-800 flex items-center gap-2 mb-3">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                  Threats
                </h3>
                <ul className="space-y-0">
                  {assessment.threats.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-rose-900 py-1.5 border-b border-rose-100 last:border-b-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-600 flex-shrink-0 mt-1.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
            {ForceIcons.competitiveRivalry('#94a3b8')}
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No Analysis Yet</h3>
          <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
            Start a conversational analysis to identify the competitive forces affecting your business using Porter&apos;s 5 Forces framework.
          </p>
          {onStartAnalysis && (
            <button
              onClick={onStartAnalysis}
              className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium"
            >
              Start with Copilot
            </button>
          )}
        </div>
      )}
    </div>
  )
}
