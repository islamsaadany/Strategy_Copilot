/**
 * Central utility for "Your Strategy Copilot" branded messages
 * Used across all streaming endpoints for consistent user communication
 */

// Helper to create copilot action messages
const copilot = (action: string) => `Your Strategy Copilot is ${action}`

/**
 * Standard copilot messages for streaming progress
 */
export const COPILOT = {
  // General actions
  PREPARING: copilot('preparing'),
  INITIALIZING: copilot('initializing'),
  LOADING: copilot('loading your data'),
  SAVING: copilot('saving your progress'),

  // Analysis actions
  ANALYZING: copilot('analyzing'),
  ANALYZING_DOCS: copilot('analyzing your documents'),
  ANALYZING_DATA: copilot('analyzing your data'),
  SYNTHESIZING: copilot('synthesizing insights'),
  EXTRACTING: copilot('extracting information'),

  // Generation actions
  GENERATING: copilot('generating'),
  REFINING: copilot('refining your content'),
  PROCESSING: copilot('processing'),

  // Validation actions
  VALIDATING: copilot('validating'),
  CHECKING: copilot('checking'),

  // Completion
  COMPLETE: 'Your Strategy Copilot has completed the analysis',
  READY: 'Your Strategy Copilot is ready to assist',

  // Dynamic message generators
  analyzing: (what: string) => copilot(`analyzing ${what}`),
  generating: (what: string) => copilot(`generating ${what}`),
  loading: (what: string) => copilot(`loading ${what}`),
  processing: (what: string) => copilot(`processing ${what}`),
  validating: (what: string) => copilot(`validating ${what}`),
  saving: (what: string) => copilot(`saving ${what}`),
  preparing: (what: string) => copilot(`preparing ${what}`),
  extracting: (what: string) => copilot(`extracting ${what}`),
  checking: (what: string) => copilot(`checking ${what}`),
  completed: (what: string) => `Your Strategy Copilot has completed ${what}`,
}

/**
 * SWOT Analysis specific messages
 */
export const SWOT_MESSAGES = {
  INIT: copilot('preparing SWOT analysis'),
  FETCH_FILES: copilot('loading your uploaded documents'),
  EXTRACT_TEXT: (count: number) => copilot(`extracting text from ${count} document${count > 1 ? 's' : ''}`),
  FETCH_FOUNDATION: copilot('reading your foundation data'),
  CHECK_CACHE: copilot('checking for previous analysis'),
  PREPARE_PROMPT: copilot('preparing the analysis request'),
  ANALYZE_DOCS: copilot('analyzing your organizational documents'),
  GENERATE_SWOT: copilot('generating SWOT components'),
  PARSE_RESPONSE: copilot('processing the analysis results'),
  VALIDATE: copilot('validating SWOT structure'),
  SAVE: copilot('saving your SWOT analysis'),
  COMPLETE: 'Your Strategy Copilot has completed the SWOT analysis',
  CACHE_HIT: copilot('using cached analysis results'),
}

/**
 * Department SWOT specific messages
 */
export const DEPT_SWOT_MESSAGES = {
  INIT: copilot('preparing department analysis'),
  FETCH_DEPTS: copilot('loading department configuration'),
  FETCH_FILES: copilot('loading your uploaded documents'),
  EXTRACT_TEXT: (count: number) => copilot(`extracting text from ${count} document${count > 1 ? 's' : ''}`),
  FETCH_FOUNDATION: copilot('reading your foundation data'),
  CHECK_CACHE: copilot('checking for previous analysis'),
  PREPARE_PROMPT: copilot('preparing the department analysis request'),
  ANALYZE_DEPTS: (count: number) => copilot(`analyzing ${count} department${count > 1 ? 's' : ''}`),
  GENERATE_SWOT: copilot('generating departmental strengths & weaknesses'),
  PARSE_RESPONSE: copilot('processing the analysis results'),
  VALIDATE: copilot('validating department SWOT structure'),
  SAVE: copilot('saving your department analysis'),
  COMPLETE: 'Your Strategy Copilot has completed the department analysis',
  CACHE_HIT: copilot('using cached department analysis'),
}

/**
 * Foundation refinement specific messages
 */
export const FOUNDATION_MESSAGES = {
  INIT: copilot('preparing foundation refinement'),
  STREAMING: copilot('refining your foundation content'),
  PARSE: copilot('processing the refined content'),
  SAVE: copilot('saving your refined foundation'),
  COMPLETE: 'Your Strategy Copilot has refined your foundation',
}

/**
 * Portfolio Strategy specific messages
 */
export const CORPORATE_STRATEGY_MESSAGES = {
  INIT: copilot('preparing portfolio strategy analysis'),
  FETCH_SWOT: copilot('loading your SWOT analysis'),
  VALIDATE: copilot('validating SWOT items'),
  CHECK_CACHE: copilot('checking for previous scoring'),
  PREPARE: copilot('preparing the scoring analysis'),
  ANALYZE_STRENGTHS: (count: number) => copilot(`analyzing ${count} strength${count > 1 ? 's' : ''}`),
  ANALYZE_WEAKNESSES: (count: number) => copilot(`analyzing ${count} weakness${count > 1 ? 'es' : ''}`),
  ANALYZE_OPPORTUNITIES: (count: number) => copilot(`analyzing ${count} opportunit${count > 1 ? 'ies' : 'y'}`),
  ANALYZE_THREATS: (count: number) => copilot(`analyzing ${count} threat${count > 1 ? 's' : ''}`),
  GENERATE: copilot('generating AI-suggested scores'),
  PARSE: copilot('processing scoring results'),
  CALCULATE: copilot('calculating IFE/EFE scores'),
  COMPLETE: 'Your Strategy Copilot has completed the portfolio strategy scoring',
  CACHE_HIT: copilot('using cached scoring analysis'),
}

/**
 * Directional Strategy specific messages
 */
export const DIRECTIONAL_STRATEGY_MESSAGES = {
  // Direction identification
  IDENTIFY_INIT: copilot('preparing direction analysis'),
  FETCH_DATA: copilot('loading strategy data'),
  FETCH_CORPORATE: copilot('reading portfolio strategy results'),
  FETCH_COMPETITIVE: copilot('reading competitive strategy results'),
  FETCH_SWOT: copilot('analyzing SWOT data'),
  IDENTIFY_PREPARE: copilot('preparing the direction analysis'),
  IDENTIFY_GENERATE: copilot('generating strategic directions'),
  IDENTIFY_PARSE: copilot('processing the generated directions'),
  IDENTIFY_VALIDATE: copilot('validating strategic directions'),
  IDENTIFY_COMPLETE: 'Your Strategy Copilot has identified strategic directions',

  // Case building
  CASES_INIT: copilot('preparing business case generation'),
  CASES_FETCH_DATA: copilot('loading foundation data'),
  CASES_PREPARE: (count: number) => copilot(`preparing case analysis for ${count} direction${count > 1 ? 's' : ''}`),
  CASES_GENERATE: copilot('generating business cases'),
  CASES_PARSE: copilot('processing business cases'),
  CASES_VALIDATE: copilot('validating business cases'),
  CASES_COMPLETE: 'Your Strategy Copilot has generated business cases',

  // Scoring / prioritization
  SCORE_INIT: copilot('scoring your strategic directions'),
  SCORE_GENERATE: copilot('calculating priority rankings'),
  SCORE_COMPLETE: 'Your Strategy Copilot has ranked your directions',

  // Year mapping
  MAP_INIT: copilot('building your 3-year strategic roadmap'),
  MAP_GENERATE: copilot('assigning directions to implementation years'),
  MAP_COMPLETE: 'Your Strategy Copilot has created your roadmap',
}

/**
 * Core Capabilities specific messages
 */
export const CAPABILITIES_MESSAGES = {
  INIT: copilot('preparing capabilities analysis'),
  FETCH_COMPETITIVE: copilot('loading competitive strategy data'),
  FETCH_DIRECTIONAL: copilot('loading directional strategies'),
  FETCH_SWOT: copilot('loading SWOT weaknesses'),
  ANALYZE_DISCIPLINE: copilot('analyzing your competitive discipline'),
  ANALYZE_DIRECTIONS: (count: number) => copilot(`analyzing ${count} selected direction${count > 1 ? 's' : ''}`),
  ANALYZE_GAPS: (count: number) => copilot(`identifying organizational gaps from ${count} weakness${count > 1 ? 'es' : ''}`),
  CHECK_CACHE: copilot('checking for previous analysis'),
  PREPARE: copilot('preparing capabilities generation'),
  GENERATE: copilot('generating core capabilities'),
  IDENTIFY_CAPABILITIES: copilot('identifying strategic capabilities'),
  DEFINE_RESPONSIBILITIES: copilot('defining responsible functions'),
  BUILD_RATIONALE: copilot('building strategic rationale'),
  PARSE: copilot('processing generated capabilities'),
  SAVE: copilot('saving capabilities'),
  COMPLETE: 'Your Strategy Copilot has generated core capabilities',
  CACHE_HIT: copilot('using cached capabilities'),
}

/**
 * Strategic Pillars specific messages (Guided Mode)
 */
export const PILLARS_MESSAGES = {
  INIT: copilot('preparing strategic pillars generation'),
  FETCH_SWOT: copilot('loading SWOT analysis'),
  FETCH_FOUNDATION: copilot('loading Foundation elements'),
  COMPETITIVE_ANALYZE: copilot('analyzing competitive positioning'),
  COMPETITIVE_DISCIPLINE: copilot('recommending competitive discipline'),
  COMPETITIVE_VALUE_PROP: copilot('generating value proposition canvas'),
  COMPETITIVE_COMPLETE: 'Your Strategy Copilot has identified your competitive focus',
  PILLARS_CLUSTER: copilot('clustering SWOT items by strategic domain'),
  PILLARS_GENERATE: copilot('generating strategic pillars'),
  PILLARS_VALIDATE: copilot('validating pillars against Foundation'),
  PILLARS_COMPLETE: (count: number) => `Your Strategy Copilot has generated ${count} strategic pillar${count > 1 ? 's' : ''}`,
  ALLOCATE_ANALYZE: copilot('analyzing pillar urgency and dependencies'),
  ALLOCATE_MAP: copilot('mapping pillars to 3-year timeline'),
  ALLOCATE_COMPLETE: 'Your Strategy Copilot has completed year allocation',
  TACTICS_GENERATE: copilot('generating tactical actions per pillar'),
  TACTICS_YEAR1: copilot('defining Year 1 operational tactics'),
  TACTICS_YEAR2: copilot('defining Year 2 growth tactics'),
  TACTICS_YEAR3: copilot('defining Year 3 optimization tactics'),
  TACTICS_COMPLETE: 'Your Strategy Copilot has generated all tactics',
  COHERENCE_CHECK: copilot('running coherence check'),
  COHERENCE_SWOT: copilot('checking SWOT coverage'),
  COHERENCE_FOUNDATION: copilot('checking Foundation alignment'),
  COHERENCE_COMPLETE: (score: number) => `Coherence check complete — Overall score: ${score}%`,
  SAVE: copilot('saving strategic pillars'),
  CACHE_HIT: copilot('using cached pillar data'),
}

/**
 * Tactical Plans specific messages
 */
export const TACTICAL_PLANS_MESSAGES = {
  INIT: copilot('preparing tactical plans generation'),
  FETCH_DATA: copilot('loading strategy data'),
  FETCH_SETTINGS: copilot('loading project settings'),
  FETCH_CAPABILITIES: copilot('loading core capabilities'),
  FETCH_DIRECTIONS: copilot('loading directional strategies'),
  FETCH_DIRECTIONAL: copilot('loading directional strategies'),
  VALIDATE_DEPARTMENTS: copilot('validating departments configuration'),
  IDENTIFY_YEAR1: copilot('identifying Year 1 strategic directions'),
  CHECK_CACHE: copilot('checking for previous plans'),
  PREPARE: copilot('preparing tactical plan generation'),
  GENERATE: copilot('generating tactical plans'),
  GENERATE_DIRECTION: (dirName: string) => copilot(`generating plan for "${dirName}"`),
  PARSE: copilot('processing generated plans'),
  VALIDATE: copilot('validating tactical plans'),
  SAVE: copilot('saving tactical plans'),
  COMPLETE: 'Your Strategy Copilot has generated tactical plans',
  CACHE_HIT: copilot('using cached tactical plans'),
}

/**
 * Corporate Objectives specific messages
 */
export const OBJECTIVES_MESSAGES = {
  INIT: copilot('preparing objectives generation'),
  FETCH_DATA: copilot('loading strategy data'),
  FETCH_FOUNDATION: copilot('loading strategic foundation'),
  FETCH_SWOT: copilot('loading SWOT analysis'),
  FETCH_CORPORATE: copilot('loading portfolio strategy'),
  FETCH_COMPETITIVE: copilot('loading competitive strategy'),
  FETCH_DIRECTIONS: copilot('loading directional strategies'),
  FETCH_DIRECTIONAL: copilot('loading directional strategies'),
  FETCH_CAPABILITIES: copilot('loading core capabilities'),
  CONSOLIDATE: copilot('consolidating strategic data'),
  CHECK_CACHE: copilot('checking for previous objectives'),
  PREPARE: copilot('preparing objectives generation'),
  GENERATE: copilot('generating corporate objectives'),
  GENERATE_FORMAT: (format: string) => copilot(`generating corporate objectives (${format} format)`),
  PARSE: copilot('processing generated objectives'),
  VALIDATE: copilot('validating objectives'),
  SAVE: copilot('saving corporate objectives'),
  COMPLETE: 'Your Strategy Copilot has generated corporate objectives',
  CACHE_HIT: copilot('using cached objectives'),
}

/**
 * Functional Objectives specific messages
 */
export const FUNCTIONAL_OBJECTIVES_MESSAGES = {
  INIT: copilot('preparing functional objectives generation'),
  FETCH_SETTINGS: copilot('loading departments'),
  FETCH_DATA: copilot('loading corporate objectives'),
  FETCH_COMPANY_OBJECTIVES: copilot('loading company objectives'),
  FETCH_DEPARTMENTS: copilot('loading department configuration'),
  FETCH_DEPT_SWOT: copilot('loading departmental SWOT analysis'),
  FETCH_DIRECTIONAL: copilot('loading directional strategy'),
  FETCH_COMPETITIVE: copilot('loading competitive strategy'),
  CHECK_CACHE: copilot('checking for previous objectives'),
  PREPARE: copilot('preparing functional objectives'),
  GENERATING: copilot('generating functional objectives'),
  GENERATE: (deptName: string) => copilot(`generating objectives for ${deptName}`),
  PARSE: copilot('processing generated objectives'),
  VALIDATE: copilot('validating functional objectives'),
  SAVE: copilot('saving functional objectives'),
  COMPLETE: 'Your Strategy Copilot has generated functional objectives',
  CACHE_HIT: copilot('using cached functional objectives'),
}

/**
 * Helper functions for creating SSE events
 */
export function createProgressEvent(step: string, message: string, progress?: number) {
  return `data: ${JSON.stringify({ type: 'progress', step, message, progress })}\n\n`
}

export function createErrorEvent(error: string, rateLimitInfo?: any) {
  return `data: ${JSON.stringify({ type: 'error', error, rateLimitInfo })}\n\n`
}

export function createSuccessEvent(data: any) {
  return `data: ${JSON.stringify({ type: 'success', data })}\n\n`
}
