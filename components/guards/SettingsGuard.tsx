'use client'

import { useState, useEffect, useCallback, ReactNode, useRef } from 'react'
import Link from 'next/link'
import { ProjectLayout } from '@/components/layout/ProjectLayout'

interface WhoWeAreAnswers {
  companyType: string
  whatWeProvide: string
  targetSegment: string
  geographicLocation: string
  howWeGetClients: string
  howWeOperate: string
  competitiveProposition: string
}

interface SettingsGuardProps {
  projectId: string
  projectName: string
  children: ReactNode
  phaseName?: string // Optional: which phase is being accessed (for messaging)
}

/**
 * SettingsGuard - Blocks access to phase pages until the 7 "Who We Are" questions are answered
 *
 * This component:
 * 1. Checks if all 7 questions are answered on mount
 * 2. Re-checks automatically every 2 seconds when blocked (polling)
 * 3. Re-checks when the tab regains focus (user might have just updated settings)
 * 4. Re-checks when the route changes within the same project
 * 5. Shows a consistent blocking message with link to Settings
 */
export function SettingsGuard({ projectId, projectName, children, phaseName = 'this phase' }: SettingsGuardProps) {
  const [settingsComplete, setSettingsComplete] = useState<boolean | null>(null) // null = loading
  const [isChecking, setIsChecking] = useState(false)
  const pollingRef = useRef<NodeJS.Timeout | null>(null)

  // Function to check if all 7 questions are answered
  const checkSettingsComplete = useCallback(async () => {
    setIsChecking(true)
    try {
      // Add cache-busting to ensure fresh data
      const response = await fetch(`/api/project-settings/${projectId}?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      })
      const data = await response.json()

      if (data.success) {
        const answers = data.settings?.whoWeAreAnswers as WhoWeAreAnswers | null
        if (!answers) {
          setSettingsComplete(false)
          return
        }

        // Check if all 7 questions have answers (non-empty strings)
        const allAnswered = Boolean(
          answers.companyType?.trim() &&
          answers.whatWeProvide?.trim() &&
          answers.targetSegment?.trim() &&
          answers.geographicLocation?.trim() &&
          answers.howWeGetClients?.trim() &&
          answers.howWeOperate?.trim() &&
          answers.competitiveProposition?.trim()
        )

        setSettingsComplete(allAnswered)
      } else {
        setSettingsComplete(false)
      }
    } catch (err) {
      console.error('Failed to check settings:', err)
      setSettingsComplete(false)
    } finally {
      setIsChecking(false)
    }
  }, [projectId])

  // Check on mount
  useEffect(() => {
    checkSettingsComplete()
  }, [checkSettingsComplete])

  // Auto-poll every 2 seconds when settings are incomplete
  useEffect(() => {
    // Clear any existing polling
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }

    // Only poll if settings are incomplete (blocked state)
    if (settingsComplete === false) {
      pollingRef.current = setInterval(() => {
        checkSettingsComplete()
      }, 2000) // Check every 2 seconds
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
  }, [settingsComplete, checkSettingsComplete])

  // Re-check when tab becomes visible (user might have just updated settings)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkSettingsComplete()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [checkSettingsComplete])

  // Re-check when window regains focus
  useEffect(() => {
    const handleFocus = () => {
      checkSettingsComplete()
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [checkSettingsComplete])

  // Show loading state while checking
  if (settingsComplete === null) {
    return (
      <ProjectLayout projectId={projectId} projectName={projectName}>
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        </div>
      </ProjectLayout>
    )
  }

  // Block access if settings are not complete
  if (settingsComplete === false) {
    return (
      <ProjectLayout projectId={projectId} projectName={projectName}>
        <div className="flex items-center justify-center min-h-screen bg-slate-50 p-8">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center">
            {/* Icon */}
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>

            {/* Title */}
            <h2 className="text-xl font-semibold text-slate-900 mb-3">
              Complete Your Company Profile First
            </h2>

            {/* Description */}
            <p className="text-slate-600 mb-6 leading-relaxed">
              Before accessing <span className="font-medium text-slate-800">{phaseName}</span>, we need to understand your organization.
              Please answer the <span className="font-medium text-slate-800">7 "Who We Are" questions</span> in
              Settings to provide context for AI-powered strategy generation.
            </p>

            {/* Questions list */}
            <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Questions to answer:</p>
              <ul className="text-sm text-slate-600 space-y-1">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Organization Type
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Products/Services
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Target Customers
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Geographic Scope
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Client Acquisition
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Operational Model
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                  Competitive Edge
                </li>
              </ul>
            </div>

            {/* Button and Auto-check indicator */}
            <div className="flex flex-col gap-4">
              <Link
                href={`/projects/${projectId}/settings`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Go to Settings
              </Link>

              {/* Auto-checking indicator */}
              <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
                {isChecking ? (
                  <>
                    <div className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                    <span>Checking settings...</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span>This page will unlock automatically once settings are complete</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </ProjectLayout>
    )
  }

  // Settings complete - render children (the phase content)
  return <>{children}</>
}
