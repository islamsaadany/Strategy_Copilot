'use client'

import { useState } from 'react'

interface ResearchPromptData {
  promptTitle: string
  promptText: string
  framework: string
  companyName: string
  industry: string
}

interface ResearchPromptDownloadProps {
  researchPrompt: ResearchPromptData
  onContinue: () => void
  onWait: () => void
}

export function ResearchPromptDownload({
  researchPrompt,
  onContinue,
  onWait,
}: ResearchPromptDownloadProps) {
  const [copied, setCopied] = useState(false)

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(researchPrompt.promptText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <div className="bg-indigo-50 rounded-lg border border-indigo-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-indigo-100 border-b border-indigo-200">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔬</span>
          <span className="font-medium text-indigo-900">{researchPrompt.promptTitle}</span>
        </div>
        <p className="text-sm text-indigo-700 mt-1">
          Copy this prompt and use it with ChatGPT Deep Research, Perplexity, or any AI research tool
        </p>
      </div>

      <div className="p-4 space-y-4">
        {/* Context Info */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-indigo-600 font-medium">Company:</span>
            <span className="text-slate-700">{researchPrompt.companyName}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-indigo-600 font-medium">Industry:</span>
            <span className="text-slate-700">{researchPrompt.industry}</span>
          </div>
        </div>

        {/* Scrollable Text Area with Prompt */}
        <div className="relative">
          <textarea
            readOnly
            value={researchPrompt.promptText}
            className="w-full h-64 p-4 text-sm text-slate-800 bg-white border border-indigo-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono"
            style={{ whiteSpace: 'pre-wrap' }}
          />

          {/* Copy Button - Positioned at top right of textarea */}
          <button
            onClick={handleCopyPrompt}
            className={`absolute top-2 right-2 px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 flex items-center gap-2 ${
              copied
                ? 'bg-green-600 text-white'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {copied ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy Prompt
              </>
            )}
          </button>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-lg border border-indigo-200 p-3">
          <p className="text-sm font-medium text-indigo-700 mb-2">How to use:</p>
          <ol className="text-sm text-slate-600 space-y-1 list-decimal list-inside">
            <li>Copy the prompt above</li>
            <li>Paste it into ChatGPT Deep Research, Perplexity, or your preferred AI tool</li>
            <li>Review the generated research report</li>
            <li>Return here and use the insights to complete your analysis</li>
          </ol>
        </div>
      </div>

      {/* Continue or Wait */}
      <div className="px-4 py-3 bg-indigo-100 border-t border-indigo-200">
        <p className="text-sm text-indigo-800 mb-3">What would you like to do next?</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onContinue}
            className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
            Continue with questions
          </button>

          <button
            onClick={onWait}
            className="px-4 py-2 text-sm font-medium text-indigo-700 bg-white border border-indigo-300 rounded-lg hover:bg-indigo-50 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Wait for my research
          </button>
        </div>
      </div>
    </div>
  )
}
