'use client'

interface QuickReplyButton {
  id: string
  label: string
  icon?: string
  variant?: 'primary' | 'secondary' | 'outline'
}

interface QuickReplyButtonsProps {
  buttons: QuickReplyButton[]
  onSelect: (buttonId: string) => void
  disabled?: boolean
  loading?: string | null // ID of button that's loading
}

export function QuickReplyButtons({
  buttons,
  onSelect,
  disabled = false,
  loading = null,
}: QuickReplyButtonsProps) {
  const getButtonStyles = (variant: QuickReplyButton['variant'] = 'outline') => {
    const base = 'px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed'

    switch (variant) {
      case 'primary':
        return `${base} bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800`
      case 'secondary':
        return `${base} bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300`
      case 'outline':
      default:
        return `${base} border border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100`
    }
  }

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {buttons.map((button) => (
        <button
          key={button.id}
          onClick={() => onSelect(button.id)}
          disabled={disabled || loading !== null}
          className={getButtonStyles(button.variant)}
        >
          {loading === button.id ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Loading...</span>
            </>
          ) : (
            <>
              {button.icon && <span>{button.icon}</span>}
              <span>{button.label}</span>
            </>
          )}
        </button>
      ))}
    </div>
  )
}

// Pre-configured button sets for different stages
export const STAGE_1_BUTTONS: QuickReplyButton[] = [
  { id: 'help', label: 'Help me understand', icon: '💡', variant: 'outline' },
  { id: 'ready', label: "Ready to answer", icon: '✓', variant: 'primary' },
]

export const STAGE_2_BUTTONS: QuickReplyButton[] = [
  { id: 'explain-differently', label: 'Explain differently', icon: '🔄', variant: 'outline' },
  { id: 'answer-for-me', label: 'Answer for me', icon: '✨', variant: 'outline' },
  { id: 'deep-research', label: 'Deep research prompt', icon: '🔬', variant: 'outline' },
  { id: 'got-it', label: "Got it, I'll answer", icon: '✓', variant: 'primary' },
]

export const EDITABLE_ANSWER_BUTTONS: QuickReplyButton[] = [
  { id: 'save', label: 'Save', icon: '✓', variant: 'primary' },
  { id: 'edit', label: 'Edit', icon: '✏️', variant: 'secondary' },
  { id: 'reject', label: 'Reject', icon: '✕', variant: 'outline' },
]

export const RESEARCH_PROMPT_BUTTONS: QuickReplyButton[] = [
  { id: 'continue', label: 'Continue questions', icon: '→', variant: 'primary' },
  { id: 'wait', label: 'Wait for my research', icon: '⏸️', variant: 'outline' },
]
