import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import ExcelJS from 'exceljs'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params

  try {
    // Fetch project with all related data
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        foundationDraftVersions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        generalSwotIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        departmentSwotIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        corporateStrategyIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        competitiveStrategyIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        directionalStrategyIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        coreCapabilitiesIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        tacticalPlansIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        corporateObjectivesIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        functionalObjectivesIterations: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        projectSettings: true,
      },
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Create workbook
    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'Strategy Formulation'
    workbook.created = new Date()

    // Style constants
    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2C69' } },
      alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
      border: {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      },
    }

    const cellStyle: Partial<ExcelJS.Style> = {
      alignment: { vertical: 'top', horizontal: 'left', wrapText: true },
      border: {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      },
    }

    const subHeaderStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF334155' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } },
      alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
      border: {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      },
    }

    // ============================================
    // Sheet 1: Overview
    // ============================================
    const overviewSheet = workbook.addWorksheet('Overview')
    overviewSheet.columns = [
      { key: 'field', width: 25 },
      { key: 'value', width: 80 },
    ]

    overviewSheet.addRow(['Field', 'Value']).eachCell(cell => { Object.assign(cell, headerStyle) })
    overviewSheet.addRow(['Project Name', project.name]).eachCell(cell => { Object.assign(cell, cellStyle) })
    overviewSheet.addRow(['Description', project.description || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
    overviewSheet.addRow(['Status', project.status]).eachCell(cell => { Object.assign(cell, cellStyle) })
    overviewSheet.addRow(['Created', project.createdAt.toLocaleDateString()]).eachCell(cell => { Object.assign(cell, cellStyle) })
    overviewSheet.addRow(['Last Updated', project.updatedAt.toLocaleDateString()]).eachCell(cell => { Object.assign(cell, cellStyle) })

    // ============================================
    // Sheet 2: Strategic Foundation
    // ============================================
    const foundationSheet = workbook.addWorksheet('Foundation')
    foundationSheet.columns = [
      { key: 'component', width: 25 },
      { key: 'content', width: 100 },
    ]

    foundationSheet.addRow(['Component', 'Content']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const foundation = project.foundationDraftVersions[0]
    if (foundation) {
      foundationSheet.addRow(['Who We Are', foundation.whoWeAre || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      foundationSheet.addRow(['Purpose', foundation.purpose || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      foundationSheet.addRow(['Winning Aspiration', foundation.winningAspiration || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      foundationSheet.addRow(['North Star', foundation.northStar || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      foundationSheet.addRow(['Core Values', foundation.coreValues || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
    } else {
      foundationSheet.addRow(['—', 'No foundation data available']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 3: SWOT Analysis
    // ============================================
    const swotSheet = workbook.addWorksheet('SWOT Analysis')
    swotSheet.columns = [
      { key: 'category', width: 20 },
      { key: 'item', width: 100 },
    ]

    swotSheet.addRow(['Category', 'Item']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const generalSwot = project.generalSwotIterations[0]
    if (generalSwot) {
      type SwotItem = { item?: string; title?: string; description?: string }

      // Strengths
      swotSheet.addRow(['STRENGTHS', '']).eachCell(cell => { Object.assign(cell, subHeaderStyle) })
      const strengths = generalSwot.strengths as SwotItem[] | null
      if (strengths?.length) {
        strengths.forEach(s => {
          swotSheet.addRow(['', s.item || s.title || s.description || '']).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }

      // Weaknesses
      swotSheet.addRow(['WEAKNESSES', '']).eachCell(cell => { Object.assign(cell, subHeaderStyle) })
      const weaknesses = generalSwot.weaknesses as SwotItem[] | null
      if (weaknesses?.length) {
        weaknesses.forEach(w => {
          swotSheet.addRow(['', w.item || w.title || w.description || '']).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }

      // Opportunities
      swotSheet.addRow(['OPPORTUNITIES', '']).eachCell(cell => { Object.assign(cell, subHeaderStyle) })
      const opportunities = generalSwot.opportunities as SwotItem[] | null
      if (opportunities?.length) {
        opportunities.forEach(o => {
          swotSheet.addRow(['', o.item || o.title || o.description || '']).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }

      // Threats
      swotSheet.addRow(['THREATS', '']).eachCell(cell => { Object.assign(cell, subHeaderStyle) })
      const threats = generalSwot.threats as SwotItem[] | null
      if (threats?.length) {
        threats.forEach(t => {
          swotSheet.addRow(['', t.item || t.title || t.description || '']).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }
    } else {
      swotSheet.addRow(['—', 'No SWOT data available']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 4: Department SWOT
    // ============================================
    const deptSwotSheet = workbook.addWorksheet('Department SWOT')
    deptSwotSheet.columns = [
      { key: 'department', width: 25 },
      { key: 'category', width: 15 },
      { key: 'item', width: 80 },
    ]

    deptSwotSheet.addRow(['Department', 'Category', 'Item']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const deptSwot = project.departmentSwotIterations[0]
    if (deptSwot?.departmentSwot) {
      type DeptSwotData = Record<string, { departmentName?: string; strengths?: { item?: string }[]; weaknesses?: { item?: string }[] }>
      const deptData = deptSwot.departmentSwot as DeptSwotData

      Object.entries(deptData).forEach(([, dept]) => {
        if (dept.departmentName) {
          deptSwotSheet.addRow([dept.departmentName, '', '']).eachCell(cell => { Object.assign(cell, subHeaderStyle) })

          if (dept.strengths?.length) {
            dept.strengths.forEach(s => {
              deptSwotSheet.addRow(['', 'Strength', s.item || '']).eachCell(cell => { Object.assign(cell, cellStyle) })
            })
          }
          if (dept.weaknesses?.length) {
            dept.weaknesses.forEach(w => {
              deptSwotSheet.addRow(['', 'Weakness', w.item || '']).eachCell(cell => { Object.assign(cell, cellStyle) })
            })
          }
        }
      })
    } else {
      deptSwotSheet.addRow(['—', '—', 'No department SWOT data available']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 5: Corporate Strategy
    // ============================================
    const corpStratSheet = workbook.addWorksheet('Corporate Strategy')
    corpStratSheet.columns = [
      { key: 'component', width: 25 },
      { key: 'content', width: 100 },
    ]

    corpStratSheet.addRow(['Component', 'Content']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const corpStrat = project.corporateStrategyIterations[0]
    if (corpStrat) {
      corpStratSheet.addRow(['Selected Zone', corpStrat.selectedZone || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      corpStratSheet.addRow(['Selected Variation', corpStrat.selectedVariation || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      corpStratSheet.addRow(['Strategic Mindset', corpStrat.strategicMindset || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      corpStratSheet.addRow(['Recommended Actions', corpStrat.recommendedActions || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      corpStratSheet.addRow(['Final Briefing', corpStrat.finalBriefing || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      corpStratSheet.addRow(['IFE Score', corpStrat.ifeScore?.toString() || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      corpStratSheet.addRow(['EFE Score', corpStrat.efeScore?.toString() || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
    } else {
      corpStratSheet.addRow(['—', 'No corporate strategy data available']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 6: Competitive Strategy
    // ============================================
    const compStratSheet = workbook.addWorksheet('Competitive Strategy')
    compStratSheet.columns = [
      { key: 'component', width: 25 },
      { key: 'content', width: 100 },
    ]

    compStratSheet.addRow(['Component', 'Content']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const compStrat = project.competitiveStrategyIterations[0]
    if (compStrat) {
      compStratSheet.addRow(['Discipline', compStrat.disciplineTitle || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      compStratSheet.addRow(['Reasoning', compStrat.disciplineReasoning || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      compStratSheet.addRow(['Alignment Message', compStrat.alignmentMessage || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
      compStratSheet.addRow(['Aligned', compStrat.isAligned ? 'Yes' : 'No']).eachCell(cell => { Object.assign(cell, cellStyle) })
    } else {
      compStratSheet.addRow(['—', 'No competitive strategy data available']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 7: Strategic Directions
    // ============================================
    const directionsSheet = workbook.addWorksheet('Strategic Directions')
    directionsSheet.columns = [
      { key: 'num', width: 5 },
      { key: 'name', width: 40 },
      { key: 'description', width: 60 },
      { key: 'category', width: 20 },
    ]

    directionsSheet.addRow(['#', 'Name', 'Description', 'Category']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const dirStrat = project.directionalStrategyIterations[0]
    if (dirStrat?.directions) {
      type Direction = { name?: string; description?: string; category?: string }
      const directions = dirStrat.directions as Direction[]

      if (directions?.length) {
        directions.forEach((dir, index) => {
          directionsSheet.addRow([index + 1, dir.name || '', dir.description || '', dir.category || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }
    } else {
      directionsSheet.addRow(['—', 'No strategic directions data available', '', '']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 8: Capabilities
    // ============================================
    const capSheet = workbook.addWorksheet('Capabilities')
    capSheet.columns = [
      { key: 'num', width: 5 },
      { key: 'name', width: 40 },
      { key: 'description', width: 60 },
      { key: 'owner', width: 20 },
    ]

    capSheet.addRow(['#', 'Name', 'Description', 'Owner']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const caps = project.coreCapabilitiesIterations[0]
    if (caps?.capabilities) {
      type Capability = { name?: string; description?: string; responsibleFunction?: string }
      const capabilities = caps.capabilities as Capability[]

      if (capabilities?.length) {
        capabilities.forEach((cap, index) => {
          capSheet.addRow([index + 1, cap.name || '', cap.description || '', cap.responsibleFunction || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }
    } else {
      capSheet.addRow(['—', 'No capabilities data available', '', '']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 9: Corporate Objectives
    // ============================================
    const objSheet = workbook.addWorksheet('Corporate Objectives')
    objSheet.columns = [
      { key: 'num', width: 5 },
      { key: 'objective', width: 50 },
      { key: 'measures', width: 50 },
      { key: 'target', width: 30 },
    ]

    objSheet.addRow(['#', 'Objective', 'Measures', 'Target']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const corpObj = project.corporateObjectivesIterations[0]
    if (corpObj?.objectives) {
      type Objective = { objective?: string; name?: string; measures?: string[]; measure?: string; target?: string }
      const objectives = corpObj.objectives as Objective[]

      if (objectives?.length) {
        objectives.forEach((obj, index) => {
          objSheet.addRow([
            index + 1,
            obj.objective || obj.name || '',
            Array.isArray(obj.measures) ? obj.measures.join('; ') : (obj.measure || '—'),
            obj.target || '—',
          ]).eachCell(cell => { Object.assign(cell, cellStyle) })
        })
      }
    } else {
      objSheet.addRow(['—', 'No corporate objectives data available', '', '']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // ============================================
    // Sheet 10: Tactical Plans
    // ============================================
    const plansSheet = workbook.addWorksheet('Tactical Plans')
    plansSheet.columns = [
      { key: 'direction', width: 30 },
      { key: 'initiative', width: 40 },
      { key: 'action', width: 50 },
      { key: 'owner', width: 20 },
    ]

    plansSheet.addRow(['Strategic Direction', 'Initiative', 'Action', 'Owner']).eachCell(cell => { Object.assign(cell, headerStyle) })

    const plans = project.tacticalPlansIterations[0]
    if (plans?.plans) {
      type Action = { action?: string; name?: string; owner?: string }
      type Initiative = { name?: string; actions?: Action[] }
      type Plan = { direction?: string; initiatives?: Initiative[] }
      const plansData = plans.plans as Plan[]

      if (plansData?.length) {
        plansData.forEach(plan => {
          plansSheet.addRow([plan.direction || '—', '', '', '']).eachCell(cell => { Object.assign(cell, subHeaderStyle) })

          plan.initiatives?.forEach(initiative => {
            initiative.actions?.forEach(action => {
              plansSheet.addRow(['', initiative.name || '', action.action || action.name || '', action.owner || '—']).eachCell(cell => { Object.assign(cell, cellStyle) })
            })
          })
        })
      }
    } else {
      plansSheet.addRow(['—', 'No tactical plans data available', '', '']).eachCell(cell => { Object.assign(cell, cellStyle) })
    }

    // Set row heights for better readability
    workbook.eachSheet(sheet => {
      sheet.eachRow(row => {
        row.height = 20
      })
      // Set first row (header) height
      const headerRow = sheet.getRow(1)
      if (headerRow) {
        headerRow.height = 25
      }
    })

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer()

    // Return as downloadable file
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${project.name.replace(/[^a-zA-Z0-9]/g, '_')}_strategy_export.xlsx"`,
      },
    })
  } catch (error) {
    console.error('Excel export error:', error)
    return NextResponse.json({ error: 'Failed to export project' }, { status: 500 })
  }
}
