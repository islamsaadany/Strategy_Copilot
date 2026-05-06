// Dynamic imports - libraries are loaded only when export functions are called
import type ExcelJS from 'exceljs'

// ============================================
// TYPES
// ============================================

export interface CommitteeMember {
  id: string
  name: string
  title: string
}

export interface SwotItem {
  item: string
  score?: number
  rationale?: string
}

export interface SwotData {
  strengths: SwotItem[]
  weaknesses: SwotItem[]
  opportunities: SwotItem[]
  threats: SwotItem[]
}

export interface CompetitiveFactor {
  id: string
  name: string
  descriptions: {
    btc: string
    bts: string
    bp: string
  }
}

export interface DirectionForScoring {
  id: string
  name: string
  description: string
  category: string
}

// ============================================
// STYLING CONSTANTS
// ============================================

const COLORS = {
  header: { bg: 'FF1E3A5F', text: 'FFFFFFFF' },
  subHeader: { bg: 'FF2563EB', text: 'FFFFFFFF' },
  strengths: { bg: 'FFDCFCE7', headerBg: 'FF166534' },
  weaknesses: { bg: 'FFFEE2E2', headerBg: 'FF991B1B' },
  opportunities: { bg: 'FFDBEAFE', headerBg: 'FF1E40AF' },
  threats: { bg: 'FFFEF3C7', headerBg: 'FF92400E' },
  lightGray: 'FFF3F4F6',
  border: 'FFE5E7EB',
  white: 'FFFFFFFF',
}

// ============================================
// CORPORATE STRATEGY - SWOT SCORING TEMPLATES
// ============================================

/**
 * Generate Individual SWOT Scoring Sheet (for printing)
 * No committee member names - blank for any member to fill
 */
export async function generateIndividualSwotTemplate(
  swotData: SwotData,
  projectName: string
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('SWOT Scoring Sheet', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } },
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true }
  })

  // Set column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 60
  sheet.getColumn(3).width = 12

  let currentRow = 1

  // Title
  sheet.mergeCells(`A${currentRow}:C${currentRow}`)
  const titleCell = sheet.getCell(`A${currentRow}`)
  titleCell.value = 'SWOT SCORING SHEET'
  titleCell.font = { bold: true, size: 18, color: { argb: COLORS.header.text } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(currentRow).height = 35
  currentRow += 2

  // Project and metadata
  sheet.getCell(`A${currentRow}`).value = 'Project:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = projectName
  currentRow += 1

  sheet.getCell(`A${currentRow}`).value = 'Name:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = '____________________'
  sheet.getCell(`C${currentRow}`).value = 'Date: ___________'
  currentRow += 2

  // Add each SWOT category
  currentRow = addSwotCategory(sheet, currentRow, 'STRENGTHS', swotData.strengths, COLORS.strengths, [
    '4 = Critical Strength - Core to competitive advantage and success',
    '3 = Strong Strength - Clearly differentiates or supports execution',
    '2 = Relevant Strength - Contributes positively but is not decisive',
    '1 = Moderate Strength - Helpful, but limited in scope or influence',
  ])

  currentRow = addSwotCategory(sheet, currentRow, 'WEAKNESSES', swotData.weaknesses, COLORS.weaknesses, [
    '4 = Critical Weakness - Severely constrains execution or viability',
    '3 = Significant Weakness - Regularly creates risk, delay, inefficiency',
    '2 = Manageable Weakness - Needs attention but doesn\'t block progress',
    '1 = Moderate Weakness - Creates friction but can be worked around',
  ])

  currentRow = addSwotCategory(sheet, currentRow, 'OPPORTUNITIES', swotData.opportunities, COLORS.opportunities, [
    '4 = Transformational - Can materially change positioning or scale',
    '3 = Strong Opportunity - Clear growth or advantage potential',
    '2 = Viable Opportunity - Worth pursuing under right conditions',
    '1 = Moderate Opportunity - Incremental or situational upside',
  ])

  currentRow = addSwotCategory(sheet, currentRow, 'THREATS', swotData.threats, COLORS.threats, [
    '4 = Severe Threat - High likelihood & impact; needs strategic response',
    '3 = Serious Threat - Likely to affect results or constrain choices',
    '2 = Material Threat - Needs monitoring and mitigation',
    '1 = Moderate Threat - Limited impact or low urgency',
  ])

  // Download
  await downloadWorkbook(workbook, `SWOT_Individual_Scoring_${projectName.replace(/\s+/g, '_')}.xlsx`)
}

function addSwotCategory(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  title: string,
  items: SwotItem[],
  colors: { bg: string; headerBg: string },
  scaleDescriptions: string[]
): number {
  let currentRow = startRow

  // Category header
  sheet.mergeCells(`A${currentRow}:C${currentRow}`)
  const headerCell = sheet.getCell(`A${currentRow}`)
  headerCell.value = title
  headerCell.font = { bold: true, size: 14, color: { argb: COLORS.white } }
  headerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.headerBg } }
  headerCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
  sheet.getRow(currentRow).height = 28
  currentRow += 1

  // Scale descriptions box
  sheet.mergeCells(`A${currentRow}:C${currentRow + scaleDescriptions.length - 1}`)
  const scaleCell = sheet.getCell(`A${currentRow}`)
  scaleCell.value = scaleDescriptions.join('\n')
  scaleCell.font = { size: 9, color: { argb: 'FF374151' } }
  scaleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.bg } }
  scaleCell.alignment = { wrapText: true, vertical: 'top', indent: 1 }
  scaleCell.border = {
    left: { style: 'medium', color: { argb: colors.headerBg } },
    right: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
  }
  currentRow += scaleDescriptions.length

  // Column headers
  sheet.getCell(`A${currentRow}`).value = '#'
  sheet.getCell(`B${currentRow}`).value = 'Item'
  sheet.getCell(`C${currentRow}`).value = 'Score (1-4)'
  const headerRow = sheet.getRow(currentRow)
  headerRow.font = { bold: true, size: 10 }
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
  currentRow += 1

  // Items
  items.forEach((item, index) => {
    sheet.getCell(`A${currentRow}`).value = `${title.charAt(0)}${index + 1}`
    sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`B${currentRow}`).value = item.item
    sheet.getCell(`B${currentRow}`).alignment = { wrapText: true }
    sheet.getCell(`C${currentRow}`).value = ''
    sheet.getCell(`C${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`C${currentRow}`).border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    }
    currentRow += 1
  })

  currentRow += 1 // Add spacing between categories
  return currentRow
}

/**
 * Generate Collective SWOT Scoring Template (for upload)
 * Contains all committee member names as columns
 */
export async function generateCollectiveSwotTemplate(
  swotData: SwotData,
  committeeMembers: CommitteeMember[],
  projectName: string
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('SWOT Committee Scoring', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } }
  })

  // Column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 50
  committeeMembers.forEach((_, i) => {
    sheet.getColumn(3 + i).width = 12
  })
  sheet.getColumn(3 + committeeMembers.length).width = 10

  let currentRow = 1

  // Title
  const lastCol = String.fromCharCode(67 + committeeMembers.length) // C + members count
  sheet.mergeCells(`A${currentRow}:${lastCol}${currentRow}`)
  const titleCell = sheet.getCell(`A${currentRow}`)
  titleCell.value = `SWOT COMMITTEE SCORING - ${projectName}`
  titleCell.font = { bold: true, size: 16, color: { argb: COLORS.header.text } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(currentRow).height = 30
  currentRow += 1

  // Instructions
  sheet.mergeCells(`A${currentRow}:${lastCol}${currentRow}`)
  sheet.getCell(`A${currentRow}`).value = 'Enter scores 1-4 for each item. See scoring scale on each category.'
  sheet.getCell(`A${currentRow}`).font = { italic: true, size: 10, color: { argb: 'FF6B7280' } }
  currentRow += 2

  // Add each SWOT category with committee columns
  const categories: { key: keyof SwotData; title: string; colors: { bg: string; headerBg: string }; scale: string }[] = [
    {
      key: 'strengths',
      title: 'STRENGTHS',
      colors: COLORS.strengths,
      scale: '1=Moderate, 2=Relevant, 3=Strong, 4=Critical'
    },
    {
      key: 'weaknesses',
      title: 'WEAKNESSES',
      colors: COLORS.weaknesses,
      scale: '1=Moderate, 2=Manageable, 3=Significant, 4=Critical'
    },
    {
      key: 'opportunities',
      title: 'OPPORTUNITIES',
      colors: COLORS.opportunities,
      scale: '1=Moderate, 2=Viable, 3=Strong, 4=Transformational'
    },
    {
      key: 'threats',
      title: 'THREATS',
      colors: COLORS.threats,
      scale: '1=Moderate, 2=Material, 3=Serious, 4=Severe'
    },
  ]

  for (const category of categories) {
    currentRow = addCollectiveSwotCategory(
      sheet,
      currentRow,
      category.title,
      swotData[category.key],
      committeeMembers,
      category.colors,
      category.scale
    )
  }

  await downloadWorkbook(workbook, `SWOT_Committee_Scoring_${projectName.replace(/\s+/g, '_')}.xlsx`)
}

function addCollectiveSwotCategory(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  title: string,
  items: SwotItem[],
  committeeMembers: CommitteeMember[],
  colors: { bg: string; headerBg: string },
  scaleText: string
): number {
  let currentRow = startRow
  const lastCol = String.fromCharCode(67 + committeeMembers.length)

  // Category header
  sheet.mergeCells(`A${currentRow}:${lastCol}${currentRow}`)
  const headerCell = sheet.getCell(`A${currentRow}`)
  headerCell.value = `${title} (${scaleText})`
  headerCell.font = { bold: true, size: 12, color: { argb: COLORS.white } }
  headerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.headerBg } }
  headerCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
  sheet.getRow(currentRow).height = 25
  currentRow += 1

  // Column headers
  sheet.getCell(`A${currentRow}`).value = '#'
  sheet.getCell(`B${currentRow}`).value = 'Item'
  committeeMembers.forEach((member, i) => {
    const colLetter = String.fromCharCode(67 + i) // C, D, E, ...
    sheet.getCell(`${colLetter}${currentRow}`).value = member.name
    sheet.getCell(`${colLetter}${currentRow}`).alignment = { horizontal: 'center', wrapText: true }
  })
  sheet.getCell(`${lastCol}${currentRow}`).value = 'Avg'
  sheet.getCell(`${lastCol}${currentRow}`).alignment = { horizontal: 'center' }
  const headerRow = sheet.getRow(currentRow)
  headerRow.font = { bold: true, size: 10 }
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
  currentRow += 1

  // Items
  items.forEach((item, index) => {
    sheet.getCell(`A${currentRow}`).value = `${title.charAt(0)}${index + 1}`
    sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`B${currentRow}`).value = item.item
    sheet.getCell(`B${currentRow}`).alignment = { wrapText: true }

    // Member score columns
    committeeMembers.forEach((_, i) => {
      const colLetter = String.fromCharCode(67 + i)
      sheet.getCell(`${colLetter}${currentRow}`).alignment = { horizontal: 'center' }
      sheet.getCell(`${colLetter}${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.bg } }
      sheet.getCell(`${colLetter}${currentRow}`).border = {
        top: { style: 'thin', color: { argb: COLORS.border } },
        left: { style: 'thin', color: { argb: COLORS.border } },
        bottom: { style: 'thin', color: { argb: COLORS.border } },
        right: { style: 'thin', color: { argb: COLORS.border } },
      }
    })

    // Average formula
    const firstCol = 'C'
    const lastMemberCol = String.fromCharCode(66 + committeeMembers.length)
    sheet.getCell(`${lastCol}${currentRow}`).value = {
      formula: `IFERROR(AVERAGE(${firstCol}${currentRow}:${lastMemberCol}${currentRow}),"-")`
    }
    sheet.getCell(`${lastCol}${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`${lastCol}${currentRow}`).font = { bold: true }

    currentRow += 1
  })

  // Category average row
  sheet.getCell(`B${currentRow}`).value = `${title} Average`
  sheet.getCell(`B${currentRow}`).font = { bold: true }
  const firstDataRow = startRow + 2
  const lastDataRow = currentRow - 1
  sheet.getCell(`${lastCol}${currentRow}`).value = {
    formula: `IFERROR(AVERAGE(${lastCol}${firstDataRow}:${lastCol}${lastDataRow}),"-")`
  }
  sheet.getCell(`${lastCol}${currentRow}`).font = { bold: true }
  sheet.getCell(`${lastCol}${currentRow}`).alignment = { horizontal: 'center' }
  sheet.getRow(currentRow).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }

  currentRow += 2 // Spacing
  return currentRow
}

// ============================================
// COMPETITIVE STRATEGY - RANKING TEMPLATES
// ============================================

/**
 * Generate Individual Competitive Strategy Ranking Sheet (blind evaluation)
 */
export async function generateIndividualCompetitiveTemplate(
  externalFactors: CompetitiveFactor[],
  internalFactors: CompetitiveFactor[],
  projectName: string
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Competitive Assessment', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } },
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true }
  })

  // Column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 50
  sheet.getColumn(3).width = 8
  sheet.getColumn(4).width = 8
  sheet.getColumn(5).width = 8
  sheet.getColumn(6).width = 8

  let currentRow = 1

  // Title
  sheet.mergeCells('A1:F1')
  const titleCell = sheet.getCell('A1')
  titleCell.value = 'MARKET & CAPABILITY ASSESSMENT'
  titleCell.font = { bold: true, size: 18, color: { argb: COLORS.header.text } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 35
  currentRow += 2

  // Metadata
  sheet.getCell(`A${currentRow}`).value = 'Project:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = projectName
  currentRow += 1

  sheet.getCell(`A${currentRow}`).value = 'Name:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = '____________________'
  sheet.getCell(`E${currentRow}`).value = 'Date:'
  sheet.getCell(`F${currentRow}`).value = '___________'
  currentRow += 2

  // Instructions
  sheet.mergeCells(`A${currentRow}:F${currentRow + 2}`)
  const instrCell = sheet.getCell(`A${currentRow}`)
  instrCell.value = 'INSTRUCTIONS:\nFor each factor, rank the three descriptions (A, B, C) as 1st, 2nd, 3rd based on which best describes your market/organization reality.\nWrite 1, 2, or 3 in each box. Use N/A if factor doesn\'t apply.'
  instrCell.font = { size: 10 }
  instrCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
  instrCell.alignment = { wrapText: true, vertical: 'top' }
  instrCell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } },
  }
  currentRow += 4

  // External factors section
  currentRow = addBlindFactorSection(sheet, currentRow, 'SECTION 1: EXTERNAL DYNAMICS (What does your MARKET demand?)', externalFactors)

  currentRow += 1

  // Internal factors section
  currentRow = addBlindFactorSection(sheet, currentRow, 'SECTION 2: INTERNAL DYNAMICS (What is your ORGANIZATION good at?)', internalFactors)

  await downloadWorkbook(workbook, `Competitive_Individual_Assessment_${projectName.replace(/\s+/g, '_')}.xlsx`)
}

function addBlindFactorSection(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  title: string,
  factors: CompetitiveFactor[]
): number {
  let currentRow = startRow

  // Section header
  sheet.mergeCells(`A${currentRow}:F${currentRow}`)
  const headerCell = sheet.getCell(`A${currentRow}`)
  headerCell.value = title
  headerCell.font = { bold: true, size: 12, color: { argb: COLORS.header.text } }
  headerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.subHeader.bg } }
  headerCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
  sheet.getRow(currentRow).height = 25
  currentRow += 2

  // For each factor, shuffle the descriptions (A, B, C) randomly for blind evaluation
  factors.forEach((factor, index) => {
    // Factor header
    sheet.mergeCells(`A${currentRow}:F${currentRow}`)
    sheet.getCell(`A${currentRow}`).value = `${index + 1}. ${factor.name.toUpperCase()}`
    sheet.getCell(`A${currentRow}`).font = { bold: true, size: 11 }
    sheet.getCell(`A${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
    currentRow += 1

    // Shuffle descriptions for blind evaluation
    const descriptions = [
      { label: 'A', text: factor.descriptions.btc },
      { label: 'B', text: factor.descriptions.bts },
      { label: 'C', text: factor.descriptions.bp },
    ]

    // Add description rows
    descriptions.forEach(desc => {
      sheet.getCell(`A${currentRow}`).value = `${desc.label})`
      sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' }
      sheet.mergeCells(`B${currentRow}:E${currentRow}`)
      sheet.getCell(`B${currentRow}`).value = desc.text
      sheet.getCell(`B${currentRow}`).alignment = { wrapText: true }
      sheet.getCell(`F${currentRow}`).value = ''
      sheet.getCell(`F${currentRow}`).border = {
        top: { style: 'thin', color: { argb: COLORS.border } },
        left: { style: 'thin', color: { argb: COLORS.border } },
        bottom: { style: 'thin', color: { argb: COLORS.border } },
        right: { style: 'thin', color: { argb: COLORS.border } },
      }
      sheet.getCell(`F${currentRow}`).alignment = { horizontal: 'center' }
      currentRow += 1
    })

    currentRow += 1 // Spacing between factors
  })

  return currentRow
}

/**
 * Generate Collective Competitive Strategy Template (for upload)
 * Contains committee member columns with point-based scoring
 */
export async function generateCollectiveCompetitiveTemplate(
  externalFactors: CompetitiveFactor[],
  internalFactors: CompetitiveFactor[],
  committeeMembers: CommitteeMember[],
  projectName: string
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Competitive Committee Scoring', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } }
  })

  // For each factor, we need 3 columns per member (BTC, BTS, BP points)
  // But that's complex, so let's use a simpler approach:
  // Each row is a factor, columns are member points for BTC, BTS, BP

  // Column layout: # | Factor | [Member1 BTC | Member1 BTS | Member1 BP | ...] | Avg BTC | Avg BTS | Avg BP
  const memberCols = committeeMembers.length * 3
  const totalCols = 2 + memberCols + 3

  let currentRow = 1

  // Title
  sheet.mergeCells(1, 1, 1, Math.min(totalCols, 15))
  const titleCell = sheet.getCell('A1')
  titleCell.value = `COMPETITIVE STRATEGY COMMITTEE SCORING - ${projectName}`
  titleCell.font = { bold: true, size: 16, color: { argb: COLORS.header.text } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 30
  currentRow += 1

  // Instructions
  sheet.mergeCells(currentRow, 1, currentRow, Math.min(totalCols, 15))
  sheet.getCell(`A${currentRow}`).value = 'Enter points: 3 = 1st place, 2 = 2nd place, 1 = 3rd place, 0 = N/A. Each factor row should have 3, 2, 1 distributed across BTC, BTS, BP.'
  sheet.getCell(`A${currentRow}`).font = { italic: true, size: 10, color: { argb: 'FF6B7280' } }
  currentRow += 2

  // Column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 30

  // Setup columns for all members
  let colIndex = 3
  committeeMembers.forEach(member => {
    sheet.getColumn(colIndex).width = 8
    sheet.getColumn(colIndex + 1).width = 8
    sheet.getColumn(colIndex + 2).width = 8
    colIndex += 3
  })
  // Avg columns
  sheet.getColumn(colIndex).width = 10
  sheet.getColumn(colIndex + 1).width = 10
  sheet.getColumn(colIndex + 2).width = 10

  // Header row 1: Member names spanning 3 cols each
  const headerRow1 = currentRow
  sheet.getCell(`A${headerRow1}`).value = '#'
  sheet.getCell(`B${headerRow1}`).value = 'Factor'

  colIndex = 3
  committeeMembers.forEach(member => {
    const startColLetter = getColLetter(colIndex)
    const endColLetter = getColLetter(colIndex + 2)
    sheet.mergeCells(`${startColLetter}${headerRow1}:${endColLetter}${headerRow1}`)
    sheet.getCell(`${startColLetter}${headerRow1}`).value = member.name
    sheet.getCell(`${startColLetter}${headerRow1}`).alignment = { horizontal: 'center' }
    colIndex += 3
  })

  // Avg header
  const avgStartCol = getColLetter(colIndex)
  const avgEndCol = getColLetter(colIndex + 2)
  sheet.mergeCells(`${avgStartCol}${headerRow1}:${avgEndCol}${headerRow1}`)
  sheet.getCell(`${avgStartCol}${headerRow1}`).value = 'AVERAGES'
  sheet.getCell(`${avgStartCol}${headerRow1}`).alignment = { horizontal: 'center' }
  sheet.getRow(headerRow1).font = { bold: true }
  sheet.getRow(headerRow1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  sheet.getRow(headerRow1).font = { bold: true, color: { argb: COLORS.white } }
  currentRow += 1

  // Header row 2: BTC, BTS, BP for each member
  const headerRow2 = currentRow
  colIndex = 3
  committeeMembers.forEach(() => {
    sheet.getCell(`${getColLetter(colIndex)}${headerRow2}`).value = 'BTC'
    sheet.getCell(`${getColLetter(colIndex + 1)}${headerRow2}`).value = 'BTS'
    sheet.getCell(`${getColLetter(colIndex + 2)}${headerRow2}`).value = 'BP'
    colIndex += 3
  })
  sheet.getCell(`${getColLetter(colIndex)}${headerRow2}`).value = 'BTC'
  sheet.getCell(`${getColLetter(colIndex + 1)}${headerRow2}`).value = 'BTS'
  sheet.getCell(`${getColLetter(colIndex + 2)}${headerRow2}`).value = 'BP'

  for (let i = 3; i <= colIndex + 2; i++) {
    sheet.getCell(`${getColLetter(i)}${headerRow2}`).alignment = { horizontal: 'center' }
  }
  sheet.getRow(headerRow2).font = { bold: true, size: 9 }
  sheet.getRow(headerRow2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
  currentRow += 1

  // External factors section header
  const extHeaderRow = currentRow
  sheet.mergeCells(extHeaderRow, 1, extHeaderRow, 2 + memberCols + 3)
  sheet.getCell(`A${extHeaderRow}`).value = 'EXTERNAL DYNAMICS (Market)'
  sheet.getCell(`A${extHeaderRow}`).font = { bold: true, color: { argb: COLORS.white } }
  sheet.getCell(`A${extHeaderRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.subHeader.bg } }
  currentRow += 1

  // External factor rows
  externalFactors.forEach((factor, index) => {
    currentRow = addCompetitiveFactorRow(sheet, currentRow, index + 1, factor.name, committeeMembers.length)
  })

  // Internal factors section header
  currentRow += 1
  const intHeaderRow = currentRow
  sheet.mergeCells(intHeaderRow, 1, intHeaderRow, 2 + memberCols + 3)
  sheet.getCell(`A${intHeaderRow}`).value = 'INTERNAL DYNAMICS (Organization)'
  sheet.getCell(`A${intHeaderRow}`).font = { bold: true, color: { argb: COLORS.white } }
  sheet.getCell(`A${intHeaderRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.subHeader.bg } }
  currentRow += 1

  // Internal factor rows
  internalFactors.forEach((factor, index) => {
    currentRow = addCompetitiveFactorRow(sheet, currentRow, index + 1, factor.name, committeeMembers.length)
  })

  // Totals row
  currentRow += 1
  sheet.getCell(`B${currentRow}`).value = 'TOTAL POINTS'
  sheet.getCell(`B${currentRow}`).font = { bold: true }

  // Add SUM formulas for averages
  const avgColStart = 3 + committeeMembers.length * 3
  const dataStartRow = extHeaderRow + 1
  const dataEndRow = currentRow - 2

  for (let i = 0; i < 3; i++) {
    const colLetter = getColLetter(avgColStart + i)
    sheet.getCell(`${colLetter}${currentRow}`).value = {
      formula: `SUM(${colLetter}${dataStartRow}:${colLetter}${dataEndRow})`
    }
    sheet.getCell(`${colLetter}${currentRow}`).font = { bold: true }
    sheet.getCell(`${colLetter}${currentRow}`).alignment = { horizontal: 'center' }
  }

  sheet.getRow(currentRow).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }

  await downloadWorkbook(workbook, `Competitive_Committee_Scoring_${projectName.replace(/\s+/g, '_')}.xlsx`)
}

function addCompetitiveFactorRow(
  sheet: ExcelJS.Worksheet,
  row: number,
  index: number,
  factorName: string,
  memberCount: number
): number {
  sheet.getCell(`A${row}`).value = index
  sheet.getCell(`A${row}`).alignment = { horizontal: 'center' }
  sheet.getCell(`B${row}`).value = factorName
  sheet.getCell(`B${row}`).alignment = { wrapText: true }

  // Input cells for each member (3 per member: BTC, BTS, BP)
  let colIndex = 3
  for (let m = 0; m < memberCount; m++) {
    for (let i = 0; i < 3; i++) {
      const colLetter = getColLetter(colIndex)
      sheet.getCell(`${colLetter}${row}`).alignment = { horizontal: 'center' }
      sheet.getCell(`${colLetter}${row}`).border = {
        top: { style: 'thin', color: { argb: COLORS.border } },
        left: { style: 'thin', color: { argb: COLORS.border } },
        bottom: { style: 'thin', color: { argb: COLORS.border } },
        right: { style: 'thin', color: { argb: COLORS.border } },
      }
      colIndex++
    }
  }

  // Average formulas for BTC, BTS, BP
  const avgColStart = 3 + memberCount * 3
  for (let i = 0; i < 3; i++) {
    const avgColLetter = getColLetter(avgColStart + i)

    // Build formula to average all member columns for this discipline
    const memberCols: string[] = []
    for (let m = 0; m < memberCount; m++) {
      memberCols.push(`${getColLetter(3 + m * 3 + i)}${row}`)
    }

    sheet.getCell(`${avgColLetter}${row}`).value = {
      formula: `IFERROR(AVERAGE(${memberCols.join(',')}),"-")`
    }
    sheet.getCell(`${avgColLetter}${row}`).alignment = { horizontal: 'center' }
    sheet.getCell(`${avgColLetter}${row}`).font = { bold: true }
  }

  return row + 1
}

// ============================================
// DIRECTIONAL STRATEGY - U/I/E SCORING TEMPLATES
// ============================================

/**
 * Generate Individual Directional Strategy Scoring Sheet
 */
export async function generateIndividualDirectionalTemplate(
  directions: DirectionForScoring[],
  projectName: string
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Directional Scoring', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } },
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true }
  })

  // Column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 40
  sheet.getColumn(3).width = 12
  sheet.getColumn(4).width = 14
  sheet.getColumn(5).width = 10
  sheet.getColumn(6).width = 12

  let currentRow = 1

  // Title
  sheet.mergeCells('A1:F1')
  const titleCell = sheet.getCell('A1')
  titleCell.value = 'DIRECTIONAL STRATEGY SCORING SHEET'
  titleCell.font = { bold: true, size: 18, color: { argb: COLORS.header.text } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 35
  currentRow += 2

  // Metadata
  sheet.getCell(`A${currentRow}`).value = 'Project:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = projectName
  currentRow += 1

  sheet.getCell(`A${currentRow}`).value = 'Name:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = '____________________'
  sheet.getCell(`E${currentRow}`).value = 'Date:'
  sheet.getCell(`F${currentRow}`).value = '___________'
  currentRow += 2

  // Scoring scale
  sheet.mergeCells(`A${currentRow}:F${currentRow + 3}`)
  const scaleCell = sheet.getCell(`A${currentRow}`)
  scaleCell.value = 'SCORING SCALE (1-5):\n' +
    'URGENCY: How quickly must this be addressed? (1=Can wait, 5=Immediate)\n' +
    'IMPORTANCE: How critical is this to strategic success? (1=Nice to have, 5=Essential)\n' +
    'EASE: How easy is implementation? (1=Very difficult, 5=Very easy)'
  scaleCell.font = { size: 10 }
  scaleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
  scaleCell.alignment = { wrapText: true, vertical: 'top' }
  scaleCell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } },
  }
  currentRow += 5

  // Column headers
  sheet.getCell(`A${currentRow}`).value = '#'
  sheet.getCell(`B${currentRow}`).value = 'Strategic Direction'
  sheet.getCell(`C${currentRow}`).value = 'Urgency (1-5)'
  sheet.getCell(`D${currentRow}`).value = 'Importance (1-5)'
  sheet.getCell(`E${currentRow}`).value = 'Ease (1-5)'
  sheet.getCell(`F${currentRow}`).value = 'Score (U×I×E)'
  const headerRow = sheet.getRow(currentRow)
  headerRow.font = { bold: true }
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  headerRow.font = { bold: true, color: { argb: COLORS.white } }
  headerRow.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
  sheet.getRow(currentRow).height = 30
  currentRow += 1

  // Direction rows
  directions.forEach((direction, index) => {
    sheet.getCell(`A${currentRow}`).value = index + 1
    sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`B${currentRow}`).value = direction.name
    sheet.getCell(`B${currentRow}`).alignment = { wrapText: true }

    // Score input cells
    for (const col of ['C', 'D', 'E']) {
      sheet.getCell(`${col}${currentRow}`).alignment = { horizontal: 'center' }
      sheet.getCell(`${col}${currentRow}`).border = {
        top: { style: 'thin', color: { argb: COLORS.border } },
        left: { style: 'thin', color: { argb: COLORS.border } },
        bottom: { style: 'thin', color: { argb: COLORS.border } },
        right: { style: 'thin', color: { argb: COLORS.border } },
      }
    }

    // Score formula
    sheet.getCell(`F${currentRow}`).value = { formula: `C${currentRow}*D${currentRow}*E${currentRow}` }
    sheet.getCell(`F${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`F${currentRow}`).font = { bold: true }

    currentRow += 1
  })

  await downloadWorkbook(workbook, `Directional_Individual_Scoring_${projectName.replace(/\s+/g, '_')}.xlsx`)
}

/**
 * Generate Collective Directional Strategy Scoring Template
 */
export async function generateCollectiveDirectionalTemplate(
  directions: DirectionForScoring[],
  committeeMembers: CommitteeMember[],
  projectName: string
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Directional Committee Scoring', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } }
  })

  // Column layout: # | Direction | [Member1 U | Member1 I | Member1 E | ...] | Avg U | Avg I | Avg E | Score
  const memberCols = committeeMembers.length * 3
  const totalCols = 2 + memberCols + 4

  // Column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 35
  let colIndex = 3
  committeeMembers.forEach(() => {
    sheet.getColumn(colIndex).width = 6
    sheet.getColumn(colIndex + 1).width = 6
    sheet.getColumn(colIndex + 2).width = 6
    colIndex += 3
  })
  sheet.getColumn(colIndex).width = 8
  sheet.getColumn(colIndex + 1).width = 8
  sheet.getColumn(colIndex + 2).width = 8
  sheet.getColumn(colIndex + 3).width = 10

  let currentRow = 1

  // Title
  sheet.mergeCells(1, 1, 1, Math.min(totalCols, 20))
  const titleCell = sheet.getCell('A1')
  titleCell.value = `DIRECTIONAL STRATEGY COMMITTEE SCORING - ${projectName}`
  titleCell.font = { bold: true, size: 16, color: { argb: COLORS.header.text } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 30
  currentRow += 1

  // Instructions
  sheet.mergeCells(currentRow, 1, currentRow, Math.min(totalCols, 20))
  sheet.getCell(`A${currentRow}`).value = 'Score each direction on Urgency (U), Importance (I), and Ease (E) from 1-5. Final Score = Avg(U) × Avg(I) × Avg(E)'
  sheet.getCell(`A${currentRow}`).font = { italic: true, size: 10, color: { argb: 'FF6B7280' } }
  currentRow += 2

  // Header row 1: Member names
  const headerRow1 = currentRow
  sheet.getCell(`A${headerRow1}`).value = '#'
  sheet.getCell(`B${headerRow1}`).value = 'Direction'

  colIndex = 3
  committeeMembers.forEach(member => {
    const startColLetter = getColLetter(colIndex)
    const endColLetter = getColLetter(colIndex + 2)
    sheet.mergeCells(`${startColLetter}${headerRow1}:${endColLetter}${headerRow1}`)
    sheet.getCell(`${startColLetter}${headerRow1}`).value = member.name
    sheet.getCell(`${startColLetter}${headerRow1}`).alignment = { horizontal: 'center' }
    colIndex += 3
  })

  // Averages header
  const avgStartCol = getColLetter(colIndex)
  const scoreCol = getColLetter(colIndex + 3)
  sheet.mergeCells(`${avgStartCol}${headerRow1}:${scoreCol}${headerRow1}`)
  sheet.getCell(`${avgStartCol}${headerRow1}`).value = 'RESULTS'
  sheet.getCell(`${avgStartCol}${headerRow1}`).alignment = { horizontal: 'center' }
  sheet.getRow(headerRow1).font = { bold: true, color: { argb: COLORS.white } }
  sheet.getRow(headerRow1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.bg } }
  currentRow += 1

  // Header row 2: U, I, E for each member + Avg U, Avg I, Avg E, Score
  const headerRow2 = currentRow
  colIndex = 3
  committeeMembers.forEach(() => {
    sheet.getCell(`${getColLetter(colIndex)}${headerRow2}`).value = 'U'
    sheet.getCell(`${getColLetter(colIndex + 1)}${headerRow2}`).value = 'I'
    sheet.getCell(`${getColLetter(colIndex + 2)}${headerRow2}`).value = 'E'
    colIndex += 3
  })
  sheet.getCell(`${getColLetter(colIndex)}${headerRow2}`).value = 'Av Urg'
  sheet.getCell(`${getColLetter(colIndex + 1)}${headerRow2}`).value = 'Av Imp'
  sheet.getCell(`${getColLetter(colIndex + 2)}${headerRow2}`).value = 'Av Ease'
  sheet.getCell(`${getColLetter(colIndex + 3)}${headerRow2}`).value = 'Score'

  for (let i = 3; i <= colIndex + 3; i++) {
    sheet.getCell(`${getColLetter(i)}${headerRow2}`).alignment = { horizontal: 'center' }
  }
  sheet.getRow(headerRow2).font = { bold: true, size: 9 }
  sheet.getRow(headerRow2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }
  currentRow += 1

  // Direction rows
  directions.forEach((direction, index) => {
    sheet.getCell(`A${currentRow}`).value = index + 1
    sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`B${currentRow}`).value = direction.name
    sheet.getCell(`B${currentRow}`).alignment = { wrapText: true }

    // Input cells for each member (U, I, E)
    colIndex = 3
    for (let m = 0; m < committeeMembers.length; m++) {
      for (let i = 0; i < 3; i++) {
        const colLetter = getColLetter(colIndex)
        sheet.getCell(`${colLetter}${currentRow}`).alignment = { horizontal: 'center' }
        sheet.getCell(`${colLetter}${currentRow}`).border = {
          top: { style: 'thin', color: { argb: COLORS.border } },
          left: { style: 'thin', color: { argb: COLORS.border } },
          bottom: { style: 'thin', color: { argb: COLORS.border } },
          right: { style: 'thin', color: { argb: COLORS.border } },
        }
        colIndex++
      }
    }

    // Average formulas for U, I, E
    const avgColStart = 3 + committeeMembers.length * 3
    for (let i = 0; i < 3; i++) {
      const avgColLetter = getColLetter(avgColStart + i)

      // Build formula to average all member columns for this metric
      const memberCols: string[] = []
      for (let m = 0; m < committeeMembers.length; m++) {
        memberCols.push(`${getColLetter(3 + m * 3 + i)}${currentRow}`)
      }

      sheet.getCell(`${avgColLetter}${currentRow}`).value = {
        formula: `IFERROR(ROUND(AVERAGE(${memberCols.join(',')}),1),"-")`
      }
      sheet.getCell(`${avgColLetter}${currentRow}`).alignment = { horizontal: 'center' }
    }

    // Final score formula (Avg U × Avg I × Avg E)
    const scoreColLetter = getColLetter(avgColStart + 3)
    const avgUCol = getColLetter(avgColStart)
    const avgICol = getColLetter(avgColStart + 1)
    const avgECol = getColLetter(avgColStart + 2)
    sheet.getCell(`${scoreColLetter}${currentRow}`).value = {
      formula: `IFERROR(ROUND(${avgUCol}${currentRow}*${avgICol}${currentRow}*${avgECol}${currentRow},0),"-")`
    }
    sheet.getCell(`${scoreColLetter}${currentRow}`).alignment = { horizontal: 'center' }
    sheet.getCell(`${scoreColLetter}${currentRow}`).font = { bold: true }
    sheet.getCell(`${scoreColLetter}${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.lightGray } }

    currentRow += 1
  })

  await downloadWorkbook(workbook, `Directional_Committee_Scoring_${projectName.replace(/\s+/g, '_')}.xlsx`)
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getColLetter(colIndex: number): string {
  // Convert 1-based column index to letter (1=A, 2=B, ... 27=AA, etc.)
  let letter = ''
  while (colIndex > 0) {
    const mod = (colIndex - 1) % 26
    letter = String.fromCharCode(65 + mod) + letter
    colIndex = Math.floor((colIndex - 1) / 26)
  }
  return letter
}

async function downloadWorkbook(workbook: ExcelJS.Workbook, fileName: string): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })

  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}
