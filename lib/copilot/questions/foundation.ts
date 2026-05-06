/**
 * Foundation Guided Session Questions
 *
 * These questions are used in the Copilot flow to gather information
 * from users who don't have documents to upload. The answers are used
 * to generate Foundation component content.
 *
 * Source: COPILOT_FLOW.md Section 4.3
 */

export interface GuidedQuestion {
  id: string
  questionNumber: number
  questionText: string
  helpText?: string // Optional hint for users
  placeholder?: string // Placeholder text for the input
  whatItCaptures: string // Description of what this question captures
  examples?: string[] // Example answers to guide users
}

export interface ComponentQuestions {
  component: string
  componentLabel: string
  description: string
  questions: GuidedQuestion[]
}

// ============================================
// WHO WE ARE (7 Questions)
// Source: Knowledge Hub - Foundation > Who We Are > Seven Questions Framework
// ============================================

export const WHO_WE_ARE_QUESTIONS: GuidedQuestion[] = [
  {
    id: 'wwa-1',
    questionNumber: 1,
    questionText: 'Let\'s start simple - what type of organization are you? Don\'t overthink it.',
    helpText: 'Just the basics: tech company, retailer, consultancy, manufacturer, etc.',
    placeholder: 'We are a...',
    whatItCaptures: 'Company Type',
    examples: [
      'An F&B retail company',
      'A logistics company',
      'A management consultancy',
      'A real estate developer',
    ],
  },
  {
    id: 'wwa-2',
    questionNumber: 2,
    questionText: 'What do you sell or provide? Just list your main products or services.',
    helpText: 'Keep it factual - no need for fancy descriptions',
    placeholder: 'We offer...',
    whatItCaptures: 'What We Provide',
    examples: [
      'Meals, desserts, and beverages',
      'Freight forwarding, warehousing, and last-mile delivery',
      'Strategy consulting and organizational design',
      'Residential apartments and commercial offices',
    ],
  },
  {
    id: 'wwa-3',
    questionNumber: 3,
    questionText: 'Who buys from you? What industries or customer types?',
    helpText: 'Be specific about who your actual customers are',
    placeholder: 'Our customers are...',
    whatItCaptures: 'Target Segment',
    examples: [
      'Urban consumers aged 18-45',
      'E-commerce, retail, and healthcare businesses',
      'Mid-size companies with 100-500 employees',
      'Individual homebuyers and small investors',
    ],
  },
  {
    id: 'wwa-4',
    questionNumber: 4,
    questionText: 'Where do you operate geographically?',
    helpText: 'Cities, regions, countries - where are you actually present?',
    placeholder: 'We operate in...',
    whatItCaptures: 'Geographic Location',
    examples: [
      'Cairo, Alexandria, and Giza',
      'Egypt and Saudi Arabia',
      'Across the UAE',
      '12 countries in the MENA region',
    ],
  },
  {
    id: 'wwa-5',
    questionNumber: 5,
    questionText: 'How do customers find and buy from you? What are your sales channels?',
    helpText: 'Direct sales, online, partners, retail stores, etc.',
    placeholder: 'Customers reach us through...',
    whatItCaptures: 'How We Get Clients',
    examples: [
      'Dine-in restaurants, delivery apps, and takeaway counters',
      'Direct sales team and channel partners',
      'Referrals and RFP responses',
      'Real estate brokers and direct marketing',
    ],
  },
  {
    id: 'wwa-6',
    questionNumber: 6,
    questionText: 'How do you operate internally? What\'s your delivery model?',
    helpText: 'How does work actually get done? What systems or processes?',
    placeholder: 'We operate through...',
    whatItCaptures: 'How We Operate',
    examples: [
      'Central kitchens supplying all outlets with standardized recipes',
      'Own fleet with real-time tracking and warehouse network',
      'Project-based teams with senior partner oversight',
      'In-house construction teams with contracted specialists',
    ],
  },
  {
    id: 'wwa-7',
    questionNumber: 7,
    questionText: 'What makes you different from competitors? Be specific.',
    helpText: 'Not marketing fluff - what\'s the actual difference?',
    placeholder: 'We differentiate through...',
    whatItCaptures: 'Competitive Proposition',
    examples: [
      'Consistent food quality through standardized central production',
      'Real-time visibility and faster delivery than competitors',
      'Deep sector expertise in healthcare and financial services',
      'On-time handover record and post-delivery support',
    ],
  },
]

// ============================================
// PURPOSE (4 Questions)
// ============================================

export const PURPOSE_QUESTIONS: GuidedQuestion[] = [
  {
    id: 'purpose-1',
    questionNumber: 1,
    questionText: 'Take me back to the beginning - why was this organization created? What problem sparked it all?',
    helpText: 'What was the original motivation or gap in the market?',
    placeholder: 'We were created to...',
    whatItCaptures: 'Origin & Why',
    examples: [
      'To make quality food accessible to everyday families',
      'To solve the inefficiencies in regional logistics',
      'To help businesses navigate digital transformation',
      'To create affordable housing without compromising quality',
    ],
  },
  {
    id: 'purpose-2',
    questionNumber: 2,
    questionText: 'Who benefits most from what you do? How are their lives or businesses better because of you?',
    helpText: 'Think about the real human impact you create',
    placeholder: 'We help...',
    whatItCaptures: 'Impact Focus',
    examples: [
      'Busy professionals who get reliable, delicious meals without cooking',
      'Businesses that can now deliver products faster and more reliably',
      'Companies that become more competitive through better strategy',
      'Families who can finally own their dream home',
    ],
  },
  {
    id: 'purpose-3',
    questionNumber: 3,
    questionText: 'Here\'s a thought experiment: if your organization disappeared tomorrow, what would the world actually lose?',
    helpText: 'What unique value would be gone?',
    placeholder: 'The world would lose...',
    whatItCaptures: 'Unique Contribution',
    examples: [
      'A trusted source of comfort food that brings people together',
      'A logistics partner that truly understands local market needs',
      'Strategic thinking that helps businesses thrive, not just survive',
      'Communities designed for how people actually want to live',
    ],
  },
  {
    id: 'purpose-4',
    questionNumber: 4,
    questionText: 'When your team wakes up for work, what feeling do you want them to have about why they\'re coming in?',
    helpText: 'The emotional "why" that drives your people',
    placeholder: 'We want our people to feel...',
    whatItCaptures: 'Emotional Resonance',
    examples: [
      'Proud to make someone\'s day better with every meal served',
      'Part of something that\'s transforming an entire industry',
      'That their ideas directly shape the future of our clients',
      'They\'re building something that will outlast them',
    ],
  },
]

// ============================================
// WINNING ASPIRATION (4 Questions)
// ============================================

export const WINNING_ASPIRATION_QUESTIONS: GuidedQuestion[] = [
  {
    id: 'wa-1',
    questionNumber: 1,
    questionText: 'Close your eyes and imagine it\'s 3 years from now - you\'ve "won." Paint me that picture. What does success look like?',
    helpText: 'Describe the future state in vivid, exciting detail',
    placeholder: 'In 3 years, we will have...',
    whatItCaptures: 'Vision of Victory',
    examples: [
      'We\'re the go-to brand for quick, quality meals in every major city',
      'We\'ve become the most trusted logistics partner in the MENA region',
      'Our clients see us as essential to their strategic success',
      'We\'ve delivered 10,000 homes that families are proud to live in',
    ],
  },
  {
    id: 'wa-2',
    questionNumber: 2,
    questionText: 'What specific achievements would make you say "we made it"? Give me something measurable.',
    helpText: 'Think concrete milestones - numbers, percentages, achievements',
    placeholder: 'We will know we\'ve succeeded when...',
    whatItCaptures: 'Success Criteria',
    examples: [
      '100 outlets across 5 countries with 90%+ customer satisfaction',
      'Processing 1M+ shipments annually with 99% on-time delivery',
      '50+ enterprise clients with 80% renewal rate',
      '5,000 units delivered on schedule with zero major defects',
    ],
  },
  {
    id: 'wa-3',
    questionNumber: 3,
    questionText: 'What\'s the bold, stretch goal that excites you but also scares you a little?',
    helpText: 'The ambitious target that would really be something',
    placeholder: 'Our ambitious goal is...',
    whatItCaptures: 'Stretch Element',
    examples: [
      'Become a household name that people recommend to friends',
      'Disrupt the industry with tech that competitors try to copy',
      'Be invited to advise on national-level strategic initiatives',
      'Build communities that win design and sustainability awards',
    ],
  },
  {
    id: 'wa-4',
    questionNumber: 4,
    questionText: 'In 3 years, where do you want to stand compared to your competitors? What\'s your market position?',
    helpText: 'Leader? Challenger? Specialist? Disruptor?',
    placeholder: 'We want to be...',
    whatItCaptures: 'Market Position',
    examples: [
      'The #1 choice for quality-conscious diners in our category',
      'The premier logistics partner that others benchmark against',
      'The strategic consultancy that top executives trust most',
      'The developer known for setting new standards in the industry',
    ],
  },
]

// ============================================
// NORTH STAR (5 Questions)
// ============================================

export const NORTH_STAR_QUESTIONS: GuidedQuestion[] = [
  {
    id: 'ns-1',
    questionNumber: 1,
    questionText: 'Let\'s talk numbers. What financial metric would tell you the business is healthy and growing?',
    helpText: 'Revenue, margins, growth rate - what matters most financially?',
    placeholder: 'Our key financial metric is...',
    whatItCaptures: 'Financial',
    examples: [
      'Revenue growth of 25% year-over-year',
      'Gross margin above 40%',
      'Monthly recurring revenue of $1M+',
      'Operating profit margin of 15%+',
    ],
  },
  {
    id: 'ns-2',
    questionNumber: 2,
    questionText: 'What about your customers? What metric would show they love what you\'re doing?',
    helpText: 'Retention, satisfaction, engagement, growth in customers',
    placeholder: 'For customers, we track...',
    whatItCaptures: 'Customer',
    examples: [
      'Customer retention rate above 85%',
      'Net Promoter Score (NPS) of 50+',
      'Monthly active users growing 10%+ monthly',
      'Customer acquisition cost below $100',
    ],
  },
  {
    id: 'ns-3',
    questionNumber: 3,
    questionText: 'Operationally, what metric proves your engine is running smoothly?',
    helpText: 'Efficiency, quality, delivery speed, error rates',
    placeholder: 'Operationally, we measure...',
    whatItCaptures: 'Operational',
    examples: [
      'On-time delivery rate of 99%+',
      'Average fulfillment time under 24 hours',
      'Quality defect rate below 1%',
      'System uptime of 99.9%',
    ],
  },
  {
    id: 'ns-4',
    questionNumber: 4,
    questionText: 'What about your team? What metric would show your people are thriving?',
    helpText: 'Engagement, retention, development, satisfaction',
    placeholder: 'For our people, we focus on...',
    whatItCaptures: 'People',
    examples: [
      'Employee engagement score above 80%',
      'Staff turnover below 15% annually',
      'Internal promotion rate of 30%+',
      'Training completion rate of 90%+',
    ],
  },
  {
    id: 'ns-5',
    questionNumber: 5,
    questionText: 'If you could only look at ONE number to know if everything is working, what would it be?',
    helpText: 'This is your ultimate North Star - the metric that captures success',
    placeholder: 'Our North Star metric is...',
    whatItCaptures: 'Primary North Star',
    examples: [
      'Number of happy repeat customers per month',
      'Total orders fulfilled with 5-star ratings',
      'Net revenue retention rate',
      'Units delivered on-time with zero rework',
    ],
  },
]

// ============================================
// CORE VALUES (5 Questions)
// ============================================

export const CORE_VALUES_QUESTIONS: GuidedQuestion[] = [
  {
    id: 'cv-1',
    questionNumber: 1,
    questionText: 'Think of your best team member - the one who perfectly embodies your culture. What 3 behaviors do they consistently show?',
    helpText: 'The specific actions that make someone a culture champion',
    placeholder: 'Our best people always...',
    whatItCaptures: 'Positive Behaviors',
    examples: [
      'They admit mistakes quickly, help others without being asked, and share knowledge openly',
      'They challenge ideas respectfully, follow through on commitments, and celebrate others\' wins',
      'They stay calm under pressure, find solutions not blame, and mentor junior colleagues',
      'They put customers first, communicate transparently, and take ownership of problems',
    ],
  },
  {
    id: 'cv-2',
    questionNumber: 2,
    questionText: 'What behavior is absolutely unacceptable here - even if the person delivers amazing results?',
    helpText: 'Where\'s the line that can\'t be crossed?',
    placeholder: 'We would never tolerate...',
    whatItCaptures: 'Non-negotiables',
    examples: [
      'Blaming others, hiding mistakes, or taking credit for someone else\'s work',
      'Being disrespectful to colleagues, cutting corners on quality, or lying to customers',
      'Hoarding information, undermining teammates, or ignoring safety protocols',
      'Breaking trust, missing deadlines without communication, or disrespecting diversity',
    ],
  },
  {
    id: 'cv-3',
    questionNumber: 3,
    questionText: 'Picture your team at its absolute best. What does that look like? How are people interacting?',
    helpText: 'The magic that happens when everything clicks',
    placeholder: 'At our best, we...',
    whatItCaptures: 'Team Dynamics',
    examples: [
      'Ideas flow freely, debates are healthy, and decisions happen fast',
      'Everyone knows the goal, helps each other, and celebrates wins together',
      'People speak up, listen deeply, and build on each other\'s ideas',
      'Trust is high, handoffs are smooth, and problems get solved collaboratively',
    ],
  },
  {
    id: 'cv-4',
    questionNumber: 4,
    questionText: 'How do you want your people to treat customers - especially when things get tough?',
    helpText: 'The gold standard for customer interactions',
    placeholder: 'With customers, we...',
    whatItCaptures: 'Customer Treatment',
    examples: [
      'We listen first, never make excuses, and always find a way to help',
      'We\'re honest about what we can deliver, proactive about problems, and generous with our time',
      'We treat every customer like our most important one, respond quickly, and follow up until it\'s resolved',
      'We admit when we\'re wrong, go the extra mile to make it right, and thank them for their patience',
    ],
  },
  {
    id: 'cv-5',
    questionNumber: 5,
    questionText: 'Last one! When someone asks your employees "what\'s it like working there?" what do you want them to say?',
    helpText: 'The reputation you want your culture to have',
    placeholder: 'People say working here is...',
    whatItCaptures: 'Culture Identity',
    examples: [
      'It\'s challenging but rewarding - you grow faster here than anywhere else',
      'The people are incredible - everyone genuinely wants each other to succeed',
      'You\'re trusted to do your best work, and your ideas actually matter',
      'It feels like a family that also happens to do great work together',
    ],
  },
]

// ============================================
// COMPONENT CONFIGURATIONS
// ============================================

export const FOUNDATION_COMPONENTS: ComponentQuestions[] = [
  {
    component: 'who-we-are',
    componentLabel: 'Who We Are',
    description: 'Define your organization\'s identity - what makes you unique, your history, and your market position.',
    questions: WHO_WE_ARE_QUESTIONS,
  },
  {
    component: 'purpose',
    componentLabel: 'Purpose',
    description: 'Articulate why your organization exists beyond making money - your reason for being.',
    questions: PURPOSE_QUESTIONS,
  },
  {
    component: 'winning-aspiration',
    componentLabel: 'Winning Aspiration',
    description: 'Describe your ambitious vision of success - what winning looks like for your organization.',
    questions: WINNING_ASPIRATION_QUESTIONS,
  },
  {
    component: 'north-star',
    componentLabel: 'North Star',
    description: 'Identify the key metrics that best indicate whether you\'re achieving your purpose.',
    questions: NORTH_STAR_QUESTIONS,
  },
  {
    component: 'core-values',
    componentLabel: 'Core Values',
    description: 'Define 3-5 values with descriptive behaviors that guide decision-making across your organization.',
    questions: CORE_VALUES_QUESTIONS,
  },
]

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get questions for a specific Foundation component
 */
export function getComponentQuestions(component: string): ComponentQuestions | undefined {
  return FOUNDATION_COMPONENTS.find((c) => c.component === component)
}

/**
 * Get total question count for all Foundation components
 */
export function getTotalQuestionCount(): number {
  return FOUNDATION_COMPONENTS.reduce((total, component) => total + component.questions.length, 0)
}

/**
 * Initialize a new guided session with empty answers
 */
export function initializeSessionQuestions(component: string): GuidedQuestion[] | null {
  const componentConfig = getComponentQuestions(component)
  if (!componentConfig) return null

  return componentConfig.questions.map((q) => ({
    ...q,
    answer: null,
    answeredAt: null,
    followUps: [],
  }))
}

// Type for session question with answer data
export interface SessionQuestion extends GuidedQuestion {
  answer: string | null
  answeredAt: Date | null
  followUps: Array<{
    question: string
    answer: string
    answeredAt: Date
  }>
}
