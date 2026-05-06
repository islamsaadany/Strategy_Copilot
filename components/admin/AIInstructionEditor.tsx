'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { jsonToHtml } from '@/lib/utils/jsonToHtml'

// Dynamically import RichTextEditor to avoid SSR issues
const RichTextEditor = dynamic(() => import('@/components/ui/RichTextEditor'), {
  ssr: false,
  loading: () => <div className="h-[300px] bg-slate-100 animate-pulse rounded-lg" />,
})

interface Version {
  id: string
  version: number
  content: any
  isActive: boolean
  changeNote: string
  createdAt: string
  user: {
    firstName: string | null
    lastName: string | null
    email: string
  }
}

interface AIInstructionEditorProps {
  isOpen: boolean
  onClose: () => void
  phase: string
  component: string
  componentTitle: string
  initialContent?: unknown
}

export default function AIInstructionEditor({
  isOpen,
  onClose,
  phase,
  component,
  componentTitle,
  initialContent,
}: AIInstructionEditorProps) {
  const [htmlContent, setHtmlContent] = useState('')
  const [originalJson, setOriginalJson] = useState<any>(null)
  const [changeNote, setChangeNote] = useState('')
  const [versions, setVersions] = useState<Version[]>([])
  const [activeVersion, setActiveVersion] = useState<Version | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [converting, setConverting] = useState(false)
  const [showVersionHistory, setShowVersionHistory] = useState(false)
  const [showJsonPreview, setShowJsonPreview] = useState(false)
  const [previewJson, setPreviewJson] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && phase && component) {
      fetchComponentData()
    }
  }, [isOpen, phase, component])

  const fetchComponentData = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ai-instructions/${phase}/${component}`)
      const data = await response.json()

      if (data.success) {
        setVersions(data.data.versions)
        setActiveVersion(data.data.activeVersion)
        const content = data.data.activeVersion?.content
        setOriginalJson(content)
        setHtmlContent(jsonToHtml(content))
      } else if (response.status === 404 && initialContent !== undefined) {
        setVersions([])
        setActiveVersion(null)
        setOriginalJson(initialContent)
        setHtmlContent(jsonToHtml(initialContent))
        setError(null)
      } else {
        setError(data.error || 'Failed to fetch component data')
      }
    } catch (err) {
      if (initialContent !== undefined) {
        setVersions([])
        setActiveVersion(null)
        setOriginalJson(initialContent)
        setHtmlContent(jsonToHtml(initialContent))
      } else {
        setError('Failed to fetch component data')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleConvertAndPreview = async () => {
    if (!changeNote.trim()) {
      setError('Change note is required')
      return
    }

    setConverting(true)
    setError(null)

    try {
      const response = await fetch('/api/ai-instructions/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html: htmlContent,
          originalJson,
          phase,
          component,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setPreviewJson(data.data.preview)
        setShowJsonPreview(true)
      } else {
        setError(data.error || 'Failed to convert content')
      }
    } catch (err) {
      setError('Failed to convert content')
    } finally {
      setConverting(false)
    }
  }

  const handleSave = async (syncToFile: boolean) => {
    setSaving(true)
    setError(null)

    try {
      const parsedJson = JSON.parse(previewJson)

      const response = await fetch(`/api/ai-instructions/${phase}/${component}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: parsedJson,
          changeNote: changeNote.trim(),
          syncToFile,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccessMessage(data.message)
        setChangeNote('')
        setShowJsonPreview(false)
        await fetchComponentData()
        setTimeout(() => setSuccessMessage(null), 3000)
      } else {
        setError(data.error || 'Failed to save')
      }
    } catch (err) {
      setError('Failed to save changes. JSON may be invalid.')
    } finally {
      setSaving(false)
    }
  }

  const handleActivateVersion = async (version: number) => {
    setSaving(true)
    setError(null)

    try {
      const response = await fetch(`/api/ai-instructions/${phase}/${component}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccessMessage(data.message)
        await fetchComponentData()
        setTimeout(() => setSuccessMessage(null), 3000)
      } else {
        setError(data.error || 'Failed to activate version')
      }
    } catch (err) {
      setError('Failed to activate version')
    } finally {
      setSaving(false)
    }
  }

  const loadVersionContent = (version: Version) => {
    setOriginalJson(version.content)
    setHtmlContent(jsonToHtml(version.content))
    setShowJsonPreview(false)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Edit AI Instruction</h2>
            <p className="text-sm text-slate-500">
              {phase} / {componentTitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowVersionHistory(!showVersionHistory)}
              className="px-3 py-1.5 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              {showVersionHistory ? 'Hide History' : 'Show History'}
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="mx-6 mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm">
            {successMessage}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Editor */}
          <div className={`flex-1 flex flex-col p-6 overflow-y-auto ${showVersionHistory ? 'w-2/3' : 'w-full'}`}>
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : showJsonPreview ? (
              // JSON Preview Mode
              <>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">Preview Converted JSON</h3>
                    <p className="text-sm text-slate-500">Review the structure before saving</p>
                  </div>
                  <button
                    onClick={() => setShowJsonPreview(false)}
                    className="text-sm text-indigo-600 hover:text-indigo-800"
                  >
                    &larr; Back to Editor
                  </button>
                </div>
                <textarea
                  value={previewJson}
                  onChange={(e) => setPreviewJson(e.target.value)}
                  className="flex-1 min-h-[400px] font-mono text-sm bg-slate-900 text-slate-100 p-4 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  spellCheck={false}
                />
                <p className="text-xs text-slate-500 mt-2">
                  You can edit the JSON directly if needed before saving.
                </p>
              </>
            ) : (
              // Rich Text Editor Mode
              <>
                {/* Active Version Info */}
                {activeVersion && (
                  <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
                    <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-medium">
                      Active: v{activeVersion.version}
                    </span>
                    <span>Last synced by {activeVersion.user.firstName || activeVersion.user.email}</span>
                  </div>
                )}

                {/* Rich Text Editor */}
                <div className="flex-1">
                  <RichTextEditor
                    content={htmlContent}
                    onChange={setHtmlContent}
                    placeholder="Edit the instruction content..."
                  />
                </div>

                {/* Change Note */}
                <div className="mt-6 pt-4 border-t border-slate-200">
                  <label className="text-sm font-medium text-slate-700 mb-2 block">
                    Change Note <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={changeNote}
                    onChange={(e) => setChangeNote(e.target.value)}
                    placeholder="Describe the reason for this change..."
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            )}
          </div>

          {/* Version History Panel */}
          {showVersionHistory && (
            <div className="w-1/3 border-l border-slate-200 bg-slate-50 p-4 overflow-y-auto">
              <h3 className="font-bold text-slate-900 mb-4">Version History</h3>
              <div className="space-y-3">
                {versions.length === 0 ? (
                  <p className="text-sm text-slate-500">No versions yet. Save to create the first version.</p>
                ) : (
                  versions.map((version) => (
                    <div
                      key={version.id}
                      className={`p-3 rounded-lg border ${
                        version.isActive
                          ? 'bg-green-50 border-green-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-slate-900">v{version.version}</span>
                        {version.isActive && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mb-1">{version.changeNote}</p>
                      <p className="text-xs text-slate-400">
                        {version.user.firstName || version.user.email} - {new Date(version.createdAt).toLocaleDateString()}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => loadVersionContent(version)}
                          className="text-xs text-indigo-600 hover:text-indigo-800"
                        >
                          Load
                        </button>
                        {!version.isActive && (
                          <button
                            onClick={() => handleActivateVersion(version.version)}
                            className="text-xs text-green-600 hover:text-green-800"
                            disabled={saving}
                          >
                            Activate & Sync
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            {showJsonPreview
              ? 'Review the JSON structure, then save to database or sync to codebase.'
              : 'Edit content, then click Preview to convert to JSON structure.'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            {showJsonPreview ? (
              <>
                <button
                  onClick={() => handleSave(false)}
                  disabled={saving}
                  className="px-4 py-2 text-sm bg-slate-200 hover:bg-slate-300 rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save as Draft'}
                </button>
                <button
                  onClick={() => handleSave(true)}
                  disabled={saving}
                  className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save & Sync to Codebase'}
                </button>
              </>
            ) : (
              <button
                onClick={handleConvertAndPreview}
                disabled={converting || loading}
                className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {converting ? 'Converting...' : 'Preview & Save'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
