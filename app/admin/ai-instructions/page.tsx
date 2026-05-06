'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AIInstruction {
  id: string
  key: string
  title: string
  description: string | null
  content: string
  isActive: boolean
  version: number
  createdAt: string
  updatedAt: string
  updatedById: string | null
}

interface HistoryEntry {
  id: string
  key: string
  version: number
  changeType: string
  changeNote: string | null
  createdAt: string
  changedById: string
}

export default function AIInstructionsPage() {
  const router = useRouter()
  const [instructions, setInstructions] = useState<AIInstruction[]>([])
  const [selectedInstruction, setSelectedInstruction] = useState<AIInstruction | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [canEdit, setCanEdit] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isSeeding, setIsSeeding] = useState(false)
  const [editedContent, setEditedContent] = useState('')
  const [changeNote, setChangeNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    fetchInstructions()
  }, [])

  const fetchInstructions = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await fetch('/api/ai-instructions')
      const data = await response.json()

      if (data.success) {
        setInstructions(data.data.instructions)
        setCanEdit(data.data.canEdit)
      } else {
        if (response.status === 403) {
          router.push('/admin')
          return
        }
        setError(data.error || 'Failed to fetch instructions')
      }
    } catch (err) {
      setError('Failed to fetch instructions')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchInstruction = async (key: string) => {
    try {
      setError(null)
      const response = await fetch(`/api/ai-instructions/${key}`)
      const data = await response.json()

      if (data.success) {
        setSelectedInstruction(data.data.instruction)
        setHistory(data.data.history)
        setEditedContent(data.data.instruction.content)
        setChangeNote('')
      } else {
        setError(data.error || 'Failed to fetch instruction')
      }
    } catch (err) {
      setError('Failed to fetch instruction')
    }
  }

  const seedInstructions = async () => {
    try {
      setIsSeeding(true)
      setError(null)
      const response = await fetch('/api/ai-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed' }),
      })
      const data = await response.json()

      if (data.success) {
        setSuccess('Instructions seeded successfully')
        fetchInstructions()
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to seed instructions')
      }
    } catch (err) {
      setError('Failed to seed instructions')
    } finally {
      setIsSeeding(false)
    }
  }

  const saveInstruction = async () => {
    if (!selectedInstruction) return

    try {
      setIsSaving(true)
      setError(null)
      const response = await fetch(`/api/ai-instructions/${selectedInstruction.key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editedContent,
          changeNote: changeNote || undefined,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setSuccess('Instruction saved successfully')
        fetchInstructions()
        fetchInstruction(selectedInstruction.key)
        setChangeNote('')
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to save instruction')
      }
    } catch (err) {
      setError('Failed to save instruction')
    } finally {
      setIsSaving(false)
    }
  }

  const resetInstruction = async () => {
    if (!selectedInstruction) return
    if (!confirm('Are you sure you want to reset this instruction to its default value? This action can be undone by viewing the history.')) {
      return
    }

    try {
      setIsSaving(true)
      setError(null)
      const response = await fetch(`/api/ai-instructions/${selectedInstruction.key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      })
      const data = await response.json()

      if (data.success) {
        setSuccess('Instruction reset to default successfully')
        fetchInstructions()
        fetchInstruction(selectedInstruction.key)
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to reset instruction')
      }
    } catch (err) {
      setError('Failed to reset instruction')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleActive = async () => {
    if (!selectedInstruction) return

    try {
      setIsSaving(true)
      setError(null)
      const response = await fetch(`/api/ai-instructions/${selectedInstruction.key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isActive: !selectedInstruction.isActive,
          changeNote: selectedInstruction.isActive ? 'Deactivated instruction' : 'Activated instruction',
        }),
      })
      const data = await response.json()

      if (data.success) {
        setSuccess(`Instruction ${selectedInstruction.isActive ? 'deactivated' : 'activated'} successfully`)
        fetchInstructions()
        fetchInstruction(selectedInstruction.key)
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to toggle instruction')
      }
    } catch (err) {
      setError('Failed to toggle instruction')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
          <svg className="animate-spin h-6 w-6 text-indigo-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Instructions</h1>
          <p className="text-slate-500 mt-1">
            Customize the AI instructions used for content generation. Only Super Users can edit these.
          </p>
        </div>
        {canEdit && instructions.length === 0 && (
          <button
            onClick={seedInstructions}
            disabled={isSeeding}
            className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {isSeeding ? 'Seeding...' : 'Seed Default Instructions'}
          </button>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-red-700">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-700">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <p className="text-green-700">{success}</p>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Instructions List */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-900 mb-4">Instructions</h2>
          {instructions.length === 0 ? (
            <div className="text-center py-8">
              <svg className="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-slate-500 text-sm">No instructions found</p>
              {canEdit && (
                <button
                  onClick={seedInstructions}
                  disabled={isSeeding}
                  className="mt-3 text-sm text-indigo-600 hover:text-indigo-700"
                >
                  {isSeeding ? 'Seeding...' : 'Seed from defaults'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {instructions.map((instruction) => (
                <button
                  key={instruction.id}
                  onClick={() => fetchInstruction(instruction.key)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedInstruction?.key === instruction.key
                      ? 'bg-indigo-50 border border-indigo-200'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900">{instruction.title}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        instruction.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {instruction.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">v{instruction.version}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Editor */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4">
          {selectedInstruction ? (
            <div className="space-y-4">
              {/* Editor Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">{selectedInstruction.title}</h2>
                  <p className="text-sm text-slate-500">{selectedInstruction.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-500">v{selectedInstruction.version}</span>
                  {canEdit && (
                    <>
                      <button
                        onClick={toggleActive}
                        disabled={isSaving}
                        className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                          selectedInstruction.isActive
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {selectedInstruction.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={resetInstruction}
                        disabled={isSaving}
                        className="px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                      >
                        Reset to Default
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Content Editor */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Instruction Content (JSON)
                </label>
                <textarea
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  disabled={!canEdit}
                  className="w-full h-96 p-3 font-mono text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Enter JSON content..."
                />
              </div>

              {/* Change Note */}
              {canEdit && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Change Note (optional)
                  </label>
                  <input
                    type="text"
                    value={changeNote}
                    onChange={(e) => setChangeNote(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Describe what you changed..."
                  />
                </div>
              )}

              {/* Save Button */}
              {canEdit && (
                <div className="flex justify-end">
                  <button
                    onClick={saveInstruction}
                    disabled={isSaving || editedContent === selectedInstruction.content}
                    className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}

              {/* History */}
              {history.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-200">
                  <h3 className="font-medium text-slate-900 mb-3">Change History</h3>
                  <div className="space-y-2">
                    {history.map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-sm">
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              entry.changeType === 'created'
                                ? 'bg-green-100 text-green-700'
                                : entry.changeType === 'activated'
                                  ? 'bg-blue-100 text-blue-700'
                                  : entry.changeType === 'deactivated'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {entry.changeType}
                          </span>
                          <span className="text-slate-600">v{entry.version}</span>
                          {entry.changeNote && (
                            <span className="text-slate-500">- {entry.changeNote}</span>
                          )}
                        </div>
                        <span className="text-slate-400">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-96 text-center">
              <svg className="w-16 h-16 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="text-lg font-medium text-slate-900 mb-2">Select an instruction</h3>
              <p className="text-slate-500 max-w-sm">
                Choose an instruction from the list to view or edit its content
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
