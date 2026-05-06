'use client'

import { use, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { ProjectLayout } from '@/components/layout/ProjectLayout'

const phaseNames: Record<string, string> = {
  foundation: 'Strategic Foundation',
  analysis: 'Situational Analysis',
  strategy: 'Strategy Selection',
  plans: 'Execution & Objectives',
}

function PhaseLockedContent({ projectId }: { projectId: string }) {
  const searchParams = useSearchParams()
  const phaseKey = searchParams.get('phase') || ''
  const phaseName = phaseNames[phaseKey] || 'This phase'

  return (
    <ProjectLayout projectId={projectId} projectName="Loading...">
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
            {/* Lock Icon */}
            <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>

            {/* Title */}
            <h1 className="text-xl font-bold text-gray-900 mb-2">
              Phase Locked
            </h1>

            {/* Message */}
            <p className="text-gray-600 mb-1">
              <span className="font-semibold text-gray-800">{phaseName}</span> is not available in your workspace.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Contact your workspace admin to request access to this phase.
            </p>

            {/* Back Button */}
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Go Back
            </button>
          </div>
        </div>
      </div>
    </ProjectLayout>
  )
}

export default function PhaseLockedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    }>
      <PhaseLockedContent projectId={projectId} />
    </Suspense>
  )
}
