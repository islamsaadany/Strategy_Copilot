import prisma from '@/lib/db/client'

/**
 * Fetch the active AI instruction from the database for a given phase and component.
 * Returns the parsed JSON content, or null if no active instruction is found.
 *
 * This is the primary way to read AI instructions at runtime.
 * Instructions are managed via /admin/ai-instructions and stored in the AIInstruction table.
 */
export async function getActiveInstruction<T = any>(
  phase: string,
  component: string
): Promise<T | null> {
  const instruction = await prisma.aIInstruction.findFirst({
    where: {
      phase,
      component,
      isActive: true,
    },
    select: {
      content: true,
    },
  })

  if (!instruction) return null

  return instruction.content as T
}

/**
 * Fetch multiple active instructions for a phase at once.
 * Returns a map of component → content.
 */
export async function getActiveInstructionsForPhase<T = any>(
  phase: string
): Promise<Record<string, T>> {
  const instructions = await prisma.aIInstruction.findMany({
    where: {
      phase,
      isActive: true,
    },
    select: {
      component: true,
      content: true,
    },
  })

  const result: Record<string, T> = {}
  for (const inst of instructions) {
    result[inst.component] = inst.content as T
  }

  return result
}
