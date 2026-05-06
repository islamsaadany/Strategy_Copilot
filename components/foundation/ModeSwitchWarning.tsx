'use client'

interface ModeSwitchWarningProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  fromMode: 'expert' | 'copilot'
  toMode: 'expert' | 'copilot'
  hasExistingContent: boolean
}

export default function ModeSwitchWarning({
  isOpen,
  onClose,
  onConfirm,
  fromMode,
  toMode,
  hasExistingContent,
}: ModeSwitchWarningProps) {
  if (!isOpen) return null

  const fromLabel = fromMode === 'expert' ? 'Expert Mode' : 'Copilot Mode'
  const toLabel = toMode === 'expert' ? 'Expert Mode' : 'Copilot Mode'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-[10001]"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-[10002] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Switch to {toLabel}?</h3>
                <p className="text-sm text-slate-500">You have existing content from {fromLabel}</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {hasExistingContent && (
              <div className="bg-amber-50 rounded-xl p-4 mb-4">
                <p className="text-sm text-amber-800">
                  <strong>Note:</strong> Switching modes will not delete your existing content.
                  Your current Foundation draft will be preserved.
                </p>
              </div>
            )}

            <div className="space-y-3">
              {toMode === 'expert' ? (
                <>
                  <p className="text-sm text-slate-600">
                    In <strong>Expert Mode</strong>, you will:
                  </p>
                  <ul className="text-sm text-slate-600 list-disc list-inside space-y-1 ml-2">
                    <li>Download an interview template</li>
                    <li>Fill it with client interview data</li>
                    <li>Upload for AI to synthesize into Foundation content</li>
                  </ul>
                </>
              ) : (
                <>
                  <p className="text-sm text-slate-600">
                    In <strong>Copilot Mode</strong>, you will:
                  </p>
                  <ul className="text-sm text-slate-600 list-disc list-inside space-y-1 ml-2">
                    <li>Answer guided questions for each component</li>
                    <li>AI generates content based on your answers</li>
                    <li>Work through components one at a time</li>
                  </ul>
                </>
              )}
            </div>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700">
                <strong>Tip:</strong> You can use both modes! Generate some components with Expert Mode
                and refine others with Copilot. The choice is per-session, not permanent.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="p-6 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Switch to {toLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
