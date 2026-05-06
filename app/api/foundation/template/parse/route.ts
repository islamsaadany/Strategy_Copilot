import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'

/**
 * POST /api/foundation/template/parse
 *
 * Parses an uploaded Foundation Interview Template Excel file.
 * Expected structure: 5 rows (components) × 20+ columns (interview answers)
 *
 * Returns:
 * - componentAnswers: Map of component -> array of {interviewTitle, answer} pairs
 * - interviewTitles: Array of column headers (interviewee titles)
 * - stats: Total components, filled answers, fill rate
 */

interface InterviewAnswer {
  interviewTitle: string
  answer: string
}

interface ComponentData {
  component: string
  answers: InterviewAnswer[]
  answeredCount: number
  totalInterviewees: number
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      )
    }

    // Check file type
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json(
        { success: false, error: 'Invalid file type. Please upload an Excel file (.xlsx or .xls)' },
        { status: 400 }
      )
    }

    // Read the file as ArrayBuffer and parse with ExcelJS
    const arrayBuffer = await file.arrayBuffer()

    // Parse the Excel file - ExcelJS supports ArrayBuffer
    const workbook = new ExcelJS.Workbook()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(arrayBuffer as any)

    // Get the Foundation worksheet
    const worksheet = workbook.getWorksheet('Foundation')
    if (!worksheet) {
      return NextResponse.json(
        { success: false, error: 'Could not find "Foundation" worksheet. Please use the template provided.' },
        { status: 400 }
      )
    }

    // Expected components in order
    const expectedComponents = [
      'Who We Are',
      'Purpose',
      'Winning Aspiration',
      'North Star',
      'Core Values',
    ]

    // Get interview titles from header row (columns 3 onwards)
    const headerRow = worksheet.getRow(1)
    const interviewTitles: string[] = []

    // Start from column 3 (after # and Component)
    for (let col = 3; col <= worksheet.columnCount; col++) {
      const cellValue = headerRow.getCell(col).text?.trim()
      if (cellValue) {
        interviewTitles.push(cellValue)
      }
    }

    if (interviewTitles.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No interview columns found. Please use the template provided.' },
        { status: 400 }
      )
    }

    // Parse component rows (rows 2-6)
    const componentData: ComponentData[] = []
    let totalAnswers = 0
    let totalCells = 0

    for (let rowNum = 2; rowNum <= Math.min(worksheet.rowCount, 6); rowNum++) {
      const row = worksheet.getRow(rowNum)
      const componentName = row.getCell(2).text?.trim() || ''

      // Validate component name
      if (!componentName) continue
      if (!expectedComponents.includes(componentName)) {
        console.warn(`Unexpected component name: ${componentName}`)
      }

      const answers: InterviewAnswer[] = []
      let answeredCount = 0

      // Read interview answers (columns 3 onwards)
      for (let col = 3; col < 3 + interviewTitles.length; col++) {
        const answer = row.getCell(col).text?.trim() || ''
        const titleIndex = col - 3

        answers.push({
          interviewTitle: interviewTitles[titleIndex] || `Interview ${titleIndex + 1}`,
          answer,
        })

        if (answer) {
          answeredCount++
          totalAnswers++
        }
        totalCells++
      }

      componentData.push({
        component: componentName,
        answers,
        answeredCount,
        totalInterviewees: interviewTitles.length,
      })
    }

    // Validate we got components
    if (componentData.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No components found in the file. Please use the template provided.' },
        { status: 400 }
      )
    }

    // Calculate overall stats
    const fillRate = totalCells > 0 ? Math.round((totalAnswers / totalCells) * 100) : 0

    // Create component summary for UI
    const componentSummary = componentData.map(cd => ({
      component: cd.component,
      answeredCount: cd.answeredCount,
      totalInterviewees: cd.totalInterviewees,
      fillRate: cd.totalInterviewees > 0 ? Math.round((cd.answeredCount / cd.totalInterviewees) * 100) : 0,
    }))

    // Group answers by component for easy access
    const groupedAnswers: Record<string, InterviewAnswer[]> = {}
    for (const cd of componentData) {
      // Filter out empty answers for the grouped view
      groupedAnswers[cd.component] = cd.answers.filter(a => a.answer.trim() !== '')
    }

    return NextResponse.json({
      success: true,
      data: {
        componentData,
        groupedAnswers,
        interviewTitles,
        componentSummary,
        stats: {
          totalComponents: componentData.length,
          totalInterviewees: interviewTitles.length,
          totalAnswers,
          fillRate,
        },
      },
    })
  } catch (error) {
    console.error('Error parsing Foundation template:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to parse the Excel file. Please ensure it uses the correct format.' },
      { status: 500 }
    )
  }
}
