/**
 * Competitive Strategy (Value Discipline Diagnostic) Configuration
 *
 * Based on Treacy and Wiersema's Three Value Disciplines framework.
 * Assesses strategic alignment between market demands and organizational capabilities.
 *
 * Point-based selection system: 0 (not selected), 1 (partial match), 2 (full match)
 */

// ===========================================
// TYPE DEFINITIONS
// ===========================================

export type DisciplineKey = 'btc' | 'bts' | 'bp'

// Point-based selection: 0 = not selected, 1 = partial, 2 = full
export type SelectionValue = 0 | 1 | 2

export interface FactorAnswer {
  title: string
  description: string
}

export interface Factor {
  id: number
  name: string
  description: string
  btc: FactorAnswer
  bts: FactorAnswer
  bp: FactorAnswer
}

export interface FactorSelections {
  btc: SelectionValue
  bts: SelectionValue
  bp: SelectionValue
}

export interface SelectionsState {
  [factorId: number]: FactorSelections
}

export interface DisciplinePoints {
  btc: number
  bts: number
  bp: number
}

export interface DisciplineTotals extends DisciplinePoints {
  total: number // Grand total of all points across all disciplines
}

export interface GapZone {
  label: string
  color: string
  bg: string
  border: string
  textColor: string
}

export interface CompetitiveStrategyResult {
  externalTotals: DisciplineTotals
  internalTotals: DisciplineTotals
  externalDirection: string[]
  internalDirection: string[]
  externalGap: number
  internalGap: number
  externalZone: GapZone
  internalZone: GapZone
  isAligned: boolean
  alignmentMessage: string
}

// ===========================================
// VALUE DISCIPLINE DEFINITIONS
// ===========================================

export const disciplineInfo: Record<DisciplineKey, { name: string; fullName: string; subtitle: string; color: string }> = {
  btc: {
    name: 'BTC',
    fullName: 'Best Total Cost',
    subtitle: 'Operational Excellence',
    color: '#0369a1' // blue
  },
  bts: {
    name: 'BTS',
    fullName: 'Best Total Solution',
    subtitle: 'Customer Intimacy',
    color: '#047857' // green
  },
  bp: {
    name: 'BP',
    fullName: 'Best Product',
    subtitle: 'Product Leadership',
    color: '#7c3aed' // purple
  }
}

// ===========================================
// EXTERNAL DYNAMICS FACTORS (10 factors)
// ===========================================

export const externalFactors: Factor[] = [
  {
    id: 1,
    name: 'Market Growth Rate',
    description: 'How would you describe the growth rate of your market?',
    btc: { title: 'Slow or stable', description: 'Mature market with predictable demand patterns' },
    bts: { title: 'Moderate with diverse needs', description: 'Growing segments with varied customer requirements' },
    bp: { title: 'Rapid and innovation-driven', description: 'Fast-changing market where new solutions displace old ones quickly' },
  },
  {
    id: 2,
    name: 'Competition Dynamics / Customer Selection',
    description: 'What drives customers to choose between competitors?',
    btc: { title: 'Price Driven', description: 'Customers compare and select mainly based on cost' },
    bts: { title: 'Relationship Driven', description: 'Trust, service quality and personal connections win deals' },
    bp: { title: 'Innovation Driven', description: 'Customers seek the most advanced or differentiated offering' },
  },
  {
    id: 3,
    name: 'Customer Behavior',
    description: 'How would you describe your typical customer behavior?',
    btc: { title: 'Price-conscious', description: 'Customers optimize for the lowest total cost of ownership' },
    bts: { title: 'Personalized service and experience', description: 'Customers pay more for tailored solutions and attentive service' },
    bp: { title: 'Seek the latest innovations', description: 'Customers are early adopters willing to pay a premium for the best' },
  },
  {
    id: 4,
    name: 'Technological Change',
    description: 'How rapidly is technology changing in your industry?',
    btc: { title: 'Incremental improvements', description: 'Technology evolves slowly, focus is on optimizing existing processes' },
    bts: { title: 'Moderate technological evolution', description: 'Steady adoption of new tools to serve customers better' },
    bp: { title: 'Disruptive and rapid innovation', description: 'Frequent breakthroughs that reshape the competitive landscape' },
  },
  {
    id: 5,
    name: 'Regulatory Environment',
    description: 'How does the regulatory environment affect your industry?',
    btc: { title: 'Stable, low regulation', description: 'Minimal regulatory burden, competition driven by market forces' },
    bts: { title: 'Moderate regulation with compliance focus', description: 'Compliance requirements create need for specialized service' },
    bp: { title: 'Regulatory changes driving innovation', description: 'New regulations create opportunities for innovative solutions' },
  },
  {
    id: 6,
    name: 'Supply Chain Complexity',
    description: 'How would you describe your supply chain requirements?',
    btc: { title: 'Highly efficient and simplified', description: 'Lean, cost-optimized supply chains with standard processes' },
    bts: { title: 'Flexible, tailored to customer needs', description: 'Adaptable logistics that serve different customer segments' },
    bp: { title: 'Adaptive to support innovation', description: 'Agile supply chains that can quickly bring new products to market' },
  },
  {
    id: 7,
    name: 'Industry Products Life Cycle',
    description: 'Where are your industry products in their life cycle?',
    btc: { title: 'Mature Products', description: 'Well-established offerings with little differentiation left' },
    bts: { title: 'Growing industry with customer differentiation', description: 'Expanding market where customer-specific variants matter' },
    bp: { title: 'Emerging products with high innovation potential', description: 'Early-stage products where R&D and features drive adoption' },
  },
  {
    id: 8,
    name: 'Customer Need',
    description: 'What is the primary need your customers are trying to fulfill?',
    btc: { title: 'Mature Products', description: 'Reliable, proven solutions at the best possible price' },
    bts: { title: 'Personalized Experience', description: 'Solutions shaped around individual customer contexts' },
    bp: { title: 'Top Notch Quality', description: 'The highest quality, most advanced product available' },
  },
  {
    id: 9,
    name: 'Market Product Mix Requirement',
    description: 'What kind of product mix does the market require?',
    btc: { title: 'Standardized & Specific', description: 'Narrow, focused catalog optimized for efficiency' },
    bts: { title: 'One Stop Shop with Variety', description: 'Broad range covering multiple needs under one roof' },
    bp: { title: 'High End & Integrated', description: 'Premium, integrated solutions with advanced capabilities' },
  },
  {
    id: 10,
    name: 'Switching Costs / Customer Lock-in',
    description: 'How easy is it for customers to switch providers?',
    btc: { title: 'Low — customers easily switch on price', description: 'Minimal barriers; customers move to whoever offers the best price' },
    bts: { title: 'Moderate — relationships create stickiness', description: 'Personal relationships and service history make switching costly' },
    bp: { title: 'High — proprietary technology creates lock-in', description: 'Technical integration and IP make switching very difficult' },
  }
]

// ===========================================
// INTERNAL DYNAMICS FACTORS (10 factors)
// ===========================================

export const internalFactors: Factor[] = [
  {
    id: 1,
    name: 'Operational Efficiency',
    description: 'How would you describe your operational capabilities?',
    btc: { title: 'Highly efficient, cost-effective processes', description: 'Operations are built around eliminating waste and reducing cost' },
    bts: { title: 'Customizable processes for niche markets', description: 'Operations flex to serve different customer segments and needs' },
    bp: { title: 'Strong R&D and innovation capabilities', description: 'Operations are designed to support experimentation and rapid development' },
  },
  {
    id: 2,
    name: 'Innovation Capacity',
    description: 'Where does your innovation focus lie?',
    btc: { title: 'Process innovation focus', description: 'Innovation aims to make existing operations faster and cheaper' },
    bts: { title: 'Tailored solutions for customers', description: 'Innovation focuses on creating custom offerings for specific clients' },
    bp: { title: 'Product and service innovation', description: 'Innovation targets breakthrough products and new market categories' },
  },
  {
    id: 3,
    name: 'Product/Service Offerings',
    description: 'How would you describe your product/service portfolio?',
    btc: { title: 'Standardized, cost-effective offerings', description: 'Focused catalog with consistent quality at competitive prices' },
    bts: { title: 'Customized, flexible offerings', description: 'Adaptable products and services shaped to individual customer needs' },
    bp: { title: 'Innovative, cutting-edge offerings', description: 'Premium portfolio featuring the latest technology and capabilities' },
  },
  {
    id: 4,
    name: 'Workforce Skill Area',
    description: 'What are your workforce\'s primary skills?',
    btc: { title: 'Efficiency and cost management skills', description: 'Team excels at process optimization, lean operations, and cost control' },
    bts: { title: 'Customer service and CRM skills', description: 'Team excels at relationship building, consultative selling, and service' },
    bp: { title: 'Innovation and technical skills', description: 'Team excels at R&D, engineering, design, and technical problem-solving' },
  },
  {
    id: 5,
    name: 'Brand Positioning',
    description: 'How is your brand positioned in the market?',
    btc: { title: 'Reliability and efficiency', description: 'Known for dependable delivery at fair prices' },
    bts: { title: 'Trust and personalization', description: 'Known for understanding customers deeply and delivering tailored value' },
    bp: { title: 'Innovation and premium quality', description: 'Known for being at the forefront with best-in-class products' },
  },
  {
    id: 6,
    name: 'Approach to Risk',
    description: 'How does your organization approach risk?',
    btc: { title: 'Low, focused on process control', description: 'Risk-averse culture that prioritizes stability and predictability' },
    bts: { title: 'Moderate, focused on customer satisfaction', description: 'Willing to take calculated risks to better serve key customers' },
    bp: { title: 'High, focused on innovation and disruption', description: 'Embraces risk as essential for breakthrough innovation' },
  },
  {
    id: 7,
    name: 'Culture Driver',
    description: 'What drives your organizational culture?',
    btc: { title: 'Process focused & Discipline', description: 'Culture values consistency, standards, and operational discipline' },
    bts: { title: 'Customer & Field Driven', description: 'Culture values customer proximity, empathy, and responsiveness' },
    bp: { title: 'Innovation & Future driven', description: 'Culture values creativity, experimentation, and forward thinking' },
  },
  {
    id: 8,
    name: 'Core Processes',
    description: 'What are your organization\'s core processes focused on?',
    btc: { title: 'Efficiency & Optimization', description: 'Core processes focus on doing more with less and reducing waste' },
    bts: { title: 'Customer acquisition & value increase', description: 'Core processes focus on deepening customer relationships and share of wallet' },
    bp: { title: 'Invention & Go to market', description: 'Core processes focus on developing new products and launching them fast' },
  },
  {
    id: 9,
    name: 'Organization Structure',
    description: 'How is your organization structured?',
    btc: { title: 'Centralized functions', description: 'Hierarchical structure optimized for scale and cost efficiency' },
    bts: { title: 'Customer Based', description: 'Organized around customer segments or key accounts' },
    bp: { title: 'Cellular on product level', description: 'Autonomous product teams with end-to-end ownership' },
  },
  {
    id: 10,
    name: 'Management Systems',
    description: 'How are your management systems designed?',
    btc: { title: 'Command & Control', description: 'Top-down management with clear KPIs around cost and efficiency' },
    bts: { title: 'Client based rewarding', description: 'Performance measured by customer satisfaction and retention' },
    bp: { title: 'Risk Oriented', description: 'Performance measured by innovation output and market impact' },
  }
]

// ===========================================
// SELECTION LOGIC
// ===========================================

/**
 * Initialize empty selections state for a set of factors
 */
export function initializeSelections(factors: Factor[]): SelectionsState {
  return factors.reduce((acc, factor) => {
    acc[factor.id] = { btc: 0, bts: 0, bp: 0 }
    return acc
  }, {} as SelectionsState)
}

/**
 * Cycle selection value: 0 → 2 → 1 → 0
 * (empty → full match → partial → empty)
 */
export function cycleSelection(current: SelectionValue): SelectionValue {
  if (current === 0) return 2
  if (current === 2) return 1
  return 0
}

/**
 * Check if a factor has been touched (any discipline > 0)
 */
export function isFactorTouched(selections: FactorSelections): boolean {
  return selections.btc > 0 || selections.bts > 0 || selections.bp > 0
}

/**
 * Count touched factors
 */
export function countTouched(selections: SelectionsState): number {
  return Object.values(selections).filter(s => isFactorTouched(s)).length
}

/**
 * Calculate totals from point-based selections
 * Points summed → converted to percentages
 */
export function calculateTotalsFromSelections(selections: SelectionsState, factors: Factor[]): DisciplineTotals {
  let btcTotal = 0
  let btsTotal = 0
  let bpTotal = 0

  factors.forEach(factor => {
    const sel = selections[factor.id]
    if (sel) {
      btcTotal += sel.btc
      btsTotal += sel.bts
      bpTotal += sel.bp
    }
  })

  const grandTotal = btcTotal + btsTotal + bpTotal
  if (grandTotal === 0) return { btc: 0, bts: 0, bp: 0, total: 0 }

  return {
    btc: (btcTotal / grandTotal) * 100,
    bts: (btsTotal / grandTotal) * 100,
    bp: (bpTotal / grandTotal) * 100,
    total: grandTotal
  }
}

/**
 * Calculate full competitive strategy result from selections
 */
export function calculateResultFromSelections(
  externalSelections: SelectionsState,
  internalSelections: SelectionsState
): CompetitiveStrategyResult {
  const externalTotals = calculateTotalsFromSelections(externalSelections, externalFactors)
  const internalTotals = calculateTotalsFromSelections(internalSelections, internalFactors)

  const externalDirection = getDirection(externalTotals)
  const internalDirection = getDirection(internalTotals)

  const externalGap = getGap(externalTotals)
  const internalGap = getGap(internalTotals)

  const externalZone = getZone(externalGap)
  const internalZone = getZone(internalGap)

  const isAligned = checkAlignment(externalDirection, internalDirection)
  const alignmentMessage = getAlignmentMessage(isAligned, externalDirection, internalDirection)

  return {
    externalTotals,
    internalTotals,
    externalDirection,
    internalDirection,
    externalGap,
    internalGap,
    externalZone,
    internalZone,
    isAligned,
    alignmentMessage
  }
}

// ===========================================
// GAP ANALYSIS
// ===========================================

/**
 * Get the winning discipline(s) from scores
 */
export function getDirection(scores: DisciplineTotals): string[] {
  const max = Math.max(scores.btc, scores.bts, scores.bp)
  if (max === 0) return []

  const winners: string[] = []
  if (scores.btc === max) winners.push('BTC')
  if (scores.bts === max) winners.push('BTS')
  if (scores.bp === max) winners.push('BP')

  return winners
}

/**
 * Calculate the gap between 1st and 2nd place
 */
export function getGap(scores: DisciplineTotals): number {
  const sorted = [scores.btc, scores.bts, scores.bp].sort((a, b) => b - a)
  return sorted[0] - sorted[1]
}

/**
 * Get zone classification based on gap
 */
export function getZone(gap: number): GapZone {
  if (gap > 25) {
    return {
      label: 'Clear Direction',
      color: '#059669',
      bg: 'bg-green-50',
      border: 'border-green-200',
      textColor: 'text-green-800'
    }
  }
  if (gap >= 10) {
    return {
      label: 'Leaning Direction',
      color: '#d97706',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      textColor: 'text-amber-800'
    }
  }
  return {
    label: 'No Clear Signal',
    color: '#dc2626',
    bg: 'bg-red-50',
    border: 'border-red-200',
    textColor: 'text-red-800'
  }
}

/**
 * Get explanation for zone
 */
export function getZoneExplanation(gap: number, context: 'external' | 'internal'): string {
  if (gap > 25) {
    return context === 'external'
      ? 'The market strongly favors this value discipline. Competitors succeeding in this market are likely built around this approach. Strategic focus should align here.'
      : 'Your organization has strong, clear capabilities in this discipline. This is your competitive DNA and should be leveraged.'
  }
  if (gap >= 10) {
    return context === 'external'
      ? 'The market leans toward this discipline but other approaches remain relevant. There may be segments or niches where alternative disciplines can succeed.'
      : 'Your organization has a primary strength in this discipline but retains capabilities in others. You have some flexibility in strategic positioning.'
  }
  return context === 'external'
    ? 'The market does not strongly favor one discipline. This could indicate a fragmented market, a market in transition, or distinct segments requiring different approaches. Deeper analysis recommended.'
    : 'Your organization lacks a dominant capability set. This could indicate a generalist approach, an organization in transition, or inconsistent strategic investments. Clarity on strategic focus is needed.'
}

/**
 * Format direction names
 */
export function formatDirections(directions: string[]): string {
  if (!directions || directions.length === 0) return 'Incomplete'
  return directions.map(d => disciplineInfo[d.toLowerCase() as DisciplineKey]?.fullName || d).join(' & ')
}

/**
 * Check if external and internal are aligned
 */
export function checkAlignment(externalDirections: string[], internalDirections: string[]): boolean {
  if (!externalDirections?.length || !internalDirections?.length) return false
  return externalDirections.some(e => internalDirections.includes(e))
}

/**
 * Get alignment message
 */
export function getAlignmentMessage(
  isAligned: boolean,
  externalDirections: string[],
  internalDirections: string[]
): string {
  if (isAligned) {
    return `Your organization's capabilities align with market demands. Focus on reinforcing and extending your strengths in ${formatDirections(externalDirections)}.`
  }
  return `The market rewards ${formatDirections(externalDirections)}, but your organization is built for ${formatDirections(internalDirections)}. Consider: (1) transforming internal capabilities to match market needs, (2) repositioning to a segment where current capabilities are valued, or (3) finding ways to bridge the gap through partnerships or acquisitions.`
}
