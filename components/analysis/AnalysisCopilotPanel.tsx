'use client'

import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { EditableAnswer } from '@/components/chat/EditableAnswer'

// ─── Type Definitions ───────────────────────────────────────────────────────

type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
type ViewState = 'chat' | 'summary' | 'generating' | 'review' | 'error'
type GuidedPhase = 'swot' | 'micro-macro-prompt' | 'micro' | 'macro' | 'functional-prompt' | 'functional-no-departments' | 'functional' | 'documents' | 'generate'
type ExpertStep = 'upload' | 'validating' | 'validation-report' | 'gap-resolution' | 'generating' | 'complete'
type CategoryStates = Record<SwotCategory, 'not_started' | 'in_progress' | 'completed'>

type ChatMessage = {
  id: string
  type: 'copilot' | 'user' | 'tip' | 'explanation' | 'waiting' | 'system'
  content: string
  examples?: string[]
  showHelpButton?: boolean
}

type MicroMacroStage = 'question' | 'explanation' | 'ai-explaining' | 'answer-for-me' | 'answer-loading' | 'research-prompt' | 'research-loading' | 'waiting-input'

interface Question {
  id: string
  text: string
  answer: string
  examples?: string[]
}

interface UploadedFile {
  id: string
  fileName: string
  fileSize: string
}

interface Department {
  id: string
  name: string
  description: string
}

interface AnalysisCopilotPanelProps {
  isOpen: boolean
  onClose: () => void
  mode: 'guided' | 'expert'
  projectId: string
  onGenerateComplete: () => void
  existingFiles?: UploadedFile[]
  onFilesChange?: () => void
  categoryStates?: Record<SwotCategory, 'not_started' | 'in_progress' | 'completed'>
  departments?: Department[]
  onPhaseChange?: (phase: GuidedPhase, category?: SwotCategory) => void
  reviseCategory?: SwotCategory | null
  initialPhase?: 'micro' | 'macro' | null
  hasMicroData?: boolean
  hasMacroData?: boolean
  hasFunctionalData?: boolean
}

// ─── SWOT Questions ─────────────────────────────────────────────────────────

const SWOT_QUESTIONS: Record<SwotCategory, { text: string; examples: string[] }[]> = {
  strengths: [
    {
      text: "What do customers consistently praise about your organization?",
      examples: [
        "Customers often mention our fast response times and personalized service",
        "Our product quality consistently receives 5-star reviews",
        "Clients appreciate our deep industry expertise and consultative approach"
      ]
    },
    {
      text: "What unique resources or capabilities do you have that competitors lack?",
      examples: [
        "We have proprietary technology that reduces processing time by 60%",
        "Our team includes former industry leaders with 50+ years combined experience",
        "We own exclusive distribution rights in key markets"
      ]
    },
    {
      text: "What do you do better than anyone else in your market?",
      examples: [
        "We deliver custom solutions faster than any competitor - 2 weeks vs industry average of 6",
        "Our customer retention rate is 95%, highest in the industry",
        "We're the only provider offering 24/7 support with guaranteed 1-hour response"
      ]
    },
    {
      text: "What advantages come from your history, relationships, or location?",
      examples: [
        "30 years of trusted relationships with key suppliers gives us priority access",
        "Our headquarters location provides tax advantages and talent pool access",
        "Being family-owned allows us to make long-term decisions without quarterly pressure"
      ]
    }
  ],
  weaknesses: [
    {
      text: "What do customers complain about or wish you did better?",
      examples: [
        "Customers sometimes mention our pricing is higher than budget alternatives",
        "Our mobile app gets complaints about limited functionality",
        "Some clients wish we had more locations for in-person support"
      ]
    },
    {
      text: "What resources or capabilities are you lacking compared to competitors?",
      examples: [
        "We don't have the marketing budget of larger competitors",
        "Our technology stack is older and needs modernization",
        "We lack presence in international markets where competitors are growing"
      ]
    },
    {
      text: "What internal processes cause the most friction or delays?",
      examples: [
        "Our approval process requires too many sign-offs, slowing decisions",
        "Manual data entry creates errors and wastes 20+ hours weekly",
        "Silos between departments cause communication breakdowns"
      ]
    },
    {
      text: "Where do you typically lose deals or customers, and why?",
      examples: [
        "We lose deals when customers prioritize lowest price over quality",
        "Enterprise clients sometimes need features we don't offer yet",
        "Competitors with stronger brand recognition win in new markets"
      ]
    }
  ],
  opportunities: [
    {
      text: "What market trends could benefit your organization in the next 2-3 years?",
      examples: [
        "The shift to remote work is increasing demand for our digital solutions",
        "Growing environmental awareness aligns with our sustainable products",
        "Aging population creates new demand for our healthcare services"
      ]
    },
    {
      text: "What unmet customer needs have you noticed in your market?",
      examples: [
        "Many customers want bundled services that no one currently offers",
        "There's demand for more flexible payment options in our industry",
        "Customers are asking for better integration with their existing tools"
      ]
    },
    {
      text: "What weaknesses do your competitors have that you could exploit?",
      examples: [
        "Major competitors have poor customer service - we can differentiate here",
        "Competitors are slow to adopt new technology, giving us an edge",
        "Their rigid contracts frustrate customers who want flexibility"
      ]
    },
    {
      text: "What new technologies, partnerships, or regulations create opportunities?",
      examples: [
        "New data privacy regulations give compliant companies like us an advantage",
        "AI tools could automate 40% of our manual work, improving margins",
        "A potential partnership with a key player could open new market segments"
      ]
    }
  ],
  threats: [
    {
      text: "What are competitors doing that concerns you most?",
      examples: [
        "A well-funded startup is offering similar services at 50% lower prices",
        "Major competitor just acquired a company that strengthens their offering",
        "Competitors are aggressively recruiting our top talent"
      ]
    },
    {
      text: "What market or industry changes could negatively impact your business?",
      examples: [
        "Consolidation in our customer base means fewer but more demanding buyers",
        "Shift to subscription models is disrupting traditional revenue streams",
        "Industry moving toward commoditization could compress our margins"
      ]
    },
    {
      text: "Which of your weaknesses could become critical if left unaddressed?",
      examples: [
        "Our technical debt could cause system failures if not addressed",
        "Lack of succession planning puts us at risk if key leaders leave",
        "Aging equipment increases breakdown risk and maintenance costs"
      ]
    },
    {
      text: "What economic, regulatory, or technological shifts could disrupt your business model?",
      examples: [
        "New regulations could require expensive compliance investments",
        "Economic downturn would hit our premium positioning hard",
        "AI automation could make some of our services obsolete within 5 years"
      ]
    }
  ]
}

// ─── Micro Analysis Questions (Porter's 5 Forces) ──────────────────────────

const MICRO_QUESTIONS: { force: string; text: string; examples: string[] }[] = [
  {
    force: 'Competitive Rivalry',
    text: "Let's analyze your competitive landscape using Porter's 5 Forces. First, tell me about your main competitors. How many direct competitors do you have, and how intense is the competition for market share?",
    examples: [
      "We have 3 major direct competitors and about 10 smaller ones in the region",
      "Competition is intense - pricing wars happen every quarter during bidding cycles",
      "We compete mainly on quality, but 2 competitors are catching up fast"
    ]
  },
  {
    force: 'Threat of New Entrants',
    text: "Are there any new companies trying to enter your market? What barriers exist that would prevent new competitors from entering (e.g., high startup costs, regulations, strong brand loyalty)?",
    examples: [
      "Regulations require heavy licensing which keeps most new entrants out",
      "A few tech startups are entering with lower-cost digital-first offerings",
      "Brand loyalty is strong in our sector - switching costs are high for customers"
    ]
  },
  {
    force: 'Threat of Substitutes',
    text: "What alternatives do customers have to your product or service? Are there any substitutes that could satisfy the same need?",
    examples: [
      "Customers could use in-house teams instead of our outsourced services",
      "Free open-source tools are becoming viable substitutes for basic needs",
      "No real substitutes exist yet, but AI tools may change that within 3 years"
    ]
  },
  {
    force: 'Supplier Power',
    text: "How dependent are you on your suppliers? Do you have many suppliers to choose from, or are there just a few who have significant power over pricing and terms?",
    examples: [
      "We rely on 2 main raw material suppliers - they have strong pricing leverage",
      "We have a diversified supplier base with 15+ options for each input",
      "One critical software vendor has us locked into a 3-year contract"
    ]
  },
  {
    force: 'Buyer Power',
    text: "Finally, let's discuss your customers. How much power do they have in negotiations? Can they easily switch to competitors, or do they have limited options?",
    examples: [
      "Our top 5 clients represent 60% of revenue - they have significant leverage",
      "Switching costs are high because of deep integration with our platform",
      "Customers have many alternatives and regularly negotiate for better pricing"
    ]
  }
]

// ─── Macro Analysis Questions (DESTEP) ──────────────────────────────────────

const MACRO_QUESTIONS: { dimension: string; text: string; examples: string[] }[] = [
  {
    dimension: 'Demographic',
    text: "Let's analyze the macro environment using the DESTEP framework. First, what demographic trends are affecting your industry? Consider population changes, age distribution, migration patterns, or education levels in your target markets.",
    examples: [
      "Aging population in our core market is shifting demand toward accessibility features",
      "Urbanization is concentrating our target demographic in 5 major metro areas",
      "Rising education levels mean customers are more informed and demanding"
    ]
  },
  {
    dimension: 'Economic',
    text: "Now let's look at economic factors. What economic conditions are impacting your business? Think about economic growth, inflation rates, employment levels, or consumer spending patterns in your markets.",
    examples: [
      "High inflation is squeezing our margins and making customers more price-sensitive",
      "Strong job market means higher labor costs and difficulty finding skilled workers",
      "Interest rate hikes have slowed capital investment in our client base"
    ]
  },
  {
    dimension: 'Social',
    text: "What social and cultural trends are you observing? Consider changes in lifestyle, consumer values, health consciousness, or social attitudes that might affect demand for your products or services.",
    examples: [
      "Remote work trend is permanent - 40% of our clients have hybrid workforces now",
      "Growing emphasis on sustainability means clients want eco-friendly options",
      "Work-life balance expectations are changing how we deliver consulting services"
    ]
  },
  {
    dimension: 'Technological',
    text: "How is technology changing your industry? Are there new technologies, digital transformation trends, or automation developments that could disrupt or enable your business?",
    examples: [
      "AI and machine learning are automating tasks we used to charge premium rates for",
      "Cloud migration is a massive opportunity - most competitors are slow to adapt",
      "IoT sensors are creating new data streams that could transform our analytics offering"
    ]
  },
  {
    dimension: 'Environmental',
    text: "What environmental factors should you consider? Think about climate change impacts, sustainability regulations, or environmental awareness affecting your industry.",
    examples: [
      "New carbon reporting requirements create consulting opportunities for us",
      "Climate events are disrupting supply chains in our manufacturing clients",
      "Green building certifications are now required for most of our construction projects"
    ]
  },
  {
    dimension: 'Political',
    text: "Finally, what political and regulatory factors are relevant? Consider government policies, trade regulations, tax changes, or political stability in your operating regions.",
    examples: [
      "Data privacy regulations (GDPR-like) are expanding to our other markets",
      "Trade tensions are pushing clients to diversify supply chains - opportunity for us",
      "Government subsidies for digital transformation are driving demand in our sector"
    ]
  }
]

// ─── Micro/Macro Question Key Mappings (for explanation lookups) ────────────

const MICRO_QUESTION_KEYS = ['competitiveRivalry', 'threatOfNewEntrants', 'threatOfSubstitutes', 'supplierPower', 'buyerPower']
const MACRO_QUESTION_KEYS = ['demographics', 'economic', 'socialCultural', 'technological', 'environmental', 'politicalLegal']

// ─── Department Questions ───────────────────────────────────────────────────

const getDepartmentQuestions = (deptName: string): { text: string; examples: string[] }[] => [
  {
    text: `What are the key strengths of ${deptName}?`,
    examples: [
      `${deptName} consistently delivers high-quality results on time`,
      `The team has deep expertise and strong internal processes`,
      `Strong leadership and low turnover compared to industry benchmarks`
    ]
  },
  {
    text: `What challenges or weaknesses does ${deptName} face?`,
    examples: [
      `${deptName} struggles with outdated tools that slow down workflows`,
      `Communication gaps between this department and other teams`,
      `Difficulty attracting and retaining specialized talent`
    ]
  }
]

// ─── Category Config ────────────────────────────────────────────────────────

const CATEGORY_CONFIG: Record<SwotCategory, {
  label: string
  shortLabel: string
  color: string
  bgColor: string
  borderColor: string
  description: string
}> = {
  strengths: {
    label: 'Strengths',
    shortLabel: 'S',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    description: 'Internal capabilities and resources that give you an advantage'
  },
  weaknesses: {
    label: 'Weaknesses',
    shortLabel: 'W',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    description: 'Internal limitations that put you at a disadvantage'
  },
  opportunities: {
    label: 'Opportunities',
    shortLabel: 'O',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    description: 'External factors you could exploit to your advantage'
  },
  threats: {
    label: 'Threats',
    shortLabel: 'T',
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    description: 'External factors that could cause trouble for your organization'
  }
}

const CATEGORY_ORDER: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']

// ─── Check Icon Component ───────────────────────────────────────────────────

function CheckIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function AnalysisCopilotPanel({
  isOpen,
  onClose,
  mode,
  projectId,
  onGenerateComplete,
  existingFiles = [],
  onFilesChange,
  categoryStates: initialCategoryStates,
  departments: initialDepartments = [],
  onPhaseChange,
  reviseCategory,
  initialPhase = null,
  hasMicroData = false,
  hasMacroData = false,
  hasFunctionalData = false,
}: AnalysisCopilotPanelProps) {
  const [mounted, setMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  // Panel size: default (35%) | expanded (55%) | maximized (full-width to sidebar)
  const [panelSize, setPanelSize] = useState<'default' | 'expanded' | 'maximized'>('default')

  const toggleExpanded = () => {
    setPanelSize(prev => {
      const next = prev === 'default' ? 'expanded' : 'default'
      window.dispatchEvent(new CustomEvent('copilot:resize', { detail: { expanded: next !== 'default' } }))
      return next
    })
  }

  const toggleMaximized = () => {
    setPanelSize(prev => {
      const next = prev === 'maximized' ? 'default' : 'maximized'
      window.dispatchEvent(new CustomEvent('copilot:resize', { detail: { expanded: next !== 'default' } }))
      return next
    })
  }

  // ── Phase management ──
  const [currentPhase, setCurrentPhase] = useState<GuidedPhase>('swot')

  // ── SWOT state ──
  const [currentCategory, setCurrentCategory] = useState<SwotCategory>('strengths')
  const [viewState, setViewState] = useState<ViewState>('chat')
  const [categoryStates, setCategoryStates] = useState<CategoryStates>(
    initialCategoryStates || {
      strengths: 'not_started',
      weaknesses: 'not_started',
      opportunities: 'not_started',
      threats: 'not_started'
    }
  )
  const [categoryAnswers, setCategoryAnswers] = useState<Record<SwotCategory, Question[]>>(() => {
    const initial: Record<SwotCategory, Question[]> = {} as any
    CATEGORY_ORDER.forEach(cat => {
      initial[cat] = SWOT_QUESTIONS[cat].map((q, i) => ({
        id: `${cat.charAt(0)}${i + 1}`,
        text: q.text,
        answer: '',
        examples: q.examples
      }))
    })
    return initial
  })
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [waitingToStart, setWaitingToStart] = useState(true)

  // ── Review chat state (for SWOT category review) ──
  type ReviewChatMessage = { role: 'copilot' | 'user'; content: string }
  const [reviewMessages, setReviewMessages] = useState<ReviewChatMessage[]>([])
  const [reviewInput, setReviewInput] = useState('')
  const reviewEndRef = useRef<HTMLDivElement>(null)

  // ── Micro/Macro state (restored from sessionStorage if available) ──
  const microStorageKey = `analysis-micro-${projectId}`
  const macroStorageKey = `analysis-macro-${projectId}`
  const funcStorageKey = `analysis-func-${projectId}`

  const [microAnswers, setMicroAnswers] = useState<Question[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(microStorageKey)
        if (saved) return JSON.parse(saved)
      } catch { /* ignore */ }
    }
    return MICRO_QUESTIONS.map((q, i) => ({ id: `micro-${i + 1}`, text: q.text, answer: '', examples: q.examples }))
  })
  const [macroAnswers, setMacroAnswers] = useState<Question[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(macroStorageKey)
        if (saved) return JSON.parse(saved)
      } catch { /* ignore */ }
    }
    return MACRO_QUESTIONS.map((q, i) => ({ id: `macro-${i + 1}`, text: q.text, answer: '', examples: q.examples }))
  })
  const [microCompleted, setMicroCompleted] = useState(false)
  const [macroCompleted, setMacroCompleted] = useState(false)
  const [microInsightCount, setMicroInsightCount] = useState(0)
  const [macroInsightCount, setMacroInsightCount] = useState(0)
  const [skippedMicroMacro, setSkippedMicroMacro] = useState(false)

  // ── Micro/Macro rich flow state ──
  const [microMacroStage, setMicroMacroStage] = useState<MicroMacroStage>('question')
  const [suggestedAnswer, setSuggestedAnswer] = useState<string | null>(null)
  const [richFlowLoading, setRichFlowLoading] = useState<string | null>(null)

  // ── Functional state ──
  const [departments, setDepartments] = useState<Department[]>(initialDepartments)
  const [currentDepartmentIndex, setCurrentDepartmentIndex] = useState(0)
  const [departmentAnswers, setDepartmentAnswers] = useState<Record<string, Question[]>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(funcStorageKey)
        if (saved) return JSON.parse(saved)
      } catch { /* ignore */ }
    }
    return {}
  })
  const [functionalCompleted, setFunctionalCompleted] = useState(false)
  const [skippedFunctional, setSkippedFunctional] = useState(false)
  const [functionalDeptCount, setFunctionalDeptCount] = useState(0)

  // ── Generation state ──
  const [generatedContent, setGeneratedContent] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState<{ message: string; progress: number } | null>(null)
  const [generationError, setGenerationError] = useState<string | null>(null)
  const [saveWarning, setSaveWarning] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [shallowAnswerWarning, setShallowAnswerWarning] = useState(false)

  // ── File upload state ──
  const [files, setFiles] = useState<UploadedFile[]>(existingFiles)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isUploading, setIsUploading] = useState(false)

  // ── Expert mode state ──
  const [expertStep, setExpertStep] = useState<ExpertStep>('upload')
  const [expertInternalFiles, setExpertInternalFiles] = useState<UploadedFile[]>([])
  const [expertMicroFiles, setExpertMicroFiles] = useState<UploadedFile[]>([])
  const [expertMacroFiles, setExpertMacroFiles] = useState<UploadedFile[]>([])
  const [expertDeepSearchMicro, setExpertDeepSearchMicro] = useState(false)
  const [expertDeepSearchMacro, setExpertDeepSearchMacro] = useState(false)
  const [validationReport, setValidationReport] = useState<any>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [parsedInternalData, setParsedInternalData] = useState<any>(null)
  const [parsedMicroData, setParsedMicroData] = useState<any>(null)
  const [parsedMacroData, setParsedMacroData] = useState<any>(null)

  // ── Refs ──
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // ─── Effects ──────────────────────────────────────────────────────────────

  // Notify parent of phase/category changes for tab syncing
  useEffect(() => {
    if (isOpen && onPhaseChange) {
      onPhaseChange(currentPhase, currentPhase === 'swot' ? currentCategory : undefined)
    }
  }, [isOpen, currentPhase, currentCategory])

  useEffect(() => { setMounted(true) }, [])

  // Persist micro/macro/functional answers to sessionStorage so they survive panel close/reopen
  useEffect(() => {
    const hasAnswers = microAnswers.some(q => q.answer && q.answer.trim() !== '')
    if (hasAnswers) {
      sessionStorage.setItem(microStorageKey, JSON.stringify(microAnswers))
    }
  }, [microAnswers, microStorageKey])

  useEffect(() => {
    const hasAnswers = macroAnswers.some(q => q.answer && q.answer.trim() !== '')
    if (hasAnswers) {
      sessionStorage.setItem(macroStorageKey, JSON.stringify(macroAnswers))
    }
  }, [macroAnswers, macroStorageKey])

  useEffect(() => {
    const hasAnswers = Object.values(departmentAnswers).some(
      qs => qs.some(q => q.answer && q.answer.trim() !== '')
    )
    if (hasAnswers) {
      sessionStorage.setItem(funcStorageKey, JSON.stringify(departmentAnswers))
    }
  }, [departmentAnswers, funcStorageKey])

  const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0

  useEffect(() => {
    if (isOpen && mounted) {
      const timer = setTimeout(() => setIsVisible(true), 10)
      return () => clearTimeout(timer)
    } else {
      setIsVisible(false)
    }
  }, [isOpen, mounted])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, isThinking])

  // Auto-scroll review chat
  useEffect(() => {
    reviewEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [reviewMessages])

  // Initialize review messages when entering summary for SWOT / micro / macro categories
  useEffect(() => {
    if (viewState !== 'summary') return

    if (currentPhase === 'swot') {
      const config = CATEGORY_CONFIG[currentCategory]
      const questions = categoryAnswers[currentCategory]
      const answeredQuestions = questions.filter(q => q.answer && q.answer.trim() !== '')

      const bullets = answeredQuestions.map(q => {
        const cleaned = q.answer.trim().replace(/^[-•]\s*/, '')
        return `• ${cleaned}`
      }).join('\n')

      setReviewMessages([
        {
          role: 'copilot',
          content: `Here's a summary of your **${config.label}** based on your answers. The full detailed analysis will be generated once all SWOT categories are complete.\n\n${bullets}\n\nIf you'd like to adjust, add, or remove any points, just let me know below.`
        }
      ])
      setReviewInput('')
    } else if (currentPhase === 'micro') {
      const answeredQuestions = microAnswers.filter(q => q.answer && q.answer.trim() !== '')
      const bullets = answeredQuestions.map(q => {
        const cleaned = q.answer.trim().replace(/^[-•]\s*/, '')
        return `• ${cleaned}`
      }).join('\n')

      setReviewMessages([
        {
          role: 'copilot',
          content: `Here's a summary of your **Micro Environment** inputs. When you're ready, I'll use these to generate your Porter's 5 Forces analysis.\n\n${bullets}\n\nIf you'd like to adjust, add, or remove any points, just let me know below.`
        }
      ])
      setReviewInput('')
    } else if (currentPhase === 'macro') {
      const answeredQuestions = macroAnswers.filter(q => q.answer && q.answer.trim() !== '')
      const bullets = answeredQuestions.map(q => {
        const cleaned = q.answer.trim().replace(/^[-•]\s*/, '')
        return `• ${cleaned}`
      }).join('\n')

      setReviewMessages([
        {
          role: 'copilot',
          content: `Here's a summary of your **Macro Environment** inputs. When you're ready, I'll use these to generate your DESTEP analysis.\n\n${bullets}\n\nIf you'd like to adjust, add, or remove any points, just let me know below.`
        }
      ])
      setReviewInput('')
    }
  }, [viewState, currentPhase, currentCategory])

  // ── iOS keyboard avoidance: resize panel to visual viewport ──
  // On iOS, the on-screen keyboard covers fixed elements. visualViewport.height
  // gives the visible area excluding the keyboard. We set the panel height to
  // match so the textarea stays above the keyboard.
  // Only DOM mutations (style.height, scrollIntoView) — no setState.
  useEffect(() => {
    if (!isOpen) return
    const vv = window.visualViewport
    if (!vv) return

    const onResize = () => {
      const panel = panelRef.current
      if (!panel) return
      panel.style.height = `${vv.height}px`
      // Scroll chat to bottom so latest message is visible above keyboard
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    // Set initial height (in case keyboard is already open when panel opens)
    onResize()

    vv.addEventListener('resize', onResize)
    return () => {
      vv.removeEventListener('resize', onResize)
      // Reset to CSS default when effect cleans up
      if (panelRef.current) panelRef.current.style.height = ''
    }
  }, [isOpen])

  // ── iOS-safe focus: ref flag (no useState, no re-renders) ──
  // A useRef flag that's checked after every render via a no-dep useEffect.
  // Only calls .focus() (DOM mutation) — never setState — so it can't cause re-render loops.
  const wantsFocusRef = useRef(false)

  useEffect(() => {
    if (wantsFocusRef.current && inputRef.current) {
      inputRef.current.focus()
      wantsFocusRef.current = false
    }
  })

  // Also focus when transitioning to a new question (desktop convenience)
  useEffect(() => {
    if (viewState === 'chat' && !waitingToStart && inputRef.current) {
      inputRef.current.focus()
    }
  }, [viewState, waitingToStart, currentQuestionIndex])

  // Handle initialPhase prop — skip directly to micro or macro when specified
  useEffect(() => {
    if (isOpen && mode === 'guided' && initialPhase) {
      setCurrentPhase(initialPhase)
      setViewState('chat')
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    }
  }, [isOpen, initialPhase])

  // Initialize SWOT chat when category changes — auto-start first session
  useEffect(() => {
    if (isOpen && mode === 'guided' && currentPhase === 'swot' && !initialPhase) {
      initializeSwotChat()
    }
  }, [isOpen, currentCategory, mode, currentPhase])

  // The "Let's Begin" screen persists until the user clicks the Begin button.
  // No auto-start — user must explicitly press Begin for each new phase/category.

  // Handle reviseCategory prop — open summary view for the specific category
  useEffect(() => {
    if (isOpen && reviseCategory && mode === 'guided') {
      setCurrentPhase('swot')
      setCurrentCategory(reviseCategory)
      setViewState('summary')
      setWaitingToStart(false)
    }
  }, [isOpen, reviseCategory])

  // Load existing sessions
  useEffect(() => {
    if (isOpen && projectId) {
      loadExistingSessions()
      if (departments.length === 0) fetchDepartments()
    }
  }, [isOpen, projectId])

  // Sync DB-backed completion flags into panel state on mount/reopen
  // This ensures Micro/Macro/Functional show as completed even if the panel
  // was closed and reopened (e.g., user navigated to Settings and came back)
  useEffect(() => {
    if (hasMicroData) setMicroCompleted(true)
    if (hasMacroData) setMacroCompleted(true)
    if (hasFunctionalData) setFunctionalCompleted(true)
  }, [isOpen, hasMicroData, hasMacroData, hasFunctionalData])

  // Initialize Micro/Macro/Functional chat when phase changes
  useEffect(() => {
    if (currentPhase === 'micro' || currentPhase === 'macro' || currentPhase === 'functional') {
      initializeAnalysisChat()
    }
  }, [currentPhase, currentDepartmentIndex])

  // ─── Data Loading ─────────────────────────────────────────────────────────

  const fetchDepartments = async () => {
    try {
      const response = await fetch(`/api/project-settings/${projectId}`)
      const data = await response.json()
      if (data.success && data.data.settings?.departments) {
        setDepartments(data.data.settings.departments || [])
      }
    } catch (err) {
      console.error('Failed to fetch departments:', err)
    }
  }

  // ─── Expert Mode: Validate Data ──────────────────────────────────────────

  const handleExpertValidate = async () => {
    setExpertStep('validating')
    setValidationError(null)
    setValidationReport(null)

    try {
      // Parse uploaded Excel templates if present
      let internalData = parsedInternalData
      let microData = parsedMicroData
      let macroData = parsedMacroData

      // Parse internal template files (look for .xlsx files)
      if (!internalData && expertInternalFiles.length > 0) {
        // Files are stored as metadata; actual parsing happens server-side
        // For now, send file metadata to validation
        internalData = { fileCount: expertInternalFiles.length, files: expertInternalFiles }
      }

      if (!microData && expertMicroFiles.length > 0) {
        microData = { fileCount: expertMicroFiles.length, files: expertMicroFiles }
      }

      if (!macroData && expertMacroFiles.length > 0) {
        macroData = { fileCount: expertMacroFiles.length, files: expertMacroFiles }
      }

      const response = await fetch('/api/analysis/expert/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          internalData,
          microData,
          macroData,
          interviewees: [],
          departments,
          deepSearchMicro: expertDeepSearchMicro,
          deepSearchMacro: expertDeepSearchMacro,
        }),
      })

      const result = await response.json()

      if (result.success) {
        setValidationReport(result.data)
        setExpertStep('validation-report')
      } else {
        setValidationError(result.error || 'Validation failed')
        setExpertStep('upload')
      }
    } catch (err) {
      console.error('Validation error:', err)
      setValidationError('Failed to validate. Please try again.')
      setExpertStep('upload')
    }
  }

  // ─── Expert Mode: Generate ────────────────────────────────────────────────

  const handleExpertGenerate = async () => {
    setExpertStep('generating')
    setGenerationProgress(null)
    setGenerationError(null)

    try {
      const response = await fetch('/api/analysis/expert/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          internalData: parsedInternalData || (expertInternalFiles.length > 0 ? { fileCount: expertInternalFiles.length } : null),
          microData: parsedMicroData || (expertMicroFiles.length > 0 ? { fileCount: expertMicroFiles.length } : null),
          macroData: parsedMacroData || (expertMacroFiles.length > 0 ? { fileCount: expertMacroFiles.length } : null),
          deepSearchMicro: expertDeepSearchMicro,
          deepSearchMacro: expertDeepSearchMacro,
          validationReport,
        }),
      })

      if (!response.ok || !response.body) {
        const errorText = response.body ? await response.text() : 'No response from server'
        setGenerationError(errorText || `Server error (${response.status})`)
        setExpertStep('upload')
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        const parts = buffer.split('\n\n')
        buffer = parts.pop() || ''

        for (const part of parts) {
          const lines = part.split('\n').filter((line: string) => line.startsWith('data: '))

          for (const line of lines) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.type === 'progress') {
                setGenerationProgress({ message: data.message, progress: data.progress })
              } else if (data.type === 'success') {
                setExpertStep('complete')
                setGenerationProgress(null)
              } else if (data.type === 'error') {
                setGenerationError(data.error || 'Generation failed')
                setExpertStep('upload')
                setGenerationProgress(null)
              }
            } catch (e) {
              console.error('Expert SSE parse error:', e)
            }
          }
        }
      }

      // Process any remaining buffer after stream ends
      if (buffer.trim()) {
        const lines = buffer.split('\n').filter((line: string) => line.startsWith('data: '))
        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'success') {
              setExpertStep('complete')
              setGenerationProgress(null)
            } else if (data.type === 'error') {
              setGenerationError(data.error || 'Generation failed')
              setExpertStep('upload')
              setGenerationProgress(null)
            }
          } catch (e) {
            console.error('Expert SSE final buffer parse error:', e)
          }
        }
      }
    } catch (err) {
      console.error('Expert generation error:', err)
      setGenerationError('Generation failed. Please try again.')
      setExpertStep('upload')
    }
  }

  const loadExistingSessions = async () => {
    try {
      const response = await fetch(`/api/analysis/guided-session?projectId=${projectId}`)
      const data = await response.json()

      if (data.success && data.data.summary) {
        const newStates: CategoryStates = {
          strengths: 'not_started',
          weaknesses: 'not_started',
          opportunities: 'not_started',
          threats: 'not_started'
        }

        const newAnswers = { ...categoryAnswers }

        data.data.summary.forEach((session: any) => {
          const cat = session.category as SwotCategory
          newStates[cat] = session.status === 'completed' ? 'completed'
            : session.answeredCount > 0 ? 'in_progress'
            : 'not_started'
        })

        if (data.data.sessions) {
          data.data.sessions.forEach((session: any) => {
            const cat = session.category as SwotCategory
            const questions = session.questions as any[]
            if (questions && Array.isArray(questions)) {
              questions.forEach((q: any, i: number) => {
                if (newAnswers[cat] && newAnswers[cat][i] && q.answer) {
                  newAnswers[cat][i].answer = q.answer || ''
                }
              })
            }
          })
        }

        setCategoryStates(newStates)
        setCategoryAnswers(newAnswers)

        // If initialPhase was provided (e.g., user clicked Start from Micro/Macro tab),
        // skip the automatic phase navigation — the initialPhase useEffect handles it
        if (initialPhase) return

        const firstIncomplete = CATEGORY_ORDER.find(cat => newStates[cat] !== 'completed')
        if (firstIncomplete) {
          setCurrentCategory(firstIncomplete)
          if (newStates[firstIncomplete] === 'in_progress') {
            setWaitingToStart(false)
            const answers = newAnswers[firstIncomplete]
            const firstUnanswered = answers.findIndex((q: Question) => !q.answer)
            setCurrentQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : 0)
          }
        } else {
          // All SWOT categories completed — advance to next appropriate phase
          // Skip micro-macro-prompt if both are already done
          if (hasMicroData && hasMacroData) {
            setCurrentPhase('functional-prompt')
          } else if (hasMicroData) {
            // Only macro is missing — go straight to macro questions
            setCurrentPhase('macro')
            setViewState('chat')
            setWaitingToStart(true)
            setCurrentQuestionIndex(0)
          } else {
            // At least micro is missing — show the prompt
            setCurrentPhase('micro-macro-prompt')
          }
        }
      }
    } catch (err) {
      console.error('Failed to load sessions:', err)
    }
  }

  // ─── Chat Initialization ─────────────────────────────────────────────────

  const initializeSwotChat = () => {
    const config = CATEGORY_CONFIG[currentCategory]
    const questions = categoryAnswers[currentCategory]
    const hasProgress = categoryStates[currentCategory] !== 'not_started'

    const messages: ChatMessage[] = [
      {
        id: 'welcome',
        type: 'copilot',
        content: `Let's identify your organization's ${config.label.toLowerCase()}. I'll ask you ${questions.length} questions.`
      },
      {
        id: 'tip',
        type: 'tip',
        content: 'Share specific examples and be as detailed as possible. This helps generate more accurate and actionable insights.'
      }
    ]

    if (hasProgress) {
      setWaitingToStart(false)
      questions.forEach((q: Question, i: number) => {
        messages.push({ id: `q-${i}`, type: 'copilot', content: q.text, examples: q.examples })
        if (q.answer) {
          messages.push({ id: `a-${i}`, type: 'user', content: q.answer })
        }
      })
      const firstUnanswered = questions.findIndex((q: Question) => !q.answer)
      setCurrentQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : questions.length - 1)
    } else {
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    }

    setChatMessages(messages)
    setViewState('chat')
  }

  const initializeAnalysisChat = () => {
    let questions: Question[] = []
    let phaseLabel = ''
    let phaseDescription = ''

    if (currentPhase === 'micro') {
      questions = microAnswers
      phaseLabel = "Porter's 5 Forces"
      phaseDescription = 'Analyze your competitive micro-environment through 5 strategic forces'
    } else if (currentPhase === 'macro') {
      questions = macroAnswers
      phaseLabel = 'DESTEP Analysis'
      phaseDescription = 'Analyze the macro-environment trends affecting your organization'
    } else if (currentPhase === 'functional' && departments.length > 0) {
      const dept = departments[currentDepartmentIndex]
      if (!departmentAnswers[dept.id]) {
        const deptQs = getDepartmentQuestions(dept.name)
        setDepartmentAnswers((prev: Record<string, Question[]>) => ({
          ...prev,
          [dept.id]: deptQs.map((q, i) => ({ id: `dept-${dept.id}-${i + 1}`, text: q.text, answer: '', examples: q.examples }))
        }))
      }
      questions = departmentAnswers[dept.id] || getDepartmentQuestions(dept.name).map((q, i) => ({
        id: `dept-${dept.id}-${i + 1}`, text: q.text, answer: '', examples: q.examples
      }))
      phaseLabel = dept.name
      phaseDescription = dept.description || `Analyze strengths and weaknesses of ${dept.name}`
    }

    const hasProgress = questions.some(q => q.answer)

    const messages: ChatMessage[] = [
      {
        id: 'welcome',
        type: 'copilot',
        content: `Let's analyze ${phaseLabel}. I'll ask you ${questions.length} questions.`
      },
      {
        id: 'tip',
        type: 'tip',
        content: 'Be specific about your organization. The more detail you provide, the richer the analysis.'
      }
    ]

    const isMM = currentPhase === 'micro' || currentPhase === 'macro'

    if (hasProgress) {
      setWaitingToStart(false)
      questions.forEach((q, i) => {
        messages.push({ id: `q-${i}`, type: 'copilot', content: q.text, examples: q.examples, showHelpButton: isMM })
        if (q.answer) {
          messages.push({ id: `a-${i}`, type: 'user', content: q.answer })
        }
      })
      const firstUnanswered = questions.findIndex(q => !q.answer)
      setCurrentQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : questions.length - 1)
    } else {
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    }

    // Reset rich flow state for micro/macro
    if (isMM) {
      setMicroMacroStage('question')
      setSuggestedAnswer(null)
      setRichFlowLoading(null)
    }

    setChatMessages(messages)
    setViewState('chat')
  }

  // ─── Current Questions Helper ─────────────────────────────────────────────

  const getCurrentQuestions = (): Question[] => {
    if (currentPhase === 'swot') return categoryAnswers[currentCategory]
    if (currentPhase === 'micro') return microAnswers
    if (currentPhase === 'macro') return macroAnswers
    if (currentPhase === 'functional' && departments.length > 0) {
      const dept = departments[currentDepartmentIndex]
      return departmentAnswers[dept.id] || []
    }
    return []
  }

  const setCurrentAnswers = (updater: (prev: Question[]) => Question[]) => {
    if (currentPhase === 'swot') {
      setCategoryAnswers((prev: Record<SwotCategory, Question[]>) => ({
        ...prev,
        [currentCategory]: updater(prev[currentCategory])
      }))
    } else if (currentPhase === 'micro') {
      setMicroAnswers(updater)
    } else if (currentPhase === 'macro') {
      setMacroAnswers(updater)
    } else if (currentPhase === 'functional' && departments.length > 0) {
      const dept = departments[currentDepartmentIndex]
      setDepartmentAnswers((prev: Record<string, Question[]>) => ({
        ...prev,
        [dept.id]: updater(prev[dept.id] || [])
      }))
    }
  }

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleStartSession = () => {
    setWaitingToStart(false)
    const questions = getCurrentQuestions()
    const isMM = currentPhase === 'micro' || currentPhase === 'macro'

    if (currentPhase === 'swot') {
      setCategoryStates((prev: CategoryStates) => ({ ...prev, [currentCategory]: 'in_progress' as const }))
    }

    // Reset rich flow state for micro/macro
    if (isMM) {
      setMicroMacroStage('waiting-input')
      setSuggestedAnswer(null)
      setRichFlowLoading(null)
    }

    setChatMessages((prev: ChatMessage[]) => [
      ...prev,
      { id: 'q-0', type: 'copilot' as const, content: questions[0].text, examples: questions[0].examples, showHelpButton: isMM }
    ])

    // Focus textarea
    inputRef.current?.focus()
    wantsFocusRef.current = true
  }

  const handleSubmitAnswer = async (forceSubmit = false) => {
    if (!inputValue.trim() || isThinking) return

    const answer = inputValue.trim()

    // Shallow answer check — prompt for more detail if too brief
    if (!forceSubmit && answer.split(/\s+/).length < 6) {
      setShallowAnswerWarning(true)
      return
    }
    setShallowAnswerWarning(false)
    const questions = getCurrentQuestions()
    const question = questions[currentQuestionIndex]

    // Add user message
    setChatMessages((prev: ChatMessage[]) => [
      ...prev,
      { id: `a-${currentQuestionIndex}`, type: 'user' as const, content: answer }
    ])

    // Update answer
    setCurrentAnswers(prev =>
      prev.map((q, i) => i === currentQuestionIndex ? { ...q, answer } : q)
    )

    // Save SWOT answers to backend (non-blocking — don't delay the UI)
    if (currentPhase === 'swot') {
      const syncAnswer = async () => {
        let saved = false
        let lastError = ''
        for (let attempt = 0; attempt < 3 && !saved; attempt++) {
          try {
            const res = await fetch('/api/analysis/guided-session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                projectId,
                category: currentCategory,
                questionId: question.id,
                answer
              })
            })
            if (res.ok) {
              saved = true
              setSaveWarning(null)
            } else {
              const errorBody = await res.text().catch(() => '')
              lastError = `Status ${res.status}: ${errorBody.slice(0, 100)}`
              console.error(`Sync failed (attempt ${attempt + 1}): ${lastError}`)
              if (attempt < 2) await new Promise(r => setTimeout(r, 1000 * (attempt + 1)))
            }
          } catch (err) {
            lastError = err instanceof Error ? err.message : String(err)
            console.error(`Sync error (attempt ${attempt + 1}):`, lastError)
            if (attempt < 2) await new Promise(r => setTimeout(r, 1000 * (attempt + 1)))
          }
        }
        if (!saved) {
          console.error('All 3 sync attempts failed. Last error:', lastError)
          setSaveWarning(`Could not sync to server (${lastError}). Answer saved locally — it will be synced before generation.`)
        }
      }
      syncAnswer() // Fire and forget — UI moves to next question immediately
    }

    setInputValue('')
    if (inputRef.current) {
      inputRef.current.style.height = ''
    }

    const isMicroMacro = currentPhase === 'micro' || currentPhase === 'macro'

    if (currentQuestionIndex < questions.length - 1) {
      setIsThinking(true)
      await new Promise(resolve => setTimeout(resolve, 800))
      setIsThinking(false)
      setCurrentQuestionIndex((prev: number) => prev + 1)

      // Reset rich flow state for next question
      if (isMicroMacro) {
        setMicroMacroStage('waiting-input')
        setSuggestedAnswer(null)
        setRichFlowLoading(null)
      }

      const nextQ = questions[currentQuestionIndex + 1]
      setChatMessages((prev: ChatMessage[]) => [
        ...prev,
        { id: `q-${currentQuestionIndex + 1}`, type: 'copilot' as const, content: nextQ.text, examples: nextQ.examples, showHelpButton: isMicroMacro }
      ])
    } else {
      // All questions answered
      if (currentPhase === 'swot') {
        setCategoryStates((prev: CategoryStates) => ({ ...prev, [currentCategory]: 'completed' as const }))
      }
      setViewState('summary')
    }
  }

  // ─── Micro/Macro Rich Flow Handlers ──────────────────────────────────────

  const isMicroMacroPhase = currentPhase === 'micro' || currentPhase === 'macro'

  // "Help me understand" — loads explanation inline without hiding textarea
  const handleHelpMeUnderstand = async () => {
    try {
      const { getExplanation } = await import('@/lib/data/expanded-explanations')
      const type = currentPhase === 'micro' ? 'porter' : 'destep'
      const keys = currentPhase === 'micro' ? MICRO_QUESTION_KEYS : MACRO_QUESTION_KEYS
      const explanation = getExplanation(type as 'porter' | 'destep', keys[currentQuestionIndex], 'Other')
      if (!explanation) return

      const explanationContent = `**In simpler terms:** ${explanation.simplerTerms}\n\n**Think about:**\n${explanation.thinkAbout.map((item: string) => `• ${item}`).join('\n')}\n\n**Example response:**\n"${explanation.exampleResponse}"`

      setChatMessages((prev: ChatMessage[]) => [
        ...prev,
        { id: `explanation-${Date.now()}`, type: 'explanation' as const, content: explanationContent }
      ])
      // Stage stays as 'waiting-input' — textarea remains open
    } catch (err) {
      console.error('Failed to load explanation:', err)
    }
  }

  // "Answer for me" — AI generates a suggested answer
  const handleAnswerForMe = async () => {
    setRichFlowLoading('answer-for-me')
    setMicroMacroStage('answer-loading')

    try {
      const questions = getCurrentQuestions()
      const framework = currentPhase === 'micro' ? 'Porter' : 'DESTEP'

      const response = await fetch('/api/analysis/answer-for-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          question: questions[currentQuestionIndex].text,
          industry: 'Other',
          framework,
        }),
      })

      const data = await response.json()
      if (data.success && data.data?.suggestedAnswer) {
        setSuggestedAnswer(data.data.suggestedAnswer)
        setChatMessages((prev: ChatMessage[]) => [
          ...prev,
          { id: `ai-answer-${Date.now()}`, type: 'system' as const, content: "Here's a suggested answer. You can edit it, save it as-is, or reject it and write your own." }
        ])
        setMicroMacroStage('answer-for-me')
      } else {
        throw new Error(data.error || 'Failed to generate answer')
      }
    } catch (err) {
      console.error('Answer-for-me error:', err)
      setChatMessages((prev: ChatMessage[]) => [
        ...prev,
        { id: `error-${Date.now()}`, type: 'system' as const, content: 'Could not generate a suggested answer. Please type your own answer.' }
      ])
      setMicroMacroStage('waiting-input')
      inputRef.current?.focus(); wantsFocusRef.current = true
    } finally {
      setRichFlowLoading(null)
    }
  }

  // Save the AI-suggested answer as the user's answer
  const handleSaveSuggestedAnswer = (answer: string) => {
    // Add as a user message and move to next question
    setChatMessages((prev: ChatMessage[]) => [
      ...prev,
      { id: `a-${currentQuestionIndex}`, type: 'user' as const, content: answer }
    ])

    // Update the answer store
    setCurrentAnswers(prev =>
      prev.map((q, i) => i === currentQuestionIndex ? { ...q, answer } : q)
    )

    setSuggestedAnswer(null)
    setMicroMacroStage('waiting-input')

    // Move to next question
    moveToNextMicroMacroQuestion()
  }

  // Reject the suggested answer
  const handleRejectSuggestedAnswer = () => {
    setSuggestedAnswer(null)
    setMicroMacroStage('waiting-input')
    setChatMessages((prev: ChatMessage[]) => [
      ...prev,
      { id: `reject-${Date.now()}`, type: 'system' as const, content: "No problem! I'm waiting for your answer." }
    ])
  }

  // Move to next question in micro/macro flow (used by suggested answer save)
  const moveToNextMicroMacroQuestion = async () => {
    const questions = getCurrentQuestions()
    if (currentQuestionIndex < questions.length - 1) {
      setIsThinking(true)
      await new Promise(resolve => setTimeout(resolve, 800))
      setIsThinking(false)
      setCurrentQuestionIndex((prev: number) => prev + 1)
      setMicroMacroStage('waiting-input')
      setSuggestedAnswer(null)
      setRichFlowLoading(null)

      const nextQ = questions[currentQuestionIndex + 1]
      setChatMessages((prev: ChatMessage[]) => [
        ...prev,
        { id: `q-${currentQuestionIndex + 1}`, type: 'copilot' as const, content: nextQ.text, examples: nextQ.examples, showHelpButton: true }
      ])
    } else {
      // All questions answered
      setViewState('summary')
    }
  }

  const handleEditAnswer = (index: number) => {
    const questions = getCurrentQuestions()
    setCurrentQuestionIndex(index)
    setInputValue(questions[index].answer)
    setViewState('chat')

    const messages: ChatMessage[] = [
      { id: 'welcome', type: 'copilot', content: chatMessages[0]?.content || '' },
      { id: 'tip', type: 'tip', content: 'Share specific examples and be as detailed as possible.' }
    ]

    for (let i = 0; i <= index; i++) {
      messages.push({ id: `q-${i}`, type: 'copilot', content: questions[i].text, examples: questions[i].examples })
      if (i < index && questions[i].answer) {
        messages.push({ id: `a-${i}`, type: 'user', content: questions[i].answer })
      }
    }

    setChatMessages(messages)
    setWaitingToStart(false)
  }

  const handleSaveAndContinue = () => {
    setFeedback('')

    if (currentPhase === 'swot') {
      const currentIndex = CATEGORY_ORDER.indexOf(currentCategory)
      if (currentIndex < CATEGORY_ORDER.length - 1) {
        const nextCategory = CATEGORY_ORDER[currentIndex + 1]
        // Clear chat messages BEFORE switching category to prevent old messages
        // from flashing during the render before initializeSwotChat() runs
        setChatMessages([])
        setCurrentCategory(nextCategory)
        setViewState('chat')
        setWaitingToStart(true)
        setCurrentQuestionIndex(0)
      } else {
        // All SWOT done → prompt for Micro/Macro
        setCurrentPhase('micro-macro-prompt')
      }
    } else if (currentPhase === 'micro') {
      // After micro summary → generate micro analysis
      handleGenerateMicro()
    } else if (currentPhase === 'macro') {
      // After macro summary → generate macro analysis
      handleGenerateMacro()
    } else if (currentPhase === 'functional') {
      if (currentDepartmentIndex < departments.length - 1) {
        // Clear chat messages BEFORE switching department
        setChatMessages([])
        setCurrentDepartmentIndex((prev: number) => prev + 1)
        setViewState('chat')
        setWaitingToStart(true)
        setCurrentQuestionIndex(0)
      } else {
        // All departments done → generate functional analysis
        handleGenerateFunctional()
      }
    }
  }

  // Keyboard shortcut: Cmd+Enter (or Ctrl+Enter) to save & continue in summary view
  useEffect(() => {
    if (viewState === 'summary') {
      const handleSummaryKeyDown = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault()
          handleSaveAndContinue()
        }
      }
      window.addEventListener('keydown', handleSummaryKeyDown)
      return () => window.removeEventListener('keydown', handleSummaryKeyDown)
    }
  }, [viewState, handleSaveAndContinue])

  // Keyboard shortcut: Cmd+Enter (or Ctrl+Enter) to start session when waiting
  useEffect(() => {
    if (waitingToStart && viewState === 'chat') {
      const handleStartKeyDown = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault()
          handleStartSession()
        }
      }
      window.addEventListener('keydown', handleStartKeyDown)
      return () => window.removeEventListener('keydown', handleStartKeyDown)
    }
  }, [waitingToStart, viewState])

  // ─── Generation Handlers ──────────────────────────────────────────────────

  const handleGenerateMicro = async () => {
    setViewState('generating')
    setIsGenerating(true)
    setGenerationProgress({ message: 'Generating Porter\'s 5 Forces analysis...', progress: 50 })

    try {
      const conversationHistory = microAnswers.flatMap((q: Question, i: number) => [
        { role: 'assistant' as const, content: q.text, timestamp: new Date().toISOString() },
        { role: 'user' as const, content: q.answer, timestamp: new Date().toISOString() }
      ])

      const response = await fetch('/api/analysis/micro/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, conversationHistory })
      })

      const data = await response.json()

      if (data.success) {
        const iteration = data.data.iteration || data.data
        let totalInsights = 0
        for (const key of ['competitiveRivalry', 'threatOfNewEntrants', 'threatOfSubstitutes', 'supplierPower', 'buyerPower']) {
          totalInsights += (iteration[key] as any[])?.length || 0
        }
        setMicroInsightCount(totalInsights)
        setMicroCompleted(true)
        sessionStorage.removeItem(microStorageKey)
        setViewState('review')
        setGeneratedContent(`Porter's 5 Forces analysis complete — ${totalInsights} insights generated across 5 forces.`)
      } else {
        setGeneratedContent('Generation failed. Please try again.')
        setViewState('error')
      }
    } catch (err) {
      console.error('Micro generation failed:', err)
      setGeneratedContent('Generation failed. Please try again.')
      setViewState('error')
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  const handleGenerateMacro = async () => {
    setViewState('generating')
    setIsGenerating(true)
    setGenerationProgress({ message: 'Generating DESTEP analysis...', progress: 50 })

    try {
      const conversationHistory = macroAnswers.flatMap((q: Question, i: number) => [
        { role: 'assistant' as const, content: q.text, timestamp: new Date().toISOString() },
        { role: 'user' as const, content: q.answer, timestamp: new Date().toISOString() }
      ])

      const response = await fetch('/api/analysis/macro/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, conversationHistory })
      })

      const data = await response.json()

      if (data.success) {
        const iteration = data.data.iteration || data.data
        let totalInsights = 0
        for (const key of ['demographic', 'economic', 'social', 'technological', 'environmental', 'political']) {
          totalInsights += (iteration[key] as any[])?.length || 0
        }
        setMacroInsightCount(totalInsights)
        setMacroCompleted(true)
        sessionStorage.removeItem(macroStorageKey)
        setViewState('review')
        setGeneratedContent(`DESTEP analysis complete — ${totalInsights} insights generated across 6 dimensions.`)
      } else {
        setGeneratedContent('Generation failed. Please try again.')
        setViewState('error')
      }
    } catch (err) {
      console.error('Macro generation failed:', err)
      setGeneratedContent('Generation failed. Please try again.')
      setViewState('error')
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  const handleGenerateFunctional = async () => {
    setViewState('generating')
    setIsGenerating(true)
    setGenerationProgress({ message: 'Generating functional analysis...', progress: 50 })

    try {
      // Build guided answers payload for the department generation
      const guidedDeptAnswers: Record<string, { strengths: string; weaknesses: string }> = {}
      for (const dept of departments) {
        const answers = departmentAnswers[dept.id]
        if (answers) {
          guidedDeptAnswers[dept.id] = {
            strengths: answers[0]?.answer || '',
            weaknesses: answers[1]?.answer || ''
          }
        }
      }

      const response = await fetch('/api/swot/department/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, guidedAnswers: guidedDeptAnswers })
      })

      if (!response.body) throw new Error('No response body')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress })
            } else if (data.type === 'success') {
              setFunctionalCompleted(true)
              setFunctionalDeptCount(departments.length)
              sessionStorage.removeItem(funcStorageKey)
              setViewState('review')
              setGeneratedContent(`Functional analysis complete — ${departments.length} departments analyzed.`)
            } else if (data.type === 'error') {
              setGeneratedContent('Generation failed. Please try again.')
              setViewState('review')
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (err) {
      console.error('Functional generation failed:', err)
      setGeneratedContent('Generation failed. Please try again.')
      setViewState('review')
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  // Bulk-save all SWOT Q&A answers to the database before generation
  const saveAllSwotAnswersToDb = async () => {
    for (const cat of CATEGORY_ORDER) {
      const questions = categoryAnswers[cat]
      for (const q of questions) {
        if (q.answer && q.answer.trim()) {
          try {
            await fetch('/api/analysis/guided-session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                projectId,
                category: cat,
                questionId: q.id,
                answer: q.answer
              })
            })
          } catch {
            // Continue saving other answers even if one fails
          }
        }
      }
    }
  }

  const handleFinalGenerate = async () => {
    setIsGenerating(true)
    setGenerationError(null)
    setGenerationProgress({ message: 'Initializing SWOT generation...', progress: 5 })

    try {
      // Safety net: bulk-save all SWOT answers to DB before generation
      await saveAllSwotAnswersToDb()

      const response = await fetch('/api/swot/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId })
      })

      if (!response.body) throw new Error('No response body')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress })
            } else if (data.type === 'success') {
              onGenerateComplete()
            } else if (data.type === 'error') {
              setGenerationError(data.error || 'Generation failed. Please try again.')
              setGenerationProgress(null)
              setIsGenerating(false)
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (err) {
      console.error('Final generation failed:', err)
      setGenerationError('Failed to connect to the generation service. Please try again.')
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  // ─── Phase Transition Handlers ────────────────────────────────────────────

  const handleContinueMicroMacro = () => {
    // Skip phases that already have data
    if (!hasMicroData) {
      setCurrentPhase('micro')
      setViewState('chat')
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    } else if (!hasMacroData) {
      setCurrentPhase('macro')
      setViewState('chat')
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    } else {
      // Both already done — skip to functional
      setCurrentPhase('functional-prompt')
    }
  }

  const handleSkipMicroMacro = () => {
    setSkippedMicroMacro(true)
    setCurrentPhase('functional-prompt')
  }

  const handleMicroSuccess = () => {
    if (hasMacroData) {
      // Macro already done — skip to functional
      setCurrentPhase('functional-prompt')
    } else {
      setCurrentPhase('macro')
      setViewState('chat')
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    }
  }

  const handleMacroSuccess = () => {
    setCurrentPhase('functional-prompt')
  }

  const handleContinueFunctional = () => {
    if (departments.length === 0) {
      setCurrentPhase('functional-no-departments')
    } else {
      // Initialize department answers
      departments.forEach((dept: Department) => {
        if (!departmentAnswers[dept.id]) {
          const deptQs = getDepartmentQuestions(dept.name)
          setDepartmentAnswers((prev: Record<string, Question[]>) => ({
            ...prev,
            [dept.id]: deptQs.map((q, i) => ({ id: `dept-${dept.id}-${i + 1}`, text: q.text, answer: '', examples: q.examples }))
          }))
        }
      })
      setCurrentDepartmentIndex(0)
      setCurrentPhase('functional')
      setViewState('chat')
      setWaitingToStart(true)
      setCurrentQuestionIndex(0)
    }
  }

  const handleSkipFunctional = () => {
    setSkippedFunctional(true)
    setCurrentPhase('documents')
  }

  const handleFunctionalSuccess = () => {
    setCurrentPhase('documents')
  }

  // After review view for micro/macro/functional, decide next phase
  const handleReviewContinue = () => {
    if (currentPhase === 'micro') {
      handleMicroSuccess()
    } else if (currentPhase === 'macro') {
      handleMacroSuccess()
    } else if (currentPhase === 'functional') {
      handleFunctionalSuccess()
    }
  }

  // ─── File Handling ────────────────────────────────────────────────────────

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files))
    }
  }

  const handleUploadFiles = async () => {
    if (selectedFiles.length === 0) return
    setIsUploading(true)
    try {
      for (const file of selectedFiles) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('projectId', projectId)
        const response = await fetch('/api/files/upload', { method: 'POST', body: formData })
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.data) {
            setFiles((prev: UploadedFile[]) => [...prev, { id: data.data.id, fileName: data.data.fileName, fileSize: data.data.fileSize }])
          }
        }
      }
      setSelectedFiles([])
      onFilesChange?.()
    } catch (err) {
      console.error('Failed to upload files:', err)
    } finally {
      setIsUploading(false)
    }
  }

  const handleDeleteFile = async (fileId: string) => {
    try {
      await fetch(`/api/files/${fileId}`, { method: 'DELETE' })
      setFiles((prev: UploadedFile[]) => prev.filter((f: UploadedFile) => f.id !== fileId))
      onFilesChange?.()
    } catch (err) {
      console.error('Failed to delete file:', err)
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const getPhaseLabel = () => {
    if (mode === 'expert') {
      switch (expertStep) {
        case 'upload': return 'Expert Mode — Upload'
        case 'validating': return 'Expert Mode — Validating'
        case 'validation-report': return 'Expert Mode — Report'
        case 'gap-resolution': return 'Expert Mode — Gaps'
        case 'generating': return 'Expert Mode — Generating'
        case 'complete': return 'Expert Mode — Complete'
      }
    }
    switch (currentPhase) {
      case 'swot': return 'SWOT Analysis'
      case 'micro-macro-prompt': return 'External Analysis'
      case 'micro': return 'External Analysis'
      case 'macro': return 'External Analysis'
      case 'functional-prompt':
      case 'functional-no-departments':
      case 'functional': return 'Functional Analysis'
      case 'documents':
      case 'generate': return 'Finalize'
      default: return 'Analysis'
    }
  }

  const getHeaderTitle = () => {
    if (mode === 'expert') {
      switch (expertStep) {
        case 'upload': return 'Upload Documents'
        case 'validating': return 'Validating Data'
        case 'validation-report': return 'Validation Report'
        case 'gap-resolution': return 'Resolve Gaps'
        case 'generating': return 'Generating Analysis'
        case 'complete': return 'Analysis Complete'
      }
    }
    if (currentPhase === 'swot') return CATEGORY_CONFIG[currentCategory].label
    if (currentPhase === 'micro') return "Porter's 5 Forces"
    if (currentPhase === 'macro') return 'DESTEP Analysis'
    if (currentPhase === 'functional' && departments.length > 0) return departments[currentDepartmentIndex]?.name || 'Department'
    if (currentPhase === 'documents') return 'Add Documents'
    if (currentPhase === 'generate') return 'Generate SWOT'
    return 'Analysis'
  }

  const getHeaderSubtitle = () => {
    if (mode === 'expert') {
      switch (expertStep) {
        case 'upload': return 'Provide data for each analysis category'
        case 'validating': return 'Checking coverage and quality...'
        case 'validation-report': return 'Review data coverage findings'
        case 'gap-resolution': return 'Address identified gaps'
        case 'generating': return 'Building your situational analysis...'
        case 'complete': return 'Your analysis is ready'
      }
    }
    if (currentPhase === 'micro-macro-prompt' || currentPhase === 'functional-prompt' || currentPhase === 'functional-no-departments') return 'Choose your next step'
    if (viewState === 'summary') return 'Review your answers'
    if (viewState === 'generating') return 'Generating analysis...'
    if (viewState === 'review') return 'Analysis complete'
    if (viewState === 'error') return 'Generation failed'
    if (currentPhase === 'documents') return 'Optional: enhance with supporting documents'
    if (currentPhase === 'generate') return 'Review context and generate'
    return ''
  }

  const getHeaderIcon = () => {
    if (mode === 'expert') {
      const iconMap: Record<ExpertStep, { bg: string; color: string; label: string }> = {
        'upload': { bg: 'bg-indigo-50', color: 'text-indigo-600', label: '↑' },
        'validating': { bg: 'bg-amber-50', color: 'text-amber-600', label: '⋯' },
        'validation-report': { bg: 'bg-blue-50', color: 'text-blue-600', label: '✓' },
        'gap-resolution': { bg: 'bg-orange-50', color: 'text-orange-600', label: '!' },
        'generating': { bg: 'bg-purple-50', color: 'text-purple-600', label: '⟳' },
        'complete': { bg: 'bg-emerald-50', color: 'text-emerald-600', label: '✓' },
      }
      const icon = iconMap[expertStep]
      return (
        <div className={`w-10 h-10 rounded-full ${icon.bg} flex items-center justify-center`}>
          <span className={`text-lg font-bold ${icon.color}`}>{icon.label}</span>
        </div>
      )
    }
    if (currentPhase === 'swot') {
      const config = CATEGORY_CONFIG[currentCategory]
      return (
        <div className={`w-10 h-10 rounded-full ${config.bgColor} flex items-center justify-center`}>
          <span className={`text-lg font-bold ${config.color}`}>{config.shortLabel}</span>
        </div>
      )
    }
    if (currentPhase === 'micro') {
      return (
        <div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center">
          <span className="text-lg font-bold text-violet-700">5F</span>
        </div>
      )
    }
    if (currentPhase === 'macro') {
      return (
        <div className="w-10 h-10 rounded-full bg-cyan-50 flex items-center justify-center">
          <span className="text-sm font-bold text-cyan-700">DST</span>
        </div>
      )
    }
    if (currentPhase === 'functional' || currentPhase === 'functional-prompt' || currentPhase === 'functional-no-departments') {
      return (
        <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center">
          <svg className="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
      )
    }
    return (
      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
        <svg className="w-5 h-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
    )
  }

  // ─── Render: Progress Stepper ─────────────────────────────────────────────

  const renderStepper = () => {
    // Expert mode stepper: Upload → Validate → Generate
    if (mode === 'expert') {
      const expertSteps = [
        {
          label: 'Upload',
          shortLabel: 'U',
          active: expertStep === 'upload',
          completed: ['validating', 'validation-report', 'gap-resolution', 'generating', 'complete'].includes(expertStep)
        },
        {
          label: 'Validate',
          shortLabel: 'V',
          active: ['validating', 'validation-report', 'gap-resolution'].includes(expertStep),
          completed: ['generating', 'complete'].includes(expertStep)
        },
        {
          label: 'Generate',
          shortLabel: 'G',
          active: expertStep === 'generating',
          completed: expertStep === 'complete'
        }
      ]
      return (
        <div className="flex items-center gap-1">
          {expertSteps.map((step, idx) => (
            <div key={step.label} className="flex items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                step.active ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                : step.completed ? 'bg-emerald-500 text-white'
                : 'bg-slate-200 text-slate-500'
              }`} title={step.label}>
                {step.shortLabel}
              </div>
              {idx < expertSteps.length - 1 && (
                <div className={`w-3 h-0.5 ${step.completed ? 'bg-emerald-400' : 'bg-slate-200'}`} />
              )}
            </div>
          ))}
        </div>
      )
    }

    if (currentPhase === 'swot') {
      return (
        <div className="flex items-center gap-1">
          {CATEGORY_ORDER.map((cat, idx) => {
            const isCurrentCategory = cat === currentCategory
            const state = categoryStates[cat]
            const isCompleted = state === 'completed'
            const isInProgress = state === 'in_progress'
            const config = CATEGORY_CONFIG[cat]

            return (
              <div key={cat} className="flex items-center">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                    isCurrentCategory ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                    : isCompleted ? 'bg-emerald-500 text-white'
                    : isInProgress ? 'bg-amber-400 text-white'
                    : 'bg-slate-200 text-slate-500'
                  }`}
                  title={`${config.label}: ${isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Not Started'}`}
                  onClick={() => {
                    if (state !== 'not_started' || idx === 0) {
                      setCurrentCategory(cat)
                      if (state === 'completed') setViewState('summary')
                      else initializeSwotChat()
                    }
                  }}
                >
                  {config.shortLabel}
                </div>
                {idx < CATEGORY_ORDER.length - 1 && (
                  <div className={`w-3 h-0.5 ${isCompleted ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                )}
              </div>
            )
          })}
        </div>
      )
    }

    if (currentPhase === 'micro' || currentPhase === 'macro') {
      const steps = [
        { label: 'Micro', shortLabel: '5F', completed: microCompleted || hasMicroData, active: currentPhase === 'micro' },
        { label: 'Macro', shortLabel: 'DST', completed: macroCompleted || hasMacroData, active: currentPhase === 'macro' }
      ]
      return (
        <div className="flex items-center gap-1">
          {steps.map((step, idx) => (
            <div key={step.label} className="flex items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                step.active ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                : step.completed ? 'bg-emerald-500 text-white'
                : 'bg-slate-200 text-slate-500'
              }`}>
                {step.shortLabel}
              </div>
              {idx < steps.length - 1 && (
                <div className={`w-3 h-0.5 ${step.completed ? 'bg-emerald-400' : 'bg-slate-200'}`} />
              )}
            </div>
          ))}
        </div>
      )
    }

    if (currentPhase === 'functional' && departments.length > 0) {
      return (
        <div className="flex items-center gap-0.5 overflow-x-auto">
          {departments.map((dept: Department, idx: number) => {
            const isActive = idx === currentDepartmentIndex
            const isCompleted = idx < currentDepartmentIndex || (functionalCompleted && idx === currentDepartmentIndex)
            const shortName = dept.name.length > 4 ? dept.name.substring(0, 3) + '.' : dept.name

            return (
              <div key={dept.id} className="flex items-center">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold transition-all ${
                  isActive ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                  : isCompleted ? 'bg-emerald-500 text-white'
                  : 'bg-slate-200 text-slate-500'
                }`} title={dept.name}>
                  {shortName}
                </div>
                {idx < departments.length - 1 && (
                  <div className={`w-3 h-0.5 ${isCompleted ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                )}
              </div>
            )
          })}
        </div>
      )
    }

    if (currentPhase === 'documents' || currentPhase === 'generate') {
      const steps = [
        { label: 'Docs', active: currentPhase === 'documents', completed: currentPhase === 'generate' },
        { label: 'Generate', active: currentPhase === 'generate', completed: false }
      ]
      return (
        <div className="flex items-center gap-1">
          {steps.map((step, idx) => (
            <div key={step.label} className="flex items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                step.active ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                : step.completed ? 'bg-emerald-500 text-white'
                : 'bg-slate-200 text-slate-500'
              }`}>
                {step.label.charAt(0)}
              </div>
              {idx < steps.length - 1 && (
                <div className={`w-3 h-0.5 ${step.completed ? 'bg-emerald-400' : 'bg-slate-200'}`} />
              )}
            </div>
          ))}
        </div>
      )
    }

    return null
  }

  // ─── Render: Prompt Screens ───────────────────────────────────────────────

  const renderMicroMacroPrompt = () => (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex flex-col items-center text-center pt-6">
        <div className="flex gap-3 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-violet-50 flex items-center justify-center">
            <span className="text-xl font-bold text-violet-700">5F</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-cyan-50 flex items-center justify-center">
            <span className="text-sm font-bold text-cyan-700">DESTEP</span>
          </div>
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-2">Enhance Your SWOT Analysis</h3>
        <p className="text-sm text-slate-600 max-w-xs mb-6 leading-relaxed">
          We recommend completing Micro and Macro environment analysis. These feed directly into your General SWOT for richer, more comprehensive strategic insights.
        </p>

        <div className="w-full space-y-3 mb-8 text-left">
          <div className={`p-3 rounded-xl border ${hasMicroData ? 'bg-emerald-50 border-emerald-200' : 'bg-violet-50 border-violet-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-semibold mb-1 ${hasMicroData ? 'text-emerald-800' : 'text-violet-800'}`}>Micro: Porter's 5 Forces</p>
                <p className={`text-xs ${hasMicroData ? 'text-emerald-600' : 'text-violet-600'}`}>
                  {hasMicroData ? 'Already completed' : '5 questions about your competitive landscape'}
                </p>
              </div>
              {hasMicroData && <span className="text-emerald-600 text-sm font-medium">✓</span>}
            </div>
          </div>
          <div className={`p-3 rounded-xl border ${hasMacroData ? 'bg-emerald-50 border-emerald-200' : 'bg-cyan-50 border-cyan-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-semibold mb-1 ${hasMacroData ? 'text-emerald-800' : 'text-cyan-800'}`}>Macro: DESTEP Analysis</p>
                <p className={`text-xs ${hasMacroData ? 'text-emerald-600' : 'text-cyan-600'}`}>
                  {hasMacroData ? 'Already completed' : '6 questions about external environment trends'}
                </p>
              </div>
              {hasMacroData && <span className="text-emerald-600 text-sm font-medium">✓</span>}
            </div>
          </div>
        </div>

        <div className="w-full space-y-3">
          <button
            onClick={handleContinueMicroMacro}
            className="w-full py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Continue (Recommended)
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
          <button
            onClick={handleSkipMicroMacro}
            className="w-full py-3 text-slate-500 font-medium hover:bg-slate-100 rounded-xl transition-colors text-sm"
          >
            Skip — I'll do this later
          </button>
        </div>
      </div>
    </div>
  )

  const renderFunctionalPrompt = () => (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex flex-col items-center text-center pt-6">
        <div className="w-14 h-14 rounded-2xl bg-orange-50 flex items-center justify-center mb-6">
          <svg className="w-7 h-7 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-2">Functional (Department) Analysis</h3>
        <p className="text-sm text-slate-600 max-w-xs mb-8 leading-relaxed">
          Optionally analyze strengths and weaknesses per department. This is helpful for organizations with distinct functional areas.
        </p>

        <div className="w-full space-y-3">
          <button
            onClick={handleContinueFunctional}
            className="w-full py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Yes, let's do it
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
          <button
            onClick={handleSkipFunctional}
            className="w-full py-3 text-slate-500 font-medium hover:bg-slate-100 rounded-xl transition-colors text-sm"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  )

  const renderNoDepartments = () => (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex flex-col items-center text-center pt-6">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-6">
          <svg className="w-7 h-7 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-2">Departments Not Configured</h3>
        <p className="text-sm text-slate-600 max-w-xs mb-8 leading-relaxed">
          To run Functional Analysis, you need to set up your organization's departments in Settings first.
        </p>

        <div className="w-full space-y-3">
          <a
            href={`/projects/${projectId}/settings?tab=departments`}
            className="w-full py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Go to Settings
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          <button
            onClick={handleSkipFunctional}
            className="w-full py-3 text-slate-500 font-medium hover:bg-slate-100 rounded-xl transition-colors text-sm"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  )

  // ─── Render: Documents Step ───────────────────────────────────────────────

  const renderDocumentsStep = () => (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="text-center mb-6">
        <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-1">Add Supporting Documents</h3>
        <p className="text-sm text-slate-500">Optionally upload documents to enhance your SWOT analysis</p>
      </div>

      {/* Upload zone */}
      <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 hover:bg-indigo-50/30 transition-all cursor-pointer mb-4">
        <input type="file" id="copilot-file-upload" className="hidden" accept=".pdf,.xlsx,.xls,.docx,.doc" onChange={handleFileSelect} multiple />
        <label htmlFor="copilot-file-upload" className="cursor-pointer">
          <svg className="w-8 h-8 text-slate-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm text-slate-600"><span className="text-indigo-600 font-medium">Click to upload</span> or drag and drop</p>
          <p className="text-xs text-slate-400 mt-1">PDF, Excel, Word (Max 50MB)</p>
        </label>
      </div>

      {selectedFiles.length > 0 && (
        <div className="mb-4 p-3 bg-indigo-50 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">{selectedFiles.length} file(s) selected</span>
            <button onClick={handleUploadFiles} disabled={isUploading} className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50">
              {isUploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-slate-700 mb-2">Uploaded Documents</h4>
          <div className="space-y-2">
            {files.map((file: UploadedFile) => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <svg className="w-4 h-4 text-indigo-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-sm text-slate-700 truncate">{file.fileName}</span>
                </div>
                <button onClick={() => handleDeleteFile(file.id)} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto space-y-3 pt-4">
        <button
          onClick={() => setCurrentPhase('generate')}
          className="w-full py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
        >
          Continue to Generate
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </div>
  )

  // ─── Render: Generate Step ────────────────────────────────────────────────

  const renderGenerateStep = () => {
    const swotAnswerCount = CATEGORY_ORDER.reduce((sum: number, cat: SwotCategory) =>
      sum + categoryAnswers[cat].filter((q: Question) => q.answer).length, 0)

    return (
      <div className="flex-1 overflow-y-auto p-6">
        {isGenerating ? (
          <div className="flex flex-col items-center justify-center pt-12">
            <div className="relative w-14 h-14 mb-6">
              <div className="w-14 h-14 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
            </div>
            <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">Strategy Copilot</p>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Generating SWOT Analysis</h3>
            {generationProgress && (
              <div className="w-full max-w-xs">
                <div className="mb-2">
                  <div className="w-full bg-slate-200 rounded-full h-1.5">
                    <div className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500" style={{ width: `${generationProgress.progress}%` }} />
                  </div>
                </div>
                <p className="text-sm text-slate-500 text-center">{generationProgress.message}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center text-center pt-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Ready to Generate</h3>
            <p className="text-sm text-slate-600 mb-6">Your General SWOT analysis will be generated using all available context.</p>

            <div className="w-full text-left space-y-2 mb-8">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Context Available</h4>

              <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                <CheckIcon className="w-4 h-4 text-emerald-600" />
                <span className="text-sm text-slate-700">SWOT Q&A — {swotAnswerCount} answers across 4 categories</span>
              </div>

              <div className={`flex items-center gap-3 p-3 rounded-lg border ${(microCompleted || hasMicroData) ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
                {(microCompleted || hasMicroData) ? <CheckIcon className="w-4 h-4 text-emerald-600" />
                  : <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
                <span className="text-sm text-slate-700">
                  Micro Analysis {(microCompleted || hasMicroData) ? `— ${microInsightCount || ''} insights across 5 forces` : '— skipped'}
                </span>
              </div>

              <div className={`flex items-center gap-3 p-3 rounded-lg border ${(macroCompleted || hasMacroData) ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
                {(macroCompleted || hasMacroData) ? <CheckIcon className="w-4 h-4 text-emerald-600" />
                  : <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
                <span className="text-sm text-slate-700">
                  Macro Analysis {(macroCompleted || hasMacroData) ? `— ${macroInsightCount || ''} insights across 6 dimensions` : '— skipped'}
                </span>
              </div>

              <div className={`flex items-center gap-3 p-3 rounded-lg border ${(functionalCompleted || hasFunctionalData) ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
                {(functionalCompleted || hasFunctionalData) ? <CheckIcon className="w-4 h-4 text-emerald-600" />
                  : <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
                <span className="text-sm text-slate-700">
                  Functional Analysis {(functionalCompleted || hasFunctionalData) ? `— ${functionalDeptCount || ''} departments analyzed` : '— skipped'}
                </span>
              </div>

              <div className={`flex items-center gap-3 p-3 rounded-lg border ${files.length > 0 ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
                {files.length > 0 ? <CheckIcon className="w-4 h-4 text-emerald-600" />
                  : <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
                <span className="text-sm text-slate-700">
                  Documents {files.length > 0 ? `— ${files.length} file(s) uploaded` : '— none'}
                </span>
              </div>
            </div>

            {generationError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-red-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-red-800">{generationError}</p>
                    <p className="text-xs text-red-600 mt-1">Check your connection and try again.</p>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={handleFinalGenerate}
              disabled={isGenerating}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              {generationError ? 'Retry Generation' : 'Generate SWOT Analysis'}
            </button>
          </div>
        )}
      </div>
    )
  }

  // ─── Render: Chat View ────────────────────────────────────────────────────

  const renderChatView = () => {
    const questions = getCurrentQuestions()
    const phaseLabel = currentPhase === 'swot' ? CATEGORY_CONFIG[currentCategory].label
      : currentPhase === 'micro' ? "Porter's 5 Forces"
      : currentPhase === 'macro' ? 'DESTEP'
      : currentPhase === 'functional' && departments.length > 0 ? departments[currentDepartmentIndex]?.name
      : ''
    const phaseDescription = currentPhase === 'swot' ? CATEGORY_CONFIG[currentCategory].description
      : currentPhase === 'micro' ? 'Analyze your competitive micro-environment through 5 strategic forces'
      : currentPhase === 'macro' ? 'Analyze the macro-environment trends affecting your organization'
      : currentPhase === 'functional' && departments.length > 0 ? (departments[currentDepartmentIndex]?.description || 'Analyze department strengths and weaknesses')
      : ''

    return (
      <>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Phase intro block — shown once at the top before first question */}
          {phaseLabel && currentQuestionIndex === 0 && (
            <div className="text-center py-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-indigo-100 mb-2">
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-1">{phaseLabel}</h3>
              {phaseDescription && <p className="text-sm text-slate-600 max-w-sm mx-auto">{phaseDescription}</p>}
            </div>
          )}

          {chatMessages.map((message: ChatMessage, msgIdx: number) => {
            const isLastMessage = msgIdx === chatMessages.length - 1
            return (
            <div key={message.id}>
              {message.type === 'tip' && (
                <div className="flex justify-start">
                  <div className="max-w-[90%] rounded-xl px-4 py-3 bg-amber-50 border border-amber-200">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm">💡</span>
                      <span className="text-xs font-semibold text-amber-700">Tip</span>
                    </div>
                    <p className="text-sm text-amber-800">{message.content}</p>
                  </div>
                </div>
              )}
              {message.type === 'user' && (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-indigo-600 text-white rounded-br-md">
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              )}
              {message.type === 'copilot' && (
                <div className="flex justify-start">
                  <div className="max-w-[90%] space-y-2">
                    <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-800 rounded-bl-md">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-indigo-600">Copilot</span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                    {message.examples && message.examples.length > 0 && (
                      <div className="ml-2 pl-3 border-l-2 border-slate-200">
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Examples to inspire you:</p>
                        <div className="space-y-1">
                          {message.examples.slice(0, 3).map((example: string, idx: number) => (
                            <p key={idx} className="text-xs text-slate-500 leading-relaxed">&#8226; {example}</p>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Small "Help me understand" link for micro/macro questions */}
                    {message.showHelpButton && isLastMessage && isMicroMacroPhase && microMacroStage === 'waiting-input' && (
                      <button
                        onClick={handleHelpMeUnderstand}
                        disabled={isThinking}
                        className="mt-1.5 text-xs text-indigo-500 hover:text-indigo-700 font-medium transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="text-xs">💡</span> Help me understand
                      </button>
                    )}
                  </div>
                </div>
              )}
              {/* Explanation message (from "Help me understand") */}
              {message.type === 'explanation' && (
                <div className="flex justify-start">
                  <div className="max-w-[90%] space-y-2">
                    <div className="rounded-2xl px-4 py-3 bg-amber-50 border border-amber-200 text-slate-800 rounded-bl-md">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm">💡</span>
                        <span className="text-xs font-medium text-amber-700">Explanation</span>
                      </div>
                      <div className="text-sm whitespace-pre-wrap">{message.content.split('\n').map((line: string, i: number) => {
                        // Render **bold** markdown inline
                        const parts = line.split(/(\*\*.*?\*\*)/)
                        return (
                          <p key={i} className={line.startsWith('•') ? 'ml-2' : ''}>
                            {parts.map((part: string, j: number) =>
                              part.startsWith('**') && part.endsWith('**')
                                ? <strong key={j}>{part.slice(2, -2)}</strong>
                                : <span key={j}>{part}</span>
                            )}
                          </p>
                        )
                      })}</div>
                    </div>
                    {/* Small "Answer for me" link after explanation */}
                    {isLastMessage && isMicroMacroPhase && microMacroStage === 'waiting-input' && (
                      <button
                        onClick={handleAnswerForMe}
                        disabled={isThinking || richFlowLoading !== null}
                        className="mt-1 text-xs text-indigo-500 hover:text-indigo-700 font-medium transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="text-xs">✨</span> Answer for me
                      </button>
                    )}
                  </div>
                </div>
              )}
              {/* System/waiting messages */}
              {(message.type === 'system' || message.type === 'waiting') && (
                <div className="flex justify-start">
                  <div className="max-w-[90%] rounded-2xl px-4 py-3 bg-emerald-50 border border-emerald-200 text-slate-800 rounded-bl-md">
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              )}
            </div>
            )
          })}

          {/* Answer-for-me loading indicator */}
          {isMicroMacroPhase && microMacroStage === 'answer-loading' && (
            <div className="flex justify-start">
              <div className="max-w-[90%] rounded-2xl px-4 py-3 bg-slate-100 rounded-bl-md">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin text-indigo-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="text-sm text-slate-600">Generating a suggested answer...</span>
                </div>
              </div>
            </div>
          )}

          {/* Editable suggested answer */}
          {isMicroMacroPhase && microMacroStage === 'answer-for-me' && suggestedAnswer && (
            <div className="px-1">
              <EditableAnswer
                suggestedAnswer={suggestedAnswer}
                onSave={handleSaveSuggestedAnswer}
                onReject={handleRejectSuggestedAnswer}
              />
            </div>
          )}

          {isThinking && (
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-3 bg-slate-100 rounded-bl-md">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium text-indigo-600">Copilot</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          {waitingToStart && (
            <div className="flex flex-col items-center pt-8 space-y-4">
              {getHeaderIcon()}
              <h3 className="text-lg font-bold text-slate-800">{phaseLabel}</h3>
              <p className="text-sm text-slate-600 text-center max-w-xs">{phaseDescription}</p>
              <button
                onClick={handleStartSession}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 transition-all duration-200 flex items-center gap-2 hover:scale-105"
              >
                <span>Let&apos;s Begin</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                <span className="ml-1 px-1.5 py-0.5 bg-indigo-500/40 rounded text-[10px] font-medium text-indigo-100">
                  {isMac ? '⌘' : 'Ctrl'}+Enter
                </span>
              </button>
              {/* "Use full tab" link for micro/macro — offers richer experience */}
              {(currentPhase === 'micro' || currentPhase === 'macro') && (
                <p className="text-xs text-slate-400 text-center mt-2">
                  For deep research & more options,{' '}
                  <button
                    onClick={() => {
                      onClose()
                      // The tab will already be synced via onPhaseChange
                    }}
                    className="text-indigo-500 hover:text-indigo-700 underline underline-offset-2 font-medium transition-colors"
                  >
                    use the full {currentPhase === 'micro' ? 'Micro' : 'Macro'} Analysis tab
                  </button>
                </p>
              )}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* ── Input area: always mounted for iOS keyboard, hidden via CSS when inactive ── */}
        {(() => {
          const inputVisible = !waitingToStart && (!isMicroMacroPhase || !['answer-loading', 'answer-for-me'].includes(microMacroStage))
          const progressVisible = !waitingToStart
          return (
            <div className={progressVisible ? 'p-4 border-t border-slate-200' : 'absolute -left-[9999px] w-0 h-0 overflow-hidden'}>
              {/* Segmented progress bar */}
              {progressVisible && (() => {
                const questions = getCurrentQuestions()
                const totalQ = questions.length
                const answeredQ = questions.filter((q: Question) => q.answer && q.answer.trim() !== '').length
                if (totalQ > 0) {
                  return (
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Progress</span>
                        <span className="text-[10px] font-semibold text-slate-500">{answeredQ} of {totalQ} questions</span>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: totalQ }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                              i < answeredQ ? 'bg-indigo-600' : i === currentQuestionIndex ? 'bg-indigo-300' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )
                }
                return null
              })()}
              {saveWarning && progressVisible && (
                <div className="mb-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-amber-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <p className="text-xs text-amber-700">{saveWarning}</p>
                </div>
              )}
              {shallowAnswerWarning && progressVisible && (
                <div className="mb-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-xs font-semibold text-amber-800 mb-2">Your answer seems brief. More detail helps generate better insights.</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setShallowAnswerWarning(false); inputRef.current?.focus(); wantsFocusRef.current = true }}
                      className="flex-1 px-3 py-1.5 text-xs font-semibold bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-lg transition-colors"
                    >
                      Add More Detail
                    </button>
                    <button
                      onClick={() => handleSubmitAnswer(true)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      Continue Anyway
                    </button>
                  </div>
                </div>
              )}
              {/* Textarea + send button: always rendered for iOS, hidden via CSS when not active */}
              <div className={inputVisible ? 'flex gap-2' : 'absolute -left-[9999px] w-0 h-0 overflow-hidden'}>
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                    if (!shallowAnswerWarning) {
                      setInputValue(e.target.value)
                      e.target.style.height = 'auto'
                      e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
                    }
                  }}
                  onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                    if (shallowAnswerWarning) return
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmitAnswer() }
                  }}
                  placeholder="Type your answer..."
                  readOnly={shallowAnswerWarning}
                  className={`flex-1 min-h-[60px] max-h-[160px] resize-none px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm transition-opacity ${
                    shallowAnswerWarning ? 'opacity-50 bg-slate-50' : ''
                  }`}
                  rows={2}
                />
                <button
                  onClick={() => handleSubmitAnswer()}
                  disabled={!inputValue.trim() || isThinking || shallowAnswerWarning}
                  className="self-end p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
              {inputVisible && <p className="mt-2 text-xs text-slate-400">Press Enter to send, Shift+Enter for new line</p>}
            </div>
          )
        })()}
      </>
    )
  }

  // ─── Render: Summary View ─────────────────────────────────────────────────

  const handleReviewChat = (message: string) => {
    if (!message.trim()) return
    const phaseLabel = currentPhase === 'micro' ? "Porter's 5 Forces" :
      currentPhase === 'macro' ? 'DESTEP' : 'SWOT'
    setReviewMessages(prev => [
      ...prev,
      { role: 'user', content: message },
      { role: 'copilot', content: `Got it! I've noted your feedback. This will be included when generating your ${phaseLabel} analysis.` }
    ])
    setReviewInput('')
  }

  const renderSummaryView = () => {
    const questions = getCurrentQuestions()
    const hasChatReview = currentPhase === 'swot' || currentPhase === 'micro' || currentPhase === 'macro'

    let continueLabel = ''
    if (currentPhase === 'swot') {
      continueLabel = 'Save & Continue'
    } else if (currentPhase === 'micro') {
      continueLabel = 'Generate Porter\'s 5 Forces Analysis'
    } else if (currentPhase === 'macro') {
      continueLabel = 'Generate DESTEP Analysis'
    } else if (currentPhase === 'functional') {
      if (currentDepartmentIndex < departments.length - 1) {
        continueLabel = `Save & Continue to ${departments[currentDepartmentIndex + 1]?.name}`
      } else {
        continueLabel = 'Generate Functional Analysis'
      }
    }

    // ── Chat-based review for SWOT, Micro, and Macro phases ──
    if (hasChatReview) {
      return (
        <div className="flex flex-col h-full">
          {/* Scrollable chat area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Review chat messages */}
            {reviewMessages.map((message, index) => (
              <div key={index}>
                {message.role === 'user' ? (
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-indigo-600 text-white rounded-br-md">
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-start">
                    <div className="max-w-[90%] space-y-2">
                      <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-800 rounded-bl-md">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-indigo-600">Copilot</span>
                        </div>
                        <div className="text-sm whitespace-pre-wrap">
                          {message.content.split(/(\*\*.*?\*\*)/).map((part, j) =>
                            part.startsWith('**') && part.endsWith('**')
                              ? <strong key={j}>{part.slice(2, -2)}</strong>
                              : <span key={j}>{part}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div ref={reviewEndRef} />
          </div>

          {/* Chat input for adjustments */}
          <div className="px-4 py-3 border-t border-slate-200 bg-white flex-shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                value={reviewInput}
                onChange={(e) => {
                  setReviewInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleReviewChat(reviewInput)
                  }
                }}
                placeholder="Add context or adjustments..."
                className="flex-1 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 outline-none resize-none text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                rows={1}
                style={{ minHeight: '40px', maxHeight: '120px' }}
              />
              <button
                onClick={() => handleReviewChat(reviewInput)}
                disabled={!reviewInput.trim()}
                className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400">
              Enter to send, Shift+Enter for new line
            </p>
          </div>

          {/* Side-by-side save buttons — matches Foundation ReviewView */}
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex-shrink-0">
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="w-[35%] px-3 py-2.5 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-slate-600 bg-white border border-slate-200 hover:border-slate-300 hover:bg-white/80"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Save & Exit
              </button>
              <button
                onClick={handleSaveAndContinue}
                className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {continueLabel}
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-medium border border-white/30 ml-1">
                  <kbd className="font-sans">{isMac ? '\u2318' : 'Ctrl'}</kbd>
                  <kbd className="font-sans">{'\u21B5'}</kbd>
                </span>
              </button>
            </div>
          </div>
        </div>
      )
    }

    // ── Functional phase: card-based summary layout ──
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
            <CheckIcon className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Review Your Answers</h3>
          <p className="text-slate-500">Click any answer to edit.</p>
        </div>

        <div className="space-y-3 mb-6">
          {questions.map((q, index) => (
            <div
              key={q.id}
              className="bg-slate-50 rounded-lg p-4 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer group"
              onClick={() => handleEditAnswer(index)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-500 mb-1">Q{index + 1}</p>
                  <p className="text-sm text-slate-800 line-clamp-2">{q.answer || '(No answer)'}</p>
                </div>
                <button className="p-1.5 text-slate-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <button
            onClick={handleSaveAndContinue}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
          >
            <CheckIcon className="w-5 h-5" />
            <span>{continueLabel}</span>
            <span className="ml-1 px-1.5 py-0.5 bg-white/20 backdrop-blur-sm rounded text-[11px] border border-white/30">{isMac ? '\u2318' : 'Ctrl'}+Enter</span>
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 text-slate-600 font-medium bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            Save & Exit
          </button>
        </div>
      </div>
    )
  }

  // ─── Render: Generating View ──────────────────────────────────────────────

  const renderGeneratingView = () => (
    <div className="flex-1 flex flex-col items-center justify-center p-6">
      <div className="relative w-14 h-14 mb-6">
        <div className="w-14 h-14 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
      </div>
      <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">Strategy Copilot</p>
      <h3 className="text-xl font-bold text-slate-800 mb-4">
        {currentPhase === 'micro' ? "Generating Porter's 5 Forces" :
         currentPhase === 'macro' ? 'Generating DESTEP Analysis' :
         currentPhase === 'functional' ? 'Generating Functional Analysis' :
         'Generating Analysis'}
      </h3>
      {generationProgress && (
        <div className="w-full max-w-xs">
          <div className="mb-2">
            <div className="w-full bg-slate-200 rounded-full h-1.5">
              <div className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500" style={{ width: `${generationProgress.progress}%` }} />
            </div>
          </div>
          <p className="text-sm text-slate-500 text-center">{generationProgress.message}</p>
        </div>
      )}
    </div>
  )

  // ─── Render: Review View (for Micro/Macro/Functional generation success) ─

  const handleRetryGeneration = () => {
    if (currentPhase === 'micro') {
      handleGenerateMicro()
    } else if (currentPhase === 'macro') {
      handleGenerateMacro()
    } else if (currentPhase === 'functional') {
      handleGenerateFunctional()
    }
  }

  const renderErrorView = () => (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex flex-col items-center text-center pt-8">
        <div className="w-14 h-14 rounded-full bg-rose-100 flex items-center justify-center mb-4">
          <svg className="w-7 h-7 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-2">Generation Failed</h3>
        <p className="text-sm text-slate-600 max-w-xs mb-8">{generatedContent}</p>

        <div className="w-full space-y-3">
          <button
            onClick={handleRetryGeneration}
            className="w-full py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Retry
          </button>
          <button
            onClick={handleReviewContinue}
            className="w-full py-2.5 text-slate-600 text-sm font-medium hover:text-slate-800 transition-colors"
          >
            Skip and continue
          </button>
        </div>
      </div>
    </div>
  )

  const renderReviewView = () => (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex flex-col items-center text-center pt-8">
        <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
          <CheckIcon className="w-7 h-7 text-emerald-600" />
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-2">Analysis Complete</h3>
        <p className="text-sm text-slate-600 max-w-xs mb-8">{generatedContent}</p>

        <p className="text-xs text-slate-400 mb-6">You can review and edit this analysis from its tab later.</p>

        <div className="w-full space-y-3">
          <button
            onClick={handleReviewContinue}
            className="w-full py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Continue
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )

  // ─── Expert Mode Renders ──────────────────────────────────────────────────

  const renderExpertUpload = () => (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      <p className="text-sm text-slate-600 mb-2">
        Upload your strategic documents for each category below. You can also use Deep Search or download question templates.
      </p>

      {validationError && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p className="text-xs text-red-700">{validationError}</p>
        </div>
      )}

      {/* Internal Data Zone */}
      <div className="border border-slate-200 rounded-xl p-4 hover:border-indigo-200 transition-colors">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-slate-900">Internal Data</h4>
            <p className="text-xs text-slate-500">SWOT & Department interviews</p>
          </div>
          {expertInternalFiles.length > 0 && (
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {expertInternalFiles.length} file{expertInternalFiles.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span className="text-sm text-slate-600">Upload documents</span>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              className="hidden"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const fileList = e.target.files
                if (fileList) {
                  const newFiles: UploadedFile[] = Array.from(fileList as FileList).map((f, i) => ({
                    id: `internal-${Date.now()}-${i}`,
                    fileName: f.name,
                    fileSize: `${(f.size / 1024).toFixed(1)} KB`
                  }))
                  setExpertInternalFiles((prev: UploadedFile[]) => [...prev, ...newFiles])
                }
                e.target.value = ''
              }}
            />
          </label>

          <button
            className="flex items-center gap-2 w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors"
            onClick={() => {
              // Download interview template — will connect to API in Step 7
              window.open(`/api/analysis/template?projectId=${projectId}&type=interview`, '_blank')
            }}
          >
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Interview Template
          </button>
        </div>

        {/* Show uploaded files */}
        {expertInternalFiles.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {expertInternalFiles.map((file: UploadedFile) => (
              <div key={file.id} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <svg className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-xs text-slate-700 truncate">{file.fileName}</span>
                  <span className="text-xs text-slate-400 flex-shrink-0">{file.fileSize}</span>
                </div>
                <button
                  onClick={() => setExpertInternalFiles((prev: UploadedFile[]) => prev.filter((f: UploadedFile) => f.id !== file.id))}
                  className="p-0.5 text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Micro Analysis Zone */}
      <div className="border border-slate-200 rounded-xl p-4 hover:border-violet-200 transition-colors">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center">
            <span className="text-xs font-bold text-violet-600">5F</span>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-slate-900">Micro Analysis</h4>
            <p className="text-xs text-slate-500">Porter&apos;s 5 Forces</p>
          </div>
          {(expertMicroFiles.length > 0 || expertDeepSearchMicro) && (
            <span className="text-xs font-medium text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full">
              {expertDeepSearchMicro ? 'Deep Search' : `${expertMicroFiles.length} file${expertMicroFiles.length !== 1 ? 's' : ''}`}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-violet-400 hover:bg-violet-50/30 transition-colors">
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span className="text-sm text-slate-600">Upload documents</span>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              className="hidden"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const fileList = e.target.files
                if (fileList) {
                  const newFiles: UploadedFile[] = Array.from(fileList as FileList).map((f, i) => ({
                    id: `micro-${Date.now()}-${i}`,
                    fileName: f.name,
                    fileSize: `${(f.size / 1024).toFixed(1)} KB`
                  }))
                  setExpertMicroFiles((prev: UploadedFile[]) => [...prev, ...newFiles])
                }
                e.target.value = ''
              }}
            />
          </label>

          <button
            className={`flex items-center gap-2 w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${
              expertDeepSearchMicro
                ? 'border-violet-300 bg-violet-50 text-violet-700'
                : 'border-slate-200 text-slate-600 hover:border-violet-400 hover:bg-violet-50/30'
            }`}
            onClick={() => setExpertDeepSearchMicro(!expertDeepSearchMicro)}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {expertDeepSearchMicro ? 'Deep Search enabled' : 'Use Deep Search'}
          </button>

          <button
            className="flex items-center gap-2 w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-violet-400 hover:bg-violet-50/30 transition-colors"
            onClick={() => {
              window.open(`/api/analysis/template?projectId=${projectId}&type=porters`, '_blank')
            }}
          >
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Porter&apos;s Template
          </button>
        </div>

        {/* Show uploaded files */}
        {expertMicroFiles.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {expertMicroFiles.map((file: UploadedFile) => (
              <div key={file.id} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <svg className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-xs text-slate-700 truncate">{file.fileName}</span>
                  <span className="text-xs text-slate-400 flex-shrink-0">{file.fileSize}</span>
                </div>
                <button
                  onClick={() => setExpertMicroFiles((prev: UploadedFile[]) => prev.filter((f: UploadedFile) => f.id !== file.id))}
                  className="p-0.5 text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Macro Analysis Zone */}
      <div className="border border-slate-200 rounded-xl p-4 hover:border-cyan-200 transition-colors">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-50 flex items-center justify-center">
            <span className="text-xs font-bold text-cyan-600">DST</span>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-slate-900">Macro Analysis</h4>
            <p className="text-xs text-slate-500">DESTEP Framework</p>
          </div>
          {(expertMacroFiles.length > 0 || expertDeepSearchMacro) && (
            <span className="text-xs font-medium text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded-full">
              {expertDeepSearchMacro ? 'Deep Search' : `${expertMacroFiles.length} file${expertMacroFiles.length !== 1 ? 's' : ''}`}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-cyan-400 hover:bg-cyan-50/30 transition-colors">
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span className="text-sm text-slate-600">Upload documents</span>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              className="hidden"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const fileList = e.target.files
                if (fileList) {
                  const newFiles: UploadedFile[] = Array.from(fileList as FileList).map((f, i) => ({
                    id: `macro-${Date.now()}-${i}`,
                    fileName: f.name,
                    fileSize: `${(f.size / 1024).toFixed(1)} KB`
                  }))
                  setExpertMacroFiles((prev: UploadedFile[]) => [...prev, ...newFiles])
                }
                e.target.value = ''
              }}
            />
          </label>

          <button
            className={`flex items-center gap-2 w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${
              expertDeepSearchMacro
                ? 'border-cyan-300 bg-cyan-50 text-cyan-700'
                : 'border-slate-200 text-slate-600 hover:border-cyan-400 hover:bg-cyan-50/30'
            }`}
            onClick={() => setExpertDeepSearchMacro(!expertDeepSearchMacro)}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {expertDeepSearchMacro ? 'Deep Search enabled' : 'Use Deep Search'}
          </button>

          <button
            className="flex items-center gap-2 w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-cyan-400 hover:bg-cyan-50/30 transition-colors"
            onClick={() => {
              window.open(`/api/analysis/template?projectId=${projectId}&type=destep`, '_blank')
            }}
          >
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download DESTEP Template
          </button>
        </div>

        {/* Show uploaded files */}
        {expertMacroFiles.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {expertMacroFiles.map((file: UploadedFile) => (
              <div key={file.id} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <svg className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-xs text-slate-700 truncate">{file.fileName}</span>
                  <span className="text-xs text-slate-400 flex-shrink-0">{file.fileSize}</span>
                </div>
                <button
                  onClick={() => setExpertMacroFiles((prev: UploadedFile[]) => prev.filter((f: UploadedFile) => f.id !== file.id))}
                  className="p-0.5 text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Validate Button */}
      <div className="pt-2">
        {(expertInternalFiles.length === 0 && expertMicroFiles.length === 0 && expertMacroFiles.length === 0 && !expertDeepSearchMicro && !expertDeepSearchMacro) ? (
          <div className="text-center py-3">
            <p className="text-xs text-slate-400">Upload at least one file or enable Deep Search to proceed</p>
          </div>
        ) : (
          <button
            onClick={handleExpertValidate}
            className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Validate Data
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
        )}

        <button
          onClick={handleExpertGenerate}
          className="w-full mt-2 py-2.5 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm"
        >
          Skip validation & generate
        </button>
      </div>
    </div>
  )

  const renderExpertValidating = () => (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mb-4 animate-pulse">
        <svg className="w-8 h-8 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-2">Validating Your Data</h3>
      <p className="text-sm text-slate-500 max-w-xs">
        Checking coverage, respondent diversity, specificity, consistency, and recency...
      </p>
    </div>
  )

  const renderExpertValidationReport = () => {
    const report = validationReport
    if (!report) return renderExpertValidating()

    const coverageIcon = (level: string) => {
      if (level === 'full') return <span className="text-emerald-500">&#10003;</span>
      if (level === 'partial') return <span className="text-amber-500">&#9888;</span>
      return <span className="text-red-500">&#10007;</span>
    }

    const qualityColor = (score: string) => {
      if (score === 'strong' || score === 'rich') return 'text-emerald-600 bg-emerald-50'
      if (score === 'adequate') return 'text-amber-600 bg-amber-50'
      return 'text-red-600 bg-red-50'
    }

    const hasGaps = report.areas?.some((a: any) => a.coverageLevel !== 'full')

    return (
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Score header */}
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
            report.overallScore >= 7 ? 'bg-emerald-100 text-emerald-700'
            : report.overallScore >= 4 ? 'bg-amber-100 text-amber-700'
            : 'bg-red-100 text-red-700'
          }`}>
            {report.overallScore}/10
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">
              {report.recommendation === 'full_coverage' ? 'Full Coverage'
                : report.recommendation === 'partial_gaps' ? 'Partial — Gaps Found'
                : 'Minimal Data'}
            </p>
            <p className="text-xs text-slate-500">{report.summary}</p>
          </div>
        </div>

        {/* Coverage areas */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Coverage Areas</h4>
          {report.areas?.map((area: any, idx: number) => (
            <div key={idx} className="border border-slate-200 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                {coverageIcon(area.coverageLevel)}
                <span className="text-sm font-semibold text-slate-900">{area.area}</span>
                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${qualityColor(area.dataQuality)}`}>
                  {area.dataQuality}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-1">{area.details}</p>
              {area.gaps?.length > 0 && (
                <div className="mt-1">
                  {area.gaps.map((gap: string, gi: number) => (
                    <p key={gi} className="text-xs text-red-600 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-400 flex-shrink-0" />
                      {gap}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quality checks */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data Quality</h4>
          <div className="grid grid-cols-2 gap-2">
            {report.dataQualityChecks && Object.entries(report.dataQualityChecks).map(([key, check]: [string, any]) => (
              <div key={key} className="border border-slate-200 rounded-lg p-2">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-medium text-slate-700 capitalize">{key}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${qualityColor(check.score)}`}>
                    {check.score}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 leading-tight">{check.details}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Respondent diversity */}
        {report.respondentDiversity && (
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-slate-700">Respondent Diversity</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${qualityColor(report.respondentDiversity.score)}`}>
                {report.respondentDiversity.score}
              </span>
            </div>
            <p className="text-xs text-slate-500">{report.respondentDiversity.details}</p>
            <div className="flex gap-3 mt-1">
              <span className="text-[10px] text-slate-400">{report.respondentDiversity.uniqueDepartments} depts</span>
              <span className="text-[10px] text-slate-400">{report.respondentDiversity.uniqueRoles} roles</span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 space-y-2">
          <button
            onClick={handleExpertGenerate}
            className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            {report.recommendation === 'full_coverage' ? 'Generate Analysis' : 'Generate with Available Data'}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>
          {hasGaps && (
            <button
              onClick={() => setExpertStep('gap-resolution')}
              className="w-full py-2.5 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Resolve Gaps First
            </button>
          )}
        </div>
      </div>
    )
  }

  const renderExpertGapResolution = () => {
    const report = validationReport
    const gapAreas = report?.areas?.filter((a: any) => a.coverageLevel !== 'full') || []

    return (
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center">
            <svg className="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {gapAreas.length} area{gapAreas.length !== 1 ? 's' : ''} with gaps
            </h3>
            <p className="text-xs text-slate-500">Upload additional files to address these gaps</p>
          </div>
        </div>

        {/* Gap areas with upload options */}
        {gapAreas.map((area: any, idx: number) => (
          <div key={idx} className="border border-orange-200 rounded-xl p-4 bg-orange-50/30">
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                area.coverageLevel === 'missing' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {area.coverageLevel === 'missing' ? 'Missing' : 'Partial'}
              </span>
              <span className="text-sm font-semibold text-slate-900">{area.area}</span>
            </div>
            {area.gaps?.map((gap: string, gi: number) => (
              <p key={gi} className="text-xs text-slate-600 flex items-center gap-1.5 mb-1">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                {gap}
              </p>
            ))}
            <label className="mt-2 flex items-center gap-2 px-3 py-2 border border-dashed border-orange-300 rounded-lg cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-colors">
              <svg className="w-4 h-4 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span className="text-xs text-orange-600">Upload additional files for {area.area}</span>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                className="hidden"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const fileList = e.target.files
                  if (fileList) {
                    const newFiles: UploadedFile[] = Array.from(fileList as FileList).map((f, i) => ({
                      id: `gap-${Date.now()}-${i}`,
                      fileName: f.name,
                      fileSize: `${(f.size / 1024).toFixed(1)} KB`
                    }))
                    if (area.area.includes('Internal') || area.area.includes('Department')) {
                      setExpertInternalFiles((prev: UploadedFile[]) => [...prev, ...newFiles])
                    } else if (area.area.includes('Micro')) {
                      setExpertMicroFiles((prev: UploadedFile[]) => [...prev, ...newFiles])
                    } else if (area.area.includes('Macro')) {
                      setExpertMacroFiles((prev: UploadedFile[]) => [...prev, ...newFiles])
                    }
                  }
                  if (e.target) e.target.value = ''
                }}
              />
            </label>
          </div>
        ))}

        {/* Actions */}
        <div className="pt-2 space-y-2">
          <button
            onClick={handleExpertValidate}
            className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Re-validate
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            onClick={handleExpertGenerate}
            className="w-full py-2.5 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm"
          >
            Continue with available data
          </button>
          <button
            onClick={() => setExpertStep('upload')}
            className="w-full py-2 text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            Back to Upload
          </button>
        </div>
      </div>
    )
  }

  const renderExpertGenerating = () => (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-full bg-purple-50 flex items-center justify-center mb-4 animate-pulse">
        <svg className="w-8 h-8 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-2">Generating Analysis</h3>
      <p className="text-sm text-slate-500 max-w-xs mb-4">
        {generationProgress?.message || 'Building your SWOT, Micro, Macro, and Department analysis...'}
      </p>
      {generationProgress && (
        <div className="w-full max-w-xs">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
              style={{ width: `${generationProgress.progress || 0}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-1">{generationProgress.progress || 0}%</p>
        </div>
      )}
      {generationError && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-xs text-red-700">{generationError}</p>
          <button
            onClick={() => setExpertStep('upload')}
            className="mt-2 text-xs text-red-600 underline hover:text-red-800"
          >
            Back to upload
          </button>
        </div>
      )}
    </div>
  )

  const renderExpertComplete = () => (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-2">Analysis Complete</h3>
      <p className="text-sm text-slate-500 max-w-xs mb-6">
        Your situational analysis has been generated across all tabs.
      </p>
      <button
        onClick={() => {
          onGenerateComplete()
          onClose()
        }}
        className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
      >
        View Results
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
        </svg>
      </button>
    </div>
  )

  const renderExpertContent = () => {
    switch (expertStep) {
      case 'upload': return renderExpertUpload()
      case 'validating': return renderExpertValidating()
      case 'validation-report': return renderExpertValidationReport()
      case 'gap-resolution': return renderExpertGapResolution()
      case 'generating': return renderExpertGenerating()
      case 'complete': return renderExpertComplete()
    }
  }

  // ─── Main Render ──────────────────────────────────────────────────────────

  if (!mounted) return null

  // Determine what to render in the content area
  const renderContent = () => {
    // Expert mode routing
    if (mode === 'expert') return renderExpertContent()

    // Prompt screens (no stepper content)
    if (currentPhase === 'micro-macro-prompt') return renderMicroMacroPrompt()
    if (currentPhase === 'functional-prompt') return renderFunctionalPrompt()
    if (currentPhase === 'functional-no-departments') return renderNoDepartments()

    // Documents and generate steps
    if (currentPhase === 'documents') return renderDocumentsStep()
    if (currentPhase === 'generate') return renderGenerateStep()

    // Chat-based phases (SWOT, Micro, Macro, Functional)
    if (viewState === 'chat') return renderChatView()
    if (viewState === 'summary') return renderSummaryView()
    if (viewState === 'generating') return renderGeneratingView()
    if (viewState === 'review') return renderReviewView()
    if (viewState === 'error') return renderErrorView()

    return renderChatView()
  }

  const showStepper = mode === 'expert' || !['micro-macro-prompt', 'functional-prompt', 'functional-no-departments'].includes(currentPhase)

  const panelContent = (
    <div
      ref={panelRef}
      className={`fixed top-0 right-0 h-full bg-white shadow-2xl border-l border-slate-200 z-[9999] flex flex-col transform transition-all duration-300 ease-out ${
        panelSize === 'maximized' ? 'left-[60px]' : panelSize === 'expanded' ? 'w-[55%] min-w-[500px] max-w-[900px]' : 'w-[35%] min-w-[400px] max-w-[550px]'
      } ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
    >
      {/* Compact Header — matches Strategy panel style */}
      <div className="border-b border-slate-200 px-4 py-3">
        {/* Single row: stepper + title + buttons */}
        <div className="flex items-center gap-3">
          {/* Stepper */}
          {showStepper && <div className="flex-shrink-0">{renderStepper()}</div>}

          {/* Title */}
          <h2 className="text-sm font-bold text-slate-900 flex-1 truncate">
            {getHeaderTitle()}
          </h2>

          {/* Resize Buttons — matches Foundation GuidedSessionPanel */}
          <div className="flex items-center gap-0.5 flex-shrink-0">
            {/* Maximize toggle — square icon = full screen */}
            <button
              onClick={toggleMaximized}
              className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${panelSize === 'maximized' ? 'bg-slate-100' : ''}`}
              title={panelSize === 'maximized' ? 'Exit full width' : 'Full width'}
            >
              {panelSize === 'maximized' ? (
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M15 9h4.5M15 9V4.5M9 15v4.5M9 15H4.5M15 15h4.5M15 15v4.5" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75h16.5v16.5H3.75z" />
                </svg>
              )}
            </button>
            {/* Expand toggle — horizontal arrows = wider */}
            <button
              onClick={toggleExpanded}
              className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${panelSize === 'expanded' ? 'bg-slate-100' : ''}`}
              title={panelSize === 'expanded' ? 'Default size' : 'Expand panel'}
            >
              {panelSize === 'expanded' ? (
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 12H5.25M9 8.25L5.25 12 9 15.75M15 8.25l3.75 3.75L15 15.75" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15L12 18.75 15.75 15M8.25 9L12 5.25 15.75 9" transform="rotate(90 12 12)" />
                </svg>
              )}
            </button>
            {/* Close — right chevron */}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Collapse panel"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {renderContent()}
      </div>
    </div>
  )

  return createPortal(panelContent, document.body)
}
