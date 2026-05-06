'use client'

import { useState, useEffect, useRef } from 'react'

interface EditableAnswerProps {
  suggestedAnswer: string
  onSave: (answer: string) => void
  onReject: () => void
}

export function EditableAnswer({
  suggestedAnswer,
  onSave,
  onReject,
}: EditableAnswerProps) {
  const [answer, setAnswer] = useState(suggestedAnswer)
  const [isEditing, setIsEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setAnswer(suggestedAnswer)
  }, [suggestedAnswer])

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      )
    }
  }, [isEditing])

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleSave = () => {
    if (answer.trim()) {
      onSave(answer.trim())
    }
  }

  const handleReject = () => {
    onReject()
  }

  return (
    <div className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden">
      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
        <span className="text-sm">✨</span>
        <span className="text-sm font-medium text-slate-700">Suggested Answer</span>
        <span className="text-xs text-slate-500 ml-auto">You can edit this</span>
      </div>

      <div className="p-3">
        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full min-h-[100px] p-3 text-sm border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
            placeholder="Edit your answer..."
          />
        ) : (
          <div
            className="p-3 bg-white rounded-lg border border-slate-200 text-sm text-slate-700 whitespace-pre-wrap cursor-pointer hover:border-indigo-300 transition-colors"
            onClick={handleEdit}
          >
            {answer}
          </div>
        )}
      </div>

      <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
        <button
          onClick={handleSave}
          className="px-4 py-1.5 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Save
        </button>

        {!isEditing && (
          <button
            onClick={handleEdit}
            className="px-4 py-1.5 text-sm font-medium bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </button>
        )}

        <button
          onClick={handleReject}
          className="px-4 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 ml-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Reject
        </button>
      </div>
    </div>
  )
}
