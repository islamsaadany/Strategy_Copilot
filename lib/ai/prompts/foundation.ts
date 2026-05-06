import prisma from '@/lib/db/client'

export interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
}

export interface FoundationSettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

/**
 * Interface for Expert Mode interview data
 */
export interface InterviewAnswer {
  interviewTitle: string
  answer: string
}

export interface ComponentInterviewData {
  component: string
  answers: InterviewAnswer[]
}

// ============================================================
// DATABASE-DRIVEN AI INSTRUCTIONS
// ============================================================
//
// Foundation AI instructions are read from the AIInstruction table
// (managed via the AI Instructions page). This is the single source
// of truth for all Foundation AI generation.
//
// The database stores 7 records for Foundation:
//   foundation/general       - General role & tone instructions (string)
//   foundation/phase         - Phase-level thematic consistency rules (string)
//   foundation/whoWeAre      - Component instructions (object)
//   foundation/purpose       - Component instructions (object)
//   foundation/winningAspiration - Component instructions (object)
//   foundation/northStar     - Component instructions (object)
//   foundation/coreValues    - Component instructions (object)
//
// Each component object contains: definition, requirements,
// whatToAvoid, promptingApproach, format, examples, badExamples
// ============================================================

/**
 * Fetch Foundation instructions from the AI Instructions database.
 * Returns the 7 instruction records as a structured object.
 * Throws an error if instructions are missing (seed required).
 */
async function getFoundationInstructionsFromDB(): Promise<{
  general: string
  phase: string
  whoWeAre: Record<string, any>
  purpose: Record<string, any>
  winningAspiration: Record<string, any>
  northStar: Record<string, any>
  coreValues: Record<string, any>
}> {
  const instructions = await prisma.aIInstruction.findMany({
    where: { phase: 'foundation', isActive: true },
    select: { component: true, content: true },
  })

  if (instructions.length === 0) {
    throw new Error(
      'No Foundation AI instructions found in database. Please seed instructions from the AI Instructions page.'
    )
  }

  const map: Record<string, any> = {}
  for (const inst of instructions) {
    map[inst.component] = inst.content
  }

  // Validate all required components exist
  const required = ['general', 'phase', 'whoWeAre', 'purpose', 'winningAspiration', 'northStar', 'coreValues']
  const missing = required.filter(key => !map[key])
  if (missing.length > 0) {
    throw new Error(
      `Missing Foundation AI instructions: ${missing.join(', ')}. Please check the AI Instructions page.`
    )
  }

  return {
    general: typeof map.general === 'string' ? map.general : '',
    phase: typeof map.phase === 'string' ? map.phase : '',
    whoWeAre: map.whoWeAre as Record<string, any>,
    purpose: map.purpose as Record<string, any>,
    winningAspiration: map.winningAspiration as Record<string, any>,
    northStar: map.northStar as Record<string, any>,
    coreValues: map.coreValues as Record<string, any>,
  }
}

/**
 * Format Foundation instruction data into an AI prompt string.
 * Pure function — takes structured data and produces the prompt text.
 * The output matches the same format previously produced by
 * buildFoundationPromptFromHardcodedInstructions().
 */
function formatFoundationInstructions(data: {
  general: string
  phase: string
  whoWeAre: Record<string, any>
  purpose: Record<string, any>
  winningAspiration: Record<string, any>
  northStar: Record<string, any>
  coreValues: Record<string, any>
}): string {
  const { general, phase, whoWeAre, purpose, winningAspiration, northStar, coreValues } = data

  return `## General Instructions
${general}

## Phase-Specific Instructions (Strategic Foundation)
${phase}

## Component-Specific Instructions

### Who We Are Statement
**Definition:** ${whoWeAre.definition}

**Requirements:**
${(whoWeAre.requirements || []).map((r: string) => `- ${r}`).join('\n')}

**What to Avoid:** ${whoWeAre.whatToAvoid}

**Prompting Approach:** ${whoWeAre.promptingApproach}

**Format:** ${whoWeAre.format}

**The Seven Questions Framework:**
${whoWeAre.sevenQuestionsFramework || ''}

**Reference Examples:**
${(whoWeAre.examples || []).map((e: any) => `- ${e.industry}: "${e.statement}"`).join('\n')}

**Bad Examples (What to Avoid):**
${(whoWeAre.badExamples || []).map((e: any) => `- "${e.statement}" — Problem: ${e.problem}`).join('\n')}

### Purpose of Existence
**Definition:** ${purpose.definition}

**Requirements:**
${(purpose.requirements || []).map((r: string) => `- ${r}`).join('\n')}

**What to Avoid:** ${purpose.whatToAvoid}

**Prompting Approach:** ${purpose.promptingApproach}

**Format:** ${purpose.format}

**Reference Examples:**
${(purpose.examples || []).map((e: any) => `- ${e.industry}: "${e.statement}"`).join('\n')}

**Bad Examples (What to Avoid):**
${(purpose.badExamples || []).map((e: any) => `- "${e.statement}" — Problem: ${e.problem}`).join('\n')}

### Winning Aspiration
**Definition:** ${winningAspiration.definition}

**Requirements:**
${(winningAspiration.requirements || []).map((r: string) => `- ${r}`).join('\n')}

**What to Avoid:** ${winningAspiration.whatToAvoid}

**Prompting Approach:** ${winningAspiration.promptingApproach}

**Format:** ${winningAspiration.format}

**Reference Examples:**
${(winningAspiration.examples || []).map((e: any) => `- ${e.industry}: "${e.statement}"`).join('\n')}

**Bad Examples (What to Avoid):**
${(winningAspiration.badExamples || []).map((e: any) => `- "${e.statement}" — Problem: ${e.problem}`).join('\n')}

### North Star Metrics
**Definition:** ${northStar.definition}

**Requirements:**
${(northStar.requirements || []).map((r: string) => `- ${r}`).join('\n')}

**What to Avoid:** ${northStar.whatToAvoid}

**Prompting Approach:** ${northStar.promptingApproach}

**Format:** ${northStar.format}

**Reference Examples:**
${(northStar.examples || []).map((e: any) => `- ${e.industry}:\n${(e.metrics || []).map((m: string) => `  - ${m}`).join('\n')}`).join('\n')}

**Bad Examples (What to Avoid):**
${(northStar.badExamples || []).map((e: any) => `- Metrics: ${(e.metrics || []).join(', ')} — Problem: ${e.problem}`).join('\n')}

### Core Values
**Definition:** ${coreValues.definition}

**Requirements:**
${(coreValues.requirements || []).map((r: string) => `- ${r}`).join('\n')}

**What to Avoid:** ${coreValues.whatToAvoid}

**Prompting Approach:** ${coreValues.promptingApproach}

**Format:** ${coreValues.format}

**Reference Examples:**
${(coreValues.examples || []).map((e: any) => `- ${e.value}:\n${(e.behaviors || []).map((b: string) => `  - ${b}`).join('\n')}`).join('\n')}

**Bad Examples (What to Avoid):**
${(coreValues.badExamples || []).map((e: any) => `- ${e.value}: "${(e.behaviors || []).join(', ')}" — Problem: ${e.problem}`).join('\n')}`
}

/**
 * Build prompt for refining all foundation components
 *
 * Reads instructions from the AI Instructions database (single source of truth).
 *
 * ============================================================
 * MANDATORY OUTPUT FORMATTING RULES - DO NOT MODIFY
 * These rules ensure consistency across all consultants
 * ============================================================
 *
 * NORTH STAR FORMAT:
 * - Must be bullet points (each line starts with "- ")
 * - Each bullet is a specific, measurable metric
 * - Example:
 *   - 100 outlets in operation
 *   - 1 million orders fulfilled annually
 *   - Maintain 85%+ customer retention rate
 *
 * CORE VALUES FORMAT:
 * - Each value: "Value X: [Name]" on its own line
 * - Followed by 2-4 behavior bullets underneath
 * - Example:
 *   Value 1: Radical Transparency
 *   - Share progress in public channels daily
 *   - Give direct feedback within 24 hours
 *
 * These formats are enforced in the prompt below and in
 * the FormattedContent component in FoundationPage.tsx
 * ============================================================
 */
export async function buildFoundationRefinementPrompt(
  currentContent: FoundationContent,
  _settings?: FoundationSettings
): Promise<string> {
  // Fetch instructions from the database (single source of truth)
  const instructionData = await getFoundationInstructionsFromDB()
  const formattedInstructions = formatFoundationInstructions(instructionData)

  return `You are a strategic planning assistant. Refine the following strategic foundation content.

${formattedInstructions}

## Current Draft Content

**Who We Are:**
${currentContent.whoWeAre || '(Not provided)'}

**Purpose of Existence:**
${currentContent.purpose || '(Not provided)'}

**Winning Aspiration:**
${currentContent.winningAspiration || '(Not provided)'}

**North Star Metrics:**
${currentContent.northStar || '(Not provided)'}

**Core Values:**
${currentContent.coreValues || '(Not provided)'}

## Task
Refine ALL FIVE components. Apply the instructions provided above to improve each component while maintaining the user's original intent and meaning.

**FORMATTING REQUIREMENTS (MANDATORY):**

1. **North Star** - MUST be formatted as bullet points only, NO paragraphs:
   - Each metric on its own line, starting with "- " (dash and space)
   - Each metric should be specific and measurable (numbers, percentages, targets)
   - Do NOT write a paragraph or narrative - ONLY bullet points
   - Example of CORRECT format:
     - 100 outlets in operation
     - 1 million orders fulfilled annually
     - Maintain 85%+ customer retention rate
   - Example of WRONG format: "Our north star is to achieve 100 outlets..." (DO NOT DO THIS)

2. **Core Values** must be formatted with numbered values and behavior bullets:
   - Each value starts with "Value X: [Value Name]" on its own line
   - Followed by 2-4 behavioral examples as bullet points
   - Example format:
     Value 1: Radical Transparency
     - Share progress and setbacks in public channels daily
     - Give direct feedback to colleagues within 24 hours
     - Document all key decisions for team visibility

     Value 2: Relentless Ownership
     - Own a problem until it is fully resolved
     - Fix process gaps without being asked
     - Flag potential delays as soon as they arise

3. **Who We Are**, **Purpose**, and **Winning Aspiration** should be concise paragraphs (1-3 sentences each).

**CRITICAL: Respond ONLY with valid JSON in this exact format:**
{
  "whoWeAre": "refined who we are statement as a single paragraph...",
  "purpose": "refined purpose of existence statement as a single paragraph...",
  "winningAspiration": "refined winning aspiration statement as a single paragraph...",
  "northStar": "- 100 outlets in operation\\n- 1 million orders fulfilled annually\\n- Maintain 85%+ customer retention rate",
  "coreValues": "Value 1: Name\\n- Behavior 1\\n- Behavior 2\\n\\nValue 2: Name\\n- Behavior 1\\n- Behavior 2"
}

IMPORTANT:
- All values must be strings, NOT arrays
- Use \\n for line breaks within strings
- northStar MUST start with "- " and contain ONLY bullet points (no paragraphs)
- Do not include any text before or after the JSON
- Ensure all five fields are present`
}

/**
 * Build prompt for Expert Mode - synthesizing multiple interview answers into Foundation content
 *
 * Reads instructions from the AI Instructions database (single source of truth).
 *
 * This prompt takes interview responses from multiple stakeholders and synthesizes them
 * into cohesive Foundation content for all 5 components.
 */
export async function buildExpertModeSynthesisPrompt(
  componentData: ComponentInterviewData[]
): Promise<string> {
  // Fetch instructions from the database (single source of truth)
  const instructionData = await getFoundationInstructionsFromDB()
  const formattedInstructions = formatFoundationInstructions(instructionData)

  // Build the interview data section
  const interviewDataSection = componentData.map(cd => {
    const answersText = cd.answers
      .map(a => `  - **${a.interviewTitle}**: "${a.answer}"`)
      .join('\n')
    return `### ${cd.component}\n${answersText || '  (No responses provided)'}`
  }).join('\n\n')

  // Count total answers
  const totalAnswers = componentData.reduce((sum, cd) => sum + cd.answers.length, 0)
  const uniqueInterviewees = new Set(componentData.flatMap(cd => cd.answers.map(a => a.interviewTitle))).size

  return `You are a strategic planning assistant specializing in synthesizing diverse stakeholder perspectives into unified strategic content.

## Your Task
You are receiving interview responses from ${uniqueInterviewees} different stakeholders across ${componentData.length} Foundation components (${totalAnswers} total responses). Your job is to:

1. **Synthesize** these diverse perspectives into unified, coherent statements
2. **Identify common themes** across different stakeholders
3. **Reconcile differences** by finding the underlying shared vision
4. **Create content** that represents the organization's collective voice

${formattedInstructions}

## Interview Responses by Component

${interviewDataSection}

## Synthesis Guidelines

When synthesizing interview responses:

1. **Common Themes**: Look for recurring ideas, phrases, and concepts across stakeholders
2. **Executive Alignment**: Give appropriate weight to C-suite perspectives on strategic direction
3. **Frontline Insights**: Incorporate operational realities from managers and employees
4. **External Views**: Consider customer and partner perspectives for market positioning
5. **Reconciliation**: When stakeholders disagree, find the unifying principle or higher-level truth
6. **Authenticity**: Preserve the organization's unique voice and terminology

## Output Requirements

**FORMATTING REQUIREMENTS (MANDATORY):**

1. **North Star** - MUST be formatted as bullet points only, NO paragraphs:
   - Each metric on its own line, starting with "- " (dash and space)
   - Each metric should be specific and measurable (numbers, percentages, targets)
   - Synthesize metrics mentioned across interviews into 3-5 key measures
   - Example of CORRECT format:
     - 100 outlets in operation
     - 1 million orders fulfilled annually
     - Maintain 85%+ customer retention rate

2. **Core Values** must be formatted with numbered values and behavior bullets:
   - Each value starts with "Value X: [Value Name]" on its own line
   - Followed by 2-4 behavioral examples as bullet points
   - Identify 3-5 values that emerge from interview themes
   - Example format:
     Value 1: Radical Transparency
     - Share progress and setbacks in public channels daily
     - Give direct feedback to colleagues within 24 hours

3. **Who We Are**, **Purpose**, and **Winning Aspiration** should be concise paragraphs (1-3 sentences each).

**CRITICAL: Respond ONLY with valid JSON in this exact format:**
{
  "whoWeAre": "synthesized who we are statement as a single paragraph...",
  "purpose": "synthesized purpose of existence statement as a single paragraph...",
  "winningAspiration": "synthesized winning aspiration statement as a single paragraph...",
  "northStar": "- Metric 1\\n- Metric 2\\n- Metric 3",
  "coreValues": "Value 1: Name\\n- Behavior 1\\n- Behavior 2\\n\\nValue 2: Name\\n- Behavior 1\\n- Behavior 2"
}

IMPORTANT:
- All values must be strings, NOT arrays
- Use \\n for line breaks within strings
- northStar MUST start with "- " and contain ONLY bullet points (no paragraphs)
- Do not include any text before or after the JSON
- Ensure all five fields are present
- If a component has no interview responses, generate appropriate content based on related components`
}
