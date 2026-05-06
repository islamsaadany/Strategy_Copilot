'use client'

import { Play, RotateCcw, Check, Clock, Edit2 } from 'lucide-react'

interface SwotSessionButtonProps {
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  status: 'not_started' | 'in_progress' | 'completed'
  answeredCount: number
  totalQuestions: number
  onClick: () => void
}

const CATEGORY_CONFIG = {
  strengths: {
    label: 'Strengths',
    color: 'emerald',
    bgClass: 'bg-emerald-50 hover:bg-emerald-100',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-700',
    iconBgClass: 'bg-emerald-100',
  },
  weaknesses: {
    label: 'Weaknesses',
    color: 'red',
    bgClass: 'bg-red-50 hover:bg-red-100',
    borderClass: 'border-red-200',
    textClass: 'text-red-700',
    iconBgClass: 'bg-red-100',
  },
  opportunities: {
    label: 'Opportunities',
    color: 'blue',
    bgClass: 'bg-blue-50 hover:bg-blue-100',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
    iconBgClass: 'bg-blue-100',
  },
  threats: {
    label: 'Threats',
    color: 'amber',
    bgClass: 'bg-amber-50 hover:bg-amber-100',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
    iconBgClass: 'bg-amber-100',
  },
}

export function SwotSessionButton({
  category,
  status,
  answeredCount,
  totalQuestions,
  onClick,
}: SwotSessionButtonProps) {
  const config = CATEGORY_CONFIG[category]

  const getStatusIcon = () => {
    switch (status) {
      case 'not_started':
        return <Play className="h-4 w-4" />
      case 'in_progress':
        return <Clock className="h-4 w-4" />
      case 'completed':
        return <Check className="h-4 w-4" />
    }
  }

  const getStatusText = () => {
    switch (status) {
      case 'not_started':
        return 'Start'
      case 'in_progress':
        return 'Continue'
      case 'completed':
        return 'View/Edit'
    }
  }

  const getStatusBadge = () => {
    switch (status) {
      case 'not_started':
        return (
          <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
            Not started
          </span>
        )
      case 'in_progress':
        return (
          <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">
            {answeredCount}/{totalQuestions} answered
          </span>
        )
      case 'completed':
        return (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
            <Check className="mr-1 h-3 w-3" />
            Complete
          </span>
        )
    }
  }

  return (
    <button
      onClick={onClick}
      className={`group flex w-full items-center justify-between rounded-lg border p-3 transition-all ${config.bgClass} ${config.borderClass}`}
    >
      <div className="flex items-center gap-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${config.iconBgClass}`}>
          <span className={`text-sm font-semibold ${config.textClass}`}>
            {category.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="text-left">
          <p className={`font-medium ${config.textClass}`}>{config.label}</p>
          <div className="mt-0.5">{getStatusBadge()}</div>
        </div>
      </div>

      <div
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
          status === 'completed'
            ? 'bg-white text-gray-600 group-hover:bg-gray-100'
            : status === 'in_progress'
            ? 'bg-yellow-500 text-white group-hover:bg-yellow-600'
            : 'bg-white text-gray-700 group-hover:bg-gray-100'
        }`}
      >
        {getStatusIcon()}
        <span>{getStatusText()}</span>
      </div>
    </button>
  )
}

// Compact version for inline use
export function SwotSessionButtonCompact({
  category,
  status,
  answeredCount,
  totalQuestions,
  onClick,
}: SwotSessionButtonProps) {
  const config = CATEGORY_CONFIG[category]

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-all ${config.bgClass} ${config.borderClass}`}
    >
      {status === 'completed' ? (
        <>
          <Check className={`h-4 w-4 ${config.textClass}`} />
          <span className={config.textClass}>{answeredCount} answers</span>
          <Edit2 className="h-3 w-3 text-gray-400" />
        </>
      ) : status === 'in_progress' ? (
        <>
          <Clock className="h-4 w-4 text-yellow-600" />
          <span className="text-yellow-700">{answeredCount}/{totalQuestions}</span>
        </>
      ) : (
        <>
          <Play className={`h-4 w-4 ${config.textClass}`} />
          <span className={config.textClass}>Start</span>
        </>
      )}
    </button>
  )
}
