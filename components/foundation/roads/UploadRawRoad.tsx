'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { ExpertModeUpload, type ParsedExpertData } from '../ExpertModeUpload'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'
import type { RoadProps } from './types'

/**
 * Upload-raw road — drop interview/discovery materials, AI extracts
 * the Foundation. Consultant-only per the locked tier matrix.
 *
 * Reuses the existing ExpertModeUpload component (drag/drop UX,
 * file validation, template parser) and the existing
 * /api/foundation/expert/generate streaming endpoint (synthesis +
 * iteration creation).
 *
 * Per the locked alignment: "the upload itself is the approval, edits
 * happen after refinement." We therefore call expert/generate
 * immediately after parse, treat the resulting iteration as v1, and
 * report back to FoundationChat with `alreadyCommittedVersion` so the
 * orchestrator skips a redundant commit-version call.
 */
export function UploadRawRoad({ projectId, onResult, onCancel }: RoadProps) {
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleParsed = async (parsedData: ParsedExpertData) => {
    setError(null)
    setGenerating(true)
    try {
      const result = await synthesizeFromTemplate(projectId, parsedData)
      onResult(result.content, 'upload_raw', {
        alreadyCommittedVersion: result.version,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.')
    } finally {
      setGenerating(false)
    }
  }

  if (generating) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Synthesizing your Foundation from the uploaded materials…</span>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
      {error && (
        <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {error}
        </div>
      )}
      <ExpertModeUpload
        onUploadComplete={handleParsed}
        onBack={() => onCancel?.()}
        // The unified chat shell makes road-switching a first-class action,
        // so the legacy "switch to copilot" inside ExpertModeUpload is just
        // an alias for cancel here.
        onSwitchToCopilot={() => onCancel?.()}
      />
    </div>
  )
}

/**
 * Calls /api/foundation/expert/generate (streaming SSE), accumulates
 * chunks, and resolves with the final iteration when the `complete`
 * event arrives.
 */
async function synthesizeFromTemplate(
  projectId: string,
  parsed: ParsedExpertData
): Promise<{ content: FoundationContent; version: number }> {
  const response = await fetch('/api/foundation/expert/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      projectId,
      templateData: { componentData: parsed.componentData },
    }),
  })

  if (!response.ok || !response.body) {
    throw new Error(`Generation failed (${response.status})`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    // SSE events are separated by \n\n; process each completed event
    let sepIndex = buffer.indexOf('\n\n')
    while (sepIndex !== -1) {
      const rawEvent = buffer.slice(0, sepIndex)
      buffer = buffer.slice(sepIndex + 2)
      sepIndex = buffer.indexOf('\n\n')

      const dataLine = rawEvent
        .split('\n')
        .find((line) => line.startsWith('data: '))
      if (!dataLine) continue

      try {
        const payload = JSON.parse(dataLine.slice(6))
        if (payload.type === 'complete' && payload.iteration) {
          return {
            content: {
              whoWeAre: payload.iteration.whoWeAre || '',
              purpose: payload.iteration.purpose || '',
              winningAspiration: payload.iteration.winningAspiration || '',
              northStar: payload.iteration.northStar || '',
              coreValues: payload.iteration.coreValues || '',
            },
            version: payload.version,
          }
        }
        if (
          payload.type === 'error' ||
          payload.type === 'rate_limit' ||
          payload.type === 'overloaded'
        ) {
          throw new Error(payload.error || 'Generation failed')
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && /Generation failed/i.test(parseErr.message)) {
          throw parseErr
        }
        // Other parse errors are non-fatal mid-stream noise; ignore.
      }
    }
  }

  throw new Error('Stream ended without a completion event.')
}
