'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  getKnowledgeForRoute,
  getSectionForRoute,
  type PhaseKnowledge,
  type KnowledgeSection,
} from '@/lib/knowledge/content'

interface HelpPanelProps {
  isOpen: boolean
  onClose: () => void
}

export default function HelpPanel({ isOpen, onClose }: HelpPanelProps) {
  const pathname = usePathname()
  const [isExpanded, setIsExpanded] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Get knowledge content for current route
  const knowledge = getKnowledgeForRoute(pathname)
  const specificSection = getSectionForRoute(pathname)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Reset expanded state when panel closes
  useEffect(() => {
    if (!isOpen) {
      setIsExpanded(false)
    }
  }, [isOpen])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  if (!isOpen || !mounted) return null

  const panelContent = (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 z-[9998] transition-opacity"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`
          fixed top-0 right-0 h-full bg-white shadow-2xl z-[9999]
          transform transition-all duration-300 ease-out
          ${isExpanded ? 'w-[700px]' : 'w-[420px]'}
          flex flex-col
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg ${
              knowledge ? `bg-${knowledge.color}-100` : 'bg-indigo-100'
            }`}>
              {knowledge?.icon || '❓'}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {knowledge?.title || 'Help'}
              </h2>
              {knowledge?.subtitle && (
                <p className="text-xs text-slate-500">{knowledge.subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {knowledge ? (
            <div className="space-y-6">
              {/* Phase Description */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <p className="text-sm text-slate-600">{knowledge.description}</p>
              </div>

              {/* Specific Section (if on a subpage) */}
              {specificSection && (
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{specificSection.icon}</span>
                    <h3 className="font-bold text-blue-900">{specificSection.title}</h3>
                  </div>
                  <p className="text-sm text-blue-700">{specificSection.summary}</p>
                </div>
              )}

              {/* Sections */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
                  {isExpanded ? 'Full Guide' : 'Quick Reference'}
                </h3>

                {knowledge.sections.map((section) => (
                  <SectionCard
                    key={section.id}
                    section={section}
                    isExpanded={isExpanded}
                    isHighlighted={specificSection?.id === section.id}
                  />
                ))}
              </div>

              {/* Link to full KB */}
              <div className="pt-4 border-t border-slate-200">
                <Link
                  href={`/knowledge/${knowledge.id === 'corporate-strategy' ? 'corporate-strategy' : knowledge.id}`}
                  className="inline-flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                  onClick={onClose}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  View Full Knowledge Hub
                </Link>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <span className="text-2xl">📚</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No Help Available</h3>
              <p className="text-sm text-slate-500 mb-4">
                Help content is available on project phase pages.
              </p>
              <Link
                href="/knowledge"
                className="inline-flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                onClick={onClose}
              >
                Browse Knowledge Hub
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  )

  return createPortal(panelContent, document.body)
}

// Section Card Component
function SectionCard({
  section,
  isExpanded,
  isHighlighted,
}: {
  section: KnowledgeSection
  isExpanded: boolean
  isHighlighted: boolean
}) {
  const [showDetails, setShowDetails] = useState(isHighlighted)

  return (
    <div
      className={`
        rounded-lg border transition-colors
        ${isHighlighted
          ? 'border-indigo-300 bg-indigo-50'
          : 'border-slate-200 bg-white hover:border-slate-300'
        }
      `}
    >
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="w-full flex items-start gap-3 p-4 text-left"
      >
        <span className="text-lg flex-shrink-0">{section.icon}</span>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-slate-900 text-sm">{section.title}</h4>
          {!showDetails && (
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{section.summary}</p>
          )}
        </div>
        <svg
          className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${
            showDetails ? 'rotate-180' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {showDetails && (
        <div className="px-4 pb-4 space-y-3">
          {/* Summary */}
          <p className="text-sm text-slate-600">{section.summary}</p>

          {/* Key Points */}
          <div>
            <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Key Points
            </h5>
            <ul className="space-y-1">
              {section.keyPoints.map((point, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Do's and Don'ts (expanded view only) */}
          {isExpanded && section.dosAndDonts && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-emerald-50 rounded-lg p-3">
                <h5 className="text-xs font-bold text-emerald-700 uppercase tracking-wide mb-2">
                  Do
                </h5>
                <ul className="space-y-1">
                  {section.dosAndDonts.dos.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-emerald-700">
                      <span className="mt-0.5">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <h5 className="text-xs font-bold text-red-700 uppercase tracking-wide mb-2">
                  Don't
                </h5>
                <ul className="space-y-1">
                  {section.dosAndDonts.donts.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-red-700">
                      <span className="mt-0.5">✗</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Floating Help Button Component
export function HelpButton() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Floating Button - Bottom Right */}
      <button
        onClick={() => setIsOpen(true)}
        className={`
          fixed bottom-6 right-6 z-[9990]
          w-12 h-12 rounded-full
          bg-indigo-600 hover:bg-indigo-700
          text-white shadow-lg hover:shadow-xl
          flex items-center justify-center
          transition-all duration-200
          ${isOpen ? 'scale-0' : 'scale-100'}
        `}
        title="Help"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </button>

      {/* Help Panel */}
      <HelpPanel isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
