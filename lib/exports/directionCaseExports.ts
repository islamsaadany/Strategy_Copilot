// Dynamic imports - libraries are loaded only when export functions are called
import type ExcelJS from 'exceljs'
import {
  Direction,
  DirectionCase,
  getCategoryInfo,
} from '@/lib/strategy/directionalStrategyConfig'

// Color definitions for the export
const COLORS = {
  header: { bg: 'FF1E40AF', text: 'FFFFFFFF' }, // Dark blue
  subHeader: { bg: 'FF3B82F6', text: 'FFFFFFFF' }, // Blue
  enabling: { bg: 'FFDCFCE7', border: 'FF22C55E' }, // Light green
  hindering: { bg: 'FFFEE2E2', border: 'FFEF4444' }, // Light red
  section: { bg: 'FFF3F4F6', text: 'FF374151' }, // Light gray
  accent: { bg: 'FFDBEAFE', text: 'FF1D4ED8' }, // Light blue accent
  white: 'FFFFFFFF',
  darkText: 'FF1F2937',
  grayText: 'FF6B7280',
  border: 'FFE5E7EB',
}

interface ExportData {
  directions: Direction[]
  cases: DirectionCase[]
  projectName?: string
}

/**
 * Export direction cases to Excel with each direction as a separate tab
 */
export async function exportDirectionCasesToExcel(data: ExportData): Promise<void> {
  const ExcelJSModule = await import('exceljs')
  const { directions, cases, projectName } = data
  const workbook = new ExcelJSModule.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  // Create Summary Sheet
  createSummarySheet(workbook, directions, cases, projectName)

  // Create a sheet for each direction case
  directions.forEach((direction, index) => {
    const dirCase = cases.find(c => c.directionId === direction.id)
    if (dirCase) {
      createDirectionCaseSheet(workbook, direction, dirCase, index + 1)
    }
  })

  // Generate and download
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const fileName = `Direction_Cases_${projectName ? projectName.replace(/\s+/g, '_') + '_' : ''}${new Date().toISOString().split('T')[0]}.xlsx`

  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Create the summary sheet with an overview of all directions
 */
function createSummarySheet(
  workbook: ExcelJS.Workbook,
  directions: Direction[],
  cases: DirectionCase[],
  projectName?: string
) {
  const sheet = workbook.addWorksheet('Summary', {
    properties: { tabColor: { argb: COLORS.header.bg.substring(2) } }
  })

  // Title
  sheet.mergeCells('A1:F1')
  const titleCell = sheet.getCell('A1')
  titleCell.value = projectName ? `Direction Cases - ${projectName}` : 'Direction Cases'
  titleCell.font = { bold: true, size: 20, color: { argb: COLORS.darkText } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 35

  // Metadata
  sheet.getCell('A3').value = 'Generated:'
  sheet.getCell('B3').value = new Date().toLocaleDateString()
  sheet.getCell('A4').value = 'Total Directions:'
  sheet.getCell('B4').value = directions.length
  sheet.getCell('A3').font = { bold: true }
  sheet.getCell('A4').font = { bold: true }

  // Summary table header
  const headerRow = 6
  const headers = ['#', 'Direction Name', 'Category', 'Type', 'Status', 'Tab']
  sheet.getRow(headerRow).values = headers
  const summaryHeaderRow = sheet.getRow(headerRow)
  summaryHeaderRow.font = { bold: true, color: { argb: COLORS.header.text } }
  summaryHeaderRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.header.bg }
  }
  summaryHeaderRow.height = 25

  // Column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 45
  sheet.getColumn(3).width = 25
  sheet.getColumn(4).width = 15
  sheet.getColumn(5).width = 15
  sheet.getColumn(6).width = 20

  // Add direction rows
  directions.forEach((direction, index) => {
    const row = sheet.getRow(headerRow + 1 + index)
    const categoryInfo = getCategoryInfo(direction.category)
    const hasCase = cases.some(c => c.directionId === direction.id)
    const sheetName = getSheetName(direction.name, index + 1)

    row.values = [
      index + 1,
      direction.name,
      categoryInfo?.name || direction.category,
      direction.type.charAt(0).toUpperCase() + direction.type.slice(1),
      direction.status.charAt(0).toUpperCase() + direction.status.slice(1),
      hasCase ? sheetName : 'No Case'
    ]

    // Style the row
    row.getCell(1).alignment = { horizontal: 'center' }
    row.getCell(4).alignment = { horizontal: 'center' }
    row.getCell(5).alignment = { horizontal: 'center' }

    // Type color coding
    const typeCell = row.getCell(4)
    if (direction.type === 'integration') {
      typeCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } }
    } else if (direction.type === 'growth') {
      typeCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } }
    } else {
      typeCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFED7AA' } }
    }

    // Status color coding
    const statusCell = row.getCell(5)
    if (direction.status === 'accepted') {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } }
      statusCell.font = { color: { argb: 'FF166534' } }
    } else if (direction.status === 'rejected') {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
      statusCell.font = { color: { argb: 'FF991B1B' } }
    }

    // Add borders
    for (let col = 1; col <= 6; col++) {
      row.getCell(col).border = {
        top: { style: 'thin', color: { argb: COLORS.border } },
        left: { style: 'thin', color: { argb: COLORS.border } },
        bottom: { style: 'thin', color: { argb: COLORS.border } },
        right: { style: 'thin', color: { argb: COLORS.border } },
      }
    }
  })

  // Add header borders
  for (let col = 1; col <= 6; col++) {
    sheet.getCell(headerRow, col).border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    }
  }
}

/**
 * Create a sheet for a single direction case
 */
function createDirectionCaseSheet(
  workbook: ExcelJS.Workbook,
  direction: Direction,
  dirCase: DirectionCase,
  index: number
) {
  const sheetName = getSheetName(direction.name, index)
  const categoryInfo = getCategoryInfo(direction.category)

  // Determine tab color based on strategy type
  let tabColor = 'FF3B82F6' // default blue
  if (direction.type === 'growth') tabColor = 'FF22C55E' // green
  if (direction.type === 'defensive') tabColor = 'FFF97316' // orange

  const sheet = workbook.addWorksheet(sheetName, {
    properties: { tabColor: { argb: tabColor } }
  })

  let currentRow = 1

  // Direction Title Header
  sheet.mergeCells(`A${currentRow}:D${currentRow}`)
  const titleCell = sheet.getCell(`A${currentRow}`)
  titleCell.value = `${index}. ${direction.name}`
  titleCell.font = { bold: true, size: 18, color: { argb: COLORS.header.text } }
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.header.bg }
  }
  titleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
  sheet.getRow(currentRow).height = 35
  currentRow += 1

  // Category & Type
  sheet.mergeCells(`A${currentRow}:D${currentRow}`)
  const categoryCell = sheet.getCell(`A${currentRow}`)
  categoryCell.value = `${categoryInfo?.name || direction.category} | ${direction.type.toUpperCase()}`
  categoryCell.font = { size: 12, color: { argb: COLORS.header.text } }
  categoryCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.subHeader.bg }
  }
  categoryCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
  sheet.getRow(currentRow).height = 25
  currentRow += 2

  // Description
  currentRow = addSectionHeader(sheet, currentRow, 'Description')
  sheet.mergeCells(`A${currentRow}:D${currentRow}`)
  const descCell = sheet.getCell(`A${currentRow}`)
  descCell.value = direction.description || dirCase.initialDescription || 'No description provided'
  descCell.alignment = { wrapText: true, vertical: 'top' }
  sheet.getRow(currentRow).height = 45
  currentRow += 2

  // Set column widths
  sheet.getColumn(1).width = 5
  sheet.getColumn(2).width = 45
  sheet.getColumn(3).width = 5
  sheet.getColumn(4).width = 45

  // Enabling Factors Section
  currentRow = addSectionHeader(sheet, currentRow, 'Enabling Factors')
  currentRow = addTwoColumnFactors(
    sheet,
    currentRow,
    'External Factors',
    dirCase.enablingFactors.filter(f => f.type === 'external').map(f => f.description),
    'Internal Factors',
    dirCase.enablingFactors.filter(f => f.type === 'internal').map(f => f.description),
    COLORS.enabling
  )
  currentRow += 1

  // Hindering Factors Section
  currentRow = addSectionHeader(sheet, currentRow, 'Hindering Factors')
  currentRow = addTwoColumnFactors(
    sheet,
    currentRow,
    'External Factors',
    dirCase.hinderingFactors.filter(f => f.type === 'external').map(f => f.description),
    'Internal Factors',
    dirCase.hinderingFactors.filter(f => f.type === 'internal').map(f => f.description),
    COLORS.hindering
  )
  currentRow += 1

  // Budget & ROI
  currentRow = addSectionHeader(sheet, currentRow, 'Financial Estimates')
  sheet.getCell(`A${currentRow}`).value = 'Estimated Budget:'
  sheet.getCell(`A${currentRow}`).font = { bold: true }
  sheet.getCell(`B${currentRow}`).value = dirCase.estimateBudget || 'Not specified'
  sheet.getCell(`C${currentRow}`).value = 'Estimated ROI:'
  sheet.getCell(`C${currentRow}`).font = { bold: true }
  sheet.getCell(`D${currentRow}`).value = dirCase.estimateROI || 'Not specified'
  currentRow += 2

  // Major Prerequisites
  currentRow = addSectionHeader(sheet, currentRow, 'Major Prerequisites')
  currentRow = addBulletList(sheet, currentRow, dirCase.majorPrerequisites, 'B')
  currentRow += 1

  // What If We Don't Do It
  currentRow = addSectionHeader(sheet, currentRow, 'What If We Don\'t Do It')
  currentRow = addBulletList(sheet, currentRow, dirCase.whatIfWeDont, 'B')
  currentRow += 1

  // Strategy Relevance Section
  currentRow = addSectionHeader(sheet, currentRow, 'Strategic Relevance')

  // Relevance to Purpose
  sheet.getCell(`A${currentRow}`).value = 'Relevance to Purpose:'
  sheet.getCell(`A${currentRow}`).font = { bold: true, color: { argb: COLORS.accent.text } }
  currentRow += 1
  currentRow = addBulletList(sheet, currentRow, dirCase.relevanceToPurpose, 'B')
  currentRow += 1

  // Relevance to Aspiration
  sheet.getCell(`A${currentRow}`).value = 'Relevance to Aspiration:'
  sheet.getCell(`A${currentRow}`).font = { bold: true, color: { argb: COLORS.accent.text } }
  currentRow += 1
  currentRow = addBulletList(sheet, currentRow, dirCase.relevanceToAspiration, 'B')
  currentRow += 1

  // Relevance to North Star
  sheet.getCell(`A${currentRow}`).value = 'Relevance to North Star:'
  sheet.getCell(`A${currentRow}`).font = { bold: true, color: { argb: COLORS.accent.text } }
  currentRow += 1
  currentRow = addBulletList(sheet, currentRow, dirCase.relevanceToNorthStar, 'B')
  currentRow += 1

  // Relevance to Competitive Strategy
  sheet.getCell(`A${currentRow}`).value = 'Relevance to Competitive Strategy:'
  sheet.getCell(`A${currentRow}`).font = { bold: true, color: { argb: COLORS.accent.text } }
  currentRow += 1
  currentRow = addBulletList(sheet, currentRow, dirCase.relevanceToCompetitiveStrategy, 'B')

  // Evidence Section (if exists)
  if (direction.evidence && direction.evidence.length > 0) {
    currentRow += 2
    currentRow = addSectionHeader(sheet, currentRow, 'Supporting Evidence')
    direction.evidence.forEach(ev => {
      sheet.getCell(`A${currentRow}`).value = `[${ev.phase}]`
      sheet.getCell(`A${currentRow}`).font = { bold: true, size: 10 }
      sheet.getCell(`B${currentRow}`).value = ev.description
      sheet.getCell(`B${currentRow}`).alignment = { wrapText: true }
      currentRow += 1
    })
  }
}

/**
 * Add a section header with styling
 */
function addSectionHeader(sheet: ExcelJS.Worksheet, row: number, title: string): number {
  sheet.mergeCells(`A${row}:D${row}`)
  const cell = sheet.getCell(`A${row}`)
  cell.value = title
  cell.font = { bold: true, size: 12, color: { argb: COLORS.section.text } }
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.section.bg }
  }
  cell.alignment = { vertical: 'middle', indent: 1 }
  cell.border = {
    bottom: { style: 'medium', color: { argb: COLORS.subHeader.bg } }
  }
  sheet.getRow(row).height = 25
  return row + 1
}

/**
 * Add two-column factor layout (for enabling/hindering factors)
 */
function addTwoColumnFactors(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  leftTitle: string,
  leftItems: string[],
  rightTitle: string,
  rightItems: string[],
  colors: { bg: string; border: string }
): number {
  let currentRow = startRow

  // Column headers
  sheet.mergeCells(`A${currentRow}:B${currentRow}`)
  sheet.mergeCells(`C${currentRow}:D${currentRow}`)

  const leftHeader = sheet.getCell(`A${currentRow}`)
  leftHeader.value = leftTitle
  leftHeader.font = { bold: true }
  leftHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.bg } }
  leftHeader.border = { left: { style: 'medium', color: { argb: colors.border } } }

  const rightHeader = sheet.getCell(`C${currentRow}`)
  rightHeader.value = rightTitle
  rightHeader.font = { bold: true }
  rightHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.bg } }
  rightHeader.border = { left: { style: 'medium', color: { argb: colors.border } } }

  currentRow += 1

  // Items
  const maxItems = Math.max(leftItems.length, rightItems.length, 1)
  for (let i = 0; i < maxItems; i++) {
    sheet.mergeCells(`A${currentRow}:B${currentRow}`)
    sheet.mergeCells(`C${currentRow}:D${currentRow}`)

    const leftCell = sheet.getCell(`A${currentRow}`)
    leftCell.value = leftItems[i] ? `  • ${leftItems[i]}` : ''
    leftCell.alignment = { wrapText: true, vertical: 'top' }
    leftCell.border = { left: { style: 'thin', color: { argb: colors.border } } }

    const rightCell = sheet.getCell(`C${currentRow}`)
    rightCell.value = rightItems[i] ? `  • ${rightItems[i]}` : ''
    rightCell.alignment = { wrapText: true, vertical: 'top' }
    rightCell.border = { left: { style: 'thin', color: { argb: colors.border } } }

    currentRow += 1
  }

  return currentRow
}

/**
 * Add a bullet list to the sheet
 */
function addBulletList(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  items: string | string[],
  column: string
): number {
  // Convert string to array if needed
  const itemsArray = Array.isArray(items)
    ? items
    : items
    ? items.split('\n').filter(s => s.trim())
    : []

  if (itemsArray.length === 0) {
    const cell = sheet.getCell(`${column}${startRow}`)
    cell.value = '  (Not specified)'
    cell.font = { italic: true, color: { argb: COLORS.grayText } }
    return startRow + 1
  }

  let currentRow = startRow
  itemsArray.forEach(item => {
    const cell = sheet.getCell(`${column}${currentRow}`)
    cell.value = `  • ${item}`
    cell.alignment = { wrapText: true }
    currentRow += 1
  })

  return currentRow
}

/**
 * Generate a valid Excel sheet name (max 31 chars, no special chars)
 */
function getSheetName(name: string, index: number): string {
  // Remove special characters and limit length
  const cleanName = name
    .replace(/[\\/*?:[\]]/g, '')
    .substring(0, 25)
    .trim()

  return `${index}. ${cleanName}`
}
