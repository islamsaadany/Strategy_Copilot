'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
// StickyLogo removed - main Header already has the logo
import AIInstructionEditor from '@/components/admin/AIInstructionEditor'
import { FOUNDATION_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/foundation'
import { SWOT_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/swot'
import { MICRO_ANALYSIS_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/micro'
import { MACRO_ANALYSIS_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/macro'
import { CORPORATE_STRATEGY_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/corporate'
import { COMPETITIVE_STRATEGY_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/competitive'
import { DIRECTIONAL_STRATEGY_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/directional'
import {
  CORE_CAPABILITIES_INSTRUCTIONS,
  INTERNAL_PILLARS_INSTRUCTIONS,
  CROSS_CUTTING_ENABLERS_INSTRUCTIONS,
  UNIFIED_CATEGORIES,
  UNIFIED_INPUT_SOURCES,
  UNIFIED_STRUCTURE,
} from '@/lib/ai/prompts/instructions/capabilities'
import { TACTICAL_PLANS_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/tactical'
import { OBJECTIVES_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/objectives'
import { FUNCTIONAL_OBJECTIVES_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/functional-objectives'

type Phase = 'foundation' | 'swot' | 'micro' | 'macro' | 'corporate' | 'competitive' | 'directional' | 'capabilities' | 'tactical' | 'objectives' | 'functional'

const phases: { id: Phase; name: string; file: string }[] = [
  { id: 'foundation', name: 'Foundation', file: 'foundation.ts' },
  { id: 'swot', name: 'SWOT Analysis', file: 'swot.ts' },
  { id: 'micro', name: 'Micro (Porter)', file: 'micro.ts' },
  { id: 'macro', name: 'Macro (DESTEP)', file: 'macro.ts' },
  { id: 'corporate', name: 'Portfolio Strategy', file: 'corporate.ts' },
  { id: 'competitive', name: 'Competitive Strategy', file: 'competitive.ts' },
  { id: 'directional', name: 'Directional Strategy', file: 'directional.ts' },
  { id: 'capabilities', name: 'Core Capabilities', file: 'capabilities.ts' },
  { id: 'tactical', name: 'Tactical Plans', file: 'tactical.ts' },
  { id: 'objectives', name: 'Objectives', file: 'objectives.ts' },
  { id: 'functional', name: 'Functional Objectives', file: 'functional-objectives.ts' },
]

// Get instructions data for each phase
function getInstructionsData(phase: Phase): Record<string, unknown> {
  switch (phase) {
    case 'foundation':
      return FOUNDATION_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'swot':
      return SWOT_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'micro':
      return MICRO_ANALYSIS_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'macro':
      return MACRO_ANALYSIS_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'corporate':
      return CORPORATE_STRATEGY_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'competitive':
      return COMPETITIVE_STRATEGY_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'directional':
      return DIRECTIONAL_STRATEGY_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'capabilities':
      return {
        CORE_CAPABILITIES_INSTRUCTIONS,
        INTERNAL_PILLARS_INSTRUCTIONS,
        CROSS_CUTTING_ENABLERS_INSTRUCTIONS,
        UNIFIED_CATEGORIES,
        UNIFIED_INPUT_SOURCES,
        UNIFIED_STRUCTURE,
      } as unknown as Record<string, unknown>
    case 'tactical':
      return TACTICAL_PLANS_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'objectives':
      return OBJECTIVES_INSTRUCTIONS as unknown as Record<string, unknown>
    case 'functional':
      return FUNCTIONAL_OBJECTIVES_INSTRUCTIONS as unknown as Record<string, unknown>
    default:
      return {}
  }
}

export default function AIInstructionsPage() {
  const [activePhase, setActivePhase] = useState<Phase>('foundation')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingComponent, setEditingComponent] = useState<{ phase: string; component: string; title: string; content: unknown } | null>(null)
  const [seeding, setSeeding] = useState(false)
  const [seedMessage, setSeedMessage] = useState<string | null>(null)
  const { data: session, status } = useSession()
  const router = useRouter()

  const isAdmin = session?.user?.role === 'SUPER_USER'

  useEffect(() => {
    if (status === 'loading') return
    if (!session || !isAdmin) {
      router.replace('/')
    }
  }, [session, status, isAdmin, router])

  const openEditor = (phase: string, component: string, title: string, content: unknown) => {
    setEditingComponent({ phase, component, title, content })
    setEditorOpen(true)
  }

  const closeEditor = () => {
    setEditorOpen(false)
    setEditingComponent(null)
  }

  const handleSeedDatabase = async () => {
    if (!confirm('This will populate the database with all hardcoded AI instructions as version 1. Continue?')) return

    setSeeding(true)
    setSeedMessage(null)
    try {
      const response = await fetch('/api/ai-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed' }),
      })
      const data = await response.json()
      if (data.success) {
        setSeedMessage(`Success: ${data.message}`)
      } else {
        setSeedMessage(`Error: ${data.error}`)
      }
    } catch (err) {
      setSeedMessage('Error: Failed to seed database')
    } finally {
      setSeeding(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600"></div>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  const currentPhase = phases.find(p => p.id === activePhase)
  const instructionsData = getInstructionsData(activePhase)

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link href="/" className="text-sm text-slate-500 hover:text-slate-700 mb-2 inline-block">
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold text-slate-900">AI Instructions</h1>
              <p className="text-sm text-slate-500 mt-1">
                Source: <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">lib/ai/prompts/instructions/</code>
              </p>
            </div>
            <button
              onClick={handleSeedDatabase}
              disabled={seeding}
              className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {seeding ? 'Seeding...' : 'Seed Database'}
            </button>
          </div>
          {seedMessage && (
            <div className={`mt-3 text-sm px-3 py-2 rounded ${seedMessage.startsWith('Success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {seedMessage}
            </div>
          )}
        </div>
      </div>

      {/* Phase Navigation */}
      <div className="border-b border-slate-200 sticky top-0 bg-white z-10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex gap-1 overflow-x-auto py-2">
            {phases.map((phase) => (
              <button
                key={phase.id}
                onClick={() => setActivePhase(phase.id)}
                className={`px-3 py-1.5 text-sm font-medium rounded transition-colors whitespace-nowrap ${
                  activePhase === phase.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {phase.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* File Header */}
      <div className="max-w-6xl mx-auto px-6 py-4 border-b border-slate-100">
        <div className="font-mono text-sm text-slate-500">
          {currentPhase?.file}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        <InstructionsViewer
          data={instructionsData}
          phase={activePhase}
          onEdit={openEditor}
        />
      </div>

      {/* Editor Modal */}
      {editingComponent && (
        <AIInstructionEditor
          isOpen={editorOpen}
          onClose={closeEditor}
          phase={editingComponent.phase}
          component={editingComponent.component}
          componentTitle={editingComponent.title}
          initialContent={editingComponent.content}
        />
      )}
    </div>
  )
}

// ============================================
// Generic Instructions Viewer
// ============================================

type OnEditFn = (phase: string, component: string, title: string, content: unknown) => void

function InstructionsViewer({
  data,
  phase,
  onEdit
}: {
  data: Record<string, unknown>
  phase: string
  onEdit: OnEditFn
}) {
  return (
    <div className="space-y-8">
      {Object.entries(data).map(([key, value]) => (
        <Section
          key={key}
          title={formatKey(key)}
          phase={phase}
          componentKey={key}
          value={value}
          onEdit={onEdit}
        />
      ))}
    </div>
  )
}

// Check if value is a "component-level" object (has nested objects that should be individually editable)
function isComponentContainer(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  // Check if most of its children are objects (component-level container)
  const entries = Object.entries(value as Record<string, unknown>)
  const objectChildren = entries.filter(([, v]) =>
    typeof v === 'object' && v !== null && !Array.isArray(v)
  )
  // Debug logging
  console.log('isComponentContainer check:', {
    entriesCount: entries.length,
    objectChildrenCount: objectChildren.length,
    keys: entries.map(([k]) => k),
    objectKeys: objectChildren.map(([k]) => k),
    result: objectChildren.length >= 2
  })
  return objectChildren.length >= 2 // At least 2 nested objects = component container
}

function Section({
  title,
  phase,
  componentKey,
  value,
  onEdit
}: {
  title: string
  phase: string
  componentKey: string
  value: unknown
  onEdit: OnEditFn
}) {
  // If this is a component container (like "components" with "whoWeAre", "purpose", etc.)
  // render each child as a separate editable section
  if (isComponentContainer(value)) {
    return (
      <div className="pb-6 border-b border-slate-100 last:border-b-0">
        <h2 className="text-lg font-bold text-slate-900 mb-4">{title}</h2>
        <div className="space-y-6 ml-4">
          {Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) => (
            <div key={childKey} className="border-l-2 border-indigo-200 pl-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-indigo-900">{formatKey(childKey)}</h3>
                <button
                  onClick={() => onEdit(phase, childKey, formatKey(childKey), childValue)}
                  className="text-xs px-2 py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded transition-colors"
                >
                  Edit
                </button>
              </div>
              <div className="text-slate-700 text-sm">
                <ContentRenderer value={childValue} depth={0} />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Regular section with Edit button
  return (
    <div className="pb-6 border-b border-slate-100 last:border-b-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <button
          onClick={() => onEdit(phase, componentKey, title, value)}
          className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded transition-colors"
        >
          Edit
        </button>
      </div>
      <div className="text-slate-700 text-sm">
        <ContentRenderer value={value} depth={0} />
      </div>
    </div>
  )
}

function ContentRenderer({ value, depth }: { value: unknown; depth: number }) {
  // String
  if (typeof value === 'string') {
    return <p className="whitespace-pre-wrap mb-2">{value}</p>
  }

  // Number or boolean
  if (typeof value === 'number' || typeof value === 'boolean') {
    return <span className="font-mono text-sm">{String(value)}</span>
  }

  // Array
  if (Array.isArray(value)) {
    // Check if array of simple strings
    if (value.every(item => typeof item === 'string')) {
      return (
        <ul className="list-disc list-inside space-y-1 mb-3 ml-2">
          {value.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )
    }
    // Array of objects or mixed
    return (
      <div className="space-y-3 ml-2">
        {value.map((item, i) => (
          <div key={i} className="pl-3 border-l-2 border-slate-200">
            <ContentRenderer value={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    )
  }

  // Object
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value as Record<string, unknown>)
    return (
      <div className={depth > 0 ? 'ml-2 space-y-2' : 'space-y-3'}>
        {entries.map(([key, val]) => (
          <div key={key} className="mb-2">
            <span className="font-semibold text-slate-800">{formatKey(key)}:</span>
            {typeof val === 'string' && val.length < 200 ? (
              <span className="ml-2 text-slate-600">{val}</span>
            ) : (
              <div className="mt-1 ml-4">
                <ContentRenderer value={val} depth={depth + 1} />
              </div>
            )}
          </div>
        ))}
      </div>
    )
  }

  return null
}

// Convert camelCase/snake_case to Title Case
function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, str => str.toUpperCase())
    .trim()
}
