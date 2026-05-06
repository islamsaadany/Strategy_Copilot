// Dynamic imports - libraries are loaded only when export functions are called
// This saves ~90KB from the initial bundle size

interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
}

interface ExportOptions {
  projectName: string
  content: FoundationContent
  version?: number
}

// Color palette for professional design
const colors = {
  primary: '4F46E5',       // Indigo
  secondary: '10B981',     // Emerald
  accent: '6366F1',        // Violet
  dark: '1E293B',          // Slate 800
  medium: '64748B',        // Slate 500
  light: 'F1F5F9',         // Slate 100
  white: 'FFFFFF',
}

/**
 * Export Foundation content to Excel format
 */
export async function exportToExcel(options: ExportOptions): Promise<Blob> {
  // Dynamic import - only loads when function is called
  const ExcelJS = await import('exceljs')

  const { projectName, content, version } = options
  const workbook = new ExcelJS.default.Workbook()

  workbook.creator = 'Strategy Formulation Platform'
  workbook.created = new Date()

  // Create main worksheet
  const worksheet = workbook.addWorksheet('Strategic Foundation', {
    properties: { tabColor: { argb: colors.primary } },
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true },
  })

  // Set column widths
  worksheet.columns = [
    { width: 5 },   // A - margin
    { width: 25 },  // B - labels
    { width: 80 },  // C - content
    { width: 5 },   // D - margin
  ]

  let rowIndex = 1

  // Header Section
  worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
  const titleCell = worksheet.getCell(`B${rowIndex}`)
  titleCell.value = 'STRATEGIC FOUNDATION'
  titleCell.font = { name: 'Arial', size: 24, bold: true, color: { argb: colors.dark } }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  worksheet.getRow(rowIndex).height = 40
  rowIndex += 1

  // Project name
  worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
  const projectCell = worksheet.getCell(`B${rowIndex}`)
  projectCell.value = projectName
  projectCell.font = { name: 'Arial', size: 14, color: { argb: colors.medium } }
  projectCell.alignment = { horizontal: 'center', vertical: 'middle' }
  worksheet.getRow(rowIndex).height = 25
  rowIndex += 1

  // Version and date
  worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
  const dateCell = worksheet.getCell(`B${rowIndex}`)
  const versionText = version ? `Version ${version} • ` : ''
  dateCell.value = `${versionText}Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`
  dateCell.font = { name: 'Arial', size: 10, italic: true, color: { argb: colors.medium } }
  dateCell.alignment = { horizontal: 'center', vertical: 'middle' }
  worksheet.getRow(rowIndex).height = 20
  rowIndex += 2

  // Divider
  worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
  const dividerCell = worksheet.getCell(`B${rowIndex}`)
  dividerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.primary } }
  worksheet.getRow(rowIndex).height = 4
  rowIndex += 2

  // Content sections
  const sections = [
    { label: '1. WHO WE ARE', key: 'whoWeAre', description: 'Our identity, market position, and competitive landscape' },
    { label: '2. PURPOSE', key: 'purpose', description: 'Why we exist beyond profit' },
    { label: '3. WINNING ASPIRATION', key: 'winningAspiration', description: 'Our vision of victory' },
    { label: '4. NORTH STAR', key: 'northStar', description: 'Key success metrics and milestones' },
    { label: '5. CORE VALUES', key: 'coreValues', description: 'Guiding principles and behaviors' },
  ]

  for (const section of sections) {
    const value = content[section.key as keyof FoundationContent] || ''

    // Section header
    worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
    const headerCell = worksheet.getCell(`B${rowIndex}`)
    headerCell.value = section.label
    headerCell.font = { name: 'Arial', size: 12, bold: true, color: { argb: colors.primary } }
    headerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
    headerCell.alignment = { horizontal: 'left', vertical: 'middle' }
    headerCell.border = {
      top: { style: 'thin', color: { argb: colors.primary } },
      left: { style: 'thin', color: { argb: colors.primary } },
      right: { style: 'thin', color: { argb: colors.primary } },
    }
    worksheet.getRow(rowIndex).height = 30
    rowIndex += 1

    // Section description
    worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
    const descCell = worksheet.getCell(`B${rowIndex}`)
    descCell.value = section.description
    descCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: colors.medium } }
    descCell.alignment = { horizontal: 'left', vertical: 'middle' }
    descCell.border = {
      left: { style: 'thin', color: { argb: colors.primary } },
      right: { style: 'thin', color: { argb: colors.primary } },
    }
    worksheet.getRow(rowIndex).height = 18
    rowIndex += 1

    // Section content
    worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
    const contentCell = worksheet.getCell(`B${rowIndex}`)
    contentCell.value = value || '(Not yet defined)'
    contentCell.font = {
      name: 'Arial',
      size: 11,
      color: { argb: value ? colors.dark : colors.medium }
    }
    contentCell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true }
    contentCell.border = {
      left: { style: 'thin', color: { argb: colors.primary } },
      right: { style: 'thin', color: { argb: colors.primary } },
      bottom: { style: 'thin', color: { argb: colors.primary } },
    }

    // Calculate row height based on content length
    const lineCount = Math.max(3, Math.ceil(value.length / 90) + value.split('\n').length)
    worksheet.getRow(rowIndex).height = Math.min(300, lineCount * 15)
    rowIndex += 2
  }

  // Footer
  rowIndex += 1
  worksheet.mergeCells(`B${rowIndex}:C${rowIndex}`)
  const footerCell = worksheet.getCell(`B${rowIndex}`)
  footerCell.value = 'Generated by Strategy Formulation Platform'
  footerCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: colors.medium } }
  footerCell.alignment = { horizontal: 'center', vertical: 'middle' }

  // Generate blob
  const buffer = await workbook.xlsx.writeBuffer()
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

/**
 * Export Foundation content to PowerPoint format
 */
export async function exportToPowerPoint(options: ExportOptions): Promise<Blob> {
  // Dynamic import - only loads when function is called
  const PptxGenJS = await import('pptxgenjs')

  const { projectName, content, version } = options
  const pptx = new PptxGenJS.default()

  // Set presentation properties
  pptx.author = 'Strategy Formulation Platform'
  pptx.title = `${projectName} - Strategic Foundation`
  pptx.subject = 'Strategic Foundation'
  pptx.company = projectName

  // Define master slide layout
  pptx.defineSlideMaster({
    title: 'CONTENT_SLIDE',
    background: { color: 'FFFFFF' },
    objects: [
      // Top accent bar
      { rect: { x: 0, y: 0, w: '100%', h: 0.15, fill: { color: colors.primary } } },
      // Footer
      { text: { text: projectName, options: { x: 0.5, y: 5.2, w: 4, h: 0.3, fontSize: 9, color: colors.medium } } },
      { text: { text: 'Strategic Foundation', options: { x: 5, y: 5.2, w: 4.5, h: 0.3, fontSize: 9, color: colors.medium, align: 'right' } } },
    ],
  })

  // Slide 1: Title slide
  const titleSlide = pptx.addSlide()

  // Background gradient effect using shapes
  titleSlide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 0, w: '100%', h: '100%',
    fill: { color: colors.primary },
  })

  // Decorative elements
  titleSlide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 2.2, w: '100%', h: 0.02,
    fill: { color: 'FFFFFF' },
  })

  titleSlide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 3.3, w: '100%', h: 0.02,
    fill: { color: 'FFFFFF' },
  })

  // Title text
  titleSlide.addText('STRATEGIC\nFOUNDATION', {
    x: 0.5, y: 1.5, w: 9, h: 1.8,
    fontSize: 44, bold: true, color: 'FFFFFF',
    align: 'center', valign: 'middle',
    fontFace: 'Arial',
    lineSpacing: 50,
  })

  // Project name
  titleSlide.addText(projectName, {
    x: 0.5, y: 3.5, w: 9, h: 0.6,
    fontSize: 24, color: 'FFFFFF',
    align: 'center', valign: 'middle',
    fontFace: 'Arial',
  })

  // Version and date
  const versionText = version ? `Version ${version}` : ''
  const dateText = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  titleSlide.addText(`${versionText}${versionText ? ' • ' : ''}${dateText}`, {
    x: 0.5, y: 4.3, w: 9, h: 0.4,
    fontSize: 12, color: 'FFFFFF', italic: true,
    align: 'center', valign: 'middle',
    fontFace: 'Arial',
  })

  // Content slides
  const sections = [
    {
      num: '01',
      label: 'WHO WE ARE',
      key: 'whoWeAre',
      subtitle: 'Our Identity & Market Position',
      color: colors.primary
    },
    {
      num: '02',
      label: 'PURPOSE',
      key: 'purpose',
      subtitle: 'Why We Exist Beyond Profit',
      color: '7C3AED' // Purple
    },
    {
      num: '03',
      label: 'WINNING ASPIRATION',
      key: 'winningAspiration',
      subtitle: 'Our Vision of Victory',
      color: '059669' // Emerald
    },
    {
      num: '04',
      label: 'NORTH STAR',
      key: 'northStar',
      subtitle: 'Key Success Metrics',
      color: 'DC2626' // Red
    },
    {
      num: '05',
      label: 'CORE VALUES',
      key: 'coreValues',
      subtitle: 'Guiding Principles & Behaviors',
      color: 'D97706' // Amber
    },
  ]

  for (const section of sections) {
    const slide = pptx.addSlide({ masterName: 'CONTENT_SLIDE' })
    const value = content[section.key as keyof FoundationContent] || ''

    // Section number badge
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.5, y: 0.5, w: 0.7, h: 0.7,
      fill: { color: section.color },
    })

    slide.addText(section.num, {
      x: 0.5, y: 0.5, w: 0.7, h: 0.7,
      fontSize: 20, bold: true, color: 'FFFFFF',
      align: 'center', valign: 'middle',
      fontFace: 'Arial',
    })

    // Section title
    slide.addText(section.label, {
      x: 1.4, y: 0.45, w: 7.5, h: 0.5,
      fontSize: 28, bold: true, color: colors.dark,
      fontFace: 'Arial',
    })

    // Section subtitle
    slide.addText(section.subtitle, {
      x: 1.4, y: 0.9, w: 7.5, h: 0.3,
      fontSize: 12, color: colors.medium, italic: true,
      fontFace: 'Arial',
    })

    // Content area with left accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.5, y: 1.5, w: 0.08, h: 3.5,
      fill: { color: section.color },
    })

    // Content background
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.7, y: 1.5, w: 8.8, h: 3.5,
      fill: { color: colors.light },
    })

    // Content text
    if (value) {
      // Parse content for better formatting
      const formattedContent = formatContentForPPT(value, section.key)

      slide.addText(formattedContent, {
        x: 0.9, y: 1.7, w: 8.4, h: 3.1,
        fontSize: 14, color: colors.dark,
        fontFace: 'Arial',
        valign: 'top',
        paraSpaceAfter: 8,
      })
    } else {
      slide.addText('(Not yet defined)', {
        x: 0.9, y: 1.7, w: 8.4, h: 3.1,
        fontSize: 14, color: colors.medium, italic: true,
        fontFace: 'Arial',
        valign: 'middle', align: 'center',
      })
    }
  }

  // Summary slide
  const summarySlide = pptx.addSlide()

  summarySlide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 0, w: '100%', h: 0.15,
    fill: { color: colors.primary },
  })

  summarySlide.addText('FOUNDATION OVERVIEW', {
    x: 0.5, y: 0.4, w: 9, h: 0.6,
    fontSize: 28, bold: true, color: colors.dark,
    fontFace: 'Arial',
  })

  // Summary grid
  const gridItems = [
    { label: 'Who We Are', value: truncateText(content.whoWeAre, 100), color: colors.primary },
    { label: 'Purpose', value: truncateText(content.purpose, 100), color: '7C3AED' },
    { label: 'Winning Aspiration', value: truncateText(content.winningAspiration, 100), color: '059669' },
    { label: 'North Star', value: truncateText(content.northStar, 100), color: 'DC2626' },
    { label: 'Core Values', value: truncateText(content.coreValues, 100), color: 'D97706' },
  ]

  gridItems.forEach((item, index) => {
    const row = Math.floor(index / 2)
    const col = index % 2
    const x = 0.5 + col * 4.75
    const y = 1.2 + row * 1.4

    // Card background
    summarySlide.addShape(pptx.ShapeType.rect, {
      x, y, w: 4.5, h: 1.2,
      fill: { color: colors.light },
      line: { color: item.color, width: 1, dashType: 'solid' },
    })

    // Label
    summarySlide.addText(item.label, {
      x: x + 0.15, y: y + 0.1, w: 4.2, h: 0.3,
      fontSize: 10, bold: true, color: item.color,
      fontFace: 'Arial',
    })

    // Value preview
    summarySlide.addText(item.value || '(Not defined)', {
      x: x + 0.15, y: y + 0.4, w: 4.2, h: 0.7,
      fontSize: 9, color: item.value ? colors.dark : colors.medium,
      fontFace: 'Arial',
      valign: 'top',
    })
  })

  // Footer on summary
  summarySlide.addText(`${projectName} • Generated on ${dateText}`, {
    x: 0.5, y: 5.2, w: 9, h: 0.3,
    fontSize: 9, color: colors.medium,
    fontFace: 'Arial', align: 'center',
  })

  // Generate blob
  const output = await pptx.write({ outputType: 'blob' })
  return output as Blob
}

/**
 * Format content for PowerPoint with proper bullet points
 */
function formatContentForPPT(content: string, fieldType: string): Array<{ text: string; options: Record<string, unknown> }> {
  const lines = content.split('\n').filter(line => line.trim())

  if (fieldType === 'northStar' || fieldType === 'coreValues') {
    // Format as bullet points
    return lines.map(line => ({
      text: line.replace(/^[-•]\s*/, '').trim(),
      options: { bullet: { type: 'bullet' }, indentLevel: 0 },
    }))
  }

  // Regular paragraph
  return [{ text: content, options: {} }]
}

/**
 * Truncate text to specified length
 */
function truncateText(text: string, maxLength: number): string {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength).trim() + '...'
}

/**
 * Download helper - triggers file download in browser
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
