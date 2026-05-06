// One-time script to seed feature testing data
// Run with: node scripts/seed-testing-data.mjs

import { PrismaClient } from '../generated/client/index.js'

const prisma = new PrismaClient()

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

async function main() {
  console.log('🌱 Seeding feature testing data...')

  for (const data of testingData) {
    await prisma.featureTestingState.upsert({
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
    console.log(`  ✓ ${data.id}: ${data.status}`)
  }

  console.log('\n✅ Feature testing data seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding data:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
