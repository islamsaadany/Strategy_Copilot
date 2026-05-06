'use client'

import { Check, RefreshCw, X } from 'lucide-react'

/**
 * ApproveGate has two modes:
 *
 * - per-element: shown after the assistant proposes a single field/element
 *   (e.g., one Foundation element during the answer-questions road).
 *   Buttons: Approve · Try again
 *
 * - single-package: shown after a one-shot proposal covering all elements
 *   at once (upload-raw, template, import-finished roads).
 *   Buttons: Approve as v1
 *
 * Once approved, the chat shell's onApprove handler is responsible for
 * calling the commit-version API. This component is presentation-only.
 */

interface PerElementProps {
  mode: 'per-element'
  onApprove: () => void
  onRetry: () => void
  approving?: boolean
  disabled?: boolean
  approveLabel?: string
  retryLabel?: string
}

interface SinglePackageProps {
  mode: 'single-package'
  onApprove: () => void
  onCancel?: () => void
  approving?: boolean
  disabled?: boolean
  approveLabel?: string
  cancelLabel?: string
}

type ApproveGateProps = PerElementProps | SinglePackageProps

export function ApproveGate(props: ApproveGateProps) {
  const approving = props.approving ?? false
  const disabled = props.disabled ?? false

  if (props.mode === 'per-element') {
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={props.onApprove}
          disabled={disabled || approving}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {props.approveLabel ?? 'Approve'}
        </button>
        <button
          type="button"
          onClick={props.onRetry}
          disabled={disabled || approving}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {props.retryLabel ?? 'Try again'}
        </button>
      </div>
    )
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={props.onApprove}
        disabled={disabled || approving}
        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Check className="h-4 w-4" aria-hidden="true" />
        {props.approveLabel ?? 'Approve as v1'}
      </button>
      {props.onCancel && (
        <button
          type="button"
          onClick={props.onCancel}
          disabled={disabled || approving}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          {props.cancelLabel ?? 'Cancel'}
        </button>
      )}
    </div>
  )
}
