'use client'

import { useState } from 'react'
import { EmbeddedChatPanel } from '@/components/comments/EmbeddedChatPanel'
import EmbeddedGuidedSession from './EmbeddedGuidedSession'

interface TabbedRightPanelProps {
  projectId: string
  phase: string
  // Copilot session props
  activeComponent: string | null
  onCopilotComplete: (generatedContent: string) => void
  onSessionStatusChange?: (status: 'in_progress' | 'completed' | null) => void
  onContinueToNext?: (nextComponent: string, generatedContent: string) => void
  onFoundationComplete?: (generatedContent: string) => void
  sessionStartMode?: 'chat' | 'summary' | 'fresh'
  sessionStates: Record<string, 'in_progress' | 'completed'>
  onStartSession: (component: string) => void
  // Team comments props
  onCommentCountChange?: (count: number) => void
}

const COMPONENT_ORDER = ['who-we-are', 'purpose', 'winning-aspiration', 'north-star', 'core-values']

const COMPONENT_LABELS: Record<string, string> = {
  'who-we-are': 'Who We Are',
  'purpose': 'Purpose',
  'winning-aspiration': 'Winning Aspiration',
  'north-star': 'North Star',
  'core-values': 'Core Values',
}

export default function TabbedRightPanel({
  projectId,
  phase,
  activeComponent,
  onCopilotComplete,
  onSessionStatusChange,
  onContinueToNext,
  onFoundationComplete,
  sessionStartMode = 'chat',
  sessionStates,
  onStartSession,
  onCommentCountChange,
}: TabbedRightPanelProps) {
  const [activeTab, setActiveTab] = useState<'copilot' | 'team'>('copilot')
  const [unresolvedCount, setUnresolvedCount] = useState(0)

  // Handle comment count changes
  const handleCommentCountChange = (count: number) => {
    setUnresolvedCount(count)
    onCommentCountChange?.(count)
  }

  // Find next incomplete component for suggestions
  const getNextIncompleteComponent = () => {
    for (const comp of COMPONENT_ORDER) {
      if (!sessionStates[comp] || sessionStates[comp] !== 'completed') {
        return comp
      }
    }
    return null
  }

  const nextComponent = getNextIncompleteComponent()
  const completedCount = Object.values(sessionStates).filter(s => s === 'completed').length

  return (
    <div className="space-y-6">
      {/* Tab Headers */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
        <button
          onClick={() => setActiveTab('copilot')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'copilot'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Copilot
        </button>
        <button
          onClick={() => setActiveTab('team')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'team'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
          </svg>
          Team
          {unresolvedCount > 0 && (
            <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-full">
              {unresolvedCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'copilot' ? (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
          {/* Gradient top bar */}
          <div className="h-1.5 bg-gradient-to-r from-indigo-400 to-purple-500" />

          {activeComponent ? (
            /* Active Copilot Session */
            <EmbeddedGuidedSession
              projectId={projectId}
              phase={phase}
              component={activeComponent}
              onComplete={onCopilotComplete}
              onSessionStatusChange={onSessionStatusChange}
              onContinueToNext={onContinueToNext}
              onFoundationComplete={onFoundationComplete}
              startMode={sessionStartMode}
            />
          ) : (
            /* Ready State - No active session */
            <div className="p-8">
              <div className="text-center">
                {/* Icon */}
                <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-slate-800 mb-2">
                  Copilot Ready
                </h3>
                <p className="text-sm text-slate-500 mb-6">
                  {completedCount === 5
                    ? 'All Foundation components completed!'
                    : `Click "Guide Me" on any component to start a guided session.`}
                </p>

                {/* Progress */}
                <div className="mb-6">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span>Progress</span>
                    <span>{completedCount} of 5 complete</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                      style={{ width: `${(completedCount / 5) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Component status list */}
                <div className="space-y-2 text-left">
                  {COMPONENT_ORDER.map((comp) => {
                    const status = sessionStates[comp]
                    const isCompleted = status === 'completed'
                    const isInProgress = status === 'in_progress'

                    return (
                      <button
                        key={comp}
                        onClick={() => onStartSession(comp)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                          isCompleted
                            ? 'bg-emerald-50 border border-emerald-200'
                            : isInProgress
                            ? 'bg-amber-50 border border-amber-200'
                            : 'bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center ${
                            isCompleted
                              ? 'bg-emerald-500'
                              : isInProgress
                              ? 'bg-amber-500'
                              : 'bg-slate-300'
                          }`}
                        >
                          {isCompleted ? (
                            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          ) : isInProgress ? (
                            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                            </svg>
                          ) : (
                            <span className="w-2 h-2 bg-white rounded-full" />
                          )}
                        </div>
                        <span
                          className={`flex-1 text-sm font-medium text-left ${
                            isCompleted
                              ? 'text-emerald-700'
                              : isInProgress
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {COMPONENT_LABELS[comp]}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            isCompleted
                              ? 'text-emerald-600'
                              : isInProgress
                              ? 'text-amber-600'
                              : 'text-slate-400'
                          }`}
                        >
                          {isCompleted ? 'Done' : isInProgress ? 'Continue' : 'Start'}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Quick start suggestion */}
                {nextComponent && completedCount < 5 && (
                  <button
                    onClick={() => onStartSession(nextComponent)}
                    className="mt-6 w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {sessionStates[nextComponent] === 'in_progress'
                      ? `Continue: ${COMPONENT_LABELS[nextComponent]}`
                      : `Start: ${COMPONENT_LABELS[nextComponent]}`}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Team Discussion Tab */
        <EmbeddedChatPanel
          projectId={projectId}
          phase={phase}
          title="Foundation Discussion"
          onCommentCountChange={handleCommentCountChange}
        />
      )}
    </div>
  )
}
