'use client'

import { useCallback, useRef, useState } from 'react'
import { FileCheck, Loader2, Upload, X } from 'lucide-react'
import type { FoundationContent } from '@/lib/ai/prompts/foundation'
import type { RoadProps } from './types'

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.doc', '.xlsx', '.xls']
const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.join(',')
const MAX_BYTES = 50 * 1024 * 1024 // 50MB — matches lib/files/extractors.ts

/**
 * Import-finished road — the user already wrote a Foundation elsewhere
 * (deck, doc, sheet) and wants to drop it in to skip ahead. Consultant-only
 * per the locked tier matrix.
 *
 * Calls /api/foundation/import which parses (not synthesizes) the
 * five elements out of the document. No DB write happens here — once the
 * AI returns parsed content, this road reports it via onResult and
 * FoundationChat calls /api/foundation/commit-version to persist v1.
 */
export function ImportFinishedRoad({ projectId, onResult, onCancel }: RoadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)

      // Client-side validation — server re-validates, but this fails fast
      const lower = file.name.toLowerCase()
      if (!ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
        setError('Unsupported file type. Use PDF, Word, or Excel.')
        return
      }
      if (file.size > MAX_BYTES) {
        setError('File exceeds the 50MB limit.')
        return
      }

      setIsProcessing(true)
      try {
        const formData = new FormData()
        formData.append('projectId', projectId)
        formData.append('file', file)

        const res = await fetch('/api/foundation/import', {
          method: 'POST',
          body: formData,
        })

        const json = await res.json().catch(() => null)
        if (!res.ok) {
          const message =
            (json && typeof json.error === 'string' && json.error) ||
            `Import failed (${res.status})`
          throw new Error(message)
        }

        const proposed = (json?.data?.proposed ?? null) as FoundationContent | null
        if (!proposed) {
          throw new Error('The server did not return a proposed Foundation.')
        }

        onResult(proposed, 'import_finished')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Import failed.')
      } finally {
        setIsProcessing(false)
      }
    },
    [projectId, onResult]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
      // Reset so selecting the same file again still triggers onChange
      if (inputRef.current) inputRef.current.value = ''
    },
    [handleFile]
  )

  if (isProcessing) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Reading your Foundation document…</span>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setIsDragging(false)
        }}
        onDrop={handleDrop}
        className={`flex flex-col items-center gap-3 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
          isDragging
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 bg-white hover:border-gray-400'
        }`}
      >
        <FileCheck className="h-8 w-8 text-blue-500" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-gray-900">
            Drop your finished Foundation document here
          </p>
          <p className="mt-1 text-xs text-gray-500">
            PDF, Word, or Excel · max 50MB
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          Browse files
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTR}
          onChange={handleSelect}
          className="hidden"
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <X className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-gray-500 underline-offset-2 hover:text-gray-700 hover:underline"
        >
          Pick a different way to start
        </button>
      )}
    </div>
  )
}
