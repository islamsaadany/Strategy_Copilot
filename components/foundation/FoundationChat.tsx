'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApproveGate, ChatShell, RoadPicker } from '@/components/chat'
import type { ChatMessage, RoadId } from '@/lib/chat/types'
import { foundationChatConfig } from '@/lib/chat/foundationRoadConfig'
import { usePlanTier } from '@/lib/hooks/usePlanTier'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'
import { FoundationProposalCard } from './FoundationProposalCard'
import {
  AnswerQuestionsRoad,
  ImportFinishedRoad,
  TemplateRoad,
  UploadRawRoad,
  type RoadResultOptions,
} from './roads'

type ProposalCache = Map<string, FoundationContent>

interface FoundationChatProps {
  projectId: string
  /**
   * Fires after a v1+ commit so the parent (FoundationPage) can refresh
   * iterations / right-side panel / coherence-review eligibility.
   */
  onIterationCommitted?: (version: number) => void
  className?: string
}

/**
 * Orchestrator for the Foundation phase chat.
 *
 * Responsibilities:
 *  - Load & persist chat history per (projectId, FOUNDATION) via
 *    /api/phase-chat
 *  - Show the road picker (consultants only) on first entry
 *  - Mount the appropriate road component based on user pick
 *  - Receive results from roads and either commit a new version (via
 *    /api/foundation/commit-version) or recognize a road that already
 *    committed (UploadRawRoad / TemplateRoad use the existing
 *    /api/foundation/expert/generate which writes its own iteration)
 *  - After v1 exists, accept refinement turns via the chat input,
 *    call /api/foundation/refine-preview, render proposals, and commit
 *    on user "Apply v(N+1)" approval
 *
 * Self-serve users never see the road picker — they go straight into
 * AnswerQuestionsRoad. This is enforced both at greeting time (no
 * picker rendered) and structurally (single road in
 * foundationChatConfig.roadsByTier.SELF_SERVE).
 */
export function FoundationChat({
  projectId,
  onIterationCommitted,
  className,
}: FoundationChatProps) {
  const { tier, isLoading: tierLoading } = usePlanTier()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeRoad, setActiveRoad] = useState<RoadId | null>(null)
  const [committedVersionExists, setCommittedVersionExists] = useState<boolean>(false)
  const [activeContent, setActiveContent] = useState<FoundationContent | null>(null)
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [pendingProposal, setPendingProposal] = useState<{
    proposalId: string
    content: FoundationContent
  } | null>(null)
  const [isGeneratingProposal, setIsGeneratingProposal] = useState(false)
  const [isCommitting, setIsCommitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [proposalCache] = useState<ProposalCache>(() => new Map())

  const visibleRoads = useMemo(
    () => foundationChatConfig.roadsByTier[tier] || ['answer_questions'],
    [tier]
  )

  // ───────────────────────────────────────────────────────────────────────
  // Initial load: chat history + foundation iterations
  // ───────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (tierLoading) return

    let cancelled = false

    const init = async () => {
      setIsLoadingHistory(true)
      try {
        const [chatRes, foundationRes] = await Promise.all([
          fetch(`/api/phase-chat/${projectId}/FOUNDATION`),
          fetch(`/api/foundation/${projectId}`),
        ])

        const chatJson = chatRes.ok ? await chatRes.json() : null
        const foundationJson = foundationRes.ok ? await foundationRes.json() : null

        if (cancelled) return

        const loaded: ChatMessage[] = chatJson?.data?.messages ?? []
        const iterations = foundationJson?.data?.iterations ?? []
        const currentContent: FoundationContent | null =
          foundationJson?.data?.currentContent || null
        const hasV1 = iterations.some((it: { version: number }) => it.version >= 1)

        setCommittedVersionExists(hasV1)
        setActiveContent(currentContent)

        if (loaded.length === 0) {
          // First-time entry — post the greeting (and road picker prompt for
          // consultants). Persisted so subsequent visits show the same state.
          await postGreeting(projectId, tier, hasV1, iterations.length)
          // Re-fetch to pick up the just-posted greeting
          const refetch = await fetch(`/api/phase-chat/${projectId}/FOUNDATION`)
          const refetchJson = refetch.ok ? await refetch.json() : null
          if (!cancelled) {
            setMessages(refetchJson?.data?.messages ?? [])
          }
        } else {
          setMessages(loaded)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load chat')
        }
      } finally {
        if (!cancelled) setIsLoadingHistory(false)
      }
    }

    init()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, tierLoading, tier])

  // ───────────────────────────────────────────────────────────────────────
  // Helpers
  // ───────────────────────────────────────────────────────────────────────
  const appendMessage = useCallback(
    async (
      role: ChatMessage['role'],
      kind: ChatMessage['kind'],
      content: ChatMessage['content'],
      versionRef: number | null = null
    ): Promise<ChatMessage | null> => {
      try {
        const res = await fetch(`/api/phase-chat/${projectId}/FOUNDATION`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, kind, content, versionRef }),
        })
        if (!res.ok) return null
        const json = await res.json()
        const created: ChatMessage | null = json?.data?.message ?? null
        if (created) {
          setMessages((prev) => [...prev, created])
        }
        return created
      } catch {
        return null
      }
    },
    [projectId]
  )

  const handleRoadPick = useCallback(
    async (road: RoadId) => {
      setError(null)
      setActiveRoad(road)
      await appendMessage('user', 'road_pick', { kind: 'road_pick', road })
    },
    [appendMessage]
  )

  const handleRoadResult = useCallback(
    async (
      content: FoundationContent,
      source: RoadId,
      options?: RoadResultOptions
    ) => {
      setError(null)

      try {
        let committedVersion = options?.alreadyCommittedVersion ?? null

        if (committedVersion === null) {
          // The road did not write an iteration itself — commit-version is
          // the canonical chat-driven writer.
          setIsCommitting(true)
          const res = await fetch('/api/foundation/commit-version', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, content, source }),
          })
          const json = await res.json().catch(() => null)
          if (!res.ok) {
            throw new Error(json?.error || `Commit failed (${res.status})`)
          }
          committedVersion = json?.data?.iteration?.version ?? null
        }

        if (typeof committedVersion === 'number') {
          await appendMessage(
            'assistant',
            'approval',
            {
              kind: 'approval',
              proposalId: `road:${source}`,
              appliedVersion: committedVersion,
            },
            committedVersion
          )
          setCommittedVersionExists(true)
          setActiveContent(content)
          setActiveRoad(null)
          onIterationCommitted?.(committedVersion)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Commit failed')
      } finally {
        setIsCommitting(false)
      }
    },
    [appendMessage, onIterationCommitted, projectId]
  )

  const handleSendText = useCallback(
    async (text: string) => {
      setError(null)
      // 1. Persist the user's message.
      await appendMessage('user', 'text', { kind: 'text', text })

      // 2. Pre-v1: free-text doesn't drive refinement; just acknowledge.
      if (!committedVersionExists || !activeContent) {
        await appendMessage('assistant', 'text', {
          kind: 'text',
          text: "Pick how you'd like to start above, or send your first answer once a road is selected.",
        })
        return
      }

      // 3. Post-v1: refinement turn — call refine-preview, render the
      //    proposal as a card the user can apply or discard.
      setIsGeneratingProposal(true)
      try {
        const res = await fetch('/api/foundation/refine-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId,
            content: activeContent,
            refinementRequest: text,
          }),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok) {
          throw new Error(json?.error || `Refinement failed (${res.status})`)
        }
        const proposed = json?.data?.proposed as FoundationContent | undefined
        if (!proposed) {
          throw new Error('No proposal returned')
        }
        const proposalId = crypto.randomUUID()
        proposalCache.set(proposalId, proposed)
        setPendingProposal({ proposalId, content: proposed })
        await appendMessage('assistant', 'proposal', {
          kind: 'proposal',
          payload: proposed as unknown as Record<string, unknown>,
          proposalId,
          singlePackage: true,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Refinement failed')
      } finally {
        setIsGeneratingProposal(false)
      }
    },
    [activeContent, appendMessage, committedVersionExists, projectId, proposalCache]
  )

  const handleApplyProposal = useCallback(async () => {
    if (!pendingProposal) return
    setError(null)
    setIsCommitting(true)
    try {
      const res = await fetch('/api/foundation/commit-version', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          content: pendingProposal.content,
          source: 'refine',
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(json?.error || `Commit failed (${res.status})`)
      }
      const newVersion = json?.data?.iteration?.version
      if (typeof newVersion === 'number') {
        await appendMessage(
          'assistant',
          'approval',
          {
            kind: 'approval',
            proposalId: pendingProposal.proposalId,
            appliedVersion: newVersion,
          },
          newVersion
        )
        setActiveContent(pendingProposal.content)
        setPendingProposal(null)
        onIterationCommitted?.(newVersion)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Commit failed')
    } finally {
      setIsCommitting(false)
    }
  }, [appendMessage, onIterationCommitted, pendingProposal, projectId])

  const handleDiscardProposal = useCallback(async () => {
    if (!pendingProposal) return
    proposalCache.delete(pendingProposal.proposalId)
    setPendingProposal(null)
    await appendMessage('system', 'system', {
      kind: 'system',
      text: 'Discarded the proposed revision. The current version remains active.',
      tone: 'info',
    })
  }, [appendMessage, pendingProposal, proposalCache])

  // ───────────────────────────────────────────────────────────────────────
  // What goes beneath the latest assistant message?
  // ───────────────────────────────────────────────────────────────────────
  const renderLatestActions = useCallback(
    (latest: ChatMessage | null) => {
      if (!latest) return null

      // Pre-v1 + no road picked: show the road picker (consultants) or
      // mount AnswerQuestionsRoad directly (self-serve).
      if (!committedVersionExists && !activeRoad) {
        if (visibleRoads.length === 1) {
          return renderRoad(visibleRoads[0])
        }
        return (
          <RoadPicker
            roads={visibleRoads}
            onPick={handleRoadPick}
            disabled={isCommitting}
          />
        )
      }

      // Pre-v1 + road picked: mount the road
      if (!committedVersionExists && activeRoad) {
        return renderRoad(activeRoad)
      }

      // Post-v1 + pending refinement proposal: show approve/discard
      if (committedVersionExists && pendingProposal) {
        return (
          <ApproveGate
            mode="single-package"
            approving={isCommitting}
            approveLabel="Apply this revision"
            cancelLabel="Discard"
            onApprove={handleApplyProposal}
            onCancel={handleDiscardProposal}
          />
        )
      }

      return null
    },
    [
      activeRoad,
      committedVersionExists,
      handleApplyProposal,
      handleDiscardProposal,
      handleRoadPick,
      isCommitting,
      pendingProposal,
      visibleRoads,
    ]
  )

  function renderRoad(road: RoadId) {
    const props = {
      projectId,
      onResult: handleRoadResult,
      onCancel: () => setActiveRoad(null),
    }
    switch (road) {
      case 'answer_questions':
        return <AnswerQuestionsRoad {...props} />
      case 'upload_raw':
        return <UploadRawRoad {...props} />
      case 'template':
        return <TemplateRoad {...props} />
      case 'import_finished':
        return <ImportFinishedRoad {...props} />
      default:
        return null
    }
  }

  const renderProposal = useCallback(
    (payload: Record<string, unknown>) => {
      const proposed = payload as unknown as FoundationContent
      return (
        <FoundationProposalCard
          proposed={proposed}
          previous={activeContent ?? undefined}
        />
      )
    },
    [activeContent]
  )

  // Banner for transient errors / generation status
  const banner = error ? (
    <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800">
      {error}
    </div>
  ) : isGeneratingProposal ? (
    <div className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs text-blue-800">
      Generating a revised Foundation…
    </div>
  ) : null

  const inputDisabled =
    isCommitting || isGeneratingProposal || !!pendingProposal || !committedVersionExists

  const inputPlaceholder = !committedVersionExists
    ? 'Pick a road above to start.'
    : pendingProposal
      ? 'Resolve the proposed revision before refining further.'
      : 'Tell me what to revise — e.g., "Make Purpose punchier."'

  return (
    <ChatShell
      messages={messages}
      renderProposal={renderProposal}
      renderLatestActions={renderLatestActions}
      onSendText={handleSendText}
      inputDisabled={inputDisabled}
      inputPlaceholder={inputPlaceholder}
      loading={isLoadingHistory}
      banner={banner}
      className={className}
    />
  )
}

// ─────────────────────────────────────────────────────────────────────────
// One-off: post the greeting message(s) on first entry. Done outside the
// component so it doesn't re-trigger on every re-render.
// ─────────────────────────────────────────────────────────────────────────
async function postGreeting(
  projectId: string,
  tier: 'SELF_SERVE' | 'INTERNAL_CONSULTANT',
  hasV1: boolean,
  totalIterations: number
): Promise<void> {
  const greetingText = foundationChatConfig.greeting(tier)

  await fetch(`/api/phase-chat/${projectId}/FOUNDATION`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'assistant',
      kind: 'text',
      content: { kind: 'text', text: greetingText },
    }),
  })

  // If the project already has Foundation iterations from the legacy
  // two-track UI, surface that so the user understands why the chat
  // looks different from how they left it.
  if (hasV1) {
    await fetch(`/api/phase-chat/${projectId}/FOUNDATION`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'system',
        kind: 'system',
        content: {
          kind: 'system',
          text: `You have ${totalIterations} approved version${totalIterations === 1 ? '' : 's'} from before. The latest is active — keep refining below.`,
          tone: 'info',
        },
      }),
    })
  }
}
