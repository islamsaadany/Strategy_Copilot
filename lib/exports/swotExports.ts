// Dynamic imports - libraries are loaded only when export functions are called
import type pptxgen from 'pptxgenjs'

interface SwotItem {
  title: string
  description: string
  evidence?: string
}

interface SwotData {
  version: number
  createdAt: string | Date
  strengths: SwotItem[]
  weaknesses: SwotItem[]
  opportunities: SwotItem[]
  threats: SwotItem[]
}

// Color definitions for SWOT categories
const SWOT_COLORS = {
  strengths: { bg: 'FF22C55E', text: 'FFFFFFFF', light: 'FFDCFCE7' },    // Green
  weaknesses: { bg: 'FFEF4444', text: 'FFFFFFFF', light: 'FFFEE2E2' },   // Red
  opportunities: { bg: 'FF3B82F6', text: 'FFFFFFFF', light: 'FFDBEAFE' }, // Blue
  threats: { bg: 'FFF97316', text: 'FFFFFFFF', light: 'FFFFEDD5' },      // Orange
}

/**
 * Export SWOT analysis to Excel with professional styling
 */
export async function exportSwotToExcel(swot: SwotData, projectName?: string): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.default.Workbook()
  workbook.creator = 'Strategy Formulation Tool'
  workbook.created = new Date()

  // Create Summary Sheet
  const summarySheet = workbook.addWorksheet('Summary', {
    properties: { tabColor: { argb: 'FF6366F1' } }
  })

  // Summary header
  summarySheet.mergeCells('A1:D1')
  const titleCell = summarySheet.getCell('A1')
  titleCell.value = projectName ? `SWOT Analysis - ${projectName}` : 'SWOT Analysis'
  titleCell.font = { bold: true, size: 18, color: { argb: 'FF1F2937' } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  summarySheet.getRow(1).height = 30

  // Metadata
  summarySheet.getCell('A3').value = 'Generated:'
  summarySheet.getCell('B3').value = new Date(swot.createdAt).toLocaleDateString()
  summarySheet.getCell('A4').value = 'Version:'
  summarySheet.getCell('B4').value = swot.version
  summarySheet.getCell('A3').font = { bold: true }
  summarySheet.getCell('A4').font = { bold: true }

  // Summary table
  summarySheet.getCell('A6').value = 'Category'
  summarySheet.getCell('B6').value = 'Count'
  summarySheet.getCell('C6').value = 'Key Items'
  const summaryHeaderRow = summarySheet.getRow(6)
  summaryHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  summaryHeaderRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4B5563' }
  }

  const categories = [
    { name: 'Strengths', items: swot.strengths, color: SWOT_COLORS.strengths },
    { name: 'Weaknesses', items: swot.weaknesses, color: SWOT_COLORS.weaknesses },
    { name: 'Opportunities', items: swot.opportunities, color: SWOT_COLORS.opportunities },
    { name: 'Threats', items: swot.threats, color: SWOT_COLORS.threats },
  ]

  categories.forEach((cat, index) => {
    const row = summarySheet.getRow(7 + index)
    row.getCell(1).value = cat.name
    row.getCell(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: cat.color.bg }
    }
    row.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    row.getCell(2).value = cat.items.length
    row.getCell(2).alignment = { horizontal: 'center' }
    row.getCell(3).value = cat.items.slice(0, 3).map(i => i.title).join(', ')
  })

  // Set column widths for summary
  summarySheet.getColumn(1).width = 15
  summarySheet.getColumn(2).width = 10
  summarySheet.getColumn(3).width = 60

  // Add borders to summary table
  for (let row = 6; row <= 10; row++) {
    for (let col = 1; col <= 3; col++) {
      const cell = summarySheet.getCell(row, col)
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      }
    }
  }

  // Create Combined Sheet
  const combinedSheet = workbook.addWorksheet('All SWOT Items')

  // Combined header
  combinedSheet.columns = [
    { header: 'Category', key: 'category', width: 15 },
    { header: 'Title', key: 'title', width: 30 },
    { header: 'Description', key: 'description', width: 50 },
    { header: 'Evidence', key: 'evidence', width: 40 },
  ]

  const combinedHeaderRow = combinedSheet.getRow(1)
  combinedHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  combinedHeaderRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4B5563' }
  }
  combinedHeaderRow.height = 25

  // Add all items with category coloring
  let rowIndex = 2
  categories.forEach(cat => {
    cat.items.forEach(item => {
      const row = combinedSheet.getRow(rowIndex)
      row.getCell(1).value = cat.name
      row.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: cat.color.light }
      }
      row.getCell(1).font = { bold: true }
      row.getCell(2).value = item.title
      row.getCell(3).value = item.description
      row.getCell(4).value = item.evidence || ''

      // Add borders
      for (let col = 1; col <= 4; col++) {
        row.getCell(col).border = {
          top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        }
        row.getCell(col).alignment = { wrapText: true, vertical: 'top' }
      }
      rowIndex++
    })
  })

  // Create individual category sheets
  categories.forEach(cat => {
    const sheet = workbook.addWorksheet(cat.name, {
      properties: { tabColor: { argb: cat.color.bg } }
    })

    // Category title
    sheet.mergeCells('A1:D1')
    const catTitle = sheet.getCell('A1')
    catTitle.value = cat.name
    catTitle.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } }
    catTitle.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: cat.color.bg }
    }
    catTitle.alignment = { horizontal: 'center', vertical: 'middle' }
    sheet.getRow(1).height = 30

    // Headers
    sheet.getRow(3).values = ['#', 'Title', 'Description', 'Evidence']
    const headerRow = sheet.getRow(3)
    headerRow.font = { bold: true }
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: cat.color.light }
    }

    // Column widths
    sheet.getColumn(1).width = 5
    sheet.getColumn(2).width = 30
    sheet.getColumn(3).width = 50
    sheet.getColumn(4).width = 40

    // Add items
    cat.items.forEach((item, index) => {
      const row = sheet.getRow(4 + index)
      row.getCell(1).value = index + 1
      row.getCell(1).alignment = { horizontal: 'center' }
      row.getCell(2).value = item.title
      row.getCell(2).font = { bold: true }
      row.getCell(3).value = item.description
      row.getCell(4).value = item.evidence || ''

      // Add borders and wrap text
      for (let col = 1; col <= 4; col++) {
        row.getCell(col).border = {
          top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        }
        row.getCell(col).alignment = { wrapText: true, vertical: 'top' }
      }
    })
  })

  // Generate and download
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const fileName = `SWOT_Analysis_v${swot.version}_${new Date().toISOString().split('T')[0]}.xlsx`

  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Export SWOT analysis to PowerPoint
 */
export async function exportSwotToPowerPoint(swot: SwotData, projectName?: string): Promise<void> {
  const pptxgen = await import('pptxgenjs')
  const pptx = new pptxgen.default()

  pptx.author = 'Strategy Formulation Tool'
  pptx.title = projectName ? `SWOT Analysis - ${projectName}` : 'SWOT Analysis'
  pptx.subject = 'Strategic Analysis'
  pptx.company = 'Forefront Consulting'

  // Color definitions (hex without #)
  const colors = {
    strengths: '22C55E',
    weaknesses: 'EF4444',
    opportunities: '3B82F6',
    threats: 'F97316',
    dark: '1F2937',
    gray: '6B7280',
    lightGray: 'F3F4F6',
  }

  // Slide 1: Title Slide
  const titleSlide = pptx.addSlide()
  titleSlide.addText(projectName ? `SWOT Analysis\n${projectName}` : 'SWOT Analysis', {
    x: 0.5,
    y: 2,
    w: 9,
    h: 2,
    fontSize: 44,
    bold: true,
    color: colors.dark,
    align: 'center',
    valign: 'middle',
  })
  titleSlide.addText(`Version ${swot.version} | ${new Date(swot.createdAt).toLocaleDateString()}`, {
    x: 0.5,
    y: 4.5,
    w: 9,
    h: 0.5,
    fontSize: 16,
    color: colors.gray,
    align: 'center',
  })

  // Slide 2: SWOT Overview (2x2 Matrix)
  const overviewSlide = pptx.addSlide()
  overviewSlide.addText('SWOT Overview', {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.6,
    fontSize: 28,
    bold: true,
    color: colors.dark,
  })

  // Create 2x2 matrix
  const boxWidth = 4.3
  const boxHeight = 2.3
  const startX = 0.5
  const startY = 1.1
  const gap = 0.2

  const quadrants = [
    { name: 'Strengths', items: swot.strengths, color: colors.strengths, x: startX, y: startY },
    { name: 'Weaknesses', items: swot.weaknesses, color: colors.weaknesses, x: startX + boxWidth + gap, y: startY },
    { name: 'Opportunities', items: swot.opportunities, color: colors.opportunities, x: startX, y: startY + boxHeight + gap },
    { name: 'Threats', items: swot.threats, color: colors.threats, x: startX + boxWidth + gap, y: startY + boxHeight + gap },
  ]

  quadrants.forEach(q => {
    // Box background
    overviewSlide.addShape('rect', {
      x: q.x,
      y: q.y,
      w: boxWidth,
      h: boxHeight,
      fill: { color: q.color, transparency: 90 },
      line: { color: q.color, width: 2 },
    })

    // Category header
    overviewSlide.addText(q.name, {
      x: q.x,
      y: q.y,
      w: boxWidth,
      h: 0.4,
      fontSize: 14,
      bold: true,
      color: 'FFFFFF',
      fill: { color: q.color },
      align: 'center',
      valign: 'middle',
    })

    // Items (show first 4)
    const itemsText = q.items.slice(0, 4).map((item, i) => `${i + 1}. ${item.title}`).join('\n')
    const moreText = q.items.length > 4 ? `\n... +${q.items.length - 4} more` : ''

    overviewSlide.addText(itemsText + moreText, {
      x: q.x + 0.1,
      y: q.y + 0.5,
      w: boxWidth - 0.2,
      h: boxHeight - 0.6,
      fontSize: 11,
      color: colors.dark,
      valign: 'top',
    })
  })

  // Slides 3-6: Detailed category slides
  const categorySlides = [
    { name: 'Strengths', items: swot.strengths, color: colors.strengths, subtitle: 'Internal Positive Factors' },
    { name: 'Weaknesses', items: swot.weaknesses, color: colors.weaknesses, subtitle: 'Internal Negative Factors' },
    { name: 'Opportunities', items: swot.opportunities, color: colors.opportunities, subtitle: 'External Positive Factors' },
    { name: 'Threats', items: swot.threats, color: colors.threats, subtitle: 'External Negative Factors' },
  ]

  categorySlides.forEach(cat => {
    const slide = pptx.addSlide()

    // Header bar
    slide.addShape('rect', {
      x: 0,
      y: 0,
      w: 10,
      h: 1,
      fill: { color: cat.color },
    })

    slide.addText(cat.name, {
      x: 0.5,
      y: 0.15,
      w: 9,
      h: 0.4,
      fontSize: 28,
      bold: true,
      color: 'FFFFFF',
    })

    slide.addText(cat.subtitle, {
      x: 0.5,
      y: 0.55,
      w: 9,
      h: 0.3,
      fontSize: 14,
      color: 'FFFFFF',
      italic: true,
    })

    // Items table
    if (cat.items.length > 0) {
      const tableData: pptxgen.TableRow[] = [
        [
          { text: '#', options: { bold: true, fill: { color: cat.color }, color: 'FFFFFF', align: 'center' } },
          { text: 'Item', options: { bold: true, fill: { color: cat.color }, color: 'FFFFFF' } },
          { text: 'Description', options: { bold: true, fill: { color: cat.color }, color: 'FFFFFF' } },
        ]
      ]

      cat.items.forEach((item, index) => {
        tableData.push([
          { text: String(index + 1), options: { align: 'center' } },
          { text: item.title, options: { bold: true } },
          { text: item.description },
        ])
      })

      slide.addTable(tableData, {
        x: 0.5,
        y: 1.2,
        w: 9,
        colW: [0.5, 2.5, 6],
        border: { type: 'solid', color: 'E5E7EB', pt: 1 },
        fontFace: 'Arial',
        fontSize: 10,
        valign: 'top',
        margin: [5, 5, 5, 5],
      })
    } else {
      slide.addText('No items in this category', {
        x: 0.5,
        y: 2.5,
        w: 9,
        h: 0.5,
        fontSize: 14,
        color: colors.gray,
        italic: true,
        align: 'center',
      })
    }
  })

  // Generate and download
  const fileName = `SWOT_Analysis_v${swot.version}_${new Date().toISOString().split('T')[0]}.pptx`
  await pptx.writeFile({ fileName })
}
