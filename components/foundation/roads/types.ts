import type { FoundationContent } from '@/lib/ai/prompts/foundation'
import type { RoadId } from '@/lib/chat/types'

/**
 * Common props for every Foundation road component.
 *
 * Roads are mounted as the action surface beneath the latest assistant
 * message in the chat shell. They collect input from the user (via guided
 * Q&A, file upload, etc.) and report a finalized FoundationContent payload
 * back to FoundationChat via `onResult`.
 *
 * FoundationChat is responsible for:
 *  - Calling /api/foundation/commit-version to persist the iteration
 *  - Posting the resulting "approval" message to the chat
 *  - Updating the right-side panel
 *
 * Roads are NOT responsible for any of that — they only produce content.
 */
export interface RoadResultOptions {
  /**
   * If the road's underlying engine already wrote a FoundationIteration
   * to the database (e.g. /api/foundation/expert/generate does this),
   * pass the version number here. FoundationChat will skip the
   * commit-version call and just post the approval message tagged with
   * that version. If omitted, FoundationChat calls commit-version to
   * create a new iteration from the returned content.
   */
  alreadyCommittedVersion?: number
}

export interface RoadProps {
  projectId: string
  /**
   * Called when the road has produced approved content ready to commit.
   * For "answer_questions" this fires once all five elements are approved.
   * For "upload_raw" / "template" / "import_finished" this fires immediately
   * after the document is parsed/extracted (the upload itself is the
   * approval, per locked alignment).
   */
  onResult: (
    content: FoundationContent,
    source: RoadId,
    options?: RoadResultOptions
  ) => void
  /**
   * Optional cancel — lets the user back out and pick a different road.
   * The chat shell handles posting the cancellation message.
   */
  onCancel?: () => void
}
