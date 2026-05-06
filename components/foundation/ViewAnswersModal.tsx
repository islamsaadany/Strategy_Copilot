'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { type ParsedExpertData } from './ExpertModeUpload'

interface ViewAnswersModalProps {
  isOpen: boolean
  onClose: () => void
  parsedData: ParsedExpertData | null
}

const components = [
  { id: 'who-we-are', label: 'Who We Are' },
  { id: 'purpose', label: 'Purpose' },
  { id: 'winning-aspiration', label: 'Winning Aspiration' },
  { id: 'north-star', label: 'North Star' },
  { id: 'core-values', label: 'Core Values' }
]

export default function ViewAnswersModal({
  isOpen,
  onClose,
  parsedData
}: ViewAnswersModalProps) {
  const [activeTab, setActiveTab] = useState('who-we-are')

  if (!parsedData) return null

  // Map component IDs to the keys used in groupedAnswers
  const componentKeyMap: Record<string, string> = {
    'who-we-are': 'Who We Are',
    'purpose': 'Purpose',
    'winning-aspiration': 'Winning Aspiration',
    'north-star': 'North Star',
    'core-values': 'Core Values'
  }

  const activeAnswers = parsedData.groupedAnswers[componentKeyMap[activeTab]] || []

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      size="lg"
    >
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-800">View Interview Answers</h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 overflow-x-auto pb-2 border-b border-slate-200">
          {components.map(comp => {
            const answers = parsedData.groupedAnswers[componentKeyMap[comp.id]] || []
            const hasAnswers = answers.length > 0
            const isActive = activeTab === comp.id

            return (
              <button
                key={comp.id}
                onClick={() => setActiveTab(comp.id)}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap transition-colors relative ${
                  isActive
                    ? 'text-indigo-600 bg-indigo-50 border-b-2 border-indigo-600 -mb-[2px]'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  {comp.label}
                  {hasAnswers && (
                    <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center ${
                      isActive ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {answers.length}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="min-h-[300px] max-h-[400px] overflow-y-auto">
          {activeAnswers.length > 0 ? (
            <div className="space-y-4">
              {activeAnswers.map((answer, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 rounded-xl p-4 border border-slate-200"
                >
                  {/* Interviewee Header */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <span className="text-sm font-semibold text-indigo-600">
                      {answer.interviewTitle}
                    </span>
                  </div>

                  {/* Answer */}
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {answer.answer}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-[300px] text-center">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-slate-500 font-medium">No answers for this component</p>
              <p className="text-sm text-slate-400 mt-1">
                This component doesn't have any interview answers yet.
              </p>
            </div>
          )}
        </div>

        {/* Footer Stats */}
        <div className="mt-6 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-4">
              <span className="text-slate-500">
                <span className="font-semibold text-slate-700">{parsedData.stats.totalAnswers}</span> total answers
              </span>
              <span className="text-slate-500">
                <span className="font-semibold text-slate-700">{parsedData.stats.totalInterviewees}</span> interviewees
              </span>
            </div>
            <span className="text-slate-500">
              <span className="font-semibold text-emerald-600">{parsedData.stats.fillRate}%</span> fill rate
            </span>
          </div>
        </div>
      </div>
    </Modal>
  )
}
