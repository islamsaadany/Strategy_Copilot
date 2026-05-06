import Link from 'next/link'
import { auth } from '@/lib/auth/auth'
import { isSuperUser } from '@/lib/auth/permissions'
// StickyLogo removed - main Header already has the logo for super users

const phases = [
  {
    id: 'foundation',
    number: '01',
    title: 'Strategic Foundation',
    subtitle: 'Define Your Identity',
    description: 'Establish the core identity elements that guide all strategic decisions: who you are, why you exist, and what success looks like.',
    components: ['Who We Are', 'Purpose', 'Winning Aspiration', 'North Star', 'Core Values'],
    color: 'indigo',
    icon: '🏛️',
  },
  {
    id: 'analysis',
    number: '02',
    title: 'Situational Analysis',
    subtitle: 'Understand Your Position',
    description: 'Analyze internal strengths and weaknesses alongside external opportunities and threats to understand your strategic position.',
    components: ['General SWOT', 'Department SWOT', 'Document Analysis'],
    color: 'emerald',
    icon: '🔍',
  },
  {
    id: 'corporate-strategy',
    number: '03',
    title: 'Portfolio Strategy',
    subtitle: 'Determine Strategic Posture',
    description: 'Use the IE Matrix to determine whether to grow, hold, or harvest based on your internal and external factor evaluations.',
    components: ['IFE Scoring', 'EFE Scoring', 'IE Matrix', 'Strategic Mindset'],
    color: 'blue',
    icon: '🎯',
  },
  {
    id: 'competitive-strategy',
    number: '04',
    title: 'Competitive Strategy',
    subtitle: 'Choose Your Discipline',
    description: 'Select your value discipline - operational excellence, customer intimacy, or product leadership - based on market demands and capabilities.',
    components: ['Value Disciplines', 'External Assessment', 'Internal Assessment', 'Gap Analysis', 'Value Proposition'],
    color: 'purple',
    icon: '⚔️',
  },
  {
    id: 'directional-strategy',
    number: '05',
    title: 'Directional Strategy',
    subtitle: 'Chart Your Course',
    description: 'Identify, evaluate, and prioritize strategic directions, then map them across a multi-year horizon.',
    components: ['Direction Identification', 'Case Building', 'Scoring & Prioritization', 'Year Mapping'],
    color: 'amber',
    icon: '🧭',
  },
  {
    id: 'capabilities',
    number: '06',
    title: 'Core Capabilities',
    subtitle: 'Build Internal Strength',
    description: 'Identify company-wide capabilities needed to execute your strategy and address organizational gaps.',
    components: ['Capability Identification', 'Measures & Tactics', 'Ownership Assignment'],
    color: 'rose',
    icon: '💪',
  },
  {
    id: 'plans',
    number: '07',
    title: 'Plans & Objectives',
    subtitle: 'Execute with Precision',
    description: 'Translate strategy into actionable plans with clear objectives, metrics, and ownership.',
    components: ['Corporate Objectives', 'Tactical Plans', 'KPIs & Metrics'],
    color: 'teal',
    icon: '📋',
  },
]

const colorClasses: Record<string, { bg: string; border: string; text: string; hover: string; light: string }> = {
  indigo: { bg: 'bg-indigo-600', border: 'border-indigo-200', text: 'text-indigo-600', hover: 'hover:border-indigo-400', light: 'bg-indigo-50' },
  emerald: { bg: 'bg-emerald-600', border: 'border-emerald-200', text: 'text-emerald-600', hover: 'hover:border-emerald-400', light: 'bg-emerald-50' },
  blue: { bg: 'bg-blue-600', border: 'border-blue-200', text: 'text-blue-600', hover: 'hover:border-blue-400', light: 'bg-blue-50' },
  purple: { bg: 'bg-purple-600', border: 'border-purple-200', text: 'text-purple-600', hover: 'hover:border-purple-400', light: 'bg-purple-50' },
  amber: { bg: 'bg-amber-600', border: 'border-amber-200', text: 'text-amber-600', hover: 'hover:border-amber-400', light: 'bg-amber-50' },
  rose: { bg: 'bg-rose-600', border: 'border-rose-200', text: 'text-rose-600', hover: 'hover:border-rose-400', light: 'bg-rose-50' },
  teal: { bg: 'bg-teal-600', border: 'border-teal-200', text: 'text-teal-600', hover: 'hover:border-teal-400', light: 'bg-teal-50' },
}

export default async function KnowledgeHubPage() {
  const session = await auth()
  const isSuper = session?.user && isSuperUser(session.user.role as any)

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:px-12">
          <div className="flex items-center gap-4 mb-4">
            <Link
              href="/"
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <span className="text-slate-300">|</span>
            <span className="text-sm font-medium text-slate-500">Platform Resource</span>
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Knowledge Hub</h1>
          <p className="text-slate-500 mt-3 text-lg max-w-2xl">
            Your comprehensive guide to strategic planning methodology. Learn the frameworks,
            understand the logic, and access templates for each phase.
          </p>
        </div>
      </div>

      {/* Phase Panels */}
      <div className="max-w-7xl mx-auto px-6 py-12 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {phases.map((phase) => {
            const colors = colorClasses[phase.color]
            return (
              <Link
                key={phase.id}
                href={`/knowledge/${phase.id}`}
                className={`group bg-white rounded-2xl border-2 ${colors.border} ${colors.hover} p-6 transition-all hover:shadow-lg hover:-translate-y-1`}
              >
                {/* Phase Number & Icon */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-xs font-black ${colors.text} uppercase tracking-widest`}>
                    Phase {phase.number}
                  </span>
                  <span className="text-2xl">{phase.icon}</span>
                </div>

                {/* Title */}
                <h2 className="text-xl font-bold text-slate-900 mb-1 group-hover:text-slate-700">
                  {phase.title}
                </h2>
                <p className={`text-sm font-medium ${colors.text} mb-3`}>
                  {phase.subtitle}
                </p>

                {/* Description */}
                <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                  {phase.description}
                </p>

                {/* Components */}
                <div className="flex flex-wrap gap-1.5">
                  {phase.components.slice(0, 4).map((component) => (
                    <span
                      key={component}
                      className={`text-[10px] font-medium ${colors.light} ${colors.text} px-2 py-0.5 rounded-full`}
                    >
                      {component}
                    </span>
                  ))}
                  {phase.components.length > 4 && (
                    <span className="text-[10px] font-medium text-slate-400 px-2 py-0.5">
                      +{phase.components.length - 4} more
                    </span>
                  )}
                </div>

                {/* Arrow indicator */}
                <div className={`mt-4 flex items-center gap-2 text-sm font-medium ${colors.text} opacity-0 group-hover:opacity-100 transition-opacity`}>
                  <span>Explore</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </Link>
            )
          })}
        </div>

        {/* Footer Note */}
        <div className="mt-12 p-6 bg-slate-100 rounded-xl border border-slate-200">
          <h3 className="text-sm font-bold text-slate-700 mb-2">Future Enhancements Planned</h3>
          <ul className="text-sm text-slate-500 space-y-1">
            <li>• Interactive quizzes to test understanding</li>
            <li>• Video tutorials and walkthroughs</li>
            <li>• Case study deep-dives with real examples</li>
            <li>• Certification program for consultants</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
