'use client'

import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react'

interface ValidationWarning {
  type: 'coverage' | 'internal_external' | 'specificity' | 'recency'
  message: string
  severity: 'low' | 'medium' | 'high'
}

interface DocumentValidationAlertProps {
  warnings: ValidationWarning[]
  onDismiss?: (type: string) => void
  onGenerateAnyway?: () => void
  isGenerating?: boolean
}

const SEVERITY_CONFIG = {
  high: {
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    textClass: 'text-red-700',
    icon: AlertCircle,
  },
  medium: {
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
    icon: AlertTriangle,
  },
  low: {
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
    icon: Info,
  },
}

export function DocumentValidationAlert({
  warnings,
  onDismiss,
  onGenerateAnyway,
  isGenerating = false,
}: DocumentValidationAlertProps) {
  if (warnings.length === 0) return null

  // Group by severity for display
  const highWarnings = warnings.filter((w) => w.severity === 'high')
  const mediumWarnings = warnings.filter((w) => w.severity === 'medium')
  const lowWarnings = warnings.filter((w) => w.severity === 'low')

  // Get the highest severity for the main alert
  const mainSeverity = highWarnings.length > 0 ? 'high' : mediumWarnings.length > 0 ? 'medium' : 'low'
  const config = SEVERITY_CONFIG[mainSeverity]
  const Icon = config.icon

  return (
    <div className={`rounded-lg border ${config.borderClass} ${config.bgClass} p-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`h-5 w-5 flex-shrink-0 mt-0.5 ${config.textClass}`} />
        <div className="flex-1 min-w-0">
          <h4 className={`font-medium ${config.textClass}`}>
            Document Analysis Feedback
          </h4>

          <ul className="mt-2 space-y-1">
            {warnings.map((warning, idx) => {
              const warnConfig = SEVERITY_CONFIG[warning.severity]
              return (
                <li
                  key={`${warning.type}-${idx}`}
                  className={`flex items-start gap-2 text-sm ${warnConfig.textClass}`}
                >
                  <span className="mt-1">•</span>
                  <span className="flex-1">{warning.message}</span>
                  {onDismiss && (
                    <button
                      onClick={() => onDismiss(warning.type)}
                      className="flex-shrink-0 rounded p-0.5 hover:bg-white/50"
                      title="Dismiss"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>

          {onGenerateAnyway && (
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={onGenerateAnyway}
                disabled={isGenerating}
                className={`text-sm font-medium ${config.textClass} hover:underline disabled:opacity-50`}
              >
                {isGenerating ? 'Generating...' : 'Generate Anyway →'}
              </button>
              <span className="text-xs text-gray-500">
                (Results may be less comprehensive)
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Compact inline version for header/toolbar
export function DocumentValidationBadge({
  warningCount,
  highestSeverity,
  onClick,
}: {
  warningCount: number
  highestSeverity: 'low' | 'medium' | 'high'
  onClick?: () => void
}) {
  if (warningCount === 0) return null

  const config = SEVERITY_CONFIG[highestSeverity]
  const Icon = config.icon

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.bgClass} ${config.textClass}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{warningCount} {warningCount === 1 ? 'warning' : 'warnings'}</span>
    </button>
  )
}
