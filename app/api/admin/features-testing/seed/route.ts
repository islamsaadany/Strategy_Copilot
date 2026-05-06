import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

// POST /api/admin/features-testing/seed
// One-time endpoint to seed the testing data (can be removed after use)
export async function POST() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is super user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (user?.role !== 'SUPER_USER') {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const testingData = [
      {
        id: 'feedback-system',
        tested: true,
        status: 'Working',
        notes: ''
      },
      {
        id: 'rich-text-editor',
        tested: true,
        status: 'Bug Found',
        notes: 'the rich text usability is not working. the editing icons are there but not functional in the text box'
      },
      {
        id: 'ai-instructions-editor',
        tested: true,
        status: 'Working',
        notes: ''
      },
      {
        id: 'analysis-help-system',
        tested: false,
        status: 'Not Tested',
        notes: ''
      },
      {
        id: 'auto-suggest-project-name',
        tested: true,
        status: 'Bug Found',
        notes: 'remove description from the project creation panel, and prohibit foundation creation without filling the 7 questions in settings first'
      },
      {
        id: 'features-log-page',
        tested: true,
        status: 'Bug Found',
        notes: 'Notes needs to be a bit larger and make the features to be collapsable hiding the description and the files and we need to be able to add the functionality of pasting pictures to the notes so the comment becomes comprehensive, we need a count of the tested features on the left as well'
      },
      {
        id: 'user-profile-photo',
        tested: true,
        status: 'Working',
        notes: 'picture is not appearing on the project page view rather than the initials icon'
      }
    ]

    // Upsert all data
    const results = await prisma.$transaction(
      testingData.map((data) =>
        prisma.featureTestingState.upsert({
          where: { id: data.id },
          update: {
            tested: data.tested,
            status: data.status,
            notes: data.notes || null
          },
          create: {
            id: data.id,
            tested: data.tested,
            status: data.status,
            notes: data.notes || null
          }
        })
      )
    )

    return NextResponse.json({
      success: true,
      message: 'Testing data seeded successfully',
      count: results.length
    })
  } catch (error) {
    console.error('Error seeding testing data:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to seed testing data' },
      { status: 500 }
    )
  }
}
