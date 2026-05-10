'use client'

import { useCallback, useState } from 'react'
import EmbeddedGuidedSession from '../EmbeddedGuidedSession'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'
import type { RoadProps } from './types'

const COMPONENT_ORDER = [
  'who-we-are',
  'purpose',
  'winning-aspiration',
  'north-star',
  'core-values',
] as const

const COMPONENT_TO_FIELD: Record<string, keyof FoundationContent> = {
  'who-we-are': 'whoWeAre',
  'purpose': 'purpose',
  'winning-aspiration': 'winningAspiration',
  'north-star': 'northStar',
  'core-values': 'coreValues',
}

/**
 * Answer-questions road — turn-by-turn guided dialogue.
 *
 * Wraps the existing EmbeddedGuidedSession engine (which already handles
 * the per-component question flow, follow-ups, AI generation, and review).
 * Tracks each component's generated content as the user progresses, then
 * fires onResult with the assembled FoundationContent once all five
 * elements are approved.
 *
 * No iteration is written to the database from this component — that
 * happens in FoundationChat via /api/foundation/commit-version after
 * onResult fires. Per the locked alignment: only explicit approval
 * creates a version.
 */
export function AnswerQuestionsRoad({ projectId, onResult }: RoadProps) {
  const [activeComponent, setActiveComponent] = useState<string>(COMPONENT_ORDER[0])
  const [accumulated, setAccumulated] = useState<Partial<FoundationContent>>({})

  const handleContinueToNext = useCallback(
    (nextComponent: string, generatedContent: string) => {
      const field = COMPONENT_TO_FIELD[activeComponent]
      if (field) {
        setAccumulated((prev) => ({ ...prev, [field]: generatedContent }))
      }
      setActiveComponent(nextComponent)
    },
    [activeComponent]
  )

  const handleFoundationComplete = useCallback(
    (generatedContent: string) => {
      // Capture the final element's generated content, then assemble and
      // emit the full FoundationContent payload.
      const finalField = COMPONENT_TO_FIELD[activeComponent]
      const finalAccumulated: Partial<FoundationContent> = {
        ...accumulated,
        ...(finalField ? { [finalField]: generatedContent } : {}),
      }

      const result: FoundationContent = {
        whoWeAre: finalAccumulated.whoWeAre ?? '',
        purpose: finalAccumulated.purpose ?? '',
        winningAspiration: finalAccumulated.winningAspiration ?? '',
        northStar: finalAccumulated.northStar ?? '',
        coreValues: finalAccumulated.coreValues ?? '',
      }

      onResult(result, 'answer_questions')
    },
    [accumulated, activeComponent, onResult]
  )

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
      <EmbeddedGuidedSession
        projectId={projectId}
        phase="foundation"
        component={activeComponent}
        onComplete={() => {
          // Single-component completion is handled by onContinueToNext /
          // onFoundationComplete; we don't need to act here.
        }}
        onContinueToNext={handleContinueToNext}
        onFoundationComplete={handleFoundationComplete}
        startMode="chat"
      />
    </div>
  )
}
