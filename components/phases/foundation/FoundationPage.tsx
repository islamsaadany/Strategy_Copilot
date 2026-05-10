'use client'

import { useCallback, useEffect, use, useState } from 'react'
import { ArrowRight, FileSearch, Loader2 } from 'lucide-react'
import { ProjectLayout } from '@/components/layout/ProjectLayout'
import { usePhaseAccess } from '@/lib/hooks/usePhaseAccess'
import {
  FoundationCelebration,
  FoundationChat,
  FoundationCoherenceReview,
  FoundationProposalCard,
} from '@/components/foundation'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'

interface FoundationPageProps {
  params: Promise<{ id: string }>
}

const EMPTY_CONTENT: FoundationContent = {
  whoWeAre: '',
  purpose: '',
  winningAspiration: '',
  northStar: '',
  coreValues: '',
}

/**
 * Foundation phase page — unified chat experience.
 *
 * Replaces the previous two-track (guided vs consultant) UI with a single
 * conversation. The road picker (consultants only) is rendered inside the
 * chat shell itself; self-serve users go straight into the
 * answer-questions road. See lib/chat/foundationRoadConfig.ts for the
 * locked tier × road matrix.
 *
 * The right-side panel is intentionally lean: it shows the currently
 * approved Foundation as a read-only mirror so the user can see what the
 * chat is producing without scrolling. Coherence Review and the move-to-
 * Analysis transition live here too.
 */
export function FoundationPage({ params }: FoundationPageProps) {
  const { id: projectId } = use(params)
  const { checked: phaseAccessChecked } = usePhaseAccess(projectId, 'foundation')

  const [project, setProject] = useState<{ name: string } | null>(null)
  const [activeContent, setActiveContent] = useState<FoundationContent>(EMPTY_CONTENT)
  const [hasCommittedVersion, setHasCommittedVersion] = useState(false)
  const [latestVersion, setLatestVersion] = useState<number>(0)
  const [showCoherenceReview, setShowCoherenceReview] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)

  // Load project name + current Foundation snapshot
  const refreshFoundation = useCallback(async () => {
    try {
      const res = await fetch(`/api/foundation/${projectId}`)
      if (!res.ok) return
      const json = await res.json()
      const current = (json?.data?.currentContent ?? null) as FoundationContent | null
      const iterations = (json?.data?.iterations ?? []) as Array<{ version: number }>
      if (current) setActiveContent({ ...EMPTY_CONTENT, ...current })
      const maxVersion = iterations.reduce(
        (max, it) => (it.version > max ? it.version : max),
        0
      )
      setLatestVersion(maxVersion)
      setHasCommittedVersion(iterations.some((it) => it.version >= 1))
    } catch {
      // non-fatal — chat will still load
    }
  }, [projectId])

  useEffect(() => {
    if (!phaseAccessChecked) return
    let cancelled = false
    const loadProject = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`)
        if (!res.ok) return
        const json = await res.json()
        if (!cancelled) {
          setProject(json?.data ?? json ?? null)
        }
      } catch {
        // non-fatal
      }
    }
    loadProject()
    refreshFoundation()
    return () => {
      cancelled = true
    }
  }, [phaseAccessChecked, projectId, refreshFoundation])

  if (!phaseAccessChecked || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading Foundation…</span>
        </div>
      </div>
    )
  }

  return (
    <ProjectLayout projectId={projectId} projectName={project.name}>
      <FoundationCoherenceReview
        isOpen={showCoherenceReview}
        onClose={() => setShowCoherenceReview(false)}
        onComplete={() => setShowCoherenceReview(false)}
        projectId={projectId}
        content={activeContent}
      />

      <FoundationCelebration
        isOpen={showCelebration}
        onClose={() => setShowCelebration(false)}
        projectId={projectId}
      />

      <div className="grid h-[calc(100vh-4rem)] grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left: chat */}
        <div className="border-r border-gray-200">
          <FoundationChat
            projectId={projectId}
            onIterationCommitted={() => {
              refreshFoundation()
            }}
            className="h-full"
          />
        </div>

        {/* Right: active foundation snapshot + actions */}
        <aside className="flex h-full flex-col overflow-hidden bg-white">
          <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Active Foundation</h2>
              <p className="text-xs text-gray-500">
                {hasCommittedVersion
                  ? `Currently active: v${latestVersion}`
                  : 'No version yet — start in the chat.'}
              </p>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {hasCommittedVersion ? (
              <FoundationProposalCard proposed={activeContent} compact />
            ) : (
              <div className="flex h-full items-center justify-center text-center text-xs text-gray-400">
                <p>
                  Once you approve a version in the chat,
                  <br />
                  it will appear here.
                </p>
              </div>
            )}
          </div>

          <footer className="flex flex-col gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
            <button
              type="button"
              onClick={() => setShowCoherenceReview(true)}
              disabled={!hasCommittedVersion}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSearch className="h-4 w-4" aria-hidden="true" />
              Run coherence review
            </button>
            <button
              type="button"
              onClick={() => setShowCelebration(true)}
              disabled={!hasCommittedVersion}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue to Analysis
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </footer>
        </aside>
      </div>
    </ProjectLayout>
  )
}
