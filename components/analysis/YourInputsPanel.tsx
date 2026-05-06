'use client'

import { useState } from 'react'
import { MessageSquare, FileText, Upload, Trash2, Eye, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react'
import { SwotSessionButton } from './SwotSessionButton'

interface UploadedFile {
  id: string
  fileName: string
  fileType: string
  fileSize: string
  uploadDate: string
}

interface SessionSummary {
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  status: 'not_started' | 'in_progress' | 'completed'
  answeredCount: number
  totalQuestions: number
  sessionId: string | null
}

interface YourInputsPanelProps {
  projectId: string
  files: UploadedFile[]
  sessionSummary: SessionSummary[]
  onStartSession: (category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats') => void
  onUploadFiles: () => void
  onDeleteFile: (file: UploadedFile) => void
  onViewFile?: (file: UploadedFile) => void
  validationWarnings?: { type: string; message: string; severity: 'low' | 'medium' | 'high' }[]
  onDismissWarning?: (type: string) => void
  isLoading?: boolean
}

export function YourInputsPanel({
  projectId,
  files,
  sessionSummary,
  onStartSession,
  onUploadFiles,
  onDeleteFile,
  onViewFile,
  validationWarnings = [],
  onDismissWarning,
  isLoading = false,
}: YourInputsPanelProps) {
  const [showGuidedSessions, setShowGuidedSessions] = useState(true)
  const [showDocuments, setShowDocuments] = useState(true)

  const totalGuidedAnswers = sessionSummary.reduce((acc, s) => acc + s.answeredCount, 0)
  const totalGuidedQuestions = sessionSummary.reduce((acc, s) => acc + s.totalQuestions, 0)
  const completedSessions = sessionSummary.filter((s) => s.status === 'completed').length

  const hasAnyInput = files.length > 0 || totalGuidedAnswers > 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <span className="text-xl">📥</span>
          Your Inputs
        </h3>
        {hasAnyInput && (
          <span className="text-sm text-gray-500">
            {totalGuidedAnswers > 0 && `${totalGuidedAnswers} answers`}
            {totalGuidedAnswers > 0 && files.length > 0 && ' + '}
            {files.length > 0 && `${files.length} ${files.length === 1 ? 'file' : 'files'}`}
          </span>
        )}
      </div>

      {/* Validation warnings */}
      {validationWarnings.length > 0 && (
        <div className="space-y-2">
          {validationWarnings.map((warning, idx) => (
            <div
              key={`${warning.type}-${idx}`}
              className={`flex items-start gap-2 rounded-lg px-4 py-3 ${
                warning.severity === 'high'
                  ? 'bg-red-50 text-red-700'
                  : warning.severity === 'medium'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-blue-50 text-blue-700'
              }`}
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p className="flex-1 text-sm">{warning.message}</p>
              {onDismissWarning && (
                <button
                  onClick={() => onDismissWarning(warning.type)}
                  className="text-sm font-medium hover:underline"
                >
                  Dismiss
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Guided Sessions Section */}
      <div className="rounded-lg border border-gray-200 overflow-hidden">
        <button
          onClick={() => setShowGuidedSessions(!showGuidedSessions)}
          className="flex w-full items-center justify-between bg-gray-50 px-4 py-3 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5 text-indigo-600" />
            <span className="font-medium text-gray-900">Guided Sessions</span>
            <span className="text-sm text-gray-500">
              {completedSessions}/{sessionSummary.length} complete
            </span>
          </div>
          {showGuidedSessions ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </button>

        {showGuidedSessions && (
          <div className="p-4 space-y-2">
            {sessionSummary.map((session) => (
              <SwotSessionButton
                key={session.category}
                category={session.category}
                status={session.status}
                answeredCount={session.answeredCount}
                totalQuestions={session.totalQuestions}
                onClick={() => onStartSession(session.category)}
              />
            ))}

            {totalGuidedAnswers === 0 && (
              <p className="text-center text-sm text-gray-500 py-2">
                Answer guided questions to help generate your SWOT analysis
              </p>
            )}
          </div>
        )}
      </div>

      {/* Uploaded Documents Section */}
      <div className="rounded-lg border border-gray-200 overflow-hidden">
        <button
          onClick={() => setShowDocuments(!showDocuments)}
          className="flex w-full items-center justify-between bg-gray-50 px-4 py-3 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-purple-600" />
            <span className="font-medium text-gray-900">Uploaded Documents</span>
            <span className="text-sm text-gray-500">
              {files.length} {files.length === 1 ? 'file' : 'files'}
            </span>
          </div>
          {showDocuments ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </button>

        {showDocuments && (
          <div className="p-4 space-y-2">
            {files.length > 0 ? (
              <>
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 flex-shrink-0 text-gray-400" />
                      <span className="truncate text-sm text-gray-700">{file.fileName}</span>
                      <span className="text-xs text-gray-400">({file.fileSize})</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {onViewFile && (
                        <button
                          onClick={() => onViewFile(file)}
                          className="rounded p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
                          title="View file"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteFile(file)}
                        className="rounded p-1.5 text-gray-400 hover:bg-red-100 hover:text-red-600"
                        title="Delete file"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <p className="text-center text-sm text-gray-500 py-2">
                No documents uploaded yet
              </p>
            )}

            <button
              onClick={onUploadFiles}
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 px-4 py-3 text-sm text-gray-600 hover:border-gray-400 hover:bg-gray-50 transition-colors"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Files</span>
            </button>
          </div>
        )}
      </div>

      {/* Input coverage hint */}
      {!hasAnyInput && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3">
          <p className="text-sm text-blue-700">
            <strong>Tip:</strong> You can generate SWOT analysis using guided sessions, uploaded documents, or both!
            Start with the guided questions for best results.
          </p>
        </div>
      )}
    </div>
  )
}
