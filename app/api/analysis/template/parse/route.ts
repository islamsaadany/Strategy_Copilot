import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'

/**
 * POST /api/analysis/template/parse?type=interview|porters|destep
 *
 * Parses an uploaded Analysis template Excel file.
 * Returns structured data based on template type.
 */

interface ParsedAnswer {
  respondent: string
  answer: string
}

interface QuestionData {
  section: string
  questionNumber: string
  questionText: string
  answers: ParsedAnswer[]
  answeredCount: number
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'interview'

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 })
    }

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json(
        { success: false, error: 'Invalid file type. Please upload an Excel file (.xlsx or .xls)' },
        { status: 400 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const workbook = new ExcelJS.Workbook()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(arrayBuffer as any)

    switch (type) {
      case 'interview':
        return parseInterviewTemplate(workbook)
      case 'porters':
        return parsePortersTemplate(workbook)
      case 'destep':
        return parseDestepTemplate(workbook)
      default:
        return NextResponse.json({ success: false, error: `Unknown template type: ${type}` }, { status: 400 })
    }
  } catch (error) {
    console.error('Error parsing template:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to parse the Excel file. Please ensure it uses the correct format.' },
      { status: 500 }
    )
  }
}

// ─── Parse Interview Template ─────────────────────────────────────────────

function parseInterviewTemplate(workbook: ExcelJS.Workbook) {
  const interviewSheet = workbook.getWorksheet('Analysis Interview')
  if (!interviewSheet) {
    return NextResponse.json(
      { success: false, error: 'Could not find "Analysis Interview" worksheet. Please use the template provided.' },
      { status: 400 }
    )
  }

  // Get respondent headers from row 1 (columns D onwards = col 4+)
  const headerRow = interviewSheet.getRow(1)
  const respondents: string[] = []
  for (let col = 4; col <= interviewSheet.columnCount; col++) {
    const val = headerRow.getCell(col).text?.trim()
    if (val) respondents.push(val)
    else break // Stop at first empty header
  }

  if (respondents.length === 0) {
    return NextResponse.json(
      { success: false, error: 'No respondent columns found. Fill in the Interviewees sheet first.' },
      { status: 400 }
    )
  }

  // Parse question rows
  const questions: QuestionData[] = []
  let totalAnswers = 0
  let totalCells = 0

  // Categorization for output
  const foundationAnswers: QuestionData[] = []
  const swotAnswers: QuestionData[] = []
  const departmentAnswers: QuestionData[] = []

  for (let rowNum = 2; rowNum <= interviewSheet.rowCount; rowNum++) {
    const row = interviewSheet.getRow(rowNum)
    const section = row.getCell(1).text?.trim() || ''
    const qNum = row.getCell(2).text?.trim() || ''
    const qText = row.getCell(3).text?.trim() || ''

    if (!qText) continue

    const answers: ParsedAnswer[] = []
    let answeredCount = 0

    for (let col = 4; col < 4 + respondents.length; col++) {
      const answer = row.getCell(col).text?.trim() || ''
      const respondentIndex = col - 4
      answers.push({
        respondent: respondents[respondentIndex] || `Respondent ${respondentIndex + 1}`,
        answer,
      })
      if (answer) {
        answeredCount++
        totalAnswers++
      }
      totalCells++
    }

    const qData: QuestionData = { section, questionNumber: qNum, questionText: qText, answers, answeredCount }
    questions.push(qData)

    // Categorize
    if (section === 'Intro' || section === 'S&V') {
      foundationAnswers.push(qData)
    } else if (section === 'Corporate') {
      swotAnswers.push(qData)
    } else if (section === 'Own Dept' || section === 'Other Depts') {
      departmentAnswers.push(qData)
    }
  }

  // Parse Interviewees sheet
  const intervieweesSheet = workbook.getWorksheet('Interviewees')
  const interviewees: { name: string; department: string; title: string }[] = []
  if (intervieweesSheet) {
    for (let rowNum = 2; rowNum <= intervieweesSheet.rowCount; rowNum++) {
      const row = intervieweesSheet.getRow(rowNum)
      const name = row.getCell(2).text?.trim() || ''
      if (!name) continue
      interviewees.push({
        name,
        department: row.getCell(3).text?.trim() || '',
        title: row.getCell(4).text?.trim() || '',
      })
    }
  }

  const fillRate = totalCells > 0 ? Math.round((totalAnswers / totalCells) * 100) : 0

  return NextResponse.json({
    success: true,
    data: {
      type: 'interview',
      respondents,
      interviewees,
      questions,
      foundationAnswers,
      swotAnswers,
      departmentAnswers,
      stats: {
        totalQuestions: questions.length,
        totalRespondents: respondents.length,
        totalInterviewees: interviewees.length,
        totalAnswers,
        fillRate,
        foundationCoverage: foundationAnswers.filter(q => q.answeredCount > 0).length,
        swotCoverage: swotAnswers.filter(q => q.answeredCount > 0).length,
        departmentCoverage: departmentAnswers.filter(q => q.answeredCount > 0).length,
      },
    },
  })
}

// ─── Parse Porter's Template ──────────────────────────────────────────────

function parsePortersTemplate(workbook: ExcelJS.Workbook) {
  const sheet = workbook.getWorksheet("Porter's 5 Forces")
  if (!sheet) {
    return NextResponse.json(
      { success: false, error: 'Could not find "Porter\'s 5 Forces" worksheet.' },
      { status: 400 }
    )
  }

  const headerRow = sheet.getRow(1)
  const sources: string[] = []
  for (let col = 4; col <= sheet.columnCount; col++) {
    const val = headerRow.getCell(col).text?.trim()
    if (val) sources.push(val)
    else break
  }

  const forces: { force: string; question: string; answers: ParsedAnswer[]; answeredCount: number }[] = []
  let totalAnswers = 0

  for (let rowNum = 2; rowNum <= Math.min(sheet.rowCount, 6); rowNum++) {
    const row = sheet.getRow(rowNum)
    const force = row.getCell(2).text?.trim() || ''
    const question = row.getCell(3).text?.trim() || ''
    if (!force) continue

    const answers: ParsedAnswer[] = []
    let answeredCount = 0
    for (let col = 4; col < 4 + Math.max(sources.length, 1); col++) {
      const answer = row.getCell(col).text?.trim() || ''
      const srcIdx = col - 4
      answers.push({ respondent: sources[srcIdx] || `Source ${srcIdx + 1}`, answer })
      if (answer) { answeredCount++; totalAnswers++ }
    }

    forces.push({ force, question, answers, answeredCount })
  }

  return NextResponse.json({
    success: true,
    data: {
      type: 'porters',
      sources,
      forces,
      stats: {
        totalForces: forces.length,
        coveredForces: forces.filter(f => f.answeredCount > 0).length,
        totalSources: sources.length,
        totalAnswers,
      },
    },
  })
}

// ─── Parse DESTEP Template ────────────────────────────────────────────────

function parseDestepTemplate(workbook: ExcelJS.Workbook) {
  const sheet = workbook.getWorksheet('DESTEP Analysis')
  if (!sheet) {
    return NextResponse.json(
      { success: false, error: 'Could not find "DESTEP Analysis" worksheet.' },
      { status: 400 }
    )
  }

  const headerRow = sheet.getRow(1)
  const sources: string[] = []
  for (let col = 4; col <= sheet.columnCount; col++) {
    const val = headerRow.getCell(col).text?.trim()
    if (val) sources.push(val)
    else break
  }

  const dimensions: { dimension: string; question: string; answers: ParsedAnswer[]; answeredCount: number }[] = []
  let totalAnswers = 0

  for (let rowNum = 2; rowNum <= Math.min(sheet.rowCount, 7); rowNum++) {
    const row = sheet.getRow(rowNum)
    const dimension = row.getCell(2).text?.trim() || ''
    const question = row.getCell(3).text?.trim() || ''
    if (!dimension) continue

    const answers: ParsedAnswer[] = []
    let answeredCount = 0
    for (let col = 4; col < 4 + Math.max(sources.length, 1); col++) {
      const answer = row.getCell(col).text?.trim() || ''
      const srcIdx = col - 4
      answers.push({ respondent: sources[srcIdx] || `Source ${srcIdx + 1}`, answer })
      if (answer) { answeredCount++; totalAnswers++ }
    }

    dimensions.push({ dimension, question, answers, answeredCount })
  }

  return NextResponse.json({
    success: true,
    data: {
      type: 'destep',
      sources,
      dimensions,
      stats: {
        totalDimensions: dimensions.length,
        coveredDimensions: dimensions.filter(d => d.answeredCount > 0).length,
        totalSources: sources.length,
        totalAnswers,
      },
    },
  })
}
