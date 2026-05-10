'use client'

import type { FoundationContent } from '@/lib/ai/prompts/foundation'

const FIELD_ORDER: Array<{ key: keyof FoundationContent; label: string }> = [
  { key: 'whoWeAre', label: 'Who We Are' },
  { key: 'purpose', label: 'Purpose' },
  { key: 'winningAspiration', label: 'Winning Aspiration' },
  { key: 'northStar', label: 'North Star' },
  { key: 'coreValues', label: 'Core Values' },
]

interface FoundationProposalCardProps {
  proposed: FoundationContent
  /**
   * Optional comparison against the currently active foundation. When
   * provided, we visually mark which fields actually changed in this
   * proposal so the user isn't re-reading content that didn't move.
   */
  previous?: FoundationContent
  /** When true, render a compact "all five elements at once" view. */
  compact?: boolean
}

/**
 * Renders a Foundation proposal as a card inside an assistant message
 * bubble. Used for both single-package proposals (the upload-raw /
 * template / import-finished roads) and post-v1 refinement proposals
 * (chat refinement turns).
 */
export function FoundationProposalCard({
  proposed,
  previous,
  compact = false,
}: FoundationProposalCardProps) {
  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {FIELD_ORDER.map(({ key, label }) => {
        const value = proposed[key] || ''
        const changed = previous ? (previous[key] || '') !== value : false
        return (
          <div key={key} className="rounded-md border border-gray-200 bg-white p-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {label}
              </span>
              {changed && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                  Changed
                </span>
              )}
            </div>
            <p className="whitespace-pre-wrap text-sm text-gray-800">
              {value || <span className="italic text-gray-400">empty</span>}
            </p>
          </div>
        )
      })}
    </div>
  )
}
