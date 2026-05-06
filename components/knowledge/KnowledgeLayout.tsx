'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ReactNode, useState } from 'react'
import { useScrollSpy } from '@/lib/hooks/useScrollSpy'
// StickyLogo removed - main Header already has the logo for super users

interface Section {
  id: string
  label: string
  icon?: string
}

interface KnowledgeLayoutProps {
  children: ReactNode
  phase: {
    number: string
    title: string
    subtitle: string
    description: string
    color: string
    icon: string
  }
  sections?: Section[]
}

const phases = [
  { id: 'foundation', title: 'Foundation', number: '01' },
  { id: 'analysis', title: 'Analysis', number: '02' },
  { id: 'corporate-strategy', title: 'Portfolio', number: '03' },
  { id: 'competitive-strategy', title: 'Competitive', number: '04' },
  { id: 'directional-strategy', title: 'Directional', number: '05' },
  { id: 'capabilities', title: 'Capabilities', number: '06' },
  { id: 'plans', title: 'Plans', number: '07' },
]

const colorClasses: Record<string, { bg: string; border: string; text: string; light: string; gradient: string; active: string }> = {
  indigo: { bg: 'bg-indigo-600', border: 'border-indigo-200', text: 'text-indigo-600', light: 'bg-indigo-50', gradient: 'from-indigo-500 to-indigo-600', active: 'bg-indigo-100 text-indigo-700 border-indigo-500' },
  emerald: { bg: 'bg-emerald-600', border: 'border-emerald-200', text: 'text-emerald-600', light: 'bg-emerald-50', gradient: 'from-emerald-500 to-emerald-600', active: 'bg-emerald-100 text-emerald-700 border-emerald-500' },
  blue: { bg: 'bg-blue-600', border: 'border-blue-200', text: 'text-blue-600', light: 'bg-blue-50', gradient: 'from-blue-500 to-blue-600', active: 'bg-blue-100 text-blue-700 border-blue-500' },
  purple: { bg: 'bg-purple-600', border: 'border-purple-200', text: 'text-purple-600', light: 'bg-purple-50', gradient: 'from-purple-500 to-purple-600', active: 'bg-purple-100 text-purple-700 border-purple-500' },
  amber: { bg: 'bg-amber-600', border: 'border-amber-200', text: 'text-amber-600', light: 'bg-amber-50', gradient: 'from-amber-500 to-amber-600', active: 'bg-amber-100 text-amber-700 border-amber-500' },
  rose: { bg: 'bg-rose-600', border: 'border-rose-200', text: 'text-rose-600', light: 'bg-rose-50', gradient: 'from-rose-500 to-rose-600', active: 'bg-rose-100 text-rose-700 border-rose-500' },
  teal: { bg: 'bg-teal-600', border: 'border-teal-200', text: 'text-teal-600', light: 'bg-teal-50', gradient: 'from-teal-500 to-teal-600', active: 'bg-teal-100 text-teal-700 border-teal-500' },
  cyan: { bg: 'bg-cyan-600', border: 'border-cyan-200', text: 'text-cyan-600', light: 'bg-cyan-50', gradient: 'from-cyan-500 to-cyan-600', active: 'bg-cyan-100 text-cyan-700 border-cyan-500' },
  orange: { bg: 'bg-orange-600', border: 'border-orange-200', text: 'text-orange-600', light: 'bg-orange-50', gradient: 'from-orange-500 to-orange-600', active: 'bg-orange-100 text-orange-700 border-orange-500' },
}

export function KnowledgeLayout({ children, phase, sections = [] }: KnowledgeLayoutProps) {
  const pathname = usePathname()
  const colors = colorClasses[phase.color]
  const currentPhaseId = pathname.split('/').pop()
  const { activeId, scrollToSection } = useScrollSpy(sections, { offset: 140 })

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header - Compact */}
      <div className={`bg-gradient-to-r ${colors.gradient} text-white`}>
        <div className="max-w-7xl mx-auto px-6 py-4 lg:px-12">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 mb-3 text-sm text-white/70">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/knowledge" className="hover:text-white transition-colors">
              Knowledge Hub
            </Link>
            <span>/</span>
            <span className="text-white">{phase.title}</span>
          </div>

          {/* Phase Header */}
          <div className="flex items-center gap-3">
            <div className="text-3xl">{phase.icon}</div>
            <div>
              <div className="text-white/70 text-xs font-medium">Phase {phase.number}</div>
              <h1 className="text-2xl font-black tracking-tight leading-tight">{phase.title}</h1>
              <p className="text-white/80 text-sm">{phase.subtitle}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Phase Navigation */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex gap-1 overflow-x-auto py-2">
            {phases.map((p) => {
              const isActive = p.id === currentPhaseId
              return (
                <Link
                  key={p.id}
                  href={`/knowledge/${p.id}`}
                  className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? `${colors.bg} text-white`
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p.number}. {p.title}
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Content with Sidebar */}
      <div className="max-w-7xl mx-auto px-6 py-8 lg:px-12">
        <div className="flex gap-8">
          {/* Sidebar Navigation - Only show if sections provided */}
          {sections.length > 0 && (
            <aside className="hidden lg:block flex-shrink-0">
              <nav className="sticky top-24 w-44">
                <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
                  On this page
                </div>
                <ul className="space-y-0.5">
                  {sections.map((section) => {
                    const isActive = activeId === section.id
                    return (
                      <li key={section.id}>
                        <button
                          onClick={() => scrollToSection(section.id)}
                          className={`w-full text-left px-3 py-1.5 text-sm transition-all border-l-2 ${
                            isActive
                              ? `border-current ${colors.text} font-medium`
                              : 'text-slate-500 hover:text-slate-900 border-transparent'
                          }`}
                        >
                          {section.label}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </aside>
          )}

          {/* Main Content */}
          <div className={`flex-1 ${sections.length > 0 ? 'min-w-0' : ''}`}>
            {/* Phase Overview */}
            <div className={`${colors.light} rounded-xl p-6 mb-8 border ${colors.border}`}>
              <h2 className={`text-lg font-bold ${colors.text} mb-2`}>Phase Overview</h2>
              <p className="text-slate-700">{phase.description}</p>
            </div>

            {/* Main Content */}
            {children}

            {/* Footer Note */}
            <div className="mt-12 p-6 bg-slate-100 rounded-xl border border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 mb-2">Future Enhancements Planned</h3>
              <ul className="text-sm text-slate-500 space-y-1">
                <li>• Interactive exercises for this phase</li>
                <li>• Video walkthrough tutorials</li>
                <li>• Additional case studies and examples</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Updated component for sections - always open with optional ID for scroll spy
interface ComponentSectionProps {
  id?: string
  title: string
  icon?: string
  children: ReactNode
  defaultOpen?: boolean // Kept for backward compatibility, ignored
}

export function ComponentSection({ id, title, children }: ComponentSectionProps) {
  const sectionProps = id ? { id } : {}
  return (
    <section {...sectionProps} className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6 scroll-mt-28">
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      </div>
      <div className="px-6 py-6">
        {children}
      </div>
    </section>
  )
}

// Reusable component for Dos and Don'ts
interface DosAndDontsProps {
  dos: string[]
  donts: string[]
}

export function DosAndDonts({ dos, donts }: DosAndDontsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
      <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
        <h4 className="text-sm font-bold text-emerald-700 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Do
        </h4>
        <ul className="space-y-2">
          {dos.map((item, index) => (
            <li key={index} className="text-sm text-emerald-800 flex items-start gap-2">
              <span className="text-emerald-500 mt-1">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="bg-red-50 rounded-lg p-4 border border-red-200">
        <h4 className="text-sm font-bold text-red-700 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Don't
        </h4>
        <ul className="space-y-2">
          {donts.map((item, index) => (
            <li key={index} className="text-sm text-red-800 flex items-start gap-2">
              <span className="text-red-500 mt-1">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// Reusable component for examples
interface ExampleBoxProps {
  title: string
  context?: string
  content: string | ReactNode
  type?: 'good' | 'bad' | 'neutral'
}

export function ExampleBox({ title, context, content, type = 'neutral' }: ExampleBoxProps) {
  const styles = {
    good: 'bg-emerald-50 border-emerald-200',
    bad: 'bg-red-50 border-red-200',
    neutral: 'bg-slate-50 border-slate-200',
  }

  const titleStyles = {
    good: 'text-emerald-700',
    bad: 'text-red-700',
    neutral: 'text-slate-700',
  }

  return (
    <div className={`rounded-lg p-4 border ${styles[type]} mt-4`}>
      <div className="flex items-center gap-2 mb-2">
        {type === 'good' && <span className="text-emerald-500">✓</span>}
        {type === 'bad' && <span className="text-red-500">✗</span>}
        <h4 className={`text-sm font-bold ${titleStyles[type]}`}>{title}</h4>
      </div>
      {context && <p className="text-xs text-slate-500 mb-2 italic">{context}</p>}
      <div className="text-sm text-slate-700">{content}</div>
    </div>
  )
}

// Download button component
interface DownloadButtonProps {
  label: string
  format: string
  disabled?: boolean
}

export function DownloadButton({ label, format, disabled = true }: DownloadButtonProps) {
  return (
    <button
      disabled={disabled}
      className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:border-slate-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      <span>{label}</span>
      <span className="text-xs text-slate-400 uppercase">{format}</span>
      {disabled && <span className="text-xs text-amber-500">(Coming Soon)</span>}
    </button>
  )
}

// Checklist section component
interface ChecklistSectionProps {
  items: string[]
  color?: string
}

export function ChecklistSection({ items }: ChecklistSectionProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mt-8">
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-3">
          <span className="text-xl">✓</span>
          <h3 className="text-lg font-bold text-slate-900">Phase Completion Checklist</h3>
        </div>
      </div>
      <div className="px-6 py-6">
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={index} className="flex items-start gap-2 text-sm text-slate-600">
              <span className="text-emerald-500 mt-0.5">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
