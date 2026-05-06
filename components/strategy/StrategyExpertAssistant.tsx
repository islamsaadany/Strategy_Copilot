'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'

type StrategyStep = 'corporate' | 'competitive' | 'directional' | 'capabilities'

interface StrategyExpertAssistantProps {
  activeStep: StrategyStep
}

const STEP_TIPS: Record<StrategyStep, { label: string; description: string; tips: string[] }> = {
  corporate: {
    label: 'Portfolio Strategy',
    description: 'Evaluate your internal and external factors using IFE/EFE scoring. Higher weights mean more important factors.',
    tips: [
      'Weights should sum to 1.0',
      'Rate 1-4 (1=weak, 4=strong)',
      'Focus on factors from your SWOT',
      'IFE measures internal strengths/weaknesses',
      'EFE measures external opportunities/threats',
    ],
  },
  competitive: {
    label: 'Competitive Strategy',
    description: 'Determine your competitive focus across value disciplines. One discipline should be primary.',
    tips: [
      'Choose one primary discipline',
      'Allocations should sum to 100%',
      'Consider your IE Matrix position',
      'Operational Excellence = cost/efficiency leader',
      'Customer Intimacy = best total solution',
      'Product Leadership = best product innovation',
    ],
  },
  directional: {
    label: 'Directional Strategy',
    description: 'Identify, evaluate, and prioritize strategic directions based on your position and competitive focus.',
    tips: [
      'Build the case for and against each direction',
      'Score using Urgency, Importance, and Ease',
      'Distribute across 3 years',
      'Year 1: Quick wins + foundations',
      'Year 2: Growth + scale',
      'Year 3: Long-term positioning',
    ],
  },
  capabilities: {
    label: 'Strategic Capabilities',
    description: 'Define the capabilities needed to execute your strategies. Core (reactive), Pillars (proactive), and Cross-Cutting (enablers).',
    tips: [
      'Derive from SWOT weaknesses and hindering factors',
      'Include measures and tactics for Year 1',
      'Assign owners for accountability',
      'Core: gap-closing enablers',
      'Pillars: transformation initiatives',
      'Cross-Cutting: support layer',
    ],
  },
}

export function StrategyExpertAssistant({ activeStep }: StrategyExpertAssistantProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([])

  const info = STEP_TIPS[activeStep]

  const content = (
    <>
      {/* Floating Button */}
      {!isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-all hover:shadow-xl"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          <span className="text-sm font-medium">AI Assistant</span>
        </button>
      )}

      {/* Expanded Panel */}
      {isExpanded && (
        <div className="fixed bottom-6 right-6 z-50 w-[350px] h-[500px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Panel Header */}
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-purple-50">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <span className="text-sm font-bold text-slate-800">Strategy Assistant</span>
            </div>
            <button
              onClick={() => setIsExpanded(false)}
              className="p-1 hover:bg-white/50 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Contextual Tips */}
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="flex items-center gap-1.5 mb-1.5">
              <svg className="w-3.5 h-3.5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs font-bold text-slate-700">{info.label}</p>
            </div>
            <p className="text-xs text-slate-600 mb-2 leading-relaxed">{info.description}</p>
            <div className="space-y-0.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Tips</p>
              {info.tips.map((tip, i) => (
                <p key={i} className="text-[11px] text-slate-500 pl-2">• {tip}</p>
              ))}
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <p className="text-xs text-slate-400">Ask anything about this step...</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`text-xs rounded-lg p-2.5 ${
                msg.role === 'user' ? 'bg-indigo-50 text-indigo-800 ml-6' : 'bg-slate-50 text-slate-700 mr-6'
              }`}>
                {msg.content}
              </div>
            ))}
          </div>

          {/* Chat Input */}
          <div className="px-3 py-2.5 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask me anything..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && chatInput.trim()) {
                    setMessages(prev => [...prev, { role: 'user', content: chatInput.trim() }])
                    setChatInput('')
                    setTimeout(() => {
                      setMessages(prev => [...prev, {
                        role: 'ai',
                        content: 'Discussion mode is coming soon. For now, refer to the tips above and the Knowledge Hub for detailed guidance on each strategy component.',
                      }])
                    }, 500)
                  }
                }}
                className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                onClick={() => {
                  if (chatInput.trim()) {
                    setMessages(prev => [...prev, { role: 'user', content: chatInput.trim() }])
                    setChatInput('')
                    setTimeout(() => {
                      setMessages(prev => [...prev, {
                        role: 'ai',
                        content: 'Discussion mode is coming soon. For now, refer to the tips above and the Knowledge Hub for detailed guidance on each strategy component.',
                      }])
                    }, 500)
                  }
                }}
                className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )

  if (typeof window === 'undefined') return null
  return createPortal(content, document.body)
}
