import { SWOT_INSTRUCTIONS, buildSwotPromptFromHardcodedInstructions } from './instructions/swot'

export interface FoundationData {
  whoWeAre?: string
  purpose?: string
  winningAspiration?: string
  northStar?: string
  coreValues?: string
}

export interface SwotSettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

export interface Department {
  id: string
  name: string
  description: string
}

/**
 * Build prompt for generating SWOT analysis from uploaded documents
 * Uses hard-coded instructions for consistency
 */
export function buildSwotGenerationPrompt(
  extractedTexts: string[],
  foundationData?: FoundationData,
  _settings?: SwotSettings, // kept for backward compatibility but unused
  departments?: Department[]
): string {
  // Use hard-coded instructions
  const hardcodedInstructions = buildSwotPromptFromHardcodedInstructions()

  const foundationContext = foundationData
    ? `
## Organizational Foundation (for context)

**Who We Are:** ${foundationData.whoWeAre || '(Not provided)'}
**Purpose of Existence:** ${foundationData.purpose || '(Not provided)'}
**Winning Aspiration:** ${foundationData.winningAspiration || '(Not provided)'}
**North Star Metrics:** ${foundationData.northStar || '(Not provided)'}
**Core Values:** ${foundationData.coreValues || '(Not provided)'}
`
    : ''

  const documentsSection = extractedTexts
    .map((text, index) => {
      return `
### Document ${index + 1}

${text}

---
`
    })
    .join('\n')

  // Build departments section if departments are provided
  const hasDepartments = departments && departments.length > 0
  const departmentsSection = hasDepartments
    ? `
## Organization Departments

The organization has the following departments. When analyzing documents, identify content that relates to specific departments and categorize accordingly:

${departments!.map((d, i) => `${i + 1}. **${d.name}** (ID: ${d.id}): ${d.description}`).join('\n')}
`
    : ''

  // Build department SWOT output format
  const departmentSwotFormat = hasDepartments
    ? `,
  "departmentSwot": {
${departments!.map(d => `    "${d.id}": {
      "strengths": [
        { "title": "Department strength", "description": "Description", "evidence": "Quote from document" }
      ],
      "weaknesses": [
        { "title": "Department weakness", "description": "Description", "evidence": "Quote from document" }
      ]
    }`).join(',\n')}
  }`
    : ''

  const departmentInstructions = hasDepartments
    ? `
6. **DEPARTMENT-LEVEL ANALYSIS**: In addition to the general SWOT, also identify STRENGTHS and WEAKNESSES specific to each department listed above.
   - Look for content mentioning specific department names, functions, or responsibilities
   - Attribute findings to the correct department based on context
   - Each department should have 2-4 items per category where evidence exists
   - Use the department ID (e.g., "${departments![0]?.id}") as the key in departmentSwot
   - Only include departments where you find relevant evidence in the documents
   - If no evidence exists for a department, you may omit it or provide empty arrays`
    : ''

  return `${hardcodedInstructions}

## PRIMARY SOURCE - Uploaded Documents (USE THESE FOR SWOT ANALYSIS)

${documentsSection}

## Background Context Only (DO NOT use as evidence source)
${foundationContext || 'No organizational foundation provided.'}

**Note:** The organizational foundation above is provided ONLY to help you understand the company context. Do NOT use it as evidence for SWOT items. All SWOT evidence MUST come from the uploaded documents.
${departmentsSection}
## Task

Analyze the uploaded documents and generate a complete SWOT analysis with ALL FOUR sections populated.

**IMPORTANT REQUIREMENTS:**
1. You MUST provide items for ALL 4 sections: strengths, weaknesses, opportunities, AND threats
2. Each section MUST have between 5-7 items (minimum 5, maximum 7) based on the DOCUMENT content
3. **CRITICAL: Evidence MUST reference specific content from the UPLOADED DOCUMENTS, NOT from the organizational foundation**
4. Do NOT leave any section empty - every section needs at least 5 items
5. Each item's evidence should quote or reference specific parts of the uploaded documents${departmentInstructions}

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "strengths": [
    {
      "title": "Example strength title",
      "description": "Detailed description of the strength",
      "evidence": "Quote or reference from uploaded document (e.g., 'Document 1 states: ...')"
    }
  ],
  "weaknesses": [
    {
      "title": "Example weakness title",
      "description": "Detailed description of the weakness",
      "evidence": "Quote or reference from uploaded document"
    }
  ],
  "opportunities": [
    {
      "title": "Example opportunity title",
      "description": "Detailed description of the opportunity",
      "evidence": "Quote or reference from uploaded document"
    }
  ],
  "threats": [
    {
      "title": "Example threat title",
      "description": "Detailed description of the threat",
      "evidence": "Quote or reference from uploaded document"
    }
  ]${departmentSwotFormat}
}

**OUTPUT FORMAT RULES:**
- Return ONLY the JSON object, nothing else
- Do NOT include any text, explanations, or commentary before or after the JSON
- Do NOT wrap the JSON in markdown code blocks
- Ensure all strings are properly escaped (use \\" for quotes inside strings)
- Generate real content for ALL sections based on the uploaded documents only`
}

/**
 * Build prompt for generating GENERAL SWOT only (no department analysis)
 */
export function buildGeneralSwotPrompt(
  extractedTexts: string[],
  foundationData?: FoundationData,
  _settings?: SwotSettings // kept for backward compatibility but unused
): string {
  // Use hard-coded instructions
  const hardcodedInstructions = buildSwotPromptFromHardcodedInstructions()

  const foundationContext = foundationData
    ? `
## Organizational Foundation (for context)

**Who We Are:** ${foundationData.whoWeAre || '(Not provided)'}
**Purpose of Existence:** ${foundationData.purpose || '(Not provided)'}
**Winning Aspiration:** ${foundationData.winningAspiration || '(Not provided)'}
**North Star Metrics:** ${foundationData.northStar || '(Not provided)'}
**Core Values:** ${foundationData.coreValues || '(Not provided)'}
`
    : ''

  const documentsSection = extractedTexts
    .map((text, index) => `### Document ${index + 1}\n\n${text}\n\n---\n`)
    .join('\n')

  return `${hardcodedInstructions}

## PRIMARY SOURCE - Uploaded Documents (USE THESE FOR SWOT ANALYSIS)

${documentsSection}

## Background Context Only (DO NOT use as evidence source)
${foundationContext || 'No organizational foundation provided.'}

**Note:** The organizational foundation above is provided ONLY to help you understand the company context. Do NOT use it as evidence for SWOT items. All SWOT evidence MUST come from the uploaded documents.

## Task

Analyze the uploaded documents and generate a complete SWOT analysis with ALL FOUR sections populated.

**IMPORTANT REQUIREMENTS:**
1. You MUST provide items for ALL 4 sections: strengths, weaknesses, opportunities, AND threats
2. Each section MUST have between 5-7 items (minimum 5, maximum 7) based on the DOCUMENT content
3. **CRITICAL: Evidence MUST reference specific content from the UPLOADED DOCUMENTS, NOT from the organizational foundation**
4. Do NOT leave any section empty - every section needs at least 5 items
5. Each item's evidence should quote or reference specific parts of the uploaded documents

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "strengths": [
    {
      "title": "Example strength title",
      "description": "Detailed description of the strength",
      "evidence": "Quote or reference from uploaded document (e.g., 'Document 1 states: ...')"
    }
  ],
  "weaknesses": [
    {
      "title": "Example weakness title",
      "description": "Detailed description of the weakness",
      "evidence": "Quote or reference from uploaded document"
    }
  ],
  "opportunities": [
    {
      "title": "Example opportunity title",
      "description": "Detailed description of the opportunity",
      "evidence": "Quote or reference from uploaded document"
    }
  ],
  "threats": [
    {
      "title": "Example threat title",
      "description": "Detailed description of the threat",
      "evidence": "Quote or reference from uploaded document"
    }
  ]
}

**OUTPUT FORMAT RULES:**
- Return ONLY the JSON object, nothing else
- Do NOT include any text, explanations, or commentary before or after the JSON
- Do NOT wrap the JSON in markdown code blocks
- Ensure all strings are properly escaped (use \\" for quotes inside strings)
- Generate real content for ALL sections based on the uploaded documents only`
}

/**
 * Build prompt for generating DEPARTMENT SWOT only (S and W per department)
 */
export function buildDepartmentSwotPrompt(
  extractedTexts: string[],
  departments: Department[],
  foundationData?: FoundationData,
  _settings?: SwotSettings // kept for backward compatibility but unused
): string {
  // Use hard-coded instructions
  const hardcodedInstructions = buildSwotPromptFromHardcodedInstructions()

  const foundationContext = foundationData
    ? `
## Organizational Foundation (for context)

**Who We Are:** ${foundationData.whoWeAre || '(Not provided)'}
**Purpose of Existence:** ${foundationData.purpose || '(Not provided)'}
**Winning Aspiration:** ${foundationData.winningAspiration || '(Not provided)'}
**North Star Metrics:** ${foundationData.northStar || '(Not provided)'}
**Core Values:** ${foundationData.coreValues || '(Not provided)'}
`
    : ''

  const documentsSection = extractedTexts
    .map((text, index) => `### Document ${index + 1}\n\n${text}\n\n---\n`)
    .join('\n')

  const departmentsSection = `
## Organization Departments

The organization has the following departments. Analyze the documents to identify STRENGTHS and WEAKNESSES specific to each department:

${departments.map((d, i) => `${i + 1}. **${d.name}** (ID: ${d.id}): ${d.description}`).join('\n')}
`

  const departmentSwotFormat = departments.map(d => `    "${d.id}": {
      "strengths": [
        { "title": "Department strength", "description": "Description", "evidence": "Quote from document" }
      ],
      "weaknesses": [
        { "title": "Department weakness", "description": "Description", "evidence": "Quote from document" }
      ]
    }`).join(',\n')

  return `${hardcodedInstructions}

## PRIMARY SOURCE - Uploaded Documents

${documentsSection}

## Background Context Only (DO NOT use as evidence source)
${foundationContext || 'No organizational foundation provided.'}

${departmentsSection}

## Task

Analyze the uploaded documents and generate STRENGTHS and WEAKNESSES for each department listed above.

**IMPORTANT REQUIREMENTS:**
1. **DEPARTMENT-LEVEL ONLY**: Focus on identifying strengths and weaknesses specific to each department
2. Look for content mentioning specific department names, functions, or responsibilities
3. Each department should have 2-5 items per category where evidence exists
4. Use the department ID (e.g., "${departments[0]?.id}") as the key in departmentSwot
5. If minimal evidence exists for a department, provide at least 1-2 items or reasonable inferences
6. **CRITICAL: Evidence MUST reference specific content from the UPLOADED DOCUMENTS**

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "departmentSwot": {
${departmentSwotFormat}
  }
}

**OUTPUT FORMAT RULES:**
- Return ONLY the JSON object, nothing else
- Do NOT include any text, explanations, or commentary before or after the JSON
- Do NOT wrap the JSON in markdown code blocks
- Ensure all strings are properly escaped (use \\" for quotes inside strings)
- Generate content for ALL departments listed above`
}

/**
 * Build prompt for department SWOT from guided Q&A answers (no documents required)
 */
export function buildGuidedDepartmentSwotPrompt(
  departments: Department[],
  guidedAnswers: Record<string, { strengths: string; weaknesses: string }>,
  foundationData?: FoundationData
): string {
  const hardcodedInstructions = buildSwotPromptFromHardcodedInstructions()

  const foundationContext = foundationData
    ? `
## Organizational Foundation (for context)

**Who We Are:** ${foundationData.whoWeAre || '(Not provided)'}
**Purpose of Existence:** ${foundationData.purpose || '(Not provided)'}
**Winning Aspiration:** ${foundationData.winningAspiration || '(Not provided)'}
**North Star Metrics:** ${foundationData.northStar || '(Not provided)'}
**Core Values:** ${foundationData.coreValues || '(Not provided)'}
`
    : ''

  const guidedInputSection = departments.map((dept) => {
    const answers = guidedAnswers[dept.id]
    return `### ${dept.name} (ID: ${dept.id})
**Description:** ${dept.description}
**User's assessment of strengths:** ${answers?.strengths || '(Not provided)'}
**User's assessment of challenges/weaknesses:** ${answers?.weaknesses || '(Not provided)'}`
  }).join('\n\n')

  const departmentSwotFormat = departments.map(d => `    "${d.id}": {
      "strengths": [
        { "title": "Department strength", "description": "Description", "evidence": "Based on user input" }
      ],
      "weaknesses": [
        { "title": "Department weakness", "description": "Description", "evidence": "Based on user input" }
      ]
    }`).join(',\n')

  return `${hardcodedInstructions}

## PRIMARY SOURCE - User's Department Assessment (Guided Q&A)

${guidedInputSection}

## Background Context Only
${foundationContext || 'No organizational foundation provided.'}

## Task

Based on the user's guided Q&A answers about each department, generate structured STRENGTHS and WEAKNESSES for each department.

**IMPORTANT REQUIREMENTS:**
1. **DEPARTMENT-LEVEL ONLY**: Focus on strengths and weaknesses specific to each department
2. Expand and structure the user's input into clear, actionable SWOT items
3. Each department should have 2-5 items per category based on the user's input
4. Use the department ID as the key in departmentSwot
5. The "evidence" field should reference or paraphrase the user's input

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "departmentSwot": {
${departmentSwotFormat}
  }
}

**OUTPUT FORMAT RULES:**
- Return ONLY the JSON object, nothing else
- Do NOT include any text, explanations, or commentary before or after the JSON
- Do NOT wrap the JSON in markdown code blocks
- Ensure all strings are properly escaped (use \\" for quotes inside strings)
- Generate content for ALL departments listed above`
}
