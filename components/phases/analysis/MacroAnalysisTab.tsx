'use client'

import { useState } from 'react'
import { SwotVersionHistory } from './SwotVersionHistory'

interface MacroFactor {
  title: string
  description: string
  trend: 'increasing' | 'stable' | 'decreasing'
  timeframe?: string
  evidence?: string
}

interface OverallAssessment {
  opportunities: string[]
  threats: string[]
}

interface MacroAnalysisIteration {
  id: string
  version: number
  demographic: MacroFactor[]
  economic: MacroFactor[]
  social: MacroFactor[]
  technological: MacroFactor[]
  environmental: MacroFactor[]
  political: MacroFactor[]
  conversationHistory: { role: 'assistant' | 'user'; content: string; timestamp: string }[]
  overallAssessment?: string
  createdAt: string
}

interface MacroAnalysisTabProps {
  projectId: string
  iterations: MacroAnalysisIteration[]
  selectedIndex: number
  onSelectVersion: (index: number) => void
  onRefresh: () => void
  onStartAnalysis?: () => void
}

type CategoryId = 'demographic' | 'economic' | 'social' | 'technological' | 'environmental' | 'political'

// SVG icon paths for each category (flat design, stroke-based)
const CategoryIcons: Record<CategoryId, (color: string) => React.ReactNode> = {
  demographic: (color) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  economic: (color) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  social: (color) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  technological: (color) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
    </svg>
  ),
  environmental: (color) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <path d="M12 22c4-4 8-7.5 8-12a8 8 0 1 0-16 0c0 4.5 4 8 8 12z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  political: (color) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9h1"/><path d="M9 13h1"/><path d="M9 17h1"/>
    </svg>
  ),
}

// Each category has a distinct color palette
const DESTEP_CATEGORIES: {
  id: CategoryId
  name: string
  description: string
  sub: string
  activeIconColor: string
  activeIconBg: string
  activeBorder: string
  activeBg: string
  activeShadow: string
  panelHeaderBg: string
}[] = [
  {
    id: 'demographic',
    name: 'Demographic',
    description: 'Population & education',
    sub: 'Population, education, and workforce trends',
    activeIconColor: '#2563eb',
    activeIconBg: 'bg-blue-100',
    activeBorder: 'border-blue-500',
    activeBg: 'bg-blue-50/50',
    activeShadow: 'shadow-[0_3px_14px_rgba(59,130,246,0.12)]',
    panelHeaderBg: 'bg-blue-50',
  },
  {
    id: 'economic',
    name: 'Economic',
    description: 'Growth & spending',
    sub: 'Growth, spending, and market dynamics',
    activeIconColor: '#d97706',
    activeIconBg: 'bg-amber-100',
    activeBorder: 'border-amber-500',
    activeBg: 'bg-amber-50/50',
    activeShadow: 'shadow-[0_3px_14px_rgba(245,158,11,0.12)]',
    panelHeaderBg: 'bg-amber-50',
  },
  {
    id: 'social',
    name: 'Social',
    description: 'Culture & lifestyle',
    sub: 'Culture, lifestyle, and social values',
    activeIconColor: '#7c3aed',
    activeIconBg: 'bg-violet-100',
    activeBorder: 'border-violet-500',
    activeBg: 'bg-violet-50/50',
    activeShadow: 'shadow-[0_3px_14px_rgba(139,92,246,0.12)]',
    panelHeaderBg: 'bg-violet-50',
  },
  {
    id: 'technological',
    name: 'Technological',
    description: 'Innovation & digital',
    sub: 'Innovation, automation, and digital transformation',
    activeIconColor: '#ea580c',
    activeIconBg: 'bg-orange-100',
    activeBorder: 'border-orange-500',
    activeBg: 'bg-orange-50/50',
    activeShadow: 'shadow-[0_3px_14px_rgba(249,115,22,0.12)]',
    panelHeaderBg: 'bg-orange-50',
  },
  {
    id: 'environmental',
    name: 'Environmental',
    description: 'Climate & sustainability',
    sub: 'Climate, sustainability, and natural resources',
    activeIconColor: '#0d9488',
    activeIconBg: 'bg-teal-100',
    activeBorder: 'border-teal-500',
    activeBg: 'bg-teal-50/50',
    activeShadow: 'shadow-[0_3px_14px_rgba(20,184,166,0.12)]',
    panelHeaderBg: 'bg-teal-50',
  },
  {
    id: 'political',
    name: 'Political',
    description: 'Policy & regulation',
    sub: 'Policy, regulation, and governance',
    activeIconColor: '#e11d48',
    activeIconBg: 'bg-rose-100',
    activeBorder: 'border-rose-500',
    activeBg: 'bg-rose-50/50',
    activeShadow: 'shadow-[0_3px_14px_rgba(244,63,94,0.12)]',
    panelHeaderBg: 'bg-rose-50',
  },
]

export function MacroAnalysisTab({
  projectId,
  iterations,
  selectedIndex,
  onSelectVersion,
  onRefresh,
  onStartAnalysis,
}: MacroAnalysisTabProps) {
  const selectedIteration = iterations[selectedIndex]
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('demographic')

  const getTrendBadgeClass = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'bg-emerald-100 text-emerald-700'
      case 'decreasing':
        return 'bg-rose-100 text-rose-700'
      case 'stable':
        return 'bg-slate-100 text-slate-600'
      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  const getTrendLabel = (trend: string) => {
    switch (trend) {
      case 'increasing': return 'Increasing'
      case 'decreasing': return 'Decreasing'
      case 'stable': return 'Stable'
      default: return trend
    }
  }

  const getTrendArrowClass = (trend: string) => {
    switch (trend) {
      case 'increasing': return 'bg-emerald-100 text-emerald-700'
      case 'decreasing': return 'bg-rose-100 text-rose-700'
      case 'stable': return 'bg-slate-100 text-slate-500'
      default: return 'bg-slate-100 text-slate-500'
    }
  }

  const getTrendArrow = (trend: string) => {
    switch (trend) {
      case 'increasing': return '↑'
      case 'decreasing': return '↓'
      case 'stable': return '→'
      default: return '•'
    }
  }

  // Normalize factor data to handle potential field name variations from AI
  const normalizeMacroFactor = (raw: any): MacroFactor => ({
    title: raw.title || raw.name || raw.factor_name || raw.factorName || 'Untitled Factor',
    description: raw.description || raw.analysis || raw.detail || raw.details || raw.summary || '',
    trend: raw.trend || raw.direction || raw.trendDirection || 'stable',
    timeframe: raw.timeframe || raw.time_frame || raw.timeline || raw.period || '',
    evidence: raw.evidence || raw.reasoning || raw.justification || '',
  })

  // Parse overallAssessment — handles both legacy string and new structured format
  const parseAssessment = (raw?: string): OverallAssessment | null => {
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw)
      if (parsed.opportunities && parsed.threats) return parsed as OverallAssessment
    } catch {
      // Legacy plain-text format
    }
    return { opportunities: [raw], threats: [] }
  }

  const getFactorsForCategory = (catId: CategoryId): MacroFactor[] => {
    if (!selectedIteration) return []
    const raw = (selectedIteration as any)[catId] || []
    return raw.map(normalizeMacroFactor)
  }

  const activeCat = DESTEP_CATEGORIES.find(c => c.id === selectedCategory)!
  const activeFactors = getFactorsForCategory(selectedCategory)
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

      {/* Main Content */}
      {selectedIteration ? (
        <>
          {/* Stacked category list + detail panel */}
          <div className="flex gap-5 items-start">
            {/* LEFT: Category list */}
            <div className="w-[280px] flex-shrink-0 flex flex-col gap-1.5">
              {DESTEP_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id
                const factors = getFactorsForCategory(cat.id)
                const IconFn = CategoryIcons[cat.id]

                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`
                      w-full flex items-center gap-3 px-3.5 py-3 rounded-[14px] border text-left
                      transition-all duration-200 cursor-pointer
                      ${isActive
                        ? `${cat.activeBorder} ${cat.activeBg} ${cat.activeShadow}`
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                      }
                      hover:scale-[1.02]
                    `}
                  >
                    {/* Icon */}
                    <div
                      className={`w-9 h-9 rounded-[10px] flex items-center justify-center flex-shrink-0 transition-colors duration-200 ${
                        isActive ? cat.activeIconBg : 'bg-slate-100'
                      }`}
                    >
                      {IconFn(isActive ? cat.activeIconColor : '#94a3b8')}
                    </div>

                    {/* Name + count */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900">{cat.name}</div>
                      <div className="text-[10px] text-slate-400">{factors.length} factors</div>
                    </div>

                    {/* Trend arrows */}
                    <div className="flex gap-0.5 flex-shrink-0">
                      {factors.map((f, i) => (
                        <span
                          key={i}
                          className={`w-[18px] h-[18px] rounded text-[10px] font-bold flex items-center justify-center ${getTrendArrowClass(f.trend)}`}
                        >
                          {getTrendArrow(f.trend)}
                        </span>
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* RIGHT: Detail panel */}
            <div className="flex-1 min-w-0">
              <div
                className="border rounded-2xl bg-white overflow-hidden transition-colors duration-300"
                style={{ borderColor: activeCat.activeIconColor + '40' }}
              >
                {/* Panel header */}
                <div className={`px-5 py-4 ${activeCat.panelHeaderBg} border-b border-slate-100 flex items-center gap-3`}>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeCat.activeIconBg}`}
                  >
                    {CategoryIcons[selectedCategory](activeCat.activeIconColor)}
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold text-slate-900">{activeCat.name}</h3>
                    <p className="text-[11px] text-slate-400">{activeCat.sub}</p>
                  </div>
                </div>

                {/* Factor cards */}
                <div>
                  {activeFactors.length > 0 ? (
                    activeFactors.map((factor, idx) => (
                      <div
                        key={idx}
                        className="px-5 py-3.5 border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <h4 className="text-[13px] font-semibold text-slate-900 flex-1">{factor.title}</h4>
                          <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${getTrendBadgeClass(factor.trend)}`}>
                            {factor.trend === 'increasing' && (
                              <svg viewBox="0 0 10 10" className="w-2.5 h-2.5"><path d="M5 1L9 6H1z" fill="currentColor"/></svg>
                            )}
                            {factor.trend === 'decreasing' && (
                              <svg viewBox="0 0 10 10" className="w-2.5 h-2.5"><path d="M5 9L1 4h8z" fill="currentColor"/></svg>
                            )}
                            {factor.trend === 'stable' && (
                              <svg viewBox="0 0 10 10" className="w-2.5 h-2.5"><rect x="1" y="4" width="8" height="2" fill="currentColor" rx="1"/></svg>
                            )}
                            {getTrendLabel(factor.trend)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">{factor.description}</p>
                        {(factor.timeframe || factor.evidence) && (
                          <p className="text-[10px] text-slate-400 mt-1.5 italic">
                            {factor.timeframe && `Timeframe: ${factor.timeframe}`}
                            {factor.timeframe && factor.evidence && ' | '}
                            {factor.evidence && `Evidence: ${factor.evidence}`}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="px-5 py-8 text-center">
                      <p className="text-sm text-slate-400">No factors identified yet</p>
                    </div>
                  )}
                </div>

                {/* Hint */}
                <div className="text-center py-2.5 text-[10px] text-slate-400 border-t border-slate-100">
                  Click any category on the left to view its factors
                </div>
              </div>
            </div>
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
            {CategoryIcons.demographic('#94a3b8')}
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No Analysis Yet</h3>
          <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
            Start a conversational analysis to identify macro environmental factors affecting your business using the DESTEP framework.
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
